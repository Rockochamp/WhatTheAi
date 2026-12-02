import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

globalThis.offensiveWords = SITE_BLOCKLIST; // names are checked against the site's real list
const dir = "../games/glue_it_wrong/claude_fable_5_2/";
const { Run, Ride, buildCourse, pilot, autoplay, readPlan, glueHold, glueToys, glueWorth, gluePerfect, maxPoints, SPOTS, BUILDS, GLUE, STEP, PHASE, IMPATIENT, DEMO_PLAN, MAX_SCORE, RULESET, GATE_BONUS, TOY_BONUS, FLOW_MAX } = await import(dir + "sim.js?v=1");
const { validRecord, makeRecord, compareRecords, NAMES, ALL, BOARD, rules } = await import(dir + "records.js?v=1");
const { createRankings, displayName } = await import("../js/rankings/rankings.js");
const { rng } = await import("../js/fable/kit.js?v=1");

/** One ride from start to end. `how` says when the finger is down. */
function ride(spot, glue, helper, how, limit = 60 * 60) {
  const one = new Ride(spot, glue, helper),
    events = [];
  for (let i = 0; i < limit && !one.over; i++) {
    one.update(STEP, how(one, i));
    events.push(...one.drainEvents());
  }
  return { ride: one, events };
}
/** A whole run. `input` gives what the finger does at each step. */
function play(run, input, limit = 60 * 400) {
  const events = [];
  for (let i = 0; i < limit && !run.done; i++) {
    run.update(STEP, input(run, i));
    events.push(...run.drainEvents());
  }
  return events;
}
const idle = () => false,
  held = () => true,
  count = (events, type) => events.filter((e) => e.type === type).length;

test("the three rides are laid out the same way every time, each with things of its own", () => {
  for (const spot of SPOTS) {
    const a = buildCourse(spot),
      b = buildCourse(spot);
    assert.equal(a.build, BUILDS[spot]);
    assert.deepEqual(a.stars.map((s) => [s.x, s.y, s.kind]), b.stars.map((s) => [s.x, s.y, s.kind]));
    assert.ok(a.stars.length >= 45, `${spot} has ${a.stars.length} stars`);
    assert.ok(a.stars.some((s) => s.kind === "gold"), "and golden ones");
    assert.equal(a.total >= a.stars.reduce((sum, s) => sum + s.worth, 0), true);
    assert.ok(a.stars.every((s) => !s.taken && s.x > 0 && s.x < a.length && s.y > 0));
    assert.deepEqual([...a.stars].sort((p, q) => p.x - q.x), a.stars, "in the order the bike meets them");
  }
  const [heli, pogo, moto] = SPOTS.map(buildCourse);
  assert.ok(heli.towers.length >= 3 && heli.lamps.length >= 2, "towers to fly over, lamps to dive under");
  assert.ok(heli.stars.some((s) => s.kind === "balloon"));
  assert.deepEqual([...new Set(pogo.pads.map((p) => p.kind))].sort(), ["chest", "drum", "duck", "roller"]);
  assert.ok(moto.towers.length >= 8 && moto.ramps.length === 2 && moto.towers.at(-1).great, "towers to smash, ramps, and a great tower at the end");
  assert.equal(moto.blocks, moto.towers.reduce((sum, t) => sum + t.cols * t.rows, 0));
});

test("nobody can lose: every ride ends by itself, whatever the finger does", () => {
  for (const spot of SPOTS)
    for (const helper of [true, false])
      for (const glue of [GLUE.min, 0.6, 1.05, 1.5, GLUE.max]) {
        const random = rng(spot.length * 97 + Math.round(glue * 10) + (helper ? 1 : 0));
        let mash = false;
        const ways = { idle, held, mash: (_, i) => (i % 9 === 0 ? (mash = random() < 0.5) : mash) };
        for (const [name, how] of Object.entries(ways)) {
          const { ride: one, events } = ride(spot, glue, helper, how),
            label = `${spot} ${name} helper=${helper} glue=${glue}`;
          assert.ok(one.over, `${label} ends`);
          assert.ok(one.t <= 24, `${label} took ${one.t.toFixed(1)}s`);
          assert.ok(Number.isSafeInteger(one.points) && one.points >= 0, label);
          assert.equal(count(events, "gate") + count(events, "pop"), 1, `${label}: one ending`);
          assert.ok(one.rating >= 1 && one.rating <= 3);
          assert.ok(one.y >= 0 && Number.isFinite(one.x));
        }
      }
});

test("a ride with enough glue takes about a quarter of a minute", () => {
  for (const spot of SPOTS)
    for (const how of [idle, held, pilot]) {
      const { ride: one } = ride(spot, 1.05, true, how);
      assert.ok(one.t >= 12.5 && one.t <= 21, `${spot}: ${one.t.toFixed(1)}s`);
      assert.ok(!one.early);
    }
});

test("any amount of glue is a result: a drop pops off early, far too much drags toys along", () => {
  assert.equal(glueHold(GLUE.min, "front"), 1, "where it belongs the wheel always holds");
  for (const spot of ["top", "belly"]) {
    assert.ok(glueHold(GLUE.min, spot) < 0.4);
    assert.equal(glueHold(1, spot), 1);
    let last = 0;
    for (let glue = GLUE.min; glue <= GLUE.max; glue += 0.05) {
      assert.ok(glueHold(glue, spot) >= last, "more glue never holds for less");
      last = glueHold(glue, spot);
    }
    const drop = ride(spot, GLUE.min, true, pilot),
      enough = ride(spot, 1.05, true, pilot);
    assert.ok(drop.ride.early && drop.ride.x < enough.ride.x * 0.45, "a drop of glue: the wheel pops off in the first half");
    assert.deepEqual(drop.events.filter((e) => ["wobble", "pop", "gate"].includes(e.type)).map((e) => e.type), ["wobble", "pop"], "it wobbles first, so the boing is no surprise");
    assert.equal(enough.events.at(-1).type, "gate");
    assert.ok(drop.ride.points > 0, "and still counts for something");
  }
  assert.equal(glueToys(1.1), 0);
  assert.equal(glueToys(GLUE.max), GLUE.toysMax);
  for (let glue = GLUE.min, toys = 0; glue <= GLUE.max; glue += 0.01) {
    assert.ok(glueToys(glue) >= toys && glueToys(glue) <= GLUE.toysMax);
    toys = glueToys(glue);
  }
  const heavy = ride("top", GLUE.max, true, pilot);
  assert.equal(heavy.ride.toys, GLUE.toysMax);
  assert.ok(heavy.ride.weight > 1);
  assert.equal(heavy.events.at(-1).toys, GLUE.toysMax, "every toy that reaches the gate is counted there");
  assert.ok(heavy.events.some((e) => e.type === "star" && e.by > 0), "the toys on the chain catch stars too");
});

test("for grown-ups the glue is a trade-off: just enough doubles everything", () => {
  assert.equal(glueWorth(1.05), 2);
  assert.ok(gluePerfect(1) && gluePerfect(1.15) && !gluePerfect(0.99) && !gluePerfect(1.16));
  assert.ok(glueWorth(0.8) > 1 && glueWorth(0.8) < 2 && glueWorth(1.35) > 1 && glueWorth(1.35) < 2);
  assert.equal(glueWorth(GLUE.min), 1);
  assert.equal(glueWorth(GLUE.max), 1);
  for (const spot of SPOTS)
    for (const helper of [true, false]) {
      const points = (glue) => ride(spot, glue, helper, pilot).ride.points,
        best = points(1.05);
      for (const glue of [GLUE.min, 0.6, 1.4, GLUE.max]) assert.ok(best > points(glue) * 1.3, `${spot} helper=${helper}: just enough (${best}) beats ${glue} (${points(glue)})`);
    }
});

test("the line through the stars is the other half: a good rider gets three stars, a bike left alone one", () => {
  for (const spot of SPOTS)
    for (const helper of [true, false]) {
      const good = ride(spot, 1.05, helper, pilot).ride,
        alone = ride(spot, 1.05, helper, idle).ride,
        pressed = ride(spot, 1.05, helper, held).ride;
      assert.equal(good.rating, 3, `${spot} helper=${helper}: ${good.got}/${good.course.total}`);
      assert.equal(alone.rating, 1, `${spot} helper=${helper}: left alone ${alone.got}/${alone.course.total}`);
      assert.ok(pressed.rating < 3, `${spot}: holding all the way is not the best line`);
      assert.ok(good.points > alone.points * 1.6 && good.points > pressed.points);
      assert.ok(alone.taken > 0, "even so it catches some");
      assert.ok(good.points <= maxPoints(spot));
    }
  // Without the helper the bike reaches less far, but a line of stars counts for more.
  for (const spot of SPOTS) {
    const helped = ride(spot, 1.05, true, pilot).ride,
      solo = ride(spot, 1.05, false, pilot).ride;
    assert.equal(helped.bestFlow, FLOW_MAX.helper);
    assert.equal(solo.bestFlow, FLOW_MAX.solo);
    assert.ok(solo.points > helped.points * 1.25, `${spot}: ${solo.points} without the helper, ${helped.points} with it`);
  }
});

test("helicopter: hold to rise, let go to sink, and nothing in the room stops it", () => {
  const up = new Ride("top", 1.05, false),
    down = new Ride("top", 1.05, false);
  for (let i = 0; i < 90; i++) up.update(STEP, true);
  assert.ok(up.y > 20, "holding lifts it");
  down.y = 40;
  for (let i = 0; i < 90; i++) down.update(STEP, false);
  assert.ok(down.y < 20, "letting go lets it sink");
  const low = ride("top", 1.05, false, idle),
    high = ride("top", 1.05, false, held);
  assert.ok(count(low.events, "bonk") >= 3, "along the floor it bumps into the towers and hops over");
  assert.ok(count(high.events, "bonk") >= 2, "along the ceiling it bumps into the lamps and ducks under");
  assert.ok(low.ride.over && high.ride.over);
  assert.equal(count(ride("top", 1.05, true, pilot).events, "bonk"), 0, "a good line touches nothing");
});

test("pogo bike: it hops by itself, a longer crouch springs higher, ducks and the drum bounce it", () => {
  const hop = (hold) => {
    const one = new Ride("belly", 1.05, false);
    let top = 0;
    for (let i = 0; i < 150 && one.springs < 4; i++) {
      one.update(STEP, one.springs === 2 && one.grounded ? one.crouch < hold : false);
      if (one.springs === 3) top = Math.max(top, one.y);
    }
    return top;
  };
  assert.ok(hop(0) > 4 && hop(0) < 12, "a small hop by itself");
  assert.ok(hop(0.5) > hop(0) * 2.5 && hop(1) > hop(0.5) * 1.5, "the longer the crouch, the higher the spring");
  const good = ride("belly", 1.05, true, pilot).events;
  assert.equal(count(good, "duck"), 3, "from duck to duck to duck");
  assert.deepEqual(good.filter((e) => e.type === "boing").map((e) => e.kind), ["roller", "drum"]);
  assert.equal(count(good, "stumble"), 0);
  // Holding without ever letting go still springs: the bike cannot be held down.
  assert.ok(count(ride("belly", 1.05, true, held).events, "spring") >= 5);
});

test("the finale: every tower can be driven through, and turbo makes it count double", () => {
  const roll = ride("front", 1.05, true, idle),
    good = ride("front", 1.05, true, pilot);
  const smashed = (events) => events.filter((e) => e.type === "smash");
  assert.equal(smashed(roll.events).length, roll.ride.course.towers.length, "at a roll every tower falls");
  assert.ok(smashed(roll.events).every((e) => e.fast === 0 && e.points > 0));
  assert.ok(smashed(good.events).filter((e) => e.fast > 0.8).length >= 6, "a good rider is up to speed when it matters");
  assert.ok(smashed(good.events).at(-1).great && smashed(good.events).at(-1).fast > 0.8, "with turbo left for the great tower");
  assert.ok(good.ride.course.stars.filter((s) => s.inside).every((s) => s.taken), "which is full of stars");
  assert.equal(count(good.events, "jump"), 2);
  assert.ok(good.ride.t < roll.ride.t - 3, "and quicker");
  // The tank: holding all the way empties it, and an empty tank still answers.
  const greedy = ride("front", 1.05, true, held);
  assert.ok(count(greedy.events, "sputter") > 0);
  assert.ok(greedy.ride.over);
  for (const { ride: one } of [roll, good, greedy]) assert.ok(one.tank >= 0 && one.tank <= 1);
});

test("a run: both wrong builds in either order, then the proper fix", () => {
  for (const order of [["top", "belly"], ["belly", "top"]]) {
    const run = new Run();
    assert.ok(run.open("top") && run.open("belly") && !run.open("front"));
    assert.equal(run.suggest, "top");
    // tapping the front too early: the wheel hops there and back
    run.update(STEP, { tap: "front" });
    assert.equal(run.phase, "nope");
    assert.deepEqual(run.drainEvents().map((e) => e.type), ["nope"]);
    for (let i = 0; i < 80 && run.phase === "nope"; i++) run.update(STEP, {});
    assert.equal(run.phase, "bench");
    // a tap anywhere else does something silly instead of nothing
    for (const what of ["bike", "wheel", "tube", "duck", "air"]) {
      run.update(STEP, { tap: what });
      assert.deepEqual(run.drainEvents(), [{ type: "silly", what, spot: null }]);
      assert.equal(run.phase, "bench");
    }
    const events = play(run, (r) => autoplay(r, [...order.map((spot) => ({ spot, glue: 1.05 })), { spot: "front", glue: 1.05 }]));
    assert.ok(run.done);
    assert.deepEqual(run.order, [...order, "front"]);
    assert.deepEqual(events.filter((e) => e.type === "start").map((e) => e.build), [...order.map((spot) => BUILDS[spot]), "moto"]);
    assert.equal(count(events, "bench"), 2, "after each wrong build it is back on the workbench");
    assert.deepEqual(events.filter((e) => e.type === "done"), [{ type: "done", score: run.score, stars: run.stars }]);
    assert.equal(run.score, SPOTS.reduce((sum, spot) => sum + run.results[spot].points, 0));
    assert.equal(run.stars, 9);
    assert.ok(run.score > 15000 && run.score <= MAX_SCORE, String(run.score));
    // a spot that was tried is done with
    assert.ok(SPOTS.every((spot) => !run.open(spot)) && run.suggest === null);
  }
});

test("the workbench: a tap is a drop, a long press squeezes, and with the helper the glue waits at just enough", () => {
  const squeeze = (helper, steps) => {
    const run = new Run({ helper }),
      events = [];
    for (let i = 0; i < 600 && run.phase !== "morph"; i++) {
      run.update(STEP, { tap: i === 0 ? "belly" : null, hold: i < steps });
      events.push(...run.drainEvents());
    }
    return { run, events };
  };
  const tapped = squeeze(true, 4);
  assert.equal(tapped.run.glue, GLUE.min, "a tap and no more");
  assert.equal(tapped.run.spot, "belly");
  const forever = squeeze(true, 600);
  assert.equal(forever.run.glue, GLUE.max, "the tube is empty at some point");
  assert.ok(forever.events.at(-2).empty && forever.events.at(-2).toys === GLUE.toysMax);
  assert.equal(count(forever.events, "stuck"), GLUE.toysMax, "one toy after the other sticks to the bike");
  assert.equal(count(forever.events, "perfect"), 1);
  // How long the finger may stay down to land on just enough: with the helper a good deal longer.
  const window = (helper) => {
    let n = 0;
    for (let steps = 60; steps < 160; steps++) if (gluePerfect(squeeze(helper, steps).run.glue)) n++;
    return n;
  };
  assert.ok(window(false) >= 10, "without the helper there is a fifth of a second");
  assert.ok(window(true) >= window(false) + Math.floor(GLUE.pause / STEP) - 2, "with it the tube pauses there");
});

test("doing nothing at all still finishes the run", () => {
  for (const helper of [true, false]) {
    const run = new Run({ helper }),
      events = play(run, () => ({}));
    assert.ok(run.done, "the wheel goes by itself after a while, and every ride ends by itself");
    assert.ok(run.time < 125, `took ${run.time.toFixed(0)}s`);
    assert.deepEqual(run.order, ["top", "belly", "front"]);
    assert.equal(events.filter((e) => e.type === "pick").every((e) => e.auto), true);
    assert.ok(Math.abs(run.results.top.glue - IMPATIENT.glue) < 0.02, "with a fair amount of glue");
    assert.ok(run.stars >= 3 && run.stars <= 5 && run.score > 0);
    assert.ok(validRecord(makeRecord(run, "Sticky Leo", "idle")));
  }
});

test("the run that plays itself is the same every time, and takes a plan", () => {
  const log = (plan) => {
    const run = new Run(),
      events = play(run, (r) => autoplay(r, plan));
    return { run, text: JSON.stringify(events) };
  };
  const a = log(DEMO_PLAN),
    b = log(DEMO_PLAN);
  assert.ok(a.run.done);
  assert.equal(a.text, b.text, "step for step");
  assert.equal(a.run.score, b.run.score);
  assert.ok(a.run.time > 60 && a.run.time < 90, `${a.run.time.toFixed(1)}s`);
  assert.deepEqual(a.run.order, ["top", "belly", "front"]);
  assert.ok(a.run.results.belly.toys >= 2, "its second build shows what far too much glue does");
  assert.equal(a.run.results.top.rating + a.run.results.front.rating, 6);
  // "belly:30,top:170": the order and the glue in percent of just enough; what is missing is filled in, the front comes last.
  assert.deepEqual(readPlan("belly:30,top:170"), [{ spot: "belly", glue: 0.3 }, { spot: "top", glue: 1.7 }, DEMO_PLAN[2]]);
  assert.deepEqual(readPlan(""), DEMO_PLAN);
  assert.deepEqual(readPlan(null), DEMO_PLAN);
  assert.deepEqual(readPlan("front:50,nonsense,belly,top:9999,top:20").map((step) => [step.spot, step.glue]), [["belly", DEMO_PLAN[1].glue], ["top", GLUE.max], ["front", 0.5]]);
  const own = log(readPlan("belly:30,top:170"));
  assert.deepEqual(own.run.order, ["belly", "top", "front"]);
  assert.ok(own.run.results.belly.early && own.run.results.top.toys === 3);
  assert.ok(Math.abs(own.run.results.belly.glue - 0.3) < 0.02 && Math.abs(own.run.results.top.glue - 1.7) < 0.02);
  // The phases are long enough to be seen and short enough for a four-year-old.
  for (const seconds of Object.values(PHASE)) assert.ok(seconds >= 0.4 && seconds <= 3);
});

test("records: the site's one name, a few names to tap, only plausible numbers", () => {
  assert.equal(BOARD.id, "glue_it_wrong/claude_fable_5_2");
  assert.equal(BOARD.game, "Glue It Wrong");
  assert.deepEqual(rules.names, NAMES);
  assert.equal(new Set(NAMES).size, 8);
  for (const name of NAMES) {
    assert.ok(name.length <= 16, name);
    assert.equal(displayName(name, "en"), name, `${name} reads on the board as itself`);
  }
  const run = new Run({ helper: false });
  play(run, (r) => autoplay(r, readPlan("belly:105,top:105,front:105")));
  const record = makeRecord(run, "Captain Boing", "run-1");
  assert.ok(validRecord(record), JSON.stringify(record));
  assert.deepEqual([record.score, record.stars, record.first, record.helper, record.ruleset], [run.score, 9, "belly", false, RULESET]);
  assert.deepEqual(record.glue.map((amount) => Math.abs(amount - 105) <= 6), [true, true, true], "glue in percent of just enough, in the order top, belly, front");
  assert.equal(record.collected, run.collected);
  assert.ok(record.collected <= ALL.stars && record.smashed <= ALL.blocks && record.smashed > 100);
  assert.ok(record.score < rules.ceiling && rules.ceiling === MAX_SCORE, "the best run the stand-in rider can do stays under the ceiling");
  assert.ok(MAX_SCORE < 100000 && MAX_SCORE >= SPOTS.reduce((sum, spot) => sum + maxPoints(spot), 0));
  assert.ok(maxPoints("top") > buildCourse("top").total * FLOW_MAX.solo * 2 && maxPoints("top") >= GATE_BONUS + TOY_BONUS * GLUE.toysMax);
  assert.ok(validRecord({ ...record, playerName: "Mister X" }) && validRecord({ ...record, playerName: "Anonymous" }), "any name the site allows");
  for (const change of [{ playerName: "" }, { playerName: "x".repeat(17) }, { playerName: 5 }, { score: -1 }, { score: MAX_SCORE + 1 }, { score: 1.5 }, { stars: 2 }, { stars: 10 }, { collected: ALL.stars + 1 }, { smashed: -1 }, { tenths: 10 }, { first: "front" }, { glue: [105, 105] }, { glue: [105, 105, 500] }, { glue: "105" }, { helper: "yes" }, { ruleset: 0 }, { id: "" }])
    assert.ok(!validRecord({ ...record, ...change }), JSON.stringify(change));
  assert.ok(!validRecord(null));
  const higher = { ...record, score: record.score + 1 },
    fewer = { ...record, stars: record.stars - 1 },
    slower = { ...record, tenths: record.tenths + 5 };
  assert.ok(compareRecords(higher, record) < 0 && compareRecords(record, fewer) < 0 && compareRecords(record, slower) < 0);
  const memory = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = String(v); } }; // prettier-ignore
  const device = createRankings(BOARD, rules, { storage: memory, live: false });
  assert.ok(device.finish(record).persisted);
  device.finish({ ...record, id: "bad", playerName: "" });
  assert.deepEqual(device.device().map((r) => r.id), ["run-1"]);
  assert.deepEqual(rules.row(record, "en"), { detail: "9 of 9 stars" });
  assert.deepEqual(rules.row({ ...record, stars: 5, helper: true }, "de"), { detail: "5 von 9 Sternen, Hilfe" });
  for (const lang of ["en", "de"]) assert.ok(rules.about(lang).length > 120 && !rules.about(lang).includes("ß"));
});

test("the page: no remote code or fonts, nothing typed by players, both languages complete", () => {
  const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
  const html = read("game.html"),
    js = read("game.js"),
    css = read("game.css");
  assert.ok(!/<script[^>]+src="https?:|<link[^>]+rel="(stylesheet|preload)"[^>]+href="https?:/.test(html), "no code, styles or fonts from other sites");
  assert.ok(!/cloudflareinsights/.test(html), "a game for small children is not counted by anyone else");
  for (const f of ["game.js", "render.js", "sim.js", "records.js"]) assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\bfetch\(|new Image|<img/.test(read(f)), `${f}: nothing put together as markup, nothing loaded`);
  assert.ok(!/<img|<audio|<video/.test(html), "every picture is drawn in code and every sound is made on the spot");
  assert.ok(!/<input[^>]+type="text"|<textarea/.test(html), "children never type a name");
  assert.ok(!/url\(["']?https?:/.test(css));
  assert.match(css, /prefers-reduced-motion/);
  assert.match(js, /prefers-reduced-motion/);
  for (const id of js.match(/\$\("([\w-]+)"\)/g).map((m) => m.slice(3, -2))) assert.ok(html.includes(`id="${id}"`), `#${id} exists`);
  for (const spot of SPOTS) assert.ok(html.includes(`id="spot-${spot}"`) && html.includes(`id="ride-${spot}"`) && html.includes(`id="stars-${spot}"`), `the ${spot} spot has its button, its place in the bar and its stars`);
  for (const build of Object.values(BUILDS)) assert.ok(html.includes(`id="how-${build}"`) && html.includes(`id="pic-${build}"`));
  const block = (lang) => js.slice(js.indexOf(`  ${lang}: {`), js.indexOf("\n  },", js.indexOf(`  ${lang}: {`)));
  const keys = (lang) => [...block(lang).matchAll(/^    (\w+):/gm)].map((m) => m[1]).sort();
  assert.deepEqual(keys("en"), keys("de"));
  assert.ok(keys("en").length >= 20);
  assert.ok(!block("de").includes("ß"), "Swiss spelling");
  for (const key of html.match(/data-t="(\w+)"/g).map((m) => m.slice(8, -1))) assert.ok(keys("en").includes(key), `text for ${key}`);
  assert.match(js, /rankings\.finish\(mine/, "a finished run goes to the rankings without a button");
  assert.match(js, /if \(!itself\) \{[^}]*rankings\.finish\(mine/s, "but not a run that played itself");
  assert.ok(!/btn-save/.test(js + html));
  assert.match(js, /query\.has\("demo"\)/, "?demo plays a whole run hands-free");
  assert.ok(html.indexOf('id="btn-name"') < html.indexOf('id="btn-play"'), "the name is there before the run starts");
  assert.match(html, /<whattheai-shortlist class="shortlist" id="shortlist"/);
  assert.match(html, /<html lang="en">/);
  // No weapons, no police, no brand of glue: the words of the game hold none of them.
  assert.ok(!/police|polizei|weapon|waffe|\bgun\b|pistol|loctite|uhu\b|pattex|gorilla/i.test(html + js + read("render.js") + read("README.md")));
  const seen = {};
  for (const f of ["sim.js", "render.js", "records.js", "game.js"])
    for (const m of read(f).matchAll(/from "(\.[^"]+)"/g)) {
      // one query per file, so a module is never loaded twice under two addresses
      const [file, query] = m[1].split("?");
      assert.match(query ?? "", /^v=\d+$/, `${f}: ${m[1]}`);
      assert.equal((seen[file] ??= query), query, `${file} is imported under two versions`);
    }
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

globalThis.offensiveWords = SITE_BLOCKLIST; // names are checked against the site's real list
const dir = "../games/glue_it_wrong/claude_fable_5_2/";
const { Run, Ride, buildCourse, pilot, autoplay, readPlan, glueHold, glueToys, glueWorth, gluePerfect, maxPoints, SPOTS, BUILDS, GLUE, STEP, PHASE, IMPATIENT, DEMO_PLAN, MAX_SCORE, RULESET, GATE_BONUS, TOY_BONUS, FLOW_MAX } = await import(dir + "sim.js?v=3");
const { validRecord, makeRecord, compareRecords, NAMES, ALL, BOARD, rules } = await import(dir + "records.js?v=3");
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
/** A tap: the finger is down and up again between two steps of the rules. */
const TAP = (i) => ({ press: i === 0 });
/**
 * The workbench from a press on a spot until the wheel has arrived there.
 * `finger(i)` says what the finger does in step i, counted from that press.
 */
function arrive(finger, { helper = true, spot = "top" } = {}) {
  const run = new Run({ helper }),
    events = [];
  for (let i = 0; i < 60 && (i === 0 || run.phase === "fly"); i++) {
    run.update(STEP, { tap: i === 0 ? spot : null, ...finger(i) });
    events.push(...run.drainEvents());
  }
  return { run, events };
}
/** Goes on from there: `finger(k)` is step k at the tube. Returns the glue after every step, until it has set. */
function squeeze(run, events, finger, limit = 60 * 30) {
  const amounts = [];
  for (let k = 0; k < limit && run.phase === "glue"; k++) {
    run.update(STEP, finger(k));
    events.push(...run.drainEvents());
    amounts.push(run.glue);
  }
  return amounts;
}
/** The amounts a squeeze went through, one after the other. */
const levels = (amounts) => [...new Set(amounts.map((glue) => Math.round(glue * 1e4) / 1e4))];
/** How many steps pass from the press on a spot until the wheel is there: the press itself and the flight. */
const FLIGHT = (() => {
  const run = new Run();
  let steps = 0;
  do run.update(STEP, { tap: steps++ ? null : "top", hold: true });
  while (run.phase === "fly");
  return steps;
})();
/**
 * One press on a spot that lasts `steps` steps, long enough for the wheel to arrive under the finger. `then(j)` says
 * what the finger does from the step on in which it is up (j is 0 in that step), `stop` after how many of those steps
 * to stop (otherwise when the glue has set). `lift` is how many steps the finger squeezed at the tube.
 */
function slow(steps, { then = () => ({}), stop = Infinity, ...how } = {}) {
  const lift = steps - FLIGHT,
    { run, events } = arrive((i) => ({ hold: i < steps, press: i === 0 }), how),
    amounts = squeeze(run, events, (k) => (k < lift ? { hold: true } : then(k - lift)), Math.min(60 * 30, lift + stop));
  return { run, events, amounts, lift };
}
/** A tap on a spot that is then left alone: how much glue the tube gives by itself, and after how many steps it has set. */
const ALONE = (() => {
  const { run, events } = arrive(TAP),
    amounts = squeeze(run, events, () => ({}));
  return { glue: run.glue, steps: amounts.length };
})();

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

test("the workbench: a finger kept down from the spot squeezes until it lifts, and with the helper the glue waits at just enough", () => {
  /** The finger stays down from the press on the spot for `steps` steps. */
  const kept = (helper, steps) => {
    const run = new Run({ helper }),
      events = [];
    for (let i = 0; i < 600 && run.phase !== "morph"; i++) {
      run.update(STEP, { tap: i === 0 ? "belly" : null, hold: i < steps, press: i === 0 });
      events.push(...run.drainEvents());
    }
    return { run, events };
  };
  const forever = kept(true, 600);
  assert.equal(forever.run.glue, GLUE.max, "the tube is empty at some point");
  assert.equal(forever.run.spot, "belly");
  assert.ok(forever.events.at(-2).empty && forever.events.at(-2).toys === GLUE.toysMax);
  assert.equal(count(forever.events, "stuck"), GLUE.toysMax, "one toy after the other sticks to the bike");
  assert.equal(count(forever.events, "perfect"), 1);
  assert.deepEqual(forever.events.filter((e) => e.type === "squeeze"), [{ type: "squeeze", waiting: false }], "the tube does not wait for a finger that is there already");
  // Step by step: nothing comes out while the wheel flies, then the glue pours, without a squirt, until the finger lifts.
  const run = new Run(),
    seen = [];
  for (let i = 0; i < 120; i++) {
    run.update(STEP, { tap: i === 0 ? "top" : null, hold: true, press: i === 0 });
    seen.push([run.phase, run.glue]);
  }
  const flight = seen.filter(([phase]) => phase === "fly"),
    poured = seen.filter(([phase]) => phase === "glue");
  assert.equal(flight.length + poured.length, seen.length);
  assert.ok(Math.abs(flight.length * STEP - PHASE.fly) < 2 * STEP && flight.every(([, glue]) => glue === GLUE.min), "the wheel is on its way for half a second");
  for (let n = 0; n < 40; n++) assert.ok(Math.abs(poured[n][1] - (GLUE.min + n * GLUE.perSecond * STEP)) < 1e-9, `step ${n} at the tube: ${poured[n][1]}`);
  assert.ok(run.through && run.pouring && gluePerfect(run.glue), "after two seconds the tube is waiting at just enough");
  run.drainEvents();
  run.update(STEP, { hold: false });
  assert.equal(run.phase, "set", "and the glue sets the moment the finger lifts");
  assert.deepEqual(run.drainEvents(), [{ type: "glued", glue: run.glue, perfect: true, toys: 0, empty: false }]);
  // How long the finger may stay down to land on just enough: with the helper a good deal longer.
  const window = (helper) => {
    let n = 0;
    for (let steps = 60; steps < 160; steps++) if (gluePerfect(kept(helper, steps).run.glue)) n++;
    return n;
  };
  assert.ok(window(false) >= 10, "without the helper there is a fifth of a second");
  assert.ok(window(true) >= window(false) + Math.floor(GLUE.pause / STEP) - 2, "with it the tube pauses there");
  // From when on does a lifting finger set the glue? From the step in which there is as much as a tube that is left
  // alone gives itself, with the helper and without. One step sooner the finger has not squeezed, it was slow to leave
  // the spot, and the tube waits for it (the next test).
  assert.ok(ALONE.glue >= IMPATIENT.glue && ALONE.glue - GLUE.perSecond * STEP < IMPATIENT.glue, `left alone the tube gives ${ALONE.glue}`);
  for (const helper of [true, false]) {
    const lifted = (lift) => slow(FLIGHT + lift, { stop: 1, helper }),
      first = Array.from({ length: 120 }, (_, lift) => lift).find((lift) => lifted(lift).run.phase === "set"),
      label = `helper=${helper}`;
    assert.equal(lifted(first).run.glue, ALONE.glue, `${label}: the least a finger kept down can set is what the tube gives by itself`);
    assert.ok(Math.abs(ALONE.glue - (GLUE.min + first * GLUE.perSecond * STEP)) < 1e-9, `${label}: that takes ${first} steps at the tube`);
    for (let lift = 0; lift < 120; lift++) {
      const { run, events } = lifted(lift);
      assert.deepEqual([run.phase, run.through, events.at(-1).type], lift < first ? ["glue", false, "wait"] : ["set", true, "glued"], `${label}: lifted after ${lift} steps at the tube`);
      assert.equal(count(events, "wait") + count(events, "glued"), 1, `${label}: one or the other, once`);
    }
    assert.deepEqual(lifted(first).events.at(-1), { type: "glued", glue: ALONE.glue, perfect: false, toys: 0, empty: false });
  }
  // So one press on a spot, however long, with nothing after it, never ends with less glue than a tap does. A press that
  // lasted until the wheel had just arrived used to end with a drop, one of a second with less than half of just enough.
  for (const helper of [true, false])
    for (let steps = 0; steps <= 60 * 4; steps++) {
      const run = new Run({ helper });
      for (let i = 0; i < 60 * 30 && run.phase !== "set"; i++) run.update(STEP, { tap: i === 0 ? "top" : null, hold: i < steps, press: i === 0 });
      assert.ok(run.phase === "set" && run.glue >= ALONE.glue, `helper=${helper}: a press of ${steps} steps ends with ${run.glue}`);
    }
});

test("the workbench: after a tap the tube waits to be squeezed, and one that is left alone squeezes by itself", () => {
  // A tap is over before the wheel has arrived, whether it began and ended between two steps or took nearly the whole flight.
  const taps = {
    "between two steps": TAP,
    "one step long": (i) => ({ hold: i < 1 }),
    "a few steps long": (i) => ({ hold: i < 4, press: i === 0 }),
    "nearly as long as the flight": (i) => ({ hold: i < 28, press: i === 0 }),
  };
  for (const [name, finger] of Object.entries(taps)) {
    const { run, events } = arrive(finger);
    assert.deepEqual(events, [{ type: "pick", spot: "top", auto: false }, { type: "squeeze", waiting: true }], name);
    const waits = (when) => assert.deepEqual([run.phase, run.glue, run.touched, run.auto, run.pouring], ["glue", GLUE.min, false, false, false], `${name}, ${when}`);
    waits("when the wheel has arrived"); // a plain tap no longer starts the ride
    const patience = Math.round((IMPATIENT.squeeze - 0.2) / STEP);
    for (let k = 0; k < patience; k++) run.update(STEP, {});
    waits("nearly eight seconds later");
    assert.deepEqual(run.drainEvents(), [], "and nothing has happened in between");
    // Then the tube gives up waiting and squeezes by itself, as much as a wheel gets that went by itself.
    const amounts = squeeze(run, events, () => ({})),
      first = amounts.findIndex((glue) => glue > GLUE.min),
      after = (patience + first + 1) * STEP;
    assert.ok(Math.abs(after - IMPATIENT.squeeze) < 2 * STEP, `${name}: the first drop comes after ${after.toFixed(2)}s`);
    assert.ok(run.auto && !run.touched && Math.abs(run.glue - IMPATIENT.glue) < 0.02, `${name}: ${run.glue}`);
    assert.equal(run.phase, "set");
    assert.deepEqual(events.at(-1), { type: "glued", glue: run.glue, perfect: false, toys: 0, empty: false });
    for (let n = 0; n < 60 * 4 && run.phase !== "ride"; n++) run.update(STEP, {});
    assert.ok(run.phase === "ride" && run.ride.spot === "top" && run.ride.glue === run.glue, `${name}: and the ride begins`);
  }
  assert.ok(IMPATIENT.squeeze >= IMPATIENT.hint, "the hand at the tube is given at least as long as the hand at the workbench takes to appear");
  // A slow tap is a tap as well. The finger is still down when the wheel arrives, so the tube begins to squeeze under it;
  // it lifts before there is as much glue as the tube would give by itself, and from there on the tube waits as above,
  // with what has come out. Small children press like this, and so does a finger that rests there to watch the wheel fly.
  const slowTaps = {
    "up in the step after the wheel arrived": 0,
    "a tenth of a second after it": Math.round(0.1 / STEP),
    "half a second after it, a press of a whole second": Math.round(0.5 / STEP),
    "one step before it would have squeezed enough": Math.ceil((IMPATIENT.glue - GLUE.min) / (GLUE.perSecond * STEP)) - 1,
  };
  for (const [name, lift] of Object.entries(slowTaps)) {
    const { run, events } = slow(FLIGHT + lift, { stop: 1 }),
      out = GLUE.min + lift * GLUE.perSecond * STEP; // what came out while the finger was down
    assert.ok(out < IMPATIENT.glue, name);
    assert.deepEqual(events.filter((e) => e.type !== "drip"), [{ type: "pick", spot: "top", auto: false }, { type: "squeeze", waiting: false }, { type: "wait" }], name);
    assert.equal(count(events, "drip"), Math.floor(out * 8 + 1e-9) - Math.floor(GLUE.min * 8), `${name}: what came out could be heard`);
    const waits = (when) => {
      assert.deepEqual([run.phase, run.through, run.touched, run.auto, run.pouring], ["glue", false, false, false, false], `${name}, ${when}`);
      assert.ok(Math.abs(run.glue - out) < 1e-9, `${name}, ${when}: ${run.glue} is on the wheel`);
    };
    waits("when the finger is up"); // the glue has not set: this used to be the whole squeeze
    const patience = Math.round((IMPATIENT.squeeze - 0.2) / STEP);
    for (let k = 0; k < patience; k++) run.update(STEP, {});
    waits("nearly eight seconds later");
    assert.deepEqual(run.drainEvents(), [], "and nothing has happened in between");
    // Left alone, it ends as a quick tap does: the tube squeezes by itself eight seconds after the finger lifted, to the
    // same amount, and the glue has set in the very step in which it would have after a quick tap.
    const amounts = squeeze(run, events, () => ({})),
      drop = amounts.findIndex((glue) => glue > out + 1e-9),
      after = (1 + patience + drop + 1) * STEP;
    assert.ok(Math.abs(after - IMPATIENT.squeeze) < 2 * STEP, `${name}: the first drop comes ${after.toFixed(2)}s after the finger lifted`);
    assert.ok(run.auto && !run.touched && run.phase === "set", name);
    assert.equal(run.glue, ALONE.glue, `${name}: as much as after a quick tap`);
    assert.equal(lift + 1 + patience + amounts.length, ALONE.steps, `${name}: and at the same moment`);
    assert.deepEqual(events.at(-1), { type: "glued", glue: run.glue, perfect: false, toys: 0, empty: false });
    for (let n = 0; n < 60 * 4 && run.phase !== "ride"; n++) run.update(STEP, {});
    assert.ok(run.phase === "ride" && run.ride.spot === "top" && run.ride.glue === run.glue, `${name}: and the ride begins`);
    assert.ok(run.ride.end > new Ride("top", out).end, `${name}: the wheel holds for longer than it would have with what the finger had squeezed`);
  }
  // The shortest of them: the drop it used to end with let the wheel go after a third of the way. Now it holds for more than three quarters.
  assert.ok(glueHold(GLUE.min, "top") < 0.34 && glueHold(ALONE.glue, "top") > 0.75);
  // The rule asks neither for the helper nor for a certain spot.
  for (const helper of [true, false])
    for (const spot of ["top", "belly"]) {
      const { run, events } = slow(FLIGHT + Math.round(0.1 / STEP), { stop: 1, helper, spot });
      assert.deepEqual([run.phase, run.spot, run.through, run.touched, events.at(-1)], ["glue", spot, false, false, { type: "wait" }], `helper=${helper}, ${spot}`);
    }
  // A wheel that went by itself is nobody's tap, slow or quick: a finger that lay on the picture all the while and
  // lifts as the tube squeezes by itself changes nothing.
  const lain = new Run(),
    heard = [];
  for (let i = 0; i < 60 * 30 && lain.phase !== "set"; i++) {
    lain.update(STEP, { hold: lain.phase !== "glue" || lain.t < 0.1 });
    heard.push(...lain.drainEvents());
  }
  assert.deepEqual(heard.filter((e) => e.type !== "drip"), [{ type: "pick", spot: "top", auto: true }, { type: "squeeze", waiting: false }, { type: "glued", glue: ALONE.glue, perfect: false, toys: 0, empty: false }]);
  assert.ok(lain.auto && !lain.touched && lain.phase === "set");
});

test("the workbench: every press on the waiting tube is a squirt, even one that is over before the next step", () => {
  /** A tap on the spot, then `presses` taps on the tube, `gap` steps apart, each down and up between two steps. */
  const tapped = (presses, gap = Math.round(0.15 / STEP)) => {
    const { run, events } = arrive(TAP),
      amounts = squeeze(run, events, (k) => ({ press: k % gap === 0 && k < presses * gap, hold: false }));
    return { run, events, amounts, last: (presses - 1) * gap };
  };
  const after = (n) => Math.min(GLUE.max, Math.round((GLUE.min + n * GLUE.squirt) * 1e4) / 1e4);
  // Six presses, 150 ms apart: just enough.
  const six = tapped(6);
  assert.deepEqual(levels(six.amounts), [1, 2, 3, 4, 5, 6].map(after));
  assert.ok(gluePerfect(six.run.glue), `six presses make ${six.run.glue}`);
  assert.equal(count(six.events, "perfect"), 1);
  assert.equal(count(six.events, "drip"), 6, "every squirt can be heard");
  assert.ok(Math.abs((six.amounts.length - 1 - six.last) * STEP - GLUE.rest) < 1.5 * STEP, "the glue sets a moment after the last press");
  assert.equal(six.run.phase, "set");
  assert.deepEqual(six.events.at(-1), { type: "glued", glue: six.run.glue, perfect: true, toys: 0, empty: false });
  // With that much the wheel holds for the whole ride, even with no finger on it. A drop is what a tap used to give.
  const events = [];
  for (let i = 0; i < 60 * 40 && !six.run.results.top; i++) {
    six.run.update(STEP, {});
    events.push(...six.run.drainEvents());
  }
  const result = six.run.results.top,
    drop = ride("top", GLUE.min, true, idle).ride;
  assert.ok(result && !result.early && count(events, "gate") === 1 && count(events, "pop") === 0, "the wheel reaches the gate");
  assert.ok(drop.early && six.run.ride.t > drop.t * 2, `${six.run.ride.t.toFixed(1)}s instead of ${drop.t.toFixed(1)}s`);
  assert.ok(result.points > drop.points * 5, `${result.points} points instead of ${drop.points}`);
  // Twelve presses: the twelfth empties the tube, and an empty tube sets at once.
  const twelve = tapped(12);
  assert.deepEqual(levels(twelve.amounts), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(after));
  assert.equal(twelve.run.glue, GLUE.max);
  assert.equal(twelve.amounts.length - 1, twelve.last, "in the very step of the twelfth press");
  assert.deepEqual(twelve.events.at(-1), { type: "glued", glue: GLUE.max, perfect: false, toys: GLUE.toysMax, empty: true });
  assert.deepEqual(twelve.events.filter((e) => e.type === "stuck").map((e) => e.toys), [1, 2, 3, 4, 5]);
  for (let i = 0; i < 60 * 4 && twelve.run.phase !== "ride"; i++) twelve.run.update(STEP, {});
  assert.equal(twelve.run.ride.toys, GLUE.toysMax, "and the ride drags five toys along");
  // A finger that stays down is one press, whether or not the page says that it came down.
  for (const said of [true, false]) {
    const { run, events: heard } = arrive(TAP),
      amounts = squeeze(run, heard, (k) => ({ hold: k < 30, press: said && k === 0 }));
    assert.ok(Math.abs(amounts[29] - (GLUE.min + GLUE.squirt + 30 * GLUE.perSecond * STEP)) < 1e-9, `one squirt and half a second of pouring: ${amounts[29]}`);
  }
  // A second finger is a press of its own, also on top of one that has stayed down since the spot, and the glue still sets when the last one lifts.
  const both = () => {
    const one = arrive(() => ({ hold: true }));
    return { ...one, poured: squeeze(one.run, one.events, (k) => ({ hold: true, press: k === 20 }), 30) };
  };
  const kept = both(),
    poured = kept.poured;
  assert.ok(Math.abs(poured[19] - (GLUE.min + 20 * GLUE.perSecond * STEP)) < 1e-9, `one finger pours: ${poured[19]}`);
  assert.ok(Math.abs(poured[20] - (poured[19] + GLUE.squirt + GLUE.perSecond * STEP)) < 1e-9, `the second one adds a squirt: ${poured[20]}`);
  assert.ok(kept.run.phase === "glue" && kept.run.through && kept.run.pouring);
  // The fingers used to lift here, with 63.5 percent, and the glue set. That is less than a tube left alone gives
  // itself: they were slow to leave the spot, and the tube waits for them now, with the squirt of the second one on the
  // wheel. What this asks for, that the glue sets when the last finger lifts, holds from that amount on: ten steps later.
  const early = both();
  early.run.update(STEP, { hold: false });
  assert.deepEqual([early.run.phase, early.run.through, early.run.touched, early.run.pouring, Math.round(early.run.glue * 1e4) / 1e4], ["glue", false, false, false, 0.635]);
  assert.deepEqual(early.run.drainEvents(), [{ type: "wait" }]);
  const more = squeeze(kept.run, kept.events, () => ({ hold: true }), 10);
  assert.ok(poured.at(-1) < IMPATIENT.glue && more.at(-1) >= IMPATIENT.glue, `${poured.at(-1)} then, ${more.at(-1)} now`);
  assert.ok(kept.run.phase === "glue" && kept.run.through && kept.run.pouring);
  kept.run.update(STEP, { hold: false });
  assert.equal(kept.run.phase, "set");
});

test("the workbench: on the waiting tube a held finger pours on top of its squirt, and the glue sets a moment after the last finger lifted", () => {
  // One press of 2.6 seconds, with the helper.
  const down = Math.round(2.6 / STEP),
    { run, events } = arrive(TAP),
    amounts = squeeze(run, events, (k) => ({ press: k === 0, hold: k < down }));
  assert.ok(Math.abs(amounts[5] - (GLUE.min + GLUE.squirt + 6 * GLUE.perSecond * STEP)) < 1e-9, `a tenth of a second into it: ${amounts[5]}`);
  const paused = amounts.slice(1, down).filter((glue, k) => glue === amounts[k]); // the steps in which nothing came out under the finger
  assert.ok(paused.length > 0 && paused.every((glue) => glue === paused[0]) && gluePerfect(paused[0]), `the tube waits once, at just enough: ${paused[0]}`);
  assert.ok(Math.abs(paused.length * STEP - GLUE.pause) < 2 * STEP);
  const released = amounts[down - 1];
  assert.ok(Math.abs(released - (GLUE.min + GLUE.squirt + (down - paused.length) * GLUE.perSecond * STEP)) < 1e-9, `${released} when the finger lifts`);
  assert.ok(released > GLUE.toyFrom + 4 * GLUE.toyStep && released < GLUE.max);
  // The tube does not set the moment this finger lifts: it never was on the spot. Nothing more comes out, and a moment later the glue sets.
  const rest = amounts.slice(down);
  assert.ok(rest.length > 1 && rest.every((glue) => glue === released));
  assert.ok(Math.abs(rest.length * STEP - GLUE.rest) < 1.5 * STEP, `${(rest.length * STEP).toFixed(2)}s after the finger lifted`);
  assert.equal(run.phase, "set");
  assert.deepEqual(events.at(-1), { type: "glued", glue: released, perfect: false, toys: 4, empty: false });
  // While it waits like that, it says so: the rest runs, and no glue is coming out.
  const again = arrive(TAP).run;
  again.update(STEP, { press: true, hold: true });
  assert.ok(again.touched && again.pouring && again.rest === 0);
  again.update(STEP, { hold: false });
  again.update(STEP, { hold: false });
  assert.ok(again.phase === "glue" && !again.pouring && Math.abs(again.rest - 2 * STEP) < 1e-9);
  // One tap can follow another for as long as the glue has not set: a little quicker than that and every tap counts, a little slower and only the first.
  const paced = (seconds) => {
    const gap = Math.round(seconds / STEP),
      one = arrive(TAP),
      all = squeeze(one.run, one.events, (k) => ({ press: k % gap === 0 && k < 4 * gap }));
    return { glue: one.run.glue, time: all.length * STEP };
  };
  assert.ok(Math.abs(paced(GLUE.rest - 0.1).glue - (GLUE.min + 4 * GLUE.squirt)) < 1e-9);
  assert.ok(Math.abs(paced(0.5).glue - (GLUE.min + 4 * GLUE.squirt)) < 1e-9, "slow taps, half a second apart, all count");
  assert.ok(Math.abs(paced(GLUE.rest + 0.1).glue - (GLUE.min + GLUE.squirt)) < 1e-9);
  assert.ok(Math.abs(paced(GLUE.rest + 0.1).time - GLUE.rest) < 2 * STEP);
  // A press just before the glue would have set starts the wait again.
  const late = Math.round(GLUE.rest / STEP) - 1,
    one = arrive(TAP),
    all = squeeze(one.run, one.events, (k) => ({ press: k === 0 || k === late }));
  assert.ok(Math.abs(one.run.glue - (GLUE.min + 2 * GLUE.squirt)) < 1e-9);
  assert.ok(Math.abs((all.length - 1 - late) * STEP - GLUE.rest) < 1.5 * STEP);
});

test("the workbench: after a slow tap the tube takes squirts and holds as it does after any tap, on top of what has come out", () => {
  // A press of 0.8 seconds on the spot: 30 percent are on the wheel when the finger lifts. A second later the player
  // taps the tube five times, as the hand shows.
  const lift = Math.round(0.8 / STEP) - FLIGHT,
    out = GLUE.min + lift * GLUE.perSecond * STEP,
    from = Math.round(1 / STEP),
    gap = Math.round(0.4 / STEP),
    after = (n) => Math.round((out + n * GLUE.squirt) * 1e4) / 1e4;
  assert.ok(Math.abs(out - 0.3) < 1e-9 && out < IMPATIENT.glue);
  const tapped = slow(FLIGHT + lift, { then: (j) => ({ press: j >= from && (j - from) % gap === 0 && j < from + 5 * gap }) }),
    last = lift + from + 4 * gap;
  assert.deepEqual(levels(tapped.amounts.slice(lift)), [0, 1, 2, 3, 4, 5].map(after), "every tap is a squirt on top of the 30 percent");
  assert.ok(gluePerfect(tapped.run.glue), `a slow press and five squirts make ${tapped.run.glue}`);
  assert.deepEqual([count(tapped.events, "wait"), count(tapped.events, "perfect")], [1, 1]);
  assert.ok(Math.abs((tapped.amounts.length - 1 - last) * STEP - GLUE.rest) < 1.5 * STEP, "the glue sets a moment after the last tap");
  assert.equal(tapped.run.phase, "set");
  assert.deepEqual(tapped.events.at(-1), { type: "glued", glue: tapped.run.glue, perfect: true, toys: 0, empty: false });
  // One long press on the tube instead: its squirt, then it pours. The glue does not set the moment this finger lifts,
  // although there is enough for that by then: it is not the finger from the spot any more. It sets a moment later.
  const down = Math.round(0.5 / STEP),
    held = slow(FLIGHT + lift, { then: (j) => ({ hold: j >= from && j < from + down }) }),
    at = (j) => held.amounts[lift + j];
  assert.ok(Math.abs(at(from - 1) - out) < 1e-9, "nothing comes out while the tube waits");
  assert.ok(Math.abs(at(from) - (out + GLUE.squirt + GLUE.perSecond * STEP)) < 1e-9, `${at(from)} in the step the finger came down`);
  const released = at(from + down - 1);
  assert.ok(Math.abs(released - (out + GLUE.squirt + down * GLUE.perSecond * STEP)) < 1e-9 && released > IMPATIENT.glue, `${released} when it lifts`);
  const rest = held.amounts.slice(lift + from + down);
  assert.ok(rest.length > 1 && rest.every((glue) => glue === released));
  assert.ok(Math.abs(rest.length * STEP - GLUE.rest) < 1.5 * STEP, `${(rest.length * STEP).toFixed(2)}s after the finger lifted`);
  assert.deepEqual([held.run.phase, held.run.through, count(held.events, "wait")], ["set", false, 1]);
  // A tap that is over in the very step in which the slow finger lifts counts as well.
  const quick = slow(FLIGHT + lift, { then: (j) => ({ press: j === 0 }) });
  assert.ok(Math.abs(quick.amounts[lift] - (out + GLUE.squirt)) < 1e-9, `${quick.amounts[lift]} in that step`);
  assert.ok(quick.run.phase === "set" && quick.run.glue === quick.amounts[lift]);
  assert.ok(Math.abs((quick.amounts.length - 1 - lift) * STEP - GLUE.rest) < 1.5 * STEP);
  // A finger that lets go for one step and comes down again has left the spot for good: what follows is a press on the
  // tube like any other, with its squirt, and the glue sets a moment after it lifts, however much there is by then.
  const longer = Math.round(0.7 / STEP),
    again = slow(FLIGHT + lift, { then: (j) => ({ hold: j >= 1 && j <= longer }) });
  assert.ok(Math.abs(again.amounts[lift] - out) < 1e-9 && Math.abs(again.amounts[lift + 1] - (out + GLUE.squirt + GLUE.perSecond * STEP)) < 1e-9);
  const letGo = again.amounts[lift + longer];
  assert.ok(Math.abs(letGo - (out + GLUE.squirt + longer * GLUE.perSecond * STEP)) < 1e-9 && letGo > IMPATIENT.glue && letGo < GLUE.perfect[0], `${letGo} when it lifts for the second time`);
  const still = again.amounts.slice(lift + longer + 1);
  assert.ok(still.length > 1 && still.every((glue) => glue === letGo) && Math.abs(still.length * STEP - GLUE.rest) < 1.5 * STEP);
  assert.deepEqual([again.run.phase, count(again.events, "wait"), count(again.events, "glued")], ["set", 1, 1]);
});

test("the workbench: a finger that comes back down while the wheel is flying presses the tube as it arrives", () => {
  // Two taps on the spot, one right after the other: the first is over after a tenth of a second, the second begins
  // while the wheel is on its way and ends `after` steps after it has arrived. That second one is a press on the tube
  // like every other, so it brings its squirt. (It used to pour without one, and could set with hardly more than a drop.)
  const twice = (after, said = true) => {
    const { run, events } = arrive((i) => ({ hold: i < 6 || i >= 20, press: i === 0 || (said && i === 20) })),
      amounts = squeeze(run, events, (k) => ({ hold: k < after }));
    return { run, events, amounts };
  };
  for (const said of [true, false]) {
    const { run, events, amounts } = twice(6, said);
    assert.deepEqual(events.slice(0, 2), [{ type: "pick", spot: "top", auto: false }, { type: "squeeze", waiting: true }], "the finger from the spot is gone");
    for (let k = 0; k < 6; k++) assert.ok(Math.abs(amounts[k] - (GLUE.min + GLUE.squirt + (k + 1) * GLUE.perSecond * STEP)) < 1e-9, `step ${k} at the tube: ${amounts[k]}`);
    const rest = amounts.slice(6);
    assert.ok(rest.length > 1 && rest.every((glue) => glue === amounts[5]) && Math.abs(rest.length * STEP - GLUE.rest) < 1.5 * STEP);
    assert.ok(run.phase === "set" && run.glue > GLUE.min + GLUE.squirt && count(events, "wait") === 0);
  }
  // One that is up again as the wheel arrives never reached the tube: that was a tap, and the tube waits.
  const gone = twice(0);
  assert.deepEqual([gone.run.glue, gone.amounts.length, gone.run.auto, gone.run.touched], [ALONE.glue, ALONE.steps, true, false]);
});

test("the workbench: whatever a finger does, it never ends with less than a squirt on the wheel; only a plan gets a drop", () => {
  const least = GLUE.min + GLUE.squirt,
    random = rng(54);
  let lowest = GLUE.max,
    waited = 0;
  for (let n = 0; n < 800; n++) {
    // A finger that goes down and up as it likes: taps, slow taps and long presses, some of them over between two steps.
    const run = new Run({ helper: n % 2 === 0 }),
      events = [];
    let down = true, // it begins on a spot
      left = Math.floor(random() ** 2 * 140); // and stays as it is for this many more steps
    for (let i = 0; i < 60 * 60 && run.phase !== "set"; i++) {
      let press = i === 0;
      if (i > 0 && left-- <= 0) {
        down = !down;
        press = down;
        left = Math.floor(random() ** 2 * (down ? 140 : 100));
        if (down && random() < 0.3) down = false; // a press that is over before the next step
      }
      run.update(STEP, { tap: i === 0 ? SPOTS[n % 2] : null, hold: down, press });
      events.push(...run.drainEvents());
    }
    assert.equal(run.phase, "set", `finger ${n}: the glue sets in the end`);
    assert.ok(run.glue >= least - 1e-9, `finger ${n} ends with ${run.glue}`);
    assert.ok(count(events, "wait") <= 1 && count(events, "glued") === 1, `finger ${n}`);
    lowest = Math.min(lowest, run.glue);
    waited += count(events, "wait");
  }
  assert.ok(lowest < least + 0.02, `and some of them do end with hardly more than that: ${lowest}`);
  assert.ok(waited > 50, `${waited} of them were slow to leave the spot`);
  // A plan may ask for less: its stand-in is sure where it lifts.
  const plan = new Run();
  play(plan, (r) => autoplay(r, readPlan("top:10")));
  assert.ok(plan.results.top.glue === GLUE.min && GLUE.min < least);
});

test("a run played with taps: squirts make the same run as a held finger, and a tube nobody squeezes still gets its glue", () => {
  /** A player who only ever taps: the spot the bike looks at, then the tube `squirts` times. The stand-in rider rides. */
  const tapper = (squirts, gap = Math.round(0.15 / STEP)) => {
    let left = 0,
      wait = 0;
    return (run) => {
      if (run.phase === "bench") {
        left = squirts;
        wait = 0;
        return run.t >= 1.1 ? { tap: run.suggest, press: true } : {};
      }
      if (run.phase === "glue" && left > 0 && wait-- <= 0) {
        left--;
        wait = gap - 1;
        return { press: true };
      }
      return run.phase === "ride" ? { hold: pilot(run.ride) } : {};
    };
  };
  const tapped = new Run(),
    events = play(tapped, tapper(6)),
    kept = new Run();
  play(kept, (r) => autoplay(r, readPlan("top:105,belly:105,front:105")));
  assert.ok(tapped.done && kept.done);
  assert.deepEqual(tapped.order, ["top", "belly", "front"]);
  assert.deepEqual(events.filter((e) => e.type === "squeeze"), Array(3).fill({ type: "squeeze", waiting: true }));
  assert.ok(SPOTS.every((spot) => gluePerfect(tapped.results[spot].glue) && gluePerfect(kept.results[spot].glue)));
  assert.equal(tapped.stars, 9);
  assert.equal(tapped.score, kept.score, "just enough is just enough, however it got there");
  // Only the spots are tapped, never the tube: each one squeezes by itself after a while, and the run still ends.
  const lazy = new Run(),
    seen = play(lazy, tapper(0));
  assert.ok(lazy.done);
  assert.ok(seen.filter((e) => e.type === "pick").length === 3 && seen.filter((e) => e.type === "pick").every((e) => !e.auto));
  assert.deepEqual(seen.filter((e) => e.type === "squeeze"), Array(3).fill({ type: "squeeze", waiting: true }));
  assert.ok(SPOTS.every((spot) => Math.abs(lazy.results[spot].glue - IMPATIENT.glue) < 0.02), "with a fair amount of glue each time");
  assert.ok(lazy.time < kept.time + 3 * (IMPATIENT.squeeze + 1), `took ${lazy.time.toFixed(0)}s`);
  assert.ok(validRecord(makeRecord(lazy, "Sir Squeeze", "taps")));
});

test("a run played with slow presses: the tube waits every time, and patience or a few squirts do the rest", () => {
  /** A player who presses the spot the bike looks at for `seconds`, lifts, and a second later taps the tube `squirts` times. The stand-in rider rides. */
  const presser = (seconds, squirts, gap = Math.round(0.4 / STEP)) => {
    let down = 0,
      left = 0,
      wait = 0;
    return (run) => {
      if (run.phase === "bench") {
        if (run.t < 1.1) return {};
        down = Math.round(seconds / STEP) - 1; // the finger stays for this many more steps
        left = squirts;
        wait = Math.round(1 / STEP);
        return { tap: run.suggest, hold: true, press: true };
      }
      if (down > 0) {
        down--;
        return { hold: true };
      }
      if (run.phase === "glue" && left > 0 && wait-- <= 0) {
        left--;
        wait = gap - 1;
        return { press: true };
      }
      return run.phase === "ride" ? { hold: pilot(run.ride) } : {};
    };
  };
  // Three presses of 0.6 seconds and nothing else. Each used to end with 15 percent of glue; now the tube waits each
  // time and squeezes by itself in the end, and the run is, to the step, the one that quick taps make.
  const patient = new Run(),
    seen = play(patient, presser(0.6, 0)),
    quick = new Run();
  play(quick, presser(STEP, 0));
  assert.ok(patient.done && quick.done);
  assert.deepEqual(patient.order, ["top", "belly", "front"]);
  assert.deepEqual(seen.filter((e) => ["pick", "squeeze", "wait"].includes(e.type)).map((e) => (e.type === "pick" ? e.spot : e.type === "squeeze" ? e.waiting : e.type)), ["top", false, "wait", "belly", false, "wait", "front", false, "wait"]);
  assert.ok(SPOTS.every((spot) => patient.results[spot].glue === ALONE.glue && quick.results[spot].glue === ALONE.glue), "as much glue as a tube gives by itself, each time");
  assert.deepEqual([patient.score, patient.stars, patient.collected, patient.time], [quick.score, quick.stars, quick.collected, quick.time]);
  assert.ok(patient.score > 0 && validRecord(makeRecord(patient, "Sir Squeeze", "slow")));
  // The same three presses and then five taps on the tube, as the hand shows: 15 percent from the press and five squirts.
  const copied = new Run();
  play(copied, presser(0.6, 5));
  assert.ok(copied.done && SPOTS.every((spot) => Math.abs(copied.results[spot].glue - (0.15 + 5 * GLUE.squirt)) < 1e-9), JSON.stringify(copied.results.top));
  assert.ok(copied.score > patient.score * 1.5, `${copied.score} points instead of ${patient.score}`);
  // A press of 0.8 seconds and five taps are just enough on every spot, and worth what a finger that never lifted gets.
  const helped = new Run(),
    events = play(helped, presser(0.8, 5)),
    kept = new Run();
  play(kept, (r) => autoplay(r, readPlan("top:105,belly:105,front:105")));
  assert.ok(helped.done && kept.done && SPOTS.every((spot) => gluePerfect(helped.results[spot].glue)));
  assert.deepEqual([count(events, "wait"), count(events, "perfect"), helped.stars], [3, 3, 9]);
  assert.equal(helped.score, kept.score, "just enough is just enough, however it got there");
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
    return { run, events, text: JSON.stringify(events) };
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
  // Its finger stays down from the spot until there is as much glue as the plan says. The tube never waits for it,
  // so this is the run it was before the tube learnt to wait for a tap: the same points, stars, blocks and time.
  assert.deepEqual(a.events.filter((e) => e.type === "squeeze"), Array(3).fill({ type: "squeeze", waiting: false }));
  assert.deepEqual([a.run.score, a.run.collected, ALL.stars, a.run.results.front.smashed, Math.round(a.run.time * 100) / 100], [16970, 173, 235, 118, 75.67]);
  // "belly:30,top:170": the order and the glue in percent of just enough; what is missing is filled in, the front comes last.
  assert.deepEqual(readPlan("belly:30,top:170"), [{ spot: "belly", glue: 0.3 }, { spot: "top", glue: 1.7 }, DEMO_PLAN[2]]);
  assert.deepEqual(readPlan(""), DEMO_PLAN);
  assert.deepEqual(readPlan(null), DEMO_PLAN);
  assert.deepEqual(readPlan("front:50,nonsense,belly,top:9999,top:20").map((step) => [step.spot, step.glue]), [["belly", DEMO_PLAN[1].glue], ["top", GLUE.max], ["front", 0.5]]);
  const own = log(readPlan("belly:30,top:170"));
  assert.deepEqual(own.run.order, ["belly", "top", "front"]);
  assert.ok(own.run.results.belly.early && own.run.results.top.toys === 3);
  assert.ok(Math.abs(own.run.results.belly.glue - 0.3) < 0.02 && Math.abs(own.run.results.top.glue - 1.7) < 0.02);
  // A plan can ask for a drop and gets one: the finger lifts as the wheel arrives.
  const drop = log(readPlan("top:10"));
  assert.ok(drop.run.done && drop.run.results.top.glue === GLUE.min && drop.run.results.top.early);
  // No finger can choose that: lifted as early as this, a finger was slow to leave the spot. The stand-in says that it
  // is sure, so the tube never waits for it, whatever the plan asks for. The very same finger without that word waits.
  const low = readPlan("top:10,belly:45,front:60"),
    planned = log(low);
  assert.deepEqual(planned.events.filter((e) => e.type === "squeeze" || e.type === "wait"), Array(3).fill({ type: "squeeze", waiting: false }));
  assert.equal(planned.run.results.top.glue, GLUE.min);
  assert.ok(Math.abs(planned.run.results.belly.glue - 0.45) < 0.02 && Math.abs(planned.run.results.front.glue - 0.6) < 0.02);
  const unsure = new Run(),
    heard = play(unsure, (r) => {
      const finger = autoplay(r, low);
      return { tap: finger.tap, hold: finger.hold };
    });
  assert.ok(unsure.done && count(heard, "wait") === 3);
  assert.ok(SPOTS.every((spot) => unsure.results[spot].glue === ALONE.glue), "and squeezes by itself each time");
  assert.equal(count(a.events, "wait"), 0, "the tube never waits for the run that plays itself");
  const bench = new Run();
  for (let i = 0; i < 60 * 5 && bench.phase !== "glue"; i++) bench.update(STEP, autoplay(bench, DEMO_PLAN));
  assert.deepEqual(autoplay(bench, DEMO_PLAN), { hold: true, sure: true });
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

test("the page: a tap that is over between two steps reaches the rules, and the words say how the glue is squeezed", () => {
  const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
  const html = read("game.html"),
    js = read("game.js");
  // The page remembers that a finger or a key came down, hands that to the next step of the rules and forgets it again.
  assert.equal(js.match(/^\s*pressed = true;$/gm)?.length, 2, "on pointerdown and on keydown");
  assert.match(js, /\{ hold: holding\(\), tap, press: pressed \};\s+tap = null;\s+pressed = false;/);
  assert.ok(!/\bsure\b/.test(js), "only the stand-in is sure where it lifts: the page never says so for a real finger");
  assert.match(js, /case "squeeze":\s+say\(t\("sayGlue"\)\);/, "whoever cannot see the hand at the tube is told what it shows");
  const words = (lang) => {
    const from = js.indexOf(`  ${lang}: {`);
    return Object.fromEntries([...js.slice(from, js.indexOf("\n  },", from)).matchAll(/^    (\w+): "(.*)",$/gm)].map((m) => [m[1], m[2]]));
  };
  const en = words("en"),
    de = words("de");
  // The workbench only asks for a tap. How the glue is squeezed is said when the tube is there: a tap or a hold.
  assert.ok(!/hold|halte/i.test(en.sayBench + de.sayBench), "no finger has to stay on the spot");
  assert.ok(/tap/i.test(en.sayGlue) && /hold/i.test(en.sayGlue) && /tipp/i.test(de.sayGlue) && /halte/i.test(de.sayGlue));
  assert.ok(en.keys.includes("tap for a squirt, hold for more") && de.keys.includes("tippen für einen Spritzer, halten für mehr"));
  // What the page shows before its script has run is the English text, word for word.
  const own = [...html.matchAll(/data-t="(\w+)">([^<]*)</g)];
  assert.equal(own.length, html.match(/data-t="/g).length);
  for (const [, key, text] of own) assert.equal(text, en[key], `the page's own text for ${key}`);
});

test("the picture: a hand presses the waiting tube until a finger has been there, then a ring runs down", async () => {
  const { Renderer } = await import(dir + "render.js?v=3");
  // The workbench is drawn on a sheet that only writes down what was drawn. Two things are looked for: the hand, which is
  // the one thing there that is drawn a quarter larger than life, and the ring, the one arc of 12 units that is drawn backwards.
  const drawn = [];
  const sheet = new Proxy({}, {
    get: (own, name) => (name in own ? own[name] : (...args) => (drawn.push([name, ...args]), String(name).startsWith("create") ? { addColorStop() {} } : undefined)),
    set: (own, name, value) => ((own[name] = value), true),
  }); // prettier-ignore
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    const renderer = new Renderer({ getContext: () => sheet });
    renderer.resize(width, height);
    const picture = (run, how = {}) => {
      drawn.length = 0;
      renderer.draw(run, STEP, { hints: true, ...how });
      const rings = drawn.filter(([name, , , r, , , backwards]) => name === "arc" && r === 12 && backwards === true);
      return { hands: drawn.filter(([name, x, y]) => name === "scale" && x === 1.25 && y === 1.25).length, rings: rings.length, left: rings.length ? (rings[0][4] - rings[0][5]) / (2 * Math.PI) : 0 };
    };
    const nothing = { hands: 0, rings: 0, left: 0 },
      label = `${width}×${height}`;
    // A tap: the tube waits, and a hand shows what to do, also for a player who asked for less movement.
    const { run } = arrive(TAP);
    assert.deepEqual(picture(run), { hands: 1, rings: 0, left: 0 }, label);
    assert.deepEqual(picture(run, { calm: true }), { hands: 1, rings: 0, left: 0 }, label);
    assert.deepEqual(picture(run, { hints: false }), nothing, `${label}: a run that plays itself explains nothing`);
    // A finger has been there: the hand is gone and a full ring stands around the joint. It runs down until the glue sets.
    run.update(STEP, { press: true });
    const full = picture(run);
    assert.deepEqual([full.hands, full.rings], [0, 1], label);
    assert.ok(Math.abs(full.left - 1) < 1e-9, `${label}: ${full.left}`);
    for (let k = 0; k < Math.round(GLUE.rest / 2 / STEP); k++) run.update(STEP, {});
    const half = picture(run);
    assert.ok(half.rings === 1 && Math.abs(half.left - 0.5) < 0.03, `${label}: ${half.left}`);
    // While glue comes out there is no ring: the tube itself is at work.
    run.update(STEP, { press: true, hold: true });
    assert.deepEqual(picture(run), nothing, label);
    run.update(STEP, {});
    assert.equal(picture(run).rings, 1, label);
    squeeze(run, [], () => ({}));
    assert.deepEqual([run.phase, picture(run)], ["set", nothing], label);
    // Neither is shown to a finger that never left the spot, nor at a tube that squeezes by itself.
    const kept = arrive(() => ({ hold: true })).run;
    assert.deepEqual([kept.phase, kept.through, picture(kept)], ["glue", true, nothing], `${label}: as the wheel arrives`);
    kept.update(STEP, { hold: true });
    assert.deepEqual([kept.phase, kept.pouring, picture(kept)], ["glue", true, nothing], label);
    // A finger that was only slow to leave the spot is shown the hand after all, the moment it lifts, and the ring once it has pressed the tube.
    kept.update(STEP, {});
    assert.deepEqual([kept.phase, kept.through, kept.glue > GLUE.min, picture(kept)], ["glue", false, true, { hands: 1, rings: 0, left: 0 }], label);
    assert.deepEqual(picture(kept, { hints: false }), nothing, label);
    kept.update(STEP, { press: true });
    assert.deepEqual([picture(kept).hands, picture(kept).rings], [0, 1], label);
    // One that has squeezed as much as the tube gives by itself is shown neither: the glue sets as it lifts.
    const enough = slow(FLIGHT + Math.round(1 / STEP), { stop: 0 }).run;
    assert.deepEqual([enough.phase, enough.through, enough.glue >= IMPATIENT.glue, picture(enough)], ["glue", true, true, nothing], label);
    enough.update(STEP, {});
    assert.deepEqual([enough.phase, picture(enough)], ["set", nothing], label);
    const alone = arrive(TAP).run;
    for (let k = 0; k < 60 * 20 && !alone.auto; k++) alone.update(STEP, {});
    assert.deepEqual([alone.phase, alone.auto, picture(alone)], ["glue", true, nothing], label);
    const itself = new Run();
    for (let k = 0; k < 60 * 20 && itself.phase !== "glue"; k++) itself.update(STEP, {});
    assert.deepEqual([itself.phase, itself.auto, picture(itself)], ["glue", true, nothing], label);
  }
});

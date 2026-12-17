import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Bout, autoplay, TOYS, STAGES, PUNCH, PAUSE, KNOCKOUT, MAX_SCORE, HARDEST, RULESET, bonusAt, pointsFor, mostPoints, leastTime, toyOf } from "../games/ari_the_boxer/claude_fable_5_2/sim.js";
import { validRecord, compareRecords, makeRecord, rules, BOARD, NAMES, WORDS } from "../games/ari_the_boxer/claude_fable_5_2/records.js";

const at = (file) => new URL(`../games/ari_the_boxer/claude_fable_5_2/${file}`, import.meta.url);
const read = (file) => readFileSync(at(file), "utf8");

/** One toy that takes a lot and keeps its bonus for a long time: the rules of a punch without a knockout or a tired toy in the way. */
const DUMMY = [{ id: "racer", hits: 5000, bonus: 2000, par: 10000 }];
/** A bout at its first bell. Returns the bout and the time of the bell. */
function ringing(lineup = DUMMY) {
  const bout = new Bout(lineup);
  bout.start(0);
  bout.tick(PAUSE.arrive);
  assert.equal(bout.phase, "fight");
  return bout;
}
/** Boxes a whole bout with both fists in turn, `rate` punches a second, and keeps everything the rules said on the way. */
function box(rate = 8, lineup = TOYS, step = 1 / 120) {
  const bout = new Bout(lineup), events = [...bout.start(0)];
  let now = 0, next = 0, side = 1;
  while (bout.phase !== "over" && now < 3600) {
    now += step;
    events.push(...bout.tick(now));
    if (bout.phase === "fight" && now >= next) {
      side = -side;
      events.push(...bout.punch(now, side).events);
      next = now + 1 / rate;
    }
  }
  return { bout, events };
}

// ---------- the rules ----------

test("a toy arrives, the bell rings a moment later, and until then he boxes the air", () => {
  const bout = new Bout();
  assert.equal(bout.phase, "ready");
  assert.deepEqual(bout.start(0), [{ type: "arrive", round: 0, toy: "racer" }]);
  assert.deepEqual(bout.start(1), [], "a bout begins once");
  const early = bout.punch(1, 1);
  assert.equal(early.thrown, true);
  assert.equal(early.counted, false, "the bell has not rung");
  assert.equal(bout.left, 1);
  assert.equal(bout.bonus(1), TOYS[0].bonus, "and the bonus has not begun to run");
  assert.deepEqual(bout.tick(PAUSE.arrive - 0.01), []);
  assert.deepEqual(bout.tick(PAUSE.arrive), [{ type: "bell", round: 0 }]);
  const first = bout.punch(PAUSE.arrive + 0.5, -1);
  assert.deepEqual({ thrown: first.thrown, counted: first.counted, hit: first.hit, combo: first.combo, side: first.side }, { thrown: true, counted: true, hit: 1, combo: 1, side: -1 });
  assert.equal(bout.punches, 1);
  assert.ok(Math.abs(bout.left - (1 - 1 / TOYS[0].hits)) < 1e-12);
});

test("a fist has to come back before it is thrown again, the other can follow sooner, and a tap that comes too soon is no punch", () => {
  const bout = ringing(), t = 10;
  assert.equal(bout.punch(t, 1).counted, true);
  assert.equal(bout.punch(t + PUNCH.gap - 0.005, -1).thrown, false, "too soon after any punch");
  assert.equal(bout.punch(t + PUNCH.gap + 0.005, -1).counted, true, "the other fist");
  assert.equal(bout.punches, 2);
  const again = ringing();
  again.punch(t, 1);
  assert.equal(again.punch(t + PUNCH.same - 0.005, 1).thrown, false, "the same fist is not back yet");
  assert.equal(again.punch(t + PUNCH.same + 0.005, 1).counted, true);
  // a tap that does not say which fist is the one that did not throw the last
  const either = ringing();
  assert.equal(either.punch(t, 0).side, 1);
  assert.equal(either.punch(t + 0.2, 0).side, -1);
  assert.equal(either.punch(t + 0.4, 0).side, 1);
  assert.ok(PUNCH.gap < PUNCH.same, "which is why two fists are faster than one");
});

test("punches in quick succession are a combination, each a little harder than the one before, and a pause ends it", () => {
  const bout = ringing();
  let t = 10;
  for (let n = 1; n <= PUNCH.most + 3; n++) {
    const r = bout.punch(t, 0);
    assert.equal(r.combo, n);
    assert.ok(Math.abs(r.hit - (1 + Math.min(n - 1, PUNCH.most) * PUNCH.build)) < 1e-12, `punch ${n} takes ${r.hit}`);
    t += 0.2;
  }
  assert.equal(bout.best, PUNCH.most + 3);
  const kept = bout.punch(t - 0.2 + PUNCH.keep - 0.001, 0);
  assert.equal(kept.combo, PUNCH.most + 4, "just in time");
  const late = bout.punch(t - 0.2 + PUNCH.keep * 2 + 0.01, 0);
  assert.equal(late.combo, 1);
  assert.equal(late.hit, 1);
  assert.equal(bout.best, PUNCH.most + 4, "the longest one is kept");
});

test("after forty punches his fists catch fire, hit twice as hard, and go out after four and a half seconds of boxing", () => {
  const bout = ringing();
  let t = 10, fired = null;
  for (let n = 1; n <= PUNCH.full; n++) {
    const r = bout.punch(t, 0);
    assert.equal(r.burning, false);
    assert.ok(Math.abs(bout.heat - (n < PUNCH.full ? n / PUNCH.full : 1)) < 1e-12);
    if (r.events.some((event) => event.type === "fire")) fired = n;
    t += 1; // slower than a combination, so every punch is a plain one
  }
  assert.equal(fired, PUNCH.full);
  assert.equal(bout.burn, PUNCH.burn);
  const hot = bout.punch(t, 0);
  assert.equal(hot.burning, true);
  assert.equal(hot.hit, PUNCH.fire);
  assert.equal(bout.heat, 1);
  assert.deepEqual(bout.tick(t - 1 + PUNCH.burn - 0.01), []);
  assert.deepEqual(bout.tick(t - 1 + PUNCH.burn + 0.01), [{ type: "cool" }]);
  const cold = bout.punch(t + 10, 0);
  assert.equal(cold.burning, false);
  assert.equal(cold.hit, 1);
  assert.equal(bout.charge, 1, "and the next fire is forty punches away again: the ones thrown while burning filled nothing");
  assert.equal(HARDEST, (1 + PUNCH.most * PUNCH.build) * PUNCH.fire);
});

test("fists burn only while a toy is being boxed: a fire goes with him into the next round", () => {
  const two = [{ id: "racer", hits: PUNCH.full + 1, bonus: 100, par: 10000 }, { id: "offroader", hits: 50, bonus: 100, par: 10000 }];
  const bout = ringing(two);
  let t = 10;
  for (let n = 1; n <= PUNCH.full; n++, t += 1) bout.punch(t, 0);
  const last = bout.punch(t, 0); // a second after the fire was lit
  assert.ok(last.events.some((event) => event.type === "ko"));
  assert.ok(Math.abs(bout.burn - (PUNCH.burn - 1)) < 1e-9);
  const bell = t + PAUSE.down + PAUSE.arrive;
  assert.deepEqual(bout.tick(bell).map((event) => event.type), ["arrive", "bell"]);
  assert.ok(Math.abs(bout.burn - (PUNCH.burn - 1)) < 1e-9, "nothing of it burned while he waited");
  assert.equal(bout.punch(bell + 0.5, 0).burning, true);
  assert.deepEqual(bout.tick(bell + PUNCH.burn - 1 + 0.01).map((event) => event.type), ["cool"]);
});

test("a toy gets worse six times, then it is done for, and the next one arrives", () => {
  const { bout, events } = box(8);
  assert.equal(bout.phase, "over");
  const rounds = [];
  for (const event of events) {
    if (event.type === "arrive") rounds.push({ toy: event.toy, types: [] });
    rounds.at(-1).types.push(event.type === "stage" ? `stage ${event.stage}` : event.type);
  }
  assert.deepEqual(rounds.map((round) => round.toy), TOYS.map((toy) => toy.id));
  for (const [i, round] of rounds.entries()) {
    const main = round.types.filter((type) => type !== "fire" && type !== "cool");
    assert.deepEqual(main, ["arrive", "bell", "stage 1", "stage 2", "stage 3", "stage 4", "stage 5", "stage 6", "ko", ...(i === TOYS.length - 1 ? ["over"] : [])], round.toy);
  }
  assert.deepEqual(STAGES, [...STAGES].sort((a, b) => a - b));
  assert.ok(STAGES.length === 6 && STAGES[0] > 0 && STAGES.at(-1) < 1);
  // what each knockout said is what the result says
  const kos = events.filter((event) => event.type === "ko");
  assert.deepEqual(kos.map((ko) => ko.last), [false, false, false, false, true]);
  assert.deepEqual(kos.map((ko) => ({ id: ko.toy, time: ko.time, bonus: ko.bonus })), bout.result().toys);
  for (const ko of kos) assert.equal(ko.points, ko.bonus + KNOCKOUT);
  assert.deepEqual(events.at(-1), { type: "over", score: bout.score, time: bout.time });
});

test("the end of a toy is watched for a moment, the astronaut's a little longer", () => {
  const one = (id) => {
    const bout = ringing([{ ...toyOf(id), hits: 1 }]);
    const ko = bout.punch(10, 1).events.find((event) => event.type === "ko");
    assert.ok(ko);
    assert.equal(bout.phase, "down");
    assert.equal(bout.left, 0);
    assert.equal(bout.punch(10.5, -1).counted, false, "there is nothing left to hit");
    return bout;
  };
  const car = one("racer");
  assert.deepEqual(car.tick(10 + PAUSE.down - 0.01), []);
  assert.deepEqual(car.tick(10 + PAUSE.down + 0.001).map((event) => event.type), ["over"]);
  const astronaut = one("astronaut");
  assert.deepEqual(astronaut.tick(10 + PAUSE.launch - 0.01), []);
  assert.deepEqual(astronaut.tick(10 + PAUSE.launch + 0.001).map((event) => event.type), ["over"]);
  assert.ok(PAUSE.launch > PAUSE.down);
});

// ---------- what a bout is worth ----------

test("a toy's bonus runs down evenly from the bell, and knocking it out banks what is left and 500 on top", () => {
  for (const toy of TOYS) {
    assert.equal(bonusAt(toy, 0), toy.bonus);
    assert.equal(bonusAt(toy, toy.par / 2), toy.bonus / 2);
    assert.equal(bonusAt(toy, toy.par), 0);
    assert.equal(bonusAt(toy, toy.par * 3), 0, "never less than nothing");
    assert.equal(toyOf(toy.id), toy);
  }
  assert.deepEqual(TOYS.map((toy) => toy.id), ["racer", "offroader", "hotrod", "monster", "astronaut"]);
  for (const [a, b] of TOYS.slice(1).map((toy, i) => [TOYS[i], toy])) assert.ok(b.hits > a.hits && b.bonus > a.bonus && b.par > a.par, "each one takes more and is worth more than the one before");
  assert.equal(KNOCKOUT, 500);
  assert.equal(mostPoints(), TOYS.reduce((sum, toy) => sum + toy.bonus, 0) + 5 * KNOCKOUT);
  assert.equal(MAX_SCORE, 22500);
  assert.equal(pointsFor(TOYS.map((toy) => toy.par)), 5 * KNOCKOUT);
  assert.equal(pointsFor([4, 4, 4, 4, 4]), TOYS.reduce((sum, toy) => sum + bonusAt(toy, 4), 0) + 5 * KNOCKOUT);
  // while a toy is being boxed, the bout says what its bonus is at that moment
  const bout = ringing(TOYS);
  assert.equal(bout.bonus(PAUSE.arrive), 2000);
  assert.equal(bout.bonus(PAUSE.arrive + 4), 1500);
  assert.equal(bout.clock(PAUSE.arrive + 4), 4);
});

test("the faster the five are knocked out, the more the bout is worth", () => {
  const rates = [2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14, 16.6];
  const results = rates.map((rate) => autoplay(rate).result());
  for (const [i, result] of results.entries()) {
    assert.equal(result.toys.length, 5, `${rates[i]} a second`);
    assert.equal(result.score, pointsFor(result.toys.map((toy) => toy.time)));
    assert.equal(result.score, result.toys.reduce((sum, toy) => sum + toy.bonus + KNOCKOUT, 0));
    assert.ok(Math.abs(result.time - result.toys.reduce((sum, toy) => sum + toy.time, 0)) < 1e-9);
    if (i) assert.ok(result.score > results[i - 1].score, `${rates[i]} a second is worth more than ${rates[i - 1]}`);
    if (i) assert.ok(result.time < results[i - 1].time);
  }
  assert.equal(results[0].score, 5 * KNOCKOUT, "two taps a second are too slow for any bonus, and nobody leaves with nothing");
  assert.ok(results.at(-1).score < MAX_SCORE, "no bout gets every bonus whole");
  // someone tapping about as fast as a grown-up does gets most of it, and a small child a good part
  assert.ok(autoplay(8).score > 16000 && autoplay(8).score < 18500);
  assert.ok(autoplay(3).score > 6000 && autoplay(3).score < 9000);
  // one fist alone is as good as two until a fist has to come back first
  assert.equal(autoplay(5, { hands: 1 }).score, autoplay(5).score);
  assert.ok(autoplay(12, { hands: 1 }).score < autoplay(12).score);
});

test("a toy that has outlasted its bonus tires, so a slow bout still ends, and no other bout is touched by it", () => {
  for (const rate of [1, 0.5, 0.25]) {
    const bout = autoplay(rate);
    assert.equal(bout.phase, "over", `${rate} a second`);
    assert.equal(bout.score, 5 * KNOCKOUT);
    // each toy is done for in well under the time its plain punches would have taken
    for (const [i, toy] of bout.result().toys.entries()) assert.ok(toy.time < (0.75 * TOYS[i].hits) / rate, `${toy.id} lasted ${toy.time} s at ${rate} a second`);
  }
  assert.ok(autoplay(1).time < 300);
  // before its bonus is gone no punch is harder than the hardest there is
  const { bout } = box(16.6);
  assert.ok(bout.result().toys.every((toy, i) => toy.time < TOYS[i].par));
  const slow = new Bout([{ id: "racer", hits: 1000, bonus: 100, par: 10 }]);
  slow.start(0);
  slow.tick(PAUSE.arrive);
  // (the punches are far enough apart to be no combination)
  assert.equal(slow.punch(PAUSE.arrive + 5, 1).hit, 1);
  assert.ok(Math.abs(slow.punch(PAUSE.arrive + 10, -1).hit - 1) < 1e-9, "at the moment the bonus is gone");
  assert.ok(Math.abs(slow.punch(PAUSE.arrive + 15, 1).hit - (1 + PUNCH.tire * 0.5)) < 1e-9, "half its time later");
  assert.equal(slow.punch(PAUSE.arrive + 500, -1).hit, PUNCH.worn, "and never more than that");
});

test("the same taps at the same moments give the same bout, however often the rules are asked the time", () => {
  // taps as a hand makes them: uneven, with pauses, now and then the same fist twice
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const taps = [];
  for (let t = 0.3; t < 200; t += rnd() < 0.04 ? 0.9 + rnd() : 0.05 + rnd() * 0.16) taps.push([t, rnd() < 0.85 ? (taps.length % 2 ? 1 : -1) : rnd() < 0.5 ? 1 : -1]);
  const play = (step) => {
    const bout = new Bout(), events = [...bout.start(0)];
    let now = 0;
    for (const [t, side] of taps) {
      if (step) for (; now + step < t; now += step) events.push(...bout.tick(now + step));
      events.push(...bout.punch(t, side).events);
      now = t;
      if (bout.phase === "over") break;
    }
    events.push(...bout.tick(1e6));
    return { result: bout.result(), events };
  };
  const often = play(1 / 120);
  assert.equal(often.result.toys.length, 5, "the taps are enough for all five");
  assert.ok(often.result.score > 5 * KNOCKOUT);
  assert.deepEqual(play(1 / 120), often);
  assert.deepEqual(play(1 / 7), often, "seven frames a second");
  assert.deepEqual(play(0), often, "asked only when a fist is thrown");
  assert.equal(JSON.stringify(autoplay(9).result()), JSON.stringify(autoplay(9).result()));
});

test("one toy alone can be boxed as well", () => {
  for (const toy of TOYS) {
    const bout = autoplay(8, { lineup: [toy] });
    assert.equal(bout.phase, "over");
    assert.deepEqual(bout.result().toys.map((t) => t.id), [toy.id]);
    assert.ok(bout.score > KNOCKOUT && bout.score <= toy.bonus + KNOCKOUT);
    assert.ok(bout.result().toys[0].time >= leastTime(toy));
  }
});

// ---------- records ----------

test("a bout becomes a record that says how long each toy lasted, and only a bout that could have been boxed is kept", () => {
  for (const rate of [16.6, 12, 8, 5, 3, 1, 0.25]) {
    const result = autoplay(rate).result(), record = makeRecord(result, "Ari", `bout-${rate}`);
    assert.deepEqual(Object.keys(record), ["id", "playerName", "score", "ms", "punches", "best", "ruleset"]);
    assert.deepEqual(record.ms, result.toys.map((toy) => Math.round(toy.time * 1000)));
    assert.equal(record.ruleset, RULESET);
    assert.equal(validRecord(record), true, `${rate} a second: ${JSON.stringify(record)}`);
    assert.ok(JSON.stringify(record).length < 400);
  }
  const good = makeRecord(autoplay(8).result(), "Ari", "bout");
  const bad = (change, why) => assert.equal(validRecord({ ...good, ...change }), false, why);
  bad({ score: good.score + 1 }, "the points are what the times are worth, no more");
  bad({ score: MAX_SCORE }, "nor every bonus whole");
  bad({ ms: good.ms.slice(0, 4) }, "all five toys");
  bad({ ms: good.ms.map((ms, i) => (i === 2 ? 900 : ms)), score: pointsFor(good.ms.map((ms, i) => (i === 2 ? 0.9 : ms / 1000))) }, "no toy goes down faster than punches count");
  bad({ ms: good.ms.map((ms) => ms + 0.5) }, "whole milliseconds");
  bad({ punches: 5 }, "nor with fewer punches than the hardest ones would take");
  bad({ punches: 100000 }, "nor more than fit into the time");
  bad({ best: good.punches + 1 }, "a combination is no longer than the bout");
  bad({ ruleset: RULESET + 1 }, "other rules, other list");
  bad({ playerName: "" }, "somebody boxed it");
  bad({ playerName: "x".repeat(17) });
  bad({ id: "" });
  assert.equal(validRecord(null), false);
  assert.equal(validRecord({}), false);
  // every toy at the least time there is: still not every bonus whole
  const least = TOYS.map((toy) => leastTime(toy));
  assert.ok(pointsFor(least) < MAX_SCORE);
  for (const [i, toy] of autoplay(16.6).result().toys.entries()) assert.ok(toy.time > least[i], `${toy.id}: as fast as punches count is not faster than the least time`);
});

test("more points come first; between equals, the bout with less boxing in it", () => {
  const a = makeRecord(autoplay(10).result(), "A", "a"), b = makeRecord(autoplay(6).result(), "B", "b"), c = makeRecord(autoplay(3).result(), "C", "c");
  assert.deepEqual([c, a, b].sort(compareRecords).map((r) => r.id), ["a", "b", "c"]);
  const slow = makeRecord(autoplay(1).result(), "D", "d"), slower = makeRecord(autoplay(0.5).result(), "E", "e");
  assert.equal(slow.score, slower.score);
  assert.deepEqual([slower, slow].sort(compareRecords).map((r) => r.id), ["d", "e"]);
});

test("the board is the site's, and the rankings are told what a bout is in both languages", () => {
  assert.equal(BOARD.id, "ari_the_boxer/claude_fable_5_2");
  assert.equal(BOARD.game, "Ari the Boxer");
  assert.equal(BOARD.edition, "Claude Fable 5.2");
  assert.equal(rules.valid, validRecord);
  assert.equal(rules.compare, compareRecords);
  assert.equal(rules.ceiling, MAX_SCORE);
  assert.ok(NAMES.length >= 6 && NAMES.every((name) => name.length > 0 && name.length <= 16) && new Set(NAMES).size === NAMES.length);
  const record = makeRecord(autoplay(8).result(), "Ari", "bout");
  assert.match(rules.row(record, "en").detail, /^\d+\.\d s of boxing, \d+ punches$/);
  assert.match(rules.row(record, "de").detail, /^\d+\.\d s geboxt, \d+ Schläge$/);
  for (const lang of ["en", "de"]) {
    assert.deepEqual(Object.keys(WORDS[lang].toys), TOYS.map((toy) => toy.id));
    const about = rules.about(lang);
    for (const number of [String(KNOCKOUT), String(PUNCH.full)]) assert.ok(about.includes(number), `${lang}: ${number}`);
  }
  assert.ok(rules.about("en").includes("2,000") && rules.about("en").includes("6,000") && rules.about("en").includes(String(PUNCH.keep)));
  assert.ok(rules.about("de").includes("2000") && rules.about("de").includes("6000") && rules.about("de").includes("0,8"));
  assert.equal(TOYS[0].bonus, 2000);
  assert.equal(TOYS.at(-1).bonus, 6000);
});

// ---------- Ari and the toys, built without a browser ----------

/** A canvas that takes every call and draws nothing: enough for the models, which paint their cloth and their liveries. */
function standInCanvas() {
  const gradient = { addColorStop() {} };
  const context = (canvas) =>
    new Proxy(
      { canvas },
      {
        get(target, key) {
          if (key in target) return target[key];
          if (["createLinearGradient", "createRadialGradient", "createConicGradient", "createPattern"].includes(key)) return () => gradient;
          if (key === "getImageData" || key === "createImageData") return (x, y, w, h) => ({ data: new Uint8ClampedArray((w ?? x) * (h ?? y) * 4), width: w ?? x, height: h ?? y });
          if (key === "measureText") return (text) => ({ width: String(text).length * 10 });
          return () => {};
        },
        set(target, key, value) {
          target[key] = value;
          return true;
        },
      },
    );
  return {
    createElement() {
      const canvas = { width: 300, height: 150, style: {} };
      canvas.getContext = () => (canvas.context ??= context(canvas));
      return canvas;
    },
  };
}
/** The models' modules, loaded once with the stand-in canvas in place of a page. */
let models = null;
async function build() {
  if (models) return models;
  globalThis.document ??= standInCanvas();
  const THREE = await import("../games/ari_the_boxer/claude_fable_5_2/lib/three.bundle.js");
  const { makeToy, TOY_IDS, materials } = await import("../games/ari_the_boxer/claude_fable_5_2/toys.js");
  const { Ari, PUNCH: ARM, BODY } = await import("../games/ari_the_boxer/claude_fable_5_2/ari.js");
  return (models = { THREE, makeToy, TOY_IDS, kit: materials(THREE), Ari, ARM, BODY });
}

test("Ari is a small boy with his fists up, and a punch gets to where it was thrown", async () => {
  const { THREE, Ari, ARM, BODY } = await build();
  const ari = new Ari(THREE);
  for (let i = 0; i < 60; i++) ari.update(1 / 60);
  const size = new THREE.Box3().setFromObject(ari.group);
  assert.ok(size.max.y > 0.85 && size.max.y < 0.98, `he is ${size.max.y} m tall with his hood up`);
  assert.ok(Math.abs(size.min.y) < 0.02, "and stands on the floor");
  // in his guard both fists are up, in front of him, one on each side
  for (const side of [-1, 1]) {
    const fist = ari.knuckles(side);
    assert.ok(fist.x * side > 0.05 && fist.y > BODY.hip + 0.15 && fist.z < 0, `fist ${side} at ${fist.toArray()}`);
  }
  // a punch at something within reach arrives when it is said to
  for (const [side, target] of [[1, [0.12, 0.72, -0.34]], [-1, [-0.12, 0.6, -0.36]]]) {
    const to = new THREE.Vector3(...target), wait = ari.punch(side, to, 1);
    assert.equal(wait, ARM.out);
    let nearest = Infinity, when = 0;
    for (let t = 1 / 240; t < 0.4; t += 1 / 240) {
      ari.update(1 / 240);
      const far = ari.knuckles(side).distanceTo(to);
      if (far < nearest) (nearest = far), (when = t);
    }
    assert.ok(nearest < 0.03, `fist ${side} gets within ${nearest} m`);
    assert.ok(Math.abs(when - wait) < 0.03, `after ${when} s`);
    for (let i = 0; i < 90; i++) ari.update(1 / 60);
    assert.ok(ari.knuckles(side).distanceTo(to) > 0.15, "and the fist comes back");
  }
  // every mood is a pose he can take without anything of him leaving the ground or the numbers
  for (const mood of ["guard", "ready", "flex", "cheer", "brace"]) {
    ari.setMood(mood);
    for (let i = 0; i < 90; i++) ari.update(1 / 60);
    const box = new THREE.Box3().setFromObject(ari.group);
    for (const v of [...box.min.toArray(), ...box.max.toArray()]) assert.ok(Number.isFinite(v), mood);
    assert.ok(box.max.y < 1.25 && box.min.y > -0.05, `${mood}: from ${box.min.y} to ${box.max.y}`);
  }
  ari.setMood("cheer");
  for (let i = 0; i < 90; i++) ari.update(1 / 60);
  for (const side of [-1, 1]) assert.ok(ari.knuckles(side).y > 0.8, "both fists over his head at the end");
});

test("each of the five toys can be hit from both sides, dents no deeper than its bodywork gives, and loses its parts in order", async () => {
  const { THREE, makeToy, TOY_IDS, kit } = await build();
  assert.deepEqual(TOY_IDS, TOYS.map((toy) => toy.id), "the toys that are built are the toys of the rules, in their order");
  for (const id of TOY_IDS) {
    const toy = makeToy(THREE, kit, id);
    for (const side of [-1, 1]) assert.ok(toy.zones.filter((zone) => zone.at[0] * side > 0.05).length >= 2, `${id}: places for fist ${side} beside his hood`);
    assert.ok(toy.vents.length > 0 && toy.colours.length > 0 && toy.stand.height > 0, id);
    assert.ok(["metal", "plastic", "rubber"].includes(toy.sound), id);
    assert.ok(toy.panels.length > 0, `${id} has bodywork that dents`);
    for (let stage = 1; stage <= 6; stage++) assert.ok(toy.parts.some((part) => part.stage === stage), `${id} loses something the ${stage}. time it gets worse`);
    assert.ok(toy.parts.some((part) => part.stage === 7), `${id} keeps something to the end`);

    const point = new THREE.Vector3(), into = new THREE.Vector3(0, 0, -1), shed = [];
    for (let stage = 1; stage <= 6; stage++) {
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        toy.aim(side, point);
        assert.ok(point.x * side > 0, `${id}: fist ${side} is aimed at its own side`);
        toy.hit(point, into, i % 5 === 4 ? 1.6 : 1, side);
        toy.update(1 / 60);
      }
      const before = shed.length;
      toy.worsen(stage, (part) => shed.push(part));
      toy.batter(stage);
      assert.equal(toy.stage, stage);
      assert.ok(shed.length > before, `${id}: something came off at ${stage}`);
      assert.ok(shed.slice(before).every((part) => part.stage <= stage));
      assert.equal(toy.parts.filter((part) => part.stage <= stage && !shed.includes(part)).length, 0, `${id}: everything due by ${stage} is off`);
    }
    // the dents are there, and none is deeper than the bodywork gives
    let moved = 0;
    for (const { mesh, home, give } of toy.panels) {
      const now = mesh.geometry.attributes.position.array;
      for (let i = 0; i < now.length; i += 3) {
        const off = Math.hypot(now[i] - home[i], now[i + 1] - home[i + 1], now[i + 2] - home[i + 2]);
        assert.ok(Number.isFinite(off) && off <= give * 1.001 + 1e-6, `${id}: a point of its bodywork is ${off} m from where it was (it gives ${give})`);
        if (off > 0.002) moved++;
      }
    }
    assert.ok(moved > 30, `${id}: ${moved} points of its bodywork were pushed in`);
    const last = [];
    toy.burst((part) => last.push(part));
    assert.equal(shed.length + last.length, toy.parts.length, `${id}: when it blows up, everything it still had goes`);
    assert.equal(new Set([...shed, ...last]).size, toy.parts.length);
  }
  assert.equal(makeToy(THREE, kit, "astronaut").ending, "launch", "the astronaut does not blow up: he leaves");
  assert.ok(makeToy(THREE, kit, "astronaut").nozzles.length === 2);
  for (const id of TOY_IDS.slice(0, 4)) assert.equal(makeToy(THREE, kit, id).ending, undefined);
});

// ---------- the page ----------

test("the page has everything its script asks for, in both languages", () => {
  const html = read("game.html"), js = read("game.js");
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const asked = new Set([...js.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]));
  assert.ok(asked.size > 25);
  for (const id of asked) assert.ok(ids.has(id), `game.js asks for #${id}`);
  // every word the page writes into itself exists twice: once in English, once in German
  const words = new Set([...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1]));
  assert.ok(words.size >= 8);
  for (const word of words) assert.equal([...js.matchAll(new RegExp(`^    ${word}: `, "gm"))].length, 2, `"${word}" in English and in German`);
  const keys = (lang) => {
    const block = js.slice(js.indexOf(`  ${lang}: {`), js.indexOf(lang === "en" ? "  de: {" : "let lang ="));
    return [...block.matchAll(/^    (\w+): /gm)].map((m) => m[1]);
  };
  assert.ok(keys("en").length > 30);
  assert.deepEqual(keys("de"), keys("en"), "the same words in the same order");
  assert.match(html, /<canvas id="stage" aria-label="[^"]+">/);
  assert.match(html, /<whattheai-shortlist class="shortlist" id="shortlist" tone="dark"><\/whattheai-shortlist>/);
  assert.match(html, /<whattheai-sign><\/whattheai-sign>/);
  assert.match(js, /rankings\.finish\(makeRecord\(result, player\.recordName, id\)/);
  assert.match(js, /rankings\.shortlist\(\$\("shortlist"\)\)/);
  assert.match(js, /ranked = toys === TOYS && !byItself/, "only a bout of all five that was boxed by hand is ranked");
});

test("nothing is fetched from another site, and what is not the game's own comes with its licence", () => {
  const own = ["make.js", "ari.js", "toykit.js", "toys.js", "fx.js", "stage.js", "sim.js", "records.js", "sound.js", "game.js", "game.css"];
  for (const file of own) {
    assert.ok(existsSync(at(file)), file);
    assert.ok(!/https?:\/\//.test(read(file)), `${file} names no other site`);
  }
  // each of the game's own modules is asked for under one address
  const versions = new Map();
  for (const file of own.filter((name) => name.endsWith(".js")))
    for (const [, name, version] of read(file).matchAll(/from "\.\/([\w./-]+\.js)\?v=(\d+)"/g)) {
      assert.ok(existsSync(at(name)), `${file} imports ${name}`);
      versions.set(name, (versions.get(name) ?? new Set()).add(version));
    }
  assert.ok(versions.size >= 9);
  for (const [name, seen] of versions) assert.equal(seen.size, 1, `${name} is imported as ?v=${[...seen].join(" and ?v=")}`);
  for (const file of ["lib/three.bundle.js", "lib/THREE-LICENSE.txt", "lib/three.bundle.js.LEGAL.txt", "lib/build.mjs", "lib/three.entry.mjs", "package.json", "README.md"]) assert.ok(existsSync(at(file)), file);
  assert.match(read("lib/THREE-LICENSE.txt"), /MIT License/);
  assert.match(readFileSync(new URL("../fonts/OFL-Anton.txt", import.meta.url), "utf8"), /SIL OPEN FONT LICENSE/);
  assert.ok(existsSync(new URL("../fonts/anton-latin-400-normal.woff2", import.meta.url)));
  assert.match(read("game.css"), /url\("\/fonts\/anton-latin-400-normal\.woff2"\)/);
  // no photo of him or of the toys is part of the game: there is no picture in its folder at all
  assert.ok(!existsSync(at("art")));
});

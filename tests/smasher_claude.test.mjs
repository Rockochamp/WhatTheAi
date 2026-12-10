// Project Smasher, Claude Fable 5.2 edition: the rules, the physics and the
// records. The smashes here are real ones: the same engine and the same steps
// as on the page, without the picture.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

globalThis.offensiveWords = SITE_BLOCKLIST; // names are checked against the site's real list
const dir = "../games/smasher/claude_fable_5_2/";
const { Smash, loadPhysics, TOYS, MATERIALS, COUNT, SLING, FLOOR, BLOCK, BOND, STEP, TRAVEL, SHORTEST, PASSES, STIFF, STAGE, GRAVITY, MOVED, REACH, REST, RULESET, MAX_SCORE, materialOf, toyOf, wallOf, wallStart, stiffness, launchSpeed, strokeTime, stepFor, dragOf, pullOf, poseOf, clampAngle, flightPath, comesDown, aimAt, tally, mostPoints } = await import(dir + "sim.js?v=2");
const { validRecord, makeRecord, compareRecords, NAMES, BOARD, WORDS, TOP_KMH, rules } = await import(dir + "records.js?v=2");
const { MEASURED } = await import(dir + "toys.data.js?v=1");
const { createRankings, nameAllowed } = await import("../js/rankings/rankings.js");
await loadPhysics();

const close = (a, b, by) => Math.abs(a - b) <= by;
/** Runs a smash until it is over. Returns what happened on the way. `watch` is shown the smash after every step. */
function finish(smash, limit = 40, watch = null) {
  const events = [], until = smash.time + limit;
  while (!smash.done && smash.time < until) {
    smash.step();
    events.push(...smash.drain());
    watch?.(smash);
  }
  return events;
}
/** One throw at the wall's face, at a part of its height, as hard as the sling goes. */
function throwAt({ toy, material, count, at = 0.6, power = 1, stand = 0.5, watch = null, look = null }) {
  const smash = new Smash({ toy, material, count });
  for (let i = 0; i < stand / STEP; i++) smash.step(); // the wall stands a moment, as it does while a player aims
  const angle = aimAt(smash.toyKind, smash.wallX + 0.02, Math.max(0.12, smash.wall.height * at), power);
  assert.ok(angle !== null, `${toy} reaches the wall of ${count}`);
  smash.aim(power, angle);
  assert.equal(smash.release(), true);
  const events = finish(smash, 40, watch);
  const result = smash.result();
  const seen = look?.(smash); // whatever a test wants to know of the smash before it is given back
  smash.free();
  return { result, events, seen };
}

/* ------------------------------------------------------------------ the rules */

test("a block weighs what its material and its size say", () => {
  assert.equal(BLOCK, 0.2);
  assert.deepEqual(MATERIALS.map((m) => m.id), ["styrofoam", "wood", "concrete", "steel", "gold"]);
  for (const m of MATERIALS) assert.ok(close(m.mass, m.density * 0.008, 1e-9), `${m.id}: eight litres of it`);
  assert.deepEqual(MATERIALS.map((m) => Number(m.mass.toFixed(2))), [0.2, 3.84, 19.2, 62.8, 154.4]);
  for (let i = 1; i < MATERIALS.length; i++) assert.ok(MATERIALS[i].mass > MATERIALS[i - 1].mass, "lightest first");
  for (const m of MATERIALS) assert.ok(m.friction > 0.2 && m.friction < 1 && m.bounce >= 0 && m.bounce < 0.6);
  assert.equal(materialOf("steel").id, "steel");
  assert.equal(materialOf("jelly").id, "wood", "an unknown material is wood");
  assert.ok(FLOOR.friction > 0 && GRAVITY === 9.81 && STEP === 1 / 120);
});

test("the toys are the measured ones, lightest first, each with an outline to collide with", () => {
  assert.deepEqual(TOYS.map((t) => t.id), ["alien", "blue", "teal", "hero", "dragon"]);
  for (let i = 1; i < TOYS.length; i++) assert.ok(TOYS[i].mass > TOYS[i - 1].mass);
  for (const toy of TOYS) {
    const measured = MEASURED[toy.id];
    assert.deepEqual(toy.hull, measured.hull);
    assert.ok(toy.hull.length >= 6 && toy.hull.length <= 14, `${toy.id}: ${toy.hull.length} corners`);
    const [w, h] = toy.size;
    for (const [x, y] of toy.hull) assert.ok(Math.abs(x) <= w * 0.62 && Math.abs(y) <= h * 0.62, `${toy.id}: the outline lies within the picture`);
    // the outline is round its own centre of area, so the toy turns about its middle
    let area = 0, cx = 0, cy = 0;
    toy.hull.forEach(([x, y], i) => {
      const [nx, ny] = toy.hull[(i + 1) % toy.hull.length];
      const cross = x * ny - nx * y;
      area += cross / 2;
      cx += (x + nx) * cross;
      cy += (y + ny) * cross;
    });
    assert.ok(close(Math.abs(area), toy.hullArea, 0.004), `${toy.id}: encloses ${toy.hullArea} m²`);
    assert.ok(Math.hypot(cx / (6 * area), cy / (6 * area)) < 0.01, `${toy.id}: centred`);
    assert.ok(toy.area <= toy.hullArea && toy.area > toy.hullArea * 0.6);
    assert.ok(toy.deep > 0.1 && toy.deep < 0.4 && toy.bounce > 0 && toy.bounce < 0.7);
    assert.ok(toy.lead === null || Math.abs(toy.lead) <= Math.PI / 2);
  }
  assert.equal(toyOf("hero").id, "hero");
  assert.equal(toyOf("unicorn").id, "blue", "an unknown toy is the blue racer");
  assert.equal(poseOf(toyOf("alien"), 1), 0, "the alien stays upright whichever way it is thrown");
  assert.equal(poseOf(toyOf("blue"), 0.4), 0.4, "a car goes nose first");
  assert.ok(close(poseOf(toyOf("hero"), 0.4), 0.4 - Math.PI / 2, 1e-12), "the hero goes head first");
});

test("a wall is laid course by course, a little wider than high, every second course set over", () => {
  assert.deepEqual([wallOf(1).cols, wallOf(1).rows, wallOf(1).count], [1, 1, 1]);
  assert.deepEqual([wallOf(2).cols, wallOf(2).rows], [2, 1]);
  assert.deepEqual([wallOf(150).cols, wallOf(150).rows], [14, 11]);
  assert.deepEqual([wallOf(1000).cols, wallOf(1000).rows], [36, 28]);
  for (const [asked, got] of [[0, 1], [-5, 1], ["many", 1], [undefined, 1], [3.6, 4], [5000, 1000], [1000, 1000]]) assert.equal(wallOf(asked).count, got, String(asked));
  assert.deepEqual([COUNT.min, COUNT.max], [1, 1000]);
  for (const n of [1, 2, 3, 7, 10, 50, 150, 333, 1000]) {
    const wall = wallOf(n);
    assert.equal(wall.spots.length, n * 2);
    assert.equal(wall.rows, Math.ceil(n / wall.cols));
    assert.ok(close(wall.height, wall.rows * BLOCK, 1e-9));
    if (n >= 10) assert.ok(wall.width >= wall.height * 0.95 && wall.width <= wall.height * 1.6, `${n}: ${wall.width} wide, ${wall.height} high`);
    for (let i = 0; i < n; i++) {
      const x = wall.spots[i * 2], y = wall.spots[i * 2 + 1], row = Math.floor(i / wall.cols), col = i % wall.cols;
      assert.ok(close(y, (row + 0.5) * BLOCK, 1e-6), `${n}: block ${i} lies in course ${row}`);
      assert.ok(close(x, (col + 0.5 + (row % 2 ? BOND : 0)) * BLOCK, 1e-6), `${n}: block ${i} is set over in every second course`);
      assert.ok(x - BLOCK / 2 >= -1e-6 && x + BLOCK / 2 <= wall.width + 1e-6, "inside the wall's width");
    }
  }
  // The bond leaves every block's middle over the course below, so nothing tips off by itself.
  assert.ok(BOND > 0.25 && BOND < 0.5, "more than half of a block rests on one block below, the rest on the next");
  assert.ok(wallStart(wallOf(1000)) > wallStart(wallOf(10)), "a higher wall stands further from the sling");
  assert.ok(wallStart(wallOf(1)) > SLING.pull + 2, "and none within the sling's reach");
});

test("the sling is a spring: the same energy for every toy, so a light one leaves fast and a heavy one with more momentum", () => {
  for (const toy of TOYS) {
    const v = launchSpeed(toy, 1);
    assert.ok(close(0.5 * (toy.mass + SLING.band) * v * v, SLING.energy, 1e-6), `${toy.id}: all of the sling's energy`);
    assert.ok(close(launchSpeed(toy, 0.5), v / 2, 1e-9), "half the pull is half the speed, a quarter of the energy");
    assert.equal(launchSpeed(toy, 0), 0);
    assert.equal(launchSpeed(toy, 7), v, "a pull cannot be longer than the sling");
    // a quarter of the spring's period, whatever the pull
    assert.ok(close(strokeTime(toy), (Math.PI / 2) * Math.sqrt((toy.mass + SLING.band) / stiffness()), 1e-12));
    assert.ok(strokeTime(toy) > 0.01 && strokeTime(toy) < 0.06, "a strong spring: the stroke is over in hundredths of a second");
  }
  assert.ok(close(0.5 * stiffness() * SLING.pull ** 2, SLING.energy, 1e-6));
  for (let i = 1; i < TOYS.length; i++) {
    assert.ok(launchSpeed(TOYS[i], 1) < launchSpeed(TOYS[i - 1], 1), "the heavier, the slower");
    assert.ok(TOYS[i].mass * launchSpeed(TOYS[i], 1) > TOYS[i - 1].mass * launchSpeed(TOYS[i - 1], 1), "and the more momentum");
    assert.ok(strokeTime(TOYS[i]) > strokeTime(TOYS[i - 1]));
  }
  // Pulled all the way, every toy leaves at several hundred km/h: none under 300, and none faster than sound.
  const speeds = TOYS.map((toy) => Math.round(launchSpeed(toy, 1) * 3.6));
  assert.deepEqual(speeds, [861, 588, 563, 509, 339]);
  assert.ok(Math.min(...speeds) >= 300 && Math.max(...speeds) < 1200, `km/h: ${speeds}`);
  assert.equal(TOP_KMH, 861, "and no record can claim more");
  // a short pull is still a gentle throw: a tenth of the way gives the speeds of a hand
  assert.ok(launchSpeed(toyOf("dragon"), 0.1) * 3.6 < 40 && launchSpeed(toyOf("alien"), SLING.least) * 3.6 < 70);
});

test("a pull stays within the sling's reach and above the floor", () => {
  for (const toy of TOYS) {
    assert.deepEqual([pullOf(toy, 2, 0.3).power, pullOf(toy, -1, 0.3).power], [1, 0]);
    assert.equal(pullOf(toy, 0.5, -2).angle, SLING.low);
    assert.equal(pullOf(toy, 0.5, 3).angle, SLING.high);
    assert.equal(clampAngle(0.4), 0.4);
    for (let angle = SLING.low; angle <= SLING.high; angle += 0.05) {
      const pull = pullOf(toy, 1, angle), lies = poseOf(toy, pull.angle);
      const lowest = Math.min(...toy.hull.map(([x, y]) => pull.y + x * Math.sin(lies) + y * Math.cos(lies)));
      assert.ok(lowest > 0, `${toy.id} at ${angle.toFixed(2)}: its lowest corner is ${lowest.toFixed(3)} above the floor`);
      assert.ok(close(Math.hypot(pull.x - SLING.x, pull.y - SLING.y), pull.power * SLING.pull, 1e-9), "the pouch is pulled back along the line of the throw");
      assert.ok(pull.x <= SLING.x + 1e-9, "and never forward");
    }
    assert.ok(pullOf(toy, 1, 0.3).power === 1, "a flat throw can always be pulled all the way");
  }
});

test("light things feel the air", () => {
  const drag = (m) => dragOf(m.mass, BLOCK * BLOCK);
  assert.ok(drag(materialOf("styrofoam")) > 15 * drag(materialOf("wood")) && drag(materialOf("wood")) > 4 * drag(materialOf("concrete")));
  // styrofoam at 10 m/s is slowed by more than a g, steel by next to nothing
  assert.ok(drag(materialOf("styrofoam")) * 100 > GRAVITY && drag(materialOf("steel")) * 100 < 0.05);
  const range = (toy, pull, angle) => flightPath(toy, pull, angle, { seconds: 120, every: STEP }).at(-1)[0];
  const airless = (toy, pull, angle) => {
    const v = launchSpeed(toy, pull), vy = v * Math.sin(angle);
    return ((v * Math.cos(angle)) / GRAVITY) * (vy + Math.sqrt(vy * vy + 2 * GRAVITY * SLING.y));
  };
  const lost = (toy, pull) => 1 - range(toy, pull, 0.6) / airless(toy, pull, 0.6);
  // a fifth of the pull: the alien at 170 km/h, the truck at 70
  assert.ok(lost(toyOf("alien"), 0.2) > 0.25, `the alien falls well short of where it would land without air: ${lost(toyOf("alien"), 0.2).toFixed(2)}`);
  assert.ok(lost(toyOf("dragon"), 0.2) < 0.03, `the truck hardly notices: ${lost(toyOf("dragon"), 0.2).toFixed(3)}`);
  for (const pull of [0.2, 1]) for (let i = 1; i < TOYS.length; i++) assert.ok(lost(TOYS[i], pull) < lost(TOYS[i - 1], pull), "the heavier the toy, the less the air takes");
  // and at full pull the air is most of what stops any of them: drag grows with the square of the speed
  assert.ok(lost(toyOf("alien"), 1) > 0.85 && lost(toyOf("dragon"), 1) > 0.3, `${lost(toyOf("alien"), 1).toFixed(2)}, ${lost(toyOf("dragon"), 1).toFixed(2)}`);
  for (const toy of TOYS) assert.ok(lost(toy, 1) > 2 * lost(toy, 0.2));
});

test("the pen's dots are where the toy will be", () => {
  for (const toy of TOYS) {
    const smash = new Smash({ toy: toy.id, material: "wood", count: 1 });
    smash.aim(0.3, 1.05); // lobbed, so nothing is in its way for a while
    assert.equal(smash.release(), true);
    while (smash.phase === "stroke") smash.step();
    assert.equal(smash.phase, "fly");
    // one dot for every step: the engine and the pen cut the flight into the same steps, as short as the speed asks for
    const path = flightPath(toy, 0.3, 1.05, { seconds: 1, every: 0 });
    let worst = 0, n = 1;
    for (let flown = smash.dt; flown < 0.3; n++) {
      worst = Math.max(worst, Math.hypot(smash.toy[0] - path[n][0], smash.toy[1] - path[n][1]));
      assert.ok(close(smash.dt, stepFor(launchSpeed(toy, 0.3)), smash.dt * 0.2), "a flight is stepped by its speed");
      smash.step();
      flown += smash.dt;
    }
    assert.ok(n > 100 && worst < 0.01, `${toy.id}: within ${(worst * 1000).toFixed(1)} mm of the dots for ${n} steps`);
    assert.ok(close(smash.thrown.speed, launchSpeed(toy, 0.3), 1e-9) && close(smash.thrown.energy, 0.5 * toy.mass * smash.thrown.speed ** 2, 1e-6));
    smash.free();
  }
  const path = flightPath(toyOf("hero"), 0.2, 0.5, { seconds: 10 });
  assert.deepEqual(path[0], [SLING.x, SLING.y]);
  for (let i = 1; i < path.length; i++) assert.ok(path[i][0] > path[i - 1][0], "always forward");
  assert.ok(path.at(-1)[1] <= 0, "down to the floor");
  // dots by the clock: one every twentieth of a second, however short the steps between them
  const slow = flightPath(toyOf("hero"), 0.1, 0.5), fast = flightPath(toyOf("hero"), 1, 0.5, { seconds: 1 });
  assert.ok(close(Math.hypot(slow[1][0] - slow[0][0], slow[1][1] - slow[0][1]), launchSpeed(toyOf("hero"), 0.1) * 0.05, 0.05));
  assert.ok(close(Math.hypot(fast[1][0] - fast[0][0], fast[1][1] - fast[0][1]), launchSpeed(toyOf("hero"), 1) * 0.05, 0.3));
  // and no further than asked: the path ends with the first point past `reach`
  const short = flightPath(toyOf("hero"), 1, 0.1, { every: 0.004, reach: 6 });
  assert.ok(short.at(-1)[0] > 6 && short.at(-1)[0] < 6.1 && short.at(-2)[0] <= 6, `ends at ${short.at(-1)[0].toFixed(2)} m`);
});

test("a throw can be aimed at a point, and says so when the point is out of reach", () => {
  for (const toy of TOYS)
    for (const [x, y] of [[6.1, 0.15], [6.5, 1.3], [7.2, 3.4]]) {
      const angle = aimAt(toy, x, y, 1);
      assert.ok(angle !== null && angle >= SLING.low && angle <= SLING.high, `${toy.id} at (${x}, ${y})`);
      const path = flightPath(toy, 1, angle, { seconds: 6, every: STEP });
      // how near the path comes to the point: between two of its dots it is a straight stroke
      let near = Infinity;
      for (let i = 1; i < path.length; i++) {
        const [ax, ay] = path[i - 1], [bx, by] = path[i];
        const along = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        near = Math.min(near, Math.hypot(ax + (bx - ax) * along - x, ay + (by - ay) * along - y));
      }
      assert.ok(near < 0.01, `${toy.id}: passes (${x}, ${y}) within ${(near * 100).toFixed(1)} cm`);
    }
  // with a tenth of the pull the same toys reach as far as a hand throws
  assert.equal(aimAt(toyOf("dragon"), 90, 1, 0.1), null, "ninety metres is too far for the truck on a short pull");
  assert.ok(aimAt(toyOf("dragon"), 90, 1, 1) !== null, "and no distance at all on a full one");
  assert.equal(aimAt(toyOf("hero"), 7, 30, 0.1), null, "thirty metres up is out of a short pull's reach");
  for (const toy of TOYS) assert.equal(aimAt(toy, 2, 30, 1), null, "and nearly straight overhead is steeper than the sling goes");
});

test("a smash is worth the kilograms it moved times the metres, ten at most, and nothing for a tremble", () => {
  const wood = materialOf("wood");
  const home = new Float32Array([0, 0, 1, 0, 2, 0, 3, 0, 4, 0]);
  const now = new Float32Array([0.05, 0, 1.5, 0, 2, 30, 3, MOVED - 0.001, 4 + MOVED + 0.001, 0]);
  const worth = tally(wood, home, now);
  assert.equal(worth.smashed, 3, "more than half a block is what counts: 5 cm and a hair under half a block do not");
  assert.ok(close(worth.far, 30, 1e-6));
  assert.equal(worth.score, Math.round(wood.mass * (0.5 + REACH + MOVED + 0.001)));
  assert.equal(tally(wood, home, home).score, 0);
  assert.equal(tally(materialOf("gold"), home, now).score, Math.round(materialOf("gold").mass * (0.5 + REACH + MOVED + 0.001)), "the same throw of heavier blocks is worth more");
  assert.deepEqual(tally(wood, new Float32Array([0, 0]), new Float32Array([NaN, 0])), { score: 0, smashed: 0, far: 0 }, "a block that is nowhere scores nothing");
  for (const m of MATERIALS) {
    assert.equal(mostPoints(m, 1000), Math.round(m.mass * REACH * 1000));
    assert.equal(mostPoints(m, 5000), mostPoints(m, 1000));
  }
  assert.equal(MAX_SCORE, 1544000, "a thousand blocks of gold, each carried ten metres");
  assert.ok(MOVED === BLOCK / 2 && REACH === 10 && REST.longest <= 20 && REST.quiet >= 0.5);
});

/* ---------------------------------------------------------------- the physics */

test("a wall that is left alone stands where it was built, and comes to rest", () => {
  for (const [material, count] of [["wood", 1000], ["gold", 200], ["styrofoam", 200], ["steel", 1]]) {
    const smash = new Smash({ toy: "blue", material, count });
    for (let i = 0; i < 2.5 / STEP; i++) smash.step();
    let worst = 0;
    for (let i = 0; i < smash.count; i++) worst = Math.max(worst, Math.hypot(smash.place[i * 3] - smash.home[i * 2], smash.place[i * 3 + 1] - smash.home[i * 2 + 1]));
    assert.ok(worst < 0.008, `${count} of ${material}: the furthest any block has crept is ${(worst * 1000).toFixed(1)} mm`);
    assert.equal(smash.awake, 0, `${count} of ${material}: the engine has put every block to sleep`);
    assert.deepEqual([smash.result().score, smash.result().smashed, smash.phase], [0, 0, "aim"]);
    assert.deepEqual(smash.drain(), [], "and nothing was heard");
    smash.free();
  }
});

test("a pull that is too short is not a throw, and a throw cannot be taken back", () => {
  const smash = new Smash({ toy: "hero", material: "wood", count: 10 });
  assert.equal(smash.phase, "aim");
  smash.aim(SLING.least - 0.01, 0.3);
  assert.equal(smash.release(), false);
  assert.equal(smash.phase, "aim");
  const pull = smash.aim(0.8, 0.3);
  assert.deepEqual([pull.power, pull.angle], [0.8, 0.3]);
  assert.ok(close(smash.toy[0], SLING.x - Math.cos(0.3) * 0.8 * SLING.pull, 1e-6) && close(smash.toy[2], 0.3 - Math.PI / 2, 1e-6), "the hero lies in the pouch head first");
  assert.ok(close(smash.speed, launchSpeed(toyOf("hero"), 0.8), 1e-9));
  assert.equal(smash.release(), true);
  assert.equal(smash.phase, "stroke");
  assert.equal(smash.release(), false);
  smash.aim(0.2, 1);
  assert.equal(smash.pull.power, 0.8, "the sling is no longer in the hand");
  // the sling throws for a quarter of its swing, and the toy leaves at the fork
  const began = smash.time, stroke = strokeTime(toyOf("hero"));
  let steps = 0;
  while (smash.phase === "stroke") {
    assert.ok(smash.next <= stroke / 12 + 1e-12, "the stroke is cut into a dozen steps or more");
    smash.step();
    assert.ok(smash.toy[0] <= SLING.x + 1e-6 || smash.phase === "fly", "on the sling it never passes the fork");
    steps++;
  }
  assert.ok(steps >= 12 && close(smash.thrownAt - began, stroke, stroke / 12), `let go after ${(smash.thrownAt - began).toFixed(4)} s of ${stroke.toFixed(4)}`);
  assert.deepEqual(smash.drain().map((e) => e.type), ["release", "throw"]);
  smash.free();
});

test("a throw at a wall of wood: it is over in seconds, most of the wall is down, and the same throw does the same again", () => {
  const first = throwAt({ toy: "dragon", material: "wood", count: 150 });
  const r = first.result;
  assert.deepEqual([r.toy, r.material, r.blocks], ["dragon", "wood", 150]);
  assert.ok(r.smashed >= 135 && r.smashed <= 150, `${r.smashed} of 150 smashed`);
  assert.ok(r.score > 3500 && r.score <= mostPoints(materialOf("wood"), r.smashed), `${r.score} points`);
  assert.ok(close(r.weight, r.smashed * materialOf("wood").mass, 1e-6));
  assert.ok(r.far > 30 && r.seconds > 1 && r.seconds <= REST.longest + STEP);
  assert.ok(close(r.speed, launchSpeed(toyOf("dragon"), 1), 1e-9));
  assert.ok(r.hit && close(r.hit.speed, r.speed, r.speed * 0.05) && r.hit.time > 0.03 && r.hit.time < 0.2, "it meets the wall as fast as it left, a few hundredths of a second later");
  assert.ok(close(r.hit.energy, 0.5 * 240 * r.hit.speed ** 2, 1e-3));
  const kinds = first.events.map((e) => e.type);
  assert.deepEqual([kinds[0], kinds[1], kinds.at(-1)], ["release", "throw", "rest"]);
  assert.equal(kinds.filter((k) => k === "impact").length, 1, "the toy meets the wall once for the first time");
  assert.ok(kinds.indexOf("impact") > kinds.indexOf("throw") && kinds.filter((k) => k === "knock").length > 20, "and blocks knock into each other");
  for (const e of first.events.filter((e) => e.type === "knock")) assert.ok(e.blow > 0 && e.jolt > 1 && e.din >= e.blow && Number.isFinite(e.x + e.y));
  const again = throwAt({ toy: "dragon", material: "wood", count: 150 });
  assert.deepEqual([again.result.score, again.result.smashed, again.result.far], [r.score, r.smashed, r.far], "nothing is left to chance");
});

test("the heavier the blocks, the less of the wall gives way", () => {
  const down = MATERIALS.map((m) => throwAt({ toy: "hero", material: m.id, count: 120, at: 0.55 }).result);
  const smashed = down.map((r) => r.smashed);
  for (let i = 2; i < smashed.length; i++) assert.ok(smashed[i] < smashed[i - 1], `${MATERIALS[i].id}: ${smashed}`);
  assert.ok(smashed[0] > 105 && smashed[1] > 105 && smashed.at(-1) < 60, `styrofoam and wood fly, more than half of the gold stays: ${smashed}`);
  for (const r of down) assert.ok(r.hit && r.score <= mostPoints(materialOf(r.material), Math.max(1, r.smashed)));
  // and a block of styrofoam is slowed by the air on its way: none is thrown as far as a block of wood
  assert.ok(down[0].far < down[1].far, `styrofoam ${down[0].far.toFixed(1)} m, wood ${down[1].far.toFixed(1)} m`);
});

test("the harder the pull, the more gives way: a full one moves what a short one cannot", () => {
  // a truck at a wall of concrete, pulled a tenth, a third and all of the way
  const pulls = [0.1, 0.3, 1].map((power) => throwAt({ toy: "dragon", material: "concrete", count: 150, power }).result);
  for (let i = 1; i < pulls.length; i++) {
    assert.ok(pulls[i].score > 2 * pulls[i - 1].score && pulls[i].smashed > pulls[i - 1].smashed, pulls.map((r) => `${r.smashed}/${r.score}`).join(", "));
    assert.ok(pulls[i].hit.energy > 8 * pulls[i - 1].hit.energy, "the energy grows with the square of the pull");
  }
  assert.ok(pulls[0].smashed < 75 && pulls[2].smashed > 120, `a tenth of the pull leaves half the wall standing, all of it hardly a block: ${pulls.map((r) => r.smashed)}`);
  // Pulled all the way, the truck moves blocks of every material, and even the lightest toy knocks concrete and steel about.
  for (const m of MATERIALS) {
    const truck = throwAt({ toy: "dragon", material: m.id, count: 150 }).result;
    assert.ok(truck.smashed >= 40 && truck.hit.speed * 3.6 > 300, `the truck at 150 of ${m.id}: ${truck.smashed}`);
  }
  const alien = ["concrete", "steel"].map((material) => throwAt({ toy: "alien", material, count: 150 }).result);
  assert.ok(alien[0].smashed >= 50 && alien[1].smashed >= 10 && alien[0].hit.speed * 3.6 > 800, `the alien: ${alien.map((r) => r.smashed)}`);
  // What it has is speed, not weight: a wall of gold shrugs it off where the truck, with eight times its momentum, does not.
  const gold = throwAt({ toy: "alien", material: "gold", count: 150, at: 0.3, look: (smash) => Math.max(...Array.from({ length: smash.wall.cols }, (_, k) => smash.count - 1 - k).map((i) => Math.hypot(smash.place[i * 3] - smash.home[i * 2], smash.place[i * 3 + 1] - smash.home[i * 2 + 1]))) });
  assert.ok(gold.result.smashed <= 3 && gold.seen < 0.03, `gold, hit low by the alien: ${gold.result.smashed} smashed, the top course moved ${(gold.seen * 1000).toFixed(1)} mm at most`);
});

test("the faster things are, the shorter the steps: nothing near the wall gets through a block between two of them", () => {
  assert.ok(TRAVEL <= BLOCK / 4 && SHORTEST <= 1 / 4000 && SHORTEST < STEP / 20);
  assert.equal(stepFor(0), STEP);
  assert.equal(stepFor(TRAVEL / STEP), STEP, "up to 6 m/s a step is as long as it ever was");
  assert.ok(close(stepFor(100), TRAVEL / 100, 1e-12) && stepFor(1e6) === SHORTEST);
  for (const toy of TOYS) assert.ok(launchSpeed(toy, 1) * stepFor(launchSpeed(toy, 1)) <= TRAVEL + 1e-9, `${toy.id}: a quarter of a block in a step at full speed`);
  assert.ok(PASSES.least >= 2 && PASSES.most === 8 && STIFF.least === 240 && STIFF.most > STIFF.least);
  for (const [toy, material, count] of [["alien", "styrofoam", 200], ["dragon", "wood", 150], ["hero", "steel", 150]]) {
    let furthest = 0, most = 0, shortest = 1, late = 0, fastest = 0, was = 0;
    const { result, events } = throwAt({
      toy, material, count,
      watch(smash) {
        shortest = Math.min(shortest, smash.dt);
        if (was * smash.dt > TRAVEL * 1.0001 && smash.dt > SHORTEST * 1.0001) late++; // a step longer than the fastest thing before it allowed
        was = smash.busiest;
        const near = smash.wall.height + STAGE.busy;
        let energy = 0;
        for (let i = 0; i < smash.count; i++) {
          if (smash.out[i]) continue;
          const p = i * 3, speed2 = smash.velocity[i * 2] ** 2 + smash.velocity[i * 2 + 1] ** 2;
          if (smash.before[p + 1] < near) furthest = Math.max(furthest, Math.hypot(smash.place[p] - smash.before[p], smash.place[p + 1] - smash.before[p + 1]));
          energy += 0.5 * smash.material.mass * speed2;
          fastest = Math.max(fastest, Math.sqrt(speed2));
        }
        most = Math.max(most, energy);
        const passes = smash.world.integrationParameters.numSolverIterations;
        assert.ok(passes >= PASSES.least && passes <= PASSES.most && (smash.dt < STEP || passes === PASSES.most));
      },
    });
    assert.equal(late, 0, `${toy} at ${material}: every step was short enough for what was fastest`);
    assert.ok(shortest < STEP / 10 && shortest >= SHORTEST - 1e-12, `${toy} at ${material}: steps down to 1/${Math.round(1 / shortest)} s`);
    assert.ok(furthest < BLOCK / 2, `${toy} at ${material}: no block near the wall went further than ${(furthest * 100).toFixed(1)} cm in one step`);
    assert.ok(fastest > 40 && most < result.energy * 0.6 && result.hit.energy <= result.energy, `${toy} at ${material}: the blocks never had more than ${(most / result.energy).toFixed(2)} of the throw's energy`);
    assert.ok(Number.isFinite(result.score + result.far) && events.at(-1).type === "rest" && result.seconds <= REST.longest + STEP);
  }
  // a smash that is over is stepped as it always was
  const smash = new Smash({ toy: "blue", material: "wood", count: 20 });
  assert.equal(smash.next, STEP);
  smash.free();
});

test("what flies off the stage is finished on paper: it lies where it comes down, and nobody waits for it", () => {
  assert.ok(STAGE.beyond > REACH + 2 && STAGE.back > REACH, "a block that left the stage has been moved further than counts");
  const seen = (smash) => ({ left: smash.left, out: Array.from(smash.out), place: Array.from(smash.place), home: Array.from(smash.home), on: smash.bodies.map((body) => body.isEnabled()), from: smash.wallX - STAGE.back, to: smash.wallX + smash.wall.width + STAGE.beyond, toyOut: smash.toyOut, toy: Array.from(smash.toy) });
  const { result, seen: s } = throwAt({ toy: "dragon", material: "wood", count: 150, look: seen });
  assert.ok(s.left > 40 && s.left === s.out.reduce((a, b) => a + b, 0), `${s.left} of 150 blocks flew off`);
  let furthest = 0;
  s.out.forEach((out, i) => {
    const x = s.place[i * 3], y = s.place[i * 3 + 1];
    if (!out) return assert.ok(x >= s.from && x <= s.to && s.on[i], "what is still on the stage is still computed");
    assert.ok((x > s.to || x < s.from) && close(y, BLOCK / 2, 1e-6) && !s.on[i], `block ${i} lies on the floor beyond the stage, at ${x.toFixed(1)} m`);
    furthest = Math.max(furthest, Math.hypot(x - s.home[i * 2], y - s.home[i * 2 + 1]));
  });
  assert.ok(close(result.far, furthest, 1e-3) && result.far > 50, `the furthest came down ${result.far.toFixed(0)} m away`);
  assert.ok(result.score >= Math.round(s.left * materialOf("wood").mass * REACH), "and each of them counts its ten metres");
  assert.ok(result.seconds < 12, `it was over after ${result.seconds.toFixed(1)} s`);
  // where a thing comes down: the school formula when there is no air, and nearer with it
  const [x, y] = comesDown(0, 5, 10, 0, 0, GRAVITY);
  assert.ok(close(x, 10 * Math.sqrt(10 / GRAVITY), 0.1) && y === 0);
  assert.ok(comesDown(0, 5, 10, 0, 0.1, GRAVITY)[0] < x - 1 && comesDown(0, 0.1, 10, 0, 0, GRAVITY, 0.1)[0] === 0, "a thing that lies on the floor stays where it is");
  assert.ok(close(comesDown(3, 0.1, 0, 20, 0, GRAVITY, 0.1)[0], 3, 1e-9) && comesDown(3, 0.1, 5, 20, 0, GRAVITY, 0.1)[0] > 20, "thrown up, it comes down again");
  // A toy that goes through the wall and on is put where it comes down as well, and the round does not wait for it.
  const through = throwAt({ toy: "dragon", material: "styrofoam", count: 60, at: 0.5, look: seen });
  assert.ok(through.seen.toyOut && through.seen.toy[0] > through.seen.to && through.result.hit && through.result.seconds < 12);
});

test("a throw over the wall is a miss, and is not waited for long", () => {
  const smash = new Smash({ toy: "blue", material: "concrete", count: 10 });
  smash.aim(1, 1.1);
  smash.release();
  const events = finish(smash);
  const r = smash.result();
  assert.equal(smash.done, true);
  assert.deepEqual([r.score, r.smashed, r.hit], [0, 0, null]);
  assert.ok(!events.some((e) => e.type === "impact") && events.at(-1).type === "rest" && r.seconds < 2, `a miss that leaves the stage is over at once: ${r.seconds.toFixed(2)} s`);
  assert.ok(smash.toyOut && smash.toy[0] > smash.wallX + smash.wall.width + STAGE.beyond, "it came down far behind the wall");
  // a lob that stays over the stage is waited for, and comes down on it
  const lob = new Smash({ toy: "dragon", material: "concrete", count: 10 });
  lob.aim(0.12, 1.2);
  lob.release();
  finish(lob);
  assert.ok(lob.done && !lob.toyOut && lob.toy[1] < 1 && lob.result().seconds > 1.5, "a gentle lob lands on the stage");
  lob.free();
  // once it is over, more steps change nothing
  assert.equal(smash.advance(1), 0);
  smash.free();
});

test("the picture can be drawn between two steps", () => {
  const smash = new Smash({ toy: "teal", material: "wood", count: 30 });
  assert.equal(smash.advance(STEP * 2.5), 2);
  assert.ok(close(smash.between, 0.5, 1e-6));
  assert.equal(smash.advance(STEP * 0.75), 1);
  assert.ok(close(smash.between, 0.25, 1e-6), "what is left of the time is kept for the next picture");
  assert.equal(smash.advance(10, 4), 4, "never more steps at once than it was allowed");
  assert.ok(smash.between <= 1, "and what it could not keep up with is let go");
  assert.equal(smash.advance(10, 1000, 0), 1, "nor more than there is time for, though always one");
  // a short step is drawn between in the same way: the time is measured in steps of the length that comes next
  smash.aim(1, aimAt(smash.toyKind, smash.wallX + 0.02, smash.wall.height / 2, 1));
  smash.release();
  smash.advance(1, 3);
  assert.ok(smash.next < STEP / 4 && smash.dt < STEP / 4 && smash.phase !== "aim");
  smash.advance(0);
  assert.equal(smash.advance(smash.next * 2.5 - smash.spare, 100), 2);
  assert.ok(close(smash.between, 0.5, 0.05), `half a short step into the next: ${smash.between.toFixed(3)}`);
  // however much time there is, the call ends with the step in which the toy meets the wall: the picture can slow down from there
  assert.equal(smash.impact, null);
  const steps = smash.advance(5, 100000);
  assert.ok(steps > 20 && smash.impact && !smash.done, "it stopped at the wall");
  assert.ok(close(smash.time - smash.thrownAt, smash.impact.time, 1e-9) && smash.spare <= smash.next, "in the very step, and the time it did not use is let go");
  assert.ok(smash.advance(40, 100000) > 100 && smash.done, "the next call runs on to the end");
  assert.equal(smash.place.length, 90);
  assert.equal(smash.before.length, 90);
  smash.free();
});

/* ---------------------------------------------------------------- the records */

test("records: what a smash is, which are possible, and which of two is better", () => {
  const { result } = throwAt({ toy: "hero", material: "concrete", count: 60 });
  const record = makeRecord(result, "Mira", "smash-1");
  assert.ok(validRecord(record), JSON.stringify(record));
  assert.deepEqual([record.score, record.toy, record.material, record.blocks, record.smashed, record.ruleset], [result.score, "hero", "concrete", 60, result.smashed, RULESET]);
  assert.equal(record.far, Math.round(result.far * 100));
  assert.equal(record.kmh, Math.round(launchSpeed(toyOf("hero"), 1) * 3.6));
  assert.ok(record.score < rules.ceiling && rules.ceiling === MAX_SCORE);
  assert.ok(validRecord({ ...record, playerName: "Mister X" }) && validRecord({ ...record, playerName: "Anonymous" }), "any name the site allows");
  const most = mostPoints(materialOf("concrete"), record.smashed);
  for (const change of [{ playerName: "" }, { playerName: "x".repeat(17) }, { playerName: 5 }, { score: 0 }, { score: -1 }, { score: 1.5 }, { score: most + 1 }, { toy: "unicorn" }, { material: "jelly" }, { blocks: 0 }, { blocks: 1001 }, { smashed: 0 }, { smashed: 61 }, { far: 0 }, { far: 1.5 }, { far: 1000001 }, { kmh: 0 }, { kmh: 999 }, { kmh: TOP_KMH + 1 }, { ruleset: 0 }, { ruleset: RULESET - 1 }, { id: "" }, { id: "x".repeat(65) }])
    assert.ok(!validRecord({ ...record, ...change }), JSON.stringify(change));
  assert.ok(!validRecord(null) && !validRecord(undefined));
  assert.ok(validRecord({ ...record, score: most }), "every smashed block carried as far as counts is the most there is");
  assert.ok(validRecord({ ...record, toy: "alien", kmh: TOP_KMH, far: 1000000 }) && RULESET === 2, "the fastest toy at full pull, and a block that came down ten kilometres off");
  const strong = makeRecord({ ...result, speed: 9999, far: 99999 }, "Mira", "smash-2");
  assert.deepEqual([strong.kmh, strong.far], [TOP_KMH, 1000000], "what does not fit is cut to what does");
  // the best there can be at all fits the board
  assert.ok(validRecord({ ...record, material: "gold", blocks: 1000, smashed: 1000, score: MAX_SCORE }) && MAX_SCORE < 1e15);
  const higher = { ...record, score: record.score + 1 }, smaller = { ...record, blocks: record.blocks - 1 };
  assert.ok(compareRecords(higher, record) < 0 && compareRecords(record, higher) > 0);
  assert.ok(compareRecords(smaller, record) < 0, "between equals the smaller wall, which had less to give");
  assert.equal(compareRecords(record, { ...record }), 0);
  const memory = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = String(v); } }; // prettier-ignore
  const device = createRankings(BOARD, rules, { storage: memory, live: false });
  assert.ok(device.finish(record).persisted);
  device.finish({ ...record, id: "bad", playerName: "" });
  assert.deepEqual(device.device().map((r) => r.id), ["smash-1"]);
  assert.deepEqual(rules.row(record, "en"), { detail: "60 of concrete, Night hero" });
  assert.deepEqual(rules.row({ ...record, toy: "dragon", material: "wood", blocks: 150 }, "de"), { detail: "150 aus Holz, Drachenlaster" });
  for (const lang of ["en", "de"]) {
    assert.ok(rules.about(lang).length > 200 && !rules.about(lang).includes("ß"));
    assert.deepEqual(Object.keys(WORDS[lang].toys), TOYS.map((t) => t.id));
    assert.deepEqual(Object.keys(WORDS[lang].materials), MATERIALS.map((m) => m.id));
  }
  assert.deepEqual([BOARD.id, BOARD.game, BOARD.edition], ["smasher/claude_fable_5_2", "Project Smasher", "Claude Fable 5.2"]);
  assert.equal(NAMES.length, 8);
  for (const name of NAMES) assert.ok(name.length <= 16 && nameAllowed(name, SITE_BLOCKLIST), name);
  assert.deepEqual(rules.names, NAMES);
});

/* ------------------------------------------------------------------- the page */

test("the page: nothing from another site, nothing put together as markup, both languages complete", () => {
  const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
  const html = read("game.html"), js = read("game.js"), css = read("game.css");
  assert.ok(!/<script[^>]+src="https?:|<link[^>]+rel="(stylesheet|preload)"[^>]+href="https?:/.test(html), "no code, styles or fonts from other sites");
  assert.ok(!/cloudflareinsights/.test(html), "a game a small child plays is not counted by anyone else");
  for (const f of ["game.js", "render.js", "sim.js", "records.js"]) {
    assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\bfetch\(/.test(read(f)), `${f}: nothing put together as markup, nothing fetched by hand`);
    assert.ok(!/https?:\/\//.test(read(f).replace(/\/\/[^\n]*/g, "")), `${f}: no address of another site`);
  }
  assert.ok(!/<input[^>]+type="text"|<textarea/.test(html), "nobody has to type a name");
  assert.ok(!/url\(["']?https?:/.test(css));
  assert.match(css, /prefers-reduced-motion/);
  assert.match(js, /prefers-reduced-motion/);
  for (const id of js.match(/\$\("([\w-]+)"\)/g).map((m) => m.slice(3, -2))) assert.ok(html.includes(`id="${id}"`), `#${id} exists`);
  const block = (lang) => js.slice(js.indexOf(`  ${lang}: {`), js.indexOf("\n  },", js.indexOf(`  ${lang}: {`)));
  const keys = (lang) => [...block(lang).matchAll(/^    (\w+):/gm)].map((m) => m[1]).sort();
  assert.deepEqual(keys("en"), keys("de"));
  assert.ok(keys("en").length >= 40);
  assert.ok(!block("de").includes("ß"), "Swiss spelling");
  for (const key of html.match(/data-t="(\w+)"/g).map((m) => m.slice(8, -1))) assert.ok(keys("en").includes(key), `text for ${key}`);
  // What the page shows before its script has run is the English text, word for word.
  const words = Object.fromEntries([...block("en").matchAll(/^    (\w+): "(.*)",$/gm)].map((m) => [m[1], m[2]]));
  const own = [...html.matchAll(/data-t="(\w+)">([^<]*)</g)];
  assert.equal(own.length, html.match(/data-t="/g).length);
  for (const [, key, text] of own) assert.equal(text, words[key], `the page's own text for ${key}`);
  assert.match(js, /rankings\.finish\(mine/, "a finished smash goes to the rankings without a button");
  assert.match(js, /if \(itself\) [^;]*;\s+else if \(result\.score < 1\)[^;]*;\s+else \{[^}]*rankings\.finish\(mine/s, "but not one that played itself, nor one that moved nothing");
  assert.ok(!/btn-save/.test(js + html));
  assert.match(js, /query\.has\("demo"\)/, "?demo plays smash after smash hands-free");
  assert.ok(html.indexOf('id="btn-name"') < html.indexOf('id="result"'), "the name is there before the first smash");
  assert.match(html, /<whattheai-shortlist class="shortlist" id="shortlist" tone="light">/);
  assert.match(html, /<whattheai-sign><\/whattheai-sign>/);
  assert.match(html, /<html lang="en">/);
  // The four boxes of the plan's flow, in the order the plan had them.
  assert.deepEqual([...html.matchAll(/data-step="(\w+)"/g)].map((m) => m[1]), ["toy", "blocks", "build", "smash"]);
  // The toys are the family's own, under names of the game's own: no maker's and no character's name is written anywhere.
  const said = (html + js + css + read("records.js") + read("render.js") + read("sim.js")).replace(/shantell/gi, "");
  assert.ok(!/hot ?wheels|mattel|sonic|shadow the|hedgehog|batman|\bdc\b|sega|nintendo|lego/i.test(said));
  const seen = {};
  for (const f of ["sim.js", "render.js", "records.js", "game.js"])
    for (const m of read(f).matchAll(/from "(\.[^"]+)"/g)) {
      // one query per file, so a module is never loaded twice under two addresses
      const [file, query] = m[1].split("?");
      assert.match(query ?? "", /^v=\d+$/, `${f}: ${m[1]}`);
      const name = file.split("/").pop();
      assert.equal((seen[name] ??= query), query, `${name} is imported under two versions`);
    }
});

test("what the game ships with is all there: the toys' pictures, the materials, the two libraries and their licences", () => {
  const at = (f) => new URL(dir + f, import.meta.url);
  for (const toy of TOYS) {
    assert.equal(toy.image, `art/${toy.id}.webp`);
    assert.equal(toy.relief, `art/${toy.id}-relief.png`);
    for (const file of [toy.image, toy.relief]) assert.ok(existsSync(at(file)) && statSync(at(file)).size > 2000, file);
    assert.ok(statSync(at(toy.image)).size < 90_000, `${toy.image} is small enough for a phone`);
  }
  for (const name of MATERIALS.map((m) => m.id))
    for (const part of ["", "-n", "-r"]) {
      const file = `art/${name}${part}.webp`;
      assert.ok(existsSync(at(file)) && statSync(at(file)).size < 200_000, file);
    }
  for (const file of ["lib/three.bundle.js", "lib/physics.bundle.js", "lib/THREE-LICENSE.txt", "lib/RAPIER-LICENSE.txt", "lib/three.bundle.js.LEGAL.txt", "lib/build.mjs", "package.json", "README.md"]) assert.ok(existsSync(at(file)), file);
  // Rapier's WebAssembly, both builds, named in the script that loads them
  const loader = readFileSync(at("lib/physics.bundle.js"), "utf8");
  const wasm = [...loader.matchAll(/"\.\/(rapier2d[\w.-]*\.wasm)"/g)].map((m) => m[1]);
  assert.equal(wasm.length, 2, "one for browsers with SIMD and one for the others");
  for (const file of wasm) assert.equal(readFileSync(at(`lib/${file}`)).readUInt32LE(0), 0x6d736100, `${file} is WebAssembly`);
  assert.match(loader, /Apache-2\.0/);
  assert.match(readFileSync(at("lib/THREE-LICENSE.txt"), "utf8"), /MIT License/);
  assert.match(readFileSync(new URL("../fonts/OFL-ShantellSans.txt", import.meta.url), "utf8"), /SIL OPEN FONT LICENSE/);
  assert.ok(existsSync(new URL("../fonts/shantell-sans-latin-wght-normal.woff2", import.meta.url)));
});

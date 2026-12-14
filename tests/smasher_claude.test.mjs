// Project Smasher, Claude Fable 5.2 edition: the rules, the physics and the
// records. The smashes here are real ones: the same engine and the same steps
// as on the page, without the picture.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

globalThis.offensiveWords = SITE_BLOCKLIST; // names are checked against the site's real list
const dir = "../games/smasher/claude_fable_5_2/";
const { Smash, loadPhysics, TOYS, TANK_ROBOT, CHOICES, SHELL, depthIn, MATERIALS, COUNT, SLING, FLOOR, BLOCK, BOND, STEP, TRAVEL, SHORTEST, PASSES, STIFF, ENGINE, LOOSE, STAGE, DISTANCE, SOUND, HYPERSONIC, SLOWEST, FASTEST, FURTHEST, GRAVITY, MOVED, REST, RULESET, MAX_SCORE, materialOf, toyOf, wallOf, wallStart, roofOf, launchSpeed, pullFor, energyOf, strokeTime, strokeLeft, stepFor, passesFor, clockFor, reachOf, dragOf, pullOf, poseOf, clampAngle, flightPath, comesDown, aimAt, tally, mostPoints, faceOf } = await import(dir + "sim.js?v=7");
const { C, LIGHT, ATOMISE, BLAST, FATE, excessOf, betaOf, lightSpeed, lightPull, lightEnergy, sweep, caught, reachTime, reachOf: fireReach, spentAt, pushOf, fireOn, lightShot, whereAt, filmOf } = await import(dir + "light.js?v=3");
const { validRecord, makeRecord, compareRecords, NAMES, BOARD, WORDS, TOP_KMH, rules } = await import(dir + "records.js?v=7");
const { MEASURED } = await import(dir + "toys.data.js?v=2");
const { TANK, SHOULDER, SHOT, RELOAD, muzzleAt, gunAngle, boreOf, megaton, STIFFNESS, soundIn, ringOf, TENSILE, powerOf, tearsAt, SASER, noteOf, firstBlock, cut } = await import(dir + "tank.js?v=2");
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
/** One throw at the wall's face, at a part of its height: at the speed of sound, unless another speed is asked for (in km/h). */
function throwAt({ toy, material, count, at = 0.6, kmh = SOUND * 3.6, stand = 0.5, distance = undefined, held = true, watch = null, look = null }) {
  const power = pullFor(kmh / 3.6);
  const smash = new Smash({ toy, material, count, distance, held });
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
  assert.deepEqual(TOYS.map((t) => t.id), ["mosquito", "alien", "hero", "blue", "teal", "dragon"]);
  for (let i = 1; i < TOYS.length; i++) assert.ok(TOYS[i].mass > TOYS[i - 1].mass);
  // what the real things weigh: a child of twelve, a man in armour, two Formula 1 cars (one with its fuel), a monster truck; and a mosquito a gram, a fat one
  assert.deepEqual(TOYS.map((t) => t.mass), [0.001, 40, 100, 800, 900, 5000]);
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
    assert.ok(toy.area <= toy.hullArea && toy.area > toy.hullArea * (toy.id === "mosquito" ? 0.3 : 0.6), `${toy.id}: fills its outline, the mosquito with its legs and wings less than the others`);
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
  assert.deepEqual([wallOf(5000).cols, wallOf(5000).rows], [81, 62]);
  assert.deepEqual([wallOf(10000).cols, wallOf(10000).rows], [114, 88], "the largest: 22.9 m wide and 17.6 m high");
  for (const [asked, got] of [[0, 1], [-5, 1], ["many", 1], [undefined, 1], [3.6, 4], [50000, 10000], [10000, 10000]]) assert.equal(wallOf(asked).count, got, String(asked));
  assert.deepEqual([COUNT.min, COUNT.max], [1, 10000]);
  for (const n of [1, 2, 3, 7, 10, 50, 150, 333, 1000, 10000]) {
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
  // The wall stands as far from the sling as it is put: twelve metres unless it is moved, and never within the sling's reach.
  assert.deepEqual([wallStart(), wallStart(25), wallStart(1), wallStart(999), wallStart("far")], [12, 25, DISTANCE.min, DISTANCE.max, DISTANCE.start]);
  assert.ok(DISTANCE.min > SLING.pull + 1 && DISTANCE.max >= 50);
  for (const distance of [5, 12, 50]) {
    const smash = new Smash({ toy: "blue", material: "wood", count: 10, distance });
    assert.equal(smash.wallX, distance);
    assert.ok(close(smash.home[0], distance + BLOCK / 2, 1e-5), "its first block stands at its foot");
    smash.free();
  }
});

test("the sling: how far it is pulled says how many times as fast, for every toy alike, and the toy says how heavy", () => {
  assert.equal(SOUND, 343, "the speed of sound in air at 20 °C");
  assert.deepEqual([HYPERSONIC, FASTEST], [5 * SOUND, 10 * SOUND], "hypersonic is five times that, and the sling goes to ten");
  assert.ok(close(SLOWEST * 3.6, 1, 1e-12), "the shortest pull that throws is 1 km/h");
  const span = 1 - SLING.least;
  for (const toy of TOYS) {
    assert.ok(close(launchSpeed(toy, 1), FASTEST, 1e-9), `${toy.id}: all the way back is ten times the speed of sound`);
    assert.ok(close(launchSpeed(toy, SLING.least), SLOWEST, 1e-12) && launchSpeed(toy, 0) === launchSpeed(toy, SLING.least), "and the shortest pull 1 km/h");
    assert.ok(close(launchSpeed(toy, 7), FASTEST, 1e-9), "a pull cannot be longer than the sling");
    // every equal length of pull multiplies the speed by the same number: a tenth of the pull by 2.85, a little under a quarter by ten
    for (let pull = SLING.least; pull < 0.89; pull += 0.1) assert.ok(close(launchSpeed(toy, pull + 0.1) / launchSpeed(toy, pull), (FASTEST / SLOWEST) ** (0.1 / span), 1e-9));
    assert.ok(close(launchSpeed(toy, SLING.least + span * 0.2444) / SLOWEST, 10, 0.02));
    for (const speed of [SLOWEST, 1, 27.8, SOUND, HYPERSONIC, FASTEST]) assert.ok(close(launchSpeed(toy, pullFor(speed)), speed, speed * 1e-9), "and the pull for a speed gives that speed");
    assert.ok(close(energyOf(toy, 1), 0.5 * toy.mass * FASTEST ** 2, 1e-3) && close(energyOf(toy, pullFor(SOUND)) * 100, energyOf(toy, 1), 1e-3), "energy is half the mass times the square of the speed");
    // the sling pushes evenly from where it was let go to the fork: twice that length over the speed
    assert.ok(close(strokeTime(toy, 1), (2 * SLING.pull) / FASTEST, 1e-12) && strokeTime(toy, 1) < 0.002 && strokeTime(toy, 0.5) > strokeTime(toy, 1) && close(strokeTime(toy, 0), strokeTime(toy, SLING.least), 1e-12));
    assert.ok(close(strokeTime(toy, SLING.least), 2 * SLING.least * SLING.pull * 3.6, 1e-9), "a toss at 1 km/h takes its time");
  }
  // where on the pull the known speeds lie: the first half is for a careful hand, the last tenth for what is faster than anything with wings
  assert.deepEqual([0.3, 0.5, 0.7].map((pull) => Math.round(launchSpeed(TOYS[0], pull) * 3.6)), [8, 66, 534]);
  assert.ok(close(pullFor(100 / 3.6), 0.54, 0.005) && close(pullFor(SOUND), 0.78, 0.001) && close(pullFor(HYPERSONIC), 0.934, 0.001));
  assert.deepEqual([pullFor(0), pullFor(-3), pullFor(1e9)], [SLING.least, SLING.least, 1]);
  assert.equal(Math.round(SOUND * 3.6), 1235);
  assert.equal(TOP_KMH, 12348, "ten times the speed of sound, and no record can claim more");
  for (let i = 1; i < TOYS.length; i++) {
    assert.ok(energyOf(TOYS[i], 0.7) > energyOf(TOYS[i - 1], 0.7), "at the same speed the heavier toy has the more energy");
    assert.ok(close(energyOf(TOYS[i], 0.7) / energyOf(TOYS[i - 1], 0.7), TOYS[i].mass / TOYS[i - 1].mass, 1e-9), "by as much as it is heavier");
  }
  // twice the speed is four times the energy, whatever the toy
  assert.ok(close(energyOf(TOYS[2], pullFor(200)) * 4, energyOf(TOYS[2], pullFor(400)), 1e-3));
  // the truck at the speed of sound is a goods train at 87 km/h, at ten times that Concorde at 2030; the alien at the speed of sound is a car at 200
  assert.ok(close(energyOf(toyOf("dragon"), pullFor(SOUND)) / 1e6, 294.1, 0.1) && close(energyOf(toyOf("alien"), pullFor(SOUND)) / 1e6, 2.35, 0.01));
  assert.ok(close(energyOf(toyOf("dragon"), 1) / 1e9, 29.41, 0.01) && close(Math.sqrt((2 * energyOf(toyOf("dragon"), 1)) / 185000) * 3.6, 2030, 1));
  // the stroke: from the full pull at rest to the fork, never back, and fastest at the end
  assert.deepEqual([strokeLeft(0), strokeLeft(1), strokeLeft(2), strokeLeft(-1)], [1, 0, 0, 1]);
  let fastest = 0;
  for (let i = 1; i <= 100; i++) {
    const run = strokeLeft((i - 1) / 100) - strokeLeft(i / 100);
    assert.ok(run > 0 && run >= fastest - 1e-9, "it only gathers speed");
    fastest = run;
  }
  assert.ok(SLING.least > 0 && SLING.least <= 0.15);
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
  const range = (toy, pull, angle) => flightPath(toy, pull, angle, { seconds: 300, every: STEP }).at(-1)[0];
  const airless = (toy, pull, angle) => {
    const v = launchSpeed(toy, pull), vy = v * Math.sin(angle);
    return ((v * Math.cos(angle)) / GRAVITY) * (vy + Math.sqrt(vy * vy + 2 * GRAVITY * SLING.y));
  };
  const lost = (toy, pull) => 1 - range(toy, pull, 0.6) / airless(toy, pull, 0.6);
  const brisk = pullFor(SOUND / 4), sonic = pullFor(SOUND);
  // at 309 km/h the light ones fall well short of where they would land without air
  assert.ok(lost(toyOf("alien"), brisk) > 0.25 && lost(toyOf("hero"), brisk) > 0.25, `the alien and the hero: ${lost(toyOf("alien"), brisk).toFixed(2)}, ${lost(toyOf("hero"), brisk).toFixed(2)}`);
  assert.ok(lost(toyOf("dragon"), brisk) < 0.05, `the truck hardly notices: ${lost(toyOf("dragon"), brisk).toFixed(3)}`);
  // the more area a toy shows for its weight, the more the air takes
  const airy = [...TOYS].sort((a, b) => faceOf(a) / a.mass - faceOf(b) / b.mass);
  assert.equal(airy.at(-1).id, "mosquito", "a square centimetre for a gram: forty times the alien's");
  for (const pull of [brisk, sonic, 1]) for (let i = 1; i < airy.length; i++) assert.ok(lost(airy[i], pull) > lost(airy[i - 1], pull), `${airy[i].id} loses more than ${airy[i - 1].id}`);
  // and at the speed of sound the air is much of what stops any of them: drag grows with the square of the speed
  assert.ok(lost(toyOf("alien"), sonic) > 0.8 && lost(toyOf("dragon"), sonic) > 0.2, `${lost(toyOf("alien"), sonic).toFixed(2)}, ${lost(toyOf("dragon"), sonic).toFixed(2)}`);
  for (const toy of TOYS.slice(1)) assert.ok(lost(toy, sonic) > 2 * lost(toy, brisk) && lost(toy, 1) > lost(toy, sonic), "and at ten times that, nearly all of it");
  // a mosquito is stopped by it at any speed worth the name: thrown at 309 km/h it comes down after 40 m, where a thing without air would fly 700
  assert.ok(lost(toyOf("mosquito"), brisk) > 0.9 && lost(toyOf("mosquito"), 1) > 0.9999 && range(toyOf("mosquito"), 1, 0.6) < 150);
});

test("the pen's dots are where the toy will be", () => {
  // a toss, a hard throw and the fastest there is: lobbed or sent over the wall, so nothing is in the way for a while
  for (const [kmh, angle, least, within] of [[8, 1.05, 30, 0.001], [112, 1.05, 100, 0.003], [1235, 0.5, 300, 0.004], [12348, 0.5, 300, 0.004]])
    for (const toy of TOYS) {
      const smash = new Smash({ toy: toy.id, material: "wood", count: 1 });
      const power = smash.aim(pullFor(kmh / 3.6), angle).power; // as far as the sling lets this toy be pulled at this angle
      assert.equal(smash.release(), true);
      while (smash.phase === "stroke") smash.step();
      assert.equal(smash.phase, "fly");
      // one dot for every step: the engine and the pen cut the flight into the same steps, as short as the speed asks for
      const path = flightPath(toy, power, angle, { seconds: 1, every: 0 });
      let worst = 0, n = 1;
      for (let flown = smash.dt; flown < 0.3 && !smash.toyOut && n < path.length; n++) {
        worst = Math.max(worst, Math.hypot(smash.toy[0] - path[n][0], smash.toy[1] - path[n][1]));
        if (n === 1) assert.ok(close(smash.dt, stepFor(launchSpeed(toy, power)), smash.dt * 0.01), "a flight is stepped by its speed, from its first step on");
        smash.step();
        flown += smash.dt;
      }
      assert.ok(n > least && worst < within, `${toy.id} at ${kmh} km/h: within ${(worst * 1000).toFixed(2)} mm of the dots for ${n} steps`);
      assert.ok(close(smash.thrown.speed, launchSpeed(toy, power), 1e-9) && close(smash.thrown.energy, 0.5 * toy.mass * smash.thrown.speed ** 2, 1e-6));
      assert.equal(smash.clock, clockFor(launchSpeed(toy, power)), "and the engine counts its time in a unit in which that is not too fast for it");
      smash.free();
    }
  const path = flightPath(toyOf("hero"), pullFor(14), 0.5, { seconds: 10 });
  assert.deepEqual(path[0], [SLING.x, SLING.y]);
  for (let i = 1; i < path.length; i++) assert.ok(path[i][0] > path[i - 1][0], "always forward");
  assert.ok(path.at(-1)[1] <= 0, "down to the floor");
  // dots by the clock: one every twentieth of a second, however short the steps between them
  const slow = flightPath(toyOf("hero"), pullFor(3.4), 0.5), fast = flightPath(toyOf("hero"), pullFor(SOUND), 0.5, { seconds: 1 });
  assert.ok(close(Math.hypot(slow[1][0] - slow[0][0], slow[1][1] - slow[0][1]), 3.4 * 0.05, 0.05));
  assert.ok(close(Math.hypot(fast[1][0] - fast[0][0], fast[1][1] - fast[0][1]), SOUND * 0.05, 0.3));
  // and no further than asked: the path ends with the first point past `reach`
  for (const speed of [SOUND, FASTEST]) {
    const short = flightPath(toyOf("hero"), pullFor(speed), 0.1, { every: 0.004, reach: 6 });
    assert.ok(short.at(-1)[0] > 6 && short.at(-1)[0] < 6.1 && short.at(-2)[0] <= 6, `ends at ${short.at(-1)[0].toFixed(2)} m`);
  }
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
  // on a short pull the same toys reach as far as a hand throws
  assert.equal(aimAt(toyOf("dragon"), 90, 1, pullFor(5)), null, "ninety metres is too far for the truck at 18 km/h");
  assert.ok(aimAt(toyOf("dragon"), 90, 1, 1) !== null, "and no distance at all on a full pull");
  assert.equal(aimAt(toyOf("hero"), 7, 30, pullFor(5)), null, "thirty metres up is out of a short pull's reach");
  for (const toy of TOYS) assert.equal(aimAt(toy, 2, 30, 1), null, "and nearly straight overhead is steeper than the sling goes");
});

test("a smash is worth the kilograms it moved times the metres, and nothing for a tremble", () => {
  const wood = materialOf("wood");
  const home = new Float32Array([0, 0, 1, 0, 2, 0, 3, 0, 4, 0]);
  const now = new Float32Array([0.05, 0, 1.5, 0, 2, 30, 3, MOVED - 0.001, 4 + MOVED + 0.001, 0]);
  const worth = tally(wood, home, now);
  assert.equal(worth.smashed, 3, "more than half a block is what counts: 5 cm and a hair under half a block do not");
  assert.ok(close(worth.far, 30, 1e-6));
  assert.equal(worth.score, Math.round(wood.mass * (0.5 + 30 + MOVED + 0.001)), "every metre counts, however many");
  assert.equal(tally(wood, home, home).score, 0);
  assert.equal(tally(materialOf("gold"), home, now).score, Math.round(materialOf("gold").mass * (0.5 + 30 + MOVED + 0.001)), "the same throw of heavier blocks is worth more");
  assert.ok(close(tally(wood, new Float32Array([0, 0]), new Float32Array([5e6, 0])).far, FURTHEST, 1e-6), "but no block is said to have gone further than a hundred kilometres");
  assert.deepEqual(tally(wood, new Float32Array([0, 0]), new Float32Array([NaN, 0])), { score: 0, smashed: 0, far: 0 }, "a block that is nowhere scores nothing");
  for (const m of MATERIALS) {
    assert.equal(mostPoints(m, 1000, 10), Math.ceil(m.mass * 10 * 1000), "what a thousand blocks score when none went further than ten metres");
    assert.equal(mostPoints(m, 50000), mostPoints(m, 10000));
    assert.equal(mostPoints(m, 10, 1e9), mostPoints(m, 10));
  }
  assert.equal(MAX_SCORE, Math.ceil(materialOf("gold").mass * FURTHEST * 10000), "ten thousand blocks of gold, each as far as a block is ever said to have gone");
  assert.ok(MOVED === BLOCK / 2 && FURTHEST === 100000 && REST.longest <= 20 && REST.quiet >= 0.5);
});

/* ---------------------------------------------------------------- the physics */

test("a wall that is left alone stands where it was built, and costs next to nothing", () => {
  for (const [material, count] of [["wood", 1000], ["gold", 200], ["styrofoam", 200], ["steel", 1], ["wood", COUNT.max]]) {
    const smash = new Smash({ toy: "blue", material, count });
    const began = performance.now();
    for (let i = 0; i < 2.5 / STEP; i++) smash.step();
    const each = (performance.now() - began) / (2.5 / STEP);
    for (let i = 0; i < smash.count; i++) assert.ok(smash.place[i * 3] === smash.home[i * 2] && smash.place[i * 3 + 1] === smash.home[i * 2 + 1] && smash.place[i * 3 + 2] === 0, `${count} of ${material}: block ${i} stands exactly where it was laid`);
    assert.deepEqual([smash.standing, smash.awake], [count, 0], `${count} of ${material}: every block stands, and none is the engine's business`);
    assert.ok(each < 8, `${count} of ${material}: a step of it takes ${each.toFixed(2)} ms`);
    assert.deepEqual([smash.result().score, smash.result().smashed, smash.phase], [0, 0, "aim"]);
    assert.deepEqual(smash.drain(), [], "and nothing was heard");
    smash.free();
  }
  // Left to the engine, block by block, the same walls stand too: they sink into themselves by the give of their contacts and no further.
  // That give grows with the square of the height: two centimetres at 62 courses.
  for (const [material, count, gives] of [["wood", 1000, 0.008], ["gold", 200, 0.008], ["styrofoam", 200, 0.008], ["wood", 5000, 0.025]]) {
    const smash = new Smash({ toy: "blue", material, count, held: false });
    for (let i = 0; i < 2.5 / STEP; i++) smash.step();
    let worst = 0;
    for (let i = 0; i < smash.count; i++) worst = Math.max(worst, Math.hypot(smash.place[i * 3] - smash.home[i * 2], smash.place[i * 3 + 1] - smash.home[i * 2 + 1]));
    assert.ok(worst < gives && smash.standing === 0 && smash.awake === count, `${count} of ${material}, loose: the furthest any block has crept is ${(worst * 1000).toFixed(1)} mm`);
    assert.equal(smash.result().smashed, 0);
    smash.free();
  }
});

test("a block stands until something comes near it: a strong toy shakes the whole wall, a weak one only the blocks round where it hits", () => {
  assert.ok(LOOSE.speed > 0 && LOOSE.speed < 0.05 && LOOSE.least >= 2 && LOOSE.rest >= 0.2 && LOOSE.weak <= 0.2);
  assert.deepEqual([reachOf(0), reachOf(LOOSE.brisk), reachOf(LOOSE.brisk * 1.01), reachOf(LOOSE.brisk * 2), reachOf(LOOSE.brisk * 1024)], [1, 1, LOOSE.least + 1, LOOSE.least + 1, LOOSE.least + 10], "the blocks next to a thing that creeps, and one block further for every doubling of a brisk thing's speed");
  assert.equal(reachOf(1e12), LOOSE.most);
  // Six hundred of concrete, eleven and a half tonnes, and the hero at the speed of sound: strong enough to move the courses it meets.
  const smash = new Smash({ toy: "hero", material: "concrete", count: 600 });
  smash.step();
  smash.aim(pullFor(SOUND), aimAt(smash.toyKind, smash.wallX + 0.02, smash.wall.height / 2, pullFor(SOUND)));
  assert.ok(smash.release());
  let steps = 0;
  while (!smash.impact && !smash.done && steps++ < 5000) {
    smash.step();
    if (smash.toy[0] < smash.wallX - 8) assert.deepEqual([smash.awake, smash.standing], [0, 600], "while the toy is far off, the wall stands");
  }
  assert.ok(smash.impact, "the toy reaches the wall");
  assert.ok(smash.shaken && smash.standing === 0, `by the time it touches, every block has been let loose: ${smash.standing} still stand`);
  let most = 0;
  for (let i = 0; i < 60000 && !smash.done; i++) {
    smash.step();
    most = Math.max(most, smash.awake);
  }
  const { smashed } = smash.result();
  assert.ok(smash.done && smashed > 50 && most > 500, `it ends, with ${smashed} blocks smashed`);
  // and what has come to rest stands again, and none of it in the air: each on the floor, or with a lower block near enough to lie on
  assert.ok(smash.standing + smash.left >= 600 * 0.9, `${smash.standing} stand again, ${smash.left} have left the stage`);
  for (let i = 0; i < smash.count; i++) {
    if (!smash.stands[i] || smash.place[i * 3 + 1] < BLOCK * 0.75) continue;
    let under = false;
    for (let j = 0; j < smash.count && !under; j++) {
      const dx = smash.place[j * 3] - smash.place[i * 3], dy = smash.place[i * 3 + 1] - smash.place[j * 3 + 1];
      under = j !== i && !smash.out[j] && dy > BLOCK * 0.1 && Math.hypot(dx, dy) < BLOCK * 1.5;
    }
    assert.ok(under, `block ${i} lies on something`);
  }
  smash.free();
  // The alien at 300 km/h against ten thousand blocks of gold, 1544 tonnes: it could not move the courses it meets by a tenth of a metre a second.
  const weak = new Smash({ toy: "alien", material: "gold", count: COUNT.max });
  const power = pullFor(300 / 3.6);
  weak.aim(power, aimAt(weak.toyKind, weak.wallX + 0.02, weak.wall.height / 2, power));
  weak.release();
  let loose = 0;
  for (let i = 0; i < 60000 && !weak.done; i++) {
    weak.step();
    loose = Math.max(loose, COUNT.max - weak.standing);
  }
  assert.ok(weak.done && weak.impact && !weak.shaken, "it hits, and is too weak to shake the wall");
  assert.ok(loose > 20 && loose < COUNT.max * 0.6, `no more than ${loose} blocks were ever loose`);
  assert.equal(weak.result().smashed, 0, "and not a block of it is moved");
  weak.free();
});

test("the same smash, whether the engine is given every block from the start or only those that something comes near", () => {
  // A smash is a matter of chance in its details: a hair faster, and other blocks fall. So each is thrown five times, a little slower
  // and a little faster, and the two ways are compared by what they do on the whole: the blocks smashed and the points.
  for (const [toy, material, count, kmh, at] of [["hero", "wood", 300, 1235, 0.6], ["blue", "steel", 400, 80, 0.1], ["dragon", "concrete", 500, 60, 0.05], ["alien", "concrete", 150, 445, 0.6], ["alien", "wood", 150, 12348, 0.6]]) {
    const sum = { held: { smashed: 0, score: 0 }, loose: { smashed: 0, score: 0 } };
    for (const part of [0.96, 0.98, 1, 1.02, 1.04]) {
      const held = throwAt({ toy, material, count, kmh: kmh * part, at }).result, loose = throwAt({ toy, material, count, kmh: kmh * part, at, held: false }).result;
      assert.ok(close(held.hit.speed, loose.hit.speed, 1e-6) && held.hit.energy === loose.hit.energy, "the toy arrives the same");
      for (const [way, r] of [["held", held], ["loose", loose]]) {
        sum[way].smashed += r.smashed / 5;
        sum[way].score += r.score / 5;
      }
    }
    const said = `${toy} at ${count} of ${material}, about ${kmh} km/h: ${sum.held.smashed.toFixed(1)} and ${sum.loose.smashed.toFixed(1)} smashed, ${Math.round(sum.held.score)} and ${Math.round(sum.loose.score)} points`;
    assert.ok(Math.abs(sum.held.smashed - sum.loose.smashed) <= Math.max(3, 0.05 * count), said);
    assert.ok(Math.abs(sum.held.score - sum.loose.score) <= 0.4 * Math.max(sum.held.score, sum.loose.score, 50), said);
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
  assert.ok(close(smash.speed, launchSpeed(toyOf("hero"), 0.8), 1e-9) && close(smash.speed * 3.6, 1522, 1));
  assert.equal(smash.release(), true);
  assert.equal(smash.phase, "stroke");
  assert.equal(smash.release(), false);
  smash.aim(0.2, 1);
  assert.equal(smash.pull.power, 0.8, "the sling is no longer in the hand");
  // the sling pushes for as long as its stroke takes, and the toy leaves at the fork
  const began = smash.time, stroke = strokeTime(toyOf("hero"), 0.8);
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
  assert.ok(r.smashed >= 145 && r.smashed <= 150, `${r.smashed} of 150 smashed`);
  assert.ok(r.score > 30000 && r.score <= mostPoints(materialOf("wood"), r.smashed, r.far), `${r.score} points`);
  assert.ok(close(r.weight, r.smashed * materialOf("wood").mass, 1e-6));
  assert.ok(r.far > 100 && r.seconds > 1 && r.seconds <= REST.longest + STEP);
  assert.ok(close(r.speed, SOUND, 1e-9) && close(r.energy, energyOf(toyOf("dragon"), pullFor(SOUND)), 1e-3));
  assert.ok(r.hit && close(r.hit.speed, r.speed, r.speed * 0.02) && r.hit.time > 0.02 && r.hit.time < 0.06, "it meets the wall as fast as it left, a few hundredths of a second later");
  assert.ok(close(r.hit.energy, 0.5 * 5000 * r.hit.speed ** 2, 1));
  const kinds = first.events.map((e) => e.type);
  assert.deepEqual([kinds[0], kinds[1], kinds.at(-1)], ["release", "throw", "rest"]);
  assert.equal(kinds.filter((k) => k === "impact").length, 1, "the toy meets the wall once for the first time");
  assert.ok(kinds.indexOf("impact") > kinds.indexOf("throw") && kinds.filter((k) => k === "knock").length > 20, "and blocks knock into each other");
  for (const e of first.events.filter((e) => e.type === "knock")) assert.ok(e.blow > 0 && e.jolt > 1 && e.din >= e.blow && Number.isFinite(e.x + e.y));
  const again = throwAt({ toy: "dragon", material: "wood", count: 150 });
  assert.deepEqual([again.result.score, again.result.smashed, again.result.far], [r.score, r.smashed, r.far], "nothing is left to chance");
});

test("the heavier the blocks, the less of the wall gives way, and the less far it flies", () => {
  // the lightest toy, at the speed of sound
  const down = MATERIALS.map((m) => throwAt({ toy: "alien", material: m.id, count: 150 }).result);
  const smashed = down.map((r) => r.smashed);
  for (let i = 1; i < smashed.length; i++) assert.ok(smashed[i] <= smashed[i - 1], `${MATERIALS[i].id}: ${smashed}`);
  assert.ok(smashed[0] > smashed[2] && smashed[2] > smashed[4], `${smashed}`);
  assert.ok(smashed[0] > 140 && smashed.at(-1) > 25 && smashed.at(-1) < 90, `styrofoam flies, and of the gold a good part still: ${smashed}`);
  for (const r of down) assert.ok(r.hit && r.score <= mostPoints(materialOf(r.material), Math.max(1, r.smashed), r.far));
  for (let i = 2; i < down.length; i++) assert.ok(down[i].far < down[i - 1].far, `${MATERIALS[i].id} is thrown less far: ${down.map((r) => r.far.toFixed(0))}`);
  // and a block of styrofoam is slowed by the air on its way: none is thrown as far as a block of wood
  assert.ok(down[0].far < down[1].far, `styrofoam ${down[0].far.toFixed(1)} m, wood ${down[1].far.toFixed(1)} m`);
});

test("speed is what makes the lightest toy strong: at the speed of sound it knocks a hole into gold", () => {
  // the alien, forty kilograms, at a wall of concrete: 111, 445 and 1235 km/h
  const pulls = [111, 445, 1235].map((kmh) => throwAt({ toy: "alien", material: "concrete", count: 150, kmh }).result);
  for (let i = 1; i < pulls.length; i++) {
    assert.ok(pulls[i].score > 2 * pulls[i - 1].score && pulls[i].smashed > pulls[i - 1].smashed, pulls.map((r) => `${r.smashed}/${r.score}`).join(", "));
    assert.ok(pulls[i].hit.energy > 6 * pulls[i - 1].hit.energy, "the energy grows with the square of the speed");
  }
  assert.ok(pulls[0].smashed < 40 && pulls[2].smashed > 90, `at 111 km/h a dent, at the speed of sound most of the wall: ${pulls.map((r) => r.smashed)}`);
  // and at gold, 23 tonnes of it: nothing to speak of at 309 km/h, a hole at 1235, of many times its own weight
  const gold = [309, 1235].map((kmh) => throwAt({ toy: "alien", material: "gold", count: 150, kmh }).result);
  assert.ok(gold[0].smashed <= 5 && gold[1].smashed >= 25, `gold: ${gold.map((r) => r.smashed)}`);
  assert.ok(gold[1].weight > 100 * toyOf("alien").mass, `it moved ${(gold[1].weight / 1000).toFixed(1)} t, ${Math.round(gold[1].weight / 40)} times its own weight`);
  assert.ok(close(gold[1].hit.speed, SOUND, SOUND * 0.03) && gold[1].hit.energy > 2.2e6);
  // Weight does the same at the same speed: the truck, 125 times as heavy, leaves hardly a block of any wall where it stood.
  for (const m of MATERIALS) {
    const truck = throwAt({ toy: "dragon", material: m.id, count: 150 }).result;
    assert.ok(truck.smashed >= 135 && truck.hit.speed * 3.6 > 1200, `the truck at 150 of ${m.id}: ${truck.smashed}`);
  }
  // even a thousand blocks of gold, 154 tonnes, mostly go
  const most = throwAt({ toy: "dragon", material: "gold", count: 1000 }).result;
  assert.ok(most.smashed > 600 && most.weight > 90000, `the truck at a thousand of gold: ${most.smashed}`);
});

test("the faster things are, the shorter the steps: nothing near the wall gets through a block between two of them", () => {
  assert.ok(TRAVEL <= BLOCK / 4 && SHORTEST <= 1 / 100000 && SHORTEST < STEP / 20);
  assert.equal(stepFor(0), STEP);
  assert.equal(stepFor(TRAVEL / STEP), STEP, "up to 6 m/s a step is as long as it ever was");
  assert.ok(close(stepFor(100), TRAVEL / 100, 1e-12) && stepFor(1e6) === SHORTEST);
  for (const toy of TOYS) assert.ok(launchSpeed(toy, 1) * stepFor(launchSpeed(toy, 1)) <= TRAVEL + 1e-9, `${toy.id}: a quarter of a block in a step at full speed`);
  assert.ok(PASSES.least >= 2 && PASSES.most === 8 && STIFF === 240);
  assert.deepEqual([passesFor(STEP), passesFor(STEP / 2), passesFor(STEP / 8), passesFor(SHORTEST)], [8, 4, 2, 2], "a shorter step is gone over less often");
  // The engine lets nothing be faster than 400 m/s by its own clock. So its clock is slowed for a fast throw, by so much that
  // what the toy hits can leave at twice the toy's speed; and the shortest step is what the fastest such thing needs.
  assert.equal(ENGINE.top, 400);
  assert.deepEqual([clockFor(0), clockFor(100), clockFor(181), clockFor(182), clockFor(SOUND), clockFor(HYPERSONIC), clockFor(FASTEST)], [1, 1, 1, 2, 2, 10, 19]);
  assert.ok(close(SHORTEST, TRAVEL / (ENGINE.top * clockFor(FASTEST)), 1e-15) && ENGINE.top * clockFor(FASTEST) >= 2.2 * FASTEST);
  for (const [toy, material, count, kmh, quick] of [["alien", "styrofoam", 200, 1235, 40], ["dragon", "wood", 150, 1235, 40], ["hero", "steel", 150, 1235, 40], ["dragon", "wood", 150, 12348, 3430], ["alien", "gold", 150, 12348, 100], ["blue", "concrete", 300, 6174, 1200]]) {
    let furthest = 0, most = 0, shortest = 1, late = 0, fastest = 0, was = 0;
    const { result, events } = throwAt({
      toy, material, count, kmh,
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
    const said = `${toy} at ${material}, ${kmh} km/h`;
    assert.equal(late, 0, `${said}: every step was short enough for what was fastest`);
    assert.ok(shortest < STEP / 10 && shortest >= SHORTEST - 1e-15, `${said}: steps down to 1/${Math.round(1 / shortest)} s`);
    assert.ok(furthest < BLOCK / 2, `${said}: no block near the wall went further than ${(furthest * 100).toFixed(1)} cm in one step`);
    assert.ok(fastest > quick && fastest < ENGINE.top * clockFor(kmh / 3.6) && most < result.energy * 0.6 && result.hit.energy <= result.energy, `${said}: the fastest block went at ${Math.round(fastest)} m/s, and the blocks never had more than ${(most / result.energy).toFixed(2)} of the throw's energy`);
    assert.ok(close(result.hit.speed * 3.6, kmh, kmh * 0.03), `${said}: it meets the wall at ${Math.round(result.hit.speed * 3.6)} km/h`);
    assert.ok(Number.isFinite(result.score + result.far) && events.at(-1).type === "rest" && result.seconds <= REST.longest + STEP);
  }
  // Ten times the speed is a hundred times the energy, and it shows: the alien at the speed of sound knocks a hole into gold, at Mach 10 it leaves next to nothing of it.
  const sonic = throwAt({ toy: "alien", material: "gold", count: 150 }).result, hyper = throwAt({ toy: "alien", material: "gold", count: 150, kmh: 12348 }).result;
  assert.ok(hyper.smashed >= 120 && hyper.smashed > 1.5 * sonic.smashed && hyper.score > 15 * sonic.score, `gold: ${sonic.smashed} smashed for ${sonic.score} points at the speed of sound, ${hyper.smashed} for ${hyper.score} at ten times that`);
  assert.ok(close(hyper.hit.energy / sonic.hit.energy, 100, 12));
  // a smash that is over is stepped as it always was
  const smash = new Smash({ toy: "blue", material: "wood", count: 20 });
  assert.equal(smash.next, STEP);
  smash.free();
});

test("what flies off the stage is finished on paper: it counts where it comes down, and nobody waits for it", () => {
  assert.ok(STAGE.beyond >= 10 && STAGE.back >= 10 && STAGE.behind > SLING.pull + 2, "the stage reaches well past the wall, and behind the sling");
  assert.ok(roofOf(wallOf(150)) >= 60 && roofOf(wallOf(10000)) > roofOf(wallOf(150)), "and its roof is high above anything the picture shows");
  const seen = (smash) => ({ left: smash.left, out: Array.from(smash.out), place: Array.from(smash.place), lies: Array.from(smash.lies), home: Array.from(smash.home), on: smash.bodies.map((body) => body.isEnabled()), from: Math.min(smash.wallX - STAGE.back, -STAGE.behind), to: smash.wallX + smash.wall.width + STAGE.beyond, roof: roofOf(smash.wall), toyOut: smash.toyOut, toy: Array.from(smash.toy) });
  for (const distance of [12, 35]) {
    const { result, seen: s } = throwAt({ toy: "dragon", material: "concrete", count: 150, distance, look: seen });
    assert.ok(s.left > 100 && s.left === s.out.reduce((a, b) => a + b, 0), `${s.left} of 150 blocks flew off`);
    let furthest = 0, points = 0, hidden = 0;
    s.out.forEach((out, i) => {
      const x = s.place[i * 3], y = s.place[i * 3 + 1];
      if (!out) {
        assert.ok(x >= s.from && x <= s.to && y < s.roof + 50 && s.on[i], "what is still on the stage is still computed");
        const d = Math.hypot(x - s.home[i * 2], y - s.home[i * 2 + 1]);
        if (d > MOVED) points += materialOf("concrete").mass * d;
        return;
      }
      const lx = s.lies[i * 2], ly = s.lies[i * 2 + 1], aside = lx > s.to || lx < s.from;
      assert.ok(close(ly, BLOCK / 2, 1e-6) && !s.on[i], `block ${i} came down on the floor, at ${lx.toFixed(1)} m, and is not computed any more`);
      // it is drawn where it lies if that is beyond the stage; one that went through the roof and comes down on the stage is not drawn
      if (aside) assert.ok(close(x, lx, 1e-3) && close(y, ly, 1e-3));
      else assert.ok(y > 1e5 && ++hidden);
      const d = Math.hypot(lx - s.home[i * 2], ly - s.home[i * 2 + 1]);
      furthest = Math.max(furthest, d);
      points += materialOf("concrete").mass * d;
    });
    assert.ok(close(result.far, furthest, 1e-2) && result.far > 200, `the furthest came down ${result.far.toFixed(0)} m away`);
    assert.ok(close(result.score, points, 2), `every metre of it counts: ${result.score} points`);
    assert.ok(result.seconds < 12, `it was over after ${result.seconds.toFixed(1)} s`);
    assert.ok(s.from <= -STAGE.behind && s.to > distance, "the stage begins behind the sling, however far that stands from the wall");
  }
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
  lob.aim(pullFor(5), 1.2);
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
  smash.aim(pullFor(SOUND), aimAt(smash.toyKind, smash.wallX + 0.02, smash.wall.height / 2, pullFor(SOUND)));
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
  assert.equal(record.far, Math.ceil(result.far * 100));
  assert.equal(record.kmh, 1235);
  assert.ok(record.score < rules.ceiling && rules.ceiling === MAX_SCORE);
  assert.ok(validRecord({ ...record, playerName: "Mister X" }) && validRecord({ ...record, playerName: "Anonymous" }), "any name the site allows");
  const most = mostPoints(materialOf("concrete"), record.smashed, (record.far + 1) / 100);
  for (const change of [{ playerName: "" }, { playerName: "x".repeat(17) }, { playerName: 5 }, { score: 0 }, { score: -1 }, { score: 1.5 }, { score: most + 1 }, { toy: "unicorn" }, { material: "jelly" }, { blocks: 0 }, { blocks: 10001 }, { smashed: 0 }, { smashed: 61 }, { far: 0 }, { far: 1.5 }, { far: FURTHEST * 100 + 1 }, { kmh: 0 }, { kmh: 1.5 }, { kmh: TOP_KMH + 1 }, { ruleset: 0 }, { ruleset: RULESET - 1 }, { id: "" }, { id: "x".repeat(65) }])
    assert.ok(!validRecord({ ...record, ...change }), JSON.stringify(change));
  assert.ok(!validRecord(null) && !validRecord(undefined));
  assert.ok(validRecord({ ...record, score: most }), "every smashed block carried as far as counts is the most there is");
  assert.ok(validRecord({ ...record, toy: "alien", kmh: TOP_KMH, far: FURTHEST * 100 }) && RULESET === 4, "any toy at ten times the speed of sound, and a block that came down a hundred kilometres off");
  assert.ok(!validRecord({ ...record, score: record.score + 1, far: Math.floor((record.score / record.smashed / materialOf("concrete").mass) * 100) - 2 }), "a score is no more than its blocks could have made by going as far as the furthest did");
  const strong = makeRecord({ ...result, speed: 9999, far: 1e9 }, "Mira", "smash-2");
  assert.deepEqual([strong.kmh, strong.far], [TOP_KMH, FURTHEST * 100], "what does not fit is cut to what does");
  // the best there can be at all fits the board
  assert.ok(validRecord({ ...record, material: "gold", blocks: 10000, smashed: 10000, far: FURTHEST * 100, score: MAX_SCORE }) && MAX_SCORE < 1e15);
  assert.ok(validRecord({ ...record, blocks: 5001, smashed: 5001, far: FURTHEST * 100 }), "a wall of more than five thousand is a wall now");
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
    assert.deepEqual(Object.keys(WORDS[lang].toys), CHOICES.map((t) => t.id), "a name for every toy, and for the tank robot");
    assert.deepEqual(Object.keys(WORDS[lang].materials), MATERIALS.map((m) => m.id));
  }
  assert.deepEqual([BOARD.id, BOARD.game, BOARD.edition], ["smasher/claude_fable_5_2", "Project Smasher", "Claude Fable 5.2"]);
  assert.equal(NAMES.length, 8);
  for (const name of NAMES) assert.ok(name.length <= 16 && nameAllowed(name, SITE_BLOCKLIST), name);
  assert.deepEqual(rules.names, NAMES);
});

/* ------------------------------------------------------- the mosquito, and light speed */

test("the mosquito: a gram, with the air and the room of a real one, and a tickle to any wall at any speed of this world", () => {
  const mosquito = toyOf("mosquito"), alien = toyOf("alien");
  assert.equal(mosquito.mass, 0.001);
  assert.equal(faceOf(mosquito), 1e-4, "a square centimetre to the air, however large it is drawn");
  assert.ok(close(faceOf(alien), alien.hullArea / 2, 1e-12), "the others show half their outline");
  assert.ok(mosquito.size[0] > 0.4 && mosquito.size[0] < 0.6, "drawn as large as the toys");
  // the air stops it: let go at ten times the speed of sound, it is at the wall twelve metres off at less than half of that
  const fast = throwAt({ toy: "mosquito", material: "gold", count: 150, kmh: FASTEST * 3.6, at: 0.5 });
  assert.ok(fast.result.hit && fast.result.hit.speed < 0.55 * FASTEST && fast.result.hit.speed > 0.35 * FASTEST, `it arrives at ${Math.round(fast.result.hit.speed)} m/s`);
  assert.equal(fast.result.smashed, 0, "and gold does not notice");
  // it does not float off: a gram in a cubic centimetre is as dense as water
  const path = flightPath(mosquito, pullFor(5), 0.3, { seconds: 4, every: 0 });
  assert.ok(path.at(-1)[1] <= 0.01 && path.at(-1)[0] > 0.5 && path.at(-1)[0] < 6, `tossed at 18 km/h it comes down ${path.at(-1)[0].toFixed(2)} m off`);
  // one block of styrofoam, 200 times its weight, it does knock away at that speed; one of wood it does not
  const foam = throwAt({ toy: "mosquito", material: "styrofoam", count: 1, kmh: FASTEST * 3.6, at: 0.5 });
  assert.equal(foam.result.smashed, 1);
  assert.ok(foam.result.far > 1 && foam.result.far < 30, `the block lies ${foam.result.far.toFixed(1)} m off`);
  assert.equal(throwAt({ toy: "mosquito", material: "wood", count: 1, kmh: FASTEST * 3.6, at: 0.5 }).result.smashed, 0);
});

test("the light-speed sling: the pull says which part of light speed, and the energy grows without end towards it", () => {
  assert.equal(C, 299792458);
  assert.ok(close(lightSpeed(SLING.least), LIGHT.least, 1e-12) && close(lightSpeed(1), LIGHT.most, 1e-12));
  assert.ok(close(lightSpeed(0), LIGHT.least, 1e-12) && close(lightSpeed(2), LIGHT.most, 1e-12), "no slower and no faster than the sling goes");
  for (let p = SLING.least; p < 1; p += 0.01) assert.ok(lightSpeed(p + 0.01) > lightSpeed(p), `faster at ${(p + 0.01).toFixed(2)}`);
  for (const beta of [1e-4, 0.001, 0.01, 0.1, 0.5, 0.9, 0.99, 0.9999, 0.999999]) assert.ok(close(lightSpeed(lightPull(beta)), beta, 1e-9 * beta + 1e-13), `${beta}`);
  // every equal length of pull multiplies the energy by the same number
  const steps = [0.2, 0.4, 0.6, 0.8].map((p) => lightEnergy(1, lightSpeed(p + 0.2)) / lightEnergy(1, lightSpeed(p)));
  for (const step of steps) assert.ok(close(step / steps[0], 1, 1e-6));
  assert.ok(lightSpeed(0.5) > 0.02 && lightSpeed(0.5) < 0.04 && lightSpeed(0.75) > 0.7, "half the pull is three hundredths of light speed, three quarters most of it");
  // slow, it is the energy of every other throw: half the mass times the square of the speed
  for (const beta of [1e-4, 1e-3, 0.01]) assert.ok(close(lightEnergy(2, beta) / ((beta * C) ** 2), 1, 1e-4), `${beta}`);
  assert.ok(close(excessOf(0.6), 0.25, 1e-12) && close(betaOf(0.25), 0.6, 1e-12), "at six tenths of light speed, a quarter of its mass again");
  // a gram at 99 %: 5.5 × 10¹⁴ J, about what Switzerland uses as electricity in a day (58 TWh a year)
  const gram = lightEnergy(0.001, 0.99);
  assert.ok(close(gram, 5.47e14, 0.01e14), gram.toExponential(3));
  assert.ok(close(gram / ((58e9 * 3.6e6) / 365), 0.96, 0.02));
  // and each nine more costs more than the last: from 99 % to 99.9999 % is over a hundred times the energy
  assert.ok(lightEnergy(1, 0.999999) / lightEnergy(1, 0.99) > 100 && lightEnergy(1, 0.99) / lightEnergy(1, 0.9) > 4);
  assert.ok(lightEnergy(5000, 0.999999) > 3e23, "the truck at the full pull: more than the world uses in five centuries");
});

test("what a toy catches on its way is taken along: energy and momentum come out right, slow or fast", () => {
  // slow: the two go on with the momentum the one had, and what is missing of the energy is heat
  const m = 0.001, M = 0.00144, v = 3e4, slow = sweep(m, excessOf(v / C), M);
  assert.ok(close((betaOf(slow.excess) * C) / ((v * m) / (m + M)), 1, 1e-6), "momentum is kept");
  assert.ok(close((slow.heat * C * C) / ((0.5 * m * v * v * M) / (m + M)), 1, 1e-6), "and the rest is heat");
  // fast: the lump moves at the momentum over the energy of the two, as Einstein has it, and no energy is lost
  for (const [beta, mass, met] of [[0.5, 1, 1], [0.99, 0.001, 0.0005], [0.999999, 5000, 2400], [0.9, 40, 1e-6]]) {
    const g = excessOf(beta), after = sweep(mass, g, met);
    const speed = (Math.sqrt(g * (g + 2)) * mass) / ((1 + g) * mass + met);
    assert.ok(close(betaOf(after.excess) / speed, 1, 1e-9), `${beta}: the lump's speed`);
    assert.ok(close((after.excess * (mass + met) + after.heat) / (g * mass), 1, 1e-12), `${beta}: energy`);
    assert.ok(after.heat > 0 && after.excess < g);
  }
  assert.deepEqual(sweep(1, 0.5, 0), { excess: 0.5, heat: 0 }, "nothing in the way, nothing lost");
  // a mosquito is a centimetre of water: slow air stops in it, the fastest goes through
  assert.equal(caught(0.001, 10), 1);
  assert.ok(caught(0.3, 10) > 0.5 && caught(0.5, 10) < 0.4 && caught(0.99, 10) < 0.02 && caught(0.99, 10) > 0.005);
  for (const beta of [0.1, 0.5, 0.99, 0.999999]) assert.ok(caught(beta, 12000) > 0.999, "a truck is thick enough for any of it");
  // a fireball: no faster than light, then as a blast in air; and the two ways of asking agree
  for (const energy of [1e5, 1e10, 1e15, 1e23])
    for (const r of [0.1, 1, 10, 100]) {
      const t = reachTime(r, energy);
      assert.ok(t >= r / C && close(fireReach(t, energy) / r, 1, 1e-9), `${energy} J at ${r} m`);
    }
  assert.ok(close(reachTime(10, 1e23), 10 / C, 1e-15), "the largest grow as fast as light, and no faster");
  assert.ok(close(fireReach(1e-3, 4.2e9), 5.3, 0.3), "a tonne of TNT's worth: five metres after a thousandth of a second");
  assert.ok(spentAt(1e15) > spentAt(1e9) && spentAt(1e9) > spentAt(1e5));
  // the push: weaker with distance, by the root of it near the blast and by the distance itself far off
  assert.ok(close(pushOf(1e30, 4) / pushOf(1e30, 1), 0.5, 0.01) && close(pushOf(1e3, 400) / pushOf(1e3, 100), 0.25, 0.02));
  assert.ok(close(pushOf(4.184e6, 1), 400, 150), "a kilogram of TNT's worth at a metre: some hundreds of pascal seconds, as the tables for explosions have it");
});

test("a light-speed shot at a wall: straight, over in billionths of a second, and worse for the wall the further the pull", () => {
  const shoot = (toy, material, count, beta, angle = 0, distance = undefined) => lightShot({ toy, material, count, distance, power: lightPull(beta), angle });
  // the mosquito at 99 %: at the wall, twelve metres off, after forty billionths of a second, where it was aimed
  const fast = shoot("mosquito", "gold", 150, 0.99);
  assert.ok(close(fast.beta, 0.99, 1e-9) && close(fast.gamma, 7.089, 0.001));
  assert.ok(fast.hit && close(fast.hit.t, 12 / (0.99 * C), 2e-9) && close(fast.hit.y, SLING.y, 1e-9) && !fast.hit.floor);
  assert.equal(fast.end.why, "stopped");
  assert.ok(fast.end.s < 12.5, "a gram does not get through the first block of gold");
  assert.equal(fast.counts.plasma, 150, "and nothing is left of the wall");
  assert.ok([...fast.fate].every((fate) => fate === FATE.plasma) && fast.left === 0);
  // all the energy is accounted for: what was set free on the way and in the wall, and what flew on
  for (const shot of [fast, shoot("mosquito", "styrofoam", 150, 0.001), shoot("dragon", "gold", 150, 0.5), shoot("alien", "wood", 1000, 0.01), shoot("mosquito", "gold", 150, 0.01, 0.6)]) {
    const heat = shot.sources.reduce((sum, source) => sum + source.energy, 0);
    assert.ok(close((heat + shot.end.energy) / shot.energy, 1, 1e-9), `${shot.toy.id} at ${shot.beta}: ${((heat + shot.end.energy) / shot.energy).toFixed(12)}`);
    assert.ok(close(shot.blast.energy, heat, heat * 1e-12));
    for (let i = 1; i < shot.legs.length; i++) assert.ok(shot.legs[i].t >= shot.legs[i - 1].t && shot.legs[i].s >= shot.legs[i - 1].s && shot.legs[i].beta <= shot.legs[i - 1].beta + 1e-15);
  }
  // slow, the air takes most of a mosquito's energy before the wall; near light speed, next to none of it
  const part = (shot) => shot.sources.filter((source) => source.block >= 0).reduce((sum, source) => sum + source.energy, 0) / shot.energy;
  assert.ok(part(shoot("mosquito", "gold", 150, 0.001)) < 0.5 && part(fast) > 0.95);
  assert.ok(part(shoot("mosquito", "gold", 150, 0.001, 0, 50)) < 0.2, "and from fifty metres, more still");
  // the further the pull, the more of a gold wall is plasma: none of it at the shortest, the block that is hit at a hundredth of light speed, all of it from half of light speed on
  const pulls = [1e-4, 1e-3, 0.01, 0.03, 0.1, 0.3, 0.5, 0.99, 0.999999].map((beta) => shoot("mosquito", "gold", 150, beta));
  for (let i = 1; i < pulls.length; i++) assert.ok(pulls[i].counts.plasma >= pulls[i - 1].counts.plasma && pulls[i].energy > pulls[i - 1].energy);
  assert.deepEqual(pulls.map((shot) => shot.counts.plasma).filter((n, i) => [0, 1, 2, 6].includes(i)), [0, 0, 1, 150]);
  assert.ok(pulls[0].fastest < 0.5 && pulls[1].fastest > 1 && pulls[1].fastest < 10 && pulls[2].fastest > 5, `the pushes: ${pulls.slice(0, 3).map((shot) => shot.fastest.toFixed(1))}`);
  // the block that is hit gets the hardest push, away from the sling, and blocks further off get less
  const weak = pulls[1], first = weak.sources.find((source) => source.block >= 0).block;
  const push = (i) => Math.hypot(weak.kick[i * 2], weak.kick[i * 2 + 1]);
  assert.ok(weak.kick[first * 2] > 0 && push(first) === Math.max(...Array.from({ length: 150 }, (_, i) => push(i))));
  assert.ok(push(first) > push(first + 3) && push(first + 3) > push(first + 8));
  for (let i = 0; i < 150; i++) assert.ok(weak.when[i] >= weak.hit.t - 1e-9 || weak.when[i] > 0, "no block is reached before the heat is there");
  // heavy blocks stay where light ones are blown away: the same shot at five walls
  const walls = MATERIALS.map((m) => shoot("mosquito", m.id, 150, 0.01));
  for (let i = 1; i < walls.length; i++) assert.ok(walls[i].fastest <= walls[i - 1].fastest + 1e-9 || walls[i - 1].counts.blown > 0, `${walls[i].material.id} is pushed less than ${walls[i - 1].material.id}`);
  assert.ok(walls[0].counts.blown + walls[0].counts.plasma > 100 && walls[4].counts.blown === 0 && walls[4].counts.plasma <= 2);
  // what it takes to turn a block to plasma: least for a kilogram of gold, but most for a block of it
  assert.ok(ATOMISE.gold < ATOMISE.steel && ATOMISE.steel < ATOMISE.concrete && ATOMISE.concrete < ATOMISE.wood && ATOMISE.wood < ATOMISE.styrofoam);
  assert.ok(ATOMISE.gold * materialOf("gold").mass > ATOMISE.styrofoam * materialOf("styrofoam").mass && BLAST.takes < 1 && BLAST.inside <= 1);
  // a heavy toy is not stopped by a wall of 150: most of what it has goes on
  const truck = shoot("dragon", "wood", 150, 0.01);
  assert.equal(truck.end.why, "away");
  assert.ok(truck.out && truck.out.s > 14 && truck.end.energy > 0.5 * truck.energy && truck.counts.plasma === 150);
  // over the wall: nothing is met, and the way ends where the stage does; into the floor: that stops anything
  const over = shoot("mosquito", "gold", 150, 0.01, 0.6), down = shoot("mosquito", "gold", 150, 0.01, -0.25);
  assert.ok(over.hit === null && over.out === null && over.end.why === "away" && over.counts.plasma === 0);
  assert.ok(down.hit.floor && down.end.why === "floor" && close(down.end.y, 0, 1e-9) && down.hit.x < 12 && down.end.energy === 0);
  // where it is at any moment: on its line, never further than light would be
  for (const t of [0, 1e-9, 1e-8, 3e-8, 1e-7]) {
    const at = whereAt(fast, t);
    assert.ok(at.s <= C * t + 1e-9 && at.s <= fast.end.s + 1e-9 && close(at.y, SLING.y, 1e-9));
  }
  assert.ok(close(whereAt(fast, 2e-8).s, 0.99 * C * 2e-8, 0.05) && whereAt(fast, 1).s === fast.end.s);
});

test("the film of a shot: so many million times slower while the toy flies, then faster and faster", () => {
  const fast = lightShot({ toy: "mosquito", material: "gold", count: 150, power: lightPull(0.99), angle: 0 });
  const reel = filmOf(fast);
  assert.deepEqual(reel.parts.map((p) => p.name), ["flight", "through", "fireball"]);
  assert.ok(close(reel.parts[0].to, 3.4, 1e-9) && close(reel.parts[0].t1, fast.hit.t, 1e-15));
  assert.ok(close(1 / reel.rate(1), 3.4 / fast.hit.t, 1e6) && 1 / reel.rate(1) > 8e7, "eighty million times slower");
  assert.equal(reel.at(0), 0);
  let before = -1;
  for (let f = 0; f <= reel.length + 1e-9; f += 0.05) {
    const t = reel.at(f);
    assert.ok(t > before, `time goes on at ${f.toFixed(2)} s`);
    before = t;
  }
  assert.ok(close(reel.at(reel.length), reel.parts.at(-1).t1, 1e-12));
  assert.ok(reel.rate(reel.length - 0.5) > 20 * reel.rate(1), "the end of the fireball is shown many times faster than the flight");
  assert.equal(reel.part(1), "flight");
  assert.equal(reel.part(reel.length - 0.1), "fireball");
  // a wall that is left: the film ends when the fireball has got to the last block it does anything to
  const weak = lightShot({ toy: "mosquito", material: "gold", count: 150, power: lightPull(0.01), angle: 0 });
  const end = filmOf(weak).parts.at(-1).t1;
  assert.ok(end >= Math.max(...weak.when) && end < 0.01, `over after ${end.toExponential(2)} s`);
  // one that leaves nothing: until the fireball has grown past the sling
  assert.ok(fireReach(reel.parts.at(-1).t1 - fast.blast.t, fast.blast.energy) > 12);
  // a miss has no wall to go through
  assert.deepEqual(filmOf(lightShot({ toy: "mosquito", material: "gold", count: 150, power: lightPull(0.01), angle: 0.6 })).parts.map((p) => p.name), ["flight", "fireball"]);
});

test("what a light-speed shot leaves of the wall is the engine's: it falls as any wall does, and the same shot does the same again", () => {
  const run = (toy, material, count, beta) => {
    const smash = new Smash({ toy, material, count });
    const pull = smash.aim(lightPull(beta), 0);
    const shot = lightShot({ toy, material, count, power: pull.power, angle: pull.angle });
    assert.equal(smash.blast({ fate: shot.fate, kick: shot.kick, speed: shot.beta * C, energy: shot.energy, x: shot.blast.x, y: shot.blast.y }), true);
    assert.equal(smash.blast({ fate: shot.fate, kick: shot.kick, speed: 1, energy: 1, x: 0, y: 0 }), false, "once");
    assert.equal(smash.release(), false, "and the sling has let go");
    const events = finish(smash);
    const result = smash.result(), standing = smash.standing, left = smash.left;
    smash.free();
    return { shot, result, events, standing, left };
  };
  // a hundredth of light speed at gold: the block that was hit is plasma, most of the others are knocked away
  const one = run("mosquito", "gold", 150, 0.01), again = run("mosquito", "gold", 150, 0.01);
  assert.equal(one.shot.counts.plasma, 1);
  assert.ok(one.result.smashed > 100 && one.result.smashed < 150, `${one.result.smashed} knocked out of place`);
  assert.ok(one.result.hit && close(one.result.hit.energy, one.shot.energy, 1) && one.result.seconds < REST.longest);
  assert.deepEqual([again.result.smashed, again.result.score, again.result.far], [one.result.smashed, one.result.score, one.result.far]);
  assert.ok(one.events.some((e) => e.type === "blast") && one.events.some((e) => e.type === "knock") && one.events.at(-1).type === "rest");
  // the shortest pull at gold: every block is nudged, none is moved, and all stand again
  const nudge = run("mosquito", "gold", 150, 1e-4);
  assert.equal(nudge.result.smashed, 0);
  assert.equal(nudge.standing, 150);
  // the same at styrofoam wrecks the wall
  assert.ok(run("mosquito", "styrofoam", 150, 1e-4).result.smashed > 100);
  // where nothing is left there is nothing to wait for: plasma counts where it stood, what was blown away where it came down
  const gone = run("mosquito", "styrofoam", 150, 0.01);
  assert.equal(gone.shot.left, 0);
  assert.equal(gone.left, 150);
  assert.equal(gone.result.smashed, gone.shot.counts.blown);
  assert.ok(gone.result.seconds <= REST.quiet + 2 * REST.every + 1e-9 && gone.result.far > 20);
});

/* ---------------------------------------------- what a light-speed shot sounds like */

test("the light-speed sounds: the heart beats faster towards the wall, and every cue can be given as a film gives them", async () => {
  const { LightSound, beats } = await import(dir + "lightsound.js?v=1");
  const times = beats(4.2);
  assert.ok(times.length >= 5 && times[0] > 0.2 && times.at(-1) < 4.2 - 0.25, "all of them within the flight");
  for (let i = 2; i < times.length; i++) assert.ok(times[i] - times[i - 1] < times[i - 1] - times[i - 2], "each sooner after the last than the one before");
  assert.deepEqual(beats(0.5), [], "a flight too short for a heartbeat has none");
  // A stand-in for the browser's sound: nodes that take any setting and can be connected to anything. What it
  // shows is that every cue runs to its end and that they are written down in the order they were given; what
  // they sound like only ears can say (what can be measured of them, scripts/smasher-sounds.cjs measures).
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  let started = 0, stopped = 0;
  const node = () => new Proxy({ connect: (to) => to, disconnect() {}, start: () => void started++, stop: () => void stopped++ }, { get: (own, key) => (key in own ? own[key] : (own[key] = param())) });
  const ctx = new Proxy({ currentTime: 0, sampleRate: 8000, createBuffer: (channels, n) => ({ getChannelData: () => new Float32Array(n) }) }, { get: (own, key) => (key in own ? own[key] : String(key).startsWith("create") ? node : undefined) });
  const light = new LightSound(ctx, node(), {});
  light.real = false; // nothing to tidy up later: there is no later here
  light.charge(0);
  assert.deepEqual(light.said, [], "a sling that is not pulled makes no sound");
  for (let i = 1; i <= 40; i++) {
    ctx.currentTime += 1 / 60;
    light.charge(i / 40);
  }
  assert.ok(started >= 5, "it hums");
  light.charge(0); // let off again
  ctx.currentTime += 1;
  light.charge(0.7);
  light.launch(1);
  light.flight(4.2, 1);
  const flying = started;
  ctx.currentTime += 4.2;
  light.hush();
  assert.ok(stopped >= flying - 60, "whatever sounded is cut off");
  ctx.currentTime += 0.42;
  light.hit(1);
  ctx.currentTime += 0.9;
  light.white(2.2);
  assert.ok(light.groups.has("hit") && light.groups.has("ring") && !light.groups.has("flight"));
  light.stop();
  assert.equal(light.groups.size, 0, "and then all of it");
  assert.deepEqual(light.said.map(([cue]) => cue), ["charge", "charge", "launch", "flight", "hush", "hit", "white", "stop"]);
  assert.deepEqual(light.said.map(([, at]) => at).slice(2), [1.667, 1.667, 5.867, 6.287, 7.187, 7.187], "each with its time");
  // a weak shot, hurried along, and one that is aborted: no cue needs another to have come first
  light.hit(0.1);
  light.hush();
  light.white(1.5);
  light.launch(0);
  light.stop();
});

/* ------------------------------------------------------------------- the page */

test("the page: nothing from another site, nothing put together as markup, both languages complete", () => {
  const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
  const html = read("game.html"), js = read("game.js"), css = read("game.css");
  assert.ok(!/<script[^>]+src="https?:|<link[^>]+rel="(stylesheet|preload)"[^>]+href="https?:/.test(html), "no code, styles or fonts from other sites");
  assert.ok(!/cloudflareinsights/.test(html), "a game a small child plays is not counted by anyone else");
  for (const f of ["game.js", "render.js", "sim.js", "light.js", "lightsound.js", "records.js", "tank.js", "tankmodel.js", "tanksound.js"]) {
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
  assert.equal(new Set(keys("en")).size, keys("en").length, "no word is written down twice, where the second would take the place of the first");
  for (const key of new Set([...js.matchAll(/\bt\("(\w+)"\)/g)].map((m) => m[1]))) assert.ok(keys("en").includes(key), `the page asks for "${key}", and it is there`);
  assert.ok(!block("de").includes("ß"), "Swiss spelling");
  for (const key of html.match(/data-t="(\w+)"/g).map((m) => m.slice(8, -1))) assert.ok(keys("en").includes(key), `text for ${key}`);
  // What the page shows before its script has run is the English text, word for word.
  const words = Object.fromEntries([...block("en").matchAll(/^    (\w+): "(.*)",$/gm)].map((m) => [m[1], m[2]]));
  const own = [...html.matchAll(/data-t="(\w+)">([^<]*)</g)];
  assert.equal(own.length, html.match(/data-t="/g).length);
  for (const [, key, text] of own) assert.equal(text, words[key], `the page's own text for ${key}`);
  assert.match(js, /rankings\.finish\(mine/, "a finished smash goes to the rankings without a button");
  assert.match(js, /if \(itself\) [^;]*;\s+else if \(result\.light\) [^;]*;\s+else if \(result\.score < 1\)[^;]*;\s+else \{[^}]*rankings\.finish\(mine/s, "but not one that played itself, nor a shot with the light-speed sling, nor one that moved nothing");
  assert.ok(!/btn-save/.test(js + html));
  assert.match(js, /query\.has\("demo"\)/, "?demo plays smash after smash hands-free");
  assert.ok(html.indexOf('id="btn-name"') < html.indexOf('id="result"'), "the name is there before the first smash");
  assert.match(html, /<whattheai-shortlist class="shortlist" id="shortlist" tone="light">/);
  assert.match(html, /<whattheai-sign><\/whattheai-sign>/);
  assert.match(html, /<html lang="en">/);
  // A throw takes two steps: the cross says where, the pull says how hard, and nothing else.
  assert.match(html, /id="cross"[^>]*hidden/, "the cross is in the page, and hidden until the wall stands");
  assert.match(html, /<b class="nr" id="step" hidden><\/b><span id="hint"><\/span>/, "the hint says which step it is");
  assert.match(js, /setPull\(dx > 0\.2 \* power \? 0 : power, angleFor\(power\)\)/, "which way the finger strays while it pulls does not move the aim");
  assert.match(js, /ArrowLeft: \[keyPull, 0\.04\], ArrowRight: \[keyPull, -0\.04\], ArrowUp: \[keySight, 1\], ArrowDown: \[keySight, -1\]/, "on a keyboard: up and down aim, left and right pull");
  assert.match(js, /if \(pulling\.moved < 8 && state === "aim"\)/, "a tap is no pull: it goes back to the cross");
  // The four boxes of the plan's flow, in the order the plan had them.
  assert.deepEqual([...html.matchAll(/data-step="(\w+)"/g)].map((m) => m[1]), ["toy", "blocks", "build", "smash"]);
  // The toys are the family's own, under names of the game's own: no maker's and no character's name is written anywhere.
  const said = (html + js + css + read("records.js") + read("render.js") + read("sim.js") + read("light.js") + read("lightsound.js") + read("tank.js") + read("tankmodel.js") + read("tanksound.js")).replace(/shantell/gi, "");
  assert.ok(!/hot ?wheels|mattel|\bsonic\b|shadow the|hedgehog|batman|\bdc\b|sega|nintendo|lego|transformer|autobot|decepticon|hasbro/i.test(said)); // "sonic" as a word of its own: supersonic and hypersonic are speeds
  const seen = {};
  for (const f of ["sim.js", "light.js", "lightsound.js", "render.js", "records.js", "game.js", "tank.js", "tankmodel.js", "tanksound.js"])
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
  for (const file of ["lib/three.bundle.js", "lib/physics.bundle.js", "lib/THREE-LICENSE.txt", "lib/RAPIER-LICENSE.txt", "lib/three.bundle.js.LEGAL.txt", "lib/build.mjs", "package.json", "README.md", "light.js", "lightsound.js", "tank.js", "tankmodel.js", "tanksound.js"]) assert.ok(existsSync(at(file)), file);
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

// ---------- the tank robot ----------
/** Runs a tank's smash until its wall is at rest again (or for `limit` seconds). Returns what happened on the way. */
function settle(smash, limit = 30) {
  const events = [], until = smash.time + limit;
  do {
    smash.step();
    events.push(...smash.drain());
  } while (smash.phase === "fly" && smash.time < until);
  return events;
}
/** The cannon fires at a part of the wall's height, and its rod is followed until its charge goes off (or it is gone). Returns what happened on the way. */
function rodAt(smash, at = 0.5) {
  const angle = gunAngle(smash.wallX + 0.05, smash.wall.height * at), events = [];
  assert.equal(smash.fire(...muzzleAt(angle), angle), true, "it fires");
  for (let i = 0; i < 5000 && smash.rod; i++) {
    smash.step();
    events.push(...smash.drain());
  }
  assert.equal(smash.rod, null, "the rod's way is short");
  return events;
}

test("the tank robot: no toy for the sling, as heavy as a real tank, and never in the rankings", () => {
  assert.deepEqual(CHOICES.map((t) => t.id), [...TOYS.map((t) => t.id), "tank"], "it is the last there is to choose");
  assert.ok(!TOYS.some((t) => t.weapons || t.id === "tank"), "the toys for the sling are the six they were");
  assert.equal(toyOf("tank"), TANK_ROBOT);
  assert.ok(TANK_ROBOT.weapons && TANK_ROBOT.shell === SHELL && TANK_ROBOT.mass === 60000);
  assert.equal(TANK.x, TANK_ROBOT.place.x, "the drawing and the engine have it in the same place");
  assert.ok(close(TANK_ROBOT.place.long, 2 * TANK.scale, 1e-9), "its hull is two units of its drawing long");
  // its picture is one of its model (scripts/smasher-tank.cjs), small enough for a phone, and as large as the page is told
  const file = new URL(dir + TANK_ROBOT.image, import.meta.url), bytes = readFileSync(file);
  assert.equal(TANK_ROBOT.image, "art/tank.webp");
  assert.ok(bytes.length > 2000 && bytes.length < 90_000);
  assert.equal(bytes.toString("latin1", 0, 4) + bytes.toString("latin1", 8, 12), "RIFFWEBP");
  if (bytes.toString("latin1", 12, 16) === "VP8X") assert.deepEqual([1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)], TANK_ROBOT.pixels);
  // in the engine: it stands, and neither a pull nor letting go does anything
  const smash = new Smash({ toy: "tank", material: "wood", count: 150 });
  assert.ok(smash.armed && smash.toyKind === SHELL && smash.toyOut, "what flies is its shell, and none is on its way");
  smash.aim(1, 0.3);
  assert.equal(smash.release(), false, "there is no sling to let go");
  assert.equal(smash.phase, "aim");
  for (let i = 0; i < 120; i++) smash.step();
  assert.deepEqual([smash.result().smashed, smash.result().toy, smash.shots, smash.sung], [0, "tank", 0, 0], "and its wall stands");
  smash.free();
  // a toy for the sling has no weapons
  const sling = new Smash({ toy: "dragon", material: "wood", count: 10 });
  assert.equal(sling.fire(0, 1, 0), false);
  assert.ok(!sling.armed);
  sling.free();
  // and whatever it does is not ranked
  const record = makeRecord({ score: 5000, toy: "dragon", material: "wood", blocks: 150, smashed: 150, far: 30, speed: SOUND }, "Captain Crash", "a1");
  assert.equal(validRecord(record), true);
  assert.equal(validRecord({ ...record, toy: "tank" }), false);
});

test("the cannon: a real long rod's weight, length and speed, a barrel that points where it is told, and a megaton in the middle of the wall", () => {
  // what the maker of such a round says of its rod; tungsten; and a megaton of TNT
  assert.deepEqual([SHELL.mass, SHELL.long, SHELL.speed, SHELL.density, SHELL.charge], [10, 0.924, 1552.5, 19250, 4.184e15]);
  assert.ok(close(SHELL.speed * 3.6, 5589, 0.01) && close(SHELL.speed / SOUND, 4.53, 0.01), "5,589 km/h: four and a half times as fast as sound");
  const thick = Math.sqrt(SHELL.mass / SHELL.density / ((Math.PI / 4) * SHELL.long));
  assert.ok(close(thick, SHELL.size[1], 0.002) && SHELL.size[0] === SHELL.long, `10 kg of tungsten as long as that are ${thick} m thick: as it is drawn`);
  assert.ok(close(SHOT.motion, 0.5 * 10 * 1552.5 ** 2, 1e-6) && SHOT.charge === SHELL.charge && SHOT.megatons === 1 && close(SHOT.all, SHOT.motion + SHOT.charge, 1));
  assert.ok(SHOT.charge > 3e8 * SHOT.motion, "next to its charge, its speed brings nothing");
  // E = mc²: so much antimatter, and as much of the rod, are gone
  assert.ok(close((2 * SHOT.antimatter * C * C) / SHOT.charge, 1, 1e-12) && close(SHOT.antimatter * 1000, 23.28, 0.01), `${SHOT.antimatter * 1000} g of antimatter`);
  assert.ok(RELOAD > 0.5 && RELOAD < 3);
  // the barrel: a straight line from where it turns, through the muzzle, to the place
  for (const [x, y] of [[6, 0.4], [8, 2.2], [12, 6], [30, 1.14]]) {
    const angle = gunAngle(x, y), [mx, my] = muzzleAt(angle), tx = TANK.x + TANK.scale * TANK.gun.x, ty = TANK.scale * TANK.gun.y;
    assert.ok(close(Math.hypot(mx - tx, my - ty), TANK.scale * TANK.gun.long, 1e-9), "the muzzle is a barrel's length from there");
    assert.ok(Math.abs((mx - tx) * (y - ty) - (my - ty) * (x - tx)) < 1e-9, `(${x}, ${y}) lies on the barrel's line`);
  }
  assert.equal(gunAngle(6, -50), TANK.gun.low, "it can be lowered only so far,");
  assert.equal(gunAngle(TANK.x, 50), TANK.gun.high, "and raised only so far");
  assert.ok(muzzleAt(0)[0] > TANK.x + TANK_ROBOT.place.long / 2, "the muzzle is ahead of the hull, which is in nobody's way");

  const shoot = () => {
    const smash = new Smash({ toy: "tank", material: "wood", count: 150 });
    for (let i = 0; i < 60; i++) smash.step();
    return { smash, events: rodAt(smash) };
  };
  const { smash, events } = shoot();
  const kinds = events.map((e) => e.type), hit = events.find((e) => e.type === "impact"), burst = events.find((e) => e.type === "burst"), bores = events.filter((e) => e.type === "bore");
  assert.deepEqual([kinds[0], kinds.at(-1), kinds.filter((k) => k === "impact").length, kinds.filter((k) => k === "burst").length], ["throw", "burst", 1, 1], "it flies, it hits, it bores, and its charge goes off: once");
  assert.ok(kinds.indexOf("impact") < kinds.indexOf("bore") && kinds.lastIndexOf("bore") < kinds.indexOf("burst"));
  assert.ok(hit.speed === SHELL.speed && close(hit.energy, SHOT.motion, 1e-6), "nothing slows it on its way to the wall");
  assert.ok(hit.time > 0.002 && hit.time < 0.02, "a few thousandths of a second after the shot");
  assert.ok(close(hit.y, smash.wall.height * 0.5, 0.15), "where the barrel pointed");
  assert.ok(hit.x >= smash.wallX - 1e-9 && hit.x < smash.wallX + BOND * BLOCK + BLOCK / 16 + 1e-9, `it is noticed within a sixteenth of a block of the wall's face: ${hit.x - smash.wallX} m in`);
  // it bores to the middle of the wall: every block on its line is gone, and none beside it
  assert.ok(close(burst.x, smash.wallX + smash.wall.width / 2, 1e-6) && close(burst.y, hit.y, 0.2), `the middle of the wall: ${burst.x - smash.wallX} of ${smash.wall.width} m`);
  assert.deepEqual([burst.energy, burst.stopped, burst.bored, smash.bored], [SHELL.charge, false, bores.length, bores.length]);
  assert.ok(bores.length >= 6 && bores.length <= 9, `${bores.length} blocks of 20 cm on the way to the middle`);
  const slope = Math.tan(smash.burst ? Math.atan2(burst.y - hit.y, burst.x - hit.x) : 0);
  for (const bore of bores) {
    assert.equal(smash.out[bore.block], 1);
    assert.ok(bore.x > hit.x - BLOCK && bore.x < burst.x + BLOCK && Math.abs(bore.y - (hit.y + slope * (bore.x - hit.x))) <= BLOCK * 0.75, "a block on its line");
  }
  assert.equal(new Set(bores.map((b) => b.block)).size, bores.length, "each once");
  assert.equal(smash.left, bores.length, "and nothing else is gone yet");
  assert.ok(close(burst.deep, Math.hypot(burst.x - hit.x, burst.y - hit.y), 1e-9) && close(burst.depth, depthIn(materialOf("wood")), 1e-12));
  // one megaton to a wall: there is no second shot
  const angle = gunAngle(smash.wallX, 0.5);
  assert.equal(smash.fire(...muzzleAt(angle), angle), false);
  assert.deepEqual([smash.shots, smash.toyOut], [1, true]);
  // the megaton: nothing that is still there is left
  const fire = megaton(smash, burst.x, burst.y);
  assert.deepEqual([fire.x, fire.y, fire.energy], [burst.x, burst.y, SHELL.charge]);
  assert.deepEqual(fire.counts, { plasma: 150 - bores.length, blown: 0, pushed: 0, alone: 0 });
  for (let i = 0; i < smash.count; i++) assert.equal(fire.fate[i], smash.out[i] ? 0 : FATE.plasma, "what the rod took before is not counted twice");
  assert.equal(smash.blast({ fate: fire.fate, kick: fire.kick, speed: SHELL.speed, energy: SHOT.all, x: fire.x, y: fire.y }), true);
  assert.equal(smash.blast({ fate: fire.fate, kick: fire.kick, speed: SHELL.speed, energy: SHOT.all, x: fire.x, y: fire.y }), false, "once");
  assert.equal(smash.left, 150, "every block is gone");
  const blown = smash.time;
  settle(smash, 20);
  const result = smash.result();
  assert.ok(smash.phase === "aim" && smash.time - blown <= REST.quiet + 2 * REST.every + STEP + 1e-9, `where nothing is left there is nothing to wait for: ${smash.time - blown} s`);
  assert.deepEqual([result.toy, result.smashed, result.energy, result.speed], ["tank", 0, SHOT.all, SHELL.speed]);
  smash.free();
  // the same shot does the same again
  const again = shoot(), second = again.events.find((e) => e.type === "burst");
  assert.deepEqual([second.x, second.y, second.bored, second.time], [burst.x, burst.y, burst.bored, burst.time], "nothing is left to chance");
  again.smash.free();
});

test("how deep the rod goes is Newton's rule: its own length, times how many times denser it is. Gold stops it", () => {
  const of = (id) => materialOf(id);
  for (const m of MATERIALS) {
    assert.ok(close(depthIn(m), (SHELL.long * SHELL.density) / m.density, 1e-12));
    assert.deepEqual(boreOf(m), { depth: depthIn(m), denser: SHELL.density / m.density });
  }
  assert.deepEqual(MATERIALS.map((m) => Math.round(depthIn(m) * 100) / 100), [711.48, 37.06, 7.41, 2.27, 0.92], "from styrofoam to gold, in metres");
  assert.ok(close(boreOf(of("gold")).denser, 1, 0.01), "tungsten is as dense as gold: there it gets its own length in");
  const shot = (material, count, at = 0.5) => {
    const smash = new Smash({ toy: "tank", material, count });
    for (let i = 0; i < 30; i++) smash.step();
    const events = rodAt(smash, at), burst = events.find((e) => e.type === "burst"), bores = events.filter((e) => e.type === "bore");
    const fire = megaton(smash, burst.x, burst.y), seen = { burst, bores, fire, wallX: smash.wallX, wall: smash.wall, hit: events.find((e) => e.type === "impact") };
    smash.free();
    return seen;
  };
  // gold: after 92 cm it has stopped, well before the middle, and there its charge goes off
  const gold = shot("gold", 300);
  assert.ok(gold.burst.stopped && close(gold.burst.deep, depthIn(of("gold")), 1e-6), `${gold.burst.deep} m into gold`);
  assert.ok(gold.burst.x < gold.wallX + gold.wall.width / 2 - 0.8 && gold.bores.length === 5, `${gold.bores.length} blocks`);
  // the deeper it is, the slower: by Newton's rule it has lost all its speed where it stops
  for (let i = 1; i < gold.bores.length; i++) assert.ok(gold.bores[i].speed < gold.bores[i - 1].speed);
  assert.ok(gold.bores[0].speed <= SHELL.speed && gold.bores.at(-1).speed < 0.5 * SHELL.speed && gold.bores.at(-1).speed > 0);
  // steel: 2.27 m. A wall of 300 is 4 m wide, and it gets to the middle; in one of 1,000 it sticks
  const steel = shot("steel", 300), thick = shot("steel", 1000);
  assert.ok(!steel.burst.stopped && close(steel.burst.x, steel.wallX + steel.wall.width / 2, 1e-6));
  assert.ok(thick.burst.stopped && close(thick.burst.deep, depthIn(of("steel")), 1e-6) && thick.burst.x < thick.wallX + thick.wall.width / 2 - 1);
  // concrete does not stop it, and wood hardly slows it
  const concrete = shot("concrete", 300), wood = shot("wood", 300);
  assert.ok(!concrete.burst.stopped && !wood.burst.stopped);
  assert.ok(wood.bores.at(-1).speed > 0.96 * SHELL.speed && concrete.bores.at(-1).speed < 0.9 * SHELL.speed && concrete.bores.at(-1).speed > 0.8 * SHELL.speed);
  // a megaton does not care what the wall is made of, or where in it the rod got to
  for (const seen of [gold, steel, thick, concrete, wood]) {
    assert.equal(seen.fire.counts.plasma, seen.wall.count - seen.bores.length, "all plasma");
    assert.deepEqual([seen.fire.counts.blown, seen.fire.counts.pushed, seen.fire.counts.alone], [0, 0, 0]);
  }
  // a steep shot at a high wall leaves it by the top: its fuse is set to the middle of what it has of the wall
  const steep = shot("steel", 1000, 0.92);
  assert.ok(!steep.burst.stopped && steep.burst.y < steep.wall.height && steep.burst.y > steep.hit.y + 0.1 && steep.burst.x < steep.wallX + steep.wall.width / 2 - 1, `it goes off at ${steep.burst.y} m, in a wall ${steep.wall.height} m high`);
  // a rod that meets no block goes off over the middle of the wall all the same
  const smash = new Smash({ toy: "tank", material: "wood", count: 150 });
  const over = Math.atan2(smash.wall.height + 0.4 - muzzleAt(0)[1], smash.wallX - muzzleAt(0)[0]), events = [];
  assert.equal(smash.fire(...muzzleAt(over), over), true);
  for (let i = 0; i < 5000 && smash.rod; i++) {
    smash.step();
    events.push(...smash.drain());
  }
  const missed = events.find((e) => e.type === "burst");
  assert.ok(missed && !events.some((e) => e.type === "impact" || e.type === "bore") && missed.bored === 0 && missed.deep === 0);
  assert.ok(close(missed.x, smash.wallX + smash.wall.width / 2, 1e-6) && missed.y > smash.wall.height);
  assert.equal(megaton(smash, missed.x, missed.y).counts.plasma, 150);
  smash.free();
});

test("a megaton is the light-speed sling's fireball, by the same rule: of the largest wall of the heaviest blocks, nothing is left", () => {
  // the largest wall there is, of gold, and the charge at its very corner: the furthest block is 28 m away
  const wall = wallOf(COUNT.max), gold = materialOf("gold"), placeOf = (i) => [wall.spots[i * 2], wall.spots[i * 2 + 1]];
  const fire = fireOn({ sources: [{ x: 0, y: 0, t: 0, energy: SHELL.charge, block: -1 }], count: wall.count, placeOf, stuff: gold });
  assert.equal(fire.counts.plasma, wall.count, `${wall.count} blocks of gold, ${wall.width} m wide`);
  let last = -1, least = Infinity;
  for (let i = 0; i < wall.count; i++) {
    const [x, y] = placeOf(i), r = Math.max(Math.hypot(x, y), BLOCK / 2);
    assert.ok(close(fire.when[i] / reachTime(r, SHELL.charge), 1, 1e-5), "the fire reaches each as it reaches anything that far off");
    least = Math.min(least, fire.heat[i]);
    if (y === placeOf(0)[1]) {
      assert.ok(fire.when[i] > last, "the nearer, the sooner");
      last = fire.when[i];
    }
  }
  assert.ok(least > 1 && least < 1e4, `the furthest block takes ${least} times what turns it to plasma`);
  assert.ok(last < 1e-3, "and all of it is over in less than a thousandth of a second");
  // a thousandth of that charge would not do it: the megaton is no bigger than the largest wall asks for
  const less = fireOn({ sources: [{ x: 0, y: 0, t: 0, energy: SHELL.charge / 1e4, block: -1 }], count: wall.count, placeOf, stuff: gold });
  assert.ok(less.counts.plasma < wall.count);
  // what the lasers or the rod took before is passed over
  const some = fireOn({ sources: [{ x: 0, y: 0, t: 0, energy: SHELL.charge, block: -1 }], count: 100, placeOf, stuff: gold, skip: (i) => i % 2 === 1 });
  assert.equal(some.counts.plasma, 50);
  for (let i = 0; i < 100; i++) assert.deepEqual([some.fate[i], Number.isFinite(some.when[i])], i % 2 ? [0, false] : [FATE.plasma, true]);
});

test("the sound lasers: every material rings at a pitch of its own, and tears at a loudness of its own. The beams bring more", () => {
  assert.deepEqual(Object.keys(STIFFNESS), MATERIALS.map((m) => m.id), "a stiffness for every material");
  assert.deepEqual(Object.keys(TENSILE), MATERIALS.map((m) => m.id), "and how hard each can be pulled");
  const of = (id) => materialOf(id);
  // sound in a bar: the root of stiffness over density
  assert.ok(close(soundIn(of("steel")), Math.sqrt(200e9 / 7850), 1e-6) && close(soundIn(of("steel")), 5048, 1), "steel: about 5 km a second, as the books have it");
  assert.ok(close(soundIn(of("gold")), 2023, 1) && close(soundIn(of("concrete")), 3536, 1));
  for (const m of MATERIALS) assert.ok(close(ringOf(m), soundIn(m) / (2 * BLOCK), 1e-9), "a block rings at the note whose half wave is as long as it is");
  const high = [...MATERIALS].sort((a, b) => ringOf(b) - ringOf(a)).map((m) => m.id);
  assert.deepEqual(high, ["steel", "wood", "concrete", "gold", "styrofoam"]);
  for (const m of MATERIALS) {
    const heard = ringOf(m) / 2 ** SASER.octaves;
    assert.ok(heard > 60 && heard < 1000, `${m.id} is heard at ${Math.round(heard)} Hz: a note, on any loudspeaker`);
    // the notes of a wall: the block's own at half the wall's height, an octave either way from the floor to the top
    assert.ok(close(noteOf(m, 1.5, 3), heard, 1e-9));
    assert.ok(close(noteOf(m, 0, 3), heard / 2, 1e-9) && close(noteOf(m, 3, 3), heard * 2, 1e-9));
    let last = 0;
    for (let y = 0; y <= 3.001; y += 0.1) {
      const note = noteOf(m, y, 3), steps = 12 * Math.log2(note / heard), degree = ((Math.round(steps) % 12) + 12) % 12;
      assert.ok(close(steps, Math.round(steps), 1e-9) && [0, 2, 4, 7, 9].includes(degree), "every note is one of the five that go with each other");
      assert.ok(note >= last, "and the higher the block, the higher the note");
      last = note;
    }
  }
  // decibels: 0 dB is a millionth of a millionth of a watt through a square metre, and every 10 dB more is ten times as much
  assert.ok(close(powerOf(0), 1e-12, 1e-24) && close(powerOf(120), 1, 1e-9) && close(powerOf(137) / powerOf(127), 10, 1e-9));
  // a sound tears what it runs through when its wave pulls as hard as the stuff holds: σ² / (2·ρ·c) watts through a square metre
  for (const m of MATERIALS) assert.ok(close(powerOf(tearsAt(m)) / (TENSILE[m.id] ** 2 / (2 * m.density * soundIn(m))), 1, 1e-9));
  assert.deepEqual(MATERIALS.map((m) => Math.round(tearsAt(m) * 10) / 10), [182.1, 205.6, 177.2, 213.1, 202.7], "from styrofoam to gold, in decibels");
  assert.deepEqual([...MATERIALS].sort((a, b) => tearsAt(a) - tearsAt(b)).map((m) => m.id), ["concrete", "styrofoam", "gold", "wood", "steel"], "concrete, weak when it is pulled, gives first; steel last");
  // the beams bring 220 dB: ten thousand million watts through a square metre, more than any of them takes
  assert.equal(SASER.level, 220);
  assert.ok(close(powerOf(SASER.level), 1e10, 1));
  for (const m of MATERIALS) assert.ok(SASER.level - tearsAt(m) > 6, `${m.id} tears ${SASER.level - tearsAt(m)} dB below the beams`);
  assert.ok(SASER.level > 194, "louder than any sound can be in air");
});

test("the beams go straight through: whatever they touch is sound at once, to the far side of the wall, and what stood on it falls", () => {
  const smash = new Smash({ toy: "tank", material: "wood", count: 150 });
  for (let i = 0; i < 60; i++) smash.step();
  const { wallX, wall } = smash, row = 5.5 * BLOCK; // the middle of the sixth course
  // what the beams' middle line meets first: the nearest block on it, wherever the line comes from
  const level = firstBlock(smash, 0, row, 1, 0);
  assert.ok(level.block >= 0 && close(smash.place[level.block * 3 + 1], row, 1e-6), "a block of that course");
  assert.ok(close(level.far, smash.place[level.block * 3] - BLOCK / 2, 1e-6), "met at its near face");
  for (let i = 0; i < smash.count; i++) if (close(smash.place[i * 3 + 1], row, 1e-6)) assert.ok(smash.place[i * 3] >= smash.place[level.block * 3] - 1e-6, "none of its course is nearer");
  assert.deepEqual(firstBlock(smash, 0, row, -1, 0), { block: -1, far: SASER.reach }, "nothing lies the other way");
  assert.equal(firstBlock(smash, 0, wall.height + 2, 1, 0).block, -1, "nor over the wall");
  const down = firstBlock(smash, 0, 2, Math.SQRT1_2, -Math.SQRT1_2, 50);
  assert.ok(down.block === -1 && close(down.far, 2 * Math.SQRT2, 1e-9), "a line into the floor ends there");
  const [sx, sy] = SHOULDER, aim = Math.atan2(row - sy, wallX + 0.05 - sx), slant = firstBlock(smash, sx, sy, Math.cos(aim), Math.sin(aim));
  assert.ok(slant.block >= 0 && Math.abs(smash.place[slant.block * 3 + 1] - row) <= BLOCK + 1e-6, "from the robot's shoulder, pointing at that course, it meets the wall's face there");

  // the beams, level along that course: it and the one over it and the one under it are gone, from the near face to the far one, at once
  assert.ok(SASER.wide === 0.5 && SASER.most >= 3 * wall.cols);
  const done = cut(smash, 0, row, 1, 0);
  assert.equal(done.gone.length, 3 * wall.cols, `three courses of ${wall.cols}`);
  assert.deepEqual([done.far, done.more], [SASER.reach, false], "and the beams go on behind the wall, as far as they reach");
  assert.equal(smash.sung, done.gone.length);
  for (const [k, g] of done.gone.entries()) {
    assert.ok(Math.abs(g.y - row) <= BLOCK + 1e-6 && smash.out[g.block] === 1, "a block of those three courses, and it is no more");
    if (k) assert.ok(g.x >= done.gone[k - 1].x - 1e-6, "the nearest went first");
  }
  for (let i = 0; i < smash.count; i++) assert.equal(smash.out[i], Math.abs(smash.home[i * 2 + 1] - row) <= BLOCK + 1e-6 ? 1 : 0, "and no other");
  assert.equal(smash.vanish(done.gone[0].block), false, "a block is taken apart once");
  assert.equal(smash.vanish(-1), false);
  assert.deepEqual(cut(smash, 0, row, 1, 0).gone, [], "where nothing is left, nothing more goes");
  assert.equal(firstBlock(smash, 0, row, 1, 0).block, -1, "the way is clear");
  const floor = cut(smash, 0, 2, Math.SQRT1_2, -Math.SQRT1_2, 50);
  assert.ok(close(floor.far, 2 * Math.SQRT2, 1e-9) && floor.gone.length === 0, "beams into the floor end there");
  // what stood over the cut comes down, by the engine's own rules, and is counted as any block that is knocked down
  settle(smash, 20);
  const result = smash.result();
  assert.ok(result.smashed > 20, `${result.smashed} blocks have fallen into the gap`);
  assert.ok(result.smashed + smash.sung <= smash.count, "a block is either sound or somewhere");
  assert.equal(smash.phase, "aim", "and then the wall is at rest again");
  smash.free();

  // in a picture, no more than so many: of the largest wall, a level cut takes the nearest, and the rest in the pictures after
  const big = new Smash({ toy: "tank", material: "styrofoam", count: 4000 });
  let pictures = 0, sung = 0, more = true;
  while (more && pictures < 20) {
    const part = cut(big, 0, 2.1, 1, 0);
    assert.ok(part.gone.length <= SASER.most);
    sung += part.gone.length;
    more = part.more;
    pictures++;
  }
  assert.ok(sung === 3 * big.wall.cols && pictures === Math.ceil(sung / SASER.most) && pictures > 1, `${sung} blocks in ${pictures} pictures`);
  // a slanted cut from the robot's hand goes through the whole wall, too, and out at its top or its back
  const hand = [SHOULDER[0] + TANK.arm.long * TANK.scale, SHOULDER[1]], turn = 0.2, slanted = [];
  for (let i = 0; i < 20; i++) slanted.push(...cut(big, hand[0], hand[1], Math.cos(turn), Math.sin(turn)).gone);
  assert.ok(slanted.length > 100, `${slanted.length} blocks`);
  const ys = slanted.map((g) => g.y), xs = slanted.map((g) => g.x);
  assert.ok(close(Math.max(...xs) - Math.min(...xs), big.wall.width, 2 * BLOCK) && Math.max(...ys) - Math.min(...ys) > 2, "from the near face up and through, and out at the back");
  for (const g of slanted) assert.ok(Math.abs((g.x - hand[0]) * Math.sin(turn) - (g.y - hand[1]) * Math.cos(turn)) <= SASER.wide / 2 + 0.35 * BLOCK + 1e-6, "none further from the beams' middle than half their width and a little");
  big.free();
});

test("the tank's sounds: every cue can be given, in any order, and no more than a dozen notes ring at once", async () => {
  const { TankSound } = await import(dir + "tanksound.js?v=2");
  // the stand-in for the browser's sound that the light-speed sounds are tried with
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  let started = 0, stopped = 0;
  const node = () => new Proxy({ connect: (to) => to, disconnect() {}, start: () => void started++, stop: () => void stopped++ }, { get: (own, key) => (key in own ? own[key] : (own[key] = param())) });
  const ctx = new Proxy({ currentTime: 0, sampleRate: 8000, createBuffer: (channels, n) => ({ getChannelData: () => new Float32Array(n) }) }, { get: (own, key) => (key in own ? own[key] : String(key).startsWith("create") ? node : undefined) });
  const sound = new TankSound(ctx, node(), {});
  sound.real = false; // nothing to tidy up later: there is no later here
  sound.roll(0);
  sound.beam(0);
  assert.deepEqual(sound.said, [], "a tank that stands and lasers that are off make no sound");
  for (let i = 0; i < 30; i++) {
    ctx.currentTime += 1 / 60;
    sound.roll(1 - i / 30);
  }
  sound.roll(0);
  sound.turn(true, 1.8);
  ctx.currentTime += 2;
  for (let i = 0; i < 20; i++) {
    ctx.currentTime += 1 / 60;
    sound.beam(1, i % 2);
  }
  // blocks go faster than notes can ring
  let rang = 0;
  for (let i = 0; i < 40; i++) rang += sound.note(noteOf(materialOf("steel"), i * 0.1, 4), "steel", i / 40 - 0.5) ? 1 : 0;
  assert.equal(rang, 12, "a dozen at once, and the rest go unheard");
  ctx.currentTime += 3;
  for (const m of MATERIALS) assert.equal(sound.note(noteOf(m, 1, 3), m.id), true, `${m.id} has a voice`);
  sound.beam(0);
  sound.turn(false, 1.8);
  ctx.currentTime += 2;
  // a shot, as the page gives it: the cannon, the rod on its way and in the wall, every block that gives way to it,
  // the silence, the fireball that swells, and the thunder
  sound.fire();
  sound.whizz(0.2, 0.03);
  sound.bore(1.2);
  for (let i = 0; i < 400; i++) sound.crack(1, i / 400 - 0.5);
  sound.hush();
  ctx.currentTime += 0.85;
  sound.swell(3.9);
  ctx.currentTime += 3;
  sound.rumble(7.5, 0.12);
  assert.deepEqual(sound.said.map(([cue]) => cue), ["roll", "turn up", "beam", "beam off", "turn down", "fire", "whizz", "bore", "hush", "swell", "rumble"]);
  assert.equal(typeof sound.burst, "undefined", "a shell that goes off at the wall's face is no more");
  for (const [, at] of sound.said) assert.ok(Number.isFinite(at));
  assert.ok(started > 150, `${started} tones and noises were started`);
  const before = stopped;
  sound.stop();
  assert.ok(stopped > before, "and all of it can be stopped");
  assert.equal(sound.said.at(-1)[0], "stop");
  sound.stop();
  assert.equal(sound.said.filter(([cue]) => cue === "stop").length, 1, "what is silent is not stopped again");
});

test("the tank in the page: two weapons where the sling has its switch, a result of its own, and nothing of it ranked", () => {
  const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
  const html = read("game.html"), js = read("game.js"), css = read("game.css");
  assert.match(html, /id="weapons" role="group">\s*<button class="chip switch" id="btn-cannon" type="button" aria-pressed="true" hidden data-t="cannon">Cannon<\/button>\s*<button class="chip switch" id="btn-lasers" type="button" aria-pressed="false" hidden data-t="lasers">Lasers<\/button>/);
  assert.match(js, /\$\("btn-light"\)\.hidden = next === "tank";\s+\$\("btn-cannon"\)\.hidden = \$\("btn-lasers"\)\.hidden = next !== "tank";/, "one or the other, never both");
  assert.match(js, /if \(smash\.armed\) \{\s+tankSound\?\.roll\(0\);\s+startTank\(\);\s+\} else startAim\(\);/, "a tank's wall is not aimed at with the sling");
  assert.match(js, /if \(e\.type !== "pointercancel" && !tank\.goal\) askToFire\(\);/, "the cannon fires as the finger lets go");
  assert.match(js, /if \(state === "tank" && !tank\.goal && tank\.form === 0 && !tank\.shot && !fireCannon\(\)\) tank\.queued = true;/, "a shot asked for while it is being loaded is not lost");
  assert.match(js, /if \(tank\.queued && \(tank\.goal \|\| fireCannon\(\)\)\) tank\.queued = false;/, "it is fired as soon as the cannon can");
  assert.ok(!/tankLoad/.test(js), "the hint does not change while the cannon is loaded: a line that comes and goes would move the picture");
  assert.match(js, /const firing = robot && \(tank\.hold\.on \|\| tank\.key\);/, "the lasers are on for as long as the finger is down, or the key");
  assert.match(js, /function finishTank\(\) \{[^}]*tank: \{ shots: tank\.shots, seconds: tank\.seconds, sung: smash\.sung, megaton: null \}/s);
  for (const end of ["finishTank", "finishMegaton", "endTank"]) assert.ok(new RegExp(`function ${end}\\(\\) \\{`).test(js) && !new RegExp(`function ${end}\\(\\) \\{(?:(?!\\n\\}\\n).)*rankings\\.finish`, "s").test(js), "a round with the tank is never sent to the rankings");
  // the cannon's shot: one at a time, shown from the rod in the wall to the white, and a touch hurries it
  assert.match(js, /function fireCannon\(\) \{\s+if \(state !== "tank" \|\| tank\.form > 0 \|\| tank\.goal \|\| tank\.loaded > 0 \|\| tank\.shot\) return false;/);
  assert.match(js, /if \(tank\.shot\) return void \(tank\.shot\.hurry \|\|= tank\.shot\.stage !== "fly"\);/);
  assert.match(js, /if \(e\.type === "impact"\) shotBores\(e\);/);
  assert.match(js, /\} else if \(e\.type === "burst"\) return shotArms\(e\);/, "where the rod stops, everything stands still");
  assert.match(js, /rattle\(\)\?\.rumble\(7\.5, 0\.12\);\s+loud\(\)\?\.hit\(1, 0\.05\);\s+thunder\?\.white\(2\.4, 0\.55\);/, "the blow comes as the picture turns white");
  assert.match(js, /\$\("flash"\)\.style\.opacity = String\(reduced \? Math\.min\(Math\.max\(white, shot\.flare\), 0\.85\) : Math\.max\(white, shot\.flare\)\);/, "less of a flash for whoever asked for less");
  assert.match(js, /smash\.blast\(\{ fate: fire\.fate, kick: fire\.kick, speed: SHELL\.speed, energy: SHOT\.all, x: fire\.x, y: fire\.y \}\);/, "what the megaton does is the engine's to know");
  // the lasers go through the wall and on, to where the stage ends
  assert.match(js, /const done = cut\(smash, ox, oy, dx, dy, \(smash\.wallX \+ smash\.wall\.width \+ STAGE\.beyond - ox\) \/ Math\.max\(dx, 0\.2\)\);/);
  assert.ok(!/tank\.dose|takesFor|megaStopped|lessonShell/.test(js), "nothing is left of the weapons as they were");
  assert.match(js, /if \(result\.tank\) return showTankResult\(\);/);
  assert.match(js, /function stopLight\(keep = false\) \{[^}]*stopTank\(\);/s, "whatever ends a show ends the tank's too");
  assert.match(js, /store\.set\(farKey\(\), next\)/, "the tank's distance to its wall is kept apart from the sling's");
  assert.match(css, /\.game\[data-state="tank"\]\[data-weapon="lasers"\] \.cross \{\s+display: none;/, "the cross is the cannon's");
  assert.match(css, /\.game\.night \.switch\[aria-pressed="true"\]:hover \{\s+background: var\(--ink\);/, "the pressed weapon can be read in the dark");
  // the lasers' meter is a scale of loudness, from 120 to 220 dB, with a stroke at every 20; and a megaton's two words stand on one line
  assert.ok(/calc\(20% - 1\.5px\) 20%\)/.test(css) && !/calc\(25% - 1\.5px\)/.test(css));
  assert.match(js, /clamp\(\(tears - 120\) \/ \(SASER\.level - 120\), 0\.03, 1\)/);
  assert.match(css, /#result\.mega \.score strong \{\s+font-size: clamp\(34px, 10\.4vw, 56px\);\s+white-space: nowrap;/);
  // seven things to choose from fit the row on the narrowest phone: their widths are worked out from seven and six gaps
  assert.equal([...css.matchAll(/width: min\(\(100% - 48px\) \/ 7, \d+px\);/g)].length, 3);
  assert.ok(!/width: min\(1[45](\.5)?%, \d+px\)/.test(css));
});

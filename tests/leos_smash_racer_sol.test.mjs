import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUITS, INPUT, RACERS, createRace, step, result } from '../games/leo_smash_race/sol/sim.js';
import { ALIASES, BOARD, orderKey, rules, validRecord } from '../games/leo_smash_race/sol/board.js';
import { createRankings, words, nameAllowed, cleanName } from '../js/rankings/rankings.js';
import { fakeFirestore, fakeStorage } from './helpers/firestore.mjs';
import { SITE_BLOCKLIST } from './helpers/blocklist.mjs';

test('Knuckles emits three progressively wider punches and clears hazards without consuming pickups', () => {
  const race = createRace('workshop','knuckles','pro');
  race.objects = [
    { s:48, offset:0, kind:'crate', used:-1 },
    { s:72, offset:-49, kind:'stack', used:-1 },
    { s:128, offset:70, kind:'barrier', used:-1 },
    { s:57, offset:45, kind:'repair', used:-1 },
  ];
  race.rivals[0].distance = 40;
  race.special = 100;
  const punches = [];
  for (let tick = 0; tick < 55; tick++) {
    step(race,tick === 0 ? INPUT.special : 0);
    punches.push(...race.events.filter(event => event.type === 'punch'));
    if (tick === 0) assert.ok(race.rivals[0].hit > 1);
  }
  assert.deepEqual(punches.map(p => p.index),[0,1,2]);
  assert.ok(punches[0].radius < punches[1].radius && punches[1].radius < punches[2].radius);
  assert.equal(race.smash,3);
  assert.equal(race.objects[3].used,-1);
  assert.equal(race.bestCombo,3);
});

test('Knuckles can finish in both classes on every circuit', () => {
  assert.equal(RACERS.length,10);
  for (const mode of ['crew','pro']) for (const course of CIRCUITS) {
    const race = createRace(course.id,'knuckles',mode);
    while (!race.finished) {
      const controls = (race.tick%173 < 30 ? INPUT.boost : 0)
        | (race.tick%29 === 0 ? INPUT.special : 0)
        | INPUT.fire;
      step(race,controls);
    }
    const stats = result(race);
    assert.equal(stats.timeout,false,course.id+' '+mode);
    assert.ok(stats.score > 0);
  }
});

/* ---------------- the world boards ---------------- */
const drive = (id, score, time, more = {}) => ({ id, playerName: ALIASES[1], racer: RACERS[0].id, score, time, course: 'workshop', mode: 'crew', place: 1, ...more });

test('a race is valid for a board with any name the site allows, a known racer and a real time', () => {
  assert.equal(validRecord(drive('a', 5000, 60000)), true);
  assert.equal(validRecord(drive('a', 5000, 60000, { playerName: 'Someone Else' })), true, 'the racer drives under their site name');
  assert.equal(validRecord(drive('a', 5000, 60000, { playerName: 'Anonymous' })), true);
  for (const playerName of ['', 'x'.repeat(17), 7, null]) assert.equal(validRecord(drive('a', 5000, 60000, { playerName })), false, String(playerName));
  // The race names this game always offered are ideas now; all of them are names the site accepts.
  assert.deepEqual(rules.names, ALIASES);
  for (const name of ALIASES) assert.ok(nameAllowed(name, SITE_BLOCKLIST) && cleanName(name) === name, name);
  assert.equal(validRecord(drive('a', 5000, 60000, { racer: 'unknown' })), false);
  assert.equal(validRecord(drive('a', 5000, 9000)), false, 'nobody finishes in nine seconds');
  assert.equal(validRecord(drive('a', 200001, 60000)), false);
  assert.equal(validRecord(drive('a', 5000, 60000, { course: 'moon' })), false);
  assert.equal(validRecord(drive('a', 5000, 60000, { mode: 'easy' })), false);
});

test('more points first; between equal points the faster race', () => {
  assert.ok(orderKey(5000, 60000) > orderKey(4999, 20000));
  assert.ok(orderKey(5000, 59000) > orderKey(5000, 60000));
  const ranked = [drive('slow', 5000, 61000), drive('more', 6000, 90000), drive('fast', 5000, 58000)].sort(rules.compare).map(r => r.id);
  assert.deepEqual(ranked, ['more', 'fast', 'slow']);
});

test('a race is kept on the device and goes to the board of its course and class by itself (stand-in database)', async () => {
  const db = fakeFirestore();
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: true });
  // at the finish line: kept and sent, under the racer's site name
  const said = [];
  const posted = rankings.finish(drive('11111111-1111-4111-8111-111111111111', 5000, 60000, { playerName: 'Vincenz' }), { onStatus: (message, state) => said.push([state, message]) });
  assert.equal(rankings.device({ course: 'workshop', mode: 'crew' }).length, 1, 'on the device at once');
  await posted.done;
  assert.deepEqual(said, [['sending', words('de').sending], ['saved', 'Du bist auf Platz 1 der Rangliste.']], 'in German, as the game speaks');
  const rows = db.rows('leaderboard_smarleos_smash_racer_sol_v1_workshop_crew');
  assert.deepEqual(rows, [{ id: '11111111-1111-4111-8111-111111111111', playerName: 'Vincenz', racer: RACERS[0].id, score: 5000, time: 60000, ruleset: 1, order: orderKey(5000, 60000) }],
    'the row has the fields it always had: no version, no time stamp');
  assert.equal(db.rows('globalStats').length, 0, 'this edition never kept a play counter');
  assert.deepEqual(rankings.device({ course: 'workshop', mode: 'crew' }).map(r => r.playerName), ['Vincenz'], 'and the device keeps the race once');
  // another course is another board
  await rankings.finish(drive('22222222-2222-4222-8222-222222222222', 900, 80000, { course: 'neon', mode: 'pro' })).done;
  assert.deepEqual((await rankings.top({ part: { course: 'neon', mode: 'pro' } })).map(r => [r.score, r.course, r.mode]), [[900, 'neon', 'pro']]);
  assert.equal((await rankings.top({ part: { course: 'workshop', mode: 'crew' } })).length, 1);
});

test('rows of other rules, or with an order that does not follow from points and time, are left out', async () => {
  const db = fakeFirestore();
  const collection = 'leaderboard_smarleos_smash_racer_sol_v1_quarry_pro';
  const row = (score, time, more = {}) => Object.fromEntries(Object.entries({ playerName: ALIASES[0], racer: RACERS[0].id, score, time, ruleset: 1, order: orderKey(score, time), ...more })
    .map(([key, value]) => [key, typeof value === 'number' ? { integerValue: String(value) } : { stringValue: value }]));
  db.seed(collection, 'good', row(4000, 70000));
  db.seed(collection, 'other-rules', row(9000, 70000, { ruleset: 2 }));
  db.seed(collection, 'bent-order', row(100, 70000, { order: orderKey(150000, 15000) }));
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: true });
  assert.deepEqual((await rankings.top({ part: { course: 'quarry', mode: 'pro' } })).map(r => r.id), ['good']);
  assert.deepEqual(rules.row({ ...drive('x', 14000, 71234), racer: RACERS[0].id }), { score: (14000).toLocaleString('de-CH'), detail: RACERS[0].name + ', 1:11.234' }, 'points as the game writes them, then racer and time');
});

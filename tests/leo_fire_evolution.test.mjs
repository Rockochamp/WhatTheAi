import test from 'node:test';
import assert from 'node:assert/strict';
import {
  worlds,
  WIDTH,
  HEIGHT,
  readTrail,
  pathTo,
  points,
} from '../games/leo_fire_evolution/ember/worlds.js';
import { aliases, valid, rules, BOARD } from '../games/leo_fire_evolution/ember/board.js';
import { createRankings, nameAllowed, cleanName } from '../js/rankings/rankings.js';
import { fakeFirestore, fakeStorage } from './helpers/firestore.mjs';
import { SITE_BLOCKLIST } from './helpers/blocklist.mjs';

test('every world has a complete reachable trail, including all optional moths', () => {
  assert.equal(worlds.length, 10);
  assert.equal(new Set(worlds.map((world) => world.layout.join(''))).size, 10);
  for (const world of worlds) {
    const tiles = readTrail(world);
    assert.equal(world.layout.length, HEIGHT, world.name);
    assert.ok(
      world.layout.every((row) => row.length === WIDTH),
      world.name,
    );
    assert.deepEqual([tiles.s.length, tiles.a.length, tiles.m.length], [3, 2, 3]);
    assert.equal(world.layout.join('').match(/p/g).length, 1);
    assert.equal(world.layout.join('').match(/l/g).length, 1);
    for (const target of [...tiles.a, ...tiles.s, ...tiles.m, tiles.p]) {
      const path = pathTo(tiles.l, target, tiles['#']);
      assert.equal(path.at(-1), target, world.name);
      let previous = tiles.l;
      for (const cell of path) {
        assert.ok(!tiles['#'].includes(cell));
        const dx = Math.abs((cell % WIDTH) - (previous % WIDTH));
        const dy = Math.abs(Math.floor(cell / WIDTH) - Math.floor(previous / WIDTH));
        assert.equal(dx + dy, 1, 'Movement stays on adjacent cells');
        previous = cell;
      }
    }
  }
});

const record = {
  id: 'c47ef1bb-e00f-4ce2-aac9-071d37486143',
  world: 0,
  steps: 47,
  moths: 3,
  alias: aliases[0],
  score: points(3, 47),
};

test('the score rewards exploration and never penalises a long trail', () => {
  assert.equal(record.score, 1003);
  assert.equal(points(0, 120), 500);
  assert.ok(valid(record));
  for (const change of [
    { score: 1000000 },
    { world: 10 },
    { alias: '' },
    { alias: 'x'.repeat(17) },
    { alias: 7 },
    { moths: 4 },
    { steps: -1 },
  ]) {
    assert.ok(!valid({ ...record, ...change }), JSON.stringify(change));
  }
});

test('a trail is walked under the site\'s one name; the trail aliases are ideas for it', () => {
  assert.ok(valid({ ...record, alias: 'Vincenz' }) && valid({ ...record, alias: 'Anonymous' }), 'any name the site allows');
  assert.deepEqual(rules.names, aliases);
  for (const name of aliases) assert.ok(nameAllowed(name, SITE_BLOCKLIST) && cleanName(name) === name, name);
});

test('a trail is kept on the device and goes to its board by itself, once; rankings stay separate by world (stand-in database)', async () => {
  const db = fakeFirestore();
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: true });
  // at the gate: kept and sent
  const posted = rankings.finish(record);
  assert.deepEqual(rankings.device({ world: 1 }), [record], 'on the device at once');
  await posted.done;
  assert.equal(posted.state, 'saved');
  assert.equal(posted.message, 'You are number 1 in the rankings.');
  // sent again (the result of a trail is opened once more, or the first reply was lost): still one row
  await rankings.finish(record).done;
  await rankings.submit(record);
  assert.deepEqual(db.rows('leaderboard_leo_fire_evolution_v1_world_1'), [{ id: record.id, alias: record.alias, steps: 47, moths: 3, score: 1003 }],
    'the row has the fields it always had, on the board of its world');
  assert.equal(db.rows('globalStats').length, 0, 'this edition never kept a play counter');
  assert.deepEqual(await rankings.top({ part: { world: 1 } }), [record]);
  assert.deepEqual(await rankings.top({ part: { world: 10 } }), []);
  assert.equal(db.calls.at(-1).body.structuredQuery.from[0].collectionId, 'leaderboard_leo_fire_evolution_v1_world_10');
  assert.deepEqual(rankings.device({ world: 1 }), [record]);
  assert.deepEqual(rules.row(record), { detail: '3 of 3 moon moths, 47 steps' });
});

test('a failed submission can be retried and malformed records never reach the board', async () => {
  const db = fakeFirestore({ offline: true });
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: true });
  const said = [];
  const first = rankings.finish(record, { onStatus: (message, state) => said.push(state) });
  await first.done;
  assert.deepEqual(said, ['sending', 'failed']);
  db.offline = false;
  await first.post();
  assert.equal(first.state, 'saved');
  assert.equal(db.rows('leaderboard_leo_fire_evolution_v1_world_1').length, 1);
  const bad = rankings.finish({ ...record, id: 'd47ef1bb-e00f-4ce2-aac9-071d37486143', alias: '' });
  await bad.done;
  assert.equal(bad.state, 'invalid');
  assert.equal(db.rows('leaderboard_leo_fire_evolution_v1_world_1').length, 1);
});

test('trails this edition kept on the device before are carried over, and rows that are not trails are left out', async () => {
  const storage = fakeStorage();
  storage.setItem('leo-fire-evolution-ember-1:records', JSON.stringify([record, { ...record, id: 'e47ef1bb-e00f-4ce2-aac9-071d37486143', world: 2, steps: 120, moths: 0, score: points(0, 120) }]));
  const db = fakeFirestore();
  db.seed('leaderboard_leo_fire_evolution_v1_world_1', 'bad-row', {});
  db.seed('leaderboard_leo_fire_evolution_v1_world_1', 'f47ef1bb-e00f-4ce2-aac9-071d37486143', { alias: { stringValue: aliases[2] }, steps: { integerValue: '60' }, moths: { integerValue: '1' }, score: { integerValue: String(points(1, 60)) } });
  const rankings = createRankings(BOARD, rules, { storage, fetch: db.fetch, live: true });
  assert.deepEqual(rankings.device({ world: 1 }).map((r) => r.id), [record.id]);
  assert.deepEqual(rankings.device({ world: 3 }).map((r) => r.score), [500]);
  assert.deepEqual(JSON.parse(storage.getItem('whattheai.rankings.leo_fire_evolution/ember')).sent, [], 'none of them is taken for a row of a board');
  assert.deepEqual((await rankings.top({ part: { world: 1 } })).map((r) => [r.alias, r.score, r.world]), [[aliases[2], points(1, 60), 0]]);
});

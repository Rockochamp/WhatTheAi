// Ricochet Rally's boards: one per table, through the site's rankings and the
// site's own service, which runs here on a database in memory.
import test from "node:test";
import assert from "node:assert/strict";
import { DRIVERS, TABLES, RAIL, start, step } from "../games/leo_smash_race/astra_6_2/sim.js";
import { BOARD, RULESET, validRecord, makeRecord, rules } from "../games/leo_smash_race/astra_6_2/board.js";
import { createRankings, createPlayer, player } from "../js/rankings/rankings.js";
import { fakeService, fakeStorage } from "./helpers/service.mjs";

/** A race driven to the finish by a simple pilot. */
function drive(driver = "golem", table = "mine", assist = true) {
  const race = start(driver, table, assist);
  for (let tick = 0; !race.finished && tick < 6000; tick++) step(race, { steer: Math.sin(tick / 53), pin: tick % 135 === 0, power: tick % 240 === 0 });
  assert.ok(race.finished && Math.abs(race.x) <= RAIL);
  return race;
}

test("every race the game can produce is a valid result, on every table with every toy", () => {
  for (const driver of DRIVERS)
    for (const table of TABLES)
      for (const assist of [true, false]) {
        const race = drive(driver.id, table.id, assist);
        const record = makeRecord(race);
        assert.ok(validRecord(record), JSON.stringify(record));
        assert.equal(record.score, race.score);
        assert.equal(record.ms, Math.round(race.time * 1000));
        assert.deepEqual([record.driver, record.table, record.assist, record.ruleset], [driver.id, table.id, assist, RULESET]);
        assert.ok(record.score < rules.ceiling / 4, "the ceiling leaves plenty of room above a real race");
        assert.ok(record.ms > 30000 && record.ms < 70000, `a race takes ${record.ms} ms`);
      }
});

test("a result carries the site's name, and only plausible numbers pass", () => {
  assert.equal(makeRecord(drive()).playerName, player.recordName, "the one name the player has on the site");
  const record = { ...makeRecord(drive()), playerName: "Mira" };
  assert.ok(validRecord(record));
  for (const change of [
    { playerName: "" }, { playerName: "x".repeat(17) }, { playerName: 7 }, { score: -1 }, { score: 250001 }, { score: 12.5 },
    { ms: 19999 }, { ms: 180001 }, { ms: 47000.5 }, { place: 0 }, { place: 4 }, { bestCombo: 9 }, { vaults: 13 }, { smashes: -1 },
    { banks: 401 }, { assist: "yes" }, { driver: "tank" }, { table: "moon" }, { ruleset: 2 },
  ]) assert.ok(!validRecord({ ...record, ...change }), JSON.stringify(change)); // prettier-ignore
  assert.ok(!validRecord(null));
});

test("more points first; between equal points the faster race", () => {
  const record = { ...makeRecord(drive()), playerName: "Mira" };
  const more = { ...record, id: "more", score: record.score + 1, ms: 90000 };
  const faster = { ...record, id: "faster", ms: record.ms - 500 };
  assert.deepEqual([record, more, faster].sort(rules.compare).map((r) => r.id), ["more", "faster", record.id]);
  assert.deepEqual(rules.row({ ...record, driver: "rex", ms: 47830 }), { detail: "Dino Rex, 47.83 s" }, "who drove, and the time as the game writes it");
});

test("a finished race goes to the board of its table by itself, with a play counted (the service, on a database in memory)", async () => {
  const db = fakeService();
  const storage = fakeStorage();
  const who = createPlayer({ storage });
  who.set("Mira");
  const rankings = createRankings(BOARD, rules, { storage, fetch: db.fetch, live: true, player: who });
  const record = { ...makeRecord(drive("knuckles", "pier", false)), playerName: who.recordName };
  const said = [];
  const result = rankings.finish(record, { onStatus: (message, state) => said.push([state, message]) });
  assert.deepEqual(rankings.device({ table: "pier" }).map((r) => r.id), [record.id], "on the device at once");
  await result.done;
  assert.deepEqual(said.map(([state]) => state), ["sending", "saved"]);
  assert.equal(said.at(-1)[1], "You are number 1 in the rankings.");
  const [row] = db.rows(BOARD.id, "table=pier");
  const { id, playerName, score, ...rest } = record;
  assert.deepEqual({ id: row.id, name: row.name, score: row.score, data: row.data }, { id, name: playerName, score, data: rest });
  assert.equal(row.at, db.now, "with the service's time");
  assert.equal(db.plays(BOARD.id), 1);
  // another table is another board
  assert.deepEqual(await rankings.top({ part: { table: "mine" } }), []);
  assert.deepEqual((await rankings.top({ part: { table: "pier" } })).map((r) => [r.playerName, r.table, r.score]), [["Mira", "pier", record.score]]);
  assert.deepEqual(rules.parts[0].options, TABLES.map((table) => [table.id, table.name]));
  await assert.rejects(() => rankings.top({ part: { table: "moon" } }), { code: "invalid" });
});

test("a copy of the site keeps races on the device and never touches a board", async () => {
  const db = fakeService();
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: false });
  const result = rankings.finish({ ...makeRecord(drive()), playerName: "Mira" });
  await result.done;
  assert.equal(result.message, "Saved on this device. Online rankings work on whatthe.ai.");
  assert.equal(db.calls.length, 0);
});

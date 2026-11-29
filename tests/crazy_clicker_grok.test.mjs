import test from "node:test";
import assert from "node:assert/strict";
import {
  Pulse,
  TOLERANCE_MS,
  MIN_TAKT_MS,
  PERFECT_MS,
  EMBER_PERFECTS,
  feverOf,
  bpmOf,
  RULESET,
} from "../games/crazy_clicker/grok_4_6/engine.js";
import {
  rankRecords,
  SESSION_KEY,
  validRecord,
  isLiveSite,
  rules,
  BOARD,
} from "../games/crazy_clicker/grok_4_6/records.js";
import { createRankings } from "../js/rankings/rankings.js";
import { BOARDS } from "../js/rankings/boards.js";
import { fakeFirestore, fakeStorage } from "./helpers/firestore.mjs";

function run() {
  const p = new Pulse();
  p.start(0);
  return p;
}

function lock(p, takt = 400) {
  p.tap(0);
  p.tap(takt);
  return p;
}

function hits(p, count, offset = 0, takt = 400) {
  for (let i = 0; i < count; i++) {
    const t = p.lastHitAt + takt + offset;
    p.tap(t);
  }
  return p;
}

test("first tap starts the lock and counts as 1", () => {
  const p = run();
  const result = p.tap(10);
  assert.equal(result.kind, "first");
  assert.equal(p.score, 1);
  assert.equal(p.phase, "second");
});

test("second tap locks takt and ignores clicks faster than 70ms", () => {
  const p = run();
  p.tap(0);
  const tooFast = p.tap(MIN_TAKT_MS - 1);
  assert.equal(tooFast.kind, "ignore");
  assert.equal(p.phase, "second");
  const locked = p.tap(400);
  assert.equal(locked.kind, "second");
  assert.equal(p.taktMs, 400);
  assert.equal(p.score, 2);
  assert.equal(p.phase, "live");
});

test("hits inside the 50ms window raise the streak", () => {
  const p = lock(new Pulse());
  const early = p.tap(400 + 400 - TOLERANCE_MS);
  assert.equal(early.kind, "early");
  assert.equal(p.score, 3);
  const late = p.tap(p.lastHitAt + 400 + TOLERANCE_MS);
  assert.equal(late.kind, "late");
  assert.equal(p.score, 4);
});

test("perfects are inside 16ms and charge ember after five", () => {
  const p = lock(new Pulse());
  hits(p, EMBER_PERFECTS, 0);
  assert.equal(p.perfects, EMBER_PERFECTS);
  assert.equal(p.ember, true);
  assert.equal(p.score, 2 + EMBER_PERFECTS);
  const still = p.tap(p.lastHitAt + 400);
  assert.equal(still.kind, "perfect");
  assert.equal(p.ember, true);
});

test("a miss without ember ends the run", () => {
  const p = lock(new Pulse());
  const miss = p.tap(400 + 400 + TOLERANCE_MS + 20);
  assert.equal(miss.kind, "miss");
  assert.equal(p.phase, "over");
});

test("timeout without ember ends the run", () => {
  const p = lock(new Pulse());
  const miss = p.tick(400 + 400 + TOLERANCE_MS + 20);
  assert.equal(miss.kind, "miss");
  assert.equal(miss.reason, "timeout");
  assert.equal(p.phase, "over");
});

test("ember saves one miss, then a second miss kills", () => {
  const p = lock(new Pulse());
  hits(p, EMBER_PERFECTS, 0);
  assert.equal(p.ember, true);
  const saved = p.tap(p.lastHitAt + 400 + TOLERANCE_MS + 40);
  assert.equal(saved.kind, "ember");
  assert.equal(p.phase, "live");
  assert.equal(p.ember, false);
  assert.equal(p.emberSaves, 1);
  const dead = p.tap(p.lastHitAt + 400 + TOLERANCE_MS + 40);
  assert.equal(dead.kind, "miss");
  assert.equal(p.phase, "over");
});

test("a non-perfect hit resets the ember charge streak", () => {
  const p = lock(new Pulse());
  hits(p, 4, 0);
  p.tap(p.lastHitAt + 400 + 30);
  assert.equal(p.ember, false);
  assert.equal(p.perfectRun, 0);
  hits(p, 4, 0);
  assert.equal(p.ember, false);
});

test("fever ramps with streak", () => {
  assert.equal(feverOf(0), 0);
  assert.ok(feverOf(10) >= 0.28);
  assert.ok(feverOf(25) >= 0.52);
  assert.ok(feverOf(50) >= 0.78);
  assert.equal(feverOf(100), 1);
});

test("bpm follows the locked takt", () => {
  assert.equal(bpmOf(0), 0);
  assert.equal(bpmOf(500), 120);
  assert.equal(bpmOf(400), 150);
});

test("the board stays isolated from Gemini", () => {
  assert.equal(BOARD.collection, "leaderboard_crazy_clicker_grok_4_6_v1");
  assert.notEqual(BOARD.collection, BOARDS["crazy_clicker/gemini_2_5_pro"].collection);
  assert.equal(SESSION_KEY, "crazy_clicker_grok_4_6_session_v1");
  assert.equal(RULESET, 1);
});

test("valid records require the grok ruleset and reject gemini-shaped rows", () => {
  const good = {
    id: "a",
    playerName: "RC",
    score: 40,
    taktMs: 320,
    ruleset: 1,
    perfects: 8,
  };
  assert.equal(validRecord(good), true);
  assert.equal(validRecord({ ...good, ruleset: undefined }), false);
  assert.equal(validRecord({ ...good, score: 40.5 }), false);
  const ranked = rankRecords([
    good,
    { ...good, id: "b", score: 12 },
    { ...good, id: "c", score: 40, perfects: 12 },
  ]);
  assert.equal(ranked[0].id, "c");
  assert.equal(ranked[1].id, "a");
});

const round = (id, score, more = {}) => ({
  id,
  round: 1,
  playerName: "Anon",
  score,
  taktMs: 280,
  perfects: 3,
  emberSaves: 0,
  elapsed: 12.5,
  ruleset: 1,
  ...more,
});

test("device records are kept by the site's rankings, best streak first", () => {
  const storage = fakeStorage();
  const rankings = createRankings(BOARD, rules, { storage, live: false });
  rankings.finish(round("run-1", 21));
  rankings.finish(round("run-2", 34));
  rankings.finish(round("run-3", 34, { perfects: 9 }));
  assert.deepEqual(rankings.device().map((r) => r.id), ["run-3", "run-2", "run-1"]);
  assert.ok(storage.getItem("whattheai.rankings.crazy_clicker/grok_4_6"));
  assert.equal(storage.getItem("leaderboard_crazy_clicker_gemini_2_5_pro"), null);
  const again = createRankings(BOARD, rules, { storage, live: false });
  assert.equal(again.device()[0].score, 34, "and are there on the next visit");
});

test("runs saved by this edition before are carried over", () => {
  const storage = fakeStorage();
  storage.setItem("crazy_clicker_grok_4_6_v1", JSON.stringify([round("old-1", 55), round("old-2", 8)]));
  const rankings = createRankings(BOARD, rules, { storage, live: false });
  assert.deepEqual(rankings.device().map((r) => r.score), [55, 8]);
});

test("a row in the rankings says the beat and the perfects behind a streak", () => {
  assert.deepEqual(rules.row(round("a", 40, { taktMs: 320, perfects: 8 })), { detail: "188 bpm, 8 perfect" });
  assert.deepEqual(rules.row(round("b", 1, { taktMs: 0, perfects: 0 })), { detail: "0 perfect" });
});

test("a finished run goes to the edition's own board, once, with the fields it always had (stand-in database)", async () => {
  const db = fakeFirestore();
  const rankings = createRankings(BOARD, rules, { storage: fakeStorage(), fetch: db.fetch, live: true });
  const first = rankings.finish(round("run-1", 21));
  await first.done;
  assert.equal(first.state, "saved");
  await first.post();
  const rows = db.rows(BOARD.collection);
  assert.equal(rows.length, 1);
  assert.deepEqual(
    Object.keys(rows[0]).sort(),
    ["elapsed", "emberSaves", "id", "perfects", "playerName", "round", "ruleset", "score", "taktMs", "timestamp", "version"],
  );
  assert.equal(rows[0].version, "grok_4_6");
  assert.equal(db.rows("globalStats")[0].totalGamesPlayed, 1);
  assert.equal(db.rows("globalStats")[0].id, "stats_crazy_clicker_grok_4_6_v1");
});

test("live-site gate keeps preview scores off the worldwide board", () => {
  assert.equal(isLiveSite(), false);
});

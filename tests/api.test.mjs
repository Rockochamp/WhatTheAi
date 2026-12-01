// The site's service (api/): the real request handler on a real SQLite database.
import assert from "node:assert/strict";
import test from "node:test";
import { weekKey } from "../api/src/http.js";
import { PLACE_MAX, listPlays } from "../api/src/rankings.js";
import { ANCESTORS_MAX, TEXT_MAX } from "../api/src/said.js";
import { polls } from "../api/src/votes.js";
import { EDITIONS, FAMILIES } from "../js/common/editions.js";
import { BOARDS } from "../js/rankings/boards.js";
import { d1, fakeService } from "./helpers/service.mjs";

const BOARD = "/v1/rankings/cosmic_dodge/claude_fable_5_2";
const result = (id, score, more = {}) => ({ id, name: "Mira", score, ...more });

/* ------------------------------------------------------------- the door */

test("a new database gets its tables from the first request that needs them", async () => {
  const service = fakeService({ tables: false });
  const health = await service.call("GET", "/v1/health");
  assert.deepEqual([health.status, health.body], [200, { ok: true, boards: Object.keys(BOARDS).length, personCheck: false }]);
  const added = await service.call("POST", BOARD, result("first-game", 10));
  assert.equal(added.status, 201);
  assert.equal(service.rows("cosmic_dodge/claude_fable_5_2").length, 1);
});

test("a write that meets a new database is answered as if the tables had always been there", async () => {
  const service = fakeService({ tables: false });
  const added = await service.call("POST", "/v1/said", { text: "Hello." });
  assert.equal(added.status, 201);
  assert.equal(service.said.rows().length, 1, "the statement was written once, not twice");
});

test("only whatthe.ai may use the service from a browser", async () => {
  const service = fakeService();
  const foreign = await service.call("GET", BOARD, undefined, { Origin: "https://example.com" });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.body.error.code, "forbidden");
  assert.equal(foreign.headers.get("Access-Control-Allow-Origin"), null);

  for (const origin of ["https://whatthe.ai", "https://www.whatthe.ai"]) {
    const ours = await service.call("GET", BOARD, undefined, { Origin: origin });
    assert.equal(ours.status, 200);
    assert.equal(ours.headers.get("Access-Control-Allow-Origin"), origin);
    assert.equal(ours.headers.get("Cache-Control"), "no-store");
  }

  // Reading without an origin is allowed, so the service can be checked from anywhere. Writing is not.
  assert.equal((await service.call("GET", BOARD, undefined, { Origin: null })).status, 200);
  assert.equal((await service.call("POST", BOARD, result("no-origin", 5), { Origin: null })).status, 403);
  assert.equal(service.rows("cosmic_dodge/claude_fable_5_2").length, 0);
});

test("a browser's question before a request is answered for the site and nobody else", async () => {
  const service = fakeService();
  const ours = await service.call("OPTIONS", BOARD);
  assert.equal(ours.status, 204);
  assert.match(ours.headers.get("Access-Control-Allow-Methods"), /POST/);
  assert.equal((await service.call("OPTIONS", BOARD, undefined, { Origin: "https://example.com" })).status, 403);
});

test("addresses the service does not have, and things an address does not do", async () => {
  const service = fakeService();
  assert.equal((await service.call("GET", "/")).status, 200);
  for (const path of ["/v2/health", "/v1/nothing", "/v1/rankings/cosmic_dodge", "/v1/rankings/no/board", "/v1/rankings/constructor/prototype", `${BOARD}/place/more`, "/v1/plays/more"])
    assert.equal((await service.call("GET", path)).status, 404, path);
  const wrong = await service.call("DELETE", BOARD, undefined);
  assert.equal(wrong.status, 405);
  assert.equal(wrong.headers.get("Allow"), "GET, POST");
  const counts = await service.call("POST", "/v1/plays", {});
  assert.deepEqual([counts.status, counts.headers.get("Allow")], [405, "GET"], "the play counts are only read");
});

test("a request that cannot be read is turned down, not stored", async () => {
  const service = fakeService();
  assert.equal((await service.call("POST", BOARD, "not json")).status, 400);
  assert.equal((await service.call("POST", BOARD, "[1,2]")).status, 400);
  assert.equal((await service.call("POST", BOARD, JSON.stringify({ id: "big", name: "x", score: 1, data: { text: "x".repeat(9000) } }))).status, 413);
  assert.equal((await service.call("POST", BOARD, result("big-details", 1, { data: { text: "x".repeat(2100) } }))).status, 413);
  assert.equal(service.rows("cosmic_dodge/claude_fable_5_2").length, 0);
});

test("a visitor who sends too much is asked to wait", async () => {
  const seen = [];
  const limiter = (limit) => {
    let count = 0;
    return { limit: async ({ key }) => (seen.push(key), { success: ++count <= limit }) };
  };
  const service = fakeService({ limits: { READS: limiter(2), WRITES: limiter(1), POSTS: limiter(1) } });
  const ip = { "CF-Connecting-IP": "203.0.113.7" };
  assert.equal((await service.call("GET", BOARD, undefined, ip)).status, 200);
  assert.equal((await service.call("GET", "/v1/said", undefined, ip)).status, 200);
  const third = await service.call("GET", BOARD, undefined, ip);
  assert.deepEqual([third.status, third.body.error.code], [429, "rate_limited"]);
  assert.equal((await service.call("POST", BOARD, result("one", 1), ip)).status, 201);
  assert.equal((await service.call("POST", BOARD, result("two", 2), ip)).status, 429);
  assert.equal((await service.call("POST", "/v1/said", { text: "One." }, ip)).status, 201);
  assert.equal((await service.call("POST", "/v1/said", { text: "Two." }, ip)).status, 429);
  assert.ok(seen.every((key) => key === "203.0.113.7"), "the count is per visitor address");
  assert.deepEqual(Object.keys(service.rows("cosmic_dodge/claude_fable_5_2")[0]).includes("ip"), false);
});

test("a limiter that is down does not take the site down", async () => {
  const broken = { limit: async () => Promise.reject(new Error("limiter unavailable")) };
  const service = fakeService({ limits: { READS: broken } });
  assert.equal((await service.call("GET", BOARD)).status, 200);
});

test("when the database cannot answer, the page is told to try later", async (t) => {
  const service = fakeService();
  service.env.DB = { prepare: () => ({ bind: () => ({}) }), batch: async () => Promise.reject(new Error("D1_ERROR: daily limit")) };
  t.mock.method(console, "error", () => {});
  const answer = await service.call("GET", BOARD);
  assert.deepEqual([answer.status, answer.body.error.code], [503, "unavailable"]);
});

/* ------------------------------------------------------------- rankings */

test("a result goes onto its board once, however often it is sent", async () => {
  const service = fakeService();
  const first = await service.call("POST", BOARD, result("game-1", 120, { data: { level: 4, mode: "classic" } }));
  assert.deepEqual([first.status, first.body], [201, { fresh: true, asGood: 1, plays: 1 }]);
  const again = await service.call("POST", BOARD, result("game-1", 120, { data: { level: 4, mode: "classic" } }));
  assert.deepEqual([again.status, again.body], [200, { fresh: false, asGood: 1, plays: 1 }]);
  // Not even the same id with another score: a board only grows.
  await service.call("POST", BOARD, result("game-1", 999999));
  assert.deepEqual(
    service.rows("cosmic_dodge/claude_fable_5_2").map(({ id, name, score, data }) => ({ id, name, score, data })),
    [{ id: "game-1", name: "Mira", score: 120, data: { level: 4, mode: "classic" } }],
  );
  assert.equal(service.plays("cosmic_dodge/claude_fable_5_2"), 1);
});

test("a board reads best first, and between equal scores the earlier result", async () => {
  const service = fakeService();
  for (const [id, score] of [["a", 50], ["b", 90], ["c", 50], ["d", 70]]) await service.call("POST", BOARD, result(id, score));
  const list = await service.call("GET", `${BOARD}?limit=3`);
  assert.deepEqual(list.body.rows.map((row) => row.id), ["b", "d", "a"]);
  assert.equal(list.body.plays, 4);
  assert.deepEqual(Object.keys(list.body.rows[0]).sort(), ["at", "data", "id", "name", "score"]);
  const all = await service.call("GET", BOARD);
  assert.deepEqual(all.body.rows.map((row) => row.id), ["b", "d", "a", "c"]);
});

test("each board is its own: another edition and another game see nothing of it", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("one", 10));
  assert.equal((await service.call("GET", "/v1/rankings/cosmic_dodge/gpt6_astra")).body.rows.length, 0);
  assert.equal((await service.call("GET", "/v1/rankings/cosmic_dodge/gpt6_astra")).body.plays, 0);
  // The same id may exist on two boards.
  assert.equal((await service.call("POST", "/v1/rankings/cosmic_dodge/gpt6_astra", result("one", 10))).status, 201);
});

test("a name is tidied the way the site tidies it, and is never empty", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("a", 1, { name: "  Mi\u200bra   <b>Bold</b> the Very Long Name  " }));
  await service.call("POST", BOARD, result("b", 2, { name: "   " }));
  await service.call("POST", BOARD, { id: "c", score: 3 });
  assert.deepEqual(service.rows("cosmic_dodge/claude_fable_5_2").map((row) => row.name), ["Mira bBold/b the", "Anonymous", "Anonymous"]);
});

test("what is not a result is turned down", async () => {
  const service = fakeService();
  const bad = [
    { name: "x", score: 1 },
    { id: "has space", name: "x", score: 1 },
    { id: "x".repeat(81), name: "x", score: 1 },
    { id: "no-score", name: "x" },
    { id: "text-score", name: "x", score: "many" },
    { id: "huge", name: "x", score: 1e300 },
    { id: "list-details", name: "x", score: 1, data: [1, 2] },
    { id: "over", name: "x", score: 101, max: 100 },
    { id: "part", name: "x", score: 1, part: "table=neon" },
  ];
  for (const body of bad) {
    const answer = await service.call("POST", BOARD, body);
    assert.deepEqual([answer.status, answer.body.error.code], [400, "invalid"], JSON.stringify(body).slice(0, 60));
  }
  assert.equal(service.rows("cosmic_dodge/claude_fable_5_2").length, 0);
  assert.equal(service.plays("cosmic_dodge/claude_fable_5_2"), 0);
});

test("an edition with several boards keeps them apart, under the names it gives them", async () => {
  const service = fakeService();
  const sol = "/v1/rankings/leo_smash_race/sol";
  await service.call("POST", sol, result("r1", 500, { part: "course=canyon&mode=pro" }));
  // The order the keys arrive in does not matter.
  await service.call("POST", sol, result("r2", 700, { part: "mode=pro&course=canyon" }));
  await service.call("POST", sol, result("r3", 900, { part: "course=city&mode=pro" }));
  const canyon = await service.call("GET", `${sol}?part=${encodeURIComponent("mode=pro&course=canyon")}`);
  assert.deepEqual(canyon.body.rows.map((row) => row.id), ["r2", "r1"]);
  assert.equal(canyon.body.plays, 3, "the play count is the edition's");
  assert.deepEqual(service.rows("leo_smash_race/sol").map((row) => row.part), ["course=canyon&mode=pro", "course=canyon&mode=pro", "course=city&mode=pro"]);

  for (const part of ["", "course=canyon", "course=canyon&mode=pro&extra=1", "course=can yon&mode=pro", "course=&mode=pro", "track=canyon&mode=pro"]) {
    assert.equal((await service.call("GET", `${sol}?part=${encodeURIComponent(part)}`)).status, 400, part);
    assert.equal((await service.call("POST", sol, result("bad", 1, { part }))).status, 400, part);
  }
  assert.equal((await service.call("POST", sol, result("bad", 1, { part: { course: "canyon" } }))).status, 400);
});

test("a place is the number of results at least as good", async () => {
  const service = fakeService();
  for (const [id, score] of [["a", 100], ["b", 80], ["c", 80], ["d", 60]]) await service.call("POST", BOARD, result(id, score));
  const place = async (score, more = "") => (await service.call("GET", `${BOARD}/place?score=${score}${more}`)).body.asGood;
  assert.equal(await place(100), 1);
  assert.equal(await place(80), 3, "between equals the earlier one stands first, so a new one stands behind both");
  assert.equal(await place(70), 3);
  assert.equal(await place(10), 4);
  assert.equal(await place(1000), 0);
  assert.equal((await service.call("GET", `${BOARD}/place`)).status, 400);
  // A new result is told its place with the answer to the request that added it.
  assert.equal((await service.call("POST", BOARD, result("e", 90))).body.asGood, 2);
});

test("scores above what a game can give are left out for a reader who says so", async () => {
  const service = fakeService();
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "impossible", score: 5e9 });
  await service.call("POST", BOARD, result("real", 500));
  assert.deepEqual((await service.call("GET", BOARD)).body.rows.map((row) => row.id), ["impossible", "real"]);
  assert.deepEqual((await service.call("GET", `${BOARD}?max=9999999`)).body.rows.map((row) => row.id), ["real"]);
  assert.equal((await service.call("GET", `${BOARD}/place?score=400&max=9999999`)).body.asGood, 1);
  assert.equal((await service.call("POST", BOARD, result("next", 400, { max: 9999999 }))).body.asGood, 2);
});

test("a place is counted up to a limit, and not at all beyond it", async () => {
  const service = fakeService();
  const insert = service.sqlite.prepare("INSERT INTO results (board, part, id, name, score, data, at) VALUES ('cosmic_dodge/claude_fable_5_2', '', ?, 'x', ?, '{}', 1)");
  service.sqlite.exec("BEGIN");
  for (let i = 0; i < PLACE_MAX + 5; i++) insert.run(`seed-${i}`, 1000 + i);
  service.sqlite.exec("COMMIT");
  assert.equal((await service.call("GET", `${BOARD}/place?score=${1000 + 5}`)).body.asGood, PLACE_MAX);
  assert.equal((await service.call("GET", `${BOARD}/place?score=${1000 + 4}`)).body.asGood, null);
  assert.equal((await service.call("POST", BOARD, result("far-down", 1))).body.asGood, null);
});

test("the daily list is today's shared runs; every run also counts for good", async () => {
  const service = fakeService();
  const today = new Date(service.now).toISOString().slice(0, 10);
  const yesterday = new Date(service.now - 864e5).toISOString().slice(0, 10);
  await service.call("POST", BOARD, result("daily-today", 300, { day: today }));
  await service.call("POST", BOARD, result("daily-yesterday", 900, { day: yesterday }));
  await service.call("POST", BOARD, result("free-play", 500));
  // A run from long ago that only arrives now joins the board, but no day's list.
  await service.call("POST", BOARD, result("daily-old", 950, { day: "2026-10-01" }));
  await service.call("POST", BOARD, result("daily-odd", 100, { day: "tomorrow" }));
  assert.deepEqual((await service.call("GET", `${BOARD}?scope=today`)).body.rows.map((row) => row.id), ["daily-today"]);
  assert.deepEqual((await service.call("GET", BOARD)).body.rows.map((row) => row.id), ["daily-old", "daily-yesterday", "free-play", "daily-today", "daily-odd"]);
  assert.deepEqual(service.rows("cosmic_dodge/claude_fable_5_2").map((row) => row.day), [today, yesterday, null, null, null]);
  assert.equal((await service.call("GET", `${BOARD}?scope=month`)).status, 400);

  // The next day the list starts empty again.
  service.now += 864e5;
  assert.deepEqual((await service.call("GET", `${BOARD}?scope=today`)).body.rows, []);

  // A game without a daily run has no days.
  await service.call("POST", "/v1/rankings/kenai/grokbot", result("k", 5, { day: today }));
  assert.equal(service.rows("kenai/grokbot")[0].day, null);
});

test("a hidden result is on no list and in no count, but stays counted as played", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("fair", 50));
  await service.call("POST", BOARD, result("junk", 9000));
  service.sqlite.exec("UPDATE results SET hidden = 1 WHERE id = 'junk'");
  const list = await service.call("GET", BOARD);
  assert.deepEqual(list.body.rows.map((row) => row.id), ["fair"]);
  assert.equal(list.body.plays, 2);
  assert.equal((await service.call("GET", `${BOARD}/place?score=50`)).body.asGood, 1);
});

test("how often every board was played, in one answer", async () => {
  const service = fakeService();
  assert.deepEqual((await service.call("GET", "/v1/plays")).body, { boards: {}, total: 0, since: null, uncounted: [] });

  await service.call("POST", BOARD, result("a", 10));
  await service.call("POST", BOARD, result("b", 20));
  await service.call("POST", BOARD, result("b", 20)); // sent twice: still one game
  await service.call("POST", "/v1/rankings/kenai/grokbot", result("c", 5));
  service.sqlite.exec("UPDATE results SET hidden = 1 WHERE id = 'a'"); // off every list, and still a game that was played
  const plays = await service.call("GET", "/v1/plays");
  assert.deepEqual(plays.body.boards, { "cosmic_dodge/claude_fable_5_2": 2, "kenai/grokbot": 1 });
  assert.equal(plays.body.total, 3);
  assert.equal(plays.body.since, service.rows("cosmic_dodge/claude_fable_5_2")[0].at, "the moment the first result was taken");
});

test("a game that reaches its board in steps is one game played", async () => {
  const service = fakeService();
  const journeys = "leo_fire_evolution/claude_fable_5_2";
  assert.equal(BOARDS[journeys].run, "-p", "a journey there adds a row for every place it lights");
  // One journey of three places, and one whose first two places never arrived.
  for (const place of [1, 2, 3]) await service.call("POST", `/v1/rankings/${journeys}`, result(`one-p${place}`, place * 100));
  await service.call("POST", `/v1/rankings/${journeys}`, result("two-p3", 250));
  await service.call("POST", `/v1/rankings/${journeys}`, result("two-p3", 250));
  await service.call("POST", `/v1/rankings/${journeys}`, result("two-p4", 400));
  // Ids that only look alike are other journeys.
  await service.call("POST", `/v1/rankings/${journeys}`, result("one-p-p1", 10));
  await service.call("POST", `/v1/rankings/${journeys}`, result("on-p1", 10));
  assert.equal(service.rows(journeys).length, 7, "every row is on the board");
  assert.equal(service.plays(journeys), 4);
  const plays = await service.call("GET", "/v1/plays");
  assert.deepEqual(plays.body.boards, { [journeys]: 4 });
  assert.deepEqual(plays.body.uncounted, []);
  assert.equal((await service.call("GET", `/v1/rankings/${journeys}`)).body.plays, 4);
  // On every other board a row is a game, whatever its id looks like.
  await service.call("POST", BOARD, result("run-p1", 1));
  await service.call("POST", BOARD, result("run-p2", 2));
  assert.equal(service.plays("cosmic_dodge/claude_fable_5_2"), 2);
});

test("a board whose counter would mislead is named as uncounted instead of counted wrongly", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("a", 1));
  await service.call("POST", "/v1/rankings/kenai/grokbot", result("b", 1));
  const boards = { "cosmic_dodge/claude_fable_5_2": {}, "kenai/grokbot": { total: false } };
  assert.deepEqual(await listPlays(d1(service.sqlite), boards), { boards: { "cosmic_dodge/claude_fable_5_2": 1 }, total: 1, since: service.rows("cosmic_dodge/claude_fable_5_2")[0].at, uncounted: ["kenai/grokbot"] });
});

test("a board that is no longer on the site is left out of the play counts", async () => {
  const service = fakeService();
  service.sqlite.exec("INSERT INTO plays (board, n) VALUES ('retired/edition', 7)");
  await service.call("POST", BOARD, result("a", 1));
  const plays = await service.call("GET", "/v1/plays");
  assert.deepEqual(plays.body.boards, { "cosmic_dodge/claude_fable_5_2": 1 });
  assert.equal(plays.body.total, 1);
});

/* ------------------------------------------------------------ weeks */

const DAY = 864e5;
const at = (iso) => Date.parse(iso);

test("a week is named by its Monday, in JavaScript and in the database alike", () => {
  assert.deepEqual(
    ["2026-11-23T00:00:00Z", "2026-11-29T23:59:59Z", "2026-11-30T00:00:00Z", "2027-01-01T12:00:00Z", "2024-12-30T05:00:00Z", "2028-02-29T10:00:00Z"].map((iso) => weekKey(at(iso))),
    ["2026-11-23", "2026-11-23", "2026-11-30", "2026-12-28", "2024-12-30", "2028-02-28"],
  );
  // The upgrade of an older database writes each row's week in SQL. Both ways have to agree on every day.
  const { sqlite } = fakeService();
  const inSql = sqlite.prepare("SELECT date(? / 1000, 'unixepoch', 'weekday 0', '-6 days') AS week");
  for (let ms = at("2026-01-01T00:00:00Z"); ms < at("2029-01-10T00:00:00Z"); ms += 7 * 3600e3 + 13e3) assert.equal(inSql.get(ms).week, weekKey(ms), new Date(ms).toISOString());
});

test("this week's list is what arrived since Monday, and on Monday it starts empty again", async () => {
  const service = fakeService();
  service.now = at("2026-11-25T10:00:00Z"); // a Wednesday
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "old-best", score: 9000, at: at("2026-11-20T10:00:00Z") });
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "sunday-night", score: 800, at: at("2026-11-22T23:59:59Z") });
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "monday-morning", score: 700, at: at("2026-11-23T00:00:00Z") });
  await service.call("POST", BOARD, result("now", 100));
  await service.call("POST", BOARD, result("now-better", 300));
  await service.call("POST", "/v1/rankings/kenai/grokbot", result("elsewhere", 1));
  service.sqlite.exec("UPDATE results SET hidden = 1 WHERE id = 'now-better'");

  const week = await service.call("GET", `${BOARD}?scope=week`);
  assert.equal(week.body.week, "2026-11-23");
  assert.deepEqual(week.body.rows.map((row) => row.id), ["monday-morning", "now"]);
  assert.equal(week.body.plays, 5, "the play count stays the board's, as on every list");
  assert.deepEqual((await service.call("GET", `${BOARD}?scope=week&max=500&limit=1`)).body.rows.map((row) => row.id), ["now"]);
  assert.deepEqual((await service.call("GET", BOARD)).body.rows.map((row) => row.id), ["old-best", "sunday-night", "monday-morning", "now"]);
  assert.equal((await service.call("GET", BOARD)).body.week, undefined);

  service.now = at("2026-11-29T23:59:59Z");
  assert.equal((await service.call("GET", `${BOARD}?scope=week`)).body.rows.length, 2, "Sunday night is still this week");
  service.now = at("2026-11-30T00:00:00Z");
  const next = await service.call("GET", `${BOARD}?scope=week`);
  assert.deepEqual([next.body.week, next.body.rows], ["2026-11-30", []]);
  assert.equal((await service.call("GET", BOARD)).body.rows.length, 4, "and nothing is ever taken off the board itself");
});

test("an edition with several boards has a week for each of them", async () => {
  const service = fakeService();
  const racer = "/v1/rankings/leo_smash_race/astra_6_2";
  await service.call("POST", racer, result("a", 10, { part: "table=neon" }));
  await service.call("POST", racer, result("b", 20, { part: "table=moon" }));
  assert.deepEqual((await service.call("GET", `${racer}?scope=week&part=table%3Dneon`)).body.rows.map((row) => row.id), ["a"]);
  assert.equal((await service.call("GET", `${racer}?scope=week`)).status, 400, "which table?");
});

test("the champions are the best of each finished week, newest week first", async () => {
  const service = fakeService();
  const board = "cosmic_dodge/claude_fable_5_2";
  service.now = at("2026-11-25T10:00:00Z"); // week of 23 November
  const seed = (id, score, iso, more = {}) => service.seed(board, { id, name: id, score, at: at(iso), ...more });
  seed("w16-a", 500, "2026-11-16T08:00:00Z");
  seed("w16-b", 900, "2026-11-22T20:00:00Z");
  seed("w16-c", 900, "2026-11-22T21:00:00Z"); // as good as w16-b, and later
  seed("w16-d", 100, "2026-11-18T08:00:00Z");
  seed("w16-cheat", 99999, "2026-11-19T08:00:00Z", { hidden: 1 });
  seed("w02-a", 700, "2026-11-03T08:00:00Z");
  // Nothing in the week of 9 November.
  seed("w26-a", 50, "2026-10-28T08:00:00Z");
  seed("long-ago", 1, "2026-08-01T08:00:00Z");
  await service.call("POST", BOARD, result("this-week", 123456));

  const champions = await service.call("GET", `${BOARD}/champions`);
  assert.equal(champions.status, 200);
  assert.deepEqual(champions.body.weeks.map((entry) => [entry.week, entry.rows.map((row) => row.id)]), [
    ["2026-11-16", ["w16-b", "w16-c", "w16-a"]],
    ["2026-11-02", ["w02-a"]],
    ["2026-10-26", ["w26-a"]],
  ]);
  assert.deepEqual(Object.keys(champions.body.weeks[0].rows[0]).sort(), ["at", "data", "id", "name", "score"]);
  assert.deepEqual((await service.call("GET", `${BOARD}/champions?weeks=1`)).body.weeks.map((entry) => entry.week), ["2026-11-16"]);
  assert.deepEqual((await service.call("GET", `${BOARD}/champions?weeks=99`)).body.weeks.length, 3, "at most twelve weeks back");
  assert.deepEqual((await service.call("GET", `${BOARD}/champions?max=600`)).body.weeks[0].rows.map((row) => row.id), ["w16-a", "w16-d"]);

  // The week that is still running has no champion yet. Once it is over, it has.
  service.now = at("2026-11-30T00:00:01Z");
  assert.deepEqual((await service.call("GET", `${BOARD}/champions`)).body.weeks[0], { week: "2026-11-23", rows: (await service.call("GET", BOARD)).body.rows.filter((row) => row.id === "this-week") });

  assert.deepEqual((await service.call("GET", "/v1/rankings/kenai/grokbot/champions")).body, { week: "2026-11-30", weeks: [] });
  assert.equal(champions.body.week, "2026-11-23", "the week that was running when it was asked");
  const wrong = await service.call("POST", `${BOARD}/champions`, {});
  assert.deepEqual([wrong.status, wrong.headers.get("Allow")], [405, "GET"]);
  assert.equal((await service.call("GET", `${BOARD}/champions/more`)).status, 404);
});

test("a board whose rows fold into one result per game hands over enough rows to fold, for fewer weeks", async () => {
  const service = fakeService();
  const journeys = "leo_fire_evolution/claude_fable_5_2";
  service.now = at("2026-11-25T10:00:00Z");
  for (let place = 1; place <= 10; place++) service.seed(journeys, { id: `one-p${place}`, score: place * 10, at: at("2026-11-17T08:00:00Z") + place });
  for (const week of ["2026-11-10", "2026-11-03", "2026-10-27"]) service.seed(journeys, { id: `w${week}-p1`, score: 5, at: at(`${week}T08:00:00Z`) });
  const champions = await service.call("GET", `/v1/rankings/${journeys}/champions?weeks=12`);
  assert.deepEqual(champions.body.weeks.map((entry) => [entry.week, entry.rows.length]), [["2026-11-16", 10], ["2026-11-09", 1], ["2026-11-02", 1]]);
});

/* ------------------------------------------------------------ a database from before */

test("a database from the first version brings itself up to date at the first request that needs to", async () => {
  const service = fakeService({ tables: "first" });
  const board = "cosmic_dodge/claude_fable_5_2";
  service.now = at("2026-12-02T09:00:00Z"); // Wednesday, week of 30 November
  service.seed(board, { id: "first-day", score: 500, at: at("2026-11-29T14:00:00Z") });
  service.seed(board, { id: "monday", score: 300, at: at("2026-11-30T07:00:00Z") });
  service.seed("kenai/grokbot", { id: "k", score: 1, at: at("2026-11-29T15:00:00Z") });
  assert.equal(service.plays(board), 2);
  const columns = () => service.sqlite.prepare("PRAGMA table_info(results)").all().map((column) => column.name);
  const made = (type) => service.sqlite.prepare("SELECT name FROM sqlite_master WHERE type = ? AND name LIKE 'results%' ORDER BY name").all(type).map((row) => row.name);
  assert.ok(!columns().includes("week"));

  // Reading the lists it always had needs nothing new, and changes nothing.
  assert.deepEqual((await service.call("GET", BOARD)).body.rows.map((row) => row.id), ["first-day", "monday"]);
  assert.ok(!columns().includes("week"));

  // Asking for this week does.
  const week = await service.call("GET", `${BOARD}?scope=week`);
  assert.equal(week.status, 200);
  assert.deepEqual(week.body.rows.map((row) => row.id), ["monday"], "rows from before have the week they arrived in");
  assert.deepEqual(columns().slice(-2), ["week", "counted"]);
  assert.deepEqual(made("index"), ["results_day", "results_top", "results_week"]);
  assert.deepEqual(made("trigger"), ["results_counted"], "one trigger counts, not two");
  assert.deepEqual(service.sqlite.prepare("SELECT id, week, counted FROM results ORDER BY seq").all().map((row) => ({ ...row })), [
    { id: "first-day", week: "2026-11-23", counted: 1 },
    { id: "monday", week: "2026-11-30", counted: 1 },
    { id: "k", week: "2026-11-23", counted: 1 },
  ]);
  assert.deepEqual((await service.call("GET", `${BOARD}/champions`)).body.weeks.map((entry) => [entry.week, entry.rows[0].id]), [["2026-11-23", "first-day"]]);

  // A result added afterwards is counted once, and nothing that was there is lost.
  assert.equal((await service.call("POST", BOARD, result("new", 400))).status, 201);
  assert.equal(service.plays(board), 3);
  assert.deepEqual((await service.call("GET", `${BOARD}?scope=week`)).body.rows.map((row) => row.id), ["new", "monday"]);
  assert.equal(service.plays("kenai/grokbot"), 1);
});

test("a result is the first thing an older database is asked for: it is taken, and counted once", async () => {
  const service = fakeService({ tables: "first" });
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "before", score: 1 });
  const added = await service.call("POST", BOARD, result("after", 2));
  assert.deepEqual([added.status, added.body.fresh, added.body.plays], [201, true, 2]);
  assert.deepEqual(service.sqlite.prepare("SELECT id, week IS NOT NULL AS dated FROM results ORDER BY seq").all().map((row) => ({ ...row })), [{ id: "before", dated: 1 }, { id: "after", dated: 1 }]);
});

test("two requests that meet an older database at the same moment are both answered", async () => {
  const service = fakeService({ tables: "first" });
  service.seed("cosmic_dodge/claude_fable_5_2", { id: "before", score: 1 });
  const answers = await Promise.all([1, 2, 3].map(() => service.call("GET", `${BOARD}?scope=week`)));
  assert.deepEqual(answers.map((answer) => [answer.status, answer.body.rows?.length]), [[200, 1], [200, 1], [200, 1]]);
});

test("bringing a database up to date twice changes nothing the second time", async () => {
  const { migrate } = await import("../api/src/schema.js");
  for (const tables of ["first", true, false]) {
    const service = fakeService({ tables });
    const db = d1(service.sqlite);
    await migrate(db);
    if (tables !== false) service.seed("cosmic_dodge/claude_fable_5_2", { id: "a", score: 1 });
    const picture = () => JSON.stringify(service.sqlite.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY name").all()) + JSON.stringify(service.sqlite.prepare("SELECT * FROM results").all());
    const before = picture();
    await migrate(db);
    assert.equal(picture(), before, `tables: ${tables}`);
  }
  // A database that was just created ends up exactly like one that was brought up to date.
  const shape = (tables) => {
    const service = fakeService({ tables });
    return migrate(d1(service.sqlite)).then(() => service.sqlite.prepare("SELECT name FROM sqlite_master ORDER BY name").all().map((row) => row.name).concat(service.sqlite.prepare("PRAGMA table_info(results)").all().map((c) => c.name).sort()));
  };
  assert.deepEqual(await shape("first"), await shape(false));
});

test("every list and count is answered from an index", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("a", 1, { day: new Date(service.now).toISOString().slice(0, 10) }));
  await service.call("GET", `${BOARD}?max=100`);
  await service.call("GET", `${BOARD}?scope=today`);
  await service.call("GET", `${BOARD}?scope=week&max=100`);
  await service.call("GET", `${BOARD}/champions?max=100`);
  await service.call("POST", "/v1/rankings/leo_fire_evolution/claude_fable_5_2", result("journey-p1", 1));
  await service.call("GET", `${BOARD}/place?score=1&max=100`);
  await service.call("GET", "/v1/plays");
  const said = await service.call("POST", "/v1/said", { text: "First." });
  await service.call("POST", "/v1/said", { text: "Reply.", parentId: said.body.post.id });
  for (const order of ["latest", "top", "bottom"]) {
    const page = await service.call("GET", `/v1/said?order=${order}&limit=1`);
    await service.call("GET", `/v1/said?order=${order}&limit=1&after=${page.body.next}`);
  }
  await service.call("GET", `/v1/said/${said.body.post.id}`);
  await service.call("POST", `/v1/said/${said.body.post.id}/vote`, { from: null, to: "upvote" });
  await service.call("GET", "/v1/champions");
  await service.call("POST", "/v1/counts", { counts: [["visit", "new"]] });
  await service.call("GET", "/v1/counts?days=7");
  await service.call("POST", "/v1/votes/best/kenai", { from: null, to: "kenai/grokbot" });
  await service.call("GET", "/v1/votes");

  // Every statement that reads, and the one row a journey's result looks for before it is added.
  const reads = service.statements
    .filter(({ sql }) => /\bFROM (results|said|plays|counts|votes)\b/.test(sql) && !/^\s*CREATE/.test(sql))
    .map(({ sql, values }) => (/^\s*INSERT INTO results/.test(sql) ? { sql: sql.match(/NOT EXISTS \((SELECT[^)]*)\)/)?.[1], values: values.slice(-3) } : { sql, values }))
    .filter(({ sql }) => sql);
  assert.ok(reads.length >= 24);
  for (const { sql, values } of reads) {
    const plan = service.sqlite.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...values).map((row) => row.detail).join(" | ");
    // What a statement answers is put in order after it is found: at most ANCESTORS_MAX rows.
    if (!/^\s*WITH RECURSIVE above/.test(sql)) assert.doesNotMatch(plan, /TEMP B-TREE/, `sorted without an index: ${sql}`);
    // The only table read from end to end is the newest-first list of statements, which is the table's own order.
    // The polls are few and fixed (votes.js), and are read as the one small table they are.
    assert.doesNotMatch(plan.replace(/SCAN said(?! USING)/, "ok"), /SCAN (results|said|s|counts)\b(?! USING)/, `read without an index: ${sql}\n${plan}`);
  }
});

/* ------------------------------------------------------- Yes! I Said It. */

const say = async (service, text, parentId) => (await service.call("POST", "/v1/said", { text, parentId })).body.post;

test("a statement is kept as it was written, with nothing about who wrote it", async () => {
  const service = fakeService();
  const answer = await service.call("POST", "/v1/said", { text: "  Pineapple belongs on pizza.\r\n\r\n\r\n\r\nYes.  " }, { "CF-Connecting-IP": "203.0.113.7" });
  assert.equal(answer.status, 201);
  const post = answer.body.post;
  assert.match(post.id, /^[A-Za-z0-9]{20}$/);
  assert.deepEqual({ ...post, id: "", timestamp: 0 }, { id: "", text: "Pineapple belongs on pizza.\n\nYes.", parentId: null, upvotes: 0, downvotes: 0, score: 0, replies: 0, depth: 0, branches: 0, timestamp: 0 });
  assert.equal(post.timestamp, service.now);
  assert.deepEqual(Object.keys(service.said.rows()[0]).sort(), ["at", "branches", "depth", "down", "hidden", "id", "parent", "replies", "score", "seq", "text", "up"]);
});

test("a statement has to say something, in at most 420 characters", async () => {
  const service = fakeService();
  for (const text of ["", "   \n ", undefined, 42, "\u0000\u0007"]) assert.equal((await service.call("POST", "/v1/said", { text })).status, 400, String(text));
  assert.equal((await service.call("POST", "/v1/said", { text: "x".repeat(TEXT_MAX + 1) })).status, 400);
  // Characters, not bytes: 420 emoji are fine.
  assert.equal((await service.call("POST", "/v1/said", { text: "🙂".repeat(TEXT_MAX) })).status, 201);
  // Marks that hide or reorder text are dropped; a joined emoji stays whole.
  const post = await say(service, "safe\u202e txt.exe \u0001👨‍👩‍👧");
  assert.equal(post.text, "safe txt.exe 👨‍👩‍👧");
  assert.equal(service.said.rows().length, 2);
});

test("a reply needs something to reply to", async () => {
  const service = fakeService();
  const root = await say(service, "Statement.");
  const reply = await service.call("POST", "/v1/said", { text: "Reply.", parentId: root.id });
  assert.equal(reply.status, 201);
  assert.deepEqual([reply.body.post.parentId, reply.body.post.depth], [root.id, 1]);
  for (const parentId of ["nobody-home", "has space", 7]) {
    const lost = await service.call("POST", "/v1/said", { text: "Reply.", parentId });
    assert.ok([400, 404].includes(lost.status), String(parentId));
  }
  service.sqlite.prepare("UPDATE said SET hidden = 1 WHERE id = ?").run(root.id);
  assert.equal((await service.call("POST", "/v1/said", { text: "Reply.", parentId: root.id })).status, 404);
  assert.equal(service.said.rows().length, 2);
});

test("a conversation keeps count of its replies and of where it branches", async () => {
  const service = fakeService();
  //  a ── b ── d ── e
  //   │        └── f
  //   └── c
  const a = await say(service, "a");
  const b = await say(service, "b", a.id);
  const c = await say(service, "c", a.id);
  const d = await say(service, "d", b.id);
  const e = await say(service, "e", d.id);
  await say(service, "f", d.id);
  const now = Object.fromEntries(service.said.rows().map((row) => [row.text, [row.depth, row.replies, row.branches]]));
  // [how deep, direct replies, statements below it that have replies of their own]
  assert.deepEqual(now, { a: [0, 2, 2], b: [1, 1, 1], c: [1, 0, 0], d: [2, 2, 0], e: [3, 0, 0], f: [3, 0, 0] });

  const thread = await service.call("GET", `/v1/said/${e.id}`);
  assert.deepEqual(thread.body.ancestors.map((post) => post.text), ["a", "b", "d"]);
  assert.deepEqual(thread.body.replies, []);
  assert.equal(thread.body.post.text, "e");
  assert.equal(c.depth, 1);
});

test("one statement with its conversation, in one answer", async () => {
  const service = fakeService();
  const root = await say(service, "Root.");
  const replies = [];
  for (const text of ["one", "two", "three"]) replies.push(await say(service, text, root.id));
  const thread = await service.call("GET", `/v1/said/${root.id}`);
  assert.deepEqual(thread.body.replies.map((post) => post.text), ["one", "two", "three"]);
  assert.equal(thread.body.post.replies, 3);
  assert.deepEqual(thread.body.ancestors, []);
  const latest = await service.call("GET", `/v1/said/${root.id}?replies=latest&limit=2`);
  assert.deepEqual(latest.body.replies.map((post) => post.text), ["three", "two"]);
  assert.deepEqual((await service.call("GET", `/v1/said/${root.id}?limit=0`)).body.replies, []);
  assert.equal((await service.call("GET", "/v1/said/nobody-home")).status, 404);
  assert.equal((await service.call("GET", `/v1/said/${root.id}?replies=random`)).status, 400);

  // A hidden reply is not shown; a hidden statement is gone, though its replies remain.
  service.sqlite.prepare("UPDATE said SET hidden = 1 WHERE id = ?").run(replies[1].id);
  assert.deepEqual((await service.call("GET", `/v1/said/${root.id}`)).body.replies.map((post) => post.text), ["one", "three"]);
  service.sqlite.prepare("UPDATE said SET hidden = 1 WHERE id = ?").run(root.id);
  assert.equal((await service.call("GET", `/v1/said/${root.id}`)).status, 404);
  assert.deepEqual((await service.call("GET", `/v1/said/${replies[0].id}`)).body.ancestors, []);
});

test("a long conversation is read back a stretch at a time", async () => {
  const service = fakeService();
  let parent = null;
  const ids = [];
  for (let i = 0; i < ANCESTORS_MAX + 6; i++) {
    service.said.seed({ id: `deep-${i}`, text: `step ${i}`, parentId: parent });
    ids.push((parent = `deep-${i}`));
  }
  const thread = await service.call("GET", `/v1/said/${ids.at(-1)}`);
  assert.equal(thread.body.ancestors.length, ANCESTORS_MAX);
  assert.equal(thread.body.ancestors.at(-1).id, ids.at(-2), "nearest last");
  assert.equal(thread.body.post.depth, ANCESTORS_MAX + 5);
  // The first one returned is where to continue from.
  const further = await service.call("GET", `/v1/said/${thread.body.ancestors[0].id}`);
  assert.equal(further.body.ancestors[0].id, "deep-0");
});

test("a vote moves the counts in one step, and never below nothing", async () => {
  const service = fakeService();
  const post = await say(service, "Vote on me.");
  const vote = async (from, to) => {
    const answer = await service.call("POST", `/v1/said/${post.id}/vote`, { from, to });
    return answer.status === 200 ? [answer.body.post.upvotes, answer.body.post.downvotes, answer.body.post.score] : answer.status;
  };
  assert.deepEqual(await vote(null, "upvote"), [1, 0, 1]);
  assert.deepEqual(await vote("upvote", "downvote"), [0, 1, -1]);
  assert.deepEqual(await vote("downvote", null), [0, 0, 0]);
  assert.deepEqual(await vote(null, "downvote"), [0, 1, -1]);
  assert.deepEqual(await vote("downvote", "upvote"), [1, 0, 1]);
  assert.deepEqual(await vote("upvote", null), [0, 0, 0]);
  // A browser that remembers a vote the board no longer has cannot push a count below nothing.
  assert.deepEqual(await vote("upvote", null), [0, 0, 0]);
  assert.deepEqual(await vote("upvote", "downvote"), [0, 1, -1]);
  for (const [from, to] of [["upvote", "upvote"], [null, null], ["up", "down"], [null, "maybe"]]) assert.equal(await vote(from, to), 400);
  assert.equal((await service.call("POST", "/v1/said/nobody-home/vote", { from: null, to: "upvote" })).status, 404);
});

test("two people voting at the same moment are both counted", async () => {
  const service = fakeService();
  const post = await say(service, "Popular.");
  await Promise.all(Array.from({ length: 25 }, () => service.call("POST", `/v1/said/${post.id}/vote`, { from: null, to: "upvote" })));
  assert.equal(service.said.rows()[0].up, 25);
});

test("the board reads newest, most agreed or least agreed first, a page at a time", async () => {
  const service = fakeService();
  const scores = { a: 3, b: -2, c: 0, d: 3, e: 0, f: 5 };
  for (const [id, score] of Object.entries(scores))
    service.said.seed({ id, text: id, upvotes: Math.max(score, 0), downvotes: Math.max(-score, 0) });
  const read = async (order, limit) => {
    const ids = [];
    let after = "";
    for (let page = 0; page < 10; page++) {
      const answer = await service.call("GET", `/v1/said?order=${order}&limit=${limit}${after && `&after=${after}`}`);
      assert.ok(answer.body.posts.length <= limit);
      ids.push(...answer.body.posts.map((post) => post.id));
      if (!answer.body.next) return ids.join("");
      after = answer.body.next;
    }
    throw new Error("the pages never end");
  };
  for (const limit of [1, 2, 4, 6, 50]) {
    assert.equal(await read("latest", limit), "fedcba", `latest, ${limit} a page`);
    assert.equal(await read("top", limit), "fdaecb", `top, ${limit} a page: the newer of two equals first`);
    assert.equal(await read("bottom", limit), "bceadf", `bottom, ${limit} a page`);
  }
  assert.equal((await service.call("GET", "/v1/said")).body.next, null);
  assert.equal((await service.call("GET", "/v1/said?order=sideways")).status, 400);
  assert.equal((await service.call("GET", "/v1/said?order=top&after=l.3")).status, 400);
  assert.equal((await service.call("GET", "/v1/said?after=l.3%3BDROP")).status, 400);

  // Replies are on the board like everything else; hidden statements are not.
  service.said.seed({ id: "g", text: "g", parentId: "a" });
  service.sqlite.exec("UPDATE said SET hidden = 1 WHERE id = 'f'");
  assert.equal(await read("latest", 3), "gedcba");
  assert.equal(await read("top", 3), "dagecb");
});

/* ------------------------------------------------------------ a person is writing */

/** A service with the check switched on. Turnstile knows a handful of tokens. */
const checked = (more = {}) =>
  fakeService({
    turnstile: {
      secret: "the-widget-secret",
      verify: (token) =>
        ({
          good: { success: true, hostname: "whatthe.ai", action: "said" },
          www: { success: true, hostname: "www.whatthe.ai", action: "said" },
          elsewhere: { success: true, hostname: "copy.example", action: "said" },
          "for-something-else": { success: true, hostname: "whatthe.ai", action: "login" },
          "for-nothing": { success: true, hostname: "whatthe.ai" },
          "on-a-bad-day": { success: false, "error-codes": ["internal-error"] },
          "with-the-wrong-secret": { success: false, "error-codes": ["invalid-input-secret"] },
        })[token] ?? { success: false, "error-codes": ["invalid-input-response"] },
      ...more,
    },
  });

test("with the check switched on, a statement is kept only when Turnstile confirms a person wrote it", async () => {
  const service = checked();
  for (const [what, body] of [
    ["no token", { text: "No token." }],
    ["a token that is not text", { text: "Odd.", token: 12 }],
    ["a token longer than Turnstile makes them", { text: "Long.", token: "x".repeat(2049) }],
  ]) {
    const answer = await service.call("POST", "/v1/said", body);
    assert.deepEqual([answer.status, answer.body.error.code], [403, "not_checked"], what);
  }
  assert.equal(service.verified.length, 0, "there was nothing to ask Turnstile about");

  const forged = await service.call("POST", "/v1/said", { text: "A made-up token.", token: "forged" });
  assert.deepEqual([forged.status, forged.body.error.code], [403, "not_checked"]);
  assert.match(forged.body.error.message, /person/);
  const copied = await service.call("POST", "/v1/said", { text: "A token from another website.", token: "elsewhere" });
  assert.equal(copied.status, 403, "a check that ran on another website does not count here");
  for (const token of ["for-something-else", "for-nothing"]) {
    const other = await service.call("POST", "/v1/said", { text: "A token that was not made for a statement.", token });
    assert.deepEqual([other.status, other.body.error.code], [403, "not_checked"], token);
  }
  assert.equal(service.said.rows().length, 0);

  const good = await service.call("POST", "/v1/said", { text: "A person wrote this." , token: "good" }, { "CF-Connecting-IP": "203.0.113.7" });
  assert.deepEqual([good.status, good.body.post.text], [201, "A person wrote this."]);
  assert.deepEqual(service.verified.at(-1), { url: "https://challenges.cloudflare.com/turnstile/v0/siteverify", secret: "the-widget-secret", response: "good", remoteip: "203.0.113.7" });
  const reply = await service.call("POST", "/v1/said", { text: "So did I.", token: "www", parentId: good.body.post.id });
  assert.equal(reply.status, 201, "the site answers to www as well");
  assert.ok(!JSON.stringify(service.said.rows()).includes("good"), "the token is used once and kept nowhere");
});

test("the check is only made for something that could be kept, and only for statements", async () => {
  const service = checked();
  const empty = await service.call("POST", "/v1/said", { text: "   ", token: "good" });
  assert.equal(empty.status, 400);
  const nowhere = await service.call("POST", "/v1/said", { text: "Hello?", token: "good", parentId: "not an id" });
  assert.equal(nowhere.status, 400);
  assert.equal(service.verified.length, 0, "a token is not spent on what would be turned down anyway");

  const said = await service.call("POST", "/v1/said", { text: "First.", token: "good" });
  // Reading and voting are as they were.
  assert.equal((await service.call("GET", "/v1/said")).body.posts.length, 1);
  assert.equal((await service.call("POST", `/v1/said/${said.body.post.id}/vote`, { from: null, to: "upvote" })).status, 200);
  assert.equal((await service.call("POST", "/v1/rankings/kenai/grokbot", { id: "a", name: "Mira", score: 1 })).status, 201);
  assert.equal(service.verified.length, 1);
});

test("a token is confirmed once, also when the statement is the first thing a new database is asked to keep", async () => {
  const spent = new Set();
  const once = (token) => (spent.has(token) ? { success: false, "error-codes": ["timeout-or-duplicate"] } : (spent.add(token), { success: true, hostname: "whatthe.ai", action: "said" }));
  const service = fakeService({ tables: false, turnstile: { secret: "s", verify: once } });
  const first = await service.call("POST", "/v1/said", { text: "The very first statement.", token: "one" });
  assert.deepEqual([first.status, service.verified.length], [201, 1], "the tables were made on the way, and Turnstile was asked once");
  const again = await service.call("POST", "/v1/said", { text: "With the same token.", token: "one" });
  assert.deepEqual([again.status, again.body.error.code], [403, "not_checked"], "a token that was used is used up");
});

test("when Turnstile cannot be reached, the writer is asked to try again and nothing is kept", async () => {
  const service = checked({ down: true });
  const answer = await service.call("POST", "/v1/said", { text: "Anyone there?", token: "good" });
  assert.deepEqual([answer.status, answer.body.error.code], [503, "unavailable"]);
  assert.match(answer.body.error.message, /Try again in a moment/);
  assert.equal(service.verifying.at(-1).signal instanceof AbortSignal, true, "the service does not wait for Turnstile for ever");

  // Turnstile answers, but with trouble of its own: that is not the writer's doing either.
  const trouble = checked();
  const later = await trouble.call("POST", "/v1/said", { text: "And now?", token: "on-a-bad-day" });
  assert.deepEqual([later.status, later.body.error.code], [503, "unavailable"]);
  assert.equal(service.said.rows().length + trouble.said.rows().length, 0);
});

test("without the widget's secret nothing is checked, so the service runs where there is no widget", async () => {
  const service = fakeService();
  assert.equal((await service.call("POST", "/v1/said", { text: "No check here." })).status, 201);
  assert.equal((await service.call("POST", "/v1/said", { text: "A token nobody asked for.", token: "whatever" })).status, 201);
  assert.equal(service.verified.length, 0);
  assert.equal((await service.call("GET", "/v1/health")).body.personCheck, false, "and the service says so");
  const blank = fakeService({ turnstile: { secret: "  \n", verify: () => ({ success: false }) } });
  assert.equal((await blank.call("GET", "/v1/health")).body.personCheck, false, "an empty secret is no secret");
  assert.equal((await blank.call("POST", "/v1/said", { text: "Still no check." })).status, 201);
});

test("whether the check is on can be seen from outside, and a secret that is not the widget's is said plainly", async (t) => {
  const service = checked();
  assert.deepEqual((await service.call("GET", "/v1/health")).body, { ok: true, boards: Object.keys(BOARDS).length, personCheck: true });
  assert.ok(!JSON.stringify((await service.call("GET", "/v1/health")).body).includes("the-widget-secret"), "the secret itself is nobody's business");

  // Pasted with a line break at its end, it is sent to Turnstile without it.
  const pasted = checked({ secret: "the-widget-secret\n" });
  assert.equal((await pasted.call("POST", "/v1/said", { text: "Pasted in a hurry.", token: "good" })).status, 201);
  assert.equal(pasted.verified.at(-1).secret, "the-widget-secret");

  // The site key where the secret key belongs, say: Turnstile turns the secret down, not the writer.
  const logged = t.mock.method(console, "error", () => {});
  const wrong = await service.call("POST", "/v1/said", { text: "Is anybody checking?", token: "with-the-wrong-secret" });
  assert.deepEqual([wrong.status, wrong.body.error.code], [503, "not_set_up"]);
  assert.match(wrong.body.error.message, /not set up correctly/);
  assert.match(logged.mock.calls[0].arguments[0], /TURNSTILE_SECRET/, "it is in the log for whoever looks after the service");
  assert.ok(!JSON.stringify(logged.mock.calls).includes("the-widget-secret"), "the secret is not");
  assert.equal(service.said.rows().length, 0);
});

test("writing a lot is slowed down before anything is checked", async () => {
  let asked = 0;
  const service = fakeService({ limits: { POSTS: { limit: async () => ({ success: ++asked <= 1 }) } }, turnstile: { secret: "s", verify: () => ({ success: true, hostname: "whatthe.ai", action: "said" }) } });
  assert.equal((await service.call("POST", "/v1/said", { text: "One.", token: "t" })).status, 201);
  assert.equal((await service.call("POST", "/v1/said", { text: "Two.", token: "t" })).status, 429);
  assert.equal(service.verified.length, 1);
});

/* ------------------------------------------- last week's best on every board */

test("the champions of last week, every board in one answer", async () => {
  const service = fakeService();
  service.now = at("2026-12-02T09:00:00Z"); // Wednesday; last week began on Monday 23 November
  const cosmic = "cosmic_dodge/claude_fable_5_2";
  service.seed(cosmic, { id: "old", name: "Old", score: 9000, at: at("2026-11-20T10:00:00Z") });
  service.seed(cosmic, { id: "a", name: "Mira", score: 700, at: at("2026-11-24T10:00:00Z") });
  service.seed(cosmic, { id: "b", name: "Tom", score: 900, at: at("2026-11-29T23:59:00Z") });
  service.seed(cosmic, { id: "c", name: "Late", score: 5000, at: at("2026-11-30T00:01:00Z") });
  service.seed(cosmic, { id: "d", name: "Gone", score: 8000, at: at("2026-11-25T10:00:00Z"), hidden: 1 });
  service.seed("kenai/grokbot", { id: "k", name: "Ada", score: 12, at: at("2026-11-26T10:00:00Z") });
  const several = Object.values(BOARDS).find((board) => board.parts?.length);
  service.seed(several.id, { id: "p", name: "Parts", score: 1, part: "x=y", at: at("2026-11-26T10:00:00Z") });

  const answer = await service.call("GET", "/v1/champions");
  assert.equal(answer.status, 200);
  assert.equal(answer.body.week, "2026-11-23");
  assert.deepEqual(answer.body.boards, {
    [cosmic]: { name: "Tom", score: 900, at: at("2026-11-29T23:59:00Z") },
    "kenai/grokbot": { name: "Ada", score: 12, at: at("2026-11-26T10:00:00Z") },
  }, "the best of that week only; a hidden row, another week and an edition with several boards are left out");
  assert.equal((await service.call("POST", "/v1/champions", {})).status, 405);
});

/* ----------------------------------------------- how the site is used */

test("what happens on the site is counted per day, and nothing else about it is kept", async () => {
  const service = fakeService();
  service.now = at("2026-12-01T22:00:00Z");
  const first = await service.call("POST", "/v1/counts", { counts: [["visit", "new"], ["open", "kenai/grokbot"]] });
  assert.deepEqual([first.status, first.body], [200, { counted: 2 }]);
  await service.call("POST", "/v1/counts", { counts: [["play", "kenai/grokbot"]] });
  await service.call("POST", "/v1/counts", { counts: [["visit", "back"], ["open", "kenai/grokbot"], ["second", "kenai/grokbot"], ["open", "kenai/grokbot"]] });
  service.now = at("2026-12-02T08:00:00Z");
  await service.call("POST", "/v1/counts", { counts: [["visit", "back"]] });

  const read = await service.call("GET", "/v1/counts");
  assert.deepEqual([read.body.from, read.body.to], ["2026-11-05", "2026-12-02"], "four weeks, today included");
  assert.deepEqual(read.body.rows, [
    { day: "2026-12-01", what: "open", place: "kenai/grokbot", n: 2 },
    { day: "2026-12-01", what: "play", place: "kenai/grokbot", n: 1 },
    { day: "2026-12-01", what: "second", place: "kenai/grokbot", n: 1 },
    { day: "2026-12-01", what: "visit", place: "back", n: 1 },
    { day: "2026-12-01", what: "visit", place: "new", n: 1 },
    { day: "2026-12-02", what: "visit", place: "back", n: 1 },
  ], "the same thing named twice in one request counts once");
  assert.deepEqual((await service.call("GET", "/v1/counts?days=1")).body.rows.map((row) => row.day), ["2026-12-02"]);
  assert.deepEqual(service.sqlite.prepare("PRAGMA table_info(counts)").all().map((column) => column.name), ["day", "what", "place", "n"], "a day, a kind, a place and a number");
});

test("the screen a visit began on is counted as a phone's or a wider one, and as a number of its own", async () => {
  const service = fakeService();
  service.now = at("2026-12-01T22:00:00Z");
  const first = await service.call("POST", "/v1/counts", { counts: [["visit", "new"], ["screen", "phone"], ["open", "kenai/grokbot"]] });
  assert.deepEqual([first.status, first.body], [200, { counted: 3 }]);
  await service.call("POST", "/v1/counts", { counts: [["visit", "back"], ["screen", "phone"]] });
  await service.call("POST", "/v1/counts", { counts: [["visit", "back"], ["screen", "wide"]] });
  const { rows } = (await service.call("GET", "/v1/counts")).body;
  assert.deepEqual(rows.filter((row) => row.what === "screen"), [
    { day: "2026-12-01", what: "screen", place: "phone", n: 2 },
    { day: "2026-12-01", what: "screen", place: "wide", n: 1 },
  ]);
  // nothing in a row says which visit a screen came with
  assert.deepEqual(rows.filter((row) => row.what === "visit").map(({ place, n }) => [place, n]), [["back", 2], ["new", 1]]);
});

test("only what the site has can be counted", async () => {
  const service = fakeService();
  const turnedDown = [
    {},
    { counts: [] },
    { counts: "visit" },
    { counts: [["visit", "sometimes"]] },
    { counts: [["screen", "tablet"]] },
    { counts: [["screen", "390x844"]] },
    { counts: [["open", "nowhere/nothing"]] },
    { counts: [["open", "__proto__"]] },
    { counts: [["constructor", "new"]] },
    { counts: [["open"]] },
    { counts: [["visit", "new"], ["visit", "back"], ["open", "kenai/grokbot"], ["play", "kenai/grokbot"], ["second", "kenai/grokbot"], ["open", "kenai/claude_fable_5_2"], ["play", "kenai/claude_fable_5_2"]] },
  ];
  for (const body of turnedDown) {
    const answer = await service.call("POST", "/v1/counts", body);
    assert.deepEqual([answer.status, answer.body.error.code], [400, "invalid"], JSON.stringify(body));
  }
  assert.equal(service.sqlite.prepare("SELECT COUNT(*) AS n FROM counts").get().n, 0, "one wrong pair and nothing of the request is counted");
  assert.equal((await service.call("POST", "/v1/counts", { counts: [["visit", "new"]] }, { Origin: null })).status, 403, "only pages of whatthe.ai count");
  assert.equal((await service.call("GET", "/v1/counts?days=many")).status, 400);
});

test("counting and picking work on a database that was created before either existed", async () => {
  const service = fakeService({ tables: "first" });
  assert.equal((await service.call("POST", "/v1/counts", { counts: [["visit", "new"]] })).status, 200);
  assert.equal((await service.call("GET", "/v1/counts")).body.rows.length, 1);
  assert.deepEqual((await service.call("POST", "/v1/votes/next", { from: null, to: "kenai/gpt" })).body.votes, { "kenai/gpt": 1 });
  assert.deepEqual((await fakeService({ tables: false }).call("GET", "/v1/votes")).body, { polls: {} });
});

/* --------------------------------------------------- what visitors pick */

test("the polls are what the catalogue leaves open: the best version of each title, and the versions nobody built", () => {
  const all = polls({ "a/claude": "claude", "a/gpt_one": "gpt", "a/gpt_two": "gpt", "b/grok": "grok" }, ["claude", "gpt", "grok"]);
  assert.deepEqual(Object.keys(all).sort(), ["best/a", "next"], "a title with one version has nothing to compare");
  assert.deepEqual([...all["best/a"]], ["a/claude", "a/gpt_one", "a/gpt_two"]);
  assert.deepEqual([...all.next].sort(), ["a/grok", "b/claude", "b/gpt"]);
  // On the site itself: every missing version can be asked for, and no existing one.
  const real = polls();
  for (const wish of real.next) assert.ok(!Object.entries(EDITIONS).some(([edition, family]) => `${edition.split("/")[0]}/${family}` === wish), wish);
  assert.equal(real.next.size, new Set(Object.keys(EDITIONS).map((edition) => edition.split("/")[0])).size * FAMILIES.length - new Set(Object.entries(EDITIONS).map(([edition, family]) => `${edition.split("/")[0]}/${family}`)).size);
});

test("a pick is counted, moves when it is changed, and can be taken back", async () => {
  const service = fakeService();
  const poll = "/v1/votes/best/cosmic_dodge";
  const claude = "cosmic_dodge/claude_fable_5_2";
  const astra = "cosmic_dodge/gpt6_astra";
  assert.deepEqual((await service.call("POST", poll, { from: null, to: claude })).body, { poll: "best/cosmic_dodge", votes: { [claude]: 1 } });
  await service.call("POST", poll, { to: claude });
  assert.deepEqual((await service.call("POST", poll, { from: claude, to: astra })).body.votes, { [claude]: 1, [astra]: 1 });
  assert.deepEqual((await service.call("POST", poll, { from: astra, to: null })).body.votes, { [claude]: 1 }, "a choice nobody picks is left out");
  assert.deepEqual((await service.call("POST", poll, { from: astra, to: claude })).body.votes, { [claude]: 2 }, "a number never goes below nothing");

  await service.call("POST", "/v1/votes/next", { from: null, to: "kenai/gpt" });
  await service.call("POST", "/v1/votes/next", { from: null, to: "kenai/gpt" });
  await service.call("POST", "/v1/votes/next", { from: null, to: "kenai/gemini" });
  assert.deepEqual((await service.call("GET", "/v1/votes")).body, {
    polls: { "best/cosmic_dodge": { [claude]: 2 }, next: { "kenai/gemini": 1, "kenai/gpt": 2 } },
  });
  const both = await Promise.all([1, 2, 3].map(() => service.call("POST", "/v1/votes/next", { from: null, to: "kenai/gemini" })));
  assert.deepEqual(both.map((answer) => answer.status), [200, 200, 200]);
  assert.equal((await service.call("GET", "/v1/votes")).body.polls.next["kenai/gemini"], 4, "picks made at the same moment are all counted");
});

test("a pick has to be one of its poll's choices", async () => {
  const service = fakeService();
  const claude = "cosmic_dodge/claude_fable_5_2";
  const invalid = [
    ["/v1/votes/best/cosmic_dodge", { from: null, to: "kenai/grokbot" }],
    ["/v1/votes/best/cosmic_dodge", { from: null, to: null }],
    ["/v1/votes/best/cosmic_dodge", { from: claude, to: claude }],
    ["/v1/votes/best/cosmic_dodge", { from: "anything", to: claude }],
    ["/v1/votes/best/cosmic_dodge", { from: null, to: 7 }],
    ["/v1/votes/next", { from: null, to: "cosmic_dodge/claude" }],
    ["/v1/votes/next", { from: null, to: claude }],
  ];
  for (const [path, body] of invalid) {
    const answer = await service.call("POST", path, body);
    assert.deepEqual([answer.status, answer.body.error.code], [400, "invalid"], `${path} ${JSON.stringify(body)}`);
  }
  for (const path of ["/v1/votes/best/nothing", "/v1/votes/best", "/v1/votes/worst/cosmic_dodge", "/v1/votes/constructor", "/v1/votes/best/cosmic_dodge/more"]) {
    assert.equal((await service.call("POST", path, { from: null, to: claude })).status, 404, path);
  }
  assert.equal((await service.call("GET", "/v1/votes/next")).status, 405);
  assert.deepEqual((await service.call("GET", "/v1/votes")).body, { polls: {} });
});

// The site's service (api/): the real request handler on a real SQLite database.
import assert from "node:assert/strict";
import test from "node:test";
import { PLACE_MAX } from "../api/src/rankings.js";
import { ANCESTORS_MAX, TEXT_MAX } from "../api/src/said.js";
import { BOARDS } from "../js/rankings/boards.js";
import { fakeService } from "./helpers/service.mjs";

const BOARD = "/v1/rankings/cosmic_dodge/claude_fable_5_2";
const result = (id, score, more = {}) => ({ id, name: "Mira", score, ...more });

/* ------------------------------------------------------------- the door */

test("a new database gets its tables from the first request that needs them", async () => {
  const service = fakeService({ tables: false });
  const health = await service.call("GET", "/v1/health");
  assert.deepEqual([health.status, health.body], [200, { ok: true, boards: Object.keys(BOARDS).length }]);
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
  assert.equal((await service.call("GET", `${BOARD}?scope=week`)).status, 400);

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
  const UNCOUNTED = Object.keys(BOARDS).filter((id) => BOARDS[id].total === false);
  assert.deepEqual((await service.call("GET", "/v1/plays")).body, { boards: {}, total: 0, since: null, uncounted: UNCOUNTED });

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

test("a board whose rows are not one per game is named as uncounted instead of counted wrongly", async () => {
  const service = fakeService();
  const journeys = "leo_fire_evolution/claude_fable_5_2";
  assert.equal(BOARDS[journeys].total, false, "a journey there adds a row for every place it lights");
  for (const place of [1, 2, 3]) await service.call("POST", `/v1/rankings/${journeys}`, result(`one-p${place}`, place * 100));
  await service.call("POST", BOARD, result("a", 1));
  const plays = await service.call("GET", "/v1/plays");
  assert.deepEqual(plays.body.boards, { "cosmic_dodge/claude_fable_5_2": 1 });
  assert.equal(plays.body.total, 1);
  assert.deepEqual(plays.body.uncounted, [journeys]);
});

test("a board that is no longer on the site is left out of the play counts", async () => {
  const service = fakeService();
  service.sqlite.exec("INSERT INTO plays (board, n) VALUES ('retired/edition', 7)");
  await service.call("POST", BOARD, result("a", 1));
  const plays = await service.call("GET", "/v1/plays");
  assert.deepEqual(plays.body.boards, { "cosmic_dodge/claude_fable_5_2": 1 });
  assert.equal(plays.body.total, 1);
});

test("every list and count is answered from an index", async () => {
  const service = fakeService();
  await service.call("POST", BOARD, result("a", 1, { day: new Date(service.now).toISOString().slice(0, 10) }));
  await service.call("GET", `${BOARD}?max=100`);
  await service.call("GET", `${BOARD}?scope=today`);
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

  const reads = service.statements.filter(({ sql }) => /\bFROM (results|said|plays)\b/.test(sql) && !/^\s*(CREATE|INSERT INTO results)/.test(sql));
  assert.ok(reads.length >= 17);
  for (const { sql, values } of reads) {
    const plan = service.sqlite.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...values).map((row) => row.detail).join(" | ");
    // What a statement answers is put in order after it is found: at most ANCESTORS_MAX rows.
    if (!/^\s*WITH RECURSIVE above/.test(sql)) assert.doesNotMatch(plan, /TEMP B-TREE/, `sorted without an index: ${sql}`);
    // The only table read from end to end is the newest-first list of statements, which is the table's own order.
    assert.doesNotMatch(plan.replace(/SCAN said(?! USING)/, "ok"), /SCAN (results|said|s)\b(?! USING)/, `read without an index: ${sql}\n${plan}`);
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

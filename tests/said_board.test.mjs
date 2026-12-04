// The board of Yes! I Said It. as every edition reaches it (js/said/board.js):
// on the real site through the site's service, which runs here for real on a
// database in memory, and in a preview as a board kept in the page.
import assert from "node:assert/strict";
import test from "node:test";
import { API } from "../js/common/api.js";
import { BoardError, TEXT_MAX, openBoard } from "../js/said/board.js";
import { TEXT_MAX as SERVICE_TEXT_MAX } from "../api/src/said.js";
import { fakeService } from "./helpers/service.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const live = () => {
  const service = fakeService();
  return { service, board: openBoard({ fetch: service.fetch, live: true }), now: () => service.now };
};
const FIELDS = ["branches", "depth", "downvotes", "id", "parentId", "replies", "score", "text", "timestamp", "upvotes"];

// Each comes with the clock that dates what is said there: the service's own, which these tests set, or the page's.
for (const [where, make] of [
  ["on the site", live],
  ["in a preview", () => ({ board: openBoard({ live: false }), now: () => Date.now() })],
]) {
  test(`${where}: saying, replying, voting and reading back`, async () => {
    const { board, now } = make();
    assert.deepEqual(await board.list(), { posts: [], next: null });
    const a = await board.post("  First.  ");
    assert.deepEqual(Object.keys(a).sort(), FIELDS);
    assert.deepEqual({ ...a, id: "", timestamp: 0 }, { id: "", text: "First.", parentId: null, upvotes: 0, downvotes: 0, score: 0, replies: 0, depth: 0, branches: 0, timestamp: 0 });
    assert.ok(Math.abs(a.timestamp - now()) < 5 * 864e5, "a time in milliseconds");
    const b = await board.post("Reply.", a.id);
    const c = await board.post("Reply to the reply.", b.id);
    await board.post("Another reply.", a.id);
    assert.deepEqual([b.parentId, b.depth, c.depth], [a.id, 1, 2]);

    const thread = await board.thread(a.id);
    assert.deepEqual([thread.post.replies, thread.post.branches], [2, 1], "two replies, one of which has a reply of its own");
    assert.deepEqual(thread.replies.map((post) => post.text), ["Reply.", "Another reply."]);
    assert.deepEqual((await board.thread(a.id, { replies: "latest", limit: 1 })).replies.map((post) => post.text), ["Another reply."]);
    const deep = await board.thread(c.id);
    assert.deepEqual(deep.ancestors.map((post) => post.text), ["First.", "Reply."], "from the first statement down");
    assert.deepEqual(deep.replies, []);
    assert.equal(await board.thread("nobody-home"), null);

    assert.deepEqual([(await board.vote(a.id, null, "upvote")).score, (await board.vote(a.id, "upvote", "downvote")).score], [1, -1]);
    assert.deepEqual((await board.vote(a.id, "downvote", null)).downvotes, 0);
    assert.equal((await board.vote(c.id, null, "upvote")).upvotes, 1);

    assert.deepEqual((await board.list()).posts.map((post) => post.text), ["Another reply.", "Reply to the reply.", "Reply.", "First."]);
    assert.equal((await board.list({ order: "top" })).posts[0].id, c.id);
    const page = await board.list({ limit: 3 });
    assert.equal(page.posts.length, 3);
    assert.deepEqual((await board.list({ limit: 3, after: page.next })).posts.map((post) => post.text), ["First."]);

    for (const [attempt, code] of [
      [() => board.post("   "), "invalid"],
      [() => board.post("x".repeat(TEXT_MAX + 1)), "invalid"],
      [() => board.post("Reply.", "nobody-home"), "not_found"],
      [() => board.vote("nobody-home", null, "upvote"), "not_found"],
      [() => board.vote(a.id, "upvote", "upvote"), "invalid"],
    ]) {
      await assert.rejects(attempt, (error) => error instanceof BoardError && error.code === code && /\.$/.test(error.message), code);
    }
    assert.equal((await board.list()).posts.length, 4);
  });
}

test("the page and the service hold a statement to the same length", () => {
  assert.equal(TEXT_MAX, SERVICE_TEXT_MAX);
});

test("a preview never reaches the service, and its board starts empty every time", async () => {
  const service = fakeService();
  const board = openBoard({ fetch: service.fetch, live: false });
  assert.equal(board.live, false);
  await board.post("Only here.");
  assert.equal(service.calls.length, 0);
  assert.deepEqual((await openBoard({ live: false }).list()).posts, []);
  assert.equal(openBoard().live, false, "outside a browser on whatthe.ai, it is a preview");
});

test("on the site every request goes to the service, and only what was asked for", async () => {
  const { service, board } = live();
  const seen = [];
  const watched = openBoard({ fetch: (url, init) => (seen.push(String(url)), service.fetch(url, init)), live: true });
  const post = await watched.post("Hello.");
  await watched.list({ order: "top", limit: 5 });
  await watched.thread(post.id, { limit: 0 });
  await watched.vote(post.id, null, "upvote");
  assert.deepEqual(seen, [`${API}/v1/said`, `${API}/v1/said?order=top&limit=5`, `${API}/v1/said/${post.id}?replies=oldest&limit=0`, `${API}/v1/said/${post.id}/vote`]);
  assert.equal(board.live, true);
});

test("trouble is told in a sentence a page can show", async () => {
  const { service, board } = live();
  service.offline = true;
  await assert.rejects(board.list(), { name: "BoardError", code: "offline", message: /could not be reached/ });
  const answering = (status, body) => openBoard({ fetch: async () => new Response(body, { status }), live: true });
  await assert.rejects(answering(429, '{"error":{"code":"rate_limited","message":"Too many requests."}}').post("x"), { code: "rate_limited", message: /a lot at once/ });
  await assert.rejects(answering(503, '{"error":{"code":"unavailable","message":"x"}}').list(), { code: "unavailable", message: /resting/ });
  await assert.rejects(answering(400, '{"error":{"code":"invalid","message":"Keep it to 420 characters."}}').post("x"), { code: "invalid", message: "Keep it to 420 characters." });
  await assert.rejects(answering(500, "<html>").list(), { code: "HTTP_500", message: /could not be reached/ });
});

test("watching: what is on the page follows the board, and stops asking when nobody looks", async () => {
  const { service, board } = live();
  const seen = [];
  const reads = () => service.calls.filter((call) => call.method === "GET").length;
  const stop = board.watch(() => board.list(), (page) => seen.push(page.posts.map((post) => post.text)), () => seen.push("failed"), { every: 20, slowest: 80 });
  await sleep(10);
  assert.deepEqual(seen, [[]], "at once");
  // Something this page writes shows without waiting for the next look.
  await board.post("One.");
  await sleep(10);
  assert.deepEqual(seen, [[], ["One."]]);
  // Something someone else writes shows at the next look.
  service.said.seed({ id: "elsewhere", text: "Two." });
  await sleep(45);
  assert.deepEqual(seen.at(-1), ["Two.", "One."]);
  // Nothing new is not drawn again, and is asked for less and less often.
  const drawn = seen.length;
  const before = reads();
  await sleep(300);
  assert.equal(seen.length, drawn);
  assert.ok(reads() - before >= 3 && reads() - before <= 9, `asked ${reads() - before} times in 300 ms: slower than every 20 ms, never slower than every 80`);
  stop();
  const after = reads();
  await board.post("Three.");
  await sleep(120);
  assert.equal(reads(), after, "stopped means stopped");
});

test("watching: a board that stops answering is reported once, and picked up again by itself", async () => {
  const { service, board } = live();
  const seen = [];
  service.offline = true;
  const stop = board.watch(() => board.list(), (page) => seen.push(page.posts.length), (error) => seen.push(error.code), { every: 15, slowest: 30 });
  await sleep(110);
  assert.deepEqual(seen, ["offline"], "said once, however long it lasts");
  service.offline = false;
  await sleep(60);
  assert.deepEqual(seen, ["offline", 0], "and heard again as soon as it answers, even with nothing new");
  service.offline = true;
  await sleep(80);
  service.offline = false;
  await sleep(60);
  assert.deepEqual(seen, ["offline", 0, "offline", 0]);
  stop();
});

test("watching: something written while the board is being read is read once more, not missed", async () => {
  const { service, board } = live();
  let release;
  const slow = openBoard({
    fetch: async (url, init) => {
      const answer = await service.fetch(url, init);
      if (!init?.body && release === undefined) await new Promise((resolve) => (release = resolve)); // the first read is slow
      return answer;
    },
    live: true,
  });
  const seen = [];
  const stop = slow.watch(() => slow.list(), (page) => seen.push(page.posts.length), undefined, { every: 5000 });
  await sleep(10);
  await slow.post("Written during the first read."); // the read above was answered before this existed
  release();
  await sleep(30);
  assert.deepEqual(seen, [0, 1]);
  stop();
  assert.equal(board.live, true);
});

test("watching pauses while the page is in the background and looks at once when it is back", async () => {
  const listeners = new Set();
  globalThis.document = { hidden: false, addEventListener: (type, fn) => listeners.add(fn), removeEventListener: (type, fn) => listeners.delete(fn) };
  try {
    const { service, board } = live();
    const reads = () => service.calls.filter((call) => call.method === "GET").length;
    const seen = [];
    const stop = board.watch(() => board.list(), (page) => seen.push(page.posts.length), undefined, { every: 15, slowest: 15 });
    await sleep(40);
    document.hidden = true;
    for (const fn of listeners) fn();
    await sleep(20);
    const quiet = reads();
    service.said.seed({ id: "meanwhile", text: "While you were away." });
    await sleep(80);
    assert.equal(reads(), quiet, "nothing is asked while nobody can see it");
    document.hidden = false;
    for (const fn of listeners) fn();
    await sleep(10);
    assert.deepEqual(seen, [0, 1], "back: one look, straight away");
    stop();
    assert.equal(listeners.size, 0, "and nothing is left listening");
  } finally {
    delete globalThis.document;
  }
});

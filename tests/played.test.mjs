// What gets played: the counts the homepage, the guides and the model
// comparison show. The pages are read as they are generated, and the counts
// come from the service's real code.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BOARDS } from "../js/rankings/boards.js";
import { ENOUGH, KEEP_MS, ahead, counted, plays, readPlays, sinceNote } from "../js/played.js";
import { fakeService, fakeStorage } from "./helpers/service.mjs";

const page = (name) => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), "utf8");
const FAMILIES = ["claude", "gpt", "gemini", "grok"];
/** The editions a page marks for counting: [board, family]. */
const marked = (html) => [...html.matchAll(/data-board="([^"]+)" data-family="([^"]+)"/g)].map(([, board, family]) => [board, family]);

test("a count reads as a number of plays", () => {
  assert.deepEqual([1, 2, 999, 1204, 1234567].map(plays), ["1 play", "2 plays", "999 plays", "1,204 plays", "1,234,567 plays"]);
});

test("since when the games are counted is said briefly, with the year once it is not this year", () => {
  const since = Date.parse("2026-11-29T13:40:00Z");
  assert.equal(sinceNote(since, Date.parse("2026-11-30T08:00:00Z")), "since Nov 29");
  assert.equal(sinceNote(since, Date.parse("2027-01-02T08:00:00Z")), "since Nov 29, 2026");
  assert.equal(sinceNote(Date.parse("2026-12-31T23:30:00Z"), Date.parse("2027-01-01T00:10:00Z")), "since Dec 31, 2026", "the day is the day in UTC, like the service's");
  assert.equal(sinceNote(null), "");
});

test("one is ahead only when it leads alone and enough games were played", () => {
  assert.equal(ahead([["a", 6], ["b", 4]]), "a");
  assert.equal(ahead([["a", 5], ["b", 4]]), null, `fewer than ${ENOUGH} games say nothing yet`);
  assert.equal(ahead([["a", 50], ["b", 50], ["c", 1]]), null, "two in front together");
  assert.equal(ahead([["a", 0], ["b", 0]]), null);
  assert.equal(ahead([]), null);
  assert.equal(ahead([["only", ENOUGH]]), "only");
});

test("what is not a count is left out of an answer", () => {
  const answer = counted({ boards: { a: 3, b: 0, c: -2, d: "7", e: 1.5, f: null, g: 12 }, since: 1795000000000, extra: true });
  assert.deepEqual(answer, { boards: { a: 3, g: 12 }, since: 1795000000000, uncounted: [] });
  assert.deepEqual(counted(null), { boards: {}, since: null, uncounted: [] });
  assert.deepEqual(counted({ boards: [], since: "yesterday", uncounted: ["x/y", 7, null] }), { boards: {}, since: null, uncounted: ["x/y"] });
});

test("the counts are read from the service, and a tab asks again only after five minutes", async () => {
  const service = fakeService();
  await service.call("POST", "/v1/rankings/kenai/grokbot", { id: "one", name: "Mira", score: 5 });
  const storage = fakeStorage();
  const now = service.now;
  const first = await readPlays({ storage, now, fetch: service.fetch });
  assert.deepEqual(first.boards, { "kenai/grokbot": 1 });
  assert.equal(first.since, service.rows("kenai/grokbot")[0].at);

  await service.call("POST", "/v1/rankings/kenai/grokbot", { id: "two", name: "Mira", score: 6 });
  const asked = () => service.calls.filter((call) => call.path === "/v1/plays").length;
  assert.deepEqual((await readPlays({ storage, now: now + KEEP_MS - 1, fetch: service.fetch })).boards, { "kenai/grokbot": 1 }, "still this tab's copy");
  assert.equal(asked(), 1);
  assert.deepEqual((await readPlays({ storage, now: now + KEEP_MS, fetch: service.fetch })).boards, { "kenai/grokbot": 2 }, "asked again");
  assert.equal(asked(), 2);
});

test("without storage, or with nonsense in it, the counts are simply asked for", async () => {
  const service = fakeService();
  await service.call("POST", "/v1/rankings/kenai/grokbot", { id: "one", name: "Mira", score: 5 });
  for (const storage of [null, fakeStorage({ blocked: true })]) assert.deepEqual((await readPlays({ storage, fetch: service.fetch })).boards, { "kenai/grokbot": 1 });
  const odd = fakeStorage();
  odd.setItem("whattheai.plays", "{not json");
  assert.deepEqual((await readPlays({ storage: odd, fetch: service.fetch })).boards, { "kenai/grokbot": 1 });
  const future = fakeStorage();
  future.setItem("whattheai.plays", JSON.stringify({ at: service.now + 9e9, boards: { "kenai/grokbot": 99 }, since: 1 }));
  assert.deepEqual((await readPlays({ storage: future, now: service.now, fetch: service.fetch })).boards, { "kenai/grokbot": 1 }, "a copy from the future is not believed");
});

test("a service that cannot answer is the caller's to handle, and nothing is kept", async () => {
  const service = fakeService();
  service.offline = true;
  const storage = fakeStorage();
  await assert.rejects(readPlays({ storage, fetch: service.fetch }), { name: "ApiError", code: "offline" });
  assert.equal(storage.getItem("whattheai.plays"), null);
});

test("the homepage marks every edition that has rankings, once, with its board and model family", () => {
  const home = page("index.html");
  const editions = marked(home);
  assert.deepEqual(editions.map(([board]) => board).sort(), Object.keys(BOARDS).sort());
  for (const [board, family] of editions) assert.ok(FAMILIES.includes(family), `${board}: ${family}`);
  const cards = home.split('<article class="game-item"').slice(1);
  assert.equal(cards.length, 11);
  for (const card of cards) {
    assert.equal(card.includes("data-played"), card.includes("data-board"), "a game with rankings has a line for its plays, an app has none");
    assert.match(card, /^ data-game-id="\d+" data-lineup /, "a game is a line-up: its versions are counted together");
    const takes = card.split("</article>")[0].split('<li class="take"').slice(1);
    for (const take of takes) assert.equal(take.includes("data-count"), take.includes("data-board"), "a version with rankings has room for its count, another has none");
  }
  assert.match(home, /<li data-total-plays><strong><\/strong> games played<span data-since-note><\/span><\/li>/, "the sum of all of it, and since when");
  assert.deepEqual([...home.matchAll(/<span class="plays" data-family-plays="([a-z]+)">/g)].map(([, family]) => family), FAMILIES);
});

test("the model comparison marks the same editions, and has a total for every model family", () => {
  const models = page("models.html");
  assert.deepEqual(marked(models).sort(), marked(page("index.html")).sort());
  assert.deepEqual([...models.matchAll(/<td data-family-plays="([a-z]+)"[^>]*>/g)].map(([, family]) => family), FAMILIES);
  assert.equal((models.match(/<div class="ed counted">/g) ?? []).length, Object.keys(BOARDS).length);
  assert.match(models, /<tfoot data-played hidden[^>]*>/);
  assert.match(models, /<p class="note" data-played hidden>[^<]*<time data-since><\/time>[^<]*<span data-uncounted hidden><\/span><\/p>/);
});

test("a guide counts the versions of its game, and an app's guide counts nothing", () => {
  const guide = page("games/cosmic_dodge/index.html");
  const editions = marked(guide).map(([board]) => board);
  assert.deepEqual(editions.sort(), Object.keys(BOARDS).filter((board) => board.startsWith("cosmic_dodge/")).sort());
  assert.match(guide, /<section id="versions"[^>]* data-lineup>/);
  assert.equal((guide.match(/<p class="count" data-count><\/p>/g) ?? []).length, editions.length);
  assert.match(guide, /<dt>Finished games<\/dt><dd><span data-total-plays>–<\/span><span data-since-note><\/span><\/dd>/);
  const app = page("apps/yes_i_said_it/index.html");
  assert.equal(marked(app).length, 0);
  assert.doesNotMatch(app, /data-total-plays|data-count/);
});

test("only the pages that show the counts load the script for them", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const loads = ["index.html", "models.html", "about.html", "404.html", "games/cosmic_dodge/index.html", "games/kenai/index.html", "apps/yes_i_said_it/index.html", "apps/agi_barometer/index.html"].filter((name) =>
    readFileSync(root + name, "utf8").includes('<script type="module" src="/js/played.js?v=2"></script>'),
  );
  assert.deepEqual(loads, ["index.html", "models.html", "games/cosmic_dodge/index.html", "games/kenai/index.html"]);
});

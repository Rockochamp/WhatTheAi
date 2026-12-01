// What all visitors did and picked, on the site's own pages: last week's
// champions on the homepage, "which one did it best" on a guide, the versions
// asked for in the comparison (js/crowd.js), what a page tells the service
// to count (js/common/count.js) and the page that shows those counts
// (js/numbers.js). The pages are read as they are generated, and the service
// is its real code.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PICKS_ENOUGH, asked, champion, leader, picked, weekSpan } from "../js/crowd.js";
import { addUp, share } from "../js/numbers.js";
import { PHONE, count, screenOf, visitOf } from "../js/common/count.js";
import { EDITIONS, FAMILIES } from "../js/common/editions.js";
import { ANONYMOUS } from "../js/rankings/names.js";
import { BOARDS } from "../js/rankings/boards.js";
import { polls } from "../api/src/votes.js";
import { fakeService } from "./helpers/service.mjs";
import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name.replace(/^\//, ""), "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const all = catalog.flatMap((game) => game.versions.map((version) => ({ game, version })));
/** An edition's short name, as the generator writes it: its board, or the two folders of its address. */
const keyOf = (version) => version.board ?? version.path.split("/").filter(Boolean).slice(-3, -1).join("/");
const POLLS = polls();

/* ------------------------------------------------- last week's champions */

test("a week reads as its first and last day", () => {
  assert.equal(weekSpan("2026-11-23"), "23 to 29 November");
  assert.equal(weekSpan("2026-11-30"), "30 November to 6 December");
  assert.equal(weekSpan("2026-12-28"), "28 December to 3 January");
  assert.equal(weekSpan(undefined), "");
  assert.equal(weekSpan("soon"), "");
});

test("a champion is a name and a result in the board's own words", () => {
  const row = { name: "Mira", score: 12840.7, at: 1 };
  assert.deepEqual(champion("cosmic_dodge/gpt6_astra", row, SITE_BLOCKLIST), { name: "Mira", result: "12,840" });
  assert.deepEqual(champion("cosmic_dodge/gemini_3_5_flash", { ...row, score: 14 }, SITE_BLOCKLIST), { name: "Mira", result: "level 14" });
  assert.deepEqual(champion("steve_jobs_hammurabi/gpt6_astra", { ...row, score: 3120 }, SITE_BLOCKLIST), { name: "Mira", result: "3,120 people" });
  assert.deepEqual(champion("banana_survivors/gemini_3_pro", { ...row, score: 250 }, SITE_BLOCKLIST), { name: "Mira", result: "250 kills" });
});

test("a board whose number would say nothing has no champion on the homepage", () => {
  const row = { name: "Mira", score: 40 };
  assert.equal(BOARDS["leo_smash_race/sol"].order, "order", "this board is sorted by a number made up for sorting");
  assert.equal(champion("leo_smash_race/sol", row, SITE_BLOCKLIST), null);
  assert.equal(champion("no/such_board", row, SITE_BLOCKLIST), null);
  assert.equal(champion("cosmic_dodge/gpt6_astra", undefined, SITE_BLOCKLIST), null, "nobody played last week");
  for (const score of [NaN, -1, "12", null]) assert.equal(champion("cosmic_dodge/gpt6_astra", { name: "Mira", score }, SITE_BLOCKLIST), null);
});

test("a name the site would not show reads Anonymous, and without the list of words no name is shown at all", () => {
  const rude = SITE_BLOCKLIST.find((word) => /^[a-z]{4,8}$/.test(word));
  assert.ok(rude, "the site's list has a plain word to try");
  const board = "cosmic_dodge/gpt6_astra";
  assert.equal(champion(board, { name: rude, score: 5 }, SITE_BLOCKLIST).name, ANONYMOUS);
  assert.equal(champion(board, { name: "   ", score: 5 }, SITE_BLOCKLIST).name, ANONYMOUS);
  assert.equal(champion(board, { name: null, score: 5 }, SITE_BLOCKLIST).name, ANONYMOUS);
  assert.equal(champion(board, { name: "Mira", score: 5 }, undefined), null, "the list did not load: better no champions than an unchecked name");
});

test("the homepage leaves room for the champions and loads the list of words before the script that shows names", () => {
  const home = page("index.html");
  const [, section] = home.match(/<section class="champions" id="champions"[^>]* data-champions hidden>([\s\S]*?)<\/section>/) ?? [];
  assert.ok(section, "the section is there, and hidden until there is a champion");
  assert.match(section, /<span data-week>[^<]+<\/span>/);
  assert.match(section, /<ol class="champs"><\/ol>/);
  const list = home.indexOf('<script defer src="/js/common/blocklist.js"></script>');
  const crowd = home.search(/<script type="module" src="\/js\/crowd\.js\?v=\d+"><\/script>/);
  assert.ok(list > 0 && crowd > list, "blocklist.js stands before crowd.js");
  // A champion's line leads to the version it was won on: every board the service names has its tile.
  const tiles = new Set([...home.matchAll(/<a href="[^"]+"[^>]* data-board="([^"]+)"/g)].map(([, board]) => board));
  for (const { version } of all) if (version.board) assert.ok(tiles.has(version.board), `${version.board} has a tile on the homepage`);
});

test("last week's champions travel from the service to the words of the homepage", async () => {
  const service = fakeService();
  service.now = Date.parse("2026-11-25T12:00:00Z");
  for (const [board, name, score] of [
    ["cosmic_dodge/gpt6_astra", "Mira", 900],
    ["cosmic_dodge/gpt6_astra", "Nebu", 1400],
    ["cosmic_dodge/gemini_3_5_flash", "Peel", 9],
  ]) {
    const { status } = await service.call("POST", `/v1/rankings/${board}`, { id: `${name}-${score}`.padEnd(16, "0"), name, score, data: board.endsWith("flash") ? { level: score } : {} });
    assert.ok(status === 201 || status === 200, `${board} took ${name}'s result (${status})`);
  }
  service.now = Date.parse("2026-12-01T09:00:00Z");
  const { body } = await service.call("GET", "/v1/champions");
  assert.equal(body.week, "2026-11-23");
  assert.equal(weekSpan(body.week), "23 to 29 November");
  assert.deepEqual(champion("cosmic_dodge/gpt6_astra", body.boards["cosmic_dodge/gpt6_astra"], SITE_BLOCKLIST), { name: "Nebu", result: "1,400" });
  assert.deepEqual(champion("cosmic_dodge/gemini_3_5_flash", body.boards["cosmic_dodge/gemini_3_5_flash"], SITE_BLOCKLIST), { name: "Peel", result: "level 9" });
  assert.equal(champion("kenai/grokbot", body.boards["kenai/grokbot"], SITE_BLOCKLIST), null, "a board nobody played has no champion");
});

/* -------------------------------------------- which version did it best */

test("picks are counted in words, and a version is the players' pick only when it leads alone with enough picks", () => {
  assert.deepEqual([1, 2, 1204].map(picked), ["Picked by 1 player", "Picked by 2 players", "Picked by 1,204 players"]);
  assert.equal(leader({ a: 3, b: 2 }), "a");
  assert.equal(leader({ a: 3, b: 1 }), null, `fewer than ${PICKS_ENOUGH} picks say nothing yet`);
  assert.equal(leader({ a: 4, b: 4, c: 1 }), null, "two in front together");
  assert.equal(leader({ only: PICKS_ENOUGH }), "only");
  assert.equal(leader({}), null);
  assert.equal(leader(undefined), null);
});

test("every guide to a title with more than one version has its poll, and each version there is one of the poll's choices", () => {
  for (const game of catalog) {
    const guide = page(game.hub);
    const rows = [...guide.matchAll(/<a href="([^"]+)"[^>]* data-edition="([^"]+)">/g)].map(([, href, edition]) => [href, edition]);
    assert.deepEqual(rows, game.versions.map((version) => [version.path, keyOf(version)]), `${game.name}: every version is marked with its short name`);
    assert.equal((guide.match(/<p class="picks" data-picks><\/p>/g) ?? []).length, game.versions.length, `${game.name}: each version has room for its picks`);
    const [, poll] = guide.match(/<div class="pick" id="pick" data-poll="([^"]+)" hidden>/) ?? [];
    if (game.versions.length < 2) {
      assert.equal(poll, undefined, `${game.name} has one version: there is nothing to pick`);
      continue;
    }
    assert.ok(poll && Object.hasOwn(POLLS, poll), `${game.name}: the guide's poll (${poll}) is one the service has`);
    assert.deepEqual([...POLLS[poll]].sort(), game.versions.map(keyOf).sort(), `${game.name}: the service takes a pick for exactly these versions`);
    assert.match(guide, /data-choices><\/p><p class="pick-note" data-pick-note role="status"><\/p>/, "what was picked is said where a screen reader hears it");
    assert.match(guide, /<script type="module" src="\/js\/crowd\.js\?v=\d+"><\/script>/);
  }
});

test("an edition knows its own short name and where its title's poll is, so the site's sign can ask once two versions were played", () => {
  for (const { game, version } of all) {
    const [, json] = page(version.path).match(/<script type="application\/json" id="whattheai-edition">([^<]+)<\/script>/) ?? [];
    assert.ok(json, `${version.path} carries its note`);
    const note = JSON.parse(json);
    assert.deepEqual(note.versions.map((entry) => entry.key), game.versions.map(keyOf), version.path);
    assert.ok(Object.hasOwn(EDITIONS, note.versions.find((entry) => entry.path === note.here).key), `${version.path}: the service counts for it`);
    if (game.versions.length > 1) assert.ok(Object.hasOwn(POLLS, note.poll), `${version.path}: ${note.poll}`);
    else assert.equal(note.poll, undefined);
  }
});

/* ------------------------------------------ versions nobody built yet */

test("wishes are counted in words", () => {
  assert.deepEqual([1, 2, 3400].map(asked), ["1 visitor asked", "2 visitors asked", "3,400 visitors asked"]);
});

test("every empty cell of the comparison can be asked for, and the service takes exactly those wishes", () => {
  const models = page("models.html");
  const buttons = [...models.matchAll(/<button class="wish" type="button" data-wish="([^"]+)" aria-label="([^"]+)" aria-pressed="false" hidden><span>Ask for it<\/span><\/button><span class="wished" data-wished><\/span>/g)];
  assert.deepEqual(buttons.map(([, wish]) => wish).sort(), [...POLLS.next].sort());
  assert.ok(buttons.length > 0, "there is something left to build");
  for (const [, wish, label] of buttons) {
    const [title, family] = wish.split("/");
    const game = catalog.find((entry) => keyOf(entry.versions[0]).split("/")[0] === title);
    assert.ok(game && FAMILIES.includes(family), wish);
    assert.ok(label.startsWith(`Ask for ${game.name.replace(/&/g, "&amp;")} by `), `${wish}: a button says which game and which model (${label})`);
    assert.ok(!game.versions.some((version) => EDITIONS[keyOf(version)] === family), `${wish}: that family has not built ${game.name}`);
  }
  assert.match(models, /<p data-wish-note hidden>/, "what the buttons are for is said once, and only where they work");
  assert.match(models, /<script type="module" src="\/js\/crowd\.js\?v=\d+"><\/script>/);
});

/* ------------------------------------------------------------- counting */

test("the list of editions the service counts for is the catalogue", () => {
  assert.deepEqual(Object.keys(EDITIONS), all.map(({ version }) => keyOf(version)), "js/common/editions.js is written by scripts/build-guides.py: run it after changing the catalogue");
  for (const { version } of all) assert.ok(FAMILIES.includes(EDITIONS[keyOf(version)]), version.path);
  for (const board of Object.keys(BOARDS)) assert.ok(Object.hasOwn(EDITIONS, board), `${board} is an edition`);
});

test("a visit is counted as a browser's first or as a return, and only when it begins", () => {
  assert.deepEqual(visitOf({ fresh: true, before: null, count: 1 }), ["visit", "new"]);
  assert.deepEqual(visitOf({ fresh: true, before: 1, count: 2 }), ["visit", "back"]);
  assert.equal(visitOf({ fresh: false, before: 1, count: 2 }), false);
});

test("with a visit that begins, a page says whether it is as narrow as a phone's, and nothing more about the screen", () => {
  const asked = [];
  const win = (matches) => ({ matchMedia: (query) => (asked.push(query), { matches }) });
  assert.deepEqual(screenOf({ fresh: true }, win(true)), ["screen", "phone"]);
  assert.deepEqual(screenOf({ fresh: true }, win(false)), ["screen", "wide"]);
  assert.equal(screenOf({ fresh: false }, win(true)), false, "only when the visit begins");
  assert.equal(screenOf({ fresh: true }, {}), false, "a browser that cannot say counts nothing");
  assert.deepEqual([...new Set(asked)], [PHONE]);
  // the stylesheet changes to its narrow layout at the same width
  assert.equal(PHONE, "(max-width: 640px)");
  assert.ok(page("css/site.css").includes("@media (max-width: 640px)"));
  // both kinds of page say it together with the visit
  assert.match(page("js/mine.js"), /count\(\[visitOf\(visit\), screenOf\(visit\)\]\)/);
  assert.match(page("js/sign/sign.js"), /count\(\[visitOf\(visit\), screenOf\(visit\), first && \["open", key\]/);
});

test("a page tells the service what happened in one request, and a copy of the page tells it nothing", async () => {
  const service = fakeService();
  assert.equal(await count([["visit", "new"]], { live: false, fetch: service.fetch }), false);
  assert.equal(await count([false, null, undefined], { live: true, fetch: service.fetch }), false, "nothing happened");
  assert.equal(service.calls.length, 0);

  assert.equal(await count([["visit", "back"], false, ["open", "kenai/grokbot"], undefined], { live: true, fetch: service.fetch }), true);
  assert.deepEqual(service.calls, [{ method: "POST", path: "/v1/counts", body: { counts: [["visit", "back"], ["open", "kenai/grokbot"]] } }]);
  const { body } = await service.call("GET", "/v1/counts");
  assert.deepEqual(body.rows.map(({ what, place, n }) => [what, place, n]), [["open", "kenai/grokbot", 1], ["visit", "back", 1]]);
});

test("counting never gets in a page's way", async () => {
  const service = fakeService({ offline: true });
  assert.equal(await count([["visit", "new"]], { live: true, fetch: service.fetch }), false, "the service cannot be reached");
  assert.equal(await count([["open", "no/such_edition"]], { live: true, fetch: fakeService().fetch }), false, "the service turned it down");
  assert.equal(await count([["visit", "new"]], { live: true, fetch: undefined }), false, "a browser without fetch");
});

/* ------------------------------------------------- the page of numbers */

test("a share is a whole percentage, and nothing where there is nothing to take a share of", () => {
  assert.equal(share(31, 50), "62%");
  assert.equal(share(1, 3), "33%");
  assert.equal(share(0, 12), "0%");
  assert.equal(share(4, 0), "");
});

test("the counts add up day by day and edition by edition, with every day of the span there", () => {
  const { days, editions, total } = addUp({
    from: "2026-11-28",
    to: "2026-12-01",
    rows: [
      { day: "2026-11-28", what: "visit", place: "new", n: 5 },
      { day: "2026-11-28", what: "visit", place: "back", n: 2 },
      { day: "2026-11-28", what: "open", place: "kenai/grokbot", n: 4 },
      { day: "2026-11-28", what: "play", place: "kenai/grokbot", n: 3 },
      { day: "2026-12-01", what: "visit", place: "back", n: 1 },
      { day: "2026-12-01", what: "open", place: "kenai/grokbot", n: 1 },
      { day: "2026-12-01", what: "open", place: "kenai/claude_fable_5_2", n: 1 },
      { day: "2026-12-01", what: "second", place: "kenai/claude_fable_5_2", n: 1 },
      { day: "2026-11-01", what: "visit", place: "new", n: 99 }, // before the span
      { day: "2026-12-01", what: "play", place: "kenai/grokbot", n: 0 },
    ],
  });
  assert.deepEqual(days, [
    { day: "2026-12-01", visits: 1, back: 1, opened: 2, played: 0, second: 1, dares: 0, dared: 0 },
    { day: "2026-11-30", visits: 0, back: 0, opened: 0, played: 0, second: 0, dares: 0, dared: 0 },
    { day: "2026-11-29", visits: 0, back: 0, opened: 0, played: 0, second: 0, dares: 0, dared: 0 },
    { day: "2026-11-28", visits: 7, back: 2, opened: 4, played: 3, second: 0, dares: 0, dared: 0 },
  ]);
  assert.deepEqual(editions, {
    "kenai/grokbot": { opened: 5, played: 3, second: 0 },
    "kenai/claude_fable_5_2": { opened: 1, played: 0, second: 1 },
  });
  assert.deepEqual(total, { visits: 8, back: 3, opened: 6, played: 3, second: 1, dares: 0, dared: 0 });
});

test("the share of phones is taken of the visits whose screen was counted", () => {
  const { total, screens, days } = addUp({
    from: "2026-11-30",
    to: "2026-12-02",
    rows: [
      { day: "2026-11-30", what: "visit", place: "new", n: 40 }, // before screens were counted
      { day: "2026-12-01", what: "visit", place: "new", n: 6 },
      { day: "2026-12-01", what: "visit", place: "back", n: 4 },
      { day: "2026-12-01", what: "screen", place: "phone", n: 7 },
      { day: "2026-12-01", what: "screen", place: "wide", n: 3 },
      { day: "2026-12-02", what: "screen", place: "phone", n: 2 },
      { day: "2026-11-01", what: "screen", place: "phone", n: 50 }, // before the span
    ],
  });
  assert.equal(total.visits, 50);
  assert.deepEqual(screens, { phone: 9, counted: 12 });
  assert.equal(share(screens.phone, screens.counted), "75%");
  assert.ok(days.every((line) => !("phone" in line)), "the days keep their columns");
  assert.deepEqual(addUp({ from: "2026-12-01", to: "2026-12-01", rows: [] }).screens, { phone: 0, counted: 0 });
});

test("the page of numbers lists every edition, and search engines are not sent to it", () => {
  const numbers = page("numbers.html");
  const rows = [...numbers.matchAll(/<tr data-edition="([^"]+)"><th scope="row"><a href="([^"]+)">/g)].map(([, edition, href]) => [edition, href]);
  assert.deepEqual(rows, all.map(({ version }) => [keyOf(version), version.path]));
  assert.match(numbers, /<meta name="robots" content="noindex" \/>/);
  assert.ok(!page("sitemap.xml").includes("numbers.html"), "it is not in the sitemap");
  assert.match(numbers, /<script type="module" src="\/js\/numbers\.js\?v=\d+"><\/script>/);
  for (const name of ["visits", "back", "phone", "opened", "played", "second"]) assert.ok(numbers.includes(`data-total="${name}"`), name);
  assert.match(numbers, /<tbody data-days><\/tbody>/);
});

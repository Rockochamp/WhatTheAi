// What a device remembers about its own visits (js/common/device.js), what the
// homepage and the guides say with it (js/mine.js), and what every edition is
// told about its siblings so that the site's sign can offer them
// (js/sign/sign.js). The pages are read as they are generated.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { VISIT_GAP, createDevice, dayKey, nextVersion, pathOf, readsVersion } from "../js/common/device.js";
import { bestLine, bestToday, streakLine, untilNextDay } from "../js/mine.js";
import { readEdition } from "../js/sign/sign.js";
import { createRankings, createPlayer } from "../js/rankings/rankings.js";
import { BOARDS } from "../js/rankings/boards.js";
import { fakeService, fakeStorage } from "./helpers/service.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name.replace(/^\//, ""), "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const editions = catalog.flatMap((game) => game.versions.map((version) => ({ game, version })));
const MINUTE = 60_000;
const DAY = 864e5;

/** A device with a clock that is moved by hand. */
function device(start = Date.parse("2026-12-01T10:00:00Z"), storage = fakeStorage()) {
  const clock = { at: start };
  return { clock, storage, note: createDevice({ storage, now: () => clock.at }) };
}

/* ---------------------------------------------------------------- visits */

test("pages opened within half an hour are one visit, and the next visit knows when the last one began", () => {
  const { clock, note } = device();
  const first = clock.at;
  assert.deepEqual(note.arrive(), { fresh: true, before: null, count: 1 }, "a first visit has nothing before it");
  clock.at += 10 * MINUTE;
  assert.deepEqual(note.arrive(), { fresh: false, before: null, count: 1 });
  clock.at += VISIT_GAP - MINUTE;
  assert.equal(note.arrive().fresh, false, "half an hour is counted from the last page, not from the first");
  clock.at += VISIT_GAP + MINUTE;
  assert.deepEqual(note.arrive(), { fresh: true, before: first, count: 2 });
  assert.equal(note.before, first);
  const second = clock.at;
  clock.at += 3 * DAY;
  assert.deepEqual(note.arrive(), { fresh: true, before: second, count: 3 });
});

test("a clock that was set back starts a new visit instead of a visit that never ends", () => {
  const { clock, note } = device();
  note.arrive();
  clock.at -= 2 * DAY;
  assert.equal(note.arrive().fresh, true);
});

/* --------------------------------------------------------------- playing */

test("opening an edition is not playing it, and a finished game on its board counts as played", () => {
  const { clock, note, storage } = device();
  const path = "/games/cosmic_dodge/cosmic_dodge_claude_fable_5_2.html";
  note.arrive();
  assert.equal(note.open(path), true, "the first time in a visit says so");
  assert.equal(note.open(path), false);
  assert.equal(note.opened(path), true);
  assert.equal(note.played(path), false);
  assert.equal(note.play(path), true);
  assert.equal(note.play(path), false);
  assert.equal(note.played(path), true);
  note.open("/games/kenai/grokbot/game.html");
  assert.deepEqual(note.visited, [path, "/games/kenai/grokbot/game.html"], "what was opened in this visit, in that order");

  // The next visit starts its own list; what was played stays played.
  clock.at += VISIT_GAP + MINUTE;
  note.arrive();
  assert.deepEqual(note.visited, []);
  assert.equal(note.open(path), true);
  assert.equal(note.play(path), true);
  assert.equal(note.played(path), true);

  // A game finished before the note existed left a record with the rankings.
  const old = "/games/kenai/claude_fable_5_2/game.html";
  storage.setItem("whattheai.rankings.kenai/claude_fable_5_2", JSON.stringify({ records: [{ id: "a", score: 3 }], sent: [] }));
  assert.equal(note.played(old), false);
  assert.equal(note.played(old, "kenai/claude_fable_5_2"), true);
  assert.deepEqual([...note.playedAll({ [old]: "kenai/claude_fable_5_2", "/x": "nobody/played" })].sort(), [path, old].sort());
});

test("the note survives a browser that stores nothing, and one that stored nonsense", () => {
  const blocked = createDevice({ storage: fakeStorage({ blocked: true }) });
  assert.equal(blocked.arrive().fresh, true);
  assert.equal(blocked.play("/a"), true);
  assert.equal(blocked.played("/a"), false, "nothing is remembered, and nothing breaks");
  assert.deepEqual(createDevice({ storage: null }).streak(), { days: 0, today: false });

  const storage = fakeStorage();
  storage.setItem("whattheai.device", '{"v":1,"visit":"yesterday","opened":7,"played":null,"days":["2026-12-01","soon",3]}');
  const note = createDevice({ storage });
  assert.deepEqual(note.days, ["2026-12-01"]);
  assert.equal(note.played("/a"), false);
  assert.equal(note.arrive().count, 1);
});

test("the device remembers what it picked in a poll and which versions it asked for", () => {
  const { note } = device();
  assert.equal(note.pick("best/kenai"), null);
  note.setPick("best/kenai", "kenai/grokbot");
  note.setPick("best/cosmic_dodge", "cosmic_dodge/gpt6_astra");
  assert.equal(note.pick("best/kenai"), "kenai/grokbot");
  note.setPick("best/kenai", null);
  assert.equal(note.pick("best/kenai"), null);
  assert.equal(note.pick("best/cosmic_dodge"), "cosmic_dodge/gpt6_astra");

  note.wish("kenai/gpt");
  note.wish("kenai/gemini");
  note.wish("kenai/gpt");
  assert.deepEqual(note.wishes, ["kenai/gemini", "kenai/gpt"], "asked for once");
  note.wish("kenai/gemini", false);
  assert.deepEqual(note.wishes, ["kenai/gpt"]);

  assert.equal(note.wasAsked("best/kenai"), false);
  note.setAsked("best/kenai");
  note.setAsked("best/kenai");
  assert.equal(note.wasAsked("best/kenai"), true, "an edition asks for a pick once on a device");
  assert.equal(note.wasAsked("best/cosmic_dodge"), false);
});

test("an address is compared as the catalogue spells it", () => {
  assert.equal(pathOf({ pathname: "/games//kenai/grokbot/game.html", search: "?today" }), "/games/kenai/grokbot/game.html");
  assert.equal(pathOf("/apps/agi_barometer/grokbot/game.html"), "/apps/agi_barometer/grokbot/game.html");
  assert.equal(pathOf(null), "");
});

/* ------------------------------------------------------------ daily runs */

test("a streak counts days in a row back from today, and is still alive before today's run", () => {
  const { clock, note } = device(Date.parse("2026-12-01T10:00:00Z"));
  assert.deepEqual(note.streak(), { days: 0, today: false });
  for (const day of ["2026-11-27", "2026-11-29", "2026-11-30"]) note.daily(day);
  assert.deepEqual(note.streak(), { days: 2, today: false }, "yesterday and the day before; the 27th is not connected");
  note.daily();
  note.daily();
  assert.deepEqual(note.streak(), { days: 3, today: true });
  assert.deepEqual(note.days, ["2026-11-27", "2026-11-29", "2026-11-30", "2026-12-01"], "a day is kept once, oldest first");
  clock.at += 2 * DAY;
  assert.deepEqual(note.streak(), { days: 0, today: false }, "a missed day ends it");
  note.daily("tomorrow");
  assert.equal(note.days.length, 4, "only days are kept");
});

test("the day is the day in UTC, like the daily runs themselves", () => {
  assert.equal(dayKey(Date.parse("2026-12-01T23:59:59Z")), "2026-12-01");
  assert.equal(dayKey(Date.parse("2026-12-02T00:00:00Z")), "2026-12-02");
  const spoken = (text) => text.replace(/\u00a0/g, " ");
  assert.equal(spoken(untilNextDay(Date.parse("2026-12-01T15:48:00Z"))), "8 h 12 min");
  assert.equal(spoken(untilNextDay(Date.parse("2026-12-01T23:48:00Z"))), "12 min");
  assert.equal(spoken(untilNextDay(Date.parse("2026-12-01T23:59:50Z"))), "1 min", "never zero minutes");
  assert.ok(!untilNextDay(Date.parse("2026-12-01T15:48:00Z")).includes(" "), "the time is never broken over two lines");
});

test("the sentence under the week names what to do next, and says nothing to someone who never finished a daily run", () => {
  assert.equal(streakLine({ days: 0, today: false }, false), "");
  assert.equal(streakLine({ days: 0, today: false }, true), "Finish one today to start a new streak.");
  assert.equal(streakLine({ days: 1, today: true }, true), "Today’s is done. Come back tomorrow to make it two days in a row.");
  assert.equal(streakLine({ days: 1, today: false }, true), "You played yesterday. Finish one today to make it two days in a row.");
  assert.equal(streakLine({ days: 4, today: true }, true), "4 days in a row.");
  assert.equal(streakLine({ days: 4, today: false }, true), "4 days in a row. Finish one today to keep it going.");
});

test("a finished game is announced to the page once, and a daily run with its day", () => {
  const heard = [];
  const before = globalThis.dispatchEvent;
  globalThis.dispatchEvent = (event) => heard.push([event.type, event.detail]);
  try {
    const storage = fakeStorage();
    const board = BOARDS["cosmic_dodge/claude_fable_5_2"];
    const rankings = createRankings(board, { valid: (r) => Number.isSafeInteger(r.score) }, { storage, fetch: fakeService().fetch, live: false, player: createPlayer({ storage, blocklist: [] }) });
    rankings.finish({ id: "r1", playerName: "Mira", score: 900, level: 3, mode: "endless", day: "" });
    rankings.finish({ id: "r2", playerName: "Mira", score: 400, level: 2, mode: "daily", day: "2026-12-01" });
    assert.deepEqual(heard, [
      ["whattheai:finish", { board: board.id, id: "r1", day: null }],
      ["whattheai:finish", { board: board.id, id: "r2", day: "2026-12-01" }],
    ]);
  } finally {
    globalThis.dispatchEvent = before;
  }
});

/* ------------------------------------------------- what the homepage says */

test("a tile says the visitor's best the way its board counts", () => {
  const boards = {
    points: { id: "points" },
    levels: { id: "levels", order: "level" },
    people: { id: "people", order: "finalPawns" },
    course: { id: "course", parts: ["a", "b"] },
    made: { id: "made", order: "rank" },
  };
  assert.equal(bestLine("points", [{ score: 12480.7 }, { score: 9 }], boards), "Your best 12,480");
  assert.equal(bestLine("levels", [{ level: 6 }], boards), "Your best level 6");
  assert.equal(bestLine("people", [{ finalPawns: 212 }], boards), "Your best 212 people");
  assert.equal(bestLine("points", [], boards), "");
  assert.equal(bestLine("points", [{ score: "many" }], boards), "");
  assert.equal(bestLine("course", [{ score: 5 }], boards), "", "one number says nothing about several courses");
  assert.equal(bestLine("made", [{ rank: 5 }], boards), "", "a made-up ordering number is not a result");
  assert.equal(bestLine("nowhere", [{ score: 5 }], boards), "");
});

test("the best of the day travels to the homepage as a number, without a name", () => {
  const boards = { points: { id: "points" }, levels: { id: "levels", order: "level" } };
  assert.equal(bestToday("points", { rows: [{ name: "Mira", score: 1240 }] }, boards), "Best today: 1,240");
  assert.equal(bestToday("levels", { rows: [{ name: "Mira", score: 7 }] }, boards), "Best today: level 7");
  assert.equal(bestToday("points", { rows: [] }, boards), "Nobody has finished today’s yet. Be the first.");
  assert.equal(bestToday("nowhere", { rows: [{ score: 1 }] }, boards), "");
});

test("the homepage and the guides leave room for what the device knows, on every edition", () => {
  const home = page("index.html");
  const links = new Map([...home.matchAll(/<li class="take"><a href="([^"]+)"([^>]*)>/g)].map(([, href, rest]) => [href, rest]));
  assert.equal(links.size, editions.length);
  for (const { game, version } of editions) {
    const rest = links.get(version.path);
    assert.match(version.added, /^\d{4}-\d{2}-\d{2}$/, `${version.path} says when it was added`);
    assert.ok(rest.includes(`data-added="${version.added}"`), `${version.path} carries the day it was added, for "New"`);
    if (version.board) assert.ok(rest.includes(`data-board="${version.board}"`));
    assert.ok(page(game.hub).includes(`data-added="${version.added}"`), `${game.name}'s guide marks ${version.model} as well`);
  }
  assert.equal([...home.matchAll(/<span class="mine" data-mine><\/span>/g)].length, editions.length, "every tile has a line for the visitor's best");
  const marks = [...home.matchAll(/<i data-mark="([^"]+)"><\/i>/g)].map(([, path]) => path);
  assert.deepEqual(marks, editions.map(({ version }) => version.path), "one mark per edition, in the order of the page");
  assert.match(home, /<p class="progress" data-progress hidden>/, "nothing is said about progress until something was played");
  assert.match(home, /<script type="module" src="\/js\/mine\.js\?v=\d+"><\/script>/);
});

test("the homepage opens the day's shared runs first, each ticket leading straight into today's", () => {
  const home = page("index.html");
  const daily = editions.filter(({ version }) => version.daily);
  assert.ok(daily.length > 0);
  const row = home.split('<section class="today" id="today"')[1]?.split("</section>")[0];
  assert.ok(row, "the row is there");
  assert.ok(home.indexOf('id="today"') < home.indexOf('id="games"'), "it comes before the collection");
  const tickets = [...row.matchAll(/<a class="ticket" href="([^"]+)" data-daily="([^"]+)"/g)];
  assert.deepEqual(tickets.map(([, href, board]) => [href, board]), daily.map(({ version }) => [`${version.path}?today`, version.board]));
  for (const { version } of daily) {
    assert.ok(BOARDS[version.board]?.daily, `${version.board} has a daily run`);
    const folder = version.path.includes("cosmic_dodge") ? "games/cosmic_dodge/claude_fable_5_2/" : version.path.replace(/^\/|game\.html$/g, "");
    assert.match(page(folder + "game.js"), /new URLSearchParams\(location\.search\)\.has\("today"\)/, `${version.path} opens today's run when asked to`);
  }
  assert.match(row, /data-reset/);
  assert.match(row, /<p class="streak" data-streak hidden>/, "the streak shows only to someone who has one");
});

/* ------------------------------------------------ the sign in an edition */

test("every edition is told its siblings, loads the site's sign and names a picture of its own for shared links", () => {
  for (const { game, version } of editions) {
    const html = page(version.path);
    const head = html.split("</head>")[0];
    const note = readEdition({ getElementById: (id) => (id === "whattheai-edition" ? { textContent: head.match(/<script type="application\/json" id="whattheai-edition">([\s\S]*?)<\/script>/)?.[1] } : null) });
    assert.ok(note, `${version.path} carries its note`);
    assert.equal(note.here, version.path);
    assert.equal(note.title, game.name);
    assert.equal(note.hub, game.hub);
    assert.equal(note.color, game.color);
    assert.deepEqual(note.versions.map((v) => [v.model, v.path, v.thumb]), game.versions.map((v) => [v.model, v.path, v.thumb]), "the line-up is the catalogue's, in its order");
    assert.equal([...head.matchAll(/<script type="module" src="\/js\/sign\/sign\.js\?v=\d+"><\/script>/g)].length, 1, `${version.path} loads the sign once`);

    const share = head.match(/<meta property="og:image" content="https:\/\/whatthe\.ai(\/images\/share\/[^"]+\.jpg)" \/>/)?.[1];
    assert.ok(share, `${version.path} names a picture drawn for shared links (node scripts/share-images.cjs)`);
    assert.ok(existsSync(root + share.slice(1)), `${share} is missing`);
    assert.ok(share.endsWith(`/${version.thumb.split("?")[0].split("/").pop().replace(/\.\w+$/, "")}.jpg`), "it is the picture of this edition");
  }
  const shares = editions.map(({ version }) => page(version.path).match(/og:image" content="([^"]+)"/)[1]);
  assert.equal(new Set(shares).size, shares.length, "no two editions show the same picture when shared");
  for (const game of catalog) assert.match(page(game.hub), /og:image" content="https:\/\/whatthe\.ai\/images\/share\/guide-[^"]+\.jpg"/, `${game.name}'s guide has its own`);
});

test("a page that is not an edition has no note, and a note that does not know its own page is not used", () => {
  const doc = (text) => ({ getElementById: () => (text === null ? null : { textContent: text }) });
  assert.equal(readEdition(doc(null)), null);
  assert.equal(readEdition(doc("{")), null);
  assert.equal(readEdition(doc('{"here":"/a","versions":[{"path":"/b"}]}')), null);
  assert.deepEqual(readEdition(doc('{"here":"/a","versions":[{"path":"/a"}]}')), { here: "/a", versions: [{ path: "/a" }] });
});

test("the next version offered is one that was not played yet, in the catalogue's order", () => {
  const versions = ["/a", "/b", "/c", "/d"].map((path) => ({ path }));
  const played = (...paths) => (version) => paths.includes(version.path);
  assert.equal(nextVersion(versions, "/b").path, "/c");
  assert.equal(nextVersion(versions, "/d").path, "/a", "after the last comes the first");
  assert.equal(nextVersion(versions, "/b", played("/c")).path, "/d");
  assert.equal(nextVersion(versions, "/b", played("/c", "/d")).path, "/a");
  assert.equal(nextVersion(versions, "/b", played("/a", "/c", "/d")).path, "/c", "when all were played, simply the next");
  assert.equal(nextVersion(versions, "/nowhere"), null);
  assert.equal(nextVersion([{ path: "/a" }], "/a"), null, "a game with one version offers nothing");
});

test("a version in a language the visitor does not read is offered after the ones they do", () => {
  const versions = [{ path: "/a" }, { path: "/b" }, { path: "/c", lang: "de" }, { path: "/d" }, { path: "/e", lang: "de-CH" }];
  const played = (...paths) => (version) => paths.includes(version.path);
  const english = (version) => readsVersion(version, ["en-GB", "fr"]);
  const german = (version) => readsVersion(version, ["de-CH", "en"]);
  assert.equal(readsVersion({ path: "/a" }, []), true, "English is read by everyone who found the site");
  assert.equal(readsVersion({ path: "/a", lang: "en-US" }, ["ja"]), true);
  assert.equal(readsVersion({ path: "/c", lang: "de" }, ["en-GB", "fr"]), false);
  assert.equal(readsVersion({ path: "/c", lang: "de-CH" }, ["fr", "de"]), true);
  assert.equal(readsVersion({ path: "/c", lang: "de" }), false, "a browser that says nothing is taken to read English");
  assert.equal(nextVersion(versions, "/b", undefined, english).path, "/d", "the German one is passed over");
  assert.equal(nextVersion(versions, "/b", undefined, german).path, "/c", "but not for someone who reads German");
  assert.equal(nextVersion(versions, "/b", played("/d", "/a"), english).path, "/c", "when it is all that is left to play, it is offered");
  assert.equal(nextVersion(versions, "/b", played("/a", "/c", "/d", "/e"), english).path, "/d", "when all were played, the next one they read");
  assert.equal(nextVersion([{ path: "/a" }, { path: "/c", lang: "de" }], "/a", played("/c"), english).path, "/c", "and the only other version is still better than none");
});

test("the editions of a game made for small children load nothing from another site", () => {
  const forChildren = editions.filter(({ game }) => game.audience === "children");
  assert.ok(forChildren.length > 0);
  for (const { version } of forChildren) assert.ok(!page(version.path).includes("cloudflareinsights"), `${version.path} carries the visit counter`);
  for (const { game, version } of editions) {
    if (game.audience !== "children") assert.equal([...page(version.path).matchAll(/static\.cloudflareinsights\.com\/beacon\.min\.js/g)].length, 1, `${version.path} counts its visits once`);
  }
});

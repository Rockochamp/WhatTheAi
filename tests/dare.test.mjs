// A dare, "Beat my 1,240": the link a result is sent as, what an edition
// reads out of such a link, and how a finished game stands against it
// (js/common/dare.js). Results are said in the same words everywhere
// (js/rankings/result.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TARGET_MAX, dareLink, dareOf, dareable, readDare, standing, targetOf } from "../js/common/dare.js";
import { hasOneBest, orderOf, resultOf, sayable } from "../js/rankings/result.js";
import { addUp } from "../js/numbers.js";
import { BOARDS } from "../js/rankings/boards.js";
import { fakeService } from "./helpers/service.mjs";
import { SITE_BLOCKLIST } from "./helpers/blocklist.mjs";

const COSMIC = BOARDS["cosmic_dodge/claude_fable_5_2"]; // has a shared daily run
const ASTRA = BOARDS["cosmic_dodge/gpt6_astra"];
const ORIGIN = "https://whatthe.ai";

/* -------------------------------------------------------------- results */

test("a result is said in its board's own words, and not at all where the number is made up for sorting", () => {
  assert.equal(resultOf(ASTRA, 12840.7), "12,840");
  assert.equal(resultOf(BOARDS["cosmic_dodge/gemini_3_5_flash"], 14), "level 14");
  assert.equal(resultOf(BOARDS["steve_jobs_hammurabi/gpt6_astra"], 3120), "3,120 people");
  assert.equal(resultOf(BOARDS["banana_survivors/gemini_3_pro"], 250), "250 kills");
  assert.equal(resultOf(BOARDS["leo_smash_race/sol"], 40), null);
  for (const value of [NaN, -1, "12", null, undefined]) assert.equal(resultOf(ASTRA, value), null);
  assert.equal(resultOf(undefined, 5), null);
  assert.equal(orderOf(ASTRA), "score");
  assert.equal(orderOf(BOARDS["banana_survivors/gemini_3_pro"]), "kills");
});

test("an edition has one best where it has one board, one row per game and a number that can be said", () => {
  const one = Object.keys(BOARDS).filter((id) => hasOneBest(BOARDS[id]));
  const not = Object.keys(BOARDS).filter((id) => !hasOneBest(BOARDS[id]));
  assert.deepEqual(not.sort(), ["leo_fire_evolution/claude_fable_5_2", "leo_fire_evolution/ember", "leo_smash_race/astra_6_2", "leo_smash_race/sol"]);
  assert.equal(one.length + not.length, Object.keys(BOARDS).length);
  assert.equal(sayable(BOARDS["leo_smash_race/astra_6_2"]), true, "its number can be said, but it has a board per table");
  for (const id of one) assert.equal(dareable(BOARDS[id]), true, id);
  for (const id of not) assert.equal(dareable(BOARDS[id]), false, id);
  assert.equal(dareable(undefined), false);
});

/* ---------------------------------------------------------------- a dare */

test("a result becomes a dare with its number and the name it was played under", () => {
  assert.deepEqual(dareOf(ASTRA, { id: "a", playerName: "Mira", score: 1240.9 }), { target: 1240, by: "Mira", day: null });
  assert.deepEqual(dareOf(ASTRA, { id: "a", playerName: "Anonymous", score: 7 }), { target: 7, by: null, day: null });
  assert.deepEqual(dareOf(ASTRA, { id: "a", score: 0 }), { target: 0, by: null, day: null });
  assert.deepEqual(dareOf(COSMIC, { id: "a", playerName: "Mira", score: 900, day: "2026-12-01" }), { target: 900, by: "Mira", day: "2026-12-01" }, "a shared daily run says which day's it was");
  assert.deepEqual(dareOf(ASTRA, { id: "a", playerName: "Mira", score: 900, day: "2026-12-01" }), { target: 900, by: "Mira", day: null }, "an edition without daily runs has no day");
  assert.equal(dareOf(BOARDS["banana_survivors/gemini_3_pro"], { id: "a", playerName: "Peel", kills: 250, score: 9 }).target, 250, "the number is the one the board is sorted by");
  assert.equal(dareOf(ASTRA, null), null);
  assert.equal(dareOf(ASTRA, { id: "a", score: "12" }), null);
  assert.equal(dareOf(ASTRA, { id: "a", score: TARGET_MAX * 10 }), null);
  assert.equal(dareOf(BOARDS["leo_smash_race/sol"], { id: "a", score: 5, order: 5 }), null);
});

test("a dare travels as the edition's own address, and a daily one opens today's run", () => {
  const path = "/games/cosmic_dodge/cosmic_dodge_gpt6_astra.html";
  assert.equal(dareLink(ORIGIN, path, { target: 1240, by: "Mira", day: null }), `${ORIGIN}${path}?beat=1240&by=Mira`);
  assert.equal(dareLink(ORIGIN, path, { target: 1240, by: null, day: null }), `${ORIGIN}${path}?beat=1240`);
  const daily = dareLink(ORIGIN, "/games/cosmic_dodge/cosmic_dodge_claude_fable_5_2.html", { target: 900, by: "Mira & Tom", day: "2026-12-01" });
  assert.equal(daily, `${ORIGIN}/games/cosmic_dodge/cosmic_dodge_claude_fable_5_2.html?today&beat=900&by=Mira+%26+Tom&day=2026-12-01`);
  assert.equal(new URLSearchParams(new URL(daily).search).has("today"), true, "which is what the daily editions look for");
  // The two editions with a daily run open it for an address that says so.
  for (const file of ["games/cosmic_dodge/claude_fable_5_2/game.js", "games/steve_jobs_hammurabi/claude_fable_5_2/game.js"])
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), /new URLSearchParams\(location\.search\)\.has\("today"\)/, file);
});

test("what was sent is what arrives", () => {
  for (const [board, record] of [
    [ASTRA, { id: "a", playerName: "Mira", score: 1240 }],
    [COSMIC, { id: "b", playerName: "Zoë 🚀", score: 31, day: "2026-12-01" }],
    [BOARDS["kenai/grokbot"], { id: "c", score: 77 }],
  ]) {
    const dare = dareOf(board, record);
    const link = new URL(dareLink(ORIGIN, "/x.html", dare));
    assert.deepEqual(readDare(link.search, board, SITE_BLOCKLIST), dare);
  }
});

test("a dare is read out of an address only when it is a number a board could hold", () => {
  assert.deepEqual(readDare("?beat=1240&by=Mira", ASTRA, SITE_BLOCKLIST), { target: 1240, by: "Mira", day: null });
  assert.deepEqual(readDare("?beat=0", ASTRA, SITE_BLOCKLIST), { target: 0, by: null, day: null });
  for (const search of ["", "?today", "?beat=", "?beat=abc", "?beat=-5", "?beat=12.5", "?beat=1e9", "?beat=99999999999999999", `?beat=${TARGET_MAX * 10}`, "?beat=%3Cscript%3E"])
    assert.equal(readDare(search, ASTRA, SITE_BLOCKLIST), null, search);
  assert.equal(readDare("?beat=5", BOARDS["leo_smash_race/sol"], SITE_BLOCKLIST), null, "an edition without one best takes no dare");
  assert.equal(readDare("?beat=5", undefined, SITE_BLOCKLIST), null, "nor does an edition without a board");
  assert.equal(readDare("?beat=5&day=2026-12-01", ASTRA, SITE_BLOCKLIST).day, null, "a day means something only where there are daily runs");
  assert.equal(readDare("?today&beat=5&day=2026-12-01", COSMIC, SITE_BLOCKLIST).day, "2026-12-01");
  assert.equal(readDare("?today&beat=5&day=tomorrow", COSMIC, SITE_BLOCKLIST).day, null);
});

test("a name in a link is tidied like any other, and shown only once it passed the site's list of words", () => {
  const rude = SITE_BLOCKLIST.find((word) => /^[a-z]{4,8}$/.test(word));
  assert.equal(readDare(`?beat=5&by=${rude}`, ASTRA, SITE_BLOCKLIST).by, null);
  assert.equal(readDare("?beat=5&by=Mira", ASTRA, undefined).by, null, "the list did not load: better no name than an unchecked one");
  assert.equal(readDare("?beat=5&by=Anonymous", ASTRA, SITE_BLOCKLIST).by, null);
  assert.equal(readDare("?beat=5&by=%20%20", ASTRA, SITE_BLOCKLIST).by, null);
  assert.equal(readDare("?beat=5&by=%3Cb%3EMira%3C%2Fb%3E", ASTRA, SITE_BLOCKLIST).by, "bMira/b", "angle brackets never arrive");
  assert.equal(readDare(`?beat=5&by=${"x".repeat(200)}`, ASTRA, SITE_BLOCKLIST).by.length, 16, "and a name is never longer than on a board");
  assert.deepEqual(readDare(`?beat=5&by=${rude}`, ASTRA, SITE_BLOCKLIST), { target: 5, by: null, day: null }, "the dare itself still stands");
});

test("a dare's number is said like a result", () => {
  assert.equal(targetOf(ASTRA, { target: 1240 }), "1,240");
  assert.equal(targetOf(BOARDS["cosmic_dodge/chatgpt_o3_mini_high"], { target: 14 }), "level 14");
});

test("a finished game beats a dare, is level with it or falls short, by the numbers as they are shown", () => {
  const dare = { target: 1240, by: "Mira", day: null };
  assert.equal(standing(ASTRA, dare, { score: 1410 }), "beat");
  assert.equal(standing(ASTRA, dare, { score: 1240 }), "level");
  assert.equal(standing(ASTRA, dare, { score: 1240.9 }), "level", "1,240 against 1,240 is not a win");
  assert.equal(standing(ASTRA, dare, { score: 1241 }), "beat");
  assert.equal(standing(ASTRA, dare, { score: 1070 }), "short");
  assert.equal(standing(ASTRA, dare, { score: 0 }), "short");
  assert.equal(standing(ASTRA, dare, {}), null);
  assert.equal(standing(ASTRA, dare, null), null);
  const kills = BOARDS["banana_survivors/gemini_3_pro"];
  assert.equal(standing(kills, { target: 200 }, { kills: 250, score: 1 }), "beat", "by the number the board is sorted by");
});

test("a dare for today's shared run is only answered by today's shared run", () => {
  const today = "2026-12-01";
  const dare = { target: 900, by: "Mira", day: today };
  assert.equal(standing(COSMIC, dare, { score: 5000 }, today), null, "a free game on another field does not count against it");
  assert.equal(standing(COSMIC, dare, { score: 5000, day: "2026-11-30" }, today), null);
  assert.equal(standing(COSMIC, dare, { score: 950, day: today }, today), "beat");
  assert.equal(standing(COSMIC, dare, { score: 100, day: today }, today), "short");
  // Once that day is over its field is gone, and any game is measured against the number.
  assert.equal(standing(COSMIC, dare, { score: 950 }, "2026-12-02"), "beat");
  assert.equal(standing(COSMIC, dare, { score: 950, day: "2026-12-02" }, "2026-12-02"), "beat");
});

/* ------------------------------------------------------------- counting */

test("the service counts a dare that was sent and an edition opened through one, and the numbers page adds them up", async () => {
  const service = fakeService();
  for (const counts of [[["dare", "kenai/grokbot"]], [["dared", "kenai/grokbot"], ["open", "kenai/grokbot"]], [["dared", "kenai/claude_fable_5_2"]]]) {
    const { status } = await service.call("POST", "/v1/counts", { counts });
    assert.equal(status, 200);
  }
  assert.equal((await service.call("POST", "/v1/counts", { counts: [["dare", "no/such_edition"]] })).status, 400);
  const { body } = await service.call("GET", "/v1/counts");
  const { total, editions, days } = addUp(body);
  assert.deepEqual({ dares: total.dares, dared: total.dared, opened: total.opened }, { dares: 1, dared: 2, opened: 1 });
  assert.deepEqual(editions, { "kenai/grokbot": { opened: 1, played: 0, second: 0 } }, "the table of editions keeps to opened, played and second");
  assert.equal(days[0].dares, 1);
  const numbers = readFileSync(new URL("../numbers.html", import.meta.url), "utf8");
  for (const name of ["dares", "dared"]) assert.ok(numbers.includes(`data-total="${name}"`), name);
});

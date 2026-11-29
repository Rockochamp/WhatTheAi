// The site's shared rankings: names, device records, the shared boards and
// the words a result screen is given. The database is a stand-in kept in memory.
import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanName, nameAllowed, displayName, createPlayer, bindNameField, createRankings, toValue, fromValue,
  toFields, commitBody, queryBody, countBody, isLiveSite, words, dayKey, NAME_MAX, ANONYMOUS,
} from "../js/rankings/rankings.js"; // prettier-ignore
import { BOARDS } from "../js/rankings/boards.js";
import { inkOn } from "../js/rankings/panel.js";
import { fakeFirestore, fakeStorage } from "./helpers/firestore.mjs";

const BLOCK = ["ass", "hell", "ho", "tit", "fuck", "f u c k", "bastard", "nazi"];
const DOCS = "projects/cosmicdodge-5ae20/databases/(default)/documents/";

/** A plain score board, like most editions have. */
function setup({ board = BOARDS["banana_survivors/claude_fable_5_2"], live = true, db = fakeFirestore(), storage = fakeStorage(), rules = {} } = {}) {
  const who = createPlayer({ storage, blocklist: BLOCK });
  const rankings = createRankings(
    board,
    { valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score >= 0, ...rules },
    { storage, fetch: db.fetch, live, player: who },
  );
  return { rankings, db, storage, who, board };
}
const run = (id, score, playerName = "Mira") => ({ id, playerName, score });

/* ---------------------------------------------------------------- names */

test("a name is tidied the same way everywhere", () => {
  assert.equal(cleanName("  Mira   the \n Brave  "), "Mira the Brave");
  assert.equal(cleanName("<b>Tom</b>"), "bTom/b");
  assert.equal(cleanName("a​b‮c﻿d"), "abcd", "invisible and reordering marks are dropped");
  assert.equal(cleanName("x".repeat(40)).length, NAME_MAX);
  assert.equal(cleanName("Seventeen letters"), "Seventeen letter");
  assert.equal(cleanName("abcdefghijklmn 🦊🦊"), "abcdefghijklmn", "an emoji is never cut in half");
  assert.equal(cleanName(null), "");
  assert.equal(cleanName("Vincenzo Rock", 10), "Vincenzo R");
});

test("ordinary names that merely contain a short rude word are allowed", () => {
  for (const name of ["Thomas", "Anthony", "Hope", "Cassie", "Michelle", "Titus", "Scunthorpe", "Vincenz"])
    assert.equal(nameAllowed(name, BLOCK), true, name);
  for (const name of ["ass", "Big Ass", "xx_fuck_xx", "F U C K", "bastard99", "ho"])
    assert.equal(nameAllowed(name, BLOCK), false, name);
});

test("a board never shows an empty or a rude name", () => {
  assert.equal(displayName("", "en"), "Anonymous");
  assert.equal(displayName("Anonymous", "de"), "Anonym");
  assert.equal(displayName("  Mira  ", "en"), "Mira");
});

test("the player has one name for the whole site", () => {
  const storage = fakeStorage();
  const who = createPlayer({ storage, blocklist: BLOCK });
  assert.equal(who.name, "");
  assert.equal(who.recordName, ANONYMOUS);
  const heard = [];
  who.subscribe((name) => heard.push(name));
  assert.deepEqual(who.set("  Mira  "), { ok: true, name: "Mira" });
  assert.equal(storage.getItem("whattheai.player"), "Mira");
  assert.deepEqual(who.set("big ass"), { ok: false, name: "Mira" }, "a refused name changes nothing");
  assert.equal(who.name, "Mira");
  assert.deepEqual(who.set(""), { ok: true, name: "" }, "playing without a name is allowed");
  assert.equal(who.recordName, ANONYMOUS);
  assert.deepEqual(heard, ["Mira", ""]);
  // Another game on the site sees the same name.
  who.set("Mira");
  assert.equal(createPlayer({ storage, blocklist: BLOCK }).name, "Mira");
});

test("a name typed into an edition before is carried over, once", () => {
  const storage = fakeStorage();
  storage.setItem("hammurabi_astra_name", "Nebu");
  storage.setItem("banana_astra_name", JSON.stringify("Peel"));
  assert.equal(createPlayer({ storage, blocklist: BLOCK }).name, "Nebu");
  assert.equal(storage.getItem("whattheai.player"), "Nebu");

  const json = fakeStorage();
  json.setItem("banana_astra_name", JSON.stringify("Peel"));
  assert.equal(createPlayer({ storage: json, blocklist: BLOCK }).name, "Peel");

  const rude = fakeStorage();
  rude.setItem("cd_fable_name", "ass");
  assert.equal(createPlayer({ storage: rude, blocklist: BLOCK }).name, "", "but not one the site would refuse today");
});

test("the name survives a browser that will not store anything", () => {
  const who = createPlayer({ storage: fakeStorage({ blocked: true }), blocklist: BLOCK });
  assert.deepEqual(who.set("Mira"), { ok: true, name: "Mira" });
  assert.equal(who.name, "Mira");
});

/** As much of a text field as the name binding touches. */
function fakeField(value = "", focused = false) {
  const field = {
    value,
    maxLength: 10,
    focused: false,
    listeners: {},
    addEventListener(type, fn) { this.listeners[type] = fn; },
    focus() { this.focused = true; doc.activeElement = this; },
  }; // prettier-ignore
  const doc = { activeElement: focused ? field : null };
  field.ownerDocument = doc;
  return field;
}

test("a game's name field shows the site name and saves what is typed into it", () => {
  const who = createPlayer({ storage: fakeStorage(), blocklist: BLOCK });
  who.set("Mira");
  const field = fakeField();
  const error = { textContent: "" };
  const bound = bindNameField(field, { error, who });
  assert.equal(field.value, "Mira");
  assert.equal(field.maxLength, NAME_MAX, "every game takes a name of the same length");

  field.value = "  Mira   the 2nd ";
  assert.equal(bound.commit(), true);
  assert.equal(field.value, "Mira the 2nd", "the field shows the name as it was kept");
  assert.equal(who.name, "Mira the 2nd");

  field.value = "nazi";
  assert.equal(bound.commit(), false, "a refused name stops the start of a game");
  assert.equal(error.textContent, words("en").nameBlocked);
  assert.equal(field.focused, true);
  assert.equal(who.name, "Mira the 2nd", "and the name stays what it was");
  field.listeners.input();
  assert.equal(error.textContent, "", "typing again clears the message");

  field.value = "";
  assert.equal(bound.commit(), true, "a name is optional");
  assert.equal(who.recordName, ANONYMOUS);
});

test("a name being typed is not overwritten when the rankings load late", () => {
  const who = createPlayer({ storage: fakeStorage(), blocklist: BLOCK });
  who.set("Mira");
  const typing = fakeField("Vinc", true);
  bindNameField(typing, { who });
  assert.equal(typing.value, "Vinc", "the player is in the middle of a word");

  const restored = fakeField("Old name");
  bindNameField(restored, { who });
  assert.equal(restored.value, "Mira", "a value the browser restored gives way to the site name");

  who.set("Nebu");
  assert.equal(restored.value, "Nebu", "a name changed in the panel shows in the field");
  assert.equal(typing.value, "Vinc");
});

/* ------------------------------------------------------------ Firestore */

test("values are written the way the Firebase SDK wrote them", () => {
  assert.deepEqual(toValue(12), { integerValue: "12" });
  assert.deepEqual(toValue(12.5), { doubleValue: 12.5 });
  assert.deepEqual(toValue(0), { integerValue: "0" });
  assert.deepEqual(toValue("a"), { stringValue: "a" });
  assert.deepEqual(toValue(true), { booleanValue: true });
  assert.deepEqual(toValue(null), { nullValue: null });
  assert.deepEqual(toValue({ a: [1, "b"] }), {
    mapValue: { fields: { a: { arrayValue: { values: [{ integerValue: "1" }, { stringValue: "b" }] } } } },
  });
  assert.deepEqual(toFields({ a: 1, b: undefined }), { a: { integerValue: "1" } });
  assert.throws(() => toValue(NaN));
  const round = { n: 3, x: 1.5, s: "t", ok: false, list: [1, 2], deep: { k: "v" }, none: null };
  assert.deepEqual(fromValue(toValue(round)), round);
  assert.equal(fromValue({ timestampValue: "2026-11-28T12:00:01.000Z" }), "2026-11-28T12:00:01.000Z");
});

test("a new row and its play counter travel in one write that cannot be applied twice", () => {
  const body = commitBody({
    collection: "leaderboard_x",
    id: "run-1",
    fields: { playerName: "Mira", score: 7, version: "v" },
    timestamp: true,
    stats: { doc: "stats_x", gameTitle: "x", version: "v" },
  });
  assert.deepEqual(body, {
    writes: [
      {
        update: {
          name: `${DOCS}leaderboard_x/run-1`,
          fields: { playerName: { stringValue: "Mira" }, score: { integerValue: "7" }, version: { stringValue: "v" } },
        },
        currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: "timestamp", setToServerValue: "REQUEST_TIME" }],
      },
      {
        update: { name: `${DOCS}globalStats/stats_x`, fields: { gameTitle: { stringValue: "x" }, version: { stringValue: "v" } } },
        updateMask: { fieldPaths: ["gameTitle", "version"] },
        updateTransforms: [{ fieldPath: "totalGamesPlayed", increment: { integerValue: "1" } }],
      },
    ],
  });
  assert.deepEqual(commitBody({ collection: "c", id: "i", fields: { a: 1 } }), {
    writes: [{ update: { name: `${DOCS}c/i`, fields: { a: { integerValue: "1" } } }, currentDocument: { exists: false } }],
  });
});

test("queries ask for one ordered field, so no board needs a special index", () => {
  assert.deepEqual(queryBody({ collection: "c", order: "score", limit: 40 }), {
    structuredQuery: { from: [{ collectionId: "c" }], limit: 40, orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }] },
  });
  assert.deepEqual(queryBody({ collection: "c", where: ["day", "2026-11-28"], limit: 200 }).structuredQuery.where, {
    fieldFilter: { field: { fieldPath: "day" }, op: "EQUAL", value: { stringValue: "2026-11-28" } },
  });
  const counting = countBody({ collection: "c", order: "score", atLeast: 10 }).structuredAggregationQuery;
  assert.equal(counting.structuredQuery.where.fieldFilter.op, "GREATER_THAN_OR_EQUAL");
  assert.deepEqual(counting.aggregations, [{ alias: "n", count: { upTo: "100000" } }]);
  assert.deepEqual(countBody({ collection: "c", order: "score", atLeast: 10, ceiling: 99 }).structuredAggregationQuery.structuredQuery.where, {
    compositeFilter: {
      op: "AND",
      filters: [
        { fieldFilter: { field: { fieldPath: "score" }, op: "GREATER_THAN_OR_EQUAL", value: { integerValue: "10" } } },
        { fieldFilter: { field: { fieldPath: "score" }, op: "LESS_THAN_OR_EQUAL", value: { integerValue: "99" } } },
      ],
    },
  });
});

test("only the real site talks to the shared boards", () => {
  assert.equal(isLiveSite({ hostname: "whatthe.ai" }), true);
  assert.equal(isLiveSite({ hostname: "www.whatthe.ai" }), true);
  for (const hostname of ["localhost", "127.0.0.1", "whatthe.ai.example.com", "rockochamp.github.io", ""])
    assert.equal(isLiveSite({ hostname }), false, hostname);
  assert.equal(isLiveSite(undefined), false);
});

/* -------------------------------------------------------------- a game */

test("finishing a game keeps it on the device and puts it on the shared board", async () => {
  const { rankings, db, board } = setup();
  db.seed(board.collection, "a", toFields({ id: "a", playerName: "Ada", score: 900 }));
  db.seed(board.collection, "b", toFields({ id: "b", playerName: "Bo", score: 100 }));
  const said = [];
  const result = rankings.finish(run("mine", 500), { onStatus: (message, state) => said.push([state, message]) });
  assert.equal(result.first, true);
  assert.equal(result.persisted, true);
  assert.deepEqual(rankings.device().map((r) => r.id), ["mine"]);
  await result.done;
  assert.deepEqual(said, [
    ["sending", "Sending your result to the rankings…"],
    ["saved", "You are number 2 in the rankings."],
  ]);
  assert.equal(result.place, 2);
  const row = db.rows(board.collection).find((r) => r.id === "mine");
  assert.deepEqual(
    { ...row, timestamp: typeof row.timestamp },
    { id: "mine", playerName: "Mira", score: 500, version: "claude_fable_5_2", timestamp: "string" },
    "the row has the edition's version and a server time, as before",
  );
  assert.deepEqual(db.rows("globalStats"), [
    { id: board.stats.doc, gameTitle: "banana_survivors", version: "claude_fable_5_2", totalGamesPlayed: 1 },
  ]);
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["a", "mine", "b"]);
  assert.equal(await rankings.total(), 1);
});

test("sending the same game twice changes nothing", async () => {
  const { rankings, db, board } = setup();
  await rankings.submit(run("once", 10));
  await rankings.submit(run("once", 10));
  assert.equal(db.rows(board.collection).length, 1);
  assert.equal(db.rows("globalStats")[0].totalGamesPlayed, 1, "and the counter did not move again");
});

test("a preview copy keeps records on the device and never touches the shared board", async () => {
  const { rankings, db } = setup({ live: false });
  const said = [];
  const result = rankings.finish(run("p", 5), { onStatus: (message, state) => said.push([state, message]) });
  await result.done;
  assert.deepEqual(said, [["preview", "Saved on this device. Online rankings work on whatthe.ai."]]);
  assert.equal(db.calls.length, 0);
  await assert.rejects(rankings.top(), { code: "preview" });
  await assert.rejects(rankings.submit(run("p", 5)), { code: "preview" });
  assert.equal(await rankings.total(), null);
  assert.equal(await rankings.placeOf(run("p", 5)), null);
});

test("a result the game could not have produced goes nowhere", async () => {
  const { rankings, db } = setup();
  const said = [];
  const result = rankings.finish({ id: "bad", playerName: "x", score: -4 }, { onStatus: (m, state) => said.push(state) });
  await result.done;
  assert.deepEqual(said, ["invalid"]);
  assert.deepEqual(rankings.device(), []);
  assert.equal(db.calls.length, 0);
  assert.equal(rankings.valid({ id: "no/slash", playerName: "x", score: 1 }), false, "nor one with an unsafe id");
});

test("a game finished offline is kept and sent on the next visit", async () => {
  const db = fakeFirestore({ offline: true });
  const storage = fakeStorage();
  const { rankings, board } = setup({ db, storage });
  const said = [];
  await rankings.finish(run("later", 42), { onStatus: (message, state) => said.push([state, message]) }).done;
  assert.deepEqual(said.at(-1), ["failed", "Could not reach the rankings. Saved on this device."]);
  assert.equal(JSON.parse(storage.getItem("whattheai.rankings.outbox")).length, 1);

  db.offline = false;
  const { rankings: nextVisit } = setup({ db, storage });
  await nextVisit.flush();
  assert.deepEqual(db.rows(board.collection).map((r) => [r.id, r.score]), [["later", 42]]);
  assert.deepEqual(JSON.parse(storage.getItem("whattheai.rankings.outbox")), []);
  await nextVisit.flush();
  assert.equal(db.rows("globalStats")[0].totalGamesPlayed, 1);
});

test("a result the board refuses is not retried forever", async () => {
  const db = fakeFirestore({ deny: (collection, op) => op === "create" && collection.startsWith("leaderboard_") });
  const storage = fakeStorage();
  const { rankings } = setup({ db, storage });
  const said = [];
  await rankings.finish(run("no", 1), { onStatus: (message, state) => said.push([state, message]) }).done;
  assert.deepEqual(said.at(-1), ["refused", "The rankings did not accept this result. Saved on this device."]);
  assert.equal(storage.getItem("whattheai.rankings.outbox"), null);
});

test("every board saves a finished game by itself, and names work one way on all of them", async () => {
  for (const board of Object.values(BOARDS)) assert.equal(board.names, undefined, `${board.id} has no name mechanic of its own`);
  // A board made for small children: nothing has to be pressed for a race to count.
  const { rankings, db, board, who } = setup({ board: BOARDS["leo_smash_race/grokbot"] });
  db.seed(board.collection, "old", toFields({ playerName: "Turbo Leo", score: 9, version: "grokbot" }));
  db.seed(board.collection, "rude", toFields({ playerName: "ass", score: 8, version: "grokbot" }));
  const said = [];
  const result = rankings.finish(run("kid", 3, who.recordName), { onStatus: (message, state) => said.push(state) });
  await result.done;
  assert.deepEqual(said, ["sending", "saved"]);
  assert.equal(db.rows(board.collection).find((row) => row.id === "kid").playerName, "Anonymous", "without a name, as everywhere");
  // A name such a game put on its board before reads as itself; a rude one that was typed is masked.
  globalThis.offensiveWords = BLOCK;
  try {
    const shown = (await rankings.top()).map((record) => displayName(record.playerName, "en"));
    assert.deepEqual(shown, ["Turbo Leo", "Anonymous", "Anonymous"]);
  } finally {
    delete globalThis.offensiveWords;
  }
});

test("a name picked in one game before is offered to the site once, and never replaces a choice", () => {
  const fresh = createPlayer({ storage: fakeStorage(), blocklist: BLOCK });
  assert.equal(fresh.offer("Ember Fox"), true);
  assert.equal(fresh.name, "Ember Fox");
  assert.equal(fresh.offer("Moss Scout"), false, "the player has a name now");
  assert.equal(fresh.name, "Ember Fox");

  const named = fakeStorage();
  named.setItem("whattheai.player", "Mira");
  const mira = createPlayer({ storage: named, blocklist: BLOCK });
  assert.equal(mira.offer("Ember Fox"), false);
  assert.equal(mira.name, "Mira");

  const nameless = fakeStorage();
  const nobody = createPlayer({ storage: nameless, blocklist: BLOCK });
  nobody.set(""); // they said they want no name
  assert.equal(nobody.offer("Ember Fox"), false);
  assert.equal(nobody.name, "");

  const typed = fakeStorage();
  typed.setItem("cd_fable_name", "Nebu"); // a name typed into another edition comes first
  const nebu = createPlayer({ storage: typed, blocklist: BLOCK });
  assert.equal(nebu.offer("Ember Fox"), false);
  assert.equal(nebu.name, "Nebu");

  const picky = createPlayer({ storage: fakeStorage(), blocklist: BLOCK });
  for (const bad of ["", "   ", "Anonymous", "ass", null, undefined]) assert.equal(picky.offer(bad), false, String(bad));
  assert.equal(picky.name, "");

  const blocked = createPlayer({ storage: fakeStorage({ blocked: true }), blocklist: BLOCK });
  assert.equal(blocked.offer("Ember Fox"), true, "for this visit, where nothing can be stored");
  assert.equal(blocked.name, "Ember Fox");
  assert.equal(blocked.offer("Moss Scout"), false);
});

test("a game without a name field gets a button that shows the name and opens the name sheet", () => {
  const { rankings, who } = setup({ rules: { names: ["Turbo Leo", "Sky Hero"] } });
  const heard = {};
  const button = {
    textContent: "",
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(type, fn) { heard[type] = fn; },
    removeEventListener(type, fn) { if (heard[type] === fn) delete heard[type]; },
  }; // prettier-ignore
  let opened = 0;
  const control = rankings.nameButton(button, { onOpen: () => opened++ });
  assert.equal(button.textContent, "Playing as Anonymous");
  assert.equal(button.attributes["aria-label"], "Playing as Anonymous. Change name");
  who.set("Mira");
  assert.equal(button.textContent, "Playing as Mira", "it follows the name wherever it is changed");
  heard.click(); // no page here, so no sheet opens; the game is still told
  assert.equal(opened, 1);
  control.stop();
  who.set("Tom");
  assert.equal(button.textContent, "Playing as Mira");
  assert.equal(heard.click, undefined);

  const german = setup({ rules: { lang: "de" } });
  const knopf = { ...button, attributes: {}, textContent: "" };
  german.who.set("Leo");
  german.rankings.nameButton(knopf);
  assert.equal(knopf.textContent, "Du spielst als Leo");
  assert.equal(knopf.attributes["aria-label"], "Du spielst als Leo. Namen ändern");
});

test("the device keeps the ten best, and a better game is noticed", () => {
  const { rankings, storage } = setup({ live: false });
  for (let i = 1; i <= 12; i++) rankings.finish(run(`r${i}`, i * 10));
  assert.deepEqual(rankings.device().map((r) => r.score), [120, 110, 100, 90, 80, 70, 60, 50, 40, 30]);
  assert.equal(rankings.finish(run("worse", 5)).improved, false);
  const better = rankings.finish(run("better", 999));
  assert.equal(better.improved, true);
  assert.equal(better.first, false);
  assert.equal(JSON.parse(storage.getItem("whattheai.rankings.banana_survivors/claude_fable_5_2")).records.length, 10);
});

test("bests kept in an edition's own shape, and its list of its own rows, are carried over", async () => {
  const board = BOARDS["kenai/grokbot"];
  const storage = fakeStorage();
  storage.setItem("kenai.v2.best", JSON.stringify([{ name: "Ken", age: 81, score: 900, cause: "Old age" }]));
  storage.setItem("kenai.v2.myRanks", JSON.stringify(["row-of-mine", 7, "not/safe"]));
  const db = fakeFirestore();
  db.seed(board.collection, "row-of-mine", toFields({ playerName: "Ken", score: 900, ruleset: 1 }));
  db.seed(board.collection, "someone", toFields({ playerName: "Ada", score: 950, ruleset: 1 }));
  const rankings = createRankings(
    board,
    {
      valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score),
      adopt: (read) => (read("kenai.v2.best") ?? []).map((life, i) => ({ id: `before-${i}`, playerName: life.name, score: life.score, age: life.age })),
    },
    { storage, fetch: db.fetch, live: true, player: createPlayer({ storage, blocklist: BLOCK }) },
  );
  assert.deepEqual(rankings.device().map((r) => [r.id, r.score, r.age]), [["before-0", 900, 81]]);
  const state = JSON.parse(storage.getItem("whattheai.rankings.kenai/grokbot"));
  assert.deepEqual(state.sent, ["row-of-mine"], "the old row is the player's; the adopted best is not sent again");
  assert.equal(db.calls.filter((call) => call.path === ":commit").length, 0);
});

test("records an edition saved before the shared rankings are still there", () => {
  const storage = fakeStorage();
  const board = BOARDS["banana_survivors/claude_fable_5_2"];
  storage.setItem(board.oldKeys[0], JSON.stringify([run("old1", 70), run("old2", 90), { junk: true }]));
  const { rankings } = setup({ storage, live: false });
  assert.deepEqual(rankings.device().map((r) => r.id), ["old2", "old1"]);
  rankings.finish(run("new", 80));
  assert.deepEqual(rankings.device().map((r) => r.id), ["old2", "new", "old1"]);
});

test("records survive a browser that will not store anything, until the tab closes", () => {
  const { rankings } = setup({ storage: fakeStorage({ blocked: true }), live: false });
  const result = rankings.finish(run("a", 1));
  assert.equal(result.persisted, false);
  assert.match(result.message, /blocks storage/);
  rankings.finish(run("b", 2));
  assert.deepEqual(rankings.device().map((r) => r.id), ["b", "a"]);
});

test("rows that are not real results are left off the board", async () => {
  const { rankings, db, board } = setup();
  db.seed(board.collection, "good", toFields({ playerName: "Ada", score: 5 }));
  db.seed(board.collection, "junk", toFields({ playerName: "Eve", score: "999999" }));
  db.seed(board.collection, "worse", { playerName: { integerValue: "1" }, score: { integerValue: "9" } });
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["good"]);
});

test("an impossible score on the board is neither listed nor counted", async () => {
  const { rankings, db, board } = setup({ rules: { ceiling: 1000 } });
  db.seed(board.collection, "real", toFields({ playerName: "Ada", score: 900 }));
  db.seed(board.collection, "absurd", toFields({ playerName: "Eve", score: 99999999 }));
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["real"]);
  assert.equal(await rankings.placeOf(run("me", 500)), 2, "a result not sent yet would stand second");
  const result = rankings.finish(run("mine", 950));
  await result.done;
  assert.equal(result.place, 1);
  assert.equal(rankings.valid(run("too-much", 1001)), false, "and the game cannot record one itself");
});

const seeded = (playerName, score, at) => ({ ...toFields({ playerName, score }), timestamp: { timestampValue: at } });

test("a result is given the place the list shows it at", async () => {
  const { rankings, db, board } = setup();
  db.seed(board.collection, "a", seeded("Ada", 500, "2026-01-01T10:00:00Z"));
  db.seed(board.collection, "b", seeded("Bo", 500, "2026-01-02T10:00:00Z"));
  db.seed(board.collection, "c", seeded("Cy", 100, "2026-01-03T10:00:00Z"));
  const said = [];
  const result = rankings.finish(run("mine", 500), { onStatus: (message) => said.push(message) });
  await result.done;
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["a", "b", "mine", "c"], "equal results: the earlier one first");
  assert.equal(result.place, 3, "third on the list, so third in the result line");
  assert.equal(said.at(-1), "You are number 3 in the rankings.");
});

test("further down than the first page, the place is the number of results at least as good", async () => {
  const { rankings, db, board } = setup();
  for (let i = 0; i < 30; i++) db.seed(board.collection, `high-${i}`, seeded(`H${i}`, 1000 + i, "2026-01-01T10:00:00Z"));
  for (let i = 0; i < 5; i++) db.seed(board.collection, `same-${i}`, seeded(`S${i}`, 40, "2026-01-02T10:00:00Z"));
  db.seed(board.collection, "low", seeded("Low", 3, "2026-01-02T10:00:00Z"));
  const result = rankings.finish(run("mine", 40));
  await result.done;
  assert.equal(result.place, 36, "30 better, 5 equal and earlier, then this one");
  assert.equal(await rankings.placeOf(run("not-sent", 40)), 37, "a result that is not on the board yet would come after it");
  const everything = await rankings.top({ limit: 100 });
  assert.equal(everything.findIndex((r) => r.id === "mine") + 1, 36, "which is where the long list has it");
});

test("one read of a board serves a game's short list, a new result's place and the panel's first page", async () => {
  const { rankings, db, board } = setup();
  for (let i = 0; i < 60; i++) db.seed(board.collection, `r-${i}`, seeded(`P${i}`, 1000 - i, "2026-01-01T10:00:00Z"));
  const reads = () => db.calls.filter((call) => call.path === ":runQuery").length;
  assert.equal((await rankings.top({ limit: 10 })).length, 10);
  assert.equal((await rankings.top({ limit: 25 })).length, 25);
  assert.equal(await rankings.placeOf({ ...run("r-7", 993), id: "r-7" }), 8);
  assert.equal(reads(), 1);
  assert.equal(db.calls.at(-1).body.structuredQuery.limit, 40, "a few rows more than a page, in case some do not pass");
  assert.equal((await rankings.top({ limit: 100 })).length, 60);
  assert.equal(reads(), 2, "the long list is read when it is asked for");
  await rankings.submit(run("new", 5));
  await rankings.top({ limit: 10 });
  assert.equal(reads(), 3, "and a new result is seen at once");
});

test("between equal results the earlier one stands first", async () => {
  const { rankings, db, board } = setup();
  await rankings.submit(run("first", 50, "Early"));
  await rankings.submit(run("second", 50, "Late"));
  assert.deepEqual((await rankings.top()).map((r) => r.playerName), ["Early", "Late"]);
  // The database writes a whole second without its fraction; read as text that would sort after ".5".
  db.seed(board.collection, "z-half", { ...toFields({ playerName: "Half past", score: 70 }), timestamp: { timestampValue: "2026-01-01T10:00:00.500Z" } });
  db.seed(board.collection, "a-whole", { ...toFields({ playerName: "On the dot", score: 70 }), timestamp: { timestampValue: "2026-01-01T10:00:00Z" } });
  await rankings.submit(run("third", 1, "Refresh"));
  assert.deepEqual((await rankings.top()).map((r) => r.playerName).slice(0, 2), ["On the dot", "Half past"]);
});

/* ------------------------------------------------------- kinds of board */

test("a game with a daily run has a board for today and counts daily runs among everyone's", async () => {
  const board = BOARDS["cosmic_dodge/claude_fable_5_2"];
  const today = dayKey();
  const { rankings, db } = setup({
    board,
    rules: { valid: (r) => Number.isSafeInteger(r.score) && (r.mode === "endless" || r.mode === "daily") },
  });
  await rankings.submit({ id: "free", playerName: "Ada", score: 300, mode: "endless", day: "" });
  await rankings.submit({ id: "day", playerName: "Bo", score: 200, mode: "daily", day: today });
  await rankings.submit({ id: "old", playerName: "Cy", score: 900, mode: "daily", day: "2020-01-01" });
  assert.deepEqual(db.rows(board.collection).map((r) => r.id), ["free"]);
  assert.deepEqual(db.rows(board.collection + "_daily").map((r) => r.id).sort(), ["day", "old"]);
  assert.deepEqual((await rankings.top({ scope: "today" })).map((r) => r.id), ["day"]);
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["old", "free", "day"]);
  assert.equal(await rankings.placeOf({ id: "x", playerName: "D", score: 250, mode: "endless", day: "" }), 3);
  assert.equal(db.rows("globalStats")[0].totalGamesPlayed, 3, "one counter for both");
});

test("an edition with a board per course keeps them apart", async () => {
  const board = BOARDS["leo_smash_race/sol"];
  const { rankings, db } = setup({
    board,
    rules: {
      valid: (r) => Number.isSafeInteger(r.score),
      parts: [
        { key: "course", label: "Strecke", options: [["workshop", "Werkstatt"], ["quarry", "Steinbruch"]] },
        { key: "mode", label: "Klasse", options: [["crew", "Crew"], ["pro", "Pro"]] },
      ],
      partOf: (r) => ({ course: r.course, mode: r.mode }),
      wire: (r) => ({ playerName: r.playerName, racer: r.racer, score: r.score, time: r.time, ruleset: 1, order: r.score * 1e6 + (250000 - r.time) }),
      read: (row, part) => ({ ...row, ...part }),
      lang: "de",
    },
  });
  const race = (id, course, mode, score) => ({ id, playerName: "Turbo Leo", racer: "rex", course, mode, score, time: 60000 });
  await rankings.finish(race("a", "workshop", "crew", 100)).done;
  await rankings.finish(race("b", "workshop", "pro", 300)).done;
  await rankings.finish(race("c", "quarry", "crew", 200)).done;
  assert.deepEqual(db.rows("leaderboard_smarleos_smash_racer_sol_v1_workshop_crew"), [
    { id: "a", playerName: "Turbo Leo", racer: "rex", score: 100, time: 60000, ruleset: 1, order: 100190000 },
  ], "exactly the fields the board has always held: no version, no time stamp, no id");
  assert.equal(db.rows("globalStats").length, 0);
  assert.deepEqual((await rankings.top({ part: { course: "workshop", mode: "pro" } })).map((r) => r.id), ["b"]);
  assert.deepEqual(rankings.device({ course: "quarry", mode: "crew" }).map((r) => r.id), ["c"]);
  assert.deepEqual(rankings.device({ course: "quarry", mode: "pro" }), []);
  await assert.rejects(rankings.top({ part: { course: "../x", mode: "pro" } }), { code: "invalid" });
  await assert.rejects(rankings.top({ part: { course: "moon", mode: "pro" } }), { code: "invalid" }, "only boards the game has");
  assert.equal(rankings.last.message, "Du bist auf Platz 1 der Rangliste.");
});

test("an older board that still insists on ten characters gets the short form of a long name", async () => {
  const board = BOARDS["crazy_clicker/gemini_2_5_pro"];
  const strict = fakeFirestore({ deny: (collection, op, fields) => op === "create" && fields.playerName?.stringValue.length > 10 });
  const rules = { wire: (r) => ({ playerName: r.playerName, score: r.score }) };
  const a = setup({ board, db: strict, rules });
  await a.rankings.finish(run("long", 9, "Bananaman2000")).done;
  assert.equal(a.rankings.last.state, "saved");
  assert.deepEqual(strict.rows(board.collection).map((r) => r.playerName), ["Bananaman2"]);
  assert.equal(a.rankings.device()[0].playerName, "Bananaman2000", "the device keeps the name as typed");

  const relaxed = setup({ board, rules });
  await relaxed.rankings.finish(run("long", 9, "Bananaman2000")).done;
  assert.deepEqual(relaxed.db.rows(board.collection).map((r) => r.playerName), ["Bananaman2000"], "a board that takes it gets the whole name");
  assert.deepEqual(Object.keys(relaxed.db.rows(board.collection)[0]).sort(), ["id", "playerName", "score", "timestamp", "version"]);
});

test("a board that will not take the play count still takes the result, as the first editions sent it", async () => {
  const board = BOARDS["cosmic_dodge/chatgpt_o3_mini_high"];
  const rules = { valid: (r) => Number.isSafeInteger(r.level), wire: (r) => ({ playerName: r.playerName, level: r.level }) };
  const db = fakeFirestore({ deny: (collection) => collection === "globalStats" });
  const { rankings } = setup({ board, db, rules });
  const result = rankings.finish({ id: "AbCdEfGhIjKlMnOpQrSt", playerName: "Mira", level: 7 });
  await result.done;
  assert.equal(result.state, "saved");
  assert.deepEqual(db.rows(board.collection).map((r) => [r.playerName, r.level, r.version]), [["Mira", 7, "chatgpt_o3_mini_high"]]);
  assert.equal(db.rows("globalStats").length, 0);
  const commits = db.calls.filter((call) => call.path === ":commit").map((call) => call.body.writes.length);
  assert.deepEqual(commits, [2, 1, 1], "together first, then the result alone, then one try for the count");
});

test("a result a board will not have in any form is refused, and nothing of it is stored", async () => {
  const board = BOARDS["crazy_clicker/gemini_2_5_pro"];
  const db = fakeFirestore({ deny: (collection, op) => op === "create" && collection === board.collection });
  const { rankings } = setup({ board, db, rules: { wire: (r) => ({ playerName: r.playerName, score: r.score }) } });
  const said = [];
  const result = rankings.finish(run("no", 5, "Bananaman2000"), { onStatus: (message, state) => said.push(state) });
  await result.done;
  assert.deepEqual(said, ["sending", "refused"]);
  assert.equal(result.message, "The rankings did not accept this result. Saved on this device.");
  assert.equal(db.rows(board.collection).length, 0);
  assert.equal(db.rows("globalStats").length, 0, "and no game was counted");
  assert.equal(db.calls.filter((call) => call.path === ":commit").length, 3, "the whole name, the short name, the result alone");
  assert.equal(rankings.device().length, 1, "the device still has it");
});

/* ------------------------------------------------------------ the list */

test("every board is listed once and points at its own collection", () => {
  const ids = Object.keys(BOARDS);
  assert.equal(ids.length, 23);
  const collections = ids.map((id) => BOARDS[id].collection);
  assert.equal(new Set(collections).size, ids.length);
  const counters = ids.flatMap((id) => (BOARDS[id].stats ? [BOARDS[id].stats.doc] : []));
  assert.equal(new Set(counters).size, counters.length);
  for (const id of ids) {
    const board = BOARDS[id];
    assert.equal(board.id, id);
    assert.match(id, /^[a-z0-9_]+\/[a-z0-9_]+$/);
    assert.match(board.collection, /^leaderboard_[a-z0-9_{}]+$/);
    assert.match(board.color, /^#[0-9a-f]{6}$/);
    assert.ok(board.game && board.edition && board.noun?.en?.length === 2, id);
    if (board.stats) assert.equal(board.stats.version, board.stamp.version, id);
    if (board.daily) assert.deepEqual(board.daily, { suffix: "_daily", field: "day" });
  }
});

test("the collections are the ones the editions have always used", () => {
  const expected = {
    "cosmic_dodge/claude_fable_5_2": "leaderboard_cosmic_dodge_claude_fable_5_2_v1",
    "cosmic_dodge/gpt6_astra": "leaderboard_cosmic_dodge_gpt6_astra_levels_v3",
    "cosmic_dodge/grok_4_6": "leaderboard_cosmic_dodge_grok_4_6_levels_v1",
    "cosmic_dodge/gemini_3_5_flash": "leaderboard_cosmic_dodge_gemini_3_5_flash",
    "cosmic_dodge/chatgpt_o3_mini_high": "leaderboard_cosmic_dodge_chatgpt_o3_mini_high",
    "steve_jobs_hammurabi/claude_fable_5_2": "leaderboard_steve_jobs_hammurabi_claude_fable_5_2_v1",
    "steve_jobs_hammurabi/gpt6_astra": "leaderboard_steve_jobs_hammurabi_gpt6_astra_v1",
    "steve_jobs_hammurabi/grok3_reasoning": "leaderboard_steve_jobs_hammurabi_grok3_reasoning_half_hard_v6",
    "crazy_clicker/claude_fable_5_2": "leaderboard_crazy_clicker_claude_fable_5_2_v1",
    "crazy_clicker/grok_4_6": "leaderboard_crazy_clicker_grok_4_6_v1",
    "crazy_clicker/gemini_2_5_pro": "leaderboard_crazy_clicker_gemini_2_5_pro",
    "banana_survivors/claude_fable_5_2": "leaderboard_banana_survivors_claude_fable_5_2_v1",
    "banana_survivors/gpt6_astra": "leaderboard_banana_survivors_gpt6_astra_v3",
    "banana_survivors/grok_4_6": "leaderboard_banana_survivors_grok_4_6_v3",
    "kenai/claude_fable_5_2": "leaderboard_kenai_claude_fable_5_2_v1",
    "kenai/grokbot": "leaderboard_kenai_grokbot_v1",
    "leo_smash_race/claude_fable_5_2": "leaderboard_leo_smash_race_claude_fable_5_2_v1",
    "leo_smash_race/grokbot": "leaderboard_leo_smash_race_grokbot_v1",
    "leo_smash_race/sol": "leaderboard_smarleos_smash_racer_sol_v1_{course}_{mode}",
    "leo_fire_evolution/claude_fable_5_2": "leaderboard_leo_fire_evolution_claude_fable_5_2_v1",
    "leo_fire_evolution/ember": "leaderboard_leo_fire_evolution_v1_world_{world}",
    // The two editions that had no board until every game got one.
    "banana_survivors/gemini_3_pro": "leaderboard_banana_survivors_gemini_3_pro_v1",
    "leo_smash_race/astra_6_2": "leaderboard_leo_smash_race_astra_6_2_v1_{table}",
  };
  const actual = Object.fromEntries(Object.entries(BOARDS).map(([id, board]) => [id, board.collection]));
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort());
  for (const id of Object.keys(expected)) assert.equal(actual[id], expected[id], id);
});

test("the words exist in English and German alike", () => {
  const en = words("en"), de = words("de"); // prettier-ignore
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  assert.equal(words("fr"), en);
  assert.equal(en.total("1", ["run", "runs"]), "1 run played worldwide.");
  assert.equal(en.total("3,481", ["run", "runs"]), "3,481 runs played worldwide.");
});

test("text on a game's colour is always readable", () => {
  const contrast = (a, b) => {
    const light = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  for (const color of new Set(Object.values(BOARDS).map((board) => board.color)))
    assert.ok(contrast(color, inkOn(color)) >= 4.5, `${color} with ${inkOn(color)}`);
  assert.equal(inkOn("#6a4dff"), "#ffffff");
  assert.equal(inkOn("#e5b700"), "#14162b");
});

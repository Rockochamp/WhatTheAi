// The site's shared rankings: names, device records, the shared boards and
// the words a result screen is given. The boards are kept by the site's own
// service, which runs here for real on a database in memory.
import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanName, nameAllowed, displayName, createPlayer, bindNameField, createRankings, isLiveSite, words, NAME_MAX, ANONYMOUS,
} from "../js/rankings/rankings.js"; // prettier-ignore
import { API } from "../js/common/api.js";
import { BOARDS } from "../js/rankings/boards.js";
import { inkOn } from "../js/rankings/panel.js";
import { fakeService, fakeStorage } from "./helpers/service.mjs";

const BLOCK = ["ass", "hell", "ho", "tit", "fuck", "f u c k", "bastard", "nazi"];

/** A plain score board, like most editions have. `db` is the service. */
function setup({ board = BOARDS["banana_survivors/claude_fable_5_2"], live = true, db = fakeService(), storage = fakeStorage(), rules = {} } = {}) {
  const who = createPlayer({ storage, blocklist: BLOCK });
  const rankings = createRankings(
    board,
    { valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score >= 0, ...rules },
    { storage, fetch: db.fetch, live, player: who },
  );
  return { rankings, db, storage, who, board };
}
const run = (id, score, playerName = "Mira") => ({ id, playerName, score });
/** The requests that add something. */
const posts = (db) => db.calls.filter((call) => call.method === "POST");

/* ---------------------------------------------------------------- names */

test("a name is tidied the same way everywhere", () => {
  assert.equal(cleanName("  Mira   the \n Brave  "), "Mira the Brave");
  assert.equal(cleanName("<b>Tom</b>"), "bTom/b");
  assert.equal(cleanName("a\u200bb\u202ec\ufeffd"), "abcd", "invisible and reordering marks are dropped");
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

/* ---------------------------------------------------------- the service */

test("a result travels as its name, the number its board is sorted by, and the rest as the game wrote it", async () => {
  const board = BOARDS["steve_jobs_hammurabi/gpt6_astra"]; // sorted by the pawns a reign ends with
  const { rankings, db } = setup({ board, rules: { valid: (r) => Number.isSafeInteger(r.finalPawns), ceiling: 600 } });
  await rankings.submit({ id: "reign-1", playerName: "Mira", finalPawns: 312, finalYear: 10, verdict: "Wise" });
  assert.deepEqual(db.calls.at(-1), {
    method: "POST",
    path: "/v1/rankings/steve_jobs_hammurabi/gpt6_astra",
    body: { id: "reign-1", name: "Mira", score: 312, data: { finalYear: 10, verdict: "Wise" }, max: 600 },
  });
  // It comes back as the record the game made, with the moment the service took it.
  const [record] = await rankings.top();
  assert.deepEqual(
    { ...record, timestamp: typeof record.timestamp },
    { id: "reign-1", playerName: "Mira", finalPawns: 312, finalYear: 10, verdict: "Wise", timestamp: "string" },
  );
  assert.equal(new Date(record.timestamp).getTime(), db.now);
});

test("the service is asked in a way a browser sends without asking for permission first", async () => {
  const seen = [];
  const db = fakeService();
  const storage = fakeStorage();
  const rankings = createRankings(
    BOARDS["kenai/grokbot"],
    { valid: () => true },
    { storage, fetch: (url, init) => (seen.push([String(url), init]), db.fetch(url, init)), live: true, player: createPlayer({ storage, blocklist: BLOCK }) },
  );
  await rankings.submit(run("a", 1));
  await rankings.top();
  const [[postTo, post], [getFrom, get]] = seen;
  assert.match(API, /^https:\/\/[a-z0-9.-]+$/, "an address, with no slash at its end");
  assert.equal(postTo, `${API}/v1/rankings/kenai/grokbot`);
  assert.equal(post.method, "POST");
  assert.equal(typeof post.body, "string");
  assert.equal(post.headers, undefined, "no header of its own: the body goes as plain text, which needs no permission round trip");
  assert.equal(post.keepalive, true, "and it may still leave while the page is closing");
  assert.equal(getFrom, `${API}/v1/rankings/kenai/grokbot?limit=40`);
  assert.deepEqual([get.method, get.body, get.cache], ["GET", undefined, "no-store"]);
});

// A request is the address and a path, so the address is https, a host, and nothing after it.
test("the site knows where its service lives", () => {
  assert.match(API, /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  assert.ok(!API.endsWith(".invalid"), "a real address, not a placeholder that leads nowhere");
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
  db.seed(board.id, { id: "a", name: "Ada", score: 900 });
  db.seed(board.id, { id: "b", name: "Bo", score: 100 });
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
  const row = db.rows(board.id).find((r) => r.id === "mine");
  assert.deepEqual(row, { id: "mine", part: "", name: "Mira", score: 500, day: null, at: db.now, hidden: 0, data: {} });
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["a", "mine", "b"]);
  assert.equal(await rankings.total(), 3, "every result a board has taken is counted");
});

test("sending the same game twice changes nothing", async () => {
  const { rankings, db, board } = setup();
  await rankings.submit(run("once", 10));
  await rankings.submit(run("once", 10));
  assert.equal(db.rows(board.id).length, 1);
  assert.equal(db.plays(board.id), 1, "and the count did not move again");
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
  await rankings.flush();
  assert.equal(db.calls.length, 0);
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
  const db = fakeService({ offline: true });
  const storage = fakeStorage();
  const { rankings, board } = setup({ db, storage });
  const said = [];
  await rankings.finish(run("later", 42), { onStatus: (message, state) => said.push([state, message]) }).done;
  assert.deepEqual(said.at(-1), ["failed", "Could not reach the rankings. Saved on this device."]);
  assert.equal(JSON.parse(storage.getItem("whattheai.rankings.outbox")).length, 1);

  db.offline = false;
  const { rankings: nextVisit } = setup({ db, storage });
  await nextVisit.flush();
  assert.deepEqual(db.rows(board.id).map((r) => [r.id, r.score]), [["later", 42]]);
  assert.deepEqual(JSON.parse(storage.getItem("whattheai.rankings.outbox")), []);
  await nextVisit.flush();
  assert.equal(db.plays(board.id), 1);
});

test("a result waits for the next visit when the service is busy, over its allowance or mid-update", async () => {
  for (const [status, code] of [[429, "rate_limited"], [503, "unavailable"], [404, "not_found"], [500, undefined]]) {
    const db = fakeService();
    const storage = fakeStorage();
    let down = true;
    const fetch = (url, init) =>
      down ? Promise.resolve(new Response(code ? JSON.stringify({ error: { code, message: code } }) : "oops", { status })) : db.fetch(url, init);
    const who = createPlayer({ storage, blocklist: BLOCK });
    const board = BOARDS["kenai/grokbot"];
    const make = () => createRankings(board, { valid: (r) => Number.isSafeInteger(r.score) }, { storage, fetch, live: true, player: who });
    const result = make().finish(run("waits", 7));
    await result.done;
    assert.equal(result.state, "failed", `${status}`);
    assert.equal(JSON.parse(storage.getItem("whattheai.rankings.outbox")).length, 1, `${status}: kept for later`);
    down = false;
    await make().flush();
    assert.deepEqual(db.rows(board.id).map((r) => r.id), ["waits"], `${status}: sent once the service answers`);
  }
});

test("a result the service turns down is not retried forever", async () => {
  // The rules of this game let through what the service will not keep: a number beyond all bounds, and far too much detail.
  for (const record of [run("too-high", 2e15), { ...run("too-long", 1), notes: "x".repeat(3000) }]) {
    const storage = fakeStorage();
    const { rankings, db, board } = setup({ storage, rules: { valid: (r) => Number.isFinite(r.score) } });
    const said = [];
    await rankings.finish(record, { onStatus: (message, state) => said.push([state, message]) }).done;
    assert.deepEqual(said.at(-1), ["refused", "The rankings did not accept this result. Saved on this device."], record.id);
    assert.equal(storage.getItem("whattheai.rankings.outbox"), null);
    assert.equal(db.rows(board.id).length, 0);
    assert.equal(db.plays(board.id), 0, "and no game was counted");
    assert.equal(rankings.device().length, 1, "the device still has it");
  }
});

test("every board saves a finished game by itself, and names work one way on all of them", async () => {
  for (const board of Object.values(BOARDS)) assert.equal(board.names, undefined, `${board.id} has no name mechanic of its own`);
  // A board made for small children: nothing has to be pressed for a race to count.
  const { rankings, db, board, who } = setup({ board: BOARDS["leo_smash_race/grokbot"] });
  db.seed(board.id, { id: "old", name: "Turbo Leo", score: 9 });
  db.seed(board.id, { id: "rude", name: "ass", score: 8 });
  const said = [];
  const result = rankings.finish(run("kid", 3, who.recordName), { onStatus: (message, state) => said.push(state) });
  await result.done;
  assert.deepEqual(said, ["sending", "saved"]);
  assert.equal(db.rows(board.id).find((row) => row.id === "kid").name, "Anonymous", "without a name, as everywhere");
  // A name such a game offers reads as itself; a rude one that reached a board is masked.
  globalThis.offensiveWords = BLOCK;
  try {
    const shown = (await rankings.top()).map((record) => displayName(record.playerName, "en"));
    assert.deepEqual(shown, ["Turbo Leo", "Anonymous", "Anonymous"]);
  } finally {
    delete globalThis.offensiveWords;
  }
});

test("a name is tidied once more by the service, so a board never holds what the site would not have made", async () => {
  const { rankings, db, board } = setup({ rules: { valid: (r) => Number.isSafeInteger(r.score) } });
  await rankings.submit(run("a", 1, "  Mira   the \u202eVery Long Name Indeed "));
  await rankings.submit({ id: "b", score: 2 });
  assert.deepEqual(db.rows(board.id).map((row) => row.name), ["Mira the Very Lo", "Anonymous"]);
  assert.deepEqual((await rankings.top()).map((r) => r.playerName), ["Anonymous", "Mira the Very Lo"]);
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

test("records an edition saved before the shared rankings are still there", () => {
  const storage = fakeStorage();
  const board = BOARDS["banana_survivors/claude_fable_5_2"];
  storage.setItem(board.oldKeys[0], JSON.stringify([run("old1", 70), run("old2", 90), { junk: true }]));
  const { rankings } = setup({ storage, live: false });
  assert.deepEqual(rankings.device().map((r) => r.id), ["old2", "old1"]);
  rankings.finish(run("new", 80));
  assert.deepEqual(rankings.device().map((r) => r.id), ["old2", "new", "old1"]);
});

test("results that stood on an edition's board before are brought along to the new one, once", async () => {
  const storage = fakeStorage();
  const board = BOARDS["banana_survivors/claude_fable_5_2"];
  storage.setItem(board.oldKeys[0], JSON.stringify([run("old1", 70, "Ada"), run("old2", 90, "Ada"), { junk: true }, run("bad", -1)]));
  const { rankings, db } = setup({ storage });
  assert.deepEqual(rankings.device().map((r) => r.id), ["old2", "old1"]);
  assert.equal(posts(db).length, 0, "nothing is sent while a game is being set up");
  await rankings.flush();
  assert.deepEqual(db.rows(board.id).map((r) => [r.id, r.name, r.score]), [["old2", "Ada", 90], ["old1", "Ada", 70]]);
  assert.deepEqual(JSON.parse(storage.getItem("whattheai.rankings.outbox")), []);
  assert.equal(await rankings.placeOf(rankings.device()[1]), 2, "and they are rows of the player's own");

  // The next visit has nothing left to bring, and a new game does not send them again.
  const next = setup({ storage, db });
  await next.rankings.flush();
  await next.rankings.finish(run("new", 80, "Ada")).done;
  assert.deepEqual(posts(db).map((call) => call.body.id), ["old2", "old1", "new"]);
  assert.equal(db.plays(board.id), 3);
});

test("bests an edition kept only on the device were never on a board, and are not put on one now", async () => {
  const board = BOARDS["kenai/grokbot"];
  const storage = fakeStorage();
  storage.setItem("kenai.v2.best", JSON.stringify([{ name: "Ken", age: 81, score: 900, cause: "Old age" }]));
  const db = fakeService();
  const rankings = createRankings(
    board,
    {
      valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score),
      adopt: (read) => (read("kenai.v2.best") ?? []).map((life, i) => ({ id: `before-${i}`, playerName: life.name, score: life.score, age: life.age })),
    },
    { storage, fetch: db.fetch, live: true, player: createPlayer({ storage, blocklist: BLOCK }) },
  );
  assert.deepEqual(rankings.device().map((r) => [r.id, r.score, r.age]), [["before-0", 900, 81]]);
  await rankings.flush();
  assert.equal(posts(db).length, 0);
  assert.deepEqual(JSON.parse(storage.getItem("whattheai.rankings.kenai/grokbot")).sent, []);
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
  db.seed(board.id, { id: "good", name: "Ada", score: 5 });
  // Whatever reached the board without the game: a score the game cannot give, and a row nobody can read.
  db.seed(board.id, { id: "half", name: "Eve", score: 9.5 });
  db.seed(board.id, { id: "minus", name: "Eve", score: -3 });
  db.sqlite.prepare("INSERT INTO results (board, id, name, score, data, at) VALUES (?, 'torn', 'Eve', 99, '{torn', 'never')").run(board.id);
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["good"]);
});

test("an impossible score on the board is neither listed nor counted", async () => {
  const { rankings, db, board } = setup({ rules: { ceiling: 1000 } });
  db.seed(board.id, { id: "real", name: "Ada", score: 900 });
  db.seed(board.id, { id: "absurd", name: "Eve", score: 99999999 });
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["real"]);
  assert.equal(await rankings.placeOf(run("me", 500)), 2, "a result not sent yet would stand second");
  const result = rankings.finish(run("mine", 950));
  await result.done;
  assert.equal(result.place, 1);
  assert.equal(rankings.valid(run("too-much", 1001)), false, "and the game cannot record one itself");
});

test("a result is given the place the list shows it at", async () => {
  const { rankings, db, board } = setup();
  db.seed(board.id, { id: "a", name: "Ada", score: 500 });
  db.seed(board.id, { id: "b", name: "Bo", score: 500 });
  db.seed(board.id, { id: "c", name: "Cy", score: 100 });
  const said = [];
  const result = rankings.finish(run("mine", 500), { onStatus: (message) => said.push(message) });
  await result.done;
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["a", "b", "mine", "c"], "equal results: the earlier one first");
  assert.equal(result.place, 3, "third on the list, so third in the result line");
  assert.equal(said.at(-1), "You are number 3 in the rankings.");
});

test("further down than the first page, the place is the number of results at least as good", async () => {
  const { rankings, db, board } = setup();
  for (let i = 0; i < 30; i++) db.seed(board.id, { id: `high-${i}`, name: `H${i}`, score: 1000 + i });
  for (let i = 0; i < 5; i++) db.seed(board.id, { id: `same-${i}`, name: `S${i}`, score: 40 });
  db.seed(board.id, { id: "low", name: "Low", score: 3 });
  const result = rankings.finish(run("mine", 40));
  await result.done;
  assert.equal(result.place, 36, "30 better, 5 equal and earlier, then this one");
  assert.equal(db.calls.filter((call) => call.path.includes("/place")).length, 0, "the service said so when it took the result");
  assert.equal(await rankings.placeOf(run("not-sent", 40)), 37, "a result that is not on the board yet would come after it");
  const everything = await rankings.top({ limit: 100 });
  assert.equal(everything.findIndex((r) => r.id === "mine") + 1, 36, "which is where the long list has it");
});

test("very far down a board there is no number, and the result line says so plainly", async () => {
  const { rankings, db, board } = setup();
  const insert = db.sqlite.prepare("INSERT INTO results (board, id, name, score, at) VALUES (?, ?, 'x', ?, 1)");
  db.sqlite.exec("BEGIN");
  for (let i = 0; i < 1100; i++) insert.run(board.id, `seed-${i}`, 5000 + i);
  db.sqlite.exec("COMMIT");
  const result = rankings.finish(run("mine", 40));
  await result.done;
  assert.equal(result.place, null);
  assert.deepEqual([result.state, result.message], ["saved", "Your result is in the rankings."]);
  assert.equal(await rankings.placeOf(run("other", 41)), null);
});

test("one read of a board serves a game's short list, a new result's place, the play count and the panel's first page", async () => {
  const { rankings, db, board } = setup();
  for (let i = 0; i < 60; i++) db.seed(board.id, { id: `r-${i}`, name: `P${i}`, score: 1000 - i });
  const reads = () => db.calls.filter((call) => call.method === "GET").length;
  // A game's start screen asks for its short list and the count at the same moment.
  const [short, played] = await Promise.all([rankings.top({ limit: 10 }), rankings.total()]);
  assert.deepEqual([short.length, played], [10, 60]);
  assert.equal((await rankings.top({ limit: 25 })).length, 25);
  assert.equal(await rankings.placeOf({ ...run("r-7", 993), id: "r-7" }), 8);
  assert.equal(await rankings.total(), 60);
  assert.equal(reads(), 1);
  assert.match(db.calls.at(-1).path, /\?limit=40$/, "a few rows more than a page, in case some do not pass");
  assert.equal((await rankings.top({ limit: 100 })).length, 60);
  assert.equal(reads(), 2, "the long list is read when it is asked for");
  await rankings.submit(run("new", 5));
  await rankings.top({ limit: 10 });
  assert.equal(reads(), 3, "and a new result is seen at once");
  assert.equal(await rankings.total(), 61, "with its game counted");
});

test("between equal results the earlier one stands first", async () => {
  const { rankings } = setup();
  await rankings.submit(run("first", 50, "Early"));
  await rankings.submit(run("second", 50, "Late"));
  await rankings.submit(run("third", 50, "Latest"));
  assert.deepEqual((await rankings.top()).map((r) => r.playerName), ["Early", "Late", "Latest"]);
});

/* ------------------------------------------------------- kinds of board */

test("a game with a daily run has a board for today and counts daily runs among everyone's", async () => {
  const board = BOARDS["cosmic_dodge/claude_fable_5_2"];
  const { rankings, db } = setup({
    board,
    rules: { valid: (r) => Number.isSafeInteger(r.score) && (r.mode === "endless" || r.mode === "daily") },
  });
  const today = new Date(db.now).toISOString().slice(0, 10);
  await rankings.submit({ id: "free", playerName: "Ada", score: 300, mode: "endless", day: "" });
  await rankings.submit({ id: "day", playerName: "Bo", score: 200, mode: "daily", day: today });
  // A daily run that was played offline long ago and only arrives now.
  await rankings.submit({ id: "old", playerName: "Cy", score: 900, mode: "daily", day: "2020-01-01" });
  assert.deepEqual(db.rows(board.id).map((r) => [r.id, r.day, r.data.mode]), [["free", null, "endless"], ["day", today, "daily"], ["old", null, "daily"]]);
  assert.deepEqual((await rankings.top({ scope: "today" })).map((r) => r.id), ["day"]);
  assert.deepEqual((await rankings.top()).map((r) => r.id), ["old", "free", "day"]);
  assert.equal(await rankings.placeOf({ id: "x", playerName: "D", score: 250, mode: "endless", day: "" }), 3);
  assert.equal(await rankings.total(), 3, "one count for both");
  // A game without a daily run sends no day.
  const plain = setup();
  await plain.rankings.submit({ ...run("r", 1), mode: "daily", day: today });
  assert.equal("day" in plain.db.calls.at(-1).body, false);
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
  assert.deepEqual(
    db.rows(board.id, "course=workshop&mode=crew").map(({ id, name, score, data }) => ({ id, name, score, data })),
    [{ id: "a", name: "Turbo Leo", score: 100190000, data: { racer: "rex", score: 100, time: 60000, ruleset: 1 } }],
    "the name, the number the board is sorted by, and the rest as the game wrote it",
  );
  assert.deepEqual(db.rows(board.id).map((r) => r.part), ["course=workshop&mode=crew", "course=workshop&mode=pro", "course=quarry&mode=crew"]);
  const [b] = await rankings.top({ part: { course: "workshop", mode: "pro" } });
  assert.deepEqual([b.id, b.score, b.order, b.course, b.mode], ["b", 300, 300190000, "workshop", "pro"], "read back as the game wrote it");
  assert.deepEqual(rankings.device({ course: "quarry", mode: "crew" }).map((r) => r.id), ["c"]);
  assert.deepEqual(rankings.device({ course: "quarry", mode: "pro" }), []);
  await assert.rejects(rankings.top({ part: { course: "../x", mode: "pro" } }), { code: "invalid" });
  await assert.rejects(rankings.top({ part: { course: "moon", mode: "pro" } }), { code: "invalid" }, "only boards the game has");
  await assert.rejects(rankings.top(), { code: "invalid" }, "and never the edition as a whole");
  assert.equal(rankings.last.message, "Du bist auf Platz 1 der Rangliste.");
  assert.equal(await rankings.total(), 3, "the play count is the edition's, whichever board is open");
});

test("the play count of an edition with several boards can be asked for before any board is open", async () => {
  const board = BOARDS["leo_smash_race/astra_6_2"];
  const rules = {
    valid: (r) => Number.isSafeInteger(r.score),
    parts: [{ key: "table", label: "Table", options: [["neon", "Neon"], ["moon", "Moon"]] }],
    partOf: (r) => ({ table: r.table }),
  };
  const { rankings, db } = setup({ board, rules });
  db.seed(board.id, { id: "x", score: 5, part: "table=moon" });
  assert.equal(await rankings.total(), 1);
  assert.match(db.calls.at(-1).path, /part=table%3Dneon/, "it comes with the first board's list");
  // A journey puts a row on its board for every place it lights. Its rows are one game.
  const journeys = BOARDS["leo_fire_evolution/claude_fable_5_2"];
  const journey = setup({ board: journeys });
  for (const place of [1, 2]) await journey.db.call("POST", `/v1/rankings/${journeys.id}`, { id: `x-p${place}`, name: "Mira", score: 5 * place });
  assert.equal(await journey.rankings.total(), 1, "two places of one journey are one journey");
  const unsure = setup({ board: { ...journeys, total: false } });
  unsure.db.seed(journeys.id, { id: "x", score: 5 });
  assert.equal(await unsure.rankings.total(), null, "a board that says its counter would mislead has no count to show");
});

/* ------------------------------------------------------------ weeks */

const moment = (iso) => Date.parse(iso);

test("this week's list is read in one go, best first by the game's own order", async () => {
  const { rankings, db, board } = setup({ rules: { compare: (a, b) => b.score - a.score || a.ms - b.ms } });
  db.now = moment("2026-11-25T10:00:00Z"); // a Wednesday
  db.seed(board.id, { id: "last-week", name: "Old", score: 900, at: moment("2026-11-20T10:00:00Z") });
  db.seed(board.id, { id: "slow", name: "A", score: 300, data: { ms: 900 } });
  db.seed(board.id, { id: "fast", name: "B", score: 300, data: { ms: 700 } });
  db.seed(board.id, { id: "low", name: "C", score: 100, data: { ms: 100 } });
  assert.deepEqual((await rankings.top({ scope: "week" })).map((record) => record.id), ["fast", "slow", "low"]);
  assert.match(db.calls.at(-1).path, /^\/v1\/rankings\/banana_survivors\/claude_fable_5_2\?scope=week&limit=200$/);
  assert.equal((await rankings.top({ scope: "week", limit: 2 })).length, 2);
  assert.equal(db.calls.filter((call) => /scope=week/.test(call.path)).length, 1, "a longer or shorter list is the same answer");
  assert.deepEqual((await rankings.top()).map((record) => record.id), ["last-week", "fast", "slow", "low"], "everyone's list is another one");
});

test("a copy of a page on another address has no week to show", async () => {
  const { rankings, db } = setup({ live: false });
  await assert.rejects(rankings.top({ scope: "week" }), { code: "preview" });
  await assert.rejects(rankings.champions(), { code: "preview" });
  assert.equal(db.calls.length, 0);
});

test("each finished week has a champion, by the game's own order, newest week first", async () => {
  const { rankings, db, board } = setup({
    rules: { valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score < 1000, compare: (a, b) => b.score - a.score || a.ms - b.ms },
  });
  db.now = moment("2026-11-25T10:00:00Z"); // week of 23 November
  const seed = (id, score, iso, ms = 0) => db.seed(board.id, { id, name: id, score, at: moment(iso), data: { ms } });
  seed("slow", 500, "2026-11-17T08:00:00Z", 900);
  seed("fast", 500, "2026-11-18T08:00:00Z", 700); // as many points, in less time, and later
  seed("junk", 5000, "2026-11-19T08:00:00Z"); // not something the game could have produced
  seed("earlier", 40, "2026-11-04T08:00:00Z");
  seed("running", 999, "2026-11-24T08:00:00Z"); // this week is not over

  const weeks = await rankings.champions();
  assert.deepEqual(weeks.map(({ week, last, record }) => [week, last, record.id, record.playerName, record.score]), [
    ["2026-11-16", true, "fast", "fast", 500],
    ["2026-11-02", false, "earlier", "earlier", 40],
  ]);
  assert.equal(db.calls.at(-1).path, "/v1/rankings/banana_survivors/claude_fable_5_2/champions");
  await rankings.champions();
  assert.equal(db.calls.filter((call) => call.path.includes("/champions")).length, 1, "weeks that are over do not change: one answer serves for a while");
});

test("the champions of an edition with several boards are those of the board that was asked for, within what the game can score", async () => {
  const board = BOARDS["leo_smash_race/astra_6_2"];
  const { rankings, db } = setup({
    board,
    rules: { valid: (r) => Number.isSafeInteger(r.score), parts: [{ key: "table", label: "Table", options: [["neon", "Neon"], ["moon", "Moon"]] }], partOf: (r) => ({ table: r.table }), ceiling: 1000 },
  });
  db.now = moment("2026-11-25T10:00:00Z");
  db.seed(board.id, { id: "n", name: "Neo", score: 50, part: "table=neon", at: moment("2026-11-17T08:00:00Z") });
  db.seed(board.id, { id: "m", name: "Mo", score: 70, part: "table=moon", at: moment("2026-11-17T09:00:00Z") });
  db.seed(board.id, { id: "over", name: "X", score: 99999, part: "table=moon", at: moment("2026-11-17T10:00:00Z") });
  assert.deepEqual((await rankings.champions({ part: { table: "moon" } })).map(({ record }) => record.id), ["m"]);
  assert.equal(db.calls.at(-1).path, "/v1/rankings/leo_smash_race/astra_6_2/champions?part=table%3Dmoon&max=1000");
  assert.deepEqual((await rankings.champions({ part: { table: "neon" } })).map(({ record }) => record.id), ["n"]);
});

test("where a game's rows fold into one result, a week's champion is told after folding", async () => {
  const board = BOARDS["leo_fire_evolution/claude_fable_5_2"];
  const furthest = (records) => [...records.reduce((best, r) => (!best.has(r.journey) || r.places > best.get(r.journey).places ? best.set(r.journey, r) : best), new Map()).values()];
  const { rankings, db } = setup({ board, rules: { valid: (r) => Number.isSafeInteger(r.score), reduce: furthest, read: (row) => ({ ...row, id: row.journey }) } });
  db.now = moment("2026-11-25T10:00:00Z");
  const place = (journey, places, score) => db.seed(board.id, { id: `${journey}-p${places}`, name: journey, score, at: moment("2026-11-17T08:00:00Z") + places, data: { journey, places } });
  place("far", 1, 10), place("far", 2, 30), place("far", 3, 45);
  place("short", 1, 40);
  const [week] = await rankings.champions();
  assert.deepEqual([week.week, week.record.id, week.record.places, week.record.score], ["2026-11-16", "far", 3, 45], "a journey is its furthest row, not three rows");
});

/* ------------------------------------------------------------ the list */

/* ------------------------------------------------------------ the window */

/** Rankings whose window is caught instead of drawn: `seen.at(-1)` is what the panel was last given. */
function windowed(options = {}) {
  const seen = [];
  const made = setup({ ...options });
  const rankings = createRankings(
    made.board,
    { valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score >= 0, ...options.rules },
    { storage: made.storage, fetch: made.db.fetch, live: options.live ?? true, player: made.who, panel: (view) => (seen.push(view), view) },
  );
  return { ...made, rankings, seen };
}

test("the rankings window has the same two lists in every game: this week's and everyone's", () => {
  for (const board of Object.values(BOARDS)) {
    const { rankings, seen } = windowed({ board });
    rankings.open();
    assert.deepEqual(seen.at(-1).tabs, [["week", "This week"], ["everyone", "Everyone"]], board.id);
    assert.equal(seen.at(-1).tab, "everyone", `${board.id} opens on everyone's`);
    rankings.open({ scope: "week" });
    assert.equal(seen.at(-1).tab, "week", board.id);
    // A game may still ask for a list the window does not have. It gets everyone's.
    for (const scope of ["today", "device", "anything"]) {
      rankings.open({ scope });
      assert.deepEqual([seen.at(-1).tab, seen.at(-1).tabs.length], ["everyone", 2], `${board.id} asked for ${scope}`);
    }
  }
  const german = windowed({ rules: { lang: "de" } });
  german.rankings.open();
  assert.deepEqual(german.seen[0].tabs, [["week", "Diese Woche"], ["everyone", "Alle"]]);
});

test("a game that asks for the player's own records gets everyone's list with theirs marked", async () => {
  const { rankings, seen, db } = windowed();
  db.seed(rankings.board.id, { id: "other", name: "Jon", score: 900 });
  await rankings.finish(run("mine", 500)).done;
  rankings.open({ scope: "device" });
  const { rows, note } = await seen[0].rows({ tab: seen[0].tab, part: null, limit: 25 });
  assert.deepEqual(rows.map((entry) => [entry.name, entry.score, !!entry.mine, !!entry.focus]), [["Jon", "900", false, false], ["Mira", "500", true, true]]);
  assert.match(note, /2 runs played worldwide\. Scores count for this edition only\./);
});

test("a copy of the page has no shared lists: its window shows the records of this device, and says why", async () => {
  const { rankings, seen, db } = windowed({ live: false });
  await rankings.finish(run("a", 300)).done;
  await rankings.finish(run("b", 700)).done;
  for (const scope of [undefined, "week", "everyone", "device"]) {
    rankings.open({ scope });
    assert.deepEqual([seen.at(-1).tabs, seen.at(-1).tab], [[["device", ""]], "device"], String(scope));
  }
  const listed = await seen[0].rows({ tab: "device", part: null, limit: 25 });
  assert.deepEqual(listed.rows.map((entry) => [entry.place, entry.score, !!entry.focus]), [["1", "700", true], ["2", "300", false]]);
  assert.equal(listed.note, "Online rankings work on whatthe.ai. This copy keeps your records on this device.");
  assert.equal(db.calls.length, 0, "and nothing is asked of the service");
  const empty = windowed({ live: false });
  empty.rankings.open();
  assert.equal((await empty.seen[0].rows({ tab: "device", part: null, limit: 25 })).empty, "No runs on this device yet.");
});

/* ------------------------------------------------------ on the start screen */

/** Rankings whose start-screen list is caught instead of drawn: `lists.at(-1)` is what the list was last given. */
function listed(options = {}) {
  const lists = [];
  const panels = [];
  const made = setup({ ...options });
  const rankings = createRankings(
    made.board,
    { valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score >= 0, ...options.rules },
    { storage: made.storage, fetch: made.db.fetch, live: options.live ?? true, player: made.who, panel: (view) => (panels.push(view), view), shortlist: (host, view) => (lists.push({ host, ...view }), { refresh() {}, stop() {} }) },
  );
  return { ...made, rankings, lists, panels };
}

test("a game's start screen gets the best of its board: who, how much, and which results are the player's own", async () => {
  const { rankings, lists, db, board } = listed();
  for (let i = 0; i < 12; i++) db.seed(board.id, { id: `r${i}`, name: `Player ${i}`, score: 1000 - i * 50 });
  await rankings.finish(run("mine", 925)).done;
  rankings.shortlist("the element");
  const [list] = lists;
  assert.deepEqual([list.host, list.color, list.text().title, list.text().all, list.label()], ["the element", board.color, "Rankings", "All rankings", ""]);
  const { rows, note, empty } = await list.rows(10);
  assert.equal(rows.length, 10);
  assert.deepEqual(rows.slice(0, 4).map((entry) => [entry.place, entry.name, entry.score, entry.mine]), [
    ["1", "Player 0", "1,000", false], ["2", "Player 1", "950", false], ["3", "Mira", "925", true], ["4", "Player 2", "900", false],
  ]); // prettier-ignore
  assert.deepEqual([note, empty], ["13 runs played", "No runs here yet. Be the first."]);
  assert.equal((await list.rows(3)).rows.length, 3, "as many rows as the game has room for");
});

test("the list costs a game no read of its own: one answer serves it, the window's first page and a new result's place", async () => {
  const { rankings, lists, db, board } = listed();
  db.seed(board.id, { id: "a", name: "Jon", score: 900 });
  rankings.shortlist(null);
  await lists[0].rows(10);
  const reads = () => db.calls.filter((call) => call.method === "GET").length;
  assert.equal(reads(), 1);
  await rankings.top({ limit: 25 });
  await rankings.total();
  assert.equal(reads(), 1);
});

test("a result that just arrived makes the list read again; a list that was let go of is left alone", async () => {
  const { rankings, lists } = listed();
  rankings.shortlist(null);
  let again = 0;
  const unwatch = lists[0].watch(() => again++);
  await rankings.finish(run("one", 100)).done;
  assert.equal(again, 1);
  assert.deepEqual((await lists[0].rows(10)).rows.map((entry) => [entry.name, entry.score, entry.mine]), [["Mira", "100", true]]);
  unwatch();
  await rankings.finish(run("two", 200)).done;
  assert.equal(again, 1);
});

test("pressing the list opens the rankings, and the game hears of it first", async () => {
  const { rankings, lists, panels } = listed();
  const heard = [];
  rankings.shortlist(null, { onOpen: () => heard.push("open"), onClose: () => heard.push("close") });
  lists[0].open();
  assert.deepEqual([heard, panels.length, panels[0].tab], [["open"], 1, "everyone"]);
  panels[0].onClose();
  assert.deepEqual(heard, ["open", "close"]);
});

test("an edition with a board per course lists the one that is picked, under the name its menu gives it", async () => {
  const parts = [{ key: "course", label: "Course", options: [["canyon", "Sandbox Canyon"], ["hills", (lang) => (lang === "de" ? "Sonnenhügel" : "Sunny Hills")]] }];
  const { rankings, lists, panels, db, board } = listed({ board: BOARDS["leo_smash_race/astra_6_2"], rules: { parts: [{ ...parts[0], key: "table" }], partOf: (r) => ({ table: r.table }) } });
  db.seed(board.id, { id: "c1", name: "Ada", score: 500, part: "table=canyon", data: { table: "canyon" } });
  db.seed(board.id, { id: "h1", name: "Bo", score: 700, part: "table=hills", data: { table: "hills" } });
  let picked = null;
  rankings.shortlist(null, { part: () => picked });
  const [list] = lists;
  assert.equal(list.label(), "Sandbox Canyon", "nothing picked yet: the first board");
  assert.deepEqual((await list.rows(10)).rows.map((entry) => entry.name), ["Ada"]);
  picked = { table: "hills" };
  assert.equal(list.label(), "Sunny Hills");
  assert.deepEqual((await list.rows(10)).rows.map((entry) => entry.name), ["Bo"]);
  list.open();
  assert.equal(panels[0].menus[0].value, "hills", "and the rankings open on that board");
});

test("on a copy of the page the list is this device's own records", async () => {
  const { rankings, lists, db } = listed({ live: false });
  await rankings.finish(run("a", 300)).done;
  await rankings.finish(run("b", 700)).done;
  rankings.shortlist(null);
  const { rows, note } = await lists[0].rows(10);
  assert.deepEqual(rows.map((entry) => [entry.place, entry.score, entry.mine]), [["1", "700", false], ["2", "300", false]]);
  assert.equal(note, "Online rankings work on whatthe.ai.");
  assert.equal(db.calls.length, 0);
  const none = listed({ live: false });
  none.rankings.shortlist(null);
  assert.equal((await none.lists[0].rows(10)).empty, "No runs on this device yet.");
});

test("the list reads in German where the game does", async () => {
  const { rankings, lists, db, board } = listed({ rules: { lang: "de" } });
  db.seed(board.id, { id: "a", name: "", score: 1200 });
  rankings.shortlist(null);
  const text = lists[0].text();
  assert.deepEqual([text.title, text.all, text.openRankings, text.locale], ["Rangliste", "Ganze Rangliste", "Rangliste öffnen", "de-CH"]);
  const { rows, note } = await lists[0].rows(10);
  assert.deepEqual([rows[0].name, rows[0].score, note], ["Anonym", (1200).toLocaleString("de-CH"), "1 run gespielt"]);
});

test("every board is listed once, under the address the service knows it by", async () => {
  const ids = Object.keys(BOARDS);
  assert.equal(ids.length, 24);
  const db = fakeService();
  for (const id of ids) {
    const board = BOARDS[id];
    assert.equal(board.id, id);
    assert.match(id, /^[a-z0-9_]+\/[a-z0-9_]+$/);
    assert.match(board.color, /^#[0-9a-f]{6}$/);
    assert.ok(board.game && board.edition && board.noun?.en?.length === 2, id);
    if (board.daily) assert.deepEqual(board.daily, { field: "day" });
    const part = (board.parts ?? []).map((key) => `${key}=x`).join("&");
    const answer = await db.call("GET", `/v1/rankings/${id}${part && `?part=${encodeURIComponent(part)}`}`);
    assert.deepEqual([answer.status, answer.body], [200, { rows: [], plays: 0 }], id);
  }
  assert.deepEqual(
    ids.filter((id) => BOARDS[id].parts).map((id) => [id, BOARDS[id].parts]),
    [["leo_smash_race/sol", ["course", "mode"]], ["leo_smash_race/astra_6_2", ["table"]], ["leo_fire_evolution/ember", ["world"]]],
  );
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

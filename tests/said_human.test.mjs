// Is a person writing? The check a statement of Yes! I Said It. goes through
// before it is sent, on a page made up for the test, with Turnstile played by
// a few lines here. The service is the real one (see helpers/service.mjs).
// What the sheet looks like, and that it can be reached in each edition, is
// checked in a real browser.
import test from "node:test";
import assert from "node:assert/strict";
import { openBoard } from "../js/said/board.js";
import { ACTION, SITE_KEY, createHuman } from "../js/said/human.js";
import { fakeService } from "./helpers/service.mjs";

/**
 * A page with just enough of a document, and a Turnstile that does what `behave` says:
 * it gets the options of a widget and the number of that widget, as Turnstile's callbacks would
 * be called. `page.sheet` stands for the sheet that opens in front of the writer.
 */
function fakePage({ behave = (options, n) => options.callback(`token-${n}`), blocked = false } = {}) {
  const element = (tag) => {
    const node = { tag, dataset: {}, style: {}, attributes: {}, children: [], parent: null };
    node.append = (child) => (node.children.push(child), (child.parent = node));
    node.remove = () => node.parent && (node.parent.children = node.parent.children.filter((child) => child !== node));
    node.setAttribute = (name, value) => (node.attributes[name] = value);
    return node;
  };
  const listeners = new Map();
  const page = {
    scripts: [],
    renders: [],
    removed: [],
    sheets: [],
    body: element("body"),
    blocked,
    behave,
    defaultView: {},
    createElement: element,
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type) => listeners.delete(type),
    focus: (matches) => listeners.get("focusin")?.({ target: { matches: (selector) => matches && /textarea/.test(selector) } }),
    /** What createHuman is given as `sheet`. */
    sheet: () => {
      const open = { slot: element("div"), state: "open" };
      open.left = new Promise((resolve) => (open.leave = resolve));
      open.close = () => (open.state = "closed");
      open.remove = () => (open.state = "gone");
      page.sheets.push(open);
      return open;
    },
  };
  page.head = {
    append(script) {
      page.scripts.push(script.src);
      queueMicrotask(() => {
        if (page.blocked) return script.onerror();
        page.defaultView.turnstile = {
          render(holder, options) {
            page.renders.push({ holder, options, home: holder.parent, quiet: options.appearance === "interaction-only" });
            const n = page.renders.length;
            queueMicrotask(() => page.behave(options, n));
            return `widget-${n}`;
          },
          remove: (id) => page.removed.push(id),
        };
        script.onload();
      });
    },
  };
  return page;
}
const human = (page, more = {}) => createHuman({ siteKey: "the-key", page, sheet: page.sheet, ...more });
/** Long enough for what is tidied up after a check. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 8));
/** A Turnstile that passes in the sheet and, out of sight, does what `quiet` says. */
const inSheet = (quiet) => (options, n) => (options.appearance === "always" ? options.callback(`shown-${n}`) : quiet(options, n));

test("there is a check where there is a key and a page, and none without", () => {
  assert.match(SITE_KEY, /^0x[0-9A-Za-z_-]{20,}$/, "the site's public key");
  assert.match(ACTION, /^[a-z0-9_-]{1,32}$/i, "a name Turnstile accepts");
  assert.equal(createHuman({ siteKey: "", page: fakePage() }), null);
  assert.equal(createHuman({ siteKey: "key", page: undefined }), null);
});

test("a token comes from one Turnstile check that runs out of sight, and is used once", async () => {
  const page = fakePage();
  const check = human(page);
  assert.deepEqual(page.scripts, [], "nothing is loaded before somebody writes");
  assert.equal(await check.token(), "token-1");
  assert.deepEqual(page.scripts, ["https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]);
  const [{ options, home, holder }] = page.renders;
  assert.deepEqual(
    [options.sitekey, options.action, options.appearance, options["response-field"]],
    ["the-key", "said", "interaction-only", false],
    "the site's widget, for a statement, shown only by its own doing, and with no form field",
  );
  assert.equal(home, page.body);
  assert.match(holder.style.cssText, /width:0;height:0;overflow:hidden/, "it takes no room on the page");
  assert.deepEqual([holder.inert, holder.attributes["aria-hidden"]], [true, "true"], "and is out of the way of the keyboard and of screen readers");
  await settle();
  assert.deepEqual([page.removed, page.body.children.length, page.sheets.length], [["widget-1"], 0, 0], "the widget is taken away again, and nobody was asked anything");
  assert.equal(await check.token(), "token-2", "the next statement gets a check of its own");
  assert.equal(page.scripts.length, 1, "Turnstile itself is loaded once");
});

test("the check starts when somebody begins to write, and its token is there when they send", async () => {
  const page = fakePage();
  let clock = 1000;
  const check = human(page, { now: () => clock });
  const stop = check.watch();
  page.focus(false); // a button, a link
  assert.equal(page.scripts.length, 0);
  page.focus(true);
  page.focus(true); // and again: one check is under way already
  await settle();
  assert.equal(page.renders.length, 1);
  assert.equal(await check.token(), "token-1");
  assert.equal(page.renders.length, 1, "no second check for the same statement");

  // A token made ahead of time is not used once it is four minutes old.
  check.prepare();
  await settle();
  clock += 4 * 60_000;
  assert.equal(await check.token(), "token-3");
  assert.deepEqual(page.renders.length, 3);
  stop();
  page.focus(true);
  assert.equal(page.renders.length, 3);
});

test("when Turnstile wants something from the writer, a sheet opens once they send, and closes when the check is through", async () => {
  const page = fakePage({ behave: inSheet((options) => options["before-interactive-callback"]()) });
  const check = human(page);
  check.prepare();
  await settle();
  assert.deepEqual([page.renders.length, page.removed, page.sheets.length], [1, ["widget-1"], 0], "nothing is put in front of somebody who is still writing");

  assert.equal(await check.token(), "shown-2");
  const [sheet] = page.sheets;
  const shown = page.renders[1];
  assert.equal(shown.holder, sheet.slot, "Turnstile's widget is in the sheet");
  assert.deepEqual([shown.options.sitekey, shown.options.action, shown.options.appearance, sheet.slot.inert], ["the-key", "said", "always", undefined]);
  assert.equal(sheet.state, "closed", "it closes as soon as the check is through");
  await settle();
  assert.deepEqual([sheet.state, page.removed, page.body.children.length], ["gone", ["widget-1", "widget-2"], 0]);

  // A check the writer did not get to in time counts as asking, too.
  const late = fakePage({ behave: inSheet((options) => options["timeout-callback"]()) });
  assert.equal(await human(late).token(), "shown-2");
});

test("a check that fails out of sight is tried again in the sheet, where Turnstile says what is wrong and keeps trying", async () => {
  let answer;
  const page = fakePage({
    behave(options, n) {
      if (n === 1) return assert.equal(options["error-callback"]("300030"), true, "out of sight the page deals with it");
      // In the sheet Turnstile fails twice, and then gets through.
      assert.ok(!options["error-callback"]("300030"), "in the sheet Turnstile is left to try again");
      assert.ok(!options["error-callback"]("300030"));
      assert.equal(options["before-interactive-callback"], undefined, "a box to tick is no reason to leave the sheet");
      answer = () => options.callback("after-two-failures");
    },
  });
  const pending = human(page).token();
  await settle();
  assert.deepEqual([page.sheets.length, page.sheets[0].state], [1, "open"], "the sheet stays while Turnstile tries again");
  answer();
  assert.equal(await pending, "after-two-failures");
  assert.equal(page.sheets[0].state, "closed");

  // An unsupported browser, a widget that cannot be made: the same road.
  const unsupported = fakePage({ behave: inSheet((options) => options["unsupported-callback"]()) });
  assert.equal(await human(unsupported).token(), "shown-2");
  const empty = fakePage({ behave: inSheet((options) => options.callback("")) });
  assert.equal(await human(empty).token(), "shown-2", "an empty token is no token");
});

test("somebody who has pressed send is not left waiting: after a few seconds the sheet shows what is going on", async () => {
  const page = fakePage({ behave: inSheet(() => {}) }); // out of sight, Turnstile never answers
  const check = human(page, { grace: 20 });
  check.prepare();
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(page.sheets.length, 0, "the wait starts when they send, not when they start to write");
  const started = Date.now();
  assert.equal(await check.token(), "shown-2");
  assert.ok(Date.now() - started >= 15, "the quiet check was given its few seconds first");
  await settle();
  assert.deepEqual(page.removed, ["widget-1", "widget-2"], "the check that never answered is taken away");
});

test("the writer can leave the sheet, and then nothing is sent", async () => {
  const page = fakePage({ behave: (options) => options["before-interactive-callback"]?.() }); // in the sheet: a box nobody ticks
  const check = human(page);
  const pending = check.token();
  await settle();
  assert.equal(page.sheets[0].state, "open");
  page.sheets[0].leave();
  await assert.rejects(pending, { name: "CheckError", code: "check_cancelled" });
  await settle();
  assert.deepEqual([page.sheets[0].state, page.removed], ["gone", ["widget-1", "widget-2"]]);

  // Two statements on their way at once: one sheet at a time.
  const both = [check.token(), check.token()];
  await settle();
  assert.equal(page.sheets.filter((sheet) => sheet.state === "open").length, 1);
  page.sheets[1].leave();
  await assert.rejects(both[0], { code: "check_cancelled" });
  await settle();
  assert.deepEqual(page.sheets.map((sheet) => sheet.state), ["gone", "gone", "open"]);
  page.sheets[2].leave();
  await assert.rejects(both[1], { code: "check_cancelled" });
});

test("when Turnstile cannot be loaded the writer is told so, and the next statement tries again", async () => {
  const page = fakePage({ blocked: true });
  const check = human(page);
  await assert.rejects(check.token(), { code: "check_blocked" });
  assert.equal(page.sheets.length, 0, "there is nothing a sheet could show");
  await settle();
  assert.equal(page.body.children.length, 0);
  page.blocked = false;
  assert.equal(await check.token(), "token-1");
  assert.equal(page.scripts.length, 2);

  const never = fakePage();
  never.head.append = () => {}; // the request for it never comes back
  await assert.rejects(human(never, { loadWithin: 10 }).token(), { code: "check_blocked" });

  // Loading takes longer than the writer waits: the sheet opens, and closes again when it turns out to be blocked.
  const slow = fakePage({ blocked: true });
  const append = slow.head.append;
  slow.head.append = (script) => setTimeout(() => append(script), 40);
  await assert.rejects(human(slow, { grace: 10 }).token(), { code: "check_blocked" });
  await settle();
  assert.deepEqual(slow.sheets.map((sheet) => sheet.state), ["gone"]);
});

/* ------------------------------------------------------------ with the board */

const checkedService = () =>
  fakeService({ turnstile: { secret: "s", verify: (token) => (/^(token|shown)-/.test(token) ? { success: true, hostname: "whatthe.ai", action: ACTION } : { success: false }) } });

test("a statement travels with its token, and the service keeps it once Turnstile has confirmed it", async () => {
  const service = checkedService();
  const board = openBoard({ fetch: service.fetch, live: true, human: human(fakePage()) });
  const post = await board.post("A person wrote this.");
  assert.equal(post.text, "A person wrote this.");
  assert.deepEqual(service.calls.at(-1).body, { text: "A person wrote this.", parentId: null, token: "token-1" });
  assert.equal(service.verified.at(-1).response, "token-1");
  const reply = await board.post("And this.", post.id);
  assert.equal(service.calls.at(-1).body.token, "token-2");
  // Voting and reading ask for nothing.
  await board.vote(reply.id, null, "upvote");
  assert.deepEqual(service.calls.at(-1).body, { from: null, to: "upvote" });
  assert.equal(service.verified.length, 2);

  // The token of a check the writer was asked for counts just the same.
  const asked = openBoard({ fetch: service.fetch, live: true, human: human(fakePage({ behave: inSheet((options) => options["before-interactive-callback"]()) })) });
  assert.equal((await asked.post("I ticked the box.")).text, "I ticked the box.");
  assert.equal(service.verified.at(-1).response, "shown-2");
});

test("the page names what a token is for the way the service expects it", async () => {
  const service = fakeService({ turnstile: { secret: "s", verify: () => ({ success: true, hostname: "whatthe.ai", action: ACTION }) } });
  assert.equal((await service.call("POST", "/v1/said", { text: "For a statement.", token: "t" })).status, 201);
});

test("what goes wrong with the check reaches the page as a sentence it can show", async () => {
  const service = checkedService();
  const leaving = fakePage({ behave: (options) => options["before-interactive-callback"]?.() });
  const cancelled = openBoard({ fetch: service.fetch, live: true, human: human(leaving) });
  const pending = cancelled.post("Hello.");
  await settle();
  leaving.sheets[0].leave();
  await assert.rejects(pending, { name: "BoardError", code: "check_cancelled", message: "Nothing was posted: the check that a person is writing was not finished." });
  const blocked = openBoard({ fetch: service.fetch, live: true, human: human(fakePage({ blocked: true })) });
  await assert.rejects(blocked.post("Hello."), { code: "check_blocked", message: /could not load.*content blocker/ });
  const broken = openBoard({ fetch: service.fetch, live: true, human: { token: () => Promise.reject(Object.assign(new Error("check_failed"), { name: "CheckError", code: "check_failed" })) } });
  await assert.rejects(broken.post("Hello."), { code: "check_failed", message: "Could not confirm that a person is writing. Try again." });
  assert.equal(service.calls.length, 0, "nothing was sent");

  // A page from before the check, or one that sends something made up: the service says no.
  const old = openBoard({ fetch: service.fetch, live: true, human: null });
  await assert.rejects(old.post("No token."), { code: "not_checked", message: "Could not confirm that a person is writing. Reload the page and try again." });
  const forged = openBoard({ fetch: service.fetch, live: true, human: { token: async () => "made-up" } });
  await assert.rejects(forged.post("Forged."), { code: "not_checked" });
  assert.equal(service.said.rows().length, 0);
});

test("a copy of the page on another address checks nothing and sends nothing", async () => {
  const page = fakePage();
  const board = openBoard({ live: false, human: human(page) });
  await board.post("Only here.");
  assert.equal(page.scripts.length, 0);
});

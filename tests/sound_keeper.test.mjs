import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../js/common/sound.js", import.meta.url), "utf8");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

/**
 * A page as the script sees it: a window, a document, timers and a clock that are moved by hand, and an AudioContext
 * that does what it is told to do here (the things an iPhone does to one).
 */
function world({ agent = DESKTOP, search = "", before = null } = {}) {
  let clock = 0, hidden = false, focus = true, ids = 0, finger = false;
  const timers = new Map(), made = [];
  const on = { win: new Map(), doc: new Map() };
  const listen = (map) => (type, fn) => map.set(type, [...(map.get(type) ?? []), fn]);
  const fire = (map, type, target = null) => {
    for (const fn of map.get(type) ?? []) fn({ type, target });
  };

  class FakeContext {
    constructor() {
      this.state = "suspended";
      this.currentTime = 0;
      this.asked = []; // every resume and suspend it was asked for, in order
      this.heard = [];
      this.frozen = false; // says "running", clock stands still
      this.heals = true; // suspending and resuming it unfreezes it
      this.refuses = false; // resume is refused
      this.needsHand = false; // resume is refused unless a finger asks: lifting it, a click, a key
      this.deaf = false; // resume is accepted and does nothing
      this.stubborn = false; // resume only works after a suspend
      made.push(this);
    }
    addEventListener(type, fn) {
      if (type === "statechange") this.heard.push(fn);
    }
    set(state) {
      if (state === this.state) return;
      this.state = state;
      for (const fn of this.heard) fn({ type: "statechange" });
    }
    resume() {
      this.asked.push("resume");
      if (this.refuses || (this.needsHand && !finger)) return Promise.reject(Object.assign(new Error("not now"), { name: "InvalidStateError" }));
      if (this.deaf || (this.stubborn && !this.stopped)) return new Promise(() => {}); // never answered
      if (this.stopped && this.heals) this.frozen = false;
      this.stopped = false;
      this.set("running");
      return Promise.resolve();
    }
    suspend() {
      this.asked.push("suspend");
      this.stopped = true;
      if (this.state === "running" || this.state === "suspended") this.set("suspended");
      return Promise.resolve();
    }
    close() {
      this.set("closed");
      return Promise.resolve();
    }
  }

  const body = { children: [], appendChild(node) { this.children.push(node); } }; // prettier-ignore
  const window = {
    AudioContext: FakeContext,
    webkitAudioContext: FakeContext,
    performance: { now: () => clock },
    location: { search },
    setTimeout: (fn, ms = 0) => (timers.set(++ids, { at: clock + ms, fn }), ids),
    setInterval: (fn, ms) => (timers.set(++ids, { at: clock + ms, fn, every: ms }), ids),
    addEventListener: listen(on.win),
  };
  const document = {
    get visibilityState() { return hidden ? "hidden" : "visible"; }, // prettier-ignore
    hasFocus: () => focus,
    addEventListener: listen(on.doc),
    createElement: () => ({ style: {}, textContent: "" }),
    body,
  };
  const navigator = { userAgent: agent, platform: /iPhone/.test(agent) ? "iPhone" : "Linux x86_64", maxTouchPoints: /iPhone/.test(agent) ? 5 : 0 };

  const early = before ? before(FakeContext) : null; // something the page made before the script was there
  vm.runInNewContext(source, { window, document, navigator });

  /** Time passes, in hundredths of a second: clocks of running contexts move, timers that are due go off. */
  const advance = (ms) => {
    for (const end = clock + ms; clock < end; ) {
      clock += 10;
      for (const ctx of made) if (ctx.state === "running" && !ctx.frozen) ctx.currentTime += 0.01;
      for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
        if (timer.at > clock || !timers.has(id)) continue;
        if (timer.every) timer.at += timer.every;
        else timers.delete(id);
        timer.fn();
      }
    }
  };
  return {
    window,
    document,
    made,
    early,
    advance,
    make: () => new window.AudioContext(),
    /** The page goes to the back: another app, the lock screen. What the page does about it happens in `then`. */
    leave(then) {
      hidden = true;
      focus = false;
      fire(on.win, "blur", window);
      fire(on.doc, "visibilitychange", document);
      then?.();
    },
    back() {
      hidden = false;
      focus = true;
      fire(on.doc, "visibilitychange", document);
      fire(on.win, "focus", window);
    },
    /** Another window gets the keyboard; the page stays visible. */
    blur(then) {
      focus = false;
      fire(on.win, "blur", window);
      then?.();
    },
    refocus() {
      focus = true;
      fire(on.win, "focus", window);
    },
    /** Inside the page the focus goes from one thing to another, as it does when a button is pressed. */
    shift() {
      fire(on.win, "blur", { button: true });
      fire(on.win, "focus", { button: true });
    },
    /** One tap is several events. A phone takes the finger being lifted, and the click, for the visitor's wish. */
    tap() {
      this.down();
      this.up();
    },
    down() {
      for (const type of ["pointerdown", "touchstart"]) fire(on.win, type);
    },
    up() {
      finger = true;
      for (const type of ["pointerup", "touchend", "click"]) fire(on.win, type);
      finger = false;
    },
    /** What the page itself does when it is tapped. */
    byHand(what) {
      finger = true;
      try {
        return what();
      } finally {
        finger = false;
      }
    },
    ready: () => fire(on.doc, "DOMContentLoaded"),
    known: () => window.whattheaiSound.contexts(),
    report: () => window.whattheaiSound.report(),
    body,
  };
}
/** A context the page has started, the way an edition does it with the first tap. */
function started(w) {
  const ctx = w.make();
  w.tap();
  ctx.resume();
  w.advance(1500);
  assert.equal(ctx.state, "running");
  ctx.asked.length = 0;
  return ctx;
}
const count = (ctx, what) => ctx.asked.filter((asked) => asked === what).length;

test("a context is known from the moment it is made, and stays what the page made", () => {
  const w = world();
  assert.equal(w.window.webkitAudioContext, w.window.AudioContext, "both names lead to the same thing");
  const ctx = w.make();
  assert.equal(w.made.length, 1);
  assert.equal(w.made[0], ctx);
  assert.equal(ctx.constructor.name, "FakeContext");
  assert.ok(ctx instanceof w.window.AudioContext);
  assert.deepEqual(Array.from(w.known(), (it) => [it.context === ctx, it.state, it.wanted]), [[true, "suspended", false]]);
  // a context that was never started is not started by this script either
  w.tap();
  w.advance(5000);
  assert.deepEqual(ctx.asked, []);
  ctx.close();
  assert.equal(w.known().length, 0, "a closed one is forgotten");
});

test("a context the page made before the script was there is known as soon as the page asks something of it", () => {
  const w = world({ before: (Context) => new Context() });
  assert.equal(w.known().length, 0);
  w.early.resume();
  assert.deepEqual(Array.from(w.known(), (it) => [it.context === w.early, it.state, it.wanted]), [[true, "running", true]]);
});

test("an iPhone interrupts a context when the page is left: back in front it runs again with the next tap, though the page never asks", () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  ctx.set("interrupted");
  w.advance(8000);
  assert.deepEqual(ctx.asked, [], "nothing is asked of it while nobody looks");
  // back in front, the system does not start it again, and refuses a resume that no finger asked for
  ctx.needsHand = true;
  w.back();
  w.advance(12000);
  assert.equal(ctx.state, "interrupted");
  assert.ok(count(ctx, "resume") >= 3, "it was asked a few times by itself");
  assert.ok(count(ctx, "resume") <= 6, `and then waits for a tap instead of asking for ever (${count(ctx, "resume")} times)`);
  assert.equal(count(ctx, "suspend"), 0);
  ctx.asked.length = 0;
  w.tap();
  assert.equal(ctx.state, "running", "the tap does it");
  assert.deepEqual(ctx.asked, ["suspend", "resume"], "suspended as the finger goes down, resumed as it is lifted");
  // started by a finger, it is believed: nothing more is done to it
  for (let i = 0; i < 10; i++) (w.advance(400), w.tap());
  assert.deepEqual(ctx.asked, ["suspend", "resume"]);
  assert.equal(w.known()[0].restarted, 0);
});

test("where the system lets it, the context runs again when the page comes back, without a tap", () => {
  const w = world(), ctx = started(w);
  w.leave();
  ctx.set("interrupted");
  w.advance(3000);
  w.back();
  w.advance(50);
  assert.equal(ctx.state, "running");
});

test("what the page suspends while it is in front is left alone: that is a sound switch", () => {
  for (const agent of [DESKTOP, IPHONE]) {
    const w = world({ agent }), ctx = started(w);
    w.shift(); // pressing the switch moves the focus inside the page: that is not leaving
    w.tap();
    ctx.suspend(); // the visitor turned the sound off
    ctx.asked.length = 0;
    w.advance(4000);
    w.tap();
    w.leave();
    w.advance(3000);
    w.back();
    w.advance(4000);
    w.tap();
    w.advance(2000);
    assert.deepEqual(ctx.asked, [], "nobody turns it on again behind the visitor's back");
    assert.equal(ctx.state, "suspended");
    assert.equal(w.known()[0].wanted, false);
    // until the page itself resumes it
    ctx.resume();
    assert.equal(ctx.state, "running");
    assert.equal(w.known()[0].wanted, true);
  }
});

test("what the page suspends because it is being left runs again when it is back", () => {
  const w = world(), ctx = started(w);
  w.leave(() => ctx.suspend()); // as an edition does when its tab is hidden
  assert.equal(ctx.state, "suspended");
  assert.equal(w.known()[0].wanted, true, "it was not turned off, only put down");
  w.advance(5000);
  assert.equal(count(ctx, "resume"), 0);
  w.back();
  w.advance(50);
  assert.equal(ctx.state, "running");
});

test("a page that stops its sound when another window gets the keyboard has it back with the keyboard, not before", () => {
  const w = world(), ctx = started(w);
  w.blur(() => ctx.suspend());
  w.advance(6000);
  assert.equal(ctx.state, "suspended", "the page is still looked at, from another window: its sound stays stopped");
  assert.equal(count(ctx, "resume"), 0);
  w.refocus();
  w.advance(50);
  assert.equal(ctx.state, "running");
});

test("a context that says it runs while its clock stands still is suspended and resumed, once", () => {
  const w = world(), ctx = started(w);
  ctx.frozen = true;
  w.advance(2500);
  assert.deepEqual(ctx.asked.slice(0, 2), ["suspend", "resume"]);
  assert.equal(ctx.state, "running");
  assert.equal(ctx.frozen, false);
  const before = ctx.currentTime;
  w.advance(10000);
  assert.ok(ctx.currentTime > before + 9, "its clock moves again");
  assert.deepEqual(ctx.asked, ["suspend", "resume"], "and a clock that moves is left alone");
  assert.equal(w.known()[0].restarted, 1);
});

test("a clock that cannot be started is not hammered at: three times, then again when a finger asks", () => {
  const w = world(), ctx = started(w);
  ctx.frozen = true;
  ctx.heals = false;
  w.advance(30000);
  assert.equal(count(ctx, "suspend"), 3);
  w.tap();
  w.advance(400);
  assert.equal(count(ctx, "suspend"), 4);
});

test("on an iPhone a context that claims to be running after the page came back is suspended and resumed with the next tap, once", () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  w.advance(4000);
  w.back(); // the system says nothing changed: it is "running", its clock moves
  w.advance(3000);
  assert.deepEqual(ctx.asked, [], "nothing happens to it by itself");
  ctx.needsHand = true; // and it is a finger that starts it again
  w.down();
  assert.deepEqual(ctx.asked, ["suspend"], "the finger goes down: it is stopped");
  assert.equal(ctx.state, "suspended");
  w.advance(90);
  assert.deepEqual(ctx.asked, ["suspend"], "and stays stopped while the finger is down");
  w.up();
  assert.deepEqual(ctx.asked, ["suspend", "resume"], "the finger is lifted: it is started");
  assert.equal(ctx.state, "running");
  for (let i = 0; i < 20; i++) (w.tap(), w.advance(300));
  assert.deepEqual(ctx.asked, ["suspend", "resume"], "once is enough");
  assert.equal(w.known()[0].restarted, 1);
  // and elsewhere it is believed
  const d = world(), other = started(d);
  d.leave();
  d.advance(4000);
  d.back();
  d.advance(3000);
  d.tap();
  d.advance(1000);
  assert.deepEqual(other.asked, []);
});

test("a finger that goes down and is never lifted does not leave the sound stopped", () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  w.advance(2000);
  w.back();
  w.advance(1000);
  w.down(); // and then the finger slides off, or the page is scrolled: nothing is lifted on it
  assert.equal(ctx.state, "suspended");
  w.advance(300);
  assert.equal(ctx.state, "suspended");
  w.advance(200);
  assert.equal(ctx.state, "running", "after four tenths of a second it is started without the finger");
  assert.deepEqual(ctx.asked, ["suspend", "resume"]);
});

test("what the page asks for while its context is stopped for a moment waits for that moment to end", async () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  w.advance(2000);
  w.back();
  w.advance(1000);
  w.down();
  // the edition's own handler for the same finger: it finds its context stopped and resumes it, as it should
  let answered = false;
  const asked = ctx.resume().then(() => (answered = true));
  assert.deepEqual(ctx.asked, ["suspend"], "the page's wish is kept, not passed on yet");
  assert.equal(ctx.state, "suspended");
  await Promise.resolve();
  assert.equal(answered, false);
  w.up();
  assert.deepEqual(ctx.asked, ["suspend", "resume"], "one resume, by the finger");
  await asked;
  assert.equal(answered, true, "and the page is told");
  assert.equal(ctx.state, "running");
});

test("a context that only starts after it was suspended starts with the first tap", () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  ctx.set("interrupted");
  w.advance(3000);
  ctx.stubborn = true; // as some versions of iOS: a resume alone is accepted and nothing happens
  ctx.needsHand = true;
  w.back();
  w.advance(5000);
  assert.equal(ctx.state, "interrupted", "asking alone does not start it");
  assert.equal(count(ctx, "suspend"), 0);
  w.tap();
  assert.equal(ctx.state, "running");
});

test("a context that takes several taps is not suspended with each of them", () => {
  const w = world({ agent: IPHONE }), ctx = started(w);
  w.leave();
  ctx.set("interrupted");
  w.advance(3000);
  ctx.deaf = true; // whatever is asked, nothing happens
  w.back();
  w.advance(3000);
  ctx.asked.length = 0;
  for (let i = 0; i < 8; i++) (w.tap(), w.advance(200));
  assert.equal(count(ctx, "suspend"), 1, "eight taps in under two seconds");
  assert.equal(count(ctx, "resume"), 8, "each of them asks");
  ctx.deaf = false;
  w.tap();
  assert.equal(ctx.state, "running");
});

test("an edition that only resumes what is called suspended gets its sound back all the same", () => {
  // what the shared kit did before, and what several editions still do
  const w = world({ agent: IPHONE }), ctx = started(w);
  const unlock = () => ctx.state === "suspended" && ctx.resume();
  w.leave();
  ctx.set("interrupted");
  w.advance(5000);
  ctx.needsHand = true;
  w.back();
  w.advance(2000);
  assert.equal(w.byHand(unlock), false, "the edition finds nothing to do: it is not called suspended");
  assert.equal(ctx.state, "interrupted");
  w.tap();
  assert.equal(ctx.state, "running");
});

test("?soundcheck shows on the page what is known; without it nothing is added to the page", () => {
  const quiet = world();
  quiet.ready();
  quiet.advance(2000);
  assert.equal(quiet.body.children.length, 0);
  const w = world({ agent: IPHONE, search: "?soundcheck" });
  w.ready();
  assert.equal(w.body.children.length, 1);
  w.advance(600);
  assert.match(w.body.children[0].textContent, /^sound check: page in front, iPhone or iPad\nno sound has been made yet$/);
  const ctx = started(w);
  w.leave();
  ctx.set("interrupted");
  w.advance(1000);
  w.back();
  w.advance(600);
  const text = w.body.children[0].textContent;
  assert.match(text, /context 1: running, clock \d+\.\d moves, should run, resumed \d+x, restarted 0x/);
  assert.match(text, /state: interrupted/);
  assert.match(text, /back: resume \(it was interrupted\)/);
  assert.equal(w.report().split("\n")[0], "sound check: page in front, iPhone or iPad");
});

test("every edition has the script in its head, once, and the build script puts it there", () => {
  const catalog = JSON.parse(readFileSync(new URL("../seo/catalog.json", import.meta.url), "utf8"));
  const builder = readFileSync(new URL("../scripts/build-guides.py", import.meta.url), "utf8");
  const tag = builder.match(/^SOUND = '(<script src="\/js\/common\/sound\.js\?v=\d+"><\/script>)'$/m)?.[1];
  assert.ok(tag, "the build script names it");
  let pages = 0;
  for (const title of catalog)
    for (const version of title.versions) {
      const html = readFileSync(new URL(`..${version.path}`, import.meta.url), "utf8");
      const at = html.indexOf(tag);
      assert.ok(at > 0, `${version.path} loads the script`);
      assert.equal(html.indexOf(tag, at + 1), -1, `${version.path} loads it once`);
      assert.ok(at < html.indexOf("</head>"), `${version.path} loads it in its head, before anything of its own in the page runs`);
      assert.ok(at < html.indexOf('src="/js/sign/sign.js'), `${version.path}: before the sign`);
      pages++;
    }
  assert.ok(pages >= 33);
  // an ordinary script: a module or a deferred one would come too late for an edition that makes its context at once
  assert.ok(!/sound\.js[^>]*(defer|async|type="module")/.test(tag) && !/<script (defer|async|type="module")[^>]*sound\.js/.test(tag));
});

test("the shared kit resumes a context whatever its state is called", () => {
  const kit = readFileSync(new URL("../js/fable/kit.js", import.meta.url), "utf8");
  assert.ok(!/state === "suspended"\) this\.ctx\.resume/.test(kit), "not only one that is called suspended");
  assert.match(kit, /state !== "running" && state !== "closed"\) this\.ctx\.resume\(\)/);
});

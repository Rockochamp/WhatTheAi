// Sound that comes back.
//
// On an iPhone or iPad a page's sound is taken away when the page is left: for another app, the lock screen, a
// call. Coming back does not reliably bring it back, and what is wrong differs from one version of iOS to the next:
//
//   - Web Audio there has a state of its own, "interrupted". An edition that asks "is it suspended?" before it
//     resumes never resumes a context in that state, and stays silent until the page is loaded again.
//   - resume() asked for at the moment the page comes back may be refused, or never answered at all. It is
//     answered when it is asked for from a tap.
//   - A context can say "running" while its clock stands still and nothing is heard. Suspending it and resuming it
//     starts it again.
//
// (WebKit's own reports: bugs 202846, 263627, 276016, 281566 and 291892.)
//
// This script looks after every AudioContext a page makes, whoever wrote the page:
//
//   - It notes what the page wants. A context the page suspends while it is in front (a sound switch) is left alone.
//     One that was running, or that the page suspended only because it was being left, should run again.
//   - When the page comes back such a context is resumed, whatever its state is called, and asked again a few times.
//   - If it still does not run, the next tap starts it: it is suspended as the finger goes down and resumed as the
//     finger is lifted. Some versions of iOS do not resume what was not suspended first, and to a phone only a
//     finger being lifted is the visitor's wish.
//   - On an iPhone or iPad, a context that says it is running after the page came back, without a finger having
//     started it, is not believed: the next tap stops and starts it in the same way, once. That costs as much sound
//     as the tap is long.
//   - While the page is in front it looks once a second: a context that should run and does not is asked again, and
//     one whose clock stands still is suspended and resumed.
//
// It is an ordinary script, not a module, and stands in an edition's head, so that it is there before the edition
// makes its context (scripts/build-guides.py puts it there). Add ?soundcheck to an edition's address to see what it
// sees: the state of each context, whether its clock moves, and what was last done about it.
(() => {
  "use strict";
  const win = window, doc = document;
  if (win.whattheaiSound) return;
  const kinds = [...new Set([win.AudioContext, win.webkitAudioContext].filter((kind) => typeof kind === "function"))];
  if (!kinds.length) return;

  /** An iPhone, iPad or iPod. (An iPad says it is a Mac; a Mac has no touchscreen.) */
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent || "") || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1);
  const now = () => win.performance.now();
  const away = () => doc.visibilityState === "hidden";
  const unfocused = () => typeof doc.hasFocus === "function" && !doc.hasFocus();

  /** Every context of this page, with what is known of it. */
  const kept = new Map();
  /** The last things that happened, for ?soundcheck. */
  const said = [];
  const say = (text) => {
    said.push(`${(now() / 1000).toFixed(1)}s ${text}`);
    if (said.length > 12) said.shift();
  };

  let leftAt = -1e9, // when the page was last left: hidden, or without the keyboard's attention
    backAt = -1e9, // when it last came back
    wasAway = false, // it was hidden since then, not only out of focus
    watching = 0,
    checking = 0;

  /** Is the page being left at this moment? What it does to its sound then, it does because it is leaving. */
  const leaving = () => away() || now() - leftAt < 1000;

  function keep(ctx, own) {
    let it = kept.get(ctx);
    if (it) return it;
    // wanted: the page means it to run. doubt: it may say "running" without being heard (see `back`).
    // tries: how often it was asked to run without a hand since it last ran. held: stopped here while a finger is
    // down, to be started when it is lifted. waiting: what the page asked for in that moment.
    it = { ctx, own, wanted: ctx.state === "running", clock: ctx.currentTime, clockAt: now(), tries: 0, kicks: 0, kickAt: -1e9, stoppedAt: -1e9, rousedAt: -1e9, byHand: false, doubt: false, held: 0, waiting: [], resumed: 0, restarted: 0 };
    kept.set(ctx, it);
    try {
      ctx.addEventListener("statechange", () => {
        const state = ctx.state;
        say(`state: ${state}`);
        if (state === "running") {
          it.wanted = true;
          it.tries = 0;
          it.clock = ctx.currentTime;
          it.clockAt = now();
        } else if (state === "closed") kept.delete(ctx);
        else if (state === "interrupted") it.doubt = true; // the system took the sound away: look twice at what it gives back
      });
    } catch {
      /* a context that tells nothing is looked at once a second all the same */
    }
    if (!watching) watching = win.setInterval(() => look("watch"), 1000);
    return it;
  }
  const alive = (it) => it.ctx.state !== "closed" || (kept.delete(it.ctx), false);

  /** What the page asked for while its context was stopped here is answered. */
  const answer = (waiting) => waiting.splice(0).forEach((told) => told());

  /** Asks a context that should be running to run. `byHand`: from a tap or a key, the moment a phone allows it. */
  function rouse(it, why, byHand = false) {
    const t = now();
    // one tap is several events: asking once for each is enough, but asking by hand counts for more than asking without
    if (t - it.rousedAt < 80 && (it.byHand || !byHand)) return answer(it.waiting);
    it.rousedAt = t;
    it.byHand = byHand;
    if (byHand) it.doubt = false; // started by a finger, it is a fresh start and is believed
    else it.tries++;
    it.resumed++;
    say(`${why}: resume (it was ${it.ctx.state})`);
    // what the page asked for while the context was stopped here is answered with this
    const waiting = it.waiting.splice(0), told = () => answer(waiting);
    try {
      const done = it.own.resume.call(it.ctx);
      if (done && done.then) done.then(told, (error) => (say(`resume refused: ${(error && error.name) || error}`), told()));
      else told();
    } catch (error) {
      say(`resume failed: ${(error && error.name) || error}`);
      told();
    }
    if (waiting.length) win.setTimeout(told, 1000); // a resume that is never answered does not keep the page waiting
  }

  /**
   * Suspends a context, whatever the page thinks of it: only ever as the first half of starting it again. With
   * `hold` a finger has just gone down: the context stays stopped until that finger is lifted, which is the moment
   * a phone lets it start, or for four tenths of a second if nothing is lifted.
   */
  function stop(it, why, hold = false) {
    const t = (it.stoppedAt = now());
    say(`${why}: suspend (it was ${it.ctx.state})`);
    try {
      const done = it.own.suspend.call(it.ctx);
      if (done && done.catch) done.catch(() => {});
    } catch {
      /* then it is resumed without having been suspended, which does no harm */
    }
    if (!hold) return;
    it.held = t;
    win.setTimeout(() => it.held === t && release(it, "no finger was lifted"), 400);
  }
  function release(it, why, byHand = false) {
    it.held = 0;
    if (it.wanted && !away() && alive(it)) rouse(it, why, byHand);
    else answer(it.waiting);
  }

  /**
   * A context that says it runs and is not heard: suspended, and resumed a moment later, which starts it again. Not
   * twice within a second and a half.
   */
  function restart(it, why, hold = false) {
    const t = now();
    if (t - it.kickAt < 1500) return;
    it.kickAt = t;
    it.kicks++;
    it.restarted++;
    it.doubt = false;
    stop(it, why, hold);
    // If this resume is refused for want of a finger, the next tap asks again.
    if (!hold) win.setTimeout(() => release(it, "restart"), 160);
  }

  /** Between being suspended here and being resumed, a context is left in peace: the pause is what starts it again. */
  const resting = (it, t) => it.held || t - it.kickAt < 150;

  /** Does its clock stand still? A running context's clock moves; two looks more than half a second apart tell. */
  function stands(it, t) {
    const time = it.ctx.currentTime;
    if (time === it.clock) return t - it.clockAt > 600;
    it.clock = time;
    it.clockAt = t;
    it.kicks = 0;
    return false;
  }

  /** Once a second, and a few times after coming back: is everything that should run running, and its clock moving? */
  function look(why) {
    if (away()) return;
    const t = now();
    for (const it of [...kept.values()]) {
      if (!alive(it) || !it.wanted || resting(it, t)) continue;
      if (it.ctx.state !== "running") {
        // A few times without a hand, and not while the page is only looked at from another window: a page may have
        // stopped its sound for that. If the device wants a tap first, the next tap does it.
        if (it.tries < 6 && !unfocused()) rouse(it, why);
      } else if (stands(it, t) && it.kicks < 3) restart(it, "its clock stands still");
    }
  }

  /** With every tap and key. A finger going down is not yet a tap to a phone; lifting it, a click and a key are. */
  function hand(event) {
    if (away()) return;
    const t = now(), tap = !/down$|start$/.test(event.type) || event.type === "keydown";
    for (const it of [...kept.values()]) {
      if (!alive(it) || !it.wanted) continue;
      if (it.held) {
        if (tap) release(it, event.type, true);
      } else if (resting(it, t)) continue;
      else if (it.ctx.state === "running") {
        if (it.doubt || stands(it, t)) restart(it, event.type, !tap);
      } else if (tap) rouse(it, event.type, true);
      // the finger goes down: stopped first, so that lifting it starts it (not with every tap, should it take several)
      else if (t - it.stoppedAt > 2000) stop(it, event.type, true);
    }
  }

  function gone() {
    leftAt = now();
    if (away() && !wasAway) {
      wasAway = true;
      say("left");
    }
  }

  function back() {
    if (away()) return;
    const t = now(), first = t - backAt > 400; // becoming visible, getting the focus and being shown arrive together
    backAt = t;
    for (const it of kept.values()) {
      // time that passed while nobody looked says nothing about a clock
      it.clock = it.ctx.currentTime;
      it.clockAt = t;
      if (!first) continue;
      it.tries = 0;
      it.kicks = 0;
      if (apple && wasAway && it.wanted) it.doubt = true;
    }
    if (!first) return;
    if (wasAway) say("back");
    wasAway = false;
    for (const ms of [0, 300, 1000, 2200]) win.setTimeout(() => look("back"), ms);
  }

  for (const kind of kinds) {
    const proto = kind.prototype, own = { resume: proto.resume, suspend: proto.suspend, close: proto.close };
    if (typeof own.resume !== "function" || typeof own.suspend !== "function") continue;
    // What the page asks of a context says what it wants of it.
    proto.resume = function () {
      const it = keep(this, own);
      it.wanted = true;
      if (!checking) checking = win.setTimeout(() => ((checking = 0), look("after resume")), 400);
      // While it is stopped here for a moment, the page's wish waits for that moment to end: the pause is the point.
      if (resting(it, now())) return new Promise((told) => it.waiting.push(told));
      return own.resume.apply(this, arguments);
    };
    proto.suspend = function () {
      const it = keep(this, own), mine = !leaving();
      if (mine) it.wanted = false;
      say(mine ? "the page suspends it" : "the page suspends it on leaving");
      return own.suspend.apply(this, arguments);
    };
    if (typeof own.close === "function")
      proto.close = function () {
        kept.delete(this);
        return own.close.apply(this, arguments);
      };
    // A context is known from the moment it is made.
    const made = new Proxy(kind, {
      construct(target, args, fresh) {
        const ctx = Reflect.construct(target, args, fresh);
        try {
          keep(ctx, own);
        } catch {
          /* the page gets its context either way */
        }
        return ctx;
      },
    });
    for (const name of ["AudioContext", "webkitAudioContext"]) if (win[name] === kind) win[name] = made;
  }

  doc.addEventListener("visibilitychange", () => (away() ? gone() : back()), true);
  // The window's own blur and focus only: a button that loses the focus inside the page is nobody leaving.
  // (A page being hidden or shown is told to the window with the document as its target.)
  const whole = (event) => event.target === win || event.target === doc;
  for (const name of ["pagehide", "blur"]) win.addEventListener(name, (event) => whole(event) && gone());
  for (const name of ["pageshow", "focus"]) win.addEventListener(name, (event) => whole(event) && back());
  for (const name of ["pointerdown", "pointerup", "mousedown", "touchstart", "touchend", "click", "keydown"]) win.addEventListener(name, hand, { capture: true, passive: true });

  /** What is known, as text: ?soundcheck shows it on the page. */
  function report() {
    const lines = [`sound check: page ${away() ? "hidden" : unfocused() ? "visible, not in focus" : "in front"}${apple ? ", iPhone or iPad" : ""}`];
    let n = 0;
    for (const it of kept.values()) {
      const moves = it.ctx.currentTime !== it.shown;
      it.shown = it.ctx.currentTime;
      lines.push(`context ${++n}: ${it.ctx.state}, clock ${it.ctx.currentTime.toFixed(1)} ${moves ? "moves" : "stands"}, ${it.wanted ? "should run" : "left alone"}, resumed ${it.resumed}x, restarted ${it.restarted}x`);
    }
    if (!n) lines.push("no sound has been made yet");
    return [...lines, ...said].join("\n");
  }
  if (/[?&]soundcheck\b/.test(win.location.search))
    doc.addEventListener("DOMContentLoaded", () => {
      const box = doc.createElement("pre");
      box.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:2147483647;margin:0;padding:6px 8px;max-width:calc(100vw - 12px);box-sizing:border-box;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.8);border-radius:6px;pointer-events:none;white-space:pre-wrap";
      doc.body.appendChild(box);
      win.setInterval(() => (box.textContent = report()), 500);
    });

  win.whattheaiSound = { report, contexts: () => [...kept.values()].map((it) => ({ context: it.ctx, state: it.ctx.state, wanted: it.wanted, doubt: it.doubt, resumed: it.resumed, restarted: it.restarted })) };
})();

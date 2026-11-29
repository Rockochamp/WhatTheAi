// Yes! I Said It. — is a person writing?
//
// Before a statement goes to the board, Cloudflare Turnstile checks that a
// person is sending it and hands the page a token. The site's service has
// that token confirmed before it keeps the statement (api/src/person.js).
//
// The check runs out of sight, from the moment somebody starts to write, and
// most people never see any of it. When Turnstile wants something from the
// writer (a box to tick), has failed, or is still not through a few seconds
// after they pressed send, a small sheet opens in front of the page with
// Turnstile's own widget in it. It closes by itself once the check is through.
//
// Nothing is loaded from Cloudflare until somebody starts to write. No edition
// does anything for this: /js/said/board.js asks for the token when a
// statement is sent.

/**
 * The public key of the site's Turnstile widget (Cloudflare dashboard,
 * Turnstile). Its secret counterpart is a secret of the service and is not
 * in this repository. Without a key here there is no check.
 */
export const SITE_KEY = "0x4AAAAAAGYeQeF1jBOgtawB";

/** What a token is for. The service keeps a statement only with a token made for this (api/src/person.js). */
export const ACTION = "said";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** A token is good for five minutes. One made ahead of time is used for four. */
const FRESH_MS = 4 * 60_000;
/** How long somebody who has pressed send waits before they are shown what is going on. */
const GRACE_MS = 6_000;
/** How long Turnstile itself may take to arrive before the page stops waiting for it. */
const LOAD_MS = 15_000;
const WRITING = "textarea, input[type=text], input:not([type]), [contenteditable]";

export class CheckError extends Error {
  /**
   * @param {string} code  "check_blocked": Turnstile could not be loaded. "check_cancelled": the writer closed
   *        the sheet. "check_failed": the check could not be run.
   */
  constructor(code) {
    super(code);
    this.name = "CheckError";
    this.code = code;
  }
}

// The sheet. It lives in a shadow root, so no edition's styles reach it and it looks the same in
// all of them; the colours are the device's own. Turnstile's widget is a child of the host and is
// shown through the slot.
const SHEET = `
<style>
  dialog {
    box-sizing: border-box;
    width: min(340px, calc(100vw - 16px));
    max-width: none;
    margin: auto;
    padding: 22px 0 10px;
    border: 1px solid rgba(128, 128, 128, 0.35);
    border-radius: 14px;
    background: Canvas;
    color: CanvasText;
    color-scheme: light dark;
    font: 16px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    text-align: center;
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
  h2 { margin: 0 20px 6px; font-size: 17px; font-weight: 650; line-height: 1.3; text-wrap: balance; }
  h2:focus { outline: none; }
  p { margin: 0 20px; font-size: 15px; opacity: 0.8; text-wrap: balance; }
  button {
    min-height: 44px;
    padding: 8px 18px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 15px;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  button:focus-visible { outline: 2px solid Highlight; outline-offset: -2px; }
</style>
<dialog aria-labelledby="title" aria-describedby="what">
  <h2 id="title" tabindex="-1">Checking that a person is writing</h2>
  <p id="what">If a box shows up below, tick it. Your words are posted right after.</p>
  <slot></slot>
  <button type="button">Cancel</button>
</dialog>`;

/**
 * Opens the sheet in front of everything on the page, an edition's own dialog included:
 *   { slot, left, close(), remove() }
 * `slot` is where Turnstile's widget goes. `left` resolves when the writer leaves the sheet
 * (Cancel, Escape). `close()` hides it, `remove()` takes it off the page.
 */
function openSheet(page) {
  const host = page.createElement("div");
  host.dataset.whattheaiCheck = "sheet";
  host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = SHEET;
  const slot = page.createElement("div");
  slot.style.cssText = "width:300px;max-width:100%;min-height:65px;margin:16px auto 6px;";
  host.append(slot);
  page.body.append(host);
  const dialog = root.querySelector("dialog");
  let leave;
  const left = new Promise((resolve) => (leave = resolve));
  root.querySelector("button").addEventListener("click", () => leave());
  dialog.addEventListener("cancel", (event) => (event.preventDefault(), leave()));
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  return {
    slot,
    left,
    close() {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    },
    remove: () => host.remove(),
  };
}

const defer = (work) => setTimeout(work, 0);

/**
 * The check for one page. Answers null where there is nothing to check with:
 * no key, or no page.
 *
 *   prepare()  Starts a check ahead of time, out of sight, so its token is
 *              there when a statement is sent. Costs nothing when one is
 *              already under way.
 *   token()    A token for one statement. Rejects with a CheckError.
 *   watch()    Calls prepare() when somebody starts to write on the page.
 *
 * @param {object} [options]  For tests: { siteKey, page, now, grace, loadWithin, sheet }.
 */
export function createHuman({ siteKey = SITE_KEY, page = globalThis.document, now = () => Date.now(), grace = GRACE_MS, loadWithin = LOAD_MS, sheet = openSheet } = {}) {
  if (!siteKey || !page) return null;
  const view = page.defaultView ?? globalThis;
  let loading = null;
  let ahead = null;
  let asking = Promise.resolve();

  /** Turnstile itself, loaded once. */
  function load() {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      if (view.turnstile) return resolve(view.turnstile);
      const script = page.createElement("script");
      const timer = setTimeout(() => reject(new CheckError("check_blocked")), loadWithin);
      const arrived = (settle, value) => (clearTimeout(timer), settle(value));
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => (view.turnstile ? arrived(resolve, view.turnstile) : arrived(reject, new CheckError("check_blocked")));
      script.onerror = () => arrived(reject, new CheckError("check_blocked"));
      page.head.append(script);
    });
    // Not loaded (a content blocker, no connection): the next statement tries again.
    loading.catch(() => (loading = null));
    return loading;
  }

  /**
   * One run of Turnstile in `holder`: { token, cancel(code) }. `token` is a promise of the token.
   *
   * A quiet run shows nothing and ends as soon as it cannot go on by itself: with "check_asks"
   * when Turnstile wants something from the writer, with "check_failed" when it fails. A run in
   * the sheet stays with the writer instead: Turnstile shows there what it needs or what went
   * wrong and tries again by itself, until it is through or the writer leaves.
   *
   * When the run is over, its widget is taken away and then `tidy` is called.
   */
  function run(holder, quiet, tidy) {
    let settle;
    let over = false;
    let clear = () => {};
    const token = new Promise((resolve, reject) => (settle = { resolve, reject }));
    const finish = (how, value) => {
      if (over) return;
      over = true;
      settle[how](value);
      // Not from inside one of Turnstile's own callbacks: it is still at work on the widget there.
      defer(() => (clear(), tidy()));
    };
    const fail = (code = "check_failed") => finish("reject", new CheckError(code));
    load().then(
      (turnstile) => {
        if (over) return;
        let widget;
        clear = () => {
          try {
            turnstile.remove(widget);
          } catch {
            /* It was never there, or is gone already. */
          }
        };
        try {
          widget = turnstile.render(holder, {
            sitekey: siteKey,
            action: ACTION,
            appearance: quiet ? "interaction-only" : "always",
            "response-field": false,
            callback: (value) => (typeof value === "string" && value ? finish("resolve", value) : fail()),
            ...(quiet
              ? {
                  "before-interactive-callback": () => fail("check_asks"),
                  "timeout-callback": () => fail("check_asks"),
                  "unsupported-callback": () => fail(),
                  "error-callback": () => (fail(), true),
                }
              : { "error-callback": () => false }),
          });
        } catch {
          fail();
        }
      },
      (error) => finish("reject", error),
    );
    token.catch(() => {}); // reported where the token is asked for
    return { token, cancel: fail };
  }

  /** Out of sight, and out of the way of the keyboard and of screen readers. */
  function quietly() {
    const holder = page.createElement("div");
    holder.dataset.whattheaiCheck = "quiet";
    holder.inert = true;
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:fixed;left:0;bottom:0;width:0;height:0;overflow:hidden;pointer-events:none;";
    page.body.append(holder);
    return run(holder, true, () => holder.remove());
  }

  /** In front of the writer. */
  function ask() {
    return new Promise((resolve, reject) => {
      const open = sheet(page);
      const shown = run(open.slot, false, () => open.remove());
      shown.token.then(
        (token) => (open.close(), resolve(token)),
        (error) => (open.close(), reject(error)),
      );
      open.left.then(() => shown.cancel("check_cancelled"));
    });
  }

  /** What a quiet run comes to, for somebody who is waiting for it: not for longer than `grace`. */
  const soon = (promise) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new CheckError("check_asks")), grace);
      promise.then(
        (value) => (clearTimeout(timer), resolve(value)),
        (error) => (clearTimeout(timer), reject(error)),
      );
    });

  function prepare() {
    if (ahead && now() - ahead.at < FRESH_MS) return;
    ahead?.run.cancel();
    ahead = { at: now(), run: quietly() };
  }

  async function token() {
    prepare();
    const mine = ahead;
    ahead = null; // a token is used once
    try {
      return await soon(mine.run.token);
    } catch (error) {
      mine.run.cancel();
      if (error?.code === "check_blocked") throw error;
    }
    // One sheet at a time, should two statements ever be on their way together.
    return (asking = asking.then(ask, ask));
  }

  function watch() {
    const started = (event) => {
      if (event.target?.matches?.(WRITING)) prepare();
    };
    page.addEventListener("focusin", started);
    return () => page.removeEventListener("focusin", started);
  }

  return { prepare, token, watch };
}

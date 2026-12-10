// The whole screen for a game.
//
// A game is better without the browser's bars around it, and how it gets rid
// of them depends on where it runs:
//
//   "screen"  The browser can hand a page the whole screen and take it back
//             (the Fullscreen API): on a computer, on Android, on an iPad.
//             There the site's sign has a button that does both.
//   "home"    An iPhone. No browser on it can do that for anything but a
//             video. What has no bars there is an app on the Home Screen, and
//             this site is one when it is put there (/app.webmanifest). So the
//             button says how that is done, and does nothing else. The same
//             goes for a page on an iPad that was opened inside another app.
//   null      There is nothing to offer: the page already runs as such an
//             app, or it stands in a frame that was not allowed the screen,
//             or the browser knows neither way.
//
// No imports, and nothing of the browser outside what the functions are
// handed, so the tests run this file as it is.

/**
 * What a device's note (js/common/device.js) calls the two things an iPhone
 * is told once about all this: the sheet with the three steps, opened from the
 * sign in an edition, and the tip on the homepage.
 */
export const TOLD_SHEET = "full-screen";
export const TOLD_TIP = "home-screen";

/** The thing that fills the screen right now, or null. */
export const filling = (doc = document) => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

/** Whether this page may be given the whole screen. Safari called all of this "webkit…" until 16.4. */
export function canFill(doc = document) {
  const page = doc.documentElement;
  const allowed = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;
  return allowed === true && typeof (page?.requestFullscreen ?? page?.webkitRequestFullscreen) === "function";
}

/** Whether the browser says in so many words that it runs on an iPhone. */
export const namesIPhone = (nav = navigator) => /\b(iPhone|iPod)\b/.test(String(nav?.userAgent ?? ""));

/**
 * An iPhone or an iPad, whatever its browser calls itself. With "Request
 * Desktop Website" an iPhone says it is a Mac, and an iPad says so anyway; a
 * Mac has no screen to touch, though. This is only asked where the browser has
 * no screen to give: an iPad's Safari has, and never gets as far as this, but
 * a page opened inside another app on an iPad may not.
 */
export function isIOS(nav = navigator) {
  const says = String(nav?.userAgent ?? "");
  if (/\b(iPhone|iPod|iPad)\b/.test(says)) return true;
  return /\bMacintosh\b/.test(says) && (nav?.maxTouchPoints ?? 0) > 1;
}

/** Whether the page runs as an app of its own, opened from the Home Screen: without a browser's bars. */
export function standsAlone(win = window, nav = navigator) {
  if (nav?.standalone === true) return true; // what an iPhone says
  try {
    return win?.matchMedia?.("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)").matches === true;
  } catch {
    return false;
  }
}

/**
 * Which way to the whole screen this page has: "screen", "home" or null (see above).
 * @param {object} [where]  { doc, nav, win, framed } for tests; `framed` says the page stands in a frame.
 */
export function wayToFill({ doc = document, nav = navigator, win = window, framed = false } = {}) {
  if (canFill(doc)) return "screen";
  if (framed || standsAlone(win, nav)) return null;
  return isIOS(nav) ? "home" : null;
}

/**
 * Gives the page the whole screen. Has to be called from a press: no browser
 * does this unasked. Answers whether the page has the screen afterwards.
 */
export async function fill(doc = document) {
  const page = doc.documentElement;
  if (filling(doc)) return true;
  try {
    // On a phone the bar with the system's own buttons goes as well.
    if (page.requestFullscreen) await page.requestFullscreen({ navigationUI: "hide" });
    else await page.webkitRequestFullscreen();
  } catch {
    /* The browser said no: nothing changes. */
  }
  return !!filling(doc);
}

/** Gives the screen back. Answers whether the page still has it. */
export async function unfill(doc = document) {
  if (!filling(doc)) return false;
  try {
    if (doc.exitFullscreen) await doc.exitFullscreen();
    else await doc.webkitExitFullscreen();
  } catch {
    /* It was already given back. */
  }
  return !!filling(doc);
}

/**
 * Calls `told` whenever the page gets the screen or gives it back, however
 * that came about: the button, Escape, a swipe, the browser's own cross.
 * Answers with a function that stops it.
 */
export function watchFilling(told, doc = document) {
  const say = () => told(!!filling(doc));
  const names = ["fullscreenchange", "webkitfullscreenchange"];
  for (const name of names) doc.addEventListener(name, say);
  return () => names.forEach((name) => doc.removeEventListener(name, say));
}

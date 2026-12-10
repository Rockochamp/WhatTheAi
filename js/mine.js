// What this device has played.
//
// The homepage and the guides show the same collection to everyone. This file
// adds what the visitor's own browser remembers (js/common/device.js), in the
// room the page generator left for it: a tick on every version that was
// played, the visitor's best result under it, how much of the collection that
// is, and a mark on what arrived since the last visit. On the homepage it also
// fills in the row of daily runs: the time until the next one, the best result
// of the day and the days in a row the visitor has finished one. And an iPhone
// that has played here is told once how its games get the whole screen.
//
// Everything but the best result of the day comes from the browser's own
// storage and stays there. Every link works without this file.
import { ask, isLiveSite } from "./common/api.js?v=1";
import { createDevice, dayKey } from "./common/device.js?v=4";
import { count, screenOf, visitOf } from "./common/count.js?v=2";
import { TOLD_SHEET, TOLD_TIP, namesIPhone, wayToFill } from "./common/screen.js?v=1";
import { BOARDS } from "./rankings/boards.js?v=4";
import { hasOneBest, orderOf, resultOf } from "./rankings/result.js?v=1";

const figure = new Intl.NumberFormat("en-US");

/* ------------------------------------------------------------ one's best */

/**
 * The visitor's best result on a board, as a tile says it: "Your best 1,240".
 * Empty where the device has none, and for an edition with several boards (a
 * course, a table, a world) or a made-up ordering number, where one figure
 * would say nothing.
 */
export function bestLine(boardId, records, boards = BOARDS) {
  const board = boards[boardId];
  if (!hasOneBest(board) || !records.length) return "";
  const result = resultOf(board, records[0]?.[orderOf(board)]);
  return result ? `Your best ${result}` : "";
}

/* ------------------------------------------------------- ticks and marks */

const make = (root, tag, className, text) => Object.assign((root.ownerDocument ?? root).createElement(tag), { className, textContent: text });

/** Every link to an edition that the generator marked with the day it was added. */
const editionLinks = (root) => [...root.querySelectorAll("a[data-added][href]")];

/**
 * Ticks off the versions this device has played, writes the visitor's best
 * under them and marks what was added since the visit before this one.
 * Answers with the addresses of the versions that were played.
 * @param {number|null} before  When the visit before this one began.
 */
export function showPlayed(root, device, before = null) {
  const played = new Set();
  for (const link of editionLinks(root)) {
    const path = link.getAttribute("href");
    const board = link.dataset.board;
    const done = device.played(path, board);
    if (done) played.add(path);
    const item = link.closest("li") ?? link;
    item.classList.toggle("done", done);
    const line = item.querySelector("[data-mine]");
    if (line) line.textContent = done && board ? bestLine(board, device.records(board)) : "";
    item.querySelector(".flag.new")?.remove();
    const added = Date.parse(`${link.dataset.added}T00:00:00Z`);
    if (!done && before !== null && Number.isFinite(added) && added > before) {
      // On a picture the mark sits in its corner; in a list it follows the name.
      const flag = make(root, "span", "flag new", "New");
      const screen = item.querySelector(".screen");
      if (screen) screen.append(flag);
      else link.after(" ", flag);
    }
  }
  return played;
}

/** How much of the collection that is: one mark per edition, and the sentence beside them. */
export function showProgress(root, played) {
  for (const place of root.querySelectorAll("[data-progress]")) {
    const marks = [...place.querySelectorAll("[data-mark]")];
    let done = 0;
    for (const mark of marks) {
      const on = played.has(mark.dataset.mark);
      mark.classList.toggle("on", on);
      if (on) done += 1;
    }
    const text = place.querySelector("[data-progress-text]");
    if (text) text.textContent = done === marks.length ? `You have played all ${marks.length}.` : `You have played ${done} of ${marks.length}.`;
    place.hidden = done === 0;
  }
}

/* ------------------------------------------------------- the daily runs */

/** "8 h 12 min", "12 min": how long until the day (UTC) is over. The spaces do not break, so the time stays on one line. */
export function untilNextDay(now = Date.now()) {
  const minutes = Math.max(1, Math.ceil((Date.parse(`${dayKey(now)}T00:00:00Z`) + 864e5 - now) / 60_000));
  const h = Math.floor(minutes / 60);
  return (h ? `${h} h ${minutes % 60} min` : `${minutes} min`).replace(/ /g, "\u00a0");
}

/** The sentence under the last seven days. Empty for someone who never finished a daily run. */
export function streakLine({ days, today }, ever) {
  if (!ever) return "";
  if (days === 0) return "Finish one today to start a new streak.";
  if (days === 1) return today ? "Today’s is done. Come back tomorrow to make it two days in a row." : "You played yesterday. Finish one today to make it two days in a row.";
  return today ? `${days} days in a row.` : `${days} days in a row. Finish one today to keep it going.`;
}

export function showStreak(root, device, now = Date.now()) {
  const done = new Set(device.days);
  const today = dayKey(now);
  for (const place of root.querySelectorAll("[data-streak]")) {
    const text = streakLine(device.streak(today), done.size > 0);
    const squares = [...place.querySelectorAll(".week i")];
    squares.forEach((square, i) => {
      const day = dayKey(now - (squares.length - 1 - i) * 864e5);
      square.classList.toggle("on", done.has(day));
      square.classList.toggle("open", day === today && !done.has(day));
    });
    const line = place.querySelector("[data-streak-text]");
    if (line) line.textContent = text;
    place.hidden = !text;
  }
}

function showReset(root, now = Date.now()) {
  for (const place of root.querySelectorAll("[data-reset]")) place.textContent = `A new one starts in ${untilNextDay(now)}.`;
}

/** The best result of the day on a daily board, as its ticket says it. No names: only the number travels to the homepage. */
export function bestToday(boardId, answer, boards = BOARDS) {
  const board = boards[boardId];
  const score = answer?.rows?.[0]?.score;
  if (!board) return "";
  if (!Number.isFinite(score)) return "Nobody has finished today’s yet. Be the first.";
  return `Best today: ${resultOf(board, score) ?? figure.format(Math.floor(score))}`;
}

async function showBestToday(root) {
  if (!isLiveSite()) return;
  await Promise.all(
    [...root.querySelectorAll("a[data-daily]")].map(async (ticket) => {
      const line = ticket.querySelector("[data-best]");
      if (!line) return;
      try {
        line.textContent = bestToday(ticket.dataset.daily, await ask(`/v1/rankings/${ticket.dataset.daily}?scope=today&limit=1`));
      } catch {
        /* The ticket is complete without it. */
      }
    }),
  );
}

/* ------------------------------------------------------ the whole screen */

/**
 * A tip, once: on an iPhone no browser can give a game the whole screen, and
 * the site on the Home Screen has it (js/common/screen.js). The page generator
 * left the tip on the homepage, hidden. It is shown to an iPhone's browser
 * that has played something here, and it counts as said once it was in view
 * or put away with "Got it": after that it never comes back. Everyone else
 * never sees it; the answer stays under "Good to know" and in every
 * edition's sign.
 * Answers whether it is shown.
 * @param {object} [where]  { doc, nav, win, whenSeen } for tests.
 */
export function showHomeHint(root, device, played, where = {}) {
  const hint = root.querySelector("[data-app-hint]");
  if (!hint) return false;
  // The tip says "your iPhone", so it is for a browser that says it is on one. And whoever has read the
  // three steps in an edition's sign knows more than the tip says.
  const due = wayToFill(where) === "home" && namesIPhone(where.nav) && played.size > 0 && !device.wasTold(TOLD_TIP) && !device.wasTold(TOLD_SHEET);
  hint.hidden = !due;
  if (!due) return false;
  const said = () => device.setTold(TOLD_TIP);
  (where.whenSeen ?? whenSeen)(hint, said);
  hint.querySelector("[data-app-hint-close]")?.addEventListener(
    "click",
    () => {
      hint.hidden = true;
      said();
    },
    { once: true },
  );
  return true;
}

/** Calls `then` the first time most of an element is on the screen. A visitor who left before scrolling that far has not seen it. */
function whenSeen(element, then) {
  if (typeof IntersectionObserver !== "function") return then();
  const watcher = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      then();
    },
    { threshold: 0.6 },
  );
  watcher.observe(element);
}

/* -------------------------------------------------------------- the page */

function start() {
  const device = createDevice();
  const visit = device.arrive();
  const { before } = visit;
  count([visitOf(visit), screenOf(visit)]); // A visit that begins on one of the site's own pages is counted as one, like one that begins in an edition.
  const played = showPlayed(document, device, before);
  showProgress(document, played);
  showHomeHint(document, device, played);
  // "Surprise me" picks among what was not played yet (js/site.js).
  document.dispatchEvent(new Event("whattheai:marked"));
  if (document.querySelector("[data-reset]")) {
    showReset(document);
    showStreak(document, device);
    setInterval(() => !document.hidden && showReset(document), 30_000);
    showBestToday(document);
  }
  // Coming back from a game with the back button shows the page as it was left: read again.
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    showProgress(document, showPlayed(document, device, before));
    showStreak(document, device);
    document.dispatchEvent(new Event("whattheai:marked"));
  });
}

if (typeof document !== "undefined") start();

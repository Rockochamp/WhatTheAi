// What all visitors did and picked, on the site's own pages.
//
//   the homepage     last week's champions: the best result on each board
//                    between Monday and Sunday (UTC)
//   a guide          which version did it best: a pick anyone can make who
//                    has played two of them, and how the picks stand
//   the comparison   a version nobody built yet can be asked for
//
// All three are read from the site's service in one request each, and written
// into room the page generator left (scripts/build-guides.py). What this
// device picked is remembered on the device (js/common/device.js); the service
// only moves a number. A preview or a copy of a page asks nothing and sends
// nothing. Every link works without this file.
import { ask, isLiveSite } from "./common/api.js?v=1";
import { createDevice } from "./common/device.js?v=2";
import { BOARDS } from "./rankings/boards.js?v=2";
import { ANONYMOUS, cleanName, nameAllowed } from "./rankings/names.js?v=2";

const figure = new Intl.NumberFormat("en-US");
const make = (root, tag, className, text) => Object.assign((root.ownerDocument ?? root).createElement(tag), { className, textContent: text ?? "" });

/* ------------------------------------------------- last week's champions */

/** What a board's ordering number counts, where that is not simply points. */
const UNITS = { level: (n) => `level ${n}`, finalPawns: (n) => `${n} people`, kills: (n) => `${n} kills` };

/** "23 to 29 November", "30 November to 6 December": the week that began on this Monday. */
export function weekSpan(monday) {
  const start = Date.parse(`${monday}T00:00:00Z`);
  if (!Number.isFinite(start)) return "";
  const end = start + 6 * 864e5;
  const month = (ms) => new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(ms);
  const day = (ms) => new Date(ms).getUTCDate();
  return month(start) === month(end) ? `${day(start)} to ${day(end)} ${month(end)}` : `${day(start)} ${month(start)} to ${day(end)} ${month(end)}`;
}

/**
 * A champion as the homepage says it: { name, result }, or null where the
 * board's number would say nothing (a made-up ordering number) or the name
 * cannot be checked. A name the site would not show reads "Anonymous".
 * @param {string[]|undefined} blocklist  The site's list of words (js/common/blocklist.js).
 */
export function champion(boardId, row, blocklist, boards = BOARDS) {
  const board = boards[boardId];
  if (!board || !row || !Number.isFinite(row.score) || row.score < 0 || !Array.isArray(blocklist)) return null;
  const order = board.order ?? "score";
  if (order !== "score" && !UNITS[order]) return null;
  const n = figure.format(Math.floor(row.score));
  const name = cleanName(row.name);
  return { name: name && name !== ANONYMOUS && nameAllowed(name, blocklist) ? name : ANONYMOUS, result: UNITS[order] ? UNITS[order](n) : n };
}

/**
 * Writes the champions into the homepage, a block per game in the order of
 * the page. Each line leads to the version it was won on.
 */
export function showChampions(root, answer, blocklist) {
  const place = root.querySelector("[data-champions]");
  if (!place) return 0;
  const list = place.querySelector("ol");
  list.replaceChildren();
  let shown = 0;
  for (const lineup of root.querySelectorAll(".game-item")) {
    const lines = [];
    for (const link of lineup.querySelectorAll("a[data-board][href]")) {
      const won = champion(link.dataset.board, answer?.boards?.[link.dataset.board], blocklist);
      if (!won) continue;
      const line = make(root, "a", "champ");
      line.href = link.getAttribute("href");
      line.append(make(root, "strong", "", won.name), " ", make(root, "span", "result", won.result), " ", make(root, "span", "on", `on ${link.querySelector(".who")?.textContent ?? ""}’s`));
      lines.push(line);
    }
    if (!lines.length) continue;
    const item = make(root, "li", "");
    item.setAttribute("style", lineup.querySelector("[style*='--c']")?.getAttribute("style") ?? lineup.getAttribute("style") ?? "");
    item.append(make(root, "h3", "", lineup.querySelector("h3")?.textContent ?? ""), ...lines);
    list.append(item);
    shown += lines.length;
  }
  const span = place.querySelector("[data-week]");
  if (span) span.textContent = weekSpan(answer?.week);
  place.hidden = shown === 0;
  return shown;
}

/* -------------------------------------------- which version did it best */

/** With fewer picks than this in a poll, no version is called the players' pick yet. */
export const PICKS_ENOUGH = 5;
/** "Picked by 1 player", "Picked by 12 players" */
export const picked = (n) => `Picked by ${figure.format(n)} ${n === 1 ? "player" : "players"}`;

/** The choice that leads its poll alone, or null while there are too few picks or two in front. */
export function leader(votes, enough = PICKS_ENOUGH) {
  const entries = Object.entries(votes ?? {});
  if (entries.reduce((total, [, n]) => total + n, 0) < enough) return null;
  const best = Math.max(...entries.map(([, n]) => n));
  const first = entries.filter(([, n]) => n === best);
  return first.length === 1 ? first[0][0] : null;
}

/**
 * The poll of a guide: the versions this device has played can be picked, and
 * every version shows how often it was. `send` moves a pick at the service and
 * answers with the poll as it then stands; without it (a preview) the pick is
 * only remembered here. Answers with a function that takes the poll as it
 * stands, for when the service has said so.
 */
export function showPoll(root, device, votes, send) {
  const place = root.querySelector("[data-poll]");
  if (!place) return () => {};
  const poll = place.dataset.poll;
  const links = [...root.querySelectorAll("a[data-edition][href]")];
  const played = links.filter((link) => device.played(link.getAttribute("href"), link.dataset.board));
  const choices = place.querySelector("[data-choices]");
  const note = place.querySelector("[data-pick-note]");
  let standing = votes ?? {};
  let busy = false;

  const draw = () => {
    const mine = device.pick(poll);
    const first = leader(standing);
    for (const link of links) {
      const item = link.closest("li") ?? link;
      const n = standing[link.dataset.edition] ?? 0;
      const line = item.querySelector("[data-picks]");
      if (line) line.textContent = n > 0 ? picked(n) : "";
      item.querySelector(".flag.favourite")?.remove();
      if (first === link.dataset.edition) link.after(" ", make(root, "span", "flag favourite", "Players’ pick"));
    }
    for (const button of choices.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.choice === mine));
    if (note) note.textContent = mine ? "That is your pick. Press it again to take it back, or pick another." : "";
  };

  choices.replaceChildren(
    ...played.map((link) => {
      const button = make(root, "button", "choice", link.textContent);
      button.type = "button";
      button.dataset.choice = link.dataset.edition;
      button.addEventListener("click", async () => {
        if (busy) return;
        const from = device.pick(poll);
        const to = from === button.dataset.choice ? null : button.dataset.choice;
        device.setPick(poll, to);
        draw();
        if (!send) return;
        busy = true;
        try {
          standing = (await send(poll, { from, to })).votes ?? standing;
        } catch {
          device.setPick(poll, from); // It was not counted, so it is not this device's pick either.
          if (note) note.textContent = "That could not be counted just now. Try again in a moment.";
          busy = false;
          for (const other of choices.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other.dataset.choice === from));
          return;
        }
        busy = false;
        draw();
      });
      return button;
    }),
  );
  place.hidden = played.length < 2;
  draw();
  return (now) => {
    standing = now ?? {};
    draw();
  };
}

/* ------------------------------------------ versions nobody built yet */

/** "1 visitor asked", "12 visitors asked" */
export const asked = (n) => `${figure.format(n)} ${n === 1 ? "visitor" : "visitors"} asked`;

/** The empty cells of the comparison: each can be asked for, and says how many did. Answers like showPoll. */
export function showWishes(root, device, votes, send) {
  const buttons = [...root.querySelectorAll("button[data-wish]")];
  let standing = votes ?? {};
  const draw = () => {
    const mine = new Set(device.wishes);
    for (const button of buttons) {
      const on = mine.has(button.dataset.wish);
      button.setAttribute("aria-pressed", String(on));
      button.querySelector("span").textContent = on ? "Asked for" : "Ask for it";
      const n = standing[button.dataset.wish] ?? 0;
      const line = button.parentElement.querySelector("[data-wished]");
      if (line) line.textContent = n > 0 ? asked(n) : "";
    }
  };
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      const choice = button.dataset.wish;
      const on = !device.wishes.includes(choice);
      device.wish(choice, on);
      draw();
      if (!send) return;
      button.disabled = true;
      try {
        standing = (await send("next", on ? { from: null, to: choice } : { from: choice, to: null })).votes ?? standing;
      } catch {
        device.wish(choice, !on);
      }
      button.disabled = false;
      draw();
    });
  }
  for (const note of root.querySelectorAll("[data-wish-note]")) note.hidden = buttons.length === 0;
  draw();
  return (now) => {
    standing = now ?? {};
    draw();
  };
}

/* -------------------------------------------------------------- the page */

async function start() {
  const live = isLiveSite();
  const device = createDevice();
  const send = live ? (poll, body) => ask(`/v1/votes/${poll}`, { body }) : null;
  const wantsVotes = document.querySelector("[data-poll], button[data-wish]");
  // What this device picked shows at once; how everyone picked follows.
  const poll = showPoll(document, device, null, send);
  const wishes = showWishes(document, device, null, send);
  if (!live) return;
  const [votes, champions] = await Promise.all([
    wantsVotes ? ask("/v1/votes").catch(() => null) : null,
    document.querySelector("[data-champions]") ? ask("/v1/champions").catch(() => null) : null,
  ]);
  if (votes?.polls) {
    poll(votes.polls[document.querySelector("[data-poll]")?.dataset.poll]);
    wishes(votes.polls.next);
  }
  // Names are only shown once the site's list of words is there to check them against.
  if (champions) showChampions(document, champions, typeof offensiveWords !== "undefined" ? offensiveWords : undefined); // eslint-disable-line no-undef
}

if (typeof document !== "undefined") start();

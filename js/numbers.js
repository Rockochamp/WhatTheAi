// How the site is used: the page that shows the service's counts.
//
// The service keeps a number per day for a few things that happen on the site
// (api/src/counts.js): a visit that began and whether it was on a phone, an
// edition that was opened or played, a second version tried. This page adds them up for the last four
// weeks, day by day and edition by edition. The numbers are counts and
// nothing else, so there is nothing here about any one visitor.
import { ask, isLiveSite } from "./common/api.js?v=1";

const figure = new Intl.NumberFormat("en-US");
const DAYS = 28;
/** What the table of editions shows per edition. Dares are few, and are only added up for the whole site. */
const EDITION = { opened: 0, played: 0, second: 0 };

/** "62%", or an empty text where there is nothing to take a share of. */
export const share = (part, whole) => (whole > 0 ? `${Math.round((100 * part) / whole)}%` : "");

/**
 * The rows of the service, added up.
 * Answers { days: [{ day, visits, back, opened, played, second }], editions: { key: { opened, played, second } }, total,
 * screens: { phone, counted } }.
 * Every day of the span is there, newest first, also one on which nothing was counted.
 */
export function addUp({ from, to, rows = [] }) {
  const empty = () => ({ visits: 0, back: 0, opened: 0, played: 0, second: 0, dares: 0, dared: 0 });
  // Screens are counted since later than visits, so the share of phones is taken of the screens counted.
  const screens = { phone: 0, counted: 0 };
  const days = new Map();
  for (let ms = Date.parse(`${to}T00:00:00Z`); ms >= Date.parse(`${from}T00:00:00Z`); ms -= 864e5) days.set(new Date(ms).toISOString().slice(0, 10), empty());
  const editions = {};
  const total = empty();
  for (const { day, what, place, n } of rows) {
    const line = days.get(day);
    if (!line || !(n > 0)) continue;
    const add = (field) => {
      line[field] += n;
      total[field] += n;
      if (what !== "visit" && field in EDITION) (editions[place] ??= { ...EDITION })[field] += n;
    };
    if (what === "visit") {
      line.visits += n;
      total.visits += n;
      if (place === "back") add("back");
    } else if (what === "screen") {
      screens.counted += n;
      if (place === "phone") screens.phone += n;
    } else if (what === "open") add("opened");
    else if (what === "play") add("played");
    else if (what === "second") add("second");
    else if (what === "dare") add("dares");
    else if (what === "dared") add("dared");
  }
  return { days: [...days].map(([day, line]) => ({ day, ...line })), editions, total, screens };
}

const cell = (document, text, tag = "td") => Object.assign(document.createElement(tag), { textContent: text });
const dayName = (day) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(`${day}T00:00:00Z`));
const n = (value) => (value ? figure.format(value) : "–");

export function show(root, answer) {
  const { days, editions, total, screens } = addUp(answer);
  const document = root.ownerDocument ?? root;
  for (const [name, value] of Object.entries({
    visits: n(total.visits),
    back: total.visits ? `${n(total.back)} (${share(total.back, total.visits)})` : "–",
    phone: screens.counted ? `${figure.format(screens.phone)} of ${figure.format(screens.counted)} (${share(screens.phone, screens.counted)})` : "–",
    opened: n(total.opened),
    played: total.opened ? `${n(total.played)} (${share(total.played, total.opened)})` : "–",
    second: total.opened ? `${n(total.second)} (${share(total.second, total.opened)})` : "–",
    dares: n(total.dares),
    dared: n(total.dared),
  })) {
    const place = root.querySelector(`[data-total="${name}"]`);
    if (place) place.textContent = value;
  }
  const byDay = root.querySelector("[data-days]");
  if (byDay) {
    byDay.replaceChildren(
      ...days.map((line) => {
        const row = document.createElement("tr");
        row.append(cell(document, dayName(line.day), "th"), ...[line.visits, line.back, line.opened, line.played, line.second].map((value) => cell(document, n(value))));
        row.firstChild.scope = "row";
        return row;
      }),
    );
  }
  for (const row of root.querySelectorAll("tr[data-edition]")) {
    const counted = editions[row.dataset.edition] ?? { opened: 0, played: 0, second: 0 };
    const cells = row.querySelectorAll("td");
    [n(counted.opened), n(counted.played), share(counted.played, counted.opened) || "–", n(counted.second)].forEach((text, i) => cells[i] && (cells[i].textContent = text));
    row.dataset.opened = counted.opened;
  }
  // The edition opened most stands first.
  for (const body of root.querySelectorAll("[data-editions]")) {
    body.append(...[...body.querySelectorAll("tr[data-edition]")].sort((a, b) => b.dataset.opened - a.dataset.opened));
  }
}

async function start() {
  const state = document.querySelector("[data-numbers-state]");
  if (!isLiveSite()) {
    if (state) state.textContent = "The numbers are only kept on whatthe.ai. This copy of the page has none to show.";
    return;
  }
  try {
    show(document, await ask(`/v1/counts?days=${DAYS}`));
    if (state) state.hidden = true;
  } catch {
    if (state) state.textContent = "The numbers could not be read just now. Try again in a minute.";
  }
}

if (typeof document !== "undefined") start();

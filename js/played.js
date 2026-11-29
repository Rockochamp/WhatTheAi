// What gets played.
//
// The homepage and the model comparison say how many finished games the
// rankings of each edition have counted. The numbers come from the site's own
// service (/api) in one request and go where the page generator left room for
// them (scripts/build-guides.py marks an edition with data-board and
// data-family). Every link on those pages works without this file, and a
// preview or a copy of a page asks nothing and shows nothing.
import { ask, isLiveSite } from "./common/api.js?v=1";

/** With fewer finished games than this, nothing is called "most played" yet. */
export const ENOUGH = 10;

const figure = new Intl.NumberFormat("en-US");
/** "1 play", "1,204 plays" */
export const plays = (n) => `${figure.format(n)} ${n === 1 ? "play" : "plays"}`;

const sum = (entries) => entries.reduce((total, [, n]) => total + n, 0);

/**
 * The one that is ahead of all the others, or null while there is no such
 * thing: too few games so far, or two in front together.
 * @param {Array<[any, number]>} entries  [what, how often it was played]
 */
export function ahead(entries, enough = ENOUGH) {
  if (sum(entries) < enough) return null;
  const best = Math.max(...entries.map(([, n]) => n));
  const leaders = entries.filter(([, n]) => n === best);
  return leaders.length === 1 ? leaders[0][0] : null;
}

/** What the service answered, with anything that is not a count left out. */
export function counted(answer) {
  const boards = {};
  for (const [board, n] of Object.entries(answer?.boards ?? {})) if (Number.isSafeInteger(n) && n > 0) boards[board] = n;
  return { boards, since: Number.isFinite(answer?.since) ? answer.since : null };
}

/** Where a tab keeps the counts, and for how long: going back and forth between the games and these pages asks once. */
const KEPT = "whattheai.plays";
export const KEEP_MS = 5 * 60_000;

function tabStorage() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null; // Storage can be switched off. The counts are then asked for on every visit.
  }
}

/**
 * How often every board was played: from this tab's memory while that is
 * fresh, otherwise from the service.
 * @param {object} [options]  { storage, now, fetch }
 */
export async function readPlays({ storage = tabStorage(), now = Date.now(), fetch } = {}) {
  try {
    const kept = JSON.parse(storage?.getItem(KEPT) ?? "null");
    if (kept && now - kept.at >= 0 && now - kept.at < KEEP_MS) return counted(kept);
  } catch {
    /* Nothing usable was kept. */
  }
  const answer = counted(await ask("/v1/plays", fetch ? { fetch } : {}));
  try {
    storage?.setItem(KEPT, JSON.stringify({ at: now, ...answer }));
  } catch {
    /* Not kept, then. */
  }
  return answer;
}

const of = (boards, node) => boards[node.dataset.board] ?? 0;

/** How often the editions of each model family were played, and how many editions that is: { claude: { n, editions } }. */
export function byFamily(root, boards) {
  const editions = new Map();
  for (const node of root.querySelectorAll("[data-board][data-family]")) editions.set(node.dataset.board, node.dataset.family);
  const families = {};
  for (const [board, family] of editions) {
    families[family] ??= { n: 0, editions: 0 };
    families[family].n += boards[board] ?? 0;
    families[family].editions += 1;
  }
  return families;
}

/** The homepage: a line under each game, and a mark on the game and on the version that are played most. */
export function showOnCards(root, boards) {
  const games = [];
  for (const card of root.querySelectorAll(".game-item")) {
    const line = card.querySelector("[data-played]");
    const chips = [...card.querySelectorAll(".chip[data-board]")];
    if (!line || !chips.length) continue;
    const entries = chips.map((chip) => [chip, of(boards, chip)]);
    const total = sum(entries);
    const most = ahead(entries);
    for (const chip of chips) chip.classList.toggle("most", chip === most);
    line.textContent = !total ? "" : most ? `${plays(total)}. Most played: ${most.textContent.trim()}.` : `${plays(total)}.`;
    card.querySelector(".kind .top")?.remove();
    if (total) games.push([card, total]);
  }
  const top = ahead(games)?.querySelector(".kind");
  if (top) {
    const tag = top.ownerDocument.createElement("span");
    tag.className = "top";
    tag.textContent = "Most played game";
    top.append(" ", tag);
  }
}

/** The homepage's list of model families: what each family's editions add up to. */
export function showOnFamilies(root, boards) {
  const families = byFamily(root, boards);
  for (const line of root.querySelectorAll("span[data-family-plays]")) {
    const n = families[line.dataset.familyPlays]?.n ?? 0;
    line.textContent = n ? plays(n) : "";
  }
}

/**
 * The model comparison: a count beside every edition, a bar for its share of
 * that game's plays, the family totals in the last row, and the note that
 * says what is being counted.
 */
export function showInMatrix(root, boards, since) {
  const table = root.querySelector("table.matrix");
  if (!table) return;
  const make = (tag, className, text) => Object.assign(root.createElement(tag), { className, textContent: text });
  let any = false;
  for (const row of table.tBodies[0].rows) {
    const entries = [...row.querySelectorAll("a[data-board]")].map((link) => [link, of(boards, link)]);
    const total = sum(entries);
    const most = ahead(entries);
    for (const [link, n] of entries) {
      const edition = link.parentElement;
      edition.querySelector(".plays")?.remove();
      edition.classList.toggle("bar", n > 0 && total >= ENOUGH);
      edition.style.removeProperty("--share");
      if (!n) continue;
      any = true;
      const count = make("span", link === most ? "plays most" : "plays", figure.format(n));
      count.append(make("span", "visually-hidden", n === 1 ? " play" : " plays"));
      edition.append(count);
      if (total >= ENOUGH) edition.style.setProperty("--share", (n / total).toFixed(3));
    }
  }
  const families = byFamily(table, boards);
  for (const cell of table.querySelectorAll("tfoot [data-family-plays]")) {
    const family = families[cell.dataset.familyPlays] ?? { n: 0, editions: 0 };
    cell.replaceChildren(make("strong", "", figure.format(family.n)), make("span", "", `in ${family.editions} ${family.editions === 1 ? "edition" : "editions"}`));
  }
  const day = since === null ? null : new Date(since);
  for (const time of root.querySelectorAll("time[data-since]")) {
    if (!day) continue;
    time.dateTime = day.toISOString().slice(0, 10);
    time.textContent = day.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }
  for (const part of root.querySelectorAll("tfoot[data-played], p[data-played]")) part.hidden = !(any && day);
}

/** Writes the counts into whichever of these pages this is. */
export function show(root, { boards, since }) {
  showOnCards(root, boards);
  showOnFamilies(root, boards);
  showInMatrix(root, boards, since);
}

async function start() {
  if (!isLiveSite()) return;
  let answer;
  try {
    answer = await readPlays();
  } catch {
    return; // The pages are complete without the numbers.
  }
  show(document, answer);
}

if (typeof document !== "undefined") start();

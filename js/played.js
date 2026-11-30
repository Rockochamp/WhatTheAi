// What gets played.
//
// The homepage, the guides and the model comparison say how many finished
// games the rankings of each edition have counted. The numbers come from the
// site's own service (/api) in one request and go where the page generator
// left room for them (scripts/build-guides.py marks an edition with data-board
// and data-family). Every link on those pages works without this file, and a
// preview or a copy of a page asks nothing and shows nothing.
import { ask, isLiveSite } from "./common/api.js?v=1";

/** With fewer finished games than this, nothing is called "most played" yet. */
export const ENOUGH = 10;

const figure = new Intl.NumberFormat("en-US");
/** "2.6" while that says something, "234" once it does not. */
const perEdition = (n) => new Intl.NumberFormat("en-US", { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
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

/**
 * What the service answered, with anything that is not a count left out.
 * `uncounted` names the boards whose rows are not one per game: for those
 * there is no number, which is not the same as nobody having played.
 */
export function counted(answer) {
  const boards = {};
  for (const [board, n] of Object.entries(answer?.boards ?? {})) if (Number.isSafeInteger(n) && n > 0) boards[board] = n;
  const uncounted = Array.isArray(answer?.uncounted) ? answer.uncounted.filter((board) => typeof board === "string") : [];
  return { boards, since: Number.isFinite(answer?.since) ? answer.since : null, uncounted };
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

const make = (root, tag, className, text) => Object.assign((root.ownerDocument ?? root).createElement(tag), { className, textContent: text });

/**
 * A line-up is one game's versions side by side: a row of pictures on the
 * homepage, the list of versions on a guide. Every version gets its count,
 * the one that is played most gets a mark, and the game gets its sum. A game
 * with an edition that cannot be counted gets no sum, since it would be too
 * small, and while there is such a game no game is called the most played.
 */
export function showOnLineups(root, boards, uncounted = new Set()) {
  const games = [];
  let unknown = false;
  for (const lineup of root.querySelectorAll("[data-lineup]")) {
    const takes = [...lineup.querySelectorAll("a[data-board]")];
    if (!takes.length) continue;
    const known = !takes.some((take) => uncounted.has(take.dataset.board));
    const entries = takes.map((take) => [take, of(boards, take)]);
    const total = known ? sum(entries) : 0;
    const most = known ? ahead(entries) : null;
    for (const [take, n] of entries) {
      const item = take.closest("li") ?? take;
      const line = item.querySelector("[data-count]");
      item.querySelector(".flag")?.remove();
      take.classList.toggle("most", take === most);
      if (!line) continue;
      line.textContent = n ? plays(n) : "";
      line.classList.toggle("most", take === most);
      // On a picture the mark sits in its corner; in a list it follows the number.
      if (take === most) (take.querySelector(".screen") ?? line).append(" ", make(root, "span", "flag", "Most played"));
    }
    const line = lineup.querySelector("[data-played]");
    if (line) line.textContent = total ? `, ${plays(total)} so far` : "";
    lineup.querySelector(".kind .top")?.remove();
    if (!known) unknown = true;
    else if (total) games.push([lineup, total]);
  }
  const top = unknown || games.length < 2 ? null : ahead(games)?.querySelector(".kind");
  if (top) top.append(" ", make(root, "span", "top", "Most played game"));
}

/** "since Nov 29", with the year once that is not this year. */
export function sinceNote(since, now = Date.now()) {
  if (since === null) return "";
  const day = new Date(since);
  const year = day.getUTCFullYear() === new Date(now).getUTCFullYear() ? {} : { year: "numeric" };
  return `since ${day.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC", ...year })}`;
}

/**
 * Everything that was played in the editions a page shows, as one number:
 * the whole collection on the homepage, one game on its guide. While an
 * edition cannot be counted there is no such number.
 */
export function showTotal(root, boards, since, uncounted = new Set()) {
  const shown = new Set([...root.querySelectorAll("[data-board]")].map((node) => node.dataset.board));
  const known = ![...shown].some((board) => uncounted.has(board));
  const total = known ? [...shown].reduce((all, board) => all + (boards[board] ?? 0), 0) : 0;
  for (const place of root.querySelectorAll("[data-total-plays]")) {
    const number = place.querySelector("strong") ?? place.querySelector("[data-number]") ?? place;
    if (total) number.textContent = figure.format(total);
    else if (known && number === place) number.textContent = "None yet";
    place.classList.toggle("known", total > 0);
    const note = place.querySelector("[data-since-note]") ?? place.parentElement?.querySelector("[data-since-note]");
    if (note) note.textContent = total ? ` ${sinceNote(since)}`.trimEnd() : "";
  }
}

/** The homepage's list of model families: what each family's editions add up to, and its part of everything that was played. */
export function showOnFamilies(root, boards) {
  const families = byFamily(root, boards);
  const all = Object.values(families).reduce((total, family) => total + family.n, 0);
  for (const line of root.querySelectorAll("span[data-family-plays]")) {
    const n = families[line.dataset.familyPlays]?.n ?? 0;
    line.textContent = n ? plays(n) : "";
    const item = line.closest("a") ?? line.parentElement;
    if (all >= ENOUGH) item.style.setProperty("--share", (n / all).toFixed(3));
    else item.style.removeProperty("--share");
  }
}

/**
 * The model comparison: a count beside every edition, a bar for its share of
 * that game's plays, the family totals in the last row, and the note that
 * says what is being counted.
 */
export function showInMatrix(root, boards, since, uncounted = new Set()) {
  const table = root.querySelector("table.matrix");
  if (!table) return;
  let any = false;
  const left = [];
  for (const row of table.tBodies[0].rows) {
    const links = [...row.querySelectorAll("a[data-board]")];
    const entries = links.map((link) => [link, of(boards, link)]);
    // Where one edition of a game cannot be counted, the others still show their numbers, but nobody leads and there are no shares.
    const known = !links.some((link) => uncounted.has(link.dataset.board));
    for (const link of links) if (uncounted.has(link.dataset.board)) left.push(`${row.querySelector("th a").textContent} by ${(link.querySelector(".who") ?? link).textContent.trim()}`);
    const total = sum(entries);
    const shares = known && total >= ENOUGH;
    const most = known ? ahead(entries) : null;
    for (const [link, n] of entries) {
      const edition = link.parentElement;
      edition.querySelector(".plays")?.remove();
      edition.classList.toggle("bar", n > 0 && shares);
      edition.style.removeProperty("--share");
      if (!n) continue;
      any = true;
      const count = make(root, "span", link === most ? "plays most" : "plays", figure.format(n));
      count.append(make(root, "span", "visually-hidden", n === 1 ? " play" : " plays"));
      edition.append(count);
      if (shares) edition.style.setProperty("--share", (n / total).toFixed(3));
    }
  }
  for (const line of root.querySelectorAll("[data-uncounted]")) {
    line.textContent = left.length ? ` Not counted yet: ${left.join(", ")}.` : "";
    line.hidden = !left.length;
  }
  const families = byFamily(table, boards);
  for (const cell of table.querySelectorAll("tfoot [data-family-plays]")) {
    const family = families[cell.dataset.familyPlays] ?? { n: 0, editions: 0 };
    // Families have different numbers of editions, so the sum comes with what it is per edition.
    const each = family.editions && family.n ? `, about ${perEdition(family.n / family.editions)} per edition` : "";
    cell.replaceChildren(make(root, "strong", "", figure.format(family.n)), make(root, "span", "", `in ${family.editions} ${family.editions === 1 ? "edition" : "editions"}${each}`));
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
export function show(root, { boards, since, uncounted = [] }) {
  const left = new Set(uncounted);
  showOnLineups(root, boards, left);
  showTotal(root, boards, since, left);
  showOnFamilies(root, boards);
  showInMatrix(root, boards, since, left);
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

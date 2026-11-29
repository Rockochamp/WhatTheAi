// The results behind every game's rankings.
//
// A board is one edition of one game (js/rankings/boards.js lists them all).
// The service treats every board the same way: a result is a name, one number
// that orders the board (higher is better), and whatever else the game wants
// to show next to it. What a number means and how a row reads is the game's
// business; it stays in the game.
import { ANONYMOUS, cleanName } from "../../js/rankings/names.js";
import { Problem, dayKey, integer, invalid, number } from "./http.js";

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const PART_VALUE = /^[A-Za-z0-9_]{1,40}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 864e5;
const DATA_MAX = 2048;
/** A place is counted exactly up to here. Further down, a result is simply on the board. */
export const PLACE_MAX = 1000;

/**
 * Which of an edition's boards a request is about, in one fixed spelling:
 * "" for an edition with one board, "course=canyon&mode=race" for one with
 * several. The keys come from the board's entry, so nobody can open a board
 * the game does not have a name for.
 */
export function partOf(board, raw) {
  const keys = [...(board.parts ?? [])].sort();
  const text = raw ?? "";
  if (typeof text !== "string") throw invalid("The part of the board is not text.");
  if (!keys.length) {
    if (text) throw invalid("This board has no parts.");
    return "";
  }
  const given = new Map();
  for (const pair of text.split("&")) {
    const at = pair.indexOf("=");
    if (at > 0) given.set(pair.slice(0, at), pair.slice(at + 1));
  }
  if (given.size !== keys.length) throw invalid(`This board needs: ${keys.join(", ")}.`);
  return keys
    .map((key) => {
      const value = given.get(key);
      if (typeof value !== "string" || !PART_VALUE.test(value)) throw invalid(`This board needs: ${keys.join(", ")}.`);
      return `${key}=${value}`;
    })
    .join("&");
}

/** The rest of a result, as text. Whatever a game sends has to stay small. */
function dataOf(raw) {
  if (raw === undefined || raw === null) return "{}";
  if (typeof raw !== "object" || Array.isArray(raw)) throw invalid("A result's details must be an object.");
  const text = JSON.stringify(raw);
  if (text.length > DATA_MAX) throw new Problem(413, "too_large", "A result's details are too long.");
  return text;
}

/**
 * The day of a shared daily run. It only counts while that day is on: a run
 * that arrives later (it was played offline, say) joins the board for good
 * but no day's list.
 */
function dayOf(board, raw, now) {
  if (!board.daily || typeof raw !== "string" || !DAY.test(raw)) return null;
  return [dayKey(now - DAY_MS), dayKey(now), dayKey(now + DAY_MS)].includes(raw) ? raw : null;
}

const read = (row) => {
  let data = {};
  try {
    data = JSON.parse(row.data);
  } catch {
    /* A row whose details cannot be read still has its name and score. */
  }
  return { id: row.id, name: row.name, score: row.score, at: row.at, data };
};

/** Best first; between equal scores the earlier result. */
function listQuery(db, { board, part, day, max, limit }) {
  const where = ["board = ?", "part = ?"];
  const values = [board, part];
  if (day) where.push("day = ?"), values.push(day);
  if (max !== undefined) where.push("score <= ?"), values.push(max);
  return db
    .prepare(
      `SELECT id, name, score, data, at FROM results WHERE ${where.join(" AND ")} AND hidden = 0 ORDER BY score DESC, seq ASC LIMIT ?`,
    )
    .bind(...values, limit);
}

/** How many results are at least as good as a score. Stops counting just past PLACE_MAX. */
function countQuery(db, { board, part, score, max }) {
  const where = ["board = ?", "part = ?", "score >= ?"];
  const values = [board, part, score];
  if (max !== undefined) where.push("score <= ?"), values.push(max);
  return db
    .prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM results WHERE ${where.join(" AND ")} AND hidden = 0 LIMIT ?)`)
    .bind(...values, PLACE_MAX + 1);
}
const counted = (answer) => {
  const n = answer.results[0]?.n ?? 0;
  return n > PLACE_MAX ? null : n;
};
const playsQuery = (db, board) => db.prepare("SELECT n FROM plays WHERE board = ?").bind(board);
const played = (answer) => answer.results[0]?.n ?? 0;

/**
 * GET /v1/rankings/:game/:edition
 *   part   which board of the edition, for editions with several
 *   scope  "everyone" (default) or "today" (the shared daily run)
 *   limit  1 to 200, default 40
 *   max    the highest score the game can produce; anything above is left out
 * Answers { rows: [{ id, name, score, at, data }], plays }.
 */
export async function listResults(db, board, query, now) {
  const part = partOf(board, query.get("part"));
  const scope = query.get("scope") ?? "everyone";
  if (scope !== "everyone" && scope !== "today") throw invalid("A board has two lists: everyone and today.");
  const limit = integer(query.get("limit"), { min: 1, max: 200, fallback: 40 });
  const max = number(query.get("max"), "The highest score");
  const [rows, plays] = await db.batch([
    listQuery(db, { board: board.id, part, day: scope === "today" ? dayKey(now) : null, max, limit }),
    playsQuery(db, board.id),
  ]);
  return { rows: rows.results.map(read), plays: played(plays) };
}

/**
 * GET /v1/rankings/:game/:edition/place?score=…
 * Answers { asGood }: how many results on the board are at least as good, or
 * null when that is more than PLACE_MAX.
 */
export async function placeOfScore(db, board, query) {
  const part = partOf(board, query.get("part"));
  const score = number(query.get("score"), "The score");
  if (score === undefined) throw invalid("Which score?");
  const max = number(query.get("max"), "The highest score");
  const answer = await countQuery(db, { board: board.id, part, score, max }).all();
  return { asGood: counted(answer) };
}

/**
 * POST /v1/rankings/:game/:edition
 *   { id, name, score, part?, day?, max?, data? }
 * Adds one result. A board only grows: nothing is ever changed or replaced,
 * and sending the same id again changes nothing, so a page can safely repeat
 * a request it is not sure arrived.
 * Answers { fresh, asGood, plays }.
 */
export async function addResult(db, board, body, now) {
  if (typeof body.id !== "string" || !ID.test(body.id)) throw invalid("A result needs an id.");
  const part = partOf(board, body.part);
  const score = number(body.score, "The score");
  if (score === undefined) throw invalid("A result needs a score.");
  const max = number(body.max, "The highest score");
  if (max !== undefined && score > max) throw invalid("That score is higher than the game can give.");
  const name = cleanName(body.name) || ANONYMOUS;
  const data = dataOf(body.data);
  const day = dayOf(board, body.day, now);
  const [added, asGood, plays] = await db.batch([
    db
      .prepare(
        "INSERT INTO results (board, part, id, name, score, day, data, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (board, id) DO NOTHING",
      )
      .bind(board.id, part, body.id, name, score, day, data, now),
    countQuery(db, { board: board.id, part, score, max }),
    playsQuery(db, board.id),
  ]);
  return { fresh: (added.meta?.changes ?? 0) > 0, asGood: counted(asGood), plays: played(plays) };
}

/**
 * GET /v1/plays
 * How many games every board has counted, all in one answer, for the pages
 * that show what gets played:
 * { boards: { "game/edition": n }, total, since, uncounted: ["game/edition"] }.
 * A board nobody has played yet is left out. So is a board whose rows are not
 * one per game (`total: false` in boards.js): it is named in `uncounted`, so a
 * page can tell "not counted" from "not played". `since` is the moment the
 * first result was taken, so a page can say what the numbers cover.
 */
export async function listPlays(db, boards) {
  const [plays, first] = await db.batch([
    db.prepare("SELECT board, n FROM plays"),
    db.prepare("SELECT at FROM results WHERE seq = (SELECT MIN(seq) FROM results)"),
  ]);
  const counts = {};
  let total = 0;
  for (const { board, n } of plays.results) {
    if (!Object.hasOwn(boards, board) || boards[board].total === false || !(n > 0)) continue;
    counts[board] = n;
    total += n;
  }
  const uncounted = Object.keys(boards).filter((board) => boards[board].total === false);
  return { boards: counts, total, since: first.results[0]?.at ?? null, uncounted };
}

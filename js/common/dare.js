// A dare: "Beat my 1,240".
//
// Someone who is proud of a result sends a link to the edition they got it
// in. The link carries the number to beat and the name it was played under,
// and nothing else: `?beat=1240&by=Mira`. A result from a shared daily run
// also says which day's it was, and opens today's run (`?today`), where the
// field is the same for everyone. The site's sign reads the link, puts the
// target on the screen and says how a finished game stands against it
// (js/sign/sign.js). Nothing here is sent to the site's service or kept.
//
// A dare is a number the sender typed into an address as far as the site can
// tell, like every result on a casual scoreboard. It is shown as a target
// and never written to a board.
import { ANONYMOUS, cleanName, nameAllowed } from "../rankings/names.js?v=2";
import { hasOneBest, orderOf, resultOf } from "../rankings/result.js?v=1";

/** No board holds a number near this. A link that asks for more is not a dare. */
export const TARGET_MAX = 1e12;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Whether results on a board can be dared with: it has one best, and its number can be said. */
export const dareable = (board) => hasOneBest(board);

/** The day of the shared daily run a record belongs to, or null. */
const dayOf = (board, record) => {
  const day = board.daily ? record?.[board.daily.field] : null;
  return typeof day === "string" && DAY.test(day) ? day : null;
};

/**
 * What a record dares with: { target, by, day }, or null where there is
 * nothing to dare with. `by` is the name the record was played under, left
 * out when there was none.
 */
export function dareOf(board, record) {
  if (!dareable(board) || !record) return null;
  const value = record[orderOf(board)];
  if (!Number.isFinite(value) || value < 0 || value > TARGET_MAX) return null;
  const name = cleanName(record[board.nameField ?? "playerName"]);
  return { target: Math.floor(value), by: name && name !== ANONYMOUS ? name : null, day: dayOf(board, record) };
}

/** The address a dare travels as: the edition's own, with the dare behind it. */
export function dareLink(origin, path, dare) {
  const query = new URLSearchParams({ beat: String(dare.target) });
  if (dare.by) query.set("by", dare.by);
  if (dare.day) query.set("day", dare.day);
  return `${origin}${path}?${dare.day ? "today&" : ""}${query}`;
}

/**
 * Reads a dare out of an address: { target, by, day }, or null.
 * A name is only shown once it passed the site's list of words, so without
 * the list (`blocklist` undefined) a dare comes without one.
 * @param {string} search  location.search
 * @param {string[]} [blocklist]  The site's list of words (js/common/blocklist.js).
 */
export function readDare(search, board, blocklist) {
  if (!dareable(board)) return null;
  const query = new URLSearchParams(search);
  const sent = query.get("beat");
  if (sent === null || !/^\d{1,13}$/.test(sent)) return null;
  const target = Number(sent);
  if (target > TARGET_MAX) return null;
  const name = cleanName(query.get("by"));
  const day = query.get("day");
  return {
    target,
    by: name && name !== ANONYMOUS && Array.isArray(blocklist) && nameAllowed(name, blocklist) ? name : null,
    day: board.daily && day !== null && DAY.test(day) ? day : null,
  };
}

/** A dare's number as it is said: "1,240", "level 14". */
export const targetOf = (board, dare) => resultOf(board, dare.target);

/**
 * How a finished game stands against a dare: "beat", "level" or "short".
 * Null where the two cannot be compared: the dare was for a shared daily run
 * that is still on, and this game was not that run.
 * @param {string|null} today  Today's day (UTC), as the daily runs count it.
 */
export function standing(board, dare, record, today = null) {
  const value = record?.[orderOf(board)];
  if (!Number.isFinite(value)) return null;
  if (dare.day && dare.day === today && dayOf(board, record) !== dare.day) return null;
  const mine = Math.floor(value); // as both numbers are shown
  return mine > dare.target ? "beat" : mine === dare.target ? "level" : "short";
}

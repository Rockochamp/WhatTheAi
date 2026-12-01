// A result in words, the same on every page that names one: under a tile on
// the homepage ("Your best 1,240"), among last week's champions, and in a
// dare ("Beat my 1,240"). No imports, no browser APIs.

const figure = new Intl.NumberFormat("en-US");

/** What a board's ordering number counts, where that is not simply points. */
const UNITS = { level: (n) => `level ${n}`, finalPawns: (n) => `${n} people`, kills: (n) => `${n} kills` };

/** The field a board is sorted by. */
export const orderOf = (board) => board?.order ?? "score";

/** Whether a board's number says something to a reader. One made up for sorting (points and time folded into one) does not. */
export const sayable = (board) => !!board && (orderOf(board) === "score" || Object.hasOwn(UNITS, orderOf(board)));

/**
 * Whether an edition has one best result: a single board, a game that is one
 * row, and a number that can be said. An edition with a board per course,
 * table or world has no one figure to show.
 */
export const hasOneBest = (board) => sayable(board) && !board.parts && !board.run;

/** A board's number as it is said: "1,240", "level 14", "212 people". Null where it would say nothing. */
export function resultOf(board, value) {
  if (!sayable(board) || !Number.isFinite(value) || value < 0) return null;
  const n = figure.format(Math.floor(value));
  const unit = UNITS[orderOf(board)];
  return unit ? unit(n) : n;
}

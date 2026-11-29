// Journey records: what one journey looks like and how two compare. Keeping
// them on this device, the shared board and the rankings panel are the
// site's (js/rankings).
import { createRankings, player } from "../../../js/rankings/rankings.js?v=4";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";
import { RULESET, PLACES, buildWorld, maxScore } from "./world.js?v=1";

export const BOARD = BOARDS["leo_fire_evolution/claude_fable_5_2"];
// A journey is made under the one name the player has on the whole site. This
// game's names used to be put together from these two lists; now they are
// offered next to the name field, so a child can still take one with a tap.
export const NAME_A = ["Little", "Brave", "Bright", "Golden", "Wild", "Kind", "Swift", "Sunny"];
export const NAME_B = ["Spark", "Ember", "Cub", "Flame", "Lion", "Comet", "Lantern", "Star"];
export const CUB_NAMES = NAME_A.map((word, i) => `${word} ${NAME_B[i]}`);
/** The name this device picked before, if it picked one. */
export const pickedName = (a, b) =>
  a || b ? `${NAME_A.includes(a) ? a : NAME_A[0]} ${NAME_B.includes(b) ? b : NAME_B[0]}` : "";
/** The most a journey can have scored after its first n places. */
export const MAX_TOTAL = PLACES.reduce((sums, _, i) => [...sums, sums[i] + maxScore(buildWorld(i))], [0]);
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.places, 1, PLACES.length) &&
  int(r.score, 0, MAX_TOTAL[r.places]) &&
  int(r.stars, r.places, r.places * 3) &&
  (r.journey === undefined || (typeof r.journey === "string" && r.journey.length > 0 && r.journey.length <= 64)) &&
  r.ruleset === RULESET;

export const compareRecords = (a, b) => b.score - a.score || b.stars - a.stars;
export const makeRecord = (journey, playerName) => ({
  id: journey.id,
  playerName,
  score: journey.total,
  places: journey.next,
  stars: journey.stars.reduce((a, b) => a + b, 0),
  ruleset: RULESET,
});
/**
 * What goes to the shared board. A row there can be added but never changed, so
 * each place a journey lights adds a new row of its own, tied together by `journey`.
 */
export const sharedRecord = (journey, playerName) => ({ ...makeRecord(journey, playerName), id: `${journey.id}-p${journey.next}`, journey: journey.id });
/** Keeps only the furthest row of every journey. */
export function latestPerJourney(records) {
  const best = new Map();
  for (const r of records) {
    const key = r.journey ?? r.id,
      seen = best.get(key);
    if (!seen || r.places > seen.places || (r.places === seen.places && r.score > seen.score)) best.set(key, r);
  }
  return [...best.values()];
}
const OF_TEN = { en: (n) => `${n} of 10`, de: (n) => `${n} von 10` };
export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r, lang) => ({ detail: OF_TEN[lang](r.places) }),
  // On this device a journey is one record that grows. On the shared board
  // every place adds a row of its own, and each journey is listed once.
  rowId: (r) => `${r.id}-p${r.places}`,
  wire: (r) => ({ ...r, id: `${r.id}-p${r.places}`, journey: r.id }),
  read: (row) => ({ ...row, id: row.journey ?? row.id }),
  reduce: latestPerJourney,
  names: CUB_NAMES,
  lang: "en", // the page sets this to the language it is showing
};
export const rankings = createRankings(BOARD, rules);
export { player };

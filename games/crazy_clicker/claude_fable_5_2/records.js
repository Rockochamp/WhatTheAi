// Streak records: what one round looks like and how two compare. Keeping them
// on this device, the shared board and the rankings panel are the site's
// (js/rankings).
import { createRankings, player, bindNameField } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=4";
import { RULESET, actsCleared } from "./engine.js?v=1";

export const BOARD = BOARDS["crazy_clicker/claude_fable_5_2"];
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.score, 2, 100000) &&
  int(r.bpm, 60, 200) &&
  r.acts === actsCleared(r.score) &&
  int(r.perfects, 0, r.score) &&
  Number.isFinite(r.meanAbsError) &&
  r.meanAbsError >= 0 &&
  r.meanAbsError <= 50 &&
  r.ruleset === RULESET;

/** Longer streak first; between equal streaks, the tighter one. */
export const compareRecords = (a, b) => b.score - a.score || a.meanAbsError - b.meanAbsError;

export function makeRecord(summary, playerName, id) {
  return {
    id,
    playerName: playerName || "Anonymous",
    score: summary.score,
    bpm: summary.bpm,
    acts: summary.acts,
    perfects: summary.perfects,
    meanAbsError: summary.meanAbsError,
    ruleset: RULESET,
  };
}

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r) => ({ detail: `${r.bpm} bpm, ±${r.meanAbsError} ms` }),
  ceiling: 100000,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField };

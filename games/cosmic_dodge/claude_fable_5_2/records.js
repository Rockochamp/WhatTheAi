// Run records: what one run looks like and how two compare. Keeping them on
// this device, the shared boards and the rankings panel are the site's
// (js/rankings).
import { createRankings, player, bindNameField } from "../../../js/rankings/rankings.js?v=4";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";
import { RULESET } from "./engine.js?v=1";

export const BOARD = BOARDS["cosmic_dodge/claude_fable_5_2"];
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.score, 0, 9_999_999) &&
  int(r.level, 1, 999) &&
  int(r.grazes, 0, 99_999) &&
  int(r.bestMultiplier, 1, 8) &&
  Number.isFinite(r.elapsed) &&
  r.elapsed >= 0 &&
  r.elapsed < 36_000 &&
  (r.mode === "endless" || (r.mode === "daily" && /^\d{4}-\d{2}-\d{2}$/.test(r.day))) &&
  r.ruleset === RULESET;

export const compareRecords = (a, b) =>
  b.score - a.score || b.level - a.level || a.elapsed - b.elapsed;

export function makeRecord(run, playerName, id) {
  return {
    id,
    playerName: playerName || "Anonymous",
    score: run.score,
    level: run.level,
    grazes: run.grazes,
    bestMultiplier: run.bestMultiplier,
    elapsed: Math.round(run.time * 10) / 10,
    mode: run.mode,
    day: run.mode === "daily" ? run.day : "",
    ruleset: RULESET,
  };
}

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r) => ({ detail: `Level ${r.level}` }),
  ceiling: 9_999_999,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField };

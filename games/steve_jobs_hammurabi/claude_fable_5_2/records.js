// Reign records: what one reign looks like and how two compare. Keeping them
// on this device, the shared boards and the rankings panel are the site's
// (js/rankings).
import { createRankings, player, bindNameField } from "../../../js/rankings/rankings.js?v=5";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";
import { RULESET, RULES } from "./engine.js?v=1";

export const BOARD = BOARDS["steve_jobs_hammurabi/claude_fable_5_2"];
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.years, 1, RULES.years) &&
  int(r.score, 0, RULES.people + RULES.arrivalCap * r.years) &&
  r.finalPawns === r.score &&
  int(r.counsels, 0, 3) &&
  (r.mode === "free" || (r.mode === "daily" && /^\d{4}-\d{2}-\d{2}$/.test(r.day))) &&
  r.ruleset === RULESET;

/** More people first; then fewer consultations of the scribe. */
export const compareRecords = (a, b) => b.score - a.score || a.counsels - b.counsels;

export function makeRecord({ state, counsels, mode, day }, playerName, id) {
  return {
    id,
    playerName: playerName || "Anonymous",
    score: state.people,
    finalPawns: state.people, // the field name the site's other Hammurabi boards use
    years: state.year,
    counsels,
    mode,
    day: mode === "daily" ? day : "",
    ruleset: RULESET,
  };
}

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r) => ({
    score: r.score === 1 ? "1 person" : `${r.score.toLocaleString("en-US")} people`,
    detail: r.counsels ? `scribe ×${r.counsels}` : "unaided",
  }),
  ceiling: RULES.people + RULES.arrivalCap * RULES.years,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField };

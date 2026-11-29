// Flight records: what one run looks like and how two compare. Records on
// this device, the shared board and the rankings panel are the site's
// (js/rankings). Only the list of this browser tab's rounds, which the result
// screen quotes, is kept here.
import { createRankings, player, bindNameField, isLiveSite } from "../../../js/rankings/rankings.js?v=4";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";

export const BOARD = BOARDS["cosmic_dodge/grok_4_6"];
export const RULESET = 1;
export const validRecord = (r) =>
  r &&
  typeof r.id === "string" &&
  typeof r.playerName === "string" &&
  Number.isSafeInteger(r.score) &&
  r.score >= 0 &&
  r.score <= 100000000 &&
  Number.isFinite(r.elapsed) &&
  r.elapsed >= 0 &&
  r.ruleset === RULESET &&
  Number.isSafeInteger(r.level) &&
  r.level === Math.floor(r.score / 10) + 1;
/** Higher level first, then asteroids cleared, then style. */
export const compareRecords = (a, b) =>
  b.level - a.level || b.score - a.score || (b.style || 0) - (a.style || 0);
export const rankRecords = (records, limit = 10) =>
  records.filter(validRecord).sort(compareRecords).slice(0, limit);
export const SESSION_KEY = "cosmic_dodge_grok_4_6_session_v1";
export function rankSessionRecords(records) {
  return rankRecords(
    records.filter((r) => Number.isSafeInteger(r?.round) && r.round > 0),
    Infinity,
  );
}
export function readSessionRecords(storage) {
  try {
    const value = JSON.parse(storage.getItem(SESSION_KEY) || "[]");
    return Array.isArray(value) ? rankSessionRecords(value) : [];
  } catch {
    return [];
  }
}
export function addSessionRecord(records, record, storage) {
  const ranked = rankSessionRecords([
    ...records.filter((r) => r.id !== record.id),
    record,
  ]);
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(ranked));
  } catch {
    /* Keep every completed round in memory when storage is blocked. */
  }
  return ranked;
}

const flightTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r) => ({
    score: `Level ${r.level}`,
    detail: `${r.score} asteroid${r.score === 1 ? "" : "s"}, ${flightTime(r.elapsed)}`,
  }),
  ceiling: 100000000,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField, isLiveSite };

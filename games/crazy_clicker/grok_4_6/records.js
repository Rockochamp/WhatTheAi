// Round records: what one run looks like and how two compare. Records on
// this device, the shared board and the rankings panel are the site's
// (js/rankings). Only the list of this browser tab's rounds, which the result
// screen quotes, is kept here.
import { createRankings, player, bindNameField, isLiveSite } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=4";
import { bpmOf } from "./engine.js";

export const BOARD = BOARDS["crazy_clicker/grok_4_6"];
export const SESSION_KEY = "crazy_clicker_grok_4_6_session_v1";
export const RULESET = 1;

export const validRecord = (r) =>
  r &&
  typeof r.id === "string" &&
  typeof r.playerName === "string" &&
  Number.isSafeInteger(r.score) &&
  r.score >= 0 &&
  r.score <= 100000000 &&
  r.ruleset === RULESET &&
  Number.isFinite(r.taktMs) &&
  r.taktMs >= 0;

/** Longer streak first, then more perfects, then the faster beat. */
export const compareRecords = (a, b) =>
  b.score - a.score ||
  (b.perfects || 0) - (a.perfects || 0) ||
  (a.taktMs || 0) - (b.taktMs || 0);
export const rankRecords = (records, limit = 10) =>
  records.filter(validRecord).sort(compareRecords).slice(0, limit);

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

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  // The streak is the score; the beat it was held at and the perfects say how.
  row: (r) => ({
    detail: [r.taktMs ? `${bpmOf(r.taktMs)} bpm` : "", `${r.perfects || 0} perfect`]
      .filter(Boolean)
      .join(", "),
  }),
  ceiling: 100000000,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField, isLiveSite };

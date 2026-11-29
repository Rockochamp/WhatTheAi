// Reign records: what one reign looks like and how two compare. Records on
// this device, the shared board and the rankings panel are the site's
// (js/rankings). Only the list of this browser tab's rounds, which numbers
// the reigns, is kept here.
import { createRankings, player, bindNameField, displayName, isLiveSite } from "../../../js/rankings/rankings.js?v=1";
import { BOARDS } from "../../../js/rankings/boards.js?v=1";

export const BOARD = BOARDS["steve_jobs_hammurabi/gpt6_astra"];
export const SESSION_KEY = "hammurabi_astra_session_v1";
export function validRecord(r) {
  return (
    !!r &&
    typeof r.id === "string" &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(r.id) &&
    typeof r.playerName === "string" &&
    r.playerName.length > 0 &&
    r.playerName.length <= 16 &&
    Number.isInteger(r.finalYear) &&
    r.finalYear >= 1 &&
    r.finalYear <= 10 &&
    Number.isInteger(r.finalPawns) &&
    r.finalPawns >= 0 &&
    r.finalPawns <= 100 + 50 * r.finalYear &&
    Number.isInteger(r.round) &&
    r.round > 0 &&
    Number.isFinite(r.createdAt) &&
    r.ruleset === 1
  );
}
export function rankRecords(records, limit = 100) {
  return records
    .filter(validRecord)
    .slice()
    .sort(
      (a, b) =>
        b.finalPawns - a.finalPawns ||
        b.finalYear - a.finalYear ||
        a.createdAt - b.createdAt ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}
export function readSession(storage) {
  try {
    const records = JSON.parse(storage.getItem(SESSION_KEY) || "[]");
    return Array.isArray(records) ? rankRecords(records, Infinity) : [];
  } catch {
    return [];
  }
}
export function addSession(records, record, storage) {
  const ranked = rankRecords(
    [...records.filter((r) => r.id !== record.id), record],
    Infinity,
  );
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(ranked));
  } catch {
    /* A blocked store must never discard a finished round in memory. */
  }
  return ranked;
}

export const rules = {
  valid: validRecord,
  // More people first, then the longer reign; between equals the earlier one.
  compare: (a, b) => b.finalPawns - a.finalPawns || b.finalYear - a.finalYear,
  row: (r) => ({
    score: r.finalPawns === 1 ? "1 person" : `${r.finalPawns.toLocaleString("en-US")} people`,
    detail: r.finalYear === 10 ? "10 years completed" : `Ended in year ${r.finalYear}`,
  }),
  ceiling: 600,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField, displayName, isLiveSite };

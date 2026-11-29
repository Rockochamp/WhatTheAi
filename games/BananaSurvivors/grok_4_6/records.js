// Run records: what one run looks like and how two compare. Records on this
// device, the shared board and the rankings panel are the site's
// (js/rankings). Only the list of this browser tab's rounds, which numbers
// the runs, is kept here.
import { createRankings, player, bindNameField, isLiveSite } from "../../../js/rankings/rankings.js?v=3";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";

export const BOARD = BOARDS["banana_survivors/grok_4_6"];
export const SESSION_KEY = "banana_survivors_grok_4_6_session_v3";
export const DEVICE_KEY = "banana_survivors_grok_4_6_device_v3";
export const RULESET = 2;

const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

export function validRecord(r) {
  return (
    !!r &&
    typeof r.id === "string" &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(r.id) &&
    typeof r.playerName === "string" &&
    r.playerName.length > 0 &&
    r.playerName.length <= 16 &&
    integer(r.score, 1e10) &&
    integer(r.kills, 1e7) &&
    integer(r.wave, 100000) &&
    r.wave > 0 &&
    integer(r.seconds, 86400) &&
    integer(r.level, 100000) &&
    r.level > 0 &&
    integer(r.round, 1e7) &&
    r.round > 0 &&
    Number.isFinite(r.createdAt) &&
    r.ruleset === RULESET &&
    ["crescent", "splitter", "ripe"].includes(r.loadout)
  );
}

export function rankRecords(records, limit = 100) {
  return records
    .filter(validRecord)
    .slice()
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.wave - a.wave ||
        b.kills - a.kills ||
        a.createdAt - b.createdAt ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}

export function readRecords(storage, key = SESSION_KEY) {
  try {
    const list = JSON.parse(storage.getItem(key) || "[]");
    return Array.isArray(list)
      ? rankRecords(list, key === SESSION_KEY ? Infinity : 100)
      : [];
  } catch {
    return [];
  }
}

export function addRecord(records, record, storage, key = SESSION_KEY) {
  const ranked = rankRecords(
    [...records.filter((r) => r.id !== record.id), record],
    key === SESSION_KEY ? Infinity : 100,
  );
  try {
    storage.setItem(key, JSON.stringify(ranked));
  } catch {
    /* Keep the run in memory if storage is blocked. */
  }
  return ranked;
}

const clock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const rules = {
  valid: validRecord,
  // More pulp first, then the later hook, then more kills.
  compare: (a, b) => b.score - a.score || b.wave - a.wave || b.kills - a.kills,
  row: (r) => ({
    detail: `Hook ${r.wave}, ${clock(r.seconds)}, ${r.kills.toLocaleString("en-US")} kill${r.kills === 1 ? "" : "s"}`,
  }),
  ceiling: 1e10,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField, isLiveSite };

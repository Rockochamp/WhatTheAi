// Run records: what one run looks like and how two compare. Records on this
// device, the shared board and the rankings panel are the site's
// (js/rankings). Only the list of this browser tab's rounds, which numbers
// the runs, is kept here.
import { createRankings, player, bindNameField, isLiveSite } from "../../../js/rankings/rankings.js?v=1";
import { BOARDS } from "../../../js/rankings/boards.js?v=1";

export const BOARD = BOARDS["banana_survivors/gpt6_astra"];
export const SESSION_KEY = "banana_astra_session_v3",
  DEVICE_KEY = "banana_astra_device_v3",
  LEGACY_SESSION_KEY = "banana_astra_session_v1",
  LEGACY_DEVICE_KEY = "banana_astra_device_v1";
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
    integer(r.bosses, r.wave) &&
    integer(r.seconds, 86400) &&
    integer(r.level, 100000) &&
    r.level > 0 &&
    integer(r.bestCombo, r.kills) &&
    integer(r.round, 1e7) &&
    r.round > 0 &&
    Number.isFinite(r.createdAt) &&
    [1, 2, 3].includes(r.ruleset) &&
    ["classic", "ranger", "bruiser"].includes(r.loadout)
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
      ? rankRecords(
          list,
          [SESSION_KEY, LEGACY_SESSION_KEY].includes(key) ? Infinity : 100,
        )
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
    /* Keep the current session usable when storage is blocked. */
  }
  return ranked;
}

const clock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const rules = {
  // The board is the one for the current rules; runs from earlier rule sets have boards of their own.
  valid: (r) => validRecord(r) && r.ruleset === 3,
  // Higher score first, then the later stage, then more kills.
  compare: (a, b) => b.score - a.score || b.wave - a.wave || b.kills - a.kills,
  row: (r) => ({
    detail: `Stage ${r.wave}, ${clock(r.seconds)}, ${r.kills.toLocaleString("en-US")} kill${r.kills === 1 ? "" : "s"}`,
  }),
  ceiling: 1e10,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField, isLiveSite };

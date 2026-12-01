// Run records: what one run looks like and how two compare. Keeping them on
// this device, the shared board and the rankings panel are the site's
// (js/rankings).
import { createRankings, player, bindNameField } from "../../../js/rankings/rankings.js?v=5";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";
import { RULESET } from "./engine.js?v=1";

export const BOARD = BOARDS["banana_survivors/claude_fable_5_2"];
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.score, 0, 99_999_999) &&
  int(r.kills, 0, 9_999_999) &&
  int(r.level, 1, 999) &&
  int(r.chain, 0, 99_999) &&
  Number.isFinite(r.elapsed) &&
  r.elapsed >= 0 &&
  r.elapsed < 36_000 &&
  r.score >= Math.floor(r.elapsed * 2) - 1 &&
  r.ruleset === RULESET;

export const compareRecords = (a, b) => b.score - a.score || b.elapsed - a.elapsed;

export function makeRecord(game, playerName, id) {
  return {
    id,
    playerName: playerName || "Anonymous",
    score: game.score,
    kills: game.kills,
    level: game.level,
    chain: game.bestChain,
    elapsed: Math.round(game.time * 10) / 10,
    ruleset: RULESET,
  };
}
export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r) => ({ detail: `${Math.floor(r.elapsed / 60)}:${String(Math.floor(r.elapsed % 60)).padStart(2, "0")}, level ${r.level}` }),
  ceiling: 99_999_999,
};
export const rankings = createRankings(BOARD, rules);
export { player, bindNameField };

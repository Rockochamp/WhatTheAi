// The world boards of Ricochet Rally: one for every table. The races kept on
// this device, the boards, the racer's name and the rankings panel are the
// site's own (js/rankings); this file only says what a race is here and how
// two races compare. Every finished race goes to its table's board by itself.
import { createRankings, player, runId } from '../../../js/rankings/rankings.js?v=3';
import { BOARDS } from '../../../js/rankings/boards.js?v=2';
import { DRIVERS, TABLES } from './sim.js';

export const BOARD = BOARDS['leo_smash_race/astra_6_2'];
export const RULESET = 1;

const whole = (value, low, high) => Number.isSafeInteger(value) && value >= low && value <= high;

/** Is this a race the game could have produced? */
export function validRecord(r) {
  return (
    !!r &&
    typeof r.playerName === 'string' &&
    r.playerName.length > 0 &&
    r.playerName.length <= 16 &&
    whole(r.score, 0, 250000) &&
    // The shortest table takes about half a minute flat out, and no toy can stop.
    whole(r.ms, 20000, 180000) &&
    whole(r.place, 1, 3) &&
    whole(r.smashes, 0, 400) &&
    whole(r.banks, 0, 400) &&
    whole(r.bestCombo, 0, 8) &&
    whole(r.vaults, 0, 12) &&
    typeof r.assist === 'boolean' &&
    DRIVERS.some((driver) => driver.id === r.driver) &&
    TABLES.some((table) => table.id === r.table) &&
    r.ruleset === RULESET
  );
}

/** A finished race as the rankings keep it. */
export const makeRecord = (race) => ({
  id: runId(),
  playerName: player.recordName,
  score: race.score,
  ms: Math.round(race.time * 1000),
  place: race.place,
  driver: race.driver.id,
  table: race.table.id,
  assist: !!race.assist,
  smashes: race.smashes,
  banks: race.banks,
  bestCombo: race.bestCombo,
  vaults: race.vaults,
  ruleset: RULESET,
});

export const rules = {
  valid: validRecord,
  // More points first; between equal points the faster race.
  compare: (a, b) => b.score - a.score || a.ms - b.ms,
  partOf: (r) => ({ table: r.table }),
  parts: [{ key: 'table', label: 'Table', options: TABLES.map((table) => [table.id, table.name]) }],
  read: (row, part) => ({ ...row, table: part?.table ?? row.table }),
  // A row says who drove and how long it took, as the game writes a time.
  row: (r) => ({ detail: DRIVERS.find((driver) => driver.id === r.driver).name + ', ' + (r.ms / 1000).toFixed(2) + ' s' }),
  ceiling: 250000,
};
export const rankings = createRankings(BOARD, rules);
export { player };

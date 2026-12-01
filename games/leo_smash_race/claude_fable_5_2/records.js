// Race records: what one race looks like and how two compare. Keeping them on
// this device, the shared board and the rankings panel are the site's
// (js/rankings).
import { createRankings, player } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";
import { RULESET, CARS, TRACKS } from "./sim.js?v=1";

export const BOARD = BOARDS["leo_smash_race/claude_fable_5_2"];
// A racer plays under the one name they have on the whole site. This game's
// racing names used to be put together from these two lists; now they are
// offered next to the name field, so a child can still take one with a tap.
export const NAME_A = ["Turbo", "Super", "Mega", "Rocket", "Dino", "Zippy", "Mighty", "Flash"];
export const NAME_B = ["Leo", "Racer", "Smasher", "Tiger", "Fox", "Bear", "Star", "Comet"];
export const RACING_NAMES = NAME_A.map((word, i) => `${word} ${NAME_B[i]}`);
/** The racing name this device picked before, if it picked one. */
export const pickedName = (a, b) =>
  a || b ? `${NAME_A.includes(a) ? a : NAME_A[0]} ${NAME_B.includes(b) ? b : NAME_B[0]}` : "";
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.score, 0, 250000) &&
  int(r.place, 1, 8) &&
  int(r.tenths, 300, 6000) &&
  int(r.smashed, 0, 400) &&
  CARS.some((c) => c.id === r.car) &&
  TRACKS.some((t) => t.id === r.track) &&
  typeof r.helper === "boolean" &&
  r.ruleset === RULESET;

export const compareRecords = (a, b) => b.score - a.score || a.tenths - b.tenths;

export function makeRecord(race, playerName, id) {
  return {
    id,
    playerName,
    score: race.score,
    place: race.place,
    tenths: Math.round(race.time * 10),
    smashed: race.smashed,
    car: race.car.id,
    track: race.track.id,
    helper: !!race.assist,
    ruleset: RULESET,
  };
}
const HELPER = { en: "helper", de: "Hilfe" };
export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r, lang) => ({ detail: `${TRACKS.find((t) => t.id === r.track)?.name[lang] ?? ""}${r.helper ? `, ${HELPER[lang]}` : ""}` }),
  names: RACING_NAMES,
  ceiling: 250000,
  lang: "en", // the page sets this to the language it is showing
};
export const rankings = createRankings(BOARD, rules);
export { player };

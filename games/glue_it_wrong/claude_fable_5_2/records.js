// Run records: what one finished run looks like and how two compare. Keeping
// them on this device, the shared board and the rankings panel are the site's
// (js/rankings).
import { createRankings, player } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=3";
import { RULESET, SPOTS, GLUE, MAX_SCORE, buildCourse } from "./sim.js?v=2";

export const BOARD = BOARDS["glue_it_wrong/claude_fable_5_2"];
// A run is played under the one name the player has on the whole site. These
// are offered next to the name field, so a child can take one with a tap.
export const NAMES = ["Sticky Leo", "Captain Boing", "Wobble Wheel", "Pogo Duck", "Glue Goblin", "Turbo Tube", "Rotor Rosie", "Sir Squeeze"];
/** Everything there is to collect in the three rides, and every block there is to smash. */
export const ALL = SPOTS.map(buildCourse).reduce((sum, course) => ({ stars: sum.stars + course.stars.length, blocks: sum.blocks + (course.blocks ?? 0) }), { stars: 0, blocks: 0 });
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const percent = (glue) => Math.round(glue * 100);

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  int(r.score, 0, MAX_SCORE) &&
  int(r.stars, 3, 9) &&
  int(r.collected, 0, ALL.stars) &&
  int(r.smashed, 0, ALL.blocks) &&
  int(r.tenths, 300, 36000) &&
  (r.first === "top" || r.first === "belly") &&
  Array.isArray(r.glue) &&
  r.glue.length === SPOTS.length &&
  r.glue.every((amount) => int(amount, percent(GLUE.min), percent(GLUE.max))) &&
  typeof r.helper === "boolean" &&
  r.ruleset === RULESET;

/** More points first; between equals more stars, then the quicker run. */
export const compareRecords = (a, b) => b.score - a.score || b.stars - a.stars || a.tenths - b.tenths;

/** A finished run as a record. `glue` is how much went on each spot, in percent of just enough. */
export function makeRecord(run, playerName, id) {
  return {
    id,
    playerName,
    score: run.score,
    stars: run.stars,
    collected: run.collected,
    smashed: run.results.front?.smashed ?? 0,
    tenths: Math.min(36000, Math.round(run.time * 10)),
    first: run.order[0] === "belly" ? "belly" : "top",
    glue: SPOTS.map((spot) => percent(run.results[spot]?.glue ?? GLUE.min)),
    helper: !!run.helper,
    ruleset: RULESET,
  };
}
const WORDS = {
  en: {
    stars: (n) => `${n} of 9 stars`,
    helper: "helper",
    about:
      "A run is three rides: helicopter, pogo bike, then the real motorcycle. A star is 10 points, a golden one 50, a balloon 20, a smashed block 5 and twice that at turbo speed. Stars taken in a row count up to three times with the helper and five times without it. Glue matters: just enough doubles everything, too little and the wheel pops off before the end, too much and stuck toys make the bike heavy (each one that reaches the gate adds 100).",
  },
  de: {
    stars: (n) => `${n} von 9 Sternen`,
    helper: "Hilfe",
    about:
      "Eine Runde sind drei Fahrten: Helikopter, Hüpfmotorrad, dann das richtige Motorrad. Ein Stern zählt 10 Punkte, ein goldener 50, ein Ballon 20, ein umgefahrener Klotz 5 und mit Turbo das Doppelte. Sterne in einer Reihe zählen mit Hilfe bis dreifach, ohne bis fünffach. Der Leim zählt: Genau genug verdoppelt alles, bei zu wenig fällt das Rad vor dem Ziel ab, bei zu viel machen angeklebte Spielsachen das Motorrad schwer (jedes, das im Ziel ankommt, gibt 100 dazu).",
  },
};
export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r, lang) => ({ detail: `${WORDS[lang].stars(r.stars)}${r.helper ? `, ${WORDS[lang].helper}` : ""}` }),
  names: NAMES,
  ceiling: MAX_SCORE,
  about: (lang) => (WORDS[lang] ?? WORDS.en).about,
  lang: "en", // the page sets this to the language it is showing
};
export const rankings = createRankings(BOARD, rules);
export { player };

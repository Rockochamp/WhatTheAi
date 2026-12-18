// Bout records: what one finished bout looks like and how two compare.
// Keeping them on this device, the shared board and the rankings panel are
// the site's (js/rankings).
import { createRankings, player } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=5";
import { RULESET, TOYS, KNOCKOUT, MAX_SCORE, PUNCH, MIGHTIEST, leastTime, pointsFor } from "./sim.js?v=2";

export const BOARD = BOARDS["ari_the_boxer/claude_fable_5_2"];
// A bout is boxed under the one name the player has on the whole site. These
// are offered on the name sheet, so a child can take one with a tap.
export const NAMES = ["Knockout Kid", "Iron Mitten", "Sir Jab", "Hoodie Champ", "Lady Left Hook", "Captain Clang", "Tiny Thunder", "Bam Bam Bear"];
/** The longest a toy can be boxed for in a result that is kept: an hour. */
const LONGEST = 3_600_000;
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
/** The fewest punches the five can be knocked out with: every one the hardest power punch there is, at toys that have tired. */
const FEWEST = TOYS.reduce((sum, toy) => sum + Math.ceil(toy.hits / (MIGHTIEST * PUNCH.worn)), 0);

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  Array.isArray(r.ms) &&
  r.ms.length === TOYS.length &&
  // no toy quicker than punches count, and the points are what those times are worth
  r.ms.every((ms, i) => int(ms, Math.round(leastTime(TOYS[i]) * 1000), LONGEST)) &&
  int(r.score, KNOCKOUT * TOYS.length, MAX_SCORE) &&
  r.score === pointsFor(r.ms.map((ms) => ms / 1000)) &&
  int(r.punches, FEWEST, Math.ceil(r.ms.reduce((sum, ms) => sum + ms, 0) / 1000 / PUNCH.gap) + TOYS.length) &&
  int(r.best, 1, r.punches) &&
  r.ruleset === RULESET;

/** More points first; between equals the bout with less boxing in it. */
const total = (r) => r.ms.reduce((sum, ms) => sum + ms, 0);
export const compareRecords = (a, b) => b.score - a.score || total(a) - total(b);

/** A finished bout (Bout.result()) as a record. `ms` is how long each toy lasted, in thousandths of a second. */
export function makeRecord(result, playerName, id) {
  return { id, playerName, score: result.score, ms: result.toys.map((toy) => Math.round(toy.time * 1000)), punches: result.punches, best: result.best, ruleset: RULESET };
}

const seconds = (ms, lang) => (ms / 1000).toLocaleString(lang === "de" ? "de-CH" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** The toys by name, and what a row and the rules say, in both languages. The page's own words (game.js) use the names too. */
export const WORDS = {
  en: {
    toys: { racer: "Racer No. 8", offroader: "Off-roader", hotrod: "Hot rod", monster: "Monster truck", astronaut: "Astronaut" },
    row: (r) => `${seconds(total(r), "en")} s of boxing, ${r.punches} punches`,
    about: `A bout is five toys, one after the other: the racer, the off-roader, the hot rod, the monster truck and the astronaut. Every tap is a punch. Knocking a toy out is worth ${KNOCKOUT} points, and on top of that comes what is left of its bonus, which runs down from the bell: 2,000 for the racer, 6,000 for the astronaut. So the faster a toy is done for, the more it is worth. Punches that follow each other within ${PUNCH.keep} seconds are a combination, and each one in it is a little harder than the one before. After ${PUNCH.full} punches his fists catch fire and hit twice as hard for a few seconds. A fist can also be held back first, by pulling down before letting go: it gathers strength for up to ${PUNCH.wind} seconds, the further it is pulled the more, and lands as a power punch worth up to ${PUNCH.whole} plain ones.`,
  },
  de: {
    toys: { racer: "Renner Nr. 8", offroader: "Geländewagen", hotrod: "Hot Rod", monster: "Monstertruck", astronaut: "Astronaut" },
    row: (r) => `${seconds(total(r), "de")} s geboxt, ${r.punches} Schläge`,
    about: `Ein Kampf sind fünf Spielsachen, eines nach dem anderen: der Renner, der Geländewagen, der Hot Rod, der Monstertruck und der Astronaut. Jedes Tippen ist ein Schlag. Ein K.o. gibt ${KNOCKOUT} Punkte, und dazu kommt, was vom Bonus des Spielzeugs noch übrig ist; der läuft ab dem Gong herunter: 2000 beim Renner, 6000 beim Astronauten. Je schneller ein Spielzeug erledigt ist, desto mehr zählt es also. Schläge, die innert ${String(PUNCH.keep).replace(".", ",")} Sekunden aufeinander folgen, sind eine Kombination, und jeder darin ist ein wenig härter als der davor. Nach ${PUNCH.full} Schlägen fangen seine Fäuste Feuer und schlagen ein paar Sekunden lang doppelt so hart. Eine Faust lässt sich auch erst aufziehen, indem man vor dem Loslassen nach unten zieht: Sie sammelt bis zu ${String(PUNCH.wind).replace(".", ",")} Sekunden lang Kraft, je weiter gezogen, desto mehr, und trifft dann als Powerschlag, der bis zu ${PUNCH.whole} gewöhnliche Schläge wert ist.`,
  },
};
const words = (lang) => WORDS[lang] ?? WORDS.en;

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r, lang) => ({ detail: words(lang).row(r) }),
  names: NAMES,
  ceiling: MAX_SCORE,
  about: (lang) => words(lang).about,
  lang: "en", // the page sets this to the language it is showing
};
export const rankings = createRankings(BOARD, rules);
export { player };

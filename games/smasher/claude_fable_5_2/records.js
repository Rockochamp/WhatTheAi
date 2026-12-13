// Smash records: what one finished smash looks like and how two compare.
// Keeping them on this device, the shared board and the rankings panel are
// the site's (js/rankings).
import { createRankings, player } from "../../../js/rankings/rankings.js?v=6";
import { BOARDS } from "../../../js/rankings/boards.js?v=4";
import { RULESET, TOYS, MATERIALS, COUNT, MAX_SCORE, FURTHEST, FASTEST, mostPoints, materialOf } from "./sim.js?v=6";

export const BOARD = BOARDS["smasher/claude_fable_5_2"];
// A smash is played under the one name the player has on the whole site.
// These are offered next to the name field, so a child can take one with a tap.
export const NAMES = ["Captain Crash", "Block Buster", "Sir Smash", "Wall Wrecker", "Boom Bear", "Lady Kaboom", "Rumble Rex", "Doctor Dent"];
const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const toyIds = TOYS.map((t) => t.id), materialIds = MATERIALS.map((m) => m.id); // (the toys for the sling: the tank robot is not ranked)
/** The fastest any toy leaves the sling, in km/h: ten times the speed of sound. And the furthest a block is said to have gone, in centimetres. */
export const TOP_KMH = Math.round(FASTEST * 3.6);
const FAR = FURTHEST * 100;

export const validRecord = (r) =>
  !!r &&
  typeof r.id === "string" &&
  r.id.length > 0 &&
  r.id.length <= 64 &&
  typeof r.playerName === "string" &&
  r.playerName.length > 0 &&
  r.playerName.length <= 16 &&
  toyIds.includes(r.toy) &&
  materialIds.includes(r.material) &&
  int(r.blocks, COUNT.min, COUNT.max) &&
  int(r.smashed, 1, r.blocks) &&
  int(r.far, 1, FAR) &&
  // no more than every smashed block carried as far as the furthest of them went, and no less than one of them moved at all
  int(r.score, 1, mostPoints(materialOf(r.material), r.smashed, (r.far + 1) / 100)) &&
  int(r.kmh, 1, TOP_KMH) &&
  r.ruleset === RULESET;

/** More points first; between equals the smaller wall, which had less to give. */
export const compareRecords = (a, b) => b.score - a.score || a.blocks - b.blocks;

/** A finished smash (Smash.result()) as a record. `far` is the furthest a block was moved, in centimetres (one that flew off the stage: to where it came down); `kmh` the speed the toy left the sling with. */
export function makeRecord(result, playerName, id) {
  return {
    id,
    playerName,
    score: result.score,
    toy: result.toy,
    material: result.material,
    blocks: result.blocks,
    smashed: result.smashed,
    far: Math.min(FAR, Math.max(1, Math.ceil(result.far * 100))),
    kmh: Math.min(TOP_KMH, Math.max(1, Math.round(result.speed * 3.6))),
    ruleset: RULESET,
  };
}

/** The toys and the materials by name, in both languages. The page's own words (game.js) use these too. */
export const WORDS = {
  en: {
    toys: { mosquito: "Fat mosquito", alien: "Little alien", hero: "Night hero", blue: "Blue racer", teal: "Teal racer", dragon: "Dragon truck", tank: "Tank robot" },
    materials: { styrofoam: "styrofoam", wood: "wood", concrete: "concrete", steel: "steel", gold: "gold" },
    row: (blocks, material, toy) => `${blocks} of ${material}, ${toy}`,
    about: `A smash is one throw at one wall. Every block that ends up more than half a block from where it stood scores its weight in kilograms times the metres it was moved: a kilogram carried a metre is a point, and a block that flew off the stage counts to where it came down. A block is a cube of 20 cm, so one of styrofoam weighs 200 g, of wood 3.8 kg, of concrete 19 kg, of steel 63 kg and of gold 154 kg. Heavy blocks are worth more and move less; which wall, which toy and which speed score best is yours to find out. The sling now throws at anything from 1 km/h to ten times the speed of sound, and a wall can have ten thousand blocks, so smashes from before that are no longer listed. Shots with the light-speed sling are not listed either: what they do to a wall is an estimate.`,
  },
  de: {
    toys: { mosquito: "Fette Mücke", alien: "Kleiner Alien", hero: "Nachtheld", blue: "Blauer Flitzer", teal: "Türkiser Flitzer", dragon: "Drachenlaster", tank: "Panzer-Roboter" },
    materials: { styrofoam: "Styropor", wood: "Holz", concrete: "Beton", steel: "Stahl", gold: "Gold" },
    row: (blocks, material, toy) => `${blocks} aus ${material}, ${toy}`,
    about: `Ein Smash ist ein Wurf auf eine Mauer. Jeder Klotz, der am Ende mehr als einen halben Klotz von seinem Platz entfernt liegt, zählt sein Gewicht in Kilogramm mal die Meter, die er bewegt wurde: Ein Kilogramm einen Meter weit ist ein Punkt, und ein Klotz, der von der Bühne geflogen ist, zählt bis dorthin, wo er herunterkam. Ein Klotz ist ein Würfel von 20 cm, also wiegt einer aus Styropor 200 g, aus Holz 3,8 kg, aus Beton 19 kg, aus Stahl 63 kg und aus Gold 154 kg. Schwere Klötze zählen mehr und bewegen sich weniger; welche Mauer, welches Spielzeug und welches Tempo am meisten bringen, findest du selbst heraus. Die Schleuder wirft jetzt mit 1 km/h bis zur zehnfachen Schallgeschwindigkeit, und eine Mauer kann zehntausend Klötze haben; darum sind Smashes von vorher nicht mehr aufgeführt. Schüsse mit der Lichtschleuder auch nicht: Was sie mit einer Mauer machen, ist geschätzt.`,
  },
};
const words = (lang) => WORDS[lang] ?? WORDS.en;

export const rules = {
  valid: validRecord,
  compare: compareRecords,
  row: (r, lang) => ({ detail: words(lang).row(r.blocks, words(lang).materials[r.material], words(lang).toys[r.toy]) }),
  names: NAMES,
  ceiling: MAX_SCORE,
  about: (lang) => words(lang).about,
  lang: "en", // the page sets this to the language it is showing
};
export const rankings = createRankings(BOARD, rules);
export { player };

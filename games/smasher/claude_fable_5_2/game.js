// Project Smasher — Claude Fable 5.2 edition. The page around the smash: the
// plan (which toy, how many blocks, made of what), the wall going up block by
// block, the pull on the sling, and what the smash was worth.
import { prefs, runId, clamp, Sound } from "../../../js/fable/kit.js?v=1";
import { Smash, loadPhysics, TOYS, MATERIALS, COUNT, SLING, STAGE, DISTANCE, SOUND, HYPERSONIC, BLOCK, wallOf, wallStart, launchSpeed, pullFor, energyOf, flightPath, aimAt, toyOf, materialOf } from "./sim.js?v=4";
import { Stage } from "./render.js?v=4";
import { rankings, rules, makeRecord, player, WORDS } from "./records.js?v=4";

const $ = (id) => document.getElementById(id);
const store = prefs("smasherFable.");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const beside = matchMedia("(min-width: 860px), (orientation: landscape) and (min-width: 620px)"); // where the page is laid out anew
const sound = new Sound();
const game = $("game");
const bar = document.querySelector(".bar");
const query = new URLSearchParams(location.search);

// ---------- words, in English and German ----------
const TEXT = {
  en: {
    title: "Project Smasher, Claude Fable 5.2 edition",
    lede: "Pick a toy, say how many blocks, watch the wall go up. Then pull back and let go.",
    stepToy: "Pick a toy",
    stepBlocks: "Set the blocks",
    stepBuild: "Watch it build",
    stepSmash: "Smash",
    who: "Who smashes?",
    many: "How many blocks?",
    made: "Made of",
    build: "Build the wall",
    fine: "The further the pull, the faster: from 1 km/h to ten times the speed of sound, 12,348 km/h, for every toy. Each weighs what the real thing weighs. Weight and speed make the energy of the blow: twice the weight is twice the energy, twice the speed four times. A point is a kilogram of block moved a metre.",
    ranks: "Rankings",
    points: "points",
    again: "Again",
    quit: "New plan",
    loading: "Getting the blocks out…",
    broken: "This browser cannot draw the game in 3D.",
    fewer: "One block fewer",
    more: "One block more",
    round: "A round number",
    turn: "Turn the phone sideways for a bigger picture.",
    toyLike: { alien: "as heavy as a twelve-year-old", hero: "as heavy as a grown man in armour", blue: "as heavy as a Formula 1 car", teal: "as heavy as a Formula 1 car with a full tank", dragon: "as heavy as a real monster truck" },
    big: " A wall this big comes down in slow motion.",
    zones: ["Tap", "Nudge", "Thump", "Bang", "Crash", "GIGANTIC", "COLOSSAL", "MONSTROUS", "EARTH-SHAKING"],
    toyLine: (toy, kg, like) => `${toy}: ${kg}, ${like}`,
    meterLine: (kg, v, like) => `${kg} at ${v} km/h: ${like}`,
    asMuchAs: (thing, v) => `as much as ${thing} at ${v} km/h`,
    things: ["a table-tennis ball", "a tennis ball", "a football", "a runner", "a galloping horse", "a car", "a lorry", "a goods train", "a jumbo jet", "Concorde"],
    sound: "the speed of sound!",
    supersonic: (mach) => `supersonic: Mach ${mach}`,
    hypersonic: (mach) => `hypersonic! Mach ${mach}`,
    slowed: (n) => `Slow motion: ${n} times slower.`,
    away: (m) => `${m} m away`,
    slingNearer: "Move the sling nearer",
    slingFurther: "Move the sling further away",
    times: (n) => `${n} times the toy's weight`,
    lesson: (kg, v, energy, like) => `${kg} at ${v} km/h is ${energy} of energy, ${like}.`,
    lessonStop: (push, elephants) => ` To stop it within the length of one block, the wall would have had to push back with the weight of ${push}${elephants ? `: ${elephants} elephants` : ""}.`,
    lessonWall: (all, n) => ` The wall weighs ${all}, ${n} times as much as the toy: too much for it.`,
    wallFacts: (n, material, each, all) => (n === 1 ? `One block of ${material}: ${each}.` : `${n} blocks of ${material}, ${each} each: a wall of ${all}.`),
    planTitle: (n, material) => (n === 1 ? `1 block of ${material}` : `${n} blocks of ${material}`),
    each: (weight) => weight,
    of: (n) => `of ${n}`,
    blocksLeft: (n, all) => `${n === 1 ? "block" : "blocks"}, ${all}`,
    smashedSoFar: "smashed",
    hurry: coarse ? "Tap to hurry it up" : "Click or press Space to hurry it up",
    pull: coarse ? "Pull back anywhere. A little is slow, all the way is hypersonic!" : "Drag back anywhere and let go: a little is slow, all the way is hypersonic. Or aim with the arrow keys and press Space.",
    further: "Pull further",
    kmh: (v) => `${v} km/h`,
    verdicts: ["Missed. The wall never noticed.", "Not a block moved.", "A scratch.", "A dent.", "A proper hole.", "Wrecked.", "Flattened. Not a block where it stood."],
    numbers: { smashed: "Smashed", moved: "Knocked out of place", far: "Furthest block", hit: "Hit the wall at", left: "Left the sling at", energy: "Energy of the blow" },
    smashedOf: (n, all) => `${n} of ${all} ${all === 1 ? "block" : "blocks"}`,
    best: "New best on this device!",
    nothing: "Nothing moved, so there is nothing to rank.",
    itself: "This smash played itself. It is not saved.",
    sayPlan: "The plan. Pick a toy, the number of blocks and what they are made of.",
    sayBuild: (n) => `Building a wall of ${n}.`,
    sayAim: "The wall stands. Pull the sling back and let go.",
    sayDone: (n, all, score) => `${n} of ${all} smashed, ${score} points.`,
    langLabel: "Sprache wechseln: Deutsch",
    langButton: "DE",
    soundLabel: "Sound",
  },
  de: {
    title: "Project Smasher, Claude Fable 5.2 Edition",
    lede: "Wähl ein Spielzeug, sag wie viele Klötze, schau der Mauer beim Wachsen zu. Dann zieh auf und lass los.",
    stepToy: "Spielzeug wählen",
    stepBlocks: "Klötze wählen",
    stepBuild: "Bauen lassen",
    stepSmash: "Smash",
    who: "Wer kracht rein?",
    many: "Wie viele Klötze?",
    made: "Aus",
    build: "Mauer bauen",
    fine: "Je weiter du ziehst, desto schneller: von 1 km/h bis zur zehnfachen Schallgeschwindigkeit, 12'348 km/h, für jedes Spielzeug. Jedes wiegt, was das echte Ding wiegt. Gewicht und Tempo ergeben die Energie des Aufpralls: doppeltes Gewicht ist doppelte Energie, doppeltes Tempo die vierfache. Ein Punkt ist ein Kilogramm Klotz, einen Meter weit bewegt.",
    ranks: "Rangliste",
    points: "Punkte",
    again: "Nochmal",
    quit: "Neuer Plan",
    loading: "Die Klötze werden geholt…",
    broken: "Dieser Browser kann das Spiel nicht in 3D zeichnen.",
    fewer: "Ein Klotz weniger",
    more: "Ein Klotz mehr",
    round: "Eine runde Zahl",
    turn: "Dreh das Handy quer, dann ist das Bild grösser.",
    toyLike: { alien: "so schwer wie ein Kind von zwölf Jahren", hero: "so schwer wie ein Mann in Rüstung", blue: "so schwer wie ein Formel-1-Auto", teal: "so schwer wie ein Formel-1-Auto mit vollem Tank", dragon: "so schwer wie ein echter Monstertruck" },
    big: " Eine so grosse Mauer fällt in Zeitlupe.",
    zones: ["Stups", "Schubs", "Rums", "Krach", "Wumms", "GIGANTISCH", "KOLOSSAL", "MONSTRÖS", "ERDERSCHÜTTERND"],
    toyLine: (toy, kg, like) => `${toy}: ${kg}, ${like}`,
    meterLine: (kg, v, like) => `${kg} mit ${v} km/h: ${like}`,
    asMuchAs: (thing, v) => `so viel wie ${thing} mit ${v} km/h`,
    things: ["ein Tischtennisball", "ein Tennisball", "ein Fussball", "ein Läufer", "ein Pferd im Galopp", "ein Auto", "ein Lastwagen", "ein Güterzug", "ein Jumbojet", "die Concorde"],
    sound: "Schallgeschwindigkeit!",
    supersonic: (mach) => `Überschall: Mach ${mach}`,
    hypersonic: (mach) => `Hyperschall! Mach ${mach}`,
    slowed: (n) => `Zeitlupe: ${n}-mal langsamer.`,
    away: (m) => `${m} m weg`,
    slingNearer: "Schleuder näher an die Mauer",
    slingFurther: "Schleuder weiter weg",
    times: (n) => `${n}-mal so schwer wie das Spielzeug`,
    lesson: (kg, v, energy, like) => `${kg} mit ${v} km/h sind ${energy} Energie, ${like}.`,
    lessonStop: (push, elephants) => ` Um es auf der Länge eines Klotzes zu stoppen, hätte die Mauer mit dem Gewicht von ${push} dagegenhalten müssen${elephants ? `: ${elephants} Elefanten` : ""}.`,
    lessonWall: (all, n) => ` Die Mauer wiegt ${all}, ${n}-mal so viel wie das Spielzeug: zu viel dafür.`,
    wallFacts: (n, material, each, all) => (n === 1 ? `Ein Klotz aus ${material}: ${each}.` : `${n} Klötze aus ${material}, je ${each}: eine Mauer von ${all}.`),
    planTitle: (n, material) => (n === 1 ? `1 Klotz aus ${material}` : `${n} Klötze aus ${material}`),
    each: (weight) => weight,
    of: (n) => `von ${n}`,
    blocksLeft: (n, all) => `${n === 1 ? "Klotz" : "Klötze"}, ${all}`,
    smashedSoFar: "umgehauen",
    hurry: coarse ? "Tippen, dann geht es schneller" : "Klicken oder Leertaste, dann geht es schneller",
    pull: coarse ? "Irgendwo aufziehen. Wenig ist langsam, ganz durch ist Hyperschall!" : "Irgendwo aufziehen und loslassen: wenig ist langsam, ganz durch ist Hyperschall. Oder mit den Pfeiltasten zielen und die Leertaste drücken.",
    further: "Weiter aufziehen",
    kmh: (v) => `${v} km/h`,
    verdicts: ["Daneben. Die Mauer hat nichts gemerkt.", "Kein Klotz hat sich bewegt.", "Ein Kratzer.", "Eine Delle.", "Ein ordentliches Loch.", "Zertrümmert.", "Dem Erdboden gleich. Kein Klotz steht, wo er stand."],
    numbers: { smashed: "Umgehauen", moved: "Vom Platz gestossen", far: "Weitester Klotz", hit: "Traf die Mauer mit", left: "Verliess die Schleuder mit", energy: "Energie des Aufpralls" },
    smashedOf: (n, all) => `${n} von ${all} ${all === 1 ? "Klotz" : "Klötzen"}`,
    best: "Neuer Rekord auf diesem Gerät!",
    nothing: "Nichts hat sich bewegt, also gibt es nichts zu werten.",
    itself: "Dieser Smash hat sich selbst gespielt. Er wird nicht gespeichert.",
    sayPlan: "Der Plan. Wähl ein Spielzeug, die Anzahl Klötze und woraus sie sind.",
    sayBuild: (n) => `Eine Mauer aus ${n} wird gebaut.`,
    sayAim: "Die Mauer steht. Zieh die Schleuder auf und lass los.",
    sayDone: (n, all, score) => `${n} von ${all} umgehauen, ${score} Punkte.`,
    langLabel: "Switch language: English",
    langButton: "EN",
    soundLabel: "Ton",
  },
};
let lang = store.get("lang") || ((navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en");
const t = (key) => TEXT[lang][key] ?? TEXT.en[key];
const names = () => WORDS[lang] ?? WORDS.en;
rules.lang = () => lang; // the rankings speak the page's language
const locale = () => (lang === "de" ? "de-CH" : "en-US");
const figure = (n, digits = 0) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** A weight as it is said: 200 g, 3.8 kg, 576 kg, 62.8 t. */
function weight(kg) {
  if (kg < 1) return `${figure(Math.round(kg * 1000))} g`;
  if (kg < 1000) return `${figure(kg, kg < 100 && kg % 1 > 0.04 ? 1 : 0)} kg`;
  return `${figure(kg / 1000, kg < 100000 ? 1 : 0)} t`;
}
const metres = (m) => (m < 1000 ? `${figure(m, m < 10 ? 2 : 1)} m` : `${figure(m / 1000, m < 10000 ? 2 : 1)} km`);
/** An energy as it is said: 1.5 J, 235 J, 48 kJ, 2.4 MJ, 294 MJ, 29.4 GJ. */
function joules(e) {
  if (e < 1000) return `${figure(e, e < 10 ? 1 : 0)} J`;
  if (e < 1e6) return `${figure(e / 1000, e < 1e4 ? 1 : 0)} kJ`;
  if (e < 1e9) return `${figure(e / 1e6, e < 1e8 ? 1 : 0)} MJ`;
  return `${figure(e / 1e9, e < 1e11 ? 1 : 0)} GJ`;
}
// ---------- the energy of a throw, and what it is like ----------
// The meter runs from a hundred joules to forty thousand million, and every step to the right is ten times
// as much: a tap, a nudge, a thump, a bang, a crash, from ten million joules on gigantic, and so on up to
// earth-shaking, which is to be taken at its word: from ten thousand million joules a blow has the energy
// of an earthquake that people feel.
const HEAT = ["#2f8fc9", "#1f9e6e", "#7fa81f", "#c99a06", "#de7413", "#d3301f", "#a3122e", "#7a1d8f", "#3b1b78"];
const METER = { from: 2, decades: 8.6 }; // the powers of ten it begins with and covers; game.css draws its colours and strokes to match
const zoneOf = (energy) => clamp(Math.floor(Math.log10(Math.max(energy, 1))) - 2, 0, HEAT.length - 1);
const meterAt = (energy) => clamp((Math.log10(Math.max(energy, 1)) - METER.from) / METER.decades, 0.02, 1);
// What else has that much energy of motion: a table-tennis ball (2.7 g), a tennis ball (58 g), a football
// (430 g), a runner of 80 kg, a horse of 500 kg, a car of a tonne and a half, a lorry of 40 tonnes, a goods
// train of a thousand, a jumbo jet of 400 and Concorde, which weighed 185 tonnes and flew at twice the
// speed of sound. Each as fast as it takes, and the next one when that would be faster than such a thing goes.
const LIKE = [[0.0027, 100], [0.058, 200], [0.43, 120], [80, 30], [500, 60], [1500, 250], [40000, 100], [1e6, 120], [4e5, 900], [1.85e5, Infinity]];
function likeOf(energy) {
  for (let i = 0; i < LIKE.length; i++) {
    const speed = Math.sqrt((2 * energy) / LIKE[i][0]) * 3.6;
    if (speed <= LIKE[i][1]) return t("asMuchAs")(t("things")[i], figure(Math.max(1, Math.round(speed))));
  }
}
/** What is to be said of a speed beside its number: nothing below the speed of sound, then that it is that, supersonic or hypersonic, and how many times the speed of sound. */
function speedWord(speed) {
  const mach = speed / SOUND;
  if (mach < 0.995) return "";
  if (mach < 1.05) return t("sound");
  return t(speed >= HYPERSONIC * 0.999 ? "hypersonic" : "supersonic")(figure(mach, mach < 9.95 ? 1 : 0));
}
/** A bull elephant weighs six tonnes. */
const ELEPHANT = 6000;
const kmh = (speed) => Math.round(speed * 3.6);

// ---------- the plan ----------
const demo = query.has("demo");
const plan = {
  toy: toyOf(query.get("toy") ?? store.get("toy") ?? "dragon").id,
  material: materialOf(query.get("material") ?? store.get("material") ?? "wood").id,
  count: clamp(Math.round(Number(query.get("n") ?? store.get("count")) || COUNT.start), COUNT.min, COUNT.max),
  distance: DISTANCE.start,
};
// Where the sling can stand, in metres from the wall's foot: it is moved while it is aimed.
const RANGES = [5, 8, 12, 18, 25, 35, 50];
const rangeAt = (metres) => RANGES.reduce((best, r, i) => (Math.abs(r - metres) < Math.abs(RANGES[best] - metres) ? i : best), 0);
plan.distance = RANGES[rangeAt(Number(query.get("far") ?? store.get("far")) || DISTANCE.start)];
// The slider is finer at its lower end: one more block matters among ten and not among nine hundred.
const CURVE = 2.8;
const fromSlider = (v) => Math.round(1 + (COUNT.max - 1) * (v / 1000) ** CURVE);
const toSlider = (n) => Math.round(1000 * ((n - 1) / (COUNT.max - 1)) ** (1 / CURVE));
const PICKS = [1, 10, 150, 1000, 5000, COUNT.max];

let stage = null;
let state = "plan";
let smash = null;
let wall = wallOf(plan.count);
let wallX = wallStart(plan.distance);
let nameButton = null,
  bestSmashes = null;
let record = null,
  result = null;
let itself = false; // the smash on the page plays itself (?demo)
const say = (text) => ($("say").textContent = text);

function setState(next) {
  state = game.dataset.state = next;
  $("plan").hidden = next !== "plan";
  $("result").hidden = next !== "done";
  $("hud").hidden = !["build", "aim", "throw"].includes(next);
  $("tag").hidden = next !== "aim";
  $("meter").hidden = next !== "aim" && next !== "throw";
  $("reach").hidden = next !== "aim" || itself;
  if (next !== "throw") $("pow").hidden = true;
  const at = { plan: 0, build: 2, aim: 3, throw: 3, done: 4 }[next];
  [...$("flow").children].forEach((step, i) => {
    step.classList.toggle("now", next === "plan" ? i < 2 : i === at);
    step.classList.toggle("done", next !== "plan" && i < at);
  });
  measure();
}
/** Tells the stage how much of the picture the page covers, so that it shows what matters beside it. */
function measure() {
  const sheet = state === "plan" ? $("plan") : state === "done" ? $("result") : null;
  const box = sheet?.getBoundingClientRect();
  const aside = !!box && box.left < innerWidth * 0.12 && box.right < innerWidth * 0.75; // the sheet lies beside the stage, at its left, not under it
  const taken = aside ? Math.round(box.right) : 0;
  game.style.setProperty("--sheet", `${taken}px`); // the flow's boxes stand over what is left of the stage
  const flow = $("flow");
  flow.style.setProperty("--fit", Math.min(1, (innerWidth - taken - 14) / Math.max(1, flow.offsetWidth)).toFixed(3)); // and are made to fit there
  if (!stage) return;
  const meter = $("meter");
  const top = Math.max(meter.hidden ? flow.getBoundingClientRect().bottom : meter.getBoundingClientRect().bottom, bar.getBoundingClientRect().bottom - 6) + 8; // under the flow or the meter, or under the buttons where neither is shown
  if (!box) stage.setInsets({ top, left: 12, right: 12, bottom: $("hud").hidden ? 16 : Math.max(108, innerHeight - $("hud").getBoundingClientRect().top + 6) });
  else if (aside) stage.setInsets({ top, left: box.right + 12, right: 12, bottom: 16 });
  else stage.setInsets({ top, left: 8, right: 8, bottom: innerHeight - box.top + 4 });
}

// ---------- sounds: all made on the spot ----------
const later = (s) => sound.now + s;
let lastKnock = 0,
  lastThud = 0;
const sfx = {
  tap: () => sound.tone({ freq: 520, dur: 0.05, type: "triangle", gain: 0.08 }),
  /** A block is set down: the further the wall has got, the higher it sounds. */
  pop(progress) {
    const freq = 210 + 520 * progress + Math.random() * 30;
    sound.tone({ freq, to: freq * 1.5, dur: 0.055, type: "triangle", gain: 0.085 });
    sound.noise({ dur: 0.03, gain: 0.03, freq: 2600, type: "highpass" });
  },
  built() {
    [523, 659, 784].forEach((freq, i) => sound.tone({ freq, dur: 0.14, type: "triangle", gain: 0.09, at: later(i * 0.07) }));
  },
  /** The bands creak as they are pulled. */
  creak: (power) => sound.tone({ freq: 90 + 260 * power, to: 110 + 300 * power, dur: 0.05, type: "sawtooth", gain: 0.035 }),
  twang(power) {
    sound.tone({ freq: 190 + 120 * power, to: 70, dur: 0.32, type: "sawtooth", gain: 0.12 });
    sound.noise({ dur: 0.34, gain: 0.1 + 0.1 * power, freq: 500, to: 2200, q: 1.2 });
  },
  /** One block against another, or against the floor: every material has its own voice. */
  knock(material, strength) {
    const g = 0.03 + 0.09 * strength, wobble = 0.85 + Math.random() * 0.4;
    if (material === "styrofoam") {
      sound.noise({ dur: 0.07, gain: g * 0.9, freq: 900 * wobble, to: 480, q: 1.4 });
      if (Math.random() < 0.3) sound.tone({ freq: 1500 * wobble, to: 900, dur: 0.06, type: "sine", gain: g * 0.35 });
    } else if (material === "wood") {
      sound.tone({ freq: 560 * wobble, to: 420 * wobble, dur: 0.07, type: "triangle", gain: g * 1.3 });
      sound.noise({ dur: 0.03, gain: g * 0.7, freq: 2400, type: "highpass" });
    } else if (material === "concrete") {
      sound.noise({ dur: 0.13, gain: g * 1.5, freq: 420 * wobble, to: 160, type: "lowpass" });
      sound.tone({ freq: 130 * wobble, to: 80, dur: 0.1, type: "sine", gain: g * 1.4 });
    } else {
      // metal rings: a few tones that do not belong to one chord
      const base = (material === "gold" ? 1250 : 760) * wobble, long = material === "gold" ? 0.22 : 0.5;
      for (const [ratio, part] of [[1, 1], [2.76, 0.55], [5.4, 0.3]]) sound.tone({ freq: base * ratio, dur: long * (0.6 + 0.4 / ratio), type: "sine", gain: g * 0.7 * part });
      sound.noise({ dur: 0.025, gain: g * 0.8, freq: 5200, type: "highpass" });
    }
  },
  /** The toy meets the wall. */
  impact(material, hard) {
    sound.tone({ freq: 95, to: 38, dur: 0.42, type: "sine", gain: 0.2 + 0.25 * hard });
    sound.noise({ dur: 0.28, gain: 0.14 + 0.16 * hard, freq: 900, to: 180, type: "lowpass" });
    for (let i = 0; i < 4; i++) setTimeout(() => sfx.knock(material, 0.5 + 0.5 * hard), i * 28);
  },
  thud: (hard) => sound.tone({ freq: 120, to: 60, dur: 0.14, type: "sine", gain: 0.06 + 0.12 * hard }),
  /** A toy let go at the speed of sound or faster: a crack and a rumble, and at five times that speed a second, deeper one that rolls on. */
  boom(hyper) {
    sound.noise({ dur: 0.09, gain: 0.3, freq: 3200, type: "highpass" });
    sound.noise({ dur: 0.7, gain: 0.26, freq: 420, to: 70, type: "lowpass" });
    sound.tone({ freq: 70, to: 32, dur: 0.6, type: "sine", gain: 0.3 });
    if (!hyper) return;
    sound.noise({ dur: 1.5, gain: 0.3, freq: 260, to: 45, type: "lowpass", at: later(0.07) });
    sound.tone({ freq: 46, to: 24, dur: 1.3, type: "sine", gain: 0.34, at: later(0.07) });
  },
  result(good) {
    const notes = good > 0.6 ? [392, 523, 659, 784] : good > 0 ? [392, 494, 587] : [330, 262];
    notes.forEach((freq, i) => sound.tone({ freq, dur: 0.2, type: "triangle", gain: 0.1, at: later(i * 0.11) }));
  },
};
function showSound() {
  $("btn-sound").setAttribute("aria-pressed", String(!sound.muted));
  $("btn-sound").setAttribute("aria-label", t("soundLabel"));
}
sound.muted = store.get("muted") === "1";
const wake = () => sound.unlock();

// ---------- the plan sheet ----------
function buildSheet() {
  $("toys").replaceChildren(
    ...TOYS.map((toy) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.toy = toy.id;
      const picture = document.createElement("img");
      picture.width = toy.pixels[0];
      picture.height = toy.pixels[1];
      picture.src = toy.image;
      picture.alt = "";
      button.append(picture);
      button.addEventListener("click", () => {
        wake();
        sfx.tap();
        plan.toy = toy.id;
        store.set("toy", toy.id);
        showPlan();
        stage?.want(toy.id);
        stage?.showToy(toy.id);
      });
      return button;
    }),
  );
  $("stuff").replaceChildren(
    ...MATERIALS.map((material) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.material = material.id;
      const piece = document.createElement("i");
      piece.style.backgroundImage = `url("art/${material.id}.webp")`;
      button.append(piece, document.createElement("span"), document.createElement("small"));
      button.addEventListener("click", () => {
        wake();
        sfx.knock(material.id, 0.7);
        plan.material = material.id;
        store.set("material", material.id);
        showPlan();
        stage?.wantMaterial(material.id);
        stage?.showMaterial(material.id);
      });
      return button;
    }),
  );
  $("picks").replaceChildren(
    ...PICKS.map((n) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.count = n;
      button.textContent = figure(n);
      button.addEventListener("click", () => setCount(n));
      return button;
    }),
  );
}
let ticked = 0;
function setCount(n) {
  wake();
  const before = plan.count;
  plan.count = clamp(Math.round(n), COUNT.min, COUNT.max);
  store.set("count", plan.count);
  // it ticks as it changes, but not more often than can be heard
  if (plan.count !== before && performance.now() - ticked > 45) {
    ticked = performance.now();
    sfx.pop((plan.count / COUNT.max) ** 0.4);
  }
  showPlan();
}
let drawn = ""; // the plan the stage has drawn
function showPlan() {
  const toy = toyOf(plan.toy), material = materialOf(plan.material), words = names();
  wall = wallOf(plan.count);
  wallX = wallStart(plan.distance);
  for (const button of $("toys").children) {
    const mine = button.dataset.toy === plan.toy;
    button.setAttribute("aria-pressed", String(mine));
    button.setAttribute("aria-label", words.toys[button.dataset.toy]);
    button.title = words.toys[button.dataset.toy];
  }
  $("toy-name").textContent = words.toys[toy.id];
  $("toy-facts").textContent = weight(toy.mass);
  $("toy-tail").textContent = `, ${t("toyLike")[toy.id]}`; // left out where a line has no room for it
  for (const button of $("stuff").children) {
    const kind = materialOf(button.dataset.material);
    button.setAttribute("aria-pressed", String(kind.id === plan.material));
    button.children[1].textContent = words.materials[kind.id];
    button.children[2].textContent = weight(kind.mass);
  }
  for (const button of $("picks").children) button.setAttribute("aria-pressed", String(Number(button.dataset.count) === plan.count));
  $("count-out").textContent = figure(plan.count);
  const slider = $("count");
  if (fromSlider(Number(slider.value)) !== plan.count) slider.value = toSlider(plan.count);
  slider.setAttribute("aria-valuetext", t("planTitle")(plan.count, words.materials[material.id]));
  $("wall-facts").textContent = t("wallFacts")(plan.count, words.materials[material.id], weight(material.mass), weight(material.mass * plan.count)) + (plan.count > 2000 ? t("big") : "");
  drawPlan();
}
/** The wall to be built, drawn on the sheet behind where it will stand. Drawn again only when it has changed. */
function drawPlan() {
  if (!stage) return;
  const title = t("planTitle")(plan.count, names().materials[plan.material]);
  const key = `${title}|${lang}|${wallX}`;
  if (key === drawn) return;
  drawn = key;
  stage.showPlan(wall, wallX, { title, width: metres(wall.width), height: metres(wall.height) });
}
/**
 * What the camera looks at while the sling is aimed: the sling, with the room the pull takes at this
 * moment, and the whole wall with what is written round it. So the picture is as close as it can be,
 * and steps back as the sling is drawn back.
 */
function wholeScene() {
  const u = clamp(Math.max(wall.height, wall.width * 0.6), 0.5, 3.2);
  const pulled = state === "aim" || state === "throw" ? pulling.power : 0;
  const reach = Math.max(1, 0.3 + SLING.pull * pulled + Math.max(...toyOf(plan.toy).size) * 0.55); // how far back the toy's far end is, or the sling's foot
  // Once the toy is on its way the picture goes with it: the sling is left behind, and the wall comes nearer.
  const flown = state === "throw" && smash?.phase === "fly" ? clamp(smash.toy[0] - 1.5, 0, Math.max(0, wallX - 5)) : 0;
  return { x0: flown - reach, x1: wallX + wall.width + (stage?.planReach?.right ?? 0.5) + 0.2, y0: -0.25, y1: Math.max(wall.height + 0.9 * u + 0.5, SLING.y + 1.5) };
}

function applyLanguage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  $("btn-lang").textContent = t("langButton");
  $("btn-lang").setAttribute("aria-label", t("langLabel"));
  $("btn-fewer").setAttribute("aria-label", t("fewer"));
  $("btn-more").setAttribute("aria-label", t("more"));
  $("picks").setAttribute("aria-label", t("round"));
  for (const button of $("picks").children) button.textContent = figure(Number(button.dataset.count));
  $("btn-nearer").setAttribute("aria-label", t("slingNearer"));
  $("btn-further").setAttribute("aria-label", t("slingFurther"));
  showReach();
  shownMeter = "";
  showSound();
  nameButton?.refresh();
  bestSmashes?.refresh();
  showPlan();
  if (state === "done") showResult();
  if (state === "build" || state === "aim" || state === "throw") showHud();
  document.title ||= t("title"); // the site writes the page's title; this is for a copy without one
  measure();
}

// ---------- building ----------
// A wall of one block is there in half a second, one of a thousand in a little over five and the
// largest in a little over six: the more blocks, the faster they come, and within a wall they come
// faster and faster.
const buildTime = (n) => 0.55 + 1.55 * Math.log10(n);
const building = { born: new Float32Array(COUNT.max), ages: new Float32Array(COUNT.max), laid: 0, clock: 0, pace: 1, ends: 0, popped: 0 };
let stepCost = 1; // what one step of the physics takes on this device, in milliseconds
let waiting = false;

async function startBuild(pace = 1) {
  if (waiting) return;
  if (!itself) wake(); // a smash that plays itself was not asked for by a hand, and sound has to be
  waiting = true;
  $("btn-build").disabled = true;
  game.classList.remove("ready");
  try {
    await loadPhysics();
  } finally {
    waiting = false;
    $("btn-build").disabled = false;
    game.classList.add("ready");
  }
  smash?.free();
  smash = new Smash({ toy: plan.toy, material: plan.material, count: plan.count, distance: plan.distance });
  wall = smash.wall;
  wallX = smash.wallX;
  smash.aim(0, 0.35);
  drawPlan();
  stage.layWall(smash.count);
  stage.clearWall();
  const n = smash.count, whole = buildTime(n);
  for (let i = 0; i < n; i++) building.born[i] = 0.3 + (whole - 0.3) * (i / n) ** 0.62;
  Object.assign(building, { laid: 0, clock: 0, pace, ends: building.born[n - 1] + 0.5, popped: 0 });
  record = result = null;
  setState("build");
  showHud();
  say(t("sayBuild")(n));
}
function hurry() {
  if (state === "build") building.pace = Math.max(building.pace, 5);
  else if (state === "throw" && hitAt && !hurried) {
    hurried = true;
    sfx.tap();
  }
}
function tickBuild(dt) {
  const b = building, n = smash.count;
  smash.advance(dt, MOST, BUDGET); // the wall the engine holds is whole from the start, and stands: only its picture goes up
  b.clock += dt * b.pace;
  const before = b.laid;
  while (b.laid < n && b.born[b.laid] <= b.clock) b.laid++;
  for (let i = stage.settled ?? 0; i < b.laid; i++) b.ages[i] = b.clock - b.born[i];
  stage.showBuilding(smash.wall.spots, smash.wallX, b.laid, b.ages);
  if (b.laid > before) {
    // every block is heard while they come one by one; once they come in a rush, the rush is
    const due = performance.now();
    if (due - b.popped > 34) {
      b.popped = due;
      sfx.pop(b.laid / n);
    }
    showCount(b.laid);
    if (!reduced && b.laid - before >= 3) stage.jolt(0.012);
  }
  // The camera stays on what is being built, and steps back as it grows. To either side it shows what
  // is written round the wall: its height to the left, and whatever of its name is wider than it is.
  const rows = Math.max(1, Math.ceil(b.laid / smash.wall.cols));
  const high = Math.max(1.5, rows * BLOCK + 1.0), reach = Math.max(smash.wall.width, 1.6);
  const { left = 0.5, right = 0.5 } = stage.planReach ?? {};
  stage.look({ x0: smash.wallX - left - 0.12, x1: smash.wallX + reach + right + 0.12, y0: -0.2, y1: high }, { closest: 460 });
  if (b.clock >= b.ends) {
    sfx.built();
    startAim();
  }
}

// ---------- aiming ----------
const pulling = { on: false, id: null, x: 0, y: 0, power: 0, angle: 0.35, creaked: 0 };
function startAim() {
  setState("aim");
  smash.aim(0, 0.35);
  Object.assign(pulling, { on: false, power: 0, angle: 0.35 });
  showHud();
  showReach();
  showMeter(0);
  say(t("sayAim"));
  if (itself) playItself();
}
function showReach() {
  const at = RANGES.indexOf(plan.distance);
  $("reach-out").textContent = t("away")(plan.distance);
  $("btn-nearer").disabled = at <= 0;
  $("btn-further").disabled = at >= RANGES.length - 1;
}
/** Moves the sling a step nearer to the wall or further from it. The wall is the same one: it is set up again where it now stands. */
function moveSling(step) {
  if (state !== "aim" || itself || pulling.on) return;
  const next = RANGES[clamp(RANGES.indexOf(plan.distance) + step, 0, RANGES.length - 1)];
  if (next === plan.distance) return;
  wake();
  sfx.tap();
  plan.distance = next;
  store.set("far", next);
  smash.free();
  smash = new Smash({ toy: plan.toy, material: plan.material, count: plan.count, distance: plan.distance });
  wall = smash.wall;
  wallX = smash.wallX;
  smash.aim(0, 0.35);
  Object.assign(pulling, { power: 0, angle: 0.35 });
  drawPlan();
  showReach();
  showMeter(0);
  measure();
}
/** The meter: how much energy a pull of this length gives the toy, as a bar, a word, a number and something to compare it with. */
let shownMeter = "";
function showMeter(power) {
  const kind = smash.toyKind, strong = power >= SLING.least;
  const energy = strong ? energyOf(kind, power) : 0, zone = zoneOf(energy);
  const speed = strong ? launchSpeed(kind, power) : 0;
  const key = `${kind.id}|${strong ? kmh(speed) : -1}|${lang}`; // written anew whenever the speed it names is another
  if (key === shownMeter) return;
  shownMeter = key;
  const meter = $("meter");
  meter.style.setProperty("--at", strong ? `${(meterAt(energy) * 100).toFixed(1)}%` : "0%");
  meter.style.setProperty("--heat", HEAT[zone]);
  meter.classList.toggle("top", strong && zone >= 5);
  $("meter-word").textContent = strong ? t("zones")[zone] : "";
  $("meter-energy").textContent = strong ? joules(energy) : "";
  // before the sling is pulled, the line says what is on it and what that weighs
  $("meter-like").textContent = strong ? t("meterLine")(weight(kind.mass), figure(kmh(speed)), likeOf(energy)) : t("toyLine")(names().toys[kind.id], weight(kind.mass), t("toyLike")[kind.id]);
}
function setPull(power, angle) {
  const allowed = smash.aim(power, angle);
  pulling.power = allowed.power;
  pulling.angle = allowed.angle;
  if (Math.abs(allowed.power - pulling.creaked) > 0.045) {
    pulling.creaked = allowed.power;
    sfx.creak(allowed.power);
  }
}
function letGo() {
  if (state !== "aim") return;
  if (!smash.release()) {
    // hardly pulled: that was not a throw
    setPull(0, pulling.angle);
    $("hint").textContent = t("further");
    return;
  }
  slow = null;
  hitAt = null;
  settling = 1;
  hurried = false;
  behind = 0;
  seen = 1;
  told = 0;
  tempo = Math.min(1, FLIGHT / smash.speed);
  shownSmashed = -1;
  stage.showPath(null);
  setState("throw");
  showHud();
}
/**
 * The elevation a pull of this length asks for. A pull straight back is a throw at the middle of the wall's
 * face, however hard: a fast one flies level and a slow one has to be lobbed, and the sling leans as that
 * takes. `lean` is how far the finger strays from straight back, in radians: back and down is higher up the
 * wall, back and up lower, and an eighth of a turn reaches its top or its foot. Further down than that goes
 * over the wall. Where the pull does not reach that far, it is the throw that gets furthest.
 */
function aimFor(power, lean) {
  const high = smash.wall.height, middle = Math.max(0.15, high / 2), part = lean / (Math.PI / 4);
  const y = part > 1 ? high + (part - 1) * 8 : part > 0 ? middle + part * Math.max(0, high - 0.05 - middle) : middle + Math.max(part, -1) * (middle - 0.1);
  return aimAt(smash.toyKind, smash.wallX + 0.05, y, clamp(power, SLING.least, 1)) ?? 0.62;
}
/** The keyboard's aim: the first key sets a throw that meets the wall, the arrows change it. */
function keyAim(dPower, dAngle) {
  if (state !== "aim") return;
  if (pulling.power < SLING.least) {
    const kind = smash.toyKind;
    const power = pullFor(SOUND / 2);
    const angle = aimAt(kind, smash.wallX + 0.05, Math.max(0.15, smash.wall.height * 0.55), power) ?? 0.5;
    setPull(power, angle);
  } else setPull(clamp(pulling.power + dPower, SLING.least, 1), pulling.angle + dAngle);
}
/** The pen draws a throw as far as the wall: its last stroke ends on the wall's face, or on its top. A throw that clears the wall is drawn to its end. */
function untilWall(path) {
  const x0 = smash.wallX, x1 = x0 + smash.wall.width, top = smash.wall.height;
  for (let i = 1; i < path.length; i++) {
    const [bx, by] = path[i];
    if (bx < x0 || bx > x1 || by > top) continue;
    const [ax, ay] = path[i - 1];
    // how far along this stroke the wall begins: past its face, and under its top
    const part = clamp(Math.max(ax < x0 ? (x0 - ax) / (bx - ax) : 0, ay > top ? (ay - top) / (ay - by) : 0), 0, 1);
    return [...path.slice(0, i), [ax + (bx - ax) * part, ay + (by - ay) * part]];
  }
  return path;
}
function tickAim(dt) {
  smash.advance(dt, MOST, BUDGET); // the wall stands, and time passes
  const kind = smash.toyKind;
  const strong = pulling.power >= SLING.least;
  // The pen's strokes are about half a metre apart, however fast the throw, and further apart where the wall
  // is far off, so that they always reach it. A slow throw is drawn by the clock, as it was.
  const span = smash.wallX + smash.wall.width + 1;
  const apart = Math.max(0.55, span / 36);
  const every = clamp(apart / Math.max(smash.speed, 1), 0.0001, (0.045 * apart) / 0.55);
  stage.showPath(strong ? untilWall(flightPath(kind, pulling.power, pulling.angle, { seconds: 6, every, reach: span })) : null);
  const tag = $("tag");
  tag.hidden = !strong;
  if (strong) {
    const at = stage.toScreen(smash.toy[0], smash.toy[1] + Math.max(...kind.size) * 0.5 + 0.25);
    // as fast as sound or faster, it says so: in a second line, or in the same one where the screen is low
    const word = speedWord(smash.speed);
    const said = t("kmh")(figure(kmh(smash.speed))) + (word ? (innerHeight >= 480 ? "\n" : ", ") + word : "");
    if (tag.textContent !== said) tag.textContent = said;
    tag.style.transform = `translate(${Math.round(clamp(at.x - 40, 6, innerWidth - tag.offsetWidth - 6))}px, ${Math.round(Math.max(120, at.y - 4))}px) translateY(-100%)`; // it stands on the toy, however many lines it has
  }
  showMeter(pulling.power);
  stage.look(wholeScene());
}

// ---------- the throw ----------
// A toy that leaves the sling at several hundred km/h is in the wall a few hundredths of a second later,
// and what it knocks off is out of the picture as quickly. So time is shown as slowly as it takes for the
// eye to follow. On its way the toy is seen at FLIGHT at most: a streak, a good deal faster than the first
// sling ever threw, and at the wall a sixth of a second after it was let go. After that nothing near the
// wall is seen moving faster than SHOWN, and for the moment the toy meets the wall time runs at a tenth
// (DEEP) even of that: the fastest thing there, the toy going in or the blocks it sends off, is seen at
// three metres a second.
const FLIGHT = 70, SHOWN = 30; // m/s
const DEEP = 0.1;
const MOST = 80, BUDGET = 9; // steps of the physics in one picture, and the milliseconds they may take together
// Where the steps of a large smash cost more than that, the smash would drag: so once it has fallen behind for
// half a second, the physics gets LONG milliseconds of every picture. Things then move a pixel or two from one
// picture to the next, and fewer pictures a second show that as well as more.
const LONG = 20;
const HURRY = 4; // a smash that is hurried along is shown this many times as fast, and may take that much more of every picture's time
let hurried = false;
let behind = 0; // for how long the physics has not kept up with the time it was given, in seconds
let seen = 1; // how fast time has really run in the last pictures: what was wanted, or what the device could do
let told = 0;
let tempo = 1; // how fast time runs for what is on the move: 1 is as fast as it really is
let showing = 1; // and how fast it runs in this picture, with the slow moment and the hurry at the end
let slow = null; // the moment after the toy meets the wall is shown slowly: { age } in real seconds
let hitAt = null;
let shownSmashed = -1,
  countedAt = 0;
let settling = 1; // how fast the end of a smash is shown: see tickThrow
let dust = 3; // how many puffs of dust may still rise in this picture
/** The smash is as good as over: no more than a few stragglers (three in a hundred blocks, or the toy) are still faster than a walk. */
function quiet() {
  const place = smash.place, before = smash.before, most = (1.0 * smash.dt) ** 2;
  let moving = 0;
  const dx = smash.toy[0] - smash.toyBefore[0], dy = smash.toy[1] - smash.toyBefore[1];
  if (dx * dx + dy * dy > most) moving++;
  const few = Math.max(1, Math.round(smash.count * 0.03));
  for (let i = 0, n = smash.count * 3; i < n; i += 3) {
    const dx = place[i] - before[i], dy = place[i + 1] - before[i + 1];
    if (dx * dx + dy * dy > most && ++moving > few) return false;
  }
  return true;
}
/** How fast time may run for what there is to see: the toy on its way while it is in the picture, then whatever is fastest near the wall. */
function timeFor() {
  const of = (speed, seen) => Math.min(1, seen / Math.max(speed, 1e-6));
  if (hitAt) return of(smash.busiest, SHOWN);
  if (smash.phase === "stroke") return of(smash.speed, FLIGHT);
  const view = wholeScene();
  if (smash.toy[1] > view.y1 + 1.5 || smash.toy[0] > view.x1 + 1.5) return 1; // thrown out of the picture: nothing to follow until it comes back
  return of(Math.hypot(smash.toyVelocity.x, smash.toyVelocity.y), FLIGHT);
}
function tickThrow(dt) {
  // Time slows at once when something gets fast, and picks up again over a moment.
  const wanted = timeFor();
  tempo = wanted < tempo ? wanted : tempo + (wanted - tempo) * (1 - Math.exp(-dt * 7));
  let pace = tempo;
  if (slow) {
    slow.age += dt;
    const back = clamp((slow.age - 0.55) / 0.6, 0, 1);
    pace = tempo * (DEEP + (1 - DEEP) * back * back * (3 - 2 * back));
    if (back >= 1) slow = null;
  } else if (hitAt) {
    // Once hardly anything flies any more, what is left is waiting for the last block to lie still.
    // That is shown faster: the same steps, more of them in a picture.
    settling += ((quiet() ? 2.6 : 1) - settling) * (1 - Math.exp(-dt * 2.2));
    pace = tempo * settling;
  }
  // The dust and the sling's bands slow down with the picture, but less: a moment that is held still has some life in it.
  // And there is as much dust as that time allows, so a blow shown slowly is not buried in it.
  if (hurried) pace = Math.max(pace, Math.min(1, pace * HURRY));
  showing = pace;
  stage.tempo = clamp(Math.sqrt(pace), 0.2, 1);
  dust = Math.min(3, dust + 180 * dt * stage.tempo);
  const began = performance.now(), from = smash.time;
  const budget = behind > 0.5 ? LONG : BUDGET;
  const steps = smash.advance(dt * pace, hurried ? MOST * HURRY : MOST, hurried ? budget * HURRY : budget);
  if (steps) stepCost += ((performance.now() - began) / steps - stepCost) * 0.2;
  behind = smash.time - from < 0.6 * dt * pace ? Math.min(1, behind + dt) : Math.max(0, behind - 2 * dt);
  // How slowly it is seen is said under the picture: what the eye was meant to get, or less where the device cannot keep up.
  seen += ((smash.time - from) / Math.max(dt, 1e-4) - seen) * (1 - Math.exp(-dt * 6));
  if (performance.now() - told > 250) {
    told = performance.now();
    const times = 1 / Math.max(seen, 1e-7), round = 10 ** Math.max(0, Math.floor(Math.log10(times)) - 1);
    const said = smash.phase !== "fly" || times < 2 ? "" : t("slowed")(figure(Math.round(times / round) * round)) + (hitAt && !hurried && !itself ? ` ${t("hurry")}.` : "");
    if ($("hint").textContent !== said) $("hint").textContent = said;
  }
  const material = smash.material.id;
  for (const e of smash.drain()) {
    if (e.type === "release") {
      sfx.twang(e.power);
      if (smash.speed >= SOUND * 0.97) sfx.boom(smash.speed >= HYPERSONIC * 0.97); // as fast as sound: the bang that comes with it
    }
    else if (e.type === "throw") stage.snapSling(smash.pull.angle);
    else if (e.type === "impact") {
      // how hard: by the energy it arrives with, on the meter's scale
      const hard = clamp(meterAt(e.energy), 0.1, 1);
      pow(e);
      slow = { age: 0 };
      hitAt = { x: e.x, y: e.y };
      sfx.impact(material, hard);
      stage.burst(e.x + 0.35, e.y, 1, 1);
      stage.jolt(0.05 + 0.22 * hard);
    } else if (e.type === "bump") {
      // a fast toy goes through a dozen blocks in one picture: one thud for them is what an ear makes of it
      if (e.speed > 2 && performance.now() - lastThud > 45) {
        lastThud = performance.now();
        sfx.thud(clamp(e.speed / 20, 0, 1));
      }
      if (e.floor && e.speed > 4 && dust >= 1) {
        dust--;
        stage.burst(e.x, 0.06, 0.35);
      }
    } else if (e.type === "knock") {
      const strength = clamp(e.jolt / 9, 0.08, 1), due = performance.now();
      if (dust >= 1) {
        dust--;
        stage.burst(e.x, e.y, strength * 0.8);
      }
      if (due - lastKnock > 42) {
        lastKnock = due;
        sfx.knock(material, strength);
      }
      if (e.din > 60 * smash.material.mass) stage.jolt(0.02);
    }
  }
  // what the camera does: it keeps the whole throw in the picture, goes close when the toy meets the wall,
  // and then steps back to take in everything that came off it
  if (slow && hitAt && !reduced) stage.look({ x0: hitAt.x - 2.2, x1: hitAt.x + 3.4, y0: Math.max(-0.3, hitAt.y - 1.9), y1: hitAt.y + 1.9 }, { closest: 300 });
  else if (hitAt) stage.look(damage());
  else stage.look(wholeScene());
  if (performance.now() - countedAt > 120) {
    countedAt = performance.now();
    const now = smash.result().smashed;
    if (now !== shownSmashed) showCount((shownSmashed = now));
  }
  if (smash.done) finish();
}
/** Writes the blow's word where the toy met the wall: the one the meter showed for that much energy. */
function pow(hit) {
  const el = $("pow"), zone = zoneOf(hit.energy), at = stage.toScreen(hit.x, hit.y + 1.1);
  el.textContent = `${t("zones")[zone]}!`;
  el.style.setProperty("--heat", HEAT[zone]);
  el.hidden = true;
  void el.offsetWidth; // the word comes in anew each time
  el.hidden = false;
  // over the place of the blow, and all of it in the picture however long the word is
  el.style.left = `${Math.round(clamp(at.x - el.offsetWidth * 0.45, 10, Math.max(10, innerWidth - el.offsetWidth - 14)))}px`;
  el.style.top = `${Math.round(clamp(at.y - 50, 70, innerHeight - 220))}px`;
  showMeter(pullFor(hit.speed)); // and the meter says what it arrived with
}
/** The wall and everything that came off it, as far as it is worth looking: what flew further has left the stage, or is about to. */
function damage() {
  let x0 = smash.wallX - 1, x1 = smash.wallX + smash.wall.width + 1, y1 = smash.wall.height + 0.8;
  const place = smash.place, far = smash.wallX + smash.wall.width + STAGE.beyond - 5, near = smash.wallX - STAGE.back + 5;
  for (let i = 0; i < smash.count; i++) {
    const x = place[i * 3];
    if (x > x1 - 0.6 && x < far) x1 = x + 0.6;
    else if (x < x0 + 0.6 && x > near) x0 = x - 0.6;
    y1 = Math.max(y1, Math.min(place[i * 3 + 1] + 0.6, smash.wall.height + 4));
  }
  return { x0, x1, y0: -0.25, y1: Math.max(y1, 1.6) };
}

// ---------- the end ----------
function finish() {
  result = smash.result();
  setState("done");
  showResult();
  const share = result.smashed / result.blocks;
  sfx.result(result.score > 0 ? share : 0);
  say(t("sayDone")(result.smashed, result.blocks, figure(result.score)));
  const status = $("save-status");
  status.textContent = "";
  if (itself) status.textContent = t("itself");
  else if (result.score < 1) status.textContent = t("nothing");
  else {
    // Every smash that moved something is kept on this device and, on whatthe.ai, goes to the rankings by itself.
    const mine = (record = makeRecord(result, player.recordName, runId()));
    rankings.finish(mine, {
      onStatus: (message, _state, outcome) => record === mine && (status.textContent = [outcome.improved ? t("best") : "", message].filter(Boolean).join(" ")),
    });
  }
  if (!itself) $("btn-again").focus({ preventScroll: true });
  else setTimeout(() => state === "done" && itself && nextDemo(), 4200);
}
function showResult() {
  if (!result) return;
  const r = result, share = r.smashed / r.blocks;
  const verdict = !r.hit ? 0 : r.smashed === 0 ? 1 : share >= 1 ? 6 : share >= 0.6 ? 5 : share >= 0.25 ? 4 : share >= 0.05 ? 3 : 2;
  $("verdict").textContent = t("verdicts")[verdict];
  $("score").textContent = figure(r.score);
  const n = t("numbers");
  const kind = toyOf(r.toy), blow = r.hit ?? { speed: r.speed, energy: r.energy };
  const rows = [[n.smashed, t("smashedOf")(figure(r.smashed), figure(r.blocks))]];
  const times = r.weight / kind.mass;
  if (r.smashed) rows.push([n.moved, times >= 2 ? `${weight(r.weight)}, ${t("times")(figure(Math.round(times)))}` : weight(r.weight)], [n.far, metres(r.far)]);
  rows.push(r.hit ? [n.hit, t("kmh")(figure(kmh(r.hit.speed)))] : [n.left, t("kmh")(figure(kmh(r.speed)))]);
  rows.push([n.energy, joules(blow.energy)]);
  // What the numbers mean, in a sentence or two: the energy and what else has as much; then, for a blow that
  // moved something, the force it would take to stop the toy within one block (its energy over that length:
  // work is force times distance), and for one that moved nothing, how much heavier the wall is than the toy.
  const push = blow.energy / BLOCK / 9.81, elephants = Math.round(push / ELEPHANT);
  const all = materialOf(r.material).mass * r.blocks;
  const more = !r.hit ? "" : r.smashed ? t("lessonStop")(weight(push), elephants >= 2 ? figure(elephants) : "") : all >= 2 * kind.mass ? t("lessonWall")(weight(all), figure(Math.round(all / kind.mass))) : "";
  $("lesson").textContent = t("lesson")(weight(kind.mass), figure(kmh(blow.speed)), joules(blow.energy), likeOf(blow.energy)) + more;
  $("numbers").replaceChildren(
    ...rows.flatMap(([term, value]) => {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = term;
      dd.textContent = value;
      return [dt, dd];
    }),
  );
}
function showHud() {
  if (!smash) return;
  const n = smash.count;
  if (state === "build") {
    showCount(building.laid);
    $("of").textContent = t("of")(figure(n));
    $("hint").textContent = t("hurry");
  } else if (state === "aim") {
    showCount(n);
    $("of").textContent = t("blocksLeft")(n, weight(smash.material.mass * n));
    $("hint").textContent = t("pull");
  } else if (state === "throw") {
    showCount(Math.max(0, shownSmashed));
    $("of").textContent = t("smashedSoFar");
    $("hint").textContent = "";
  }
}
/** The big number at the foot of the picture. In the thousands it is set a size smaller, so that its line holds what follows it. */
function showCount(n) {
  $("laid").textContent = figure(n);
  $("tally").classList.toggle("long", n > 999);
}
function toPlan() {
  itself = false;
  setState("plan");
  stage?.clearWall();
  stage?.showPath(null);
  showPlan();
  say(t("sayPlan"));
}

// ---------- a smash that plays itself: ?demo ----------
// The page builds a wall, pulls the sling and lets go, over and over, each time with another toy and
// another wall. Nothing of it is saved. ?demo&toy=hero&material=steel&n=40 begins with that one.
const DEMOS = [["dragon", "wood", 150, 1235], ["alien", "gold", 60, 1235], ["hero", "styrofoam", 400, 300], ["blue", "concrete", 300, 6174], ["teal", "steel", 150, 1235], ["dragon", "gold", 1000, 12348]];
let demoAt = 0;
let demoSpeed = SOUND; // how fast the smash that plays itself throws, m/s
function nextDemo() {
  const [toy, material, count, kmh] = DEMOS[demoAt++ % DEMOS.length];
  demoSpeed = kmh / 3.6;
  Object.assign(plan, { toy, material, count });
  showPlan();
  stage.want(toy);
  stage.wantMaterial(material);
  Promise.all([stage.showToy(toy), stage.showMaterial(material)]).then(() => startBuild(1.3));
}
function playItself() {
  const kind = smash.toyKind;
  const power = pullFor(demoSpeed);
  const angle = aimAt(kind, smash.wallX + 0.05, Math.max(0.15, smash.wall.height * 0.6), power) ?? 0.5;
  const began = performance.now();
  const draw = () => {
    if (state !== "aim" || !itself) return;
    const age = (performance.now() - began) / 1000;
    if (age < 0.5) return requestAnimationFrame(draw); // a breath before the pull
    const part = clamp((age - 0.5) / 1.1, 0, 1);
    setPull(power * (1 - (1 - part) ** 3), angle);
    if (age < 2.0) requestAnimationFrame(draw);
    else letGo();
  };
  requestAnimationFrame(draw);
}

// ---------- the picture, sixty times a second ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!stage) return;
  let pace = 3.2;
  const seconds = now / 1000;
  if (state !== "throw") stage.tempo = 1; // only a throw slows the stage's own time
  if (state === "plan") {
    // the toy waits in the pouch and looks about
    const kind = toyOf(plan.toy);
    const angle = 0.3, lead = kind.lead === null ? 0 : angle + kind.lead;
    const y = SLING.y + 0.025 * Math.sin(seconds * 2.1);
    stage.placeToy(SLING.x - 0.12, y, lead, reduced ? 0 : 0.2 * Math.sin(seconds * 1.1));
    stage.placeSling(SLING.x - 0.12, y, angle, Math.max(...kind.size) * 0.3);
    stage.look(wholeScene());
  } else if (smash) {
    if (state === "build") tickBuild(dt);
    else if (state === "aim") tickAim(dt);
    else if (state === "throw") {
      tickThrow(dt);
      pace = slow ? 5 : 2.4;
    } else if (state === "done") stage.look(damage());
    if (state !== "build") stage.showBlocks(smash.place, smash.before, state === "throw" ? smash.between : 1);
    const kind = smash.toyKind, k = state === "throw" ? smash.between : 1;
    const x = smash.toyBefore[0] + (smash.toy[0] - smash.toyBefore[0]) * k, y = smash.toyBefore[1] + (smash.toy[1] - smash.toyBefore[1]) * k;
    let turn = smash.toy[2] - smash.toyBefore[2];
    if (turn > Math.PI) turn -= 2 * Math.PI;
    else if (turn < -Math.PI) turn += 2 * Math.PI;
    const held = smash.phase === "aim" || smash.phase === "stroke";
    stage.placeToy(x, y, smash.toyBefore[2] + turn * k, reduced ? 0 : held ? 0.16 * Math.sin(seconds * 1.3) : 0.12 * Math.sin(seconds * 2.2));
    if (held) stage.placeSling(x, y, smash.pull.angle, Math.max(...kind.size) * 0.3);
  }
  if (peek) {
    stage.setInsets({ top: 0, left: 0, right: 0, bottom: 0 });
    stage.look(peek, { closest: 4000, snap: true });
  }
  stage.frame(dt, pace);
}

// ---------- hands ----------
function wire() {
  const canvas = $("stage");
  canvas.addEventListener("pointerdown", (e) => {
    wake();
    if (state === "build" || state === "throw") return hurry();
    if (state !== "aim" || itself || pulling.on) return;
    e.preventDefault();
    Object.assign(pulling, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY });
    canvas.setPointerCapture?.(e.pointerId);
    game.classList.add("pulling");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pulling.on || e.pointerId !== pulling.id || state !== "aim") return;
    // The sling follows the finger from wherever it came down. Half of the screen's shorter side is a full pull:
    // a long way, so that the last of it is felt, and from the middle of a phone there is just room for it.
    const full = Math.min(240, Math.min(innerWidth, innerHeight) * 0.5);
    const dx = (e.clientX - pulling.x) / full, dy = (e.clientY - pulling.y) / full;
    const power = Math.hypot(dx, dy);
    // How far back says how hard, and which way where on the wall (aimFor). A pull forward is no pull.
    setPull(dx > 0.2 * power ? 0 : power, power < 0.02 ? pulling.angle : aimFor(power, Math.atan2(dy, -dx)));
    $("hint").textContent = t("pull");
  });
  const up = (e) => {
    if (!pulling.on || e.pointerId !== pulling.id) return;
    pulling.on = false;
    game.classList.remove("pulling");
    if (e.type === "pointercancel") return setPull(0, pulling.angle);
    letGo();
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
    const button = e.target instanceof HTMLButtonElement;
    if (e.key === "Escape" && state !== "plan") return toPlan();
    if ((state === "build" || state === "throw") && (e.key === " " || e.key === "Enter") && !button) {
      e.preventDefault();
      wake();
      return hurry();
    }
    if (state === "aim" && !itself) {
      const step = { ArrowLeft: [0.04, 0], ArrowRight: [-0.04, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
      if (step) {
        e.preventDefault();
        wake();
        return keyAim(...step);
      }
      if ((e.key === " " || e.key === "Enter") && !button) {
        e.preventDefault();
        wake();
        if (pulling.power < SLING.least) return keyAim(0, 0);
        return letGo();
      }
    }
  });

  $("btn-build").addEventListener("click", () => startBuild());
  $("btn-again").addEventListener("click", () => startBuild(1.7));
  $("btn-new").addEventListener("click", toPlan);
  $("btn-quit").addEventListener("click", toPlan);
  for (const [id, step] of [["btn-nearer", -1], ["btn-further", 1]])
    $(id).addEventListener("click", (e) => {
      moveSling(step);
      if (e.detail > 0) e.currentTarget.blur(); // pressed with a finger or the mouse: the keys go on aiming the sling
    });
  $("btn-ranks").addEventListener("click", () => rankings.open());
  $("btn-fewer").addEventListener("click", () => setCount(plan.count - 1));
  $("btn-more").addEventListener("click", () => setCount(plan.count + 1));
  $("count").addEventListener("input", (e) => setCount(fromSlider(Number(e.target.value))));
  $("btn-lang").addEventListener("click", () => {
    lang = lang === "de" ? "en" : "de";
    store.set("lang", lang);
    applyLanguage();
  });
  $("btn-sound").addEventListener("click", () => {
    sound.setMuted(!sound.muted);
    store.set("muted", sound.muted ? "1" : "0");
    if (!sound.muted) {
      wake();
      sfx.tap();
    }
    showSound();
  });
  const fit = () => {
    stage?.resize();
    measure();
  };
  addEventListener("resize", fit);
  addEventListener("orientationchange", fit);
  beside.addEventListener?.("change", fit);
  new ResizeObserver(measure).observe($("plan"));
  new ResizeObserver(measure).observe($("result"));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sound.suspend();
    last = performance.now();
  });
}

// ---------- off we go ----------
async function begin() {
  buildSheet();
  wire();
  applyLanguage();
  setState("plan");
  // The plan is written on the stage in the page's own hand, so that has to be there first.
  await Promise.race([document.fonts.load('600 20px "Shantell Sans"'), new Promise((done) => setTimeout(done, 1500))]).catch(() => {});
  document.fonts.ready.then(measure).catch(() => {}); // words in the page's own hand are as wide as that hand writes them
  try {
    stage = new Stage($("stage"), { reduced, light: coarse });
  } catch (error) {
    $("wait").textContent = t("broken");
    $("btn-build").disabled = true;
    console.error(error);
    return;
  }
  measure();
  drawPlan();
  stage.look(wholeScene(), { snap: true });
  stage.want(plan.toy);
  stage.wantMaterial(plan.material);
  loadPhysics().catch(() => {}); // fetched while the plan is made; the button waits for it if it has to
  await Promise.all([stage.showToy(plan.toy), stage.showMaterial(plan.material)]);
  game.classList.add("ready");
  // The start card's "Playing as …" button opens the site's name sheet, and the list shows the best smashes.
  nameButton = rankings.nameButton($("btn-name"));
  bestSmashes = rankings.shortlist($("shortlist"));
  say(t("sayPlan"));
  requestAnimationFrame(frame);
  if (demo) {
    itself = true;
    demoAt = DEMOS.findIndex(([toy, material]) => toy === plan.toy && material === plan.material);
    demoSpeed = Number(query.get("kmh")) > 0 ? Number(query.get("kmh")) / 3.6 : SOUND;
    if (demoAt < 0 || query.has("n")) startBuild(1.3).then(() => (demoAt = 0));
    else nextDemo();
  }
}
begin();
// For the tests that play the page, and for anyone curious in the console: nothing the game itself uses.
let peek = null; // a part of the stage to look at instead, from the console: __smasher.peek({ x0, x1, y0, y1 })
let frames = 0,
  since = performance.now();
(function count() {
  frames++;
  requestAnimationFrame(count);
})();
window.__smasher = {
  hit: () => !!smash?.impact,
  fps: () => Math.round((frames * 1000) / (performance.now() - since)),
  state: () => state,
  result: () => result,
  stepCost: () => stepCost,
  tempo: () => (state === "throw" ? showing : 1),
  peek: (rect) => ((peek = rect), rect || measure()),
  retitle: (title) => stage.showPlan(wall, wallX, { title, width: metres(wall.width), height: metres(wall.height) }), // for the pictures the site shows of the game
};

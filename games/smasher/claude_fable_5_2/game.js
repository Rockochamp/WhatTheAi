// Project Smasher — Claude Fable 5.2 edition. The page around the smash: the
// plan (which toy, how many blocks, made of what), the wall going up block by
// block, the pull on the sling, and what the smash was worth. And the film
// of a shot with the light-speed sling, which is over before a block can move.
import { prefs, runId, clamp, Sound } from "../../../js/fable/kit.js?v=2";
import { Smash, loadPhysics, CHOICES, MATERIALS, COUNT, SLING, STAGE, DISTANCE, SOUND, HYPERSONIC, BLOCK, SHELL, MOVED, wallOf, wallStart, launchSpeed, pullFor, energyOf, flightPath, aimAt, toyOf, materialOf, clampAngle, poseOf } from "./sim.js?v=7";
import { C, FATE, lightShot, lightSpeed, lightPull, lightEnergy, whereAt, filmOf, reachOf, reachTime } from "./light.js?v=3";
import { LightSound, beats } from "./lightsound.js?v=1";
import { TANK, SHOULDER, SHOT, RELOAD, SASER, muzzleAt, gunAngle, boreOf, megaton, cut, ringOf, tearsAt, noteOf } from "./tank.js?v=2";
import { TankSound } from "./tanksound.js?v=2";
import { Stage } from "./render.js?v=8";
import { rankings, rules, makeRecord, player, WORDS } from "./records.js?v=8";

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
    lede: "Pick a toy, say how many blocks, watch the wall go up. Then aim, pull back and let go.",
    stepToy: "Pick a toy",
    stepBlocks: "Set the blocks",
    stepBuild: "Watch it build",
    stepSmash: "Smash",
    who: "Who smashes?",
    many: "How many blocks?",
    made: "Made of",
    build: "Build the wall",
    fine: "The further the pull, the faster: from 1 km/h to ten times the speed of sound, 12,348 km/h, for every toy. Each weighs what the real thing weighs. Weight and speed make the energy of the blow: twice the weight is twice the energy, twice the speed four times. A point is a kilogram of block moved a metre. A switch at the sling strings it for the speed of light.",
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
    toyLike: { mosquito: "hundreds of times as heavy as a real one", alien: "as heavy as a twelve-year-old", hero: "as heavy as a grown man in armour", tank: "as heavy as a real battle tank", blue: "as heavy as a Formula 1 car", teal: "as heavy as a Formula 1 car with a full tank", dragon: "as heavy as a real monster truck" },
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
    aimHint: coarse ? "Aim: slide the cross to where it should hit, then let go." : "Aim: click the wall where it should hit. The Up and Down keys move the cross.",
    pull: coarse ? "Pull back and let go. A little is slow, all the way is hypersonic! A tap aims again." : "Drag back and let go: a little is slow, all the way is hypersonic. Or the Left and Right keys, then Space. A click aims again.",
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
    sayAim: "The wall stands. First aim: move the cross on the wall. Then pull the sling back and let go.",
    sayPull: "Now pull the sling back and let go.",
    sayDone: (n, all, score) => `${n} of ${all} smashed, ${score} points.`,
    tooLittle: "Less than one point: too little to rank.",
    // the light-speed sling
    light: "Light speed",
    lightLabel: "The light-speed sling",
    pullLight: coarse ? "Pull back and let go: all the way is 99.9999 % of the speed of light. A tap aims again." : "Drag back and let go, or the Left and Right keys, then Space: all the way is 99.9999 % of the speed of light. A click aims again.",
    ofLight: (pct) => `${pct} % of light speed`,
    lightUnit: "of light speed",
    kms: (v) => `${v} km a second`,
    lightLine: (kg, pct, like) => `${kg} at ${pct} % of light speed: ${like}`,
    zonesLight: ["VOLCANIC", "WORLD-SHAKING", "COSMIC"],
    swiss: (n, span) => `as much electricity as all of Switzerland uses in ${n} ${span}`,
    world: (n) => `as much energy as the whole world uses in ${n} years`,
    spans: { s: ["second", "seconds"], min: ["minute", "minutes"], h: ["hour", "hours"], d: ["day", "days"], y: ["year", "years"] },
    amounts: [["thousand"], ["million"], ["billion"], ["trillion"], ["quadrillion"], ["quintillion"], ["sextillion"], ["septillion"]],
    slowedBig: (n) => `Slow motion: ${n} times slower.`,
    watch: { ns: "billionths of a second", us: "millionths of a second", ms: "thousandths of a second", s: "seconds" },
    shorter: (n) => `${n} times shorter`,
    filmAir: "The air cannot get out of the way: it glows like a shooting star.",
    filmNuclei: "The air cannot get out of the way: atomic nuclei merge and shatter.",
    filmWall: "Not one block has had time to move.",
    filmFire: "All that energy is heat and light now: a fireball.",
    filmMiss: "Missed. But the air it tore through is on fire.",
    lightVerdicts: ["Nothing left: all plasma.", "Gone. Not a block left on the stage."],
    lightNumbers: { speed: "Speed", energy: "Energy", met: "At the wall after", plasma: "Turned to plasma", blown: "Blown away", stayed: "Still in place" },
    blocks: (n, one) => `${n} ${one ? "block" : "blocks"}`,
    lightLesson: (kg, pct, energy, like) => `${kg} at ${pct} % of light speed carries ${energy}: ${like}.`,
    lessonShort: (n) => ` It flew ${n} times shorter than it is: lengths shrink near light speed.`,
    lessonNear: " Each step closer to light speed costs more energy than the last, so nothing that weighs anything ever gets there.",
    lessonAir: " The air could not get out of its way and heated it like a shooting star.",
    lessonNuclei: " The air's atoms hit it so hard that nuclei merged and shattered: the strong nuclear force, a piece of quantum physics.",
    lessonGuess: " It was over before a block could move. What became of the wall is an estimate: nobody has thrown anything this fast.",
    fineTank: "The tank robot is not thrown. It stands where the sling stood. As a tank it fires a rod that bores into the middle of the wall, and in the rod is a megaton: when that goes off, nothing is left. Tap the tank and it folds up into a robot with a sound laser in each arm: they go straight through the wall, and whatever they touch turns into sound.",
    cannon: "Cannon",
    lasers: "Lasers",
    weaponsLabel: "The tank robot's weapons",
    tankCannon: coarse ? "Touch where the rod should go in, and let go. Tap the tank and it becomes a robot." : "Press where the rod should go in, and let go. Or the Up and Down keys, and Space.",
    tankLaser: coarse ? "Hold a finger on the wall and move it: the beams go straight through, and what they touch turns into sound." : "Hold the mouse on the wall and move it: the beams go straight through, and what they touch turns into sound. Or hold Space, with the Up and Down keys.",
    tankFew: "What glows is still standing: aim there.",
    tankUp: "It folds up into a robot…",
    tankDown: "…and down into a tank again.",
    standing: (all) => `of ${all} still standing`,
    sayTank: "The wall stands. As a tank it fires a rod with a megaton in it where you touch. As a robot it cuts through the wall with two sound lasers.",
    shellLine: (like) => `A rod of tungsten, 10 kg at 5,589 km/h, bores into the middle. Then 23 g of antimatter go off: 1 megaton, ${like}.`,
    boreCaption: "A rod of tungsten, as heavy as gold. No block stops it.",
    armCaption: (grams) => `It has stopped. In it, ${grams} g of antimatter are let go…`,
    megaScore: "1 megaton",
    megaUnit: "of TNT, set free inside the wall",
    megaNumbers: { energy: "Energy", antimatter: "Antimatter it takes", deep: "The rod went in", stopped: "The rod stopped after", newton: (stuff) => `In ${stuff} it can go`, bored: "Bored through", plasma: "Turned to plasma", sung: "Sound before that" },
    megaLesson: (grams, like) => `A megaton is what a million tonnes of TNT set free: ${like}. No explosive brings that in a rod. Antimatter could: ${grams} g of it and as much of the rod are gone, and all their mass is energy, E = mc². It is the one thing made up here: all the antimatter ever made is a few billionths of a gram. `,
    megaNewton: (stuff, denser, depth) => `How deep a rod goes, Newton worked out 300 years ago: its own length, times how many times denser it is than what it meets. The rod is ${denser} times as dense as ${stuff}: ${depth}. `,
    megaSame: (stuff, depth) => `How deep a rod goes, Newton worked out 300 years ago: its own length, times how many times denser it is than what it meets. The rod is about as dense as ${stuff}: so it gets its own length in, ${depth}, and no further. `,
    megaToy: "The tank robot would be plasma too. But it is a toy: nothing ever happens to it. What became of the wall is an estimate.",
    grams: (g) => `${g} g`,
    metres: (m) => `${m} m`,
    decibels: (db) => `${db} dB`,
    laserLine: (stuff, tears, times) => `A block of ${stuff} tears at ${tears} dB. The beams bring 220 dB, ${times} times as much: every 10 dB is ten times the power.`,
    laserWord: "Sound",
    tankVerdict: "The wall is gone.",
    tankUnit: "blocks down",
    tankNumbers: { beams: "Lasers on for", sung: "Turned into sound", level: "Sound in the beams", tears: (stuff) => `A block of ${stuff} tears at`, rings: () => "and rings at", knocked: "Fell, and counted as down" },
    seconds: (s) => `${s} s`,
    hertz: (hz) => `${hz} Hz`,
    lessonLoud: "In air no sound can be louder than 194 dB: there the troughs of its waves are empty space. In a solid there is no such limit before the stuff itself gives. Concrete gives first: it is strong when it is squeezed and weak when it is pulled. ",
    lessonSaser: "Sound in a solid pulls at it, wave after wave, and the louder the sound, the harder the pull. A sound that pulls harder than the stuff holds together tears it at once. Doctors break kidney stones that way, from outside the body. Sound lasers are real too (they are called sasers), but these two are made up. ",
    lessonPitch: "Every block went with the note it rings at: steel highest and styrofoam lowest, because sound runs fastest through what is stiff and light.",
    tankUnranked: "The tank robot is not ranked.",
    unranked: "Shots with the light-speed sling are not ranked.",
    sayLight: (pct) => `A shot at ${pct} % of light speed.`,
    langLabel: "Sprache wechseln: Deutsch",
    langButton: "DE",
    soundLabel: "Sound",
  },
  de: {
    title: "Project Smasher, Claude Fable 5.2 Edition",
    lede: "Wähl ein Spielzeug, sag wie viele Klötze, schau der Mauer beim Wachsen zu. Dann ziel, zieh auf und lass los.",
    stepToy: "Spielzeug wählen",
    stepBlocks: "Klötze wählen",
    stepBuild: "Bauen lassen",
    stepSmash: "Smash",
    who: "Wer kracht rein?",
    many: "Wie viele Klötze?",
    made: "Aus",
    build: "Mauer bauen",
    fine: "Je weiter du ziehst, desto schneller: von 1 km/h bis zur zehnfachen Schallgeschwindigkeit, 12'348 km/h, für jedes Spielzeug. Jedes wiegt, was das echte Ding wiegt. Gewicht und Tempo ergeben die Energie des Aufpralls: doppeltes Gewicht ist doppelte Energie, doppeltes Tempo die vierfache. Ein Punkt ist ein Kilogramm Klotz, einen Meter weit bewegt. Ein Schalter bei der Schleuder spannt sie für die Lichtgeschwindigkeit.",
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
    toyLike: { mosquito: "mehrere hundertmal so schwer wie eine echte", alien: "so schwer wie ein Kind von zwölf Jahren", hero: "so schwer wie ein Mann in Rüstung", tank: "so schwer wie ein echter Kampfpanzer", blue: "so schwer wie ein Formel-1-Auto", teal: "so schwer wie ein Formel-1-Auto mit vollem Tank", dragon: "so schwer wie ein echter Monstertruck" },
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
    aimHint: coarse ? "Zielen: Schieb das Kreuz dorthin, wo es treffen soll, und lass los." : "Zielen: Klick an die Mauer, wo es treffen soll. Die Pfeiltasten hoch und runter bewegen das Kreuz.",
    pull: coarse ? "Aufziehen und loslassen. Wenig ist langsam, ganz durch ist Hyperschall! Antippen zielt neu." : "Aufziehen und loslassen: wenig ist langsam, ganz durch ist Hyperschall. Oder die Pfeiltasten links und rechts, dann die Leertaste. Ein Klick zielt neu.",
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
    sayAim: "Die Mauer steht. Erst zielen: das Kreuz auf der Mauer verschieben. Dann die Schleuder aufziehen und loslassen.",
    sayPull: "Jetzt die Schleuder aufziehen und loslassen.",
    sayDone: (n, all, score) => `${n} von ${all} umgehauen, ${score} Punkte.`,
    tooLittle: "Weniger als ein Punkt: zu wenig für die Rangliste.",
    light: "Lichttempo",
    lightLabel: "Die Lichtschleuder",
    pullLight: coarse ? "Aufziehen und loslassen: ganz durchgezogen sind es 99.9999 % der Lichtgeschwindigkeit. Antippen zielt neu." : "Aufziehen und loslassen, oder die Pfeiltasten links und rechts, dann die Leertaste: ganz durchgezogen sind es 99.9999 % der Lichtgeschwindigkeit. Ein Klick zielt neu.",
    ofLight: (pct) => `${pct} % der Lichtgeschwindigkeit`,
    lightUnit: "der Lichtgeschwindigkeit",
    kms: (v) => `${v} km pro Sekunde`,
    lightLine: (kg, pct, like) => `${kg} mit ${pct} % der Lichtgeschwindigkeit: ${like}`,
    zonesLight: ["VULKANISCH", "WELTERSCHÜTTERND", "KOSMISCH"],
    swiss: (n, span) => `so viel Strom, wie die ganze Schweiz in ${n} ${span} braucht`,
    world: (n) => `so viel Energie, wie die ganze Welt in ${n} Jahren braucht`,
    spans: { s: ["Sekunde", "Sekunden"], min: ["Minute", "Minuten"], h: ["Stunde", "Stunden"], d: ["Tag", "Tagen"], y: ["Jahr", "Jahren"] },
    amounts: [["Tausend", "Tausend"], ["Million", "Millionen"], ["Milliarde", "Milliarden"], ["Billion", "Billionen"], ["Billiarde", "Billiarden"], ["Trillion", "Trillionen"], ["Trilliarde", "Trilliarden"], ["Quadrillion", "Quadrillionen"]],
    slowedBig: (n) => `Zeitlupe: ${n} Mal langsamer.`,
    watch: { ns: "Milliardstelsekunden", us: "Millionstelsekunden", ms: "Tausendstelsekunden", s: "Sekunden" },
    shorter: (n) => `${n}-mal kürzer`,
    filmAir: "Die Luft kann nicht ausweichen: Es glüht wie eine Sternschnuppe.",
    filmNuclei: "Die Luft kann nicht ausweichen: Atomkerne verschmelzen und zerplatzen.",
    filmWall: "Noch kein Klotz hatte Zeit, sich zu bewegen.",
    filmFire: "Die ganze Energie ist jetzt Hitze und Licht: ein Feuerball.",
    filmMiss: "Daneben. Aber die Luft, durch die es fuhr, brennt.",
    lightVerdicts: ["Nichts mehr da: alles Plasma.", "Weg. Kein Klotz mehr auf der Bühne."],
    lightNumbers: { speed: "Tempo", energy: "Energie", met: "An der Mauer nach", plasma: "Zu Plasma geworden", blown: "Weggefegt", stayed: "Noch am Platz" },
    blocks: (n, one) => `${n} ${one ? "Klotz" : "Klötze"}`,
    lightLesson: (kg, pct, energy, like) => `In ${kg} mit ${pct} % der Lichtgeschwindigkeit stecken ${energy}: ${like}.`,
    lessonShort: (n) => ` Es flog ${n}-mal kürzer, als es ist: Nahe der Lichtgeschwindigkeit schrumpfen Längen.`,
    lessonNear: " Jeder Schritt näher an die Lichtgeschwindigkeit kostet mehr Energie als der letzte, darum kommt nichts, was etwas wiegt, je dorthin.",
    lessonAir: " Die Luft konnte nicht ausweichen und heizte es auf wie eine Sternschnuppe.",
    lessonNuclei: " Die Atome der Luft trafen es so hart, dass Kerne verschmolzen und zerplatzten: die starke Kernkraft, ein Stück Quantenphysik.",
    lessonGuess: " Es war vorbei, bevor sich ein Klotz bewegen konnte. Was aus der Mauer wurde, ist geschätzt: So schnell hat noch niemand etwas geworfen.",
    fineTank: "Der Panzer-Roboter wird nicht geworfen. Er steht dort, wo die Schleuder stand. Als Panzer schiesst er einen Stab, der sich bis in die Mitte der Mauer bohrt, und im Stab steckt eine Megatonne: Wenn die hochgeht, bleibt nichts übrig. Tipp auf den Panzer, und er klappt sich zum Roboter auf, mit einem Schall-Laser in jedem Arm: Die gehen gerade durch die Mauer, und was sie berühren, wird zu Schall.",
    cannon: "Kanone",
    lasers: "Laser",
    weaponsLabel: "Die Waffen des Panzer-Roboters",
    tankCannon: coarse ? "Tipp dorthin, wo der Stab hineingehen soll, und lass los. Tipp auf den Panzer, und er wird zum Roboter." : "Drück dorthin, wo der Stab hineingehen soll, und lass los. Oder die Pfeiltasten hoch und runter, dann die Leertaste.",
    tankLaser: coarse ? "Halt einen Finger auf die Mauer und beweg ihn: Die Strahlen gehen gerade durch, und was sie berühren, wird zu Schall." : "Halt die Maus auf die Mauer und beweg sie: Die Strahlen gehen gerade durch, und was sie berühren, wird zu Schall. Oder halt die Leertaste, mit den Pfeiltasten hoch und runter.",
    tankFew: "Was leuchtet, steht noch: Ziel dorthin.",
    tankUp: "Er klappt sich zum Roboter auf…",
    tankDown: "…und wieder zum Panzer zusammen.",
    standing: (all) => `von ${all} stehen noch`,
    sayTank: "Die Mauer steht. Als Panzer schiesst er dorthin, wo du tippst, einen Stab mit einer Megatonne darin. Als Roboter schneidet er mit zwei Schall-Lasern durch die Mauer.",
    shellLine: (like) => `Ein Stab aus Wolfram, 10 kg mit 5'589 km/h, bohrt sich bis in die Mitte. Dann gehen 23 g Antimaterie hoch: 1 Megatonne, ${like}.`,
    boreCaption: "Ein Stab aus Wolfram, so schwer wie Gold. Kein Klotz hält ihn auf.",
    armCaption: (grams) => `Er steht. In ihm werden ${grams} g Antimaterie freigelassen…`,
    megaScore: "1 Megatonne",
    megaUnit: "TNT, mitten in der Mauer freigesetzt",
    megaNumbers: { energy: "Energie", antimatter: "Antimaterie dafür", deep: "Der Stab drang ein", stopped: "Stab steckte nach", newton: (stuff) => `In ${stuff} käme er`, bored: "Durchbohrt", plasma: "Zu Plasma geworden", sung: "Vorher schon Schall" },
    megaLesson: (grams, like) => `Eine Megatonne ist, was eine Million Tonnen TNT freisetzen: ${like}. Kein Sprengstoff bringt das in einem Stab unter. Antimaterie könnte es: ${grams} g davon und gleich viel vom Stab sind weg, und ihre ganze Masse ist Energie, E = mc². Das ist hier das eine Erfundene: Alle Antimaterie, die je hergestellt wurde, wiegt ein paar Milliardstel Gramm. `,
    megaNewton: (stuff, denser, depth) => `Wie tief ein Stab eindringt, hat Newton vor 300 Jahren ausgerechnet: seine eigene Länge, mal so oft, wie er dichter ist als das, was er trifft. Der Stab ist ${denser} Mal so dicht wie ${stuff}: ${depth}. `,
    megaSame: (stuff, depth) => `Wie tief ein Stab eindringt, hat Newton vor 300 Jahren ausgerechnet: seine eigene Länge, mal so oft, wie er dichter ist als das, was er trifft. Der Stab ist etwa so dicht wie ${stuff}: Also kommt er seine eigene Länge weit, ${depth}, und nicht weiter. `,
    megaToy: "Auch der Panzer-Roboter wäre Plasma. Aber er ist ein Spielzeug: Ihm passiert nie etwas. Was aus der Mauer wurde, ist geschätzt.",
    grams: (g) => `${g} g`,
    metres: (m) => `${m} m`,
    decibels: (db) => `${db} dB`,
    laserLine: (stuff, tears, times) => `Ein Klotz aus ${stuff} reisst bei ${tears} dB. Die Strahlen bringen 220 dB, ${times} Mal so viel: Alle 10 dB sind zehnmal so viel Leistung.`,
    laserWord: "Schall",
    tankVerdict: "Die Mauer ist weg.",
    tankUnit: "Klötze unten",
    tankNumbers: { beams: "Laser an für", sung: "Zu Schall geworden", level: "Schall in den Strahlen", tears: (stuff) => `Ein Klotz aus ${stuff} reisst bei`, rings: () => "und klingt bei", knocked: "Gefallen, und als unten gezählt" },
    seconds: (s) => `${s} s`,
    hertz: (hz) => `${hz} Hz`,
    lessonLoud: "In der Luft kann kein Schall lauter sein als 194 dB: Dort sind die Täler seiner Wellen leerer Raum. In einem festen Stoff gibt es keine solche Grenze, bis der Stoff selbst nachgibt. Beton gibt zuerst nach: Er hält viel aus, wenn man ihn drückt, und wenig, wenn man an ihm zieht. ",
    lessonSaser: "Schall in einem festen Stoff zieht an ihm, Welle um Welle, und je lauter der Schall, desto stärker der Zug. Schall, der stärker zieht, als der Stoff zusammenhält, zerreisst ihn sofort. So zertrümmern Ärztinnen Nierensteine, von aussen. Auch Schall-Laser gibt es wirklich (sie heissen Saser), aber diese zwei sind erfunden. ",
    lessonPitch: "Jeder Klotz ging mit dem Ton, bei dem er klingt: Stahl am höchsten und Styropor am tiefsten, weil Schall am schnellsten durch das läuft, was steif und leicht ist.",
    tankUnranked: "Der Panzer-Roboter kommt nicht in die Rangliste.",
    unranked: "Schüsse mit der Lichtschleuder kommen nicht in die Rangliste.",
    sayLight: (pct) => `Ein Schuss mit ${pct} % der Lichtgeschwindigkeit.`,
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
/** A large number in words: 75 million, 1.2 billion, 547 trillion. Below a million it is written out, rounded to two figures. */
function inWords(n) {
  if (n < 1e6) {
    const round = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(n, 1))) - 1);
    return figure(Math.round(n / round) * round);
  }
  let group = Math.floor(Math.log10(n) / 3 + 1e-9), shown = n / 1000 ** group;
  shown = shown < 9.95 ? Math.round(shown * 10) / 10 : Math.round(shown);
  if (shown >= 1000) {
    group++;
    shown = 1;
  }
  const words = t("amounts")[Math.min(group, t("amounts").length) - 1];
  return `${figure(shown, shown % 1 ? 1 : 0)} ${words[shown === 1 ? 0 : words.length - 1]}`;
}
/** An energy as it is said: 39 µJ, 1.5 J, 235 J, 48 kJ, 2.4 MJ, 294 MJ, 29.4 GJ, and from a million million joules on in words: 547 trillion J. */
function joules(e) {
  if (e < 1e-3) return `${figure(e * 1e6, e < 1e-5 ? 1 : 0)} µJ`;
  if (e < 1) return `${figure(e * 1000, e < 0.01 ? 1 : 0)} mJ`;
  if (e < 1000) return `${figure(e, e < 10 ? 1 : 0)} J`;
  if (e < 1e6) return `${figure(e / 1000, e < 1e4 ? 1 : 0)} kJ`;
  if (e < 1e9) return `${figure(e / 1e6, e < 1e8 ? 1 : 0)} MJ`;
  if (e < 1e12) return `${figure(e / 1e9, e < 1e11 ? 1 : 0)} GJ`;
  return `${inWords(e)} J`;
}
/** A part of the speed of light as a percentage, with as many digits as tell it from the next: 0.01, 3.0, 47, 99.9, 99.9999. Never rounded up to a hundred. */
function percent(beta) {
  const p = beta * 100;
  const digits = p < 1 ? 2 : p < 10 ? 1 : p < 99 ? 0 : clamp(Math.ceil(-Math.log10(1 - beta) - 1e-9) - 2, 0, 4), unit = 10 ** digits;
  return figure(p < 99 ? Math.round(p * unit) / unit : Math.floor(p * unit + 1e-7) / unit, digits);
}
/** That speed in kilometres a second. */
const kms = (beta) => figure(Math.round((beta * C) / 1000));
/** A very short time as it is said: its number, and the unit in words (a key of the page's `watch`). */
function shortTime(seconds) {
  const [scale, unit] = seconds < 0.9995e-6 ? [1e9, "ns"] : seconds < 0.9995e-3 ? [1e6, "us"] : seconds < 0.9995 ? [1e3, "ms"] : [1, "s"];
  const value = seconds * scale;
  return [figure(value, value < 99.95 ? 1 : 0), unit];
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
// The light-speed sling's meter covers nineteen powers of ten, from a hundred thousand joules up. Its words are
// the other meter's as far as those go, and three more beyond them; what it compares with is electricity: all
// that Switzerland uses, 58.0 TWh in 2025 (Swiss Federal Office of Energy), which is 6.6 thousand million joules
// every second, and past a few thousand years of that all the energy the world uses, 592 EJ in 2024 (Energy
// Institute, Statistical Review of World Energy 2025).
const LIGHT_METER = { from: 5, decades: 19 };
const LIGHT_HEAT = ["#8a2bd6", "#b0127a", "#1456d8"];
const SWISS = (58.0e9 * 3.6e6) / (365 * 86400); // watts
const WORLD = 592e18; // joules a year
const lightZone = (energy) => (energy < 1e13 ? zoneOf(energy) : energy < 1e17 ? 9 : energy < 1e21 ? 10 : 11);
const zoneWord = (zone) => (zone < 9 ? t("zones")[zone] : t("zonesLight")[zone - 9]);
const zoneHeat = (zone) => (zone < 9 ? HEAT[zone] : LIGHT_HEAT[zone - 9]);
const lightMeterAt = (energy) => clamp((Math.log10(Math.max(energy, 1)) - LIGHT_METER.from) / LIGHT_METER.decades, 0.02, 1);
function likeLight(energy) {
  if (energy < 1e10) return likeOf(energy);
  const few = (n) => (n < 9.95 ? Math.round(n * 10) / 10 : Math.round(n));
  if (energy >= WORLD) {
    const years = few(energy / WORLD);
    return t("world")(figure(years, years % 1 ? 1 : 0));
  }
  const seconds = energy / SWISS;
  const [n, span] = seconds < 120 ? [seconds, "s"] : seconds < 7200 ? [seconds / 60, "min"] : seconds < 172800 ? [seconds / 3600, "h"] : seconds < 730 * 86400 ? [seconds / 86400, "d"] : [seconds / (365 * 86400), "y"];
  const shown = few(n);
  return t("swiss")(figure(shown, shown % 1 ? 1 : 0), t("spans")[span][shown === 1 ? 0 : 1]);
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
/** The tank robot stands nearer to its wall than the sling does to its own, unless it is moved: it is the bigger of the two to look at. Each keeps its own distance. */
const TANK_FAR = 5;
const farKey = () => (toyOf(plan.toy).weapons ? "tankfar" : "far");
const farOf = () => RANGES[rangeAt(Number(query.get("far") ?? store.get(farKey())) || (toyOf(plan.toy).weapons ? TANK_FAR : DISTANCE.start))];
plan.distance = farOf();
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
// The light-speed sling: whether it is the one in use (the page opens with the other one, unless ?light says otherwise),
// and at which part of light speed a smash that plays itself is thrown with it (?light=0.99).
const light = { on: (query.get("light") ?? "0") !== "0", demo: clamp(Number(query.get("light")) || 0.99, 0.0001, 0.999999) };
let film = null; // the shot with it that is being shown, as a film
let ember = null; // what the last one left glowing
let shotDone = null; // and the last one itself, for its result
const say = (text) => ($("say").textContent = text);

function setState(next) {
  state = game.dataset.state = next;
  $("plan").hidden = next !== "plan";
  $("result").hidden = next !== "done";
  $("hud").hidden = !["build", "aim", "throw", "tank"].includes(next);
  $("tag").hidden = next !== "aim";
  $("cross").hidden = next !== "aim" && next !== "tank";
  $("step").hidden = next !== "aim";
  $("meter").hidden = next !== "aim" && next !== "throw" && next !== "tank";
  $("reach").hidden = (next !== "aim" && next !== "tank") || itself;
  if (next !== "throw" && next !== "tank") $("pow").hidden = true;
  if (next !== "throw") $("caption").hidden = true;
  if (next !== "tank") $("meter").classList.remove("sound");
  // a tank has its two weapons where the sling has its switch for light speed
  $("btn-light").hidden = next === "tank";
  $("btn-cannon").hidden = $("btn-lasers").hidden = next !== "tank";
  const at = { plan: 0, build: 2, aim: 3, throw: 3, tank: 3, done: 4 }[next];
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
// A light-speed shot has sounds of its own (lightsound.js): they play into the same output, so the switch is theirs too.
let thunder = null;
const loud = () => (sound.ready ? (thunder ??= new LightSound(sound.ctx, sound.fx, sound.noiseBuffer)) : null);

// ---------- the plan sheet ----------
function buildSheet() {
  $("toys").replaceChildren(
    ...CHOICES.map((toy) => {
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
        plan.distance = farOf();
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
  $("fine").textContent = t(toy.weapons ? "fineTank" : "fine");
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
  // the tank robot stands where the sling would, and is longer than that is, and as a robot taller
  if (toyOf(plan.toy).weapons) return { x0: TANK.x - 1.2 * TANK.scale, x1: wallX + wall.width + (stage?.planReach?.right ?? 0.5) + 0.2, y0: TANK_FLOOR, y1: Math.max(wall.height + 0.9 * u + 0.5, TANK.scale * (1.3 + 2.4 * (state === "tank" ? tank.form : 0))) };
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
  $("btn-light").setAttribute("aria-label", t("lightLabel"));
  $("weapons").setAttribute("aria-label", t("weaponsLabel"));
  $("btn-light").setAttribute("aria-pressed", String(light.on));
  showReach();
  shownMeter = "";
  showSound();
  nameButton?.refresh();
  bestSmashes?.refresh();
  showPlan();
  if (state === "done") showResult();
  if (state === "build" || state === "aim" || state === "throw" || state === "tank") showHud();
  if (state === "tank") showTankMeter();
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
  stopLight();
  if (smash.armed) Object.assign(tank, { form: 0, goal: 0, gun: 0, recoil: 0, rock: 0, drive: 7, beam: 0 });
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
  else if (state === "throw" && (hitAt || film) && !hurried) {
    hurried = true;
    sfx.tap();
    if (film && !film.fired) thunder?.hush(); // what sounds under the slow flight was made for its length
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
  // (a tank is seen to arrive: the picture reaches as far as its place)
  stage.look({ x0: smash.armed ? TANK.x - 1.2 * TANK.scale : smash.wallX - left - 0.12, x1: smash.wallX + reach + right + 0.12, y0: smash.armed ? TANK_FLOOR : -0.2, y1: high }, { closest: 460 });
  if (smash.armed) {
    // meanwhile the tank drives to its place: fast at first, and it brakes as it gets there
    const speed = tank.drive > 0.01 ? Math.max(0.6, 2.2 * Math.sqrt(tank.drive)) : 0;
    tank.drive = Math.max(0, tank.drive - speed * dt * b.pace);
    stage.poseTank(tankLamps({ form: 0, gun: 0 }), tank.drive, speed);
    rattle()?.roll(tank.drive > 0.01 ? clamp(speed / 5, 0.25, 1) : 0);
  }
  if (b.clock >= b.ends) {
    sfx.built();
    if (smash.armed) {
      tankSound?.roll(0);
      startTank();
    } else startAim();
  }
}

// ---------- aiming ----------
// A throw takes two steps, so that each can be done with care. First where the toy is to hit: a cross on the wall's
// face, which the finger moves up and down while the picture shows the wall as large as it gets. Then how hard: the
// pull, whose length alone counts, with the whole way from the sling to the wall in the picture. Whatever the pull,
// the sling leans as it takes to meet the cross. A tap goes back to the first step.
const pulling = { on: false, id: null, x: 0, y: 0, moved: 0, power: 0, angle: 0.35, creaked: 0 };
/** Where the cross stands, as a part of the wall's height (it is kept from one wall to the next), and the finger that moves it. */
const sight = { step: 1, part: 0.5, on: false, id: null, fromY: 0, from: 0 };
/** As far above the floor as the cross goes: over the wall's top by a quarter of its height, for a throw that is to come down on it. */
const sightTop = () => smash.wall.height + Math.max(0.6, 0.25 * smash.wall.height);
/** The height the cross stands at, in metres. */
const sightY = () => clamp(sight.part * smash.wall.height, 0.1, sightTop());
/** The elevation of a straight line from the sling's fork to the wall's face at this height. */
const straightAt = (y) => clampAngle(Math.atan2(y - SLING.y, smash.wallX + 0.05 - SLING.x));
/**
 * The elevation a pull of this length takes to meet the cross: a fast throw flies level and a slow one has to be
 * lobbed. Where the pull does not reach that far, it is the throw that gets furthest; and at light speed nothing
 * has the time to fall, so it is a straight line.
 */
function angleFor(power) {
  if (light.on || power < SLING.least) return straightAt(sightY());
  return aimAt(smash.toyKind, smash.wallX + 0.05, sightY(), clamp(power, SLING.least, 1)) ?? 0.62;
}
/** Puts the cross at this height, and the sling with it. */
function setSight(y) {
  sight.part = clamp(y, 0.1, sightTop()) / smash.wall.height;
  setPull(pulling.power, angleFor(pulling.power));
}
/** Which of the two steps it is: 1, the cross; 2, the pull. */
function setStep(step) {
  if (sight.step !== step && step === 2 && state === "aim") say(t("sayPull"));
  sight.step = step;
  game.dataset.aim = String(step);
  $("step").textContent = String(step);
  if (state === "aim") $("hint").textContent = stepHint();
}
function startAim() {
  setState("aim");
  Object.assign(pulling, { on: false, power: 0 });
  sight.on = false;
  setStep(itself ? 2 : 1);
  setPull(0, angleFor(0));
  showLight();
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
  if (state === "tank" ? tank.hold.on || tank.shot : state !== "aim" || itself || pulling.on) return;
  const next = RANGES[clamp(RANGES.indexOf(plan.distance) + step, 0, RANGES.length - 1)];
  if (next === plan.distance) return;
  wake();
  sfx.tap();
  plan.distance = next;
  store.set(farKey(), next);
  smash.free();
  smash = new Smash({ toy: plan.toy, material: plan.material, count: plan.count, distance: plan.distance });
  wall = smash.wall;
  wallX = smash.wallX;
  if (smash.armed) {
    // the same wall, whole again, where it now stands: what was shot at it is forgotten
    Object.assign(tank, { shots: 0, seconds: 0, over: 0, last: null, glow: new Float32Array(smash.count), glowing: false, down: new Uint8Array(smash.count), downs: 0, shown: -1 });
    stage.heatBlocks(null);
    drawPlan();
    showReach();
    showHud();
    return measure();
  }
  pulling.power = 0;
  setPull(0, angleFor(0));
  drawPlan();
  showReach();
  showMeter(0);
  measure();
}
/** The meter: how much energy a pull of this length gives the toy, as a bar, a word, a number and something to compare it with. */
let shownMeter = "";
function showMeter(power) {
  const kind = smash.toyKind, strong = power >= SLING.least, fast = light.on;
  const beta = strong && fast ? lightSpeed(power) : 0, speed = strong && !fast ? launchSpeed(kind, power) : 0;
  const energy = !strong ? 0 : fast ? lightEnergy(kind.mass, beta) : energyOf(kind, power), zone = fast ? lightZone(energy) : zoneOf(energy);
  const key = `${kind.id}|${!strong ? -1 : fast ? percent(beta) : kmh(speed)}|${lang}|${fast}`; // written anew whenever the speed it names is another
  if (key === shownMeter) return;
  shownMeter = key;
  const meter = $("meter");
  meter.style.setProperty("--at", strong ? `${((fast ? lightMeterAt(energy) : meterAt(energy)) * 100).toFixed(1)}%` : "0%");
  meter.style.setProperty("--heat", zoneHeat(zone));
  meter.classList.toggle("top", strong && zone >= 5);
  $("meter-word").textContent = strong ? zoneWord(zone) : "";
  $("meter-energy").textContent = strong ? joules(energy) : "";
  // before the sling is pulled, the line says what is on it and what that weighs
  $("meter-like").textContent = !strong ? t("toyLine")(names().toys[kind.id], weight(kind.mass), t("toyLike")[kind.id]) : fast ? t("lightLine")(weight(kind.mass), percent(beta), likeLight(energy)) : t("meterLine")(weight(kind.mass), figure(kmh(speed)), likeOf(energy));
}
/** Shows which sling is in use: the switch, the bands, the meter's scale and the hint. */
function showLight() {
  $("btn-light").setAttribute("aria-pressed", String(light.on));
  $("meter").classList.toggle("light", light.on);
  stage?.chargeSling(light.on);
  shownMeter = "";
}
const pullHint = () => t(light.on ? "pullLight" : "pull");
/** What the step that it is asks for. */
const stepHint = () => (sight.step === 1 ? t("aimHint") : pullHint());
/** Takes the light-speed sling, or the other one again. */
function setLight(on) {
  if (state !== "aim" || itself || pulling.on) return;
  light.on = on;
  pulling.power = 0;
  setPull(0, angleFor(0));
  showLight();
  showMeter(0);
  $("hint").textContent = stepHint();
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
  if (light.on ? pulling.power < SLING.least : !smash.release()) {
    // hardly pulled: that was not a throw
    setPull(0, pulling.angle);
    $("hint").textContent = t("further");
    return;
  }
  if (light.on) return startFilm();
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
/** The keyboard's pull: the first key sets a throw that gets to the wall (half the speed of sound, or a hundredth of light's), the next ones pull further or less far. */
function keyPull(dPower) {
  if (state !== "aim") return;
  setStep(2);
  const power = pulling.power < SLING.least ? (light.on ? lightPull(0.01) : pullFor(SOUND / 2)) : clamp(pulling.power + dPower, SLING.least, 1);
  setPull(power, angleFor(power));
}
/** And its aim: the cross goes up or down by half a block. The sling stays as far back as the keys had pulled it. */
function keySight(up) {
  if (state !== "aim") return;
  setStep(1);
  setSight(sightY() + (up * BLOCK) / 2);
}
/** The wall, as large as it gets: with room before its face for the cross, and over its top for what the plan wrote there and for a cross that stands above it. */
function wallScene() {
  const u = clamp(Math.max(wall.height, wall.width * 0.6), 0.5, 3.2); // as large as the plan's writing is (render.js)
  return { x0: wallX - Math.max(1.5, 0.5 * wall.width), x1: wallX + wall.width + (stage.planReach?.right ?? 0.5) + 0.2, y0: -0.25, y1: Math.max(sightTop() + 0.5, wall.height + 0.9 * u + 0.5) };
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
  let path = null;
  if (strong && light.on) {
    // a straight line: the pen's strokes as far as the wall, or as far as the picture goes
    const dx = Math.cos(pulling.angle), dy = Math.sin(pulling.angle);
    path = [];
    for (let far = 0; far <= span / dx && SLING.y + dy * far >= 0 && path.length < 60; far += apart) path.push([SLING.x + dx * far, SLING.y + dy * far]);
    path = untilWall(path);
  } else if (strong) path = untilWall(flightPath(kind, pulling.power, pulling.angle, { seconds: 6, every, reach: span }));
  stage.showPath(path);
  const tag = $("tag");
  tag.hidden = !strong;
  if (strong) {
    const at = stage.toScreen(smash.toy[0], smash.toy[1] + Math.max(...kind.size) * 0.5 + 0.25);
    // as fast as sound or faster, it says so: in a second line, or in the same one where the screen is low
    const beta = light.on ? lightSpeed(pulling.power) : 0;
    const word = light.on ? t("kms")(kms(beta)) : speedWord(smash.speed);
    const said = (light.on ? t("ofLight")(percent(beta)) : t("kmh")(figure(kmh(smash.speed)))) + (word ? (innerHeight >= 480 ? "\n" : ", ") + word : "");
    if (tag.textContent !== said) tag.textContent = said;
    tag.style.transform = `translate(${Math.round(clamp(at.x - 40, 6, innerWidth - tag.offsetWidth - 6))}px, ${Math.round(Math.max(120, at.y - 4))}px) translateY(-100%)`; // it stands on the toy, however many lines it has
  }
  showMeter(pulling.power);
  // the cross stands on the wall's face, wherever the picture has gone to
  const cross = stage.toScreen(smash.wallX, sightY());
  $("cross").style.transform = `translate(${cross.x.toFixed(1)}px, ${cross.y.toFixed(1)}px)`;
  stage.look(sight.step === 1 ? wallScene() : wholeScene());
  showCharge(light.on && strong && sight.step === 2 ? (pulling.power - SLING.least) / (1 - SLING.least) : 0, dt);
}

// ---------- the light-speed sling, pulled ----------
// It is no rubber band, and it shows before it has thrown anything: the further it is pulled, the darker the hall
// gets round it, the more its bands shine, the more lightning runs along them and off the toy, and the higher it
// hums (lightsound.js). Let off, all of that is gone again. Once it lets go, the film takes over (startFilm).
const charge = { level: 0, bolt: 0 };
/** How large a dot of light has to be to be seen where the picture is now: no smaller than a few pixels. */
const dotSize = (least = 0.035) => Math.max(least, 2.8 / stage.scale);
function showCharge(level, dt) {
  if (!level && !charge.level) return;
  charge.level = level;
  if (level) loud()?.charge(level);
  else thunder?.charge(0);
  stage.night(0.42 * level ** 1.4);
  stage.glowSling(level);
  if (!level) {
    stage.showBolts([]);
    stage.showHalo(0, 0, 0, 0, 0);
    return;
  }
  const size = Math.max(...smash.toyKind.size), x = smash.toy[0], y = smash.toy[1];
  stage.showHalo(x, y, size * (0.55 + 0.6 * level) + 0.2, (0.25 + 0.5 * level) * (0.85 + 0.15 * Math.random()), 0.5 + 0.5 * level);
  if (!reduced) stage.jolt((1.8 * level * level) / stage.scale); // it trembles, by a pixel or two at the most
  // the lightning is drawn anew twenty times a second
  charge.bolt -= dt;
  if (charge.bolt > 0) return;
  charge.bolt = 0.05;
  const { tips, pouch } = stage.slingPoints, lines = [], thick = 0.012 + 0.022 * level, bright = 0.45 + 0.55 * level;
  for (let i = 0; i < 2; i++) lines.push([tips[0][0], tips[0][1], pouch[0], pouch[1], thick, bright, 0.04 + 0.07 * level]);
  if (!reduced)
    for (let i = Math.floor(level * 5 + Math.random()); i > 0; i--) {
      const turn = Math.random() * Math.PI * 2, far = size * 0.4 + (0.3 + 1.6 * level) * Math.random();
      lines.push([x, y, x + Math.cos(turn) * far, Math.max(0.03, y + Math.sin(turn) * far), thick * 0.8, bright * 0.8, 0.2]);
    }
  stage.showBolts(lines);
  if (!reduced) stage.spray(pouch[0], pouch[1], Math.round(level * 3 * Math.random()), { speed: 2 + 5 * level, size: dotSize(), span: 0.45, pull: 4 });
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
    const now = smash.result().smashed + (shotDone?.counts.plasma ?? 0);
    if (now !== shownSmashed) showCount((shownSmashed = now));
  }
  if (smash.done) finish();
}
/** Writes the blow's word where the toy met the wall: the one the meter showed for that much energy. */
function pow(hit, zone = zoneOf(hit.energy)) {
  const el = $("pow"), at = stage.toScreen(hit.x, hit.y + 1.1);
  el.textContent = `${zoneWord(zone)}!`;
  el.style.setProperty("--heat", zoneHeat(zone));
  el.hidden = true;
  void el.offsetWidth; // the word comes in anew each time
  el.hidden = false;
  // over the place of the blow, and all of it in the picture however long the word is
  el.style.left = `${Math.round(clamp(at.x - el.offsetWidth * 0.45, 10, Math.max(10, innerWidth - el.offsetWidth - 14)))}px`;
  el.style.top = `${Math.round(clamp(at.y - 50, 70, innerHeight - 220))}px`;
  if (!shotDone && !smash.armed) showMeter(pullFor(hit.speed)); // and the meter says what it arrived with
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

// ---------- a shot with the light-speed sling ----------
// At such a speed the toy is at the wall a few billionths of a second after it was let go, and what it does there
// is done before a block can move. So this is not the engine's: light.js works the shot out, and here it is shown
// as a film, slowed down by as much as it takes to see the toy fly (a hundred million times, near light speed).
// The hall goes dark for it, as it would for a camera that fast, and what is seen is what glows: the toy, squeezed
// along its way as things near light speed are; the ring of light that left the sling with it and is hardly ahead of
// it; the fire it leaves in the air; the blocks the heat reaches; the fireball. A stopwatch counts in billionths of a
// second. Then time is let run faster and faster, and whatever is left of the wall is handed to the engine and
// falls as walls do. Where nothing is left, the fireball fills the picture, and then there is the result.
const FIRES = 420; // as many fireballs as the stage draws
const HOLD = 0.42; // for so long the film stands still before the toy arrives, in seconds
function startFilm() {
  const pull = smash.pull, n = smash.count;
  const shot = lightShot({ toy: plan.toy, material: plan.material, count: plan.count, distance: plan.distance, power: pull.power, angle: pull.angle });
  film = {
    shot,
    reel: filmOf(shot, { flight: 4.2, through: 2, fireball: 4.4 }),
    at: 0, // seconds into the film
    now: 0, // and the moment that is shown then, in seconds after the sling let go
    dusk: 0,
    order: Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => shot.when[a] - shot.when[b]), // the blocks in the order the heat reaches them
    next: 0,
    place: Float32Array.from(smash.place),
    heat: new Float32Array(n),
    flashing: [], // blocks that are turning to plasma: which, and when in the film that began
    flashed: 0,
    flying: [], // blocks that are being blown off the stage
    gone: 0,
    discs: new Float32Array(FIRES * 6),
    count: 0,
    // the fire in the air is drawn as several fireballs for each piece of the way, so that it is a streak and not a string of beads
    beads: clamp(Math.floor((FIRES - shot.sources.length) / Math.max(1, shot.sources.filter((source) => source.block < 0).length)), 1, 4),
    solid: Math.max(1, shot.sources.filter((source) => source.block >= 0).length), // how many fireballs stand in a row in the wall
    chief: shot.sources.reduce((most, source) => ((source.block >= 0 || !source.span) && (!most || source.energy > most.energy) ? source : most), null), // and the largest of them, or the one on the floor
    fired: false,
    ending: null,
    // ---- the show round it
    size: lightMeterAt(shot.energy), // how large a thing this is, 0 to 1: for what is heard and how hard the picture shakes
    held: false, // the film has stood still for the moment before the toy arrives,
    hold: 0, // and for so many seconds it still does
    flare: reduced ? 0.3 : 0.6, // how white the picture is from a flash: one as the sling lets go, one as the toy arrives
    rumble: 0, // how much the picture still shakes from the arrival
    struck: null, // where the toy arrived, and when: { x, y, t }
    burst: { x: SLING.x, y: SLING.y, left: 0.3, whole: 0.3, reach: 2.2 }, // lightning that flies off a place for a moment
    beats: [], // when the heart beats while the toy flies, in seconds of the film
    beat: 0,
    pulse: 0,
    bolt: 0,
    sparks: 0,
    reach: 0, // how far the fire has got at the most
    rang: false,
  };
  const flight = film.reel.parts[0], voice = loud();
  film.beats = beats(flight.to - flight.from);
  charge.level = 0;
  voice?.launch(film.size);
  voice?.flight(flight.to - flight.from, clamp((shot.beta - 0.02) / 0.5, 0, 1));
  if (!reduced) stage.spray(SLING.x, SLING.y, 60, { speed: 30, toward: shot.angle, spread: 0.7, size: dotSize(), span: 0.16, pull: 3 });
  stage.jolt(9 / stage.scale);
  slow = hitAt = null;
  hurried = false;
  told = 0;
  shownSmashed = -1;
  stage.showPath(null);
  stage.snapSling(pull.angle);
  setState("throw");
  $("laid").textContent = "0";
  $("of").textContent = t("watch").ns;
  $("hint").textContent = "";
}
/** The heat has reached a block: what the film shows of it from here on. */
function reached(f, i) {
  const fate = f.shot.fate[i];
  if (fate === FATE.plasma) {
    f.heat[i] = 1;
    f.flashing.push(i, f.at);
  } else if (fate === FATE.blown) {
    f.heat[i] = clamp(0.3 + f.shot.heat[i], 0, 1);
    f.flying.push(i);
  } else f.heat[i] = clamp(1.6 * f.shot.heat[i], 0, 0.9);
  if (fate) f.gone++;
}
function tickFilm(dt) {
  const f = film, { shot, reel } = f, kind = smash.toyKind;
  // the lamps go out, and what is written over the picture turns light
  f.dusk = Math.min(1, f.dusk + dt * 2.6);
  stage.night(f.dusk * f.dusk * (3 - 2 * f.dusk));
  game.classList.toggle("night", f.dusk > 0.45);
  // The moment before the toy arrives the film stands still, and nothing is heard: then it arrives. (A film that is
  // hurried along does not stop for that.)
  let step = dt * (hurried ? HURRY : 1);
  const arrives = reel.parts[0].to;
  if (f.hold > 0) {
    f.hold -= dt;
    step = 0;
  } else if (!f.held && reel.parts.length > 1 && f.at < arrives && f.at + step >= arrives) {
    f.held = true;
    if (!hurried) {
      f.hold = HOLD;
      f.at = arrives - 1e-4;
      step = 0;
      thunder?.hush();
      stage.showBolts([]);
    }
  }
  const holds = f.hold > 0;
  stage.tempo = holds ? 0 : 0.2;
  if (!f.ending) f.at = Math.min(reel.length, f.at + step);
  const now = (f.now = reel.at(f.at)), part = reel.part(f.at);
  const hot = clamp((shot.beta - 0.02) / 0.5, 0, 1); // how blue what glows is: red-hot for a shooting star, blue-white near light speed

  // ---- the toy: where it is, squeezed as its speed squeezes it, and glowing from the first metre on
  const here = whereAt(shot, now), there = now < shot.end.t || shot.end.why === "away";
  const gamma = 1 / Math.sqrt(1 - here.beta ** 2);
  const thin = Math.max(3.5 / stage.scale, 0.045);
  stage.hideToy(!there);
  if (there) {
    const glow = clamp(here.s / 1.2, 0, 1);
    stage.placeToy(here.x, here.y, poseOf(kind, shot.angle), 0, Math.max(0.05, 1 / gamma), shot.angle);
    stage.glowToy(glow);
    stage.showHalo(here.x, here.y, Math.max(...kind.size) * (0.55 + 0.45 * glow), 0.8 * glow, hot);
  } else stage.showHalo(0, 0, 0, 0, 0);
  const into = reel.parts.find((p) => p.name === part), u = (f.at - into.from) / (into.to - into.from); // how far into this part of the film
  stage.showTrail(SLING.x, SLING.y, here.x, here.y, Math.max(thin * 3, 0.1), clamp(here.s / 1.2, 0, 1) * (part === "fireball" ? 1 - u : 1), hot);
  // the light that left the sling with it: a ring, gone from the picture before long
  const span = smash.wallX + smash.wall.width + 4;
  stage.showRing(SLING.x, SLING.y, C * now, 0.85 * clamp(1.6 - (C * now) / span, 0, 1));

  // ---- the fire: every place where heat was set free is a fireball from that moment on
  let widest = 0, reach = 0;
  f.count = 0;
  const airy = Math.max(1, (shot.sources.length - f.solid) * f.beads);
  let inAir = 0, inWall = 0;
  for (const source of shot.sources) {
    const parts = source.block < 0 && source.span > 0 ? f.beads : 1, energy = source.energy / parts;
    for (let k = 0; k < parts && f.count < FIRES; k++) {
      const place = source.block < 0 ? inAir++ : inWall++; // which one of its row it is
      const along = ((k + 0.5) / parts - 0.5) * source.span, age = now - source.t - along / source.speed;
      if (age <= 0) continue;
      const r = Math.max(reachOf(age, energy), thin);
      if (source.block < 0 && r < Math.max(thin * 2, 0.07)) continue; // in the air it is part of the streak until it has grown out of it
      // Fireballs that stand in a row have grown into each other before long. Then only every so many of them is drawn, so
      // that no more than a few lie over any one place however large they get: a phone has to fill each of them in. And each
      // is drawn fainter by as much as they still lie over each other, so that the row is as bright as one of them, but no
      // fainter than one of so many, once all have grown into one.
      const apart = source.span / parts, every = source.span > 0 ? Math.max(1, Math.floor(r / (1.5 * apart))) : 1;
      if (place % every && source !== f.chief) continue;
      const share = source.span > 0 ? clamp((apart * every) / (1.1 * r), 1 / (source.block < 0 ? airy : f.solid), 1) : 1;
      // how bright and how hot by how much energy there is to every cubic metre of it: a fireball dims as it grows
      const dense = Math.log10(Math.max(energy, 1) / (r * r * r));
      const bright = clamp(0.16 + (0.84 * (dense - 5)) / 4, 0.1, 1);
      f.discs.set([source.x + shot.dx * along, source.y + shot.dy * along, r, bright * share, clamp((dense - 6) / 5, 0, 1), share], f.count++ * 6);
      reach = Math.max(reach, r);
      if (bright > 0.45) widest = Math.max(widest, r);
    }
  }
  stage.showFire(f.discs, f.count);
  f.reach = Math.max(f.reach, reach);
  const dot = dotSize(), spark = [1 - 0.38 * hot, 0.62 + 0.2 * hot, 0.25 + 0.75 * hot]; // sparks are orange for a shooting star, blue-white near light speed
  if (!f.fired && part !== "flight") {
    // ---- the toy arrives: a flash, a crack, and the picture shakes
    f.fired = true;
    f.struck = { x: here.x, y: Math.max(here.y, 0.05), t: now };
    f.flare = reduced ? 0.35 : 0.95;
    f.rumble = 0.5 + 0.5 * f.size;
    f.burst = { x: f.struck.x, y: f.struck.y, left: 0.55, whole: 0.55, reach: clamp(1.2 + 6 * f.size, 1.5, 0.45 * Math.hypot(innerWidth, innerHeight) / stage.scale) };
    loud()?.hit(f.size);
    if (!reduced) {
      stage.spray(f.struck.x, f.struck.y, 90 + Math.round(70 * f.size), { speed: 55, size: dot * 1.2, span: 0.3, pull: 9.81, colour: spark, within: 0.3, floor: true });
      stage.spray(f.struck.x, f.struck.y, 40, { speed: 22, toward: shot.angle + Math.PI, spread: 1.1, size: dot * 1.6, span: 0.4, pull: 9.81, colour: [1, 1, 1], floor: true });
    }
  }
  // the light of that moment: a second ring, round where the toy arrived
  if (f.struck) {
    const gone = C * (now - f.struck.t);
    stage.showRing(f.struck.x, f.struck.y, gone, 0.9 * clamp(1.5 - gone / (smash.wallX + smash.wall.width + 4), 0, 1), 1);
  }
  // the heart that is heard while the toy flies is seen as well: the picture's edges close in with every beat
  while (f.beat < f.beats.length && f.at >= f.beats[f.beat]) {
    f.beat++;
    f.pulse = 1;
    if (!hurried) stage.jolt(2.2 / stage.scale);
  }
  f.pulse *= Math.exp(-dt * 6);
  $("vignette").style.opacity = (f.dusk * (holds ? 1 : part === "flight" ? clamp(0.45 + 0.3 * (f.at / arrives) + 0.25 * f.pulse, 0, 1) : f.ending ? 0 : 0.4)).toFixed(3);
  // the flashes die away, and so does the shaking
  f.flare *= Math.exp(-dt * 5.5);
  if (f.rumble > 0.02) {
    stage.jolt((13 * f.rumble) / stage.scale);
    f.rumble *= Math.exp(-dt * 1.6);
  }
  // sparks come off the toy all the way: the air it meets
  if (there && part === "flight" && !holds && !reduced) {
    f.sparks += dt * (14 + 30 * hot);
    const ahead = Math.max(...kind.size) * 0.5 * Math.max(0.05, 1 / gamma);
    for (; f.sparks >= 1; f.sparks--) stage.spray(here.x + shot.dx * ahead, here.y + shot.dy * ahead, 1, { speed: 14, toward: shot.angle + Math.PI, spread: 1.25, size: dot, span: 0.16, pull: 2, colour: spark, within: Math.max(...kind.size) * 0.3 });
  }
  // and lightning: off the sling as it lets go, round the toy as it flies and ahead of it to the wall at the last,
  // off the place where it arrives, and through the fire while that is young. Drawn anew twenty times a second.
  f.bolt -= dt;
  f.burst.left -= dt;
  if (f.bolt <= 0 && !holds) {
    f.bolt = 0.05;
    const lines = [], rnd = Math.random, thin = 2.2 / stage.scale;
    if (f.burst.left > 0 && !reduced) {
      const b = f.burst, fresh = b.left / b.whole;
      for (let i = 0; i < 9; i++) {
        const turn = rnd() * Math.PI * 2, far = b.reach * (0.35 + 0.65 * rnd());
        lines.push([b.x, b.y, b.x + Math.cos(turn) * far, Math.max(0.03, b.y + Math.sin(turn) * far), thin * (1 + 1.5 * fresh), 0.35 + 0.65 * fresh, 0.14]);
      }
    }
    if (there && part === "flight") {
      const size = Math.max(...kind.size), near = clamp((u - 0.78) / 0.2, 0, 1);
      for (let i = reduced ? 1 : 2 + Math.round(2 * hot); i > 0; i--) {
        const turn = rnd() * Math.PI * 2, far = size * (0.35 + 0.7 * rnd()) + 0.15;
        lines.push([here.x, here.y, here.x + Math.cos(turn) * far, Math.max(0.03, here.y + Math.sin(turn) * far), thin, 0.75, 0.22]);
      }
      // the last of the way it reaches ahead, to the wall
      if (shot.hit && near > 0 && !reduced)
        for (let i = 0; i < 2; i++) lines.push([here.x, here.y, smash.wallX, clamp(here.y + (rnd() - 0.5) * 2.4 * near, 0.05, smash.wall.height), thin * (1 + near), 0.35 + 0.6 * near, 0.09]);
    } else if (f.struck && !reduced && part !== "flight") {
      const young = clamp(1 - (f.at - arrives) / 1.6, 0, 1), far = Math.min(Math.max(reach, 0.8), 0.5 * Math.hypot(innerWidth, innerHeight) / stage.scale);
      for (let i = Math.round(5 * young); i > 0; i--) {
        const turn = rnd() * Math.PI * 2, r = far * (0.4 + 0.6 * rnd());
        lines.push([f.struck.x, f.struck.y, f.struck.x + Math.cos(turn) * r, Math.max(0.03, f.struck.y + Math.sin(turn) * r), thin * 1.3, 0.4 + 0.5 * young, 0.16]);
      }
    }
    stage.showBolts(lines);
  }

  // ---- the blocks: each as the heat reaches it
  const before = f.gone;
  while (f.next < f.order.length && shot.when[f.order[f.next]] <= now) reached(f, f.order[f.next++]);
  // a block that turns to plasma is white for a moment, and then it is not there
  for (let sparked = 0; f.flashed < f.flashing.length && f.at - f.flashing[f.flashed + 1] > 0.14; f.flashed += 2) {
    const i = f.flashing[f.flashed];
    // (a few of them throw sparks as they go: every one of ten thousand would be more than can be drawn)
    if (!reduced && sparked++ < 5) stage.spray(smash.home[i * 2], smash.home[i * 2 + 1], 3, { speed: 26, size: dot, span: 0.22, pull: 6, colour: spark, floor: true });
    f.place[i * 3 + 1] = 1e6;
  }
  // and one that is blown away leaves as fast as it was sent
  for (const i of f.flying) {
    const age = now - shot.when[i], x = smash.home[i * 2] + shot.kick[i * 2] * age, y = smash.home[i * 2 + 1] + shot.kick[i * 2 + 1] * age;
    f.place[i * 3] = x;
    f.place[i * 3 + 1] = Math.abs(x - smash.home[i * 2]) > 120 || y > 120 || y < -1 ? 1e6 : y;
    f.place[i * 3 + 2] = age * 40 * (i % 2 ? 1 : -1) * Math.min(1, Math.hypot(shot.kick[i * 2], shot.kick[i * 2 + 1]) / 2000);
  }
  stage.showBlocks(f.place, f.place, 1);
  stage.heatBlocks(f.heat);
  if (f.gone !== before && f.gone - before > 2) stage.jolt(0.03);

  // ---- what is written: a stopwatch, how slow this is, and what is going on
  const [value, unit] = shortTime(now);
  $("laid").textContent = value;
  $("tally").classList.toggle("long", value.length > 4);
  if ($("of").textContent !== t("watch")[unit]) $("of").textContent = t("watch")[unit];
  if (performance.now() - told > 250) {
    told = performance.now();
    const said = f.ending ? "" : t("slowedBig")(inWords(1 / (reel.rate(f.at) * (hurried ? HURRY : 1)))) + (hurried || itself ? "" : ` ${t("hurry")}.`);
    if ($("hint").textContent !== said) $("hint").textContent = said;
  }
  const story = part === "flight" ? (f.at > 0.7 ? t(shot.beta >= 0.3 ? "filmNuclei" : "filmAir") : "") : part === "through" || (shot.hit && u < 0.4) ? t("filmWall") : !shot.hit && u < 0.45 ? t("filmMiss") : t("filmFire");
  const caption = $("caption");
  if (caption.textContent !== story || caption.hidden !== !story) {
    caption.textContent = story;
    caption.hidden = !story;
    measure();
  }
  // beside the toy: how much shorter it is than at rest, once that is half as much again
  const tag = $("tag"), squeezed = there && part === "flight" && gamma >= 1.5;
  tag.hidden = !squeezed;
  if (squeezed) {
    const at = stage.toScreen(here.x, here.y + Math.max(...kind.size) * 0.5 + 0.25), said = t("shorter")(figure(gamma, gamma < 9.95 ? 1 : 0));
    if (tag.textContent !== said) tag.textContent = said;
    tag.style.transform = `translate(${Math.round(clamp(at.x - 40, 6, innerWidth - tag.offsetWidth - 6))}px, ${Math.round(Math.max(120, at.y - 4))}px) translateY(-100%)`;
  }

  // ---- the camera: the whole way while the toy flies, then the wall, and back as far as the fireball has grown
  const u0 = clamp(Math.max(smash.wall.height, smash.wall.width * 0.6), 0.5, 3.2), right = smash.wallX + smash.wall.width;
  if (part === "flight") {
    // In the middle of its way the camera goes close, so that the toy itself is seen, and how thin it has become.
    const near = clamp((u - 0.1) / 0.2, 0, 1) * clamp((0.92 - u) / 0.2, 0, 1), close = near * near * (3 - 2 * near);
    const whole = { x0: -1.4, x1: right + (stage.planReach?.right ?? 0.5) + 0.2, y0: -0.25, y1: Math.max(smash.wall.height + 0.9 * u0 + 0.5, SLING.y + 1.5) };
    const tall = Math.max(...kind.size) * 0.6 + 0.2;
    const beside = { x0: here.x - 1.6, x1: here.x + 2.6, y0: here.y - tall, y1: here.y + tall };
    // And for the moment the film stands still it leans in, towards where the toy is about to arrive.
    const lean = holds ? 0.22 : 0, to = { x0: whole.x0 + (beside.x0 - whole.x0) * close, x1: whole.x1 + (beside.x1 - whole.x1) * close, y0: whole.y0 + (beside.y0 - whole.y0) * close, y1: whole.y1 + (beside.y1 - whole.y1) * close };
    stage.look({ x0: to.x0 + (here.x - to.x0) * lean, x1: to.x1 + (here.x - to.x1) * lean, y0: to.y0 + (here.y - to.y0) * lean * 0.5, y1: to.y1 + (here.y - to.y1) * lean });
  } else {
    // no further back than takes in the sling and as much again beyond the wall: a fireball that outgrows that fills the picture
    const centre = shot.blast ?? shot.end, far = reach * 1.2;
    // (on a low screen it is framed by its width alone, and grows over what is written above and below the picture)
    const high = Math.max(smash.wall.height + 1, SLING.y + 0.6);
    stage.look({ x0: Math.max(-3, Math.min(smash.wallX - 2.4, centre.x - far)), x1: Math.min(right + smash.wallX + 3, Math.max(right + 1.6, centre.x + far)), y0: -0.25, y1: innerHeight < 520 ? high : Math.min(smash.wall.height + smash.wallX + 3, Math.max(high, centre.y + far)) });
  }
  // a fireball that fills the picture is all there is to see: white
  const fills = clamp(((widest * stage.scale) / (0.5 * Math.hypot(innerWidth, innerHeight)) - 0.55) / 0.5, 0, 1);
  let white = fills * fills * (3 - 2 * fills);
  if (f.ending) {
    f.ending.age += dt;
    white = Math.max(white, clamp(f.ending.age / 0.35, 0, 1));
  }
  // where all is white, what is heard turns dull and the ears ring: once
  if (white > 0.55 && !f.rang) {
    f.rang = true;
    loud()?.white(f.ending ? 2.2 : 1.5);
  }
  white = Math.max(white, f.flare);
  if (f.ending) {
    if (f.ending.age > 0.95) {
      // behind the white the lamps come on again over an empty stage, and then the white lifts
      const flash = $("flash"), burnt = f.ending.burnt;
      stopLight(true);
      if (burnt) stage.scorch(...burnt);
      stage.hideToy(true);
      flash.style.transition = "none";
      flash.style.opacity = reduced ? "0.85" : "1";
      void flash.offsetWidth;
      flash.style.transition = "opacity 1.2s ease-out";
      flash.style.opacity = "0";
      shotDone = shot;
      return finish();
    }
  }
  $("flash").style.opacity = String(reduced ? Math.min(white, 0.85) : white);
  if (f.at >= reel.length && !f.ending) endFilm();
}
/** The film is over: what it had not got to has happened by now, and what is left of the wall is the engine's. */
function endFilm() {
  const f = film, shot = f.shot, at = shot.blast ?? shot.end;
  while (f.next < f.order.length) reached(f, f.order[f.next++]);
  shotDone = shot;
  smash.blast({ fate: shot.fate, kick: shot.kick, speed: shot.beta * C, energy: shot.energy, x: at.x, y: at.y, power: shot.power, angle: shot.angle });
  smash.drain();
  stage.hideToy(true);
  $("tag").hidden = true;
  // What the fire leaves on the paper: a burn round where it was, as wide as it got (within what the sheet can show),
  // and darker the more energy there was. It stays until the next wall is built.
  const burnt = f.struck && (shot.hit || shot.end.why !== "away") ? [at.x, Math.max(at.y, 0), clamp(0.6 * f.reach, 0.8, 7), 0.4 + 0.55 * f.size] : null;
  if (!shot.left) {
    f.ending = { age: 0, burnt };
    return;
  }
  if (burnt) stage.scorch(...burnt);
  stage.showBolts([]);
  stage.showRing(0, 0, 0, 0, 1);
  $("vignette").style.opacity = "0";
  // From here it is a smash like any other, shown as those are: slowly at first, then as fast as the eye can follow.
  ember = { discs: f.discs, count: f.count, heat: f.heat, fade: 1 };
  film = null;
  hitAt = { x: clamp(at.x, smash.wallX - 2, smash.wallX + smash.wall.width + 2), y: clamp(at.y, 0.3, smash.wall.height + 1) };
  slow = { age: 0 };
  settling = 1;
  hurried = false;
  behind = 0;
  seen = 1;
  told = 0;
  tempo = Math.min(1, SHOWN / Math.max(shot.fastest, 1e-6));
  shownSmashed = -1;
  $("caption").hidden = true;
  $("flash").style.opacity = "0";
  stage.showHalo(0, 0, 0, 0, 0);
  stage.showRing(0, 0, 0, 0);
  stage.showTrail(0, 0, 0, 0, 0, 0, 0);
  showHud();
  measure();
  pow({ x: hitAt.x, y: hitAt.y, energy: shot.energy }, lightZone(shot.energy));
  sfx.impact(smash.material.id, 1);
}
/** What a light-speed shot left glowing dies down, and the lamps come on again. */
function tickEmber(dt) {
  const e = ember;
  e.fade = Math.max(0, e.fade - dt / 1.6);
  stage.night(e.fade * e.fade);
  game.classList.toggle("night", e.fade > 0.55);
  const dim = Math.exp(-dt * 3.2), cool = Math.exp(-dt * 1.3), redden = Math.exp(-dt * 4.5);
  for (let i = 0; i < e.count; i++) {
    e.discs[i * 6 + 3] *= dim;
    e.discs[i * 6 + 4] *= redden;
  }
  for (let i = 0; i < e.heat.length; i++) e.heat[i] *= cool;
  stage.showFire(e.discs, e.count);
  stage.heatBlocks(e.heat);
  if (e.fade > 0) return;
  stage.clearGlow();
  ember = null;
}
/**
 * Puts out whatever a light-speed shot left burning or sounding, turns the lamps on again and gives the sling its toy
 * back. The burn in the paper goes too, unless it is to be kept: fresh paper comes with the next wall.
 */
function stopLight(keep = false) {
  film = ember = shotDone = null;
  charge.level = 0;
  stopTank();
  if (!keep) thunder?.stop(); // (what still rings from a shot that left nothing rings out under its result)
  stage?.clearGlow();
  stage?.glowSling(0);
  if (!keep) stage?.scorch(0, 0, 0, 0);
  stage?.night(0);
  stage?.hideToy(false);
  $("vignette").style.opacity = "0";
  game.classList.remove("night");
  const flash = $("flash");
  flash.style.transition = "none";
  flash.style.opacity = "0";
  $("caption").hidden = true;
}

// ---------- the tank robot ----------
// One thing in the row of toys is not thrown: it stands where the sling stands and has two weapons
// (tank.js). As a tank it fires its cannon at where the cross is: touch, move, let go. Its rod bores
// into the wall in slow motion, stops in the middle, and then its charge goes off: a megaton, shown as
// a light-speed shot's fireball is shown, a millionth of a second in a second, until all is white. As a
// robot it has a sound laser in each hand: they go straight through the wall for as long as the finger
// is held down, and whatever they touch is sound. A round is over when no block is left where it stood.
// A touch on the tank itself, or one of its two buttons, folds it up or down.
const tank = {
  form: 0, // 0 a tank, 1 a robot, and between them folding
  goal: 0, // which of the two it is, or is becoming
  gun: 0, // how far the cannon is raised
  recoil: 0, rock: 0, // what is left of the last shot's kick: the barrel's, and the hull's
  loaded: 0, // seconds until the cannon can fire
  drive: 0, // how far it still has to roll to its place while the wall is built
  hold: { on: false, id: null }, // the finger or the mouse that aims
  key: false, // Space is held: the lasers, by keyboard
  target: [0, 0], // where the lasers point
  beam: 0, // how far on they are, 0 to 1
  ends: null, // where the two beams end: [x, y]
  cutting: 0, // how much of the wall they are turning into sound just now, 0 to 1
  last: null, // where they last did: [x, y, how fresh that is]
  waved: 0, noted: 0, // when a wave of sound was last shown, and a block's note last heard
  glow: new Float32Array(0), glowing: false, // how much every block glows: the last ones standing do
  down: new Uint8Array(0), downs: 0, // which blocks are down, and how many
  shots: 0, seconds: 0, // what the result counts: shots, and seconds of laser
  shown: -1, counted: 0, // the number under the picture
  over: 0, // for how long nothing has stood
  lit: false, // the lasers' light is on what they cut
  queued: false, // a shot was asked for while the cannon could not fire: it does as soon as it can
  shot: null, // the cannon's shot, from the muzzle to the white: { stage: "fly" | "bore" | "arm" | "fire" | "white", … }
};
let tankSound = null; // what it sounds like (tanksound.js): made when the first sound is called for
const rattle = () => (sound.ready ? (tankSound ??= new TankSound(sound.ctx, sound.fx, sound.noiseBuffer)) : null);
/** How far below the floor's line the picture has to reach for a tank: its near track stands nearer to the camera than the wall does, and so lower in the picture. */
const TANK_FLOOR = -0.45 * TANK.scale;
/** The rod is shown at this speed on its way to the wall, in metres a second: fast, and the eye still follows its red tail. */
const SHELL_SHOWN = 45;
/** And in the wall at this speed, or as much faster as gets it to where it goes off in BORE_LONGEST seconds. */
const BORE_SHOWN = 1.7, BORE_LONGEST = 2.3;
/** For so long everything stands still before the charge goes off, and so long is the film of the fireball, in seconds. */
const ARMING = 0.85, FIREBALL = 3.9;
const BLUE = [0.3, 0.6, 1], PINK = [1, 0.3, 0.8];
/**
 * How many blocks are still where they stood: neither knocked from their place nor turned into sound. Once down, a
 * block counts as down, wherever it is thrown after: back to its place, even.
 */
function standingNow() {
  const { place, home, out, count } = smash, down = tank.down, far = MOVED * MOVED;
  if (down.length !== count) return count;
  let n = tank.downs;
  for (let i = 0; i < count; i++) {
    if (down[i]) continue;
    const dx = place[i * 3] - home[i * 2], dy = place[i * 3 + 1] - home[i * 2 + 1];
    if (out[i] || dx * dx + dy * dy > far) {
      down[i] = 1;
      n++;
    }
  }
  tank.downs = n;
  return count - n;
}
/** A pose with the lamps as they are for it: the robot's eyes and the light under its nose, the muzzle that glows red before a shot, the hands. `hot` (0 to 1) is how much all of it glows in a fireball's light. */
function tankLamps(pose, hot = 0) {
  const robot = pose.form ?? 0, ready = tank.loaded <= 0 ? 1 : 0.15;
  return { ...pose, lit: { muzzle: (1 - robot) * (0.25 + 0.5 * ready + 2 * (pose.recoil ?? 0)) + hot, nose: 0.55 + 0.6 * robot + hot, eyes: robot, hands: [0.25 * robot + 1.4 * tank.beam, 0.25 * robot + 1.4 * tank.beam], feet: tank.loaded > 0 && robot < 1 && !hot ? "red" : 0.7 + hot, hot } };
}
/** Are only a few blocks left standing, after something was done to the wall? (A twelfth of it, or a dozen.) */
const fewStand = () => tank.downs > 0 && tank.shown > 0 && tank.shown <= Math.max(12, smash.count / 12);
const tankHint = () => (tank.form !== tank.goal ? t(tank.goal ? "tankUp" : "tankDown") : fewStand() ? t("tankFew") : tank.goal ? t("tankLaser") : t("tankCannon"));
function startTank() {
  Object.assign(tank, { form: 0, goal: 0, gun: 0, recoil: 0, rock: 0, loaded: 0.4, drive: 0, key: false, queued: false, shot: null, beam: 0, ends: null, cutting: 0, last: null, shots: 0, seconds: 0, shown: -1, over: 0, glow: new Float32Array(smash.count), glowing: false, down: new Uint8Array(smash.count), downs: 0 });
  setState("tank");
  tank.hold.on = false;
  tempo = 1;
  slow = hitAt = null;
  hurried = false;
  behind = 0;
  setStep(2); // the cross stands still: it is moved by touching where it should be
  tankSight(0.5 * smash.wall.height);
  showWeapon();
  showHud();
  showReach();
  showTankMeter();
  say(t("sayTank"));
}
/** Which weapon it is: the two buttons, and the hint. */
function showWeapon() {
  game.dataset.weapon = tank.goal ? "lasers" : "cannon";
  $("btn-cannon").setAttribute("aria-pressed", String(!tank.goal));
  $("btn-lasers").setAttribute("aria-pressed", String(!!tank.goal));
  if (state === "tank") $("hint").textContent = tankHint();
}
/** Takes the cannon (a tank) or the lasers (a robot): it folds down or up. Not while a shot is on its way. */
function setWeapon(robot) {
  if (state !== "tank" || !!tank.goal === robot || tank.shot) return;
  tank.goal = robot ? 1 : 0;
  tank.key = tank.hold.on = tank.queued = false;
  rattle()?.turn(robot, TANK.turn);
  sfx.tap();
  showWeapon();
  showTankMeter();
}
/**
 * The meter over the picture. For the cannon it is the light-speed sling's: a megaton is on that scale. For the lasers
 * it is a scale of loudness, from 120 decibels to the 220 of the beams, filled as far as the wall's blocks can take.
 */
function showTankMeter() {
  const meter = $("meter"), zone = lightZone(SHOT.all), stuff = smash.material, tears = tearsAt(stuff);
  shownMeter = "";
  meter.classList.toggle("light", !tank.goal);
  meter.classList.toggle("sound", !!tank.goal);
  meter.classList.remove("top");
  meter.style.setProperty("--at", `${((tank.goal ? clamp((tears - 120) / (SASER.level - 120), 0.03, 1) : lightMeterAt(SHOT.all)) * 100).toFixed(1)}%`);
  meter.style.setProperty("--heat", tank.goal ? "#2a6bff" : zoneHeat(zone));
  $("meter-word").textContent = tank.goal ? t("laserWord") : zoneWord(zone);
  $("meter-energy").textContent = tank.goal ? t("decibels")(figure(SASER.level)) : joules(SHOT.all);
  $("meter-like").textContent = tank.goal ? t("laserLine")(names().materials[stuff.id], figure(Math.round(tears)), inWords(10 ** ((SASER.level - tears) / 10))) : t("shellLine")(likeLight(SHOT.all));
}
/** The lowest place on the wall's face that the cannon can point at, in metres over the floor: it cannot be lowered far. */
const gunLow = () => Math.max(0.1, TANK.scale * TANK.gun.y + (smash.wallX + 0.05 - (TANK.x + TANK.scale * TANK.gun.x)) * Math.tan(TANK.gun.low));
/** Puts the cross at this height: where the cannon aims. On the wall, and no lower than the cannon can point. */
function tankSight(y) {
  sight.part = clamp(y, Math.min(gunLow(), smash.wall.height - 0.05), smash.wall.height - 0.05) / smash.wall.height;
  tank.target = [smash.wallX + 0.05, sightY()];
}
/** The cannon fires at where the cross is. False while it is being loaded, while it is no tank, and once it has fired: there is one shot to a wall. */
function fireCannon() {
  if (state !== "tank" || tank.form > 0 || tank.goal || tank.loaded > 0 || tank.shot) return false;
  const angle = gunAngle(smash.wallX + 0.05, sightY()), [x, y] = muzzleAt(angle);
  if (!smash.fire(x, y, angle)) return false;
  Object.assign(tank, { gun: angle, loaded: RELOAD, recoil: 1, rock: 1, shots: tank.shots + 1 });
  tank.hold.on = tank.key = false;
  tank.shot = { stage: "fly", age: 0, angle, shown: SHELL_SHOWN, hurry: false, cracked: 0, dusk: 0 };
  tempo = Math.min(1, SHELL_SHOWN / SHELL.speed);
  slow = hitAt = null;
  rattle()?.fire();
  tankSound?.whizz(Math.max(1, smash.wallX - x) / SHELL_SHOWN, 0.03);
  stage.flashAt(x + 0.5 * Math.cos(angle), y + 0.5 * Math.sin(angle), 3.4);
  stage.lightAt(x + 0.6, y + 0.2, [1, 0.72, 0.38], 42, 8);
  for (const far of [0, 0.5, 1]) stage.burst(x + far * Math.cos(angle), y + far * Math.sin(angle), 1, 1);
  if (!reduced) stage.spray(x, y, 40, { speed: 22, toward: angle, spread: 0.55, colour: [1, 0.72, 0.3], size: dotSize() * 1.2, span: 0.35, pull: 4 });
  stage.jolt(16 / stage.scale);
  $("hint").textContent = "";
  $("cross").hidden = $("reach").hidden = true; // (the shot is on its way: there is nothing to aim, and the line is the shot's story's)
  return true;
}
/** A shot is asked for. If the cannon is still being loaded, it fires as soon as it can: no tap is lost. */
function askToFire() {
  if (state === "tank" && !tank.goal && tank.form === 0 && !tank.shot && !fireCannon()) tank.queued = true;
}
/** Is this place of the page on the tank itself? A touch there folds it up or down. */
function onTank(e) {
  const at = stage.toWorld(e.clientX, e.clientY), s = TANK.scale;
  return at.x > TANK.x - 1.3 * s && at.x < TANK.x + (1.3 + 0.6 * (1 - tank.form)) * s && at.y > -0.15 * s && at.y < (1.1 + 2.5 * tank.form) * s;
}
/** Where a touch points: the cross goes to its height, and the lasers to the place itself (no nearer than a little before the robot). */
function tankAim(e) {
  const at = stage.toWorld(e.clientX, e.clientY);
  tankSight(at.y);
  tank.target = [Math.max(at.x, SHOULDER[0] + 1.6 * TANK.scale), Math.max(at.y, 0.05)];
}
function tankDown(e) {
  // while a shot is shown, a touch hurries it along (not its flight: that is over in a moment)
  if (tank.shot) return void (tank.shot.hurry ||= tank.shot.stage !== "fly");
  if (tank.hold.on) return;
  e.preventDefault();
  if (onTank(e)) return setWeapon(!tank.goal);
  if (tank.form !== tank.goal) return; // while it folds there is nothing to aim
  try {
    e.currentTarget.setPointerCapture?.(e.pointerId);
  } catch {
    /* a pointer that cannot be held is followed for as long as it stays on the picture */
  }
  Object.assign(tank.hold, { on: true, id: e.pointerId });
  tankAim(e);
}
function tankMove(e) {
  if (tank.hold.on && e.pointerId === tank.hold.id) tankAim(e);
}
function tankUp(e) {
  if (!tank.hold.on || e.pointerId !== tank.hold.id) return;
  tank.hold.on = false;
  if (e.type !== "pointercancel" && !tank.goal) askToFire(); // the cannon fires as the finger lets go; the lasers only stop
}
/** What is written under the picture while a shot is shown: how slow this is, and that a touch hurries it. */
function tellSlow(times) {
  if (performance.now() - told < 250) return;
  told = performance.now();
  const said = t("slowedBig")(inWords(times)) + (tank.shot.hurry ? "" : ` ${t("hurry")}.`);
  if ($("hint").textContent !== said) $("hint").textContent = said;
}
/** What is said over the picture of a shot, or nothing. */
function tellShot(story) {
  const caption = $("caption");
  if (caption.textContent === story && caption.hidden === !story) return;
  caption.textContent = story;
  caption.hidden = !story;
  measure();
}
/** The rod has met the wall: from here it is shown as slowly as lets every block be seen to give way. */
function shotBores(e) {
  const shot = tank.shot, rod = smash.rod, far = rod ? Math.max(0.2, Math.min(rod.fuse - rod.gone, rod.depth)) : 1;
  Object.assign(shot, { stage: "bore", age: 0, shown: Math.max(BORE_SHOWN, far / BORE_LONGEST), struck: [e.x, e.y] });
  rattle()?.bore(far / shot.shown);
  sfx.impact(smash.material.id, 1);
  stage.burst(e.x, e.y, 0.6, -2);
  stage.flashAt(e.x, e.y, 1.6);
  if (!reduced) stage.spray(e.x, e.y, 36, { speed: 20, toward: shot.angle + Math.PI, spread: 0.9, colour: [1, 0.7, 0.3], size: dotSize() * 1.2, span: 0.4, pull: 9.81, floor: true });
  stage.jolt(10 / stage.scale);
  tellShot(t("boreCaption"));
}
/** The rod is where its charge goes off: everything stands still for a moment, and what was heard is cut off. */
function shotArms(e) {
  const shot = tank.shot, fire = megaton(smash, e.x, e.y), n = smash.count;
  Object.assign(shot, {
    stage: "arm", age: 0, at: [e.x, Math.max(e.y, 0.05)], info: e, fire, struck: shot.struck ?? [e.x, e.y],
    order: Uint32Array.from({ length: n }, (_, i) => i).filter((i) => !smash.out[i]).sort((a, b) => fire.when[a] - fire.when[b]), // the blocks in the order the fire reaches them
    next: 0, place: Float32Array.from(smash.place), heat: new Float32Array(n), flashing: [], flashed: 0, discs: new Float32Array(12),
    flare: 0, rumble: 0, reach: 0, bolt: 0, rang: false, white: 0,
  });
  rattle()?.hush();
  thunder?.hush();
  stage.showBolts([]);
  tellShot(t("armCaption")(figure(SHOT.antimatter * 1000, 0)));
  $("hint").textContent = "";
}
/** And it goes off. */
function shotFires() {
  const shot = tank.shot, [x, y] = shot.at;
  // The film runs from a billionth of a second after it to the moment the fireball has outgrown the widest picture there
  // is of this stage, each second of film so many times as much time as the one before.
  const whole = wholeScene(), wide = whole.x1 - whole.x0 + 8, high = whole.y1 - TANK_FLOOR + 5;
  const widest = 0.5 * Math.hypot(innerWidth, innerHeight) / Math.min(innerWidth / wide, Math.max(120, innerHeight - 220) / high);
  Object.assign(shot, { stage: "fire", age: 0, t0: 1e-9, t1: reachTime(1.15 * widest, SHOT.charge), flare: reduced ? 0.35 : 0.95, rumble: 1, far: { x0: whole.x0 - 3, x1: whole.x1 + 5, y1: whole.y1 + 5 } });
  rattle()?.swell(FIREBALL);
  stage.showShell(null);
  stage.showTrail(0, 0, 0, 0, 0, 0, 0);
  stage.lightAt(0, 0, [1, 1, 1], 0);
  if (!reduced) {
    stage.spray(x, y, 160, { speed: 60, size: dotSize() * 1.3, span: 0.35, pull: 9.81, colour: [0.75, 0.82, 1], within: 0.3, floor: true });
    stage.spray(x, y, 60, { speed: 26, size: dotSize() * 1.8, span: 0.45, pull: 9.81, colour: [1, 1, 1], floor: true });
  }
  stage.jolt(26 / stage.scale);
  tellShot(t("filmFire"));
}
/** A shot, from the moment the rod is in the wall: the boring, the moment of stillness, the fireball, and the white. */
function tickShot(dt) {
  const shot = tank.shot, quick = shot.hurry ? HURRY : 1, material = smash.material.id, dot = dotSize();
  tank.recoil *= Math.exp(-dt * 6);
  tank.rock *= Math.exp(-dt * 4.5);
  if (shot.stage === "bore") {
    // ---- the rod bores: shown at its own slow pace, however fast it is and however much slower it gets
    const rod = smash.rod;
    if (rod) smash.advance((dt * quick * shot.shown) / Math.max(rod.speed, 0.12 * SHELL.speed), 600, 14);
    stage.tempo = 0.35;
    for (const e of smash.drain()) {
      if (e.type === "bore") {
        stage.burst(e.x, e.y, 0.25, -2);
        if (!reduced) stage.spray(e.x, e.y, 12, { speed: 14, toward: shot.angle + Math.PI, spread: 1.3, colour: [1, 0.66, 0.26], size: dot, span: 0.4, pull: 9.81, floor: true });
        stage.jolt(4.5 / stage.scale);
        if (performance.now() - shot.cracked > 34) {
          shot.cracked = performance.now();
          rattle()?.crack(1, clamp((e.x - smash.wallX) / Math.max(1, smash.wall.width) - 0.5, -0.8, 0.8));
          sfx.knock(material, 1);
        }
      } else if (e.type === "burst") return shotArms(e);
    }
    if (!smash.rod && !smash.burst) return void endShot(); // (it left the stage: that cannot be, with a fuse, but it would be the end of it)
    const [x, y] = smash.toy, glow = reduced ? 1 : 0.8 + 0.2 * Math.random();
    stage.showShell(x, y, shot.angle, 0.3, glow);
    stage.showTrail(shot.struck[0], shot.struck[1], x, y, 0.2, 0.75 * glow, 0.12); // the way it has come glows
    stage.lightAt(x - 0.2, y + 0.15, [1, 0.62, 0.28], 9 * glow);
    stage.poseTank(tankLamps({ form: 0, gun: tank.gun, recoil: tank.recoil, rock: tank.rock }));
    stage.look({ x0: x - 2.5, x1: x + 3, y0: Math.max(TANK_FLOOR * 0.4, y - 1.9), y1: y + 2.1 }, { closest: 300 });
    tellSlow(SHELL.speed / shot.shown);
    return;
  }
  const [x, y] = shot.at;
  // ---- from here the lamps are out, and the picture's edges close in
  shot.dusk = Math.min(1, shot.dusk + dt * 3);
  stage.night(shot.dusk * shot.dusk * (3 - 2 * shot.dusk));
  game.classList.toggle("night", shot.dusk > 0.45);
  if (shot.stage === "arm") {
    // ---- nothing moves, nothing is heard: only a point of light, where the rod stopped
    shot.age += dt * quick;
    stage.tempo = 0;
    const u = clamp(shot.age / ARMING, 0, 1), beat = reduced ? 1 : 0.75 + 0.25 * Math.sin(shot.age * 34);
    stage.showShell(smash.toy[0], smash.toy[1], shot.angle, 0.3, 1 - 0.6 * u);
    stage.showTrail(shot.struck[0], shot.struck[1], x, y, 0.2, 0.75 * (1 - u), 0.12);
    stage.showHalo(x, y, (0.25 + 0.75 * u * u) * beat, 0.55 + 0.45 * u, 1);
    stage.lightAt(x, y + 0.1, [0.7, 0.75, 1], (1.5 + 6 * u * u) * beat);
    $("vignette").style.opacity = (shot.dusk * (0.5 + 0.5 * u)).toFixed(3);
    stage.poseTank(tankLamps({ form: 0, gun: tank.gun }));
    stage.look({ x0: x - 2.5 + 0.5 * u, x1: x + 3 - 0.5 * u, y0: Math.max(TANK_FLOOR * 0.4, y - 1.9 + 0.3 * u), y1: y + 2.1 - 0.3 * u }, { closest: 300 });
    if (shot.age >= ARMING) shotFires();
    return;
  }
  // ---- the fireball: every second of the film is so many times as much time as the one before
  const energy = SHOT.charge, fire = shot.fire, ending = shot.stage === "white";
  if (!ending) shot.age = Math.min(FIREBALL, shot.age + dt * quick);
  const now = shot.t0 * (shot.t1 / shot.t0) ** (shot.age / FIREBALL), rate = (now * Math.log(shot.t1 / shot.t0)) / FIREBALL;
  stage.tempo = 0.2;
  const thin = Math.max(3.5 / stage.scale, 0.045), r = Math.max(reachOf(now, energy), thin);
  shot.reach = Math.max(shot.reach, r);
  // how bright and how hot by how much energy there is to every cubic metre of it: a fireball dims as it grows. A megaton stays white.
  const dense = Math.log10(energy / (r * r * r)), bright = clamp(0.16 + (0.84 * (dense - 5)) / 4, 0.1, 1), hot = clamp((dense - 6) / 5, 0, 1);
  shot.discs.set([x, y, r, bright, hot, 1, x, y, r * 0.5, bright, 1, 1]);
  stage.showFire(shot.discs, 2);
  stage.showHalo(0, 0, 0, 0, 0);
  // the light of it: a ring that is past everything before the fire has grown a hand's breadth
  const span = smash.wallX + smash.wall.width + 8;
  stage.showRing(x, y, C * now, 0.9 * clamp(1.5 - (C * now) / span, 0, 1), 1);
  // ---- the blocks: each as the fire reaches it is white for a moment, and then it is not there
  const before = shot.next;
  while (shot.next < shot.order.length && fire.when[shot.order[shot.next]] <= now) {
    const i = shot.order[shot.next++];
    shot.heat[i] = 1;
    if (fire.fate[i]) shot.flashing.push(i, shot.age);
  }
  for (let sparked = 0; shot.flashed < shot.flashing.length && shot.age - shot.flashing[shot.flashed + 1] > 0.14; shot.flashed += 2) {
    const i = shot.flashing[shot.flashed];
    if (!reduced && sparked++ < 5) stage.spray(shot.place[i * 3], shot.place[i * 3 + 1], 3, { speed: 26, size: dot, span: 0.22, pull: 6, colour: [0.75, 0.82, 1], floor: true });
    shot.place[i * 3 + 1] = 1e6;
  }
  stage.showBlocks(shot.place, shot.place, 1);
  stage.heatBlocks(shot.heat);
  if (shot.next - before > 2) stage.jolt(0.03);
  // ---- lightning through the fire while it is young, drawn anew twenty times a second; and the picture shakes
  shot.bolt -= dt;
  if (shot.bolt <= 0) {
    shot.bolt = 0.05;
    const lines = [], rnd = Math.random, young = clamp(1 - shot.age / 2.4, 0, 1), far = Math.min(Math.max(r, 1.2), (0.5 * Math.hypot(innerWidth, innerHeight)) / stage.scale);
    if (!reduced)
      for (let i = Math.round(7 * young); i > 0; i--) {
        const turn = rnd() * Math.PI * 2, reach = far * (0.4 + 0.6 * rnd());
        lines.push([x, y, x + Math.cos(turn) * reach, Math.max(0.03, y + Math.sin(turn) * reach), (2.2 / stage.scale) * 1.4, 0.4 + 0.5 * young, 0.16]);
      }
    stage.showBolts(lines);
  }
  if (shot.rumble > 0.02) {
    stage.jolt((15 * shot.rumble) / stage.scale);
    shot.rumble *= Math.exp(-dt * 1.2);
  }
  shot.flare *= Math.exp(-dt * 5.5);
  $("vignette").style.opacity = ending ? "0" : (0.4 * shot.dusk).toFixed(3);
  // the tank stands in that light, and glows
  stage.poseTank(tankLamps({ form: 0, gun: tank.gun, rock: Math.min(1, shot.rumble) }, clamp((r - (x - TANK.x - TANK.scale)) / 3, 0, 1)));
  // ---- what is written: a stopwatch, and how slow this is
  const [value, unit] = shortTime(now);
  $("laid").textContent = value;
  $("tally").classList.toggle("long", value.length > 4);
  if ($("of").textContent !== t("watch")[unit]) $("of").textContent = t("watch")[unit];
  if (!ending) tellSlow(1 / (rate * quick));
  // ---- the camera: back as far as the fire has grown, and no further than takes in the tank and as much again beyond the wall
  const reach = r * 1.25;
  stage.look({ x0: Math.max(shot.far.x0, Math.min(x - 3, x - reach)), x1: Math.min(shot.far.x1, Math.max(x + 3.5, x + reach)), y0: TANK_FLOOR, y1: innerHeight < 520 ? Math.max(smash.wall.height + 1, 3) : Math.min(shot.far.y1, Math.max(y + 2.5, y + reach)) });
  // a fireball that fills the picture is all there is to see: white. There what is heard turns dull, the ears ring, and the thunder begins.
  const fills = clamp(((r * stage.scale) / (0.5 * Math.hypot(innerWidth, innerHeight)) - 0.55) / 0.5, 0, 1);
  let white = fills * fills * (3 - 2 * fills);
  if (ending) {
    shot.white += dt;
    white = Math.max(white, clamp(shot.white / 0.35, 0, 1));
    if (shot.white > 1.05) return finishMegaton();
  }
  if (white > 0.55 && !shot.rang) {
    // the blow: the light-speed sling's arrival at its largest, and the tank's own thunder that rolls on under the result
    shot.rang = true;
    // (the fireball's roar breaks off a moment before the blow: that is what makes it one)
    rattle()?.rumble(7.5, 0.12);
    loud()?.hit(1, 0.05);
    thunder?.white(2.4, 0.55);
  }
  $("flash").style.opacity = String(reduced ? Math.min(Math.max(white, shot.flare), 0.85) : Math.max(white, shot.flare));
  if (!ending && shot.age >= FIREBALL) {
    shot.stage = "white";
    shot.white = 0;
    $("hint").textContent = "";
    tellShot("");
  }
}
/** A shot that came to nothing is over (there is none, as the rod's fuse is set; but nothing is left hanging if there were). */
function endShot() {
  tank.shot = null;
  stage.showShell(null);
  $("cross").hidden = $("reach").hidden = false;
  stage.showTrail(0, 0, 0, 0, 0, 0, 0);
  tellShot("");
  $("hint").textContent = tankHint();
}
function tickTank(dt) {
  if (tank.shot && tank.shot.stage !== "fly") return tickShot(dt);
  const material = smash.material.id;
  // ---- it folds up or down, and the hall darkens for a robot: its lasers are light
  if (tank.form !== tank.goal) {
    tank.form = clamp(tank.form + (Math.sign(tank.goal - tank.form) * dt) / TANK.turn, 0, 1);
    if (tank.form === tank.goal) {
      stage.jolt(5 / stage.scale);
      $("hint").textContent = tankHint();
    }
  }
  const robot = tank.form >= 1, dusk = tank.form * tank.form * (3 - 2 * tank.form);
  stage.night(0.9 * dusk);
  game.classList.toggle("night", dusk > 0.5);
  // ---- the cannon follows the cross; what the shot left of its kick dies away; and it is loaded
  if (!tank.goal && !tank.shot) tank.gun += (gunAngle(smash.wallX + 0.05, sightY()) - tank.gun) * (1 - Math.exp(-dt * 12));
  tank.recoil *= Math.exp(-dt * 6);
  tank.rock *= Math.exp(-dt * 4.5);
  if (tank.loaded > 0 && (tank.loaded -= dt) <= 0) {
    tank.loaded = 0;
    sfx.tap();
  }
  if (tank.queued && (tank.goal || fireCannon())) tank.queued = false;
  // ---- the lasers: on while the robot is touched (or Space is held). They go straight through everything, and what they
  // touch is sound at once.
  const firing = robot && (tank.hold.on || tank.key);
  if (tank.key && !tank.hold.on) tank.target = [smash.wallX + 0.05, sightY()];
  tank.beam += ((firing ? 1 : 0) - tank.beam) * (1 - Math.exp(-dt * (firing ? 22 : 9)));
  let gone = 0;
  if (firing) {
    // both beams leave the hands along the arms, which point from the shoulders at the place
    const angle = clamp(Math.atan2(tank.target[1] - SHOULDER[1], tank.target[0] - SHOULDER[0]), TANK.arm.low, TANK.arm.high);
    const dx = Math.cos(angle), dy = Math.sin(angle), long = TANK.arm.long * TANK.scale, ox = SHOULDER[0] + dx * long, oy = SHOULDER[1] + dy * long;
    const done = cut(smash, ox, oy, dx, dy, (smash.wallX + smash.wall.width + STAGE.beyond - ox) / Math.max(dx, 0.2));
    tank.seconds += dt;
    tank.ends = [ox + dx * done.far, Math.max(0.02, oy + dy * done.far)];
    gone = done.gone.length;
    if (gone) {
      // where it happened: the middle of what went. That is where the light is, and where the waves come from.
      let mx = 0, my = 0;
      for (const block of done.gone) {
        mx += block.x;
        my += block.y;
      }
      tank.last = [mx / gone, my / gone, 1];
      // what the blocks turn into: grains, rings, notes; and now and then the note one of them rang with
      const look = stage.dustColour, much = clamp(3 / (gone + stage.singing / 100), 0.08, 1), due = performance.now();
      done.gone.forEach(({ x, y }, i) => stage.sing(x, y, i % 2 ? PINK : BLUE, look, much));
      if (due - tank.noted > 38) {
        tank.noted = due;
        const one = done.gone[Math.floor(Math.random() * gone)];
        rattle()?.note(noteOf(smash.material, one.y, smash.wall.height), material, clamp((one.x - smash.wallX) / Math.max(1, smash.wall.width) - 0.5, -0.8, 0.8));
      }
      if (!reduced) {
        if (due - tank.waved > 100) {
          tank.waved = due;
          stage.boom(tank.last[0], tank.last[1], Math.random() < 0.5 ? BLUE : PINK, 0.7);
        }
        stage.jolt(Math.min(5, 1.2 + 0.3 * gone) / stage.scale);
      }
    }
  }
  tank.cutting += ((gone ? clamp(0.45 + gone / 12, 0, 1) : 0) - tank.cutting) * (1 - Math.exp(-dt * (gone ? 30 : 6)));
  if (firing) rattle()?.beam(1, tank.cutting);
  else tankSound?.beam(0);
  // Once only a few blocks are left standing they are hard to tell from what lies about them: those glow, so that they can be found.
  const few = fewStand();
  if (few || tank.glowing) {
    const { down, glow } = tank, found = few ? (reduced ? 0.36 : 0.33 + 0.09 * Math.sin(performance.now() / 170)) : 0;
    for (let i = 0; i < glow.length; i++) glow[i] = down[i] ? 0 : found;
    tank.glowing = few;
    stage.heatBlocks(few ? glow : null);
  }
  // ---- time: the rod is shown slowly enough to follow, and what falls as fast as it falls
  const flying = !!smash.rod;
  const wanted = flying ? Math.min(1, SHELL_SHOWN / SHELL.speed) : smash.phase === "fly" ? Math.min(1, SHOWN / Math.max(smash.busiest, 1e-6)) : 1;
  tempo = wanted < tempo ? wanted : tempo + (wanted - tempo) * (1 - Math.exp(-dt * 7));
  showing = tempo;
  stage.tempo = clamp(Math.sqrt(tempo), 0.2, 1);
  dust = Math.min(3, dust + 180 * dt * stage.tempo);
  if (smash.phase === "fly") {
    const began = performance.now(), from = smash.time, budget = behind > 0.5 ? LONG : BUDGET;
    const steps = smash.advance(dt * tempo, MOST, budget);
    if (steps) stepCost += ((performance.now() - began) / steps - stepCost) * 0.2;
    behind = smash.time - from < 0.6 * dt * tempo ? Math.min(1, behind + dt) : Math.max(0, behind - 2 * dt);
  }
  // ---- what happened in the engine
  for (const e of smash.drain()) {
    if (e.type === "impact") shotBores(e);
    else if (e.type === "burst") {
      // (a rod that met no block on its way: what the lasers left of the wall was not in it)
      shotArms(e);
      break;
    } else if (e.type === "bump") {
      if (e.speed > 2 && performance.now() - lastThud > 45) {
        lastThud = performance.now();
        sfx.thud(clamp(e.speed / 20, 0, 1));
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
    }
  }
  if (tank.shot && !smash.rod && !smash.burst && tank.shot.stage === "fly") endShot();
  // ---- what there is to see of it: the rod with its red tail, the beams, the tank itself
  if (smash.rod && tank.shot?.stage === "fly") {
    const k = smash.between, x = smash.toyBefore[0] + (smash.toy[0] - smash.toyBefore[0]) * k, y = smash.toyBefore[1] + (smash.toy[1] - smash.toyBefore[1]) * k, from = muzzleAt(tank.gun);
    stage.showShell(x, y, tank.shot.angle, Math.min(3, Math.hypot(x - from[0], y - from[1])));
  } else if (!tank.shot) stage.showShell(null);
  stage.poseTank(tankLamps({ form: tank.form, gun: tank.gun, aim: robot && (firing || tank.beam > 0.05) ? tank.ends ?? tank.target : null, recoil: tank.recoil, rock: tank.rock }));
  if (tank.beam > 0.02 && tank.ends && robot) {
    const hands = stage.tankPoints.hands, flicker = reduced ? 1 : 0.86 + 0.14 * Math.random(), at = tank.last;
    stage.showBeams(hands.map((from) => ({ from, to: [tank.ends[0], tank.ends[1], 0], bright: tank.beam * flicker })), 1.25);
    if (at && at[2] > 0.04) {
      stage.showHalo(at[0], at[1], 1.2 + 1.2 * tank.cutting, 0.9 * tank.beam * at[2], 0.9);
      stage.lightAt(at[0] - 0.3, at[1] + 0.2, [0.72, 0.5, 1], 30 * tank.beam * at[2] * flicker);
      at[2] *= Math.exp(-dt * 6);
    } else {
      stage.showHalo(0, 0, 0, 0, 0);
      stage.lightAt(0, 0, [1, 1, 1], 0);
    }
    tank.lit = true;
  } else if (!tank.shot) {
    stage.showBeams(null);
    stage.showHalo(0, 0, 0, 0, 0);
    if (tank.lit) stage.lightAt(0, 0, [1, 1, 1], 0);
    tank.lit = false;
  }
  if (tank.shot && tank.shot.stage !== "fly") return; // (the shot has its own picture from here)
  // ---- the cross, the picture, the number under it
  const cross = stage.toScreen(smash.wallX, sightY());
  $("cross").style.transform = `translate(${cross.x.toFixed(1)}px, ${cross.y.toFixed(1)}px)`;
  // The picture: the tank and its wall. What has rolled far is let go out of it; while the tank folds the picture goes to it.
  const whole = wholeScene(), been = damage();
  if (tank.form !== tank.goal && !reduced) stage.look({ x0: TANK.x - 1.7 * TANK.scale, x1: TANK.x + 2.2 * TANK.scale, y0: TANK_FLOOR, y1: 3.8 * TANK.scale }, { closest: 300 });
  else stage.look({ x0: whole.x0, x1: Math.max(whole.x1, Math.min(been.x1, smash.wallX + smash.wall.width + 3.5)), y0: TANK_FLOOR, y1: Math.max(whole.y1, Math.min(been.y1, smash.wall.height + 2.5)) });
  if (performance.now() - tank.counted > 120) {
    tank.counted = performance.now();
    const now = standingNow(), were = fewStand();
    if (now !== tank.shown) showCount((tank.shown = now));
    if (fewStand() !== were && !tank.shot) $("hint").textContent = tankHint();
    // ---- and the end: nothing stands any more, and it has come to rest (or a few seconds have passed)
    tank.over = now === 0 ? tank.over + 0.12 : 0;
    if (now === 0 && !tank.shot && (smash.phase !== "fly" ? tank.over > 0.8 : tank.over > 5)) finishTank();
  }
}
/** Whatever the tank shows and sounds is put away: its beams, its rod, the dark. With `keep`, what still sounds rings out. */
function stopTank(keep = false) {
  if (!keep) tankSound?.stop();
  tank.hold.on = tank.key = tank.queued = false;
  tank.beam = tank.cutting = 0;
  tank.shot = tank.last = null;
  if (!stage?.tank) return;
  stage.showBeams(null);
  stage.showShell(null);
  stage.heatBlocks(null);
  stage.lightAt(0, 0, [1, 1, 1], 0);
  stage.hush(); // what was still in the air of the last blocks
}
/** The lasers have left nothing standing. */
function finishTank() {
  result = { ...smash.result(), tank: { shots: tank.shots, seconds: tank.seconds, sung: smash.sung, megaton: null } };
  tankSound?.beam(0);
  stage.showBeams(null);
  stage.showHalo(0, 0, 0, 0, 0);
  stage.night(0);
  game.classList.remove("night");
  tank.beam = 0;
  stage.poseTank(tankLamps({ form: tank.form, gun: tank.gun }));
  endTank();
}
/** The megaton has left nothing at all: behind the white the lamps come on again over an empty stage, and then the white lifts. */
function finishMegaton() {
  const shot = tank.shot, fire = shot.fire, info = shot.info, flash = $("flash");
  smash.blast({ fate: fire.fate, kick: fire.kick, speed: SHELL.speed, energy: SHOT.all, x: fire.x, y: fire.y });
  smash.drain();
  result = { ...smash.result(), tank: { shots: tank.shots, seconds: tank.seconds, sung: smash.sung, megaton: { energy: SHOT.all, deep: info.deep, depth: info.depth, stopped: info.stopped, bored: info.bored, plasma: fire.counts.plasma, blown: fire.counts.blown, left: fire.counts.pushed + fire.counts.alone } } };
  const reach = shot.reach;
  stopTank(true); // (the thunder rolls on under the result)
  stage.clearGlow();
  stage.scorch(fire.x, Math.max(fire.y, 0), clamp(0.6 * reach, 0.8, 7), 0.95);
  stage.night(0);
  game.classList.remove("night");
  $("vignette").style.opacity = "0";
  tellShot("");
  stage.showBlocks(smash.place, smash.place, 1);
  stage.poseTank(tankLamps({ form: 0, gun: tank.gun }));
  flash.style.transition = "none";
  flash.style.opacity = reduced ? "0.85" : "1";
  void flash.offsetWidth;
  flash.style.transition = "opacity 1.2s ease-out";
  flash.style.opacity = "0";
  endTank();
}
/** A round with the tank robot is over: what it came to is shown. */
function endTank() {
  setState("done");
  showResult();
  sfx.result(1);
  say(`${$("verdict").textContent} ${t("tankUnranked")}`);
  $("save-status").textContent = t("tankUnranked");
  $("btn-again").focus({ preventScroll: true });
}
/** What a round with the tank robot came to. */
function showTankResult() {
  const r = result, stuff = materialOf(r.material), name = names().materials[stuff.id], blocks = (count) => t("blocks")(figure(count), count === 1);
  const mega = r.tank.megaton, rows = [];
  if (mega) {
    // the megaton: what it was, what it takes, how deep the rod got and how deep it could have, and what is left (nothing)
    const n = t("megaNumbers"), grams = figure(SHOT.antimatter * 1000, 1), bore = boreOf(stuff), metres = (m) => t("metres")(figure(m, m < 9.95 ? 2 : m < 99.5 ? 1 : 0));
    $("verdict").textContent = t("lightVerdicts")[mega.left ? 1 : 0];
    $("score").textContent = t("megaScore");
    rows.push([n.energy, joules(mega.energy)], [n.antimatter, t("grams")(grams)], [mega.stopped ? n.stopped : n.deep, metres(mega.deep)], [n.newton(name), metres(bore.depth)], [n.bored, blocks(mega.bored)], [n.plasma, blocks(mega.plasma + mega.blown)]);
    if (r.tank.sung) rows.push([n.sung, blocks(r.tank.sung)]);
    const denser = Math.round(bore.denser * 10) / 10, same = Math.abs(bore.denser - 1) < 0.06;
    $("lesson").textContent = t("megaLesson")(grams, likeLight(mega.energy)) + (same ? t("megaSame")(name, metres(bore.depth)) : t("megaNewton")(name, figure(denser < 9.95 ? denser : Math.round(denser), denser < 9.95 && denser % 1 ? 1 : 0), metres(bore.depth))) + t("megaToy");
  } else {
    const n = t("tankNumbers");
    $("verdict").textContent = t("tankVerdict");
    $("score").textContent = figure(r.blocks);
    rows.push([n.beams, t("seconds")(figure(r.tank.seconds, 1))], [n.sung, blocks(r.tank.sung)], [n.level, t("decibels")(figure(SASER.level))], [n.tears(name), t("decibels")(figure(Math.round(tearsAt(stuff))))], [n.rings(name), t("hertz")(figure(Math.round(ringOf(stuff))))]);
    if (r.blocks - r.tank.sung > 0) rows.push([n.knocked, blocks(r.blocks - r.tank.sung)]);
    $("lesson").textContent = t("lessonSaser") + t("lessonLoud") + t("lessonPitch");
  }
  writeRows(rows);
}

// ---------- the end ----------
function finish() {
  result = smash.result();
  // What a light-speed shot did is told in its own words: how fast, how much energy, and what became of the blocks.
  // Those blown off the stage count among the smashed; those that are plasma never moved.
  if (shotDone) result.light = { beta: shotDone.beta, gamma: shotDone.gamma, energy: shotDone.energy, met: shotDone.hit && !shotDone.hit.floor ? shotDone.hit.t : null, missed: !shotDone.hit, plasma: shotDone.counts.plasma, blown: result.smashed, off: smash.left };
  setState("done");
  showResult();
  const gone = result.smashed + (result.light?.plasma ?? 0), share = gone / result.blocks;
  sfx.result(result.light || result.score > 0 ? share : 0);
  say(result.light ? `${t("sayLight")(percent(result.light.beta))} ${$("verdict").textContent}` : t("sayDone")(result.smashed, result.blocks, figure(result.score)));
  const status = $("save-status");
  status.textContent = "";
  if (itself) status.textContent = t("itself");
  else if (result.light) status.textContent = t("unranked");
  else if (result.score < 1) status.textContent = t(result.smashed ? "tooLittle" : "nothing");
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
/** The numbers of a result, as a list of what each is and how much. */
function writeRows(rows) {
  $("numbers").replaceChildren(
    ...rows.flatMap(([term, value]) => {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = term;
      dd.textContent = value;
      return [dt, dd];
    }),
  );
}
/** What a shot with the light-speed sling came to. */
function showLightResult() {
  const r = result, shot = r.light, kind = toyOf(r.toy), n = t("lightNumbers");
  const gone = shot.plasma + shot.blown, share = gone / r.blocks;
  // nothing but plasma, or nothing left on the stage; or else what any smash is called by how much of the wall it moved
  $("verdict").textContent = shot.plasma === r.blocks ? t("lightVerdicts")[0] : shot.off === r.blocks ? t("lightVerdicts")[1] : t("verdicts")[gone === 0 ? (shot.missed ? 0 : 1) : share >= 1 ? 6 : share >= 0.6 ? 5 : share >= 0.25 ? 4 : share >= 0.05 ? 3 : 2];
  $("score").textContent = `${percent(shot.beta)} %`;
  const blocks = (count) => t("blocks")(figure(count), count === 1);
  const rows = [[n.speed, t("kms")(kms(shot.beta))], [n.energy, joules(shot.energy)]];
  if (shot.met !== null) {
    const [value, unit] = shortTime(shot.met);
    rows.push([n.met, `${value} ${t("watch")[unit]}`]);
  }
  if (shot.plasma) rows.push([n.plasma, blocks(shot.plasma)]);
  if (shot.blown) rows.push([n.blown, blocks(shot.blown)]);
  rows.push([n.stayed, blocks(r.blocks - gone)]);
  // What there is to learn from it: the energy and what else is as much; that it flew shorter than it is, and why nothing
  // gets all the way to the speed of light; what the air did to it; and that the rest is an estimate.
  $("lesson").textContent =
    t("lightLesson")(weight(kind.mass), percent(shot.beta), joules(shot.energy), likeLight(shot.energy)) +
    (shot.gamma >= 1.5 ? t("lessonShort")(figure(shot.gamma, shot.gamma < 9.95 ? 1 : 0)) : "") +
    (shot.beta >= 0.99 ? t("lessonNear") : "") +
    t(shot.beta >= 0.3 ? "lessonNuclei" : "lessonAir") +
    t("lessonGuess");
  writeRows(rows);
}
function showResult() {
  if (!result) return;
  $("score-unit").textContent = t(result.tank ? (result.tank.megaton ? "megaUnit" : "tankUnit") : result.light ? "lightUnit" : "points");
  $("result").classList.toggle("light", !!(result.light || result.tank));
  $("result").classList.toggle("mega", !!result.tank?.megaton);
  if (result.tank) return showTankResult();
  if (result.light) return showLightResult();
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
  writeRows(rows);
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
    $("hint").textContent = stepHint();
  } else if (state === "throw") {
    showCount(Math.max(0, shownSmashed));
    $("of").textContent = t("smashedSoFar");
    $("hint").textContent = "";
  } else if (state === "tank") {
    showCount(standingNow());
    $("of").textContent = t("standing")(figure(n));
    $("hint").textContent = tankHint();
  }
}
/** The big number at the foot of the picture. In the thousands it is set a size smaller, so that its line holds what follows it. */
function showCount(n) {
  $("laid").textContent = figure(n);
  $("tally").classList.toggle("long", n > 999);
}
function toPlan() {
  itself = false;
  stopLight();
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
  sight.part = Math.max(0.15, smash.wall.height * 0.6) / smash.wall.height;
  const power = light.on ? lightPull(light.demo) : pullFor(demoSpeed), angle = angleFor(power);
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
  if (state !== "throw" && state !== "tank") stage.tempo = 1; // only a throw slows the stage's own time, or the tank's rod
  if (state === "plan") {
    // the toy waits in the pouch and looks about
    const kind = toyOf(plan.toy);
    if (kind.weapons) stage.poseTank(tankLamps({ form: 0, gun: reduced ? 0.08 : 0.08 + 0.05 * Math.sin(seconds * 0.9) }));
    else {
      const angle = 0.3, lead = kind.lead === null ? 0 : angle + kind.lead;
      const y = SLING.y + 0.025 * Math.sin(seconds * 2.1);
      stage.placeToy(SLING.x - 0.12, y, lead, reduced ? 0 : 0.2 * Math.sin(seconds * 1.1));
      stage.placeSling(SLING.x - 0.12, y, angle, Math.max(...kind.size) * 0.3);
    }
    stage.look(wholeScene());
  } else if (smash) {
    if (state === "build") tickBuild(dt);
    else if (state === "aim") tickAim(dt);
    else if (state === "tank") {
      tickTank(dt);
      pace = tank.shot ? (tank.shot.stage === "fly" ? 2.6 : 4.5) : tank.form !== tank.goal ? 4 : 2.6;
    } else if (state === "throw") {
      if (film) tickFilm(dt);
      else tickThrow(dt);
      pace = film ? 3.6 : slow ? 5 : 2.4;
    } else if (state === "done") stage.look(damage());
    if (ember) tickEmber(dt);
    // A light-speed shot draws the blocks and the toy itself, while it is a film; and after it there is no toy.
    // (and so does the film of a megaton, while it is one)
    if (state !== "build" && !film && !(state === "tank" && tank.shot?.place && tank.shot.stage !== "arm")) stage.showBlocks(smash.place, smash.before, state === "throw" || state === "tank" ? smash.between : 1);
    if (!film && !shotDone && !smash.armed) {
      const kind = smash.toyKind, k = state === "throw" ? smash.between : 1;
      const x = smash.toyBefore[0] + (smash.toy[0] - smash.toyBefore[0]) * k, y = smash.toyBefore[1] + (smash.toy[1] - smash.toyBefore[1]) * k;
      let turn = smash.toy[2] - smash.toyBefore[2];
      if (turn > Math.PI) turn -= 2 * Math.PI;
      else if (turn < -Math.PI) turn += 2 * Math.PI;
      const held = smash.phase === "aim" || smash.phase === "stroke";
      stage.placeToy(x, y, smash.toyBefore[2] + turn * k, reduced ? 0 : held ? 0.16 * Math.sin(seconds * 1.3) : 0.12 * Math.sin(seconds * 2.2));
      if (held) stage.placeSling(x, y, smash.pull.angle, Math.max(...kind.size) * 0.3);
    }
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
    if (state === "tank") return tankDown(e);
    if (state !== "aim" || itself || pulling.on || sight.on) return;
    e.preventDefault();
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      /* a pointer that cannot be held is followed for as long as it stays on the picture */
    }
    if (sight.step === 1) {
      // The first step. Under a mouse the cross goes where the pointer is; a finger would hide it there, so it stays
      // where it stands and goes the way the finger goes.
      Object.assign(sight, { on: true, id: e.pointerId, fromY: e.clientY, from: sightY() });
      if (e.pointerType === "mouse") setSight(stage.toWorld(e.clientX, e.clientY).y);
      return;
    }
    // The second: a pull, from wherever the finger came down (or, if it goes nowhere, a tap: see below).
    Object.assign(pulling, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
    game.classList.add("pulling");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (state === "tank") return tankMove(e);
    if (state !== "aim") return;
    if (sight.on && e.pointerId === sight.id) return setSight(e.pointerType === "mouse" ? stage.toWorld(e.clientX, e.clientY).y : sight.from + (sight.fromY - e.clientY) / stage.scale);
    if (!pulling.on || e.pointerId !== pulling.id) return;
    // The sling follows the finger from wherever it came down. Half of the screen's shorter side is a full pull:
    // a long way, so that the last of it is felt, and from the middle of a phone there is just room for it.
    const full = Math.min(240, Math.min(innerWidth, innerHeight) * 0.5);
    const dx = (e.clientX - pulling.x) / full, dy = (e.clientY - pulling.y) / full;
    const power = Math.hypot(dx, dy);
    pulling.moved = Math.max(pulling.moved, power * full);
    // How far back says how hard, and nothing else: where it hits is the cross's business. A pull forward is no pull.
    setPull(dx > 0.2 * power ? 0 : power, angleFor(power));
    $("hint").textContent = pullHint();
  });
  const up = (e) => {
    if (state === "tank") return tankUp(e);
    if (sight.on && e.pointerId === sight.id) {
      // the cross stands: on to the pull
      sight.on = false;
      if (e.type === "pointercancel" || state !== "aim") return;
      sfx.tap();
      return setStep(2);
    }
    if (!pulling.on || e.pointerId !== pulling.id) return;
    pulling.on = false;
    game.classList.remove("pulling");
    if (e.type === "pointercancel") return setPull(0, angleFor(0));
    if (pulling.moved < 8 && state === "aim") {
      // a tap, and no pull: the cross is to be moved again
      setPull(0, angleFor(0));
      sfx.tap();
      return setStep(1);
    }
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
    if (state === "tank") {
      // Up and Down move the cross; Space fires the cannon, or holds the lasers on for as long as it is held
      const way = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (way) {
        e.preventDefault();
        return tank.shot ? undefined : tankSight(sightY() + (way * BLOCK) / 2);
      }
      if ((e.key === " " || e.key === "Enter") && !button) {
        e.preventDefault();
        wake();
        if (tank.shot) tank.shot.hurry ||= tank.shot.stage !== "fly";
        else if (tank.form >= 1) tank.key = true;
        else if (!e.repeat) askToFire();
      }
      return;
    }
    if (state === "aim" && !itself) {
      // Up and Down move the cross, Left and Right pull; Space says that the cross stands, and then lets go.
      const step = { ArrowLeft: [keyPull, 0.04], ArrowRight: [keyPull, -0.04], ArrowUp: [keySight, 1], ArrowDown: [keySight, -1] }[e.key];
      if (step) {
        e.preventDefault();
        wake();
        return step[0](step[1]);
      }
      if ((e.key === " " || e.key === "Enter") && !button) {
        e.preventDefault();
        wake();
        if (sight.step === 1) return setStep(2);
        if (pulling.power < SLING.least) return keyPull(0);
        return letGo();
      }
    }
  });

  addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "Enter") tank.key = false;
  });
  for (const [id, robot] of [["btn-cannon", false], ["btn-lasers", true]])
    $(id).addEventListener("click", (e) => {
      wake();
      setWeapon(robot);
      if (e.detail > 0) e.currentTarget.blur();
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
  $("btn-light").addEventListener("click", (e) => {
    wake();
    sfx.tap();
    setLight(!light.on);
    if (e.detail > 0) e.currentTarget.blur();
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
  showLight();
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
  sight: () => ({ step: sight.step, y: sightY(), part: sight.part, power: pulling.power, angle: pulling.angle }),
  film: () => (film ? { at: film.at, length: film.reel.length, part: film.reel.part(film.at), time: film.now, ending: !!film.ending, hold: film.hold, flare: film.flare, struck: !!film.struck } : null),
  heard: () => thunder?.said ?? [], // which of the light-speed sounds were called for, and when by the sound's own clock
  tank: () => ({ form: tank.form, goal: tank.goal, gun: tank.gun, loaded: tank.loaded, shots: tank.shots, seconds: tank.seconds, beam: tank.beam, cutting: tank.cutting, stage: tank.shot?.stage ?? null, age: tank.shot?.age ?? 0, standing: smash ? standingNow() : 0, sung: smash?.sung ?? 0, bored: smash?.bored ?? 0, phase: smash?.phase, flying: !!smash?.rod }),
  rattled: () => tankSound?.said ?? [], // and which of the tank robot's
  screen: (x, y) => stage.toScreen(x, y), // where a place of the hall is on the page
  wall: () => ({ x: smash.wallX, width: smash.wall.width, height: smash.wall.height }),
  shot: () => shotDone && { beta: shotDone.beta, energy: shotDone.energy, counts: shotDone.counts, left: shotDone.left },
  peek: (rect) => ((peek = rect), rect || measure()),
  retitle: (title) => stage.showPlan(wall, wallX, { title, width: metres(wall.width), height: metres(wall.height) }), // for the pictures the site shows of the game
};

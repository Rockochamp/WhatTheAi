// Glue It Wrong — Claude Fable 5.2 edition. The page around the run: the
// start card, one finger, the sounds, and the board at the end.
import { prefs, formatInt, runId, clamp, Sound, Sequencer, midi } from "../../../js/fable/kit.js?v=1";
import { Run, STEP, SPOTS, BUILDS, autoplay, readPlan, DEMO_PLAN } from "./sim.js?v=3";
import { Renderer } from "./render.js?v=3";
import { rankings, rules, makeRecord, player, ALL } from "./records.js?v=3";

const $ = (id) => document.getElementById(id);
const store = prefs("glueItWrongFable.");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sound = new Sound();

// ---------- words, in English and German ----------
const TEXT = {
  en: {
    title: "Glue It Wrong, Claude Fable 5.2 edition",
    by: "The front wheel of Leo's toy motorcycle snapped off. Glue it back on, in the wrong place first.",
    howTop: "Wheel on top",
    howBelly: "Wheel under the belly",
    howFront: "Where it belongs",
    helper: "Helper on: stars are easier to catch and the glue waits when it is just enough",
    play: "Play",
    keys: "One finger does everything: tap a glowing spot, then squeeze the glue (tap for a squirt, hold for more). Hold and let go to ride. On a keyboard, Space.",
    ranks: "Rankings",
    points: "points",
    again: "Again",
    home: "Start",
    fixed: ["Fixed!", "Super fix!", "Perfect fix!"],
    detail: (stars, blocks) => `${stars} of ${ALL.stars} stars caught, ${blocks} blocks smashed`,
    best: "New best on this device!",
    itself: "This run played itself. It is not saved.",
    spots: ["Glue the wheel on top", "Glue the wheel under the belly", "Glue the wheel on the front"],
    quit: "Back to the start",
    sayBench: "The workbench. Tap a glowing spot.",
    sayGlue: "The glue. Tap for a squirt or hold for more. It sets when you stop.",
    sayRide: ["Helicopter. Hold to rise, let go to sink.", "Pogo bike. Hold to crouch, let go to spring.", "Motorcycle. Hold for turbo."],
    sayPop: "Boing. The wheel popped off.",
    langLabel: "Sprache wechseln: Deutsch",
    langButton: "DE",
  },
  de: {
    title: "Glue It Wrong, Claude Fable 5.2 Edition",
    by: "Bei Leos Spielzeugmotorrad ist das Vorderrad abgebrochen. Kleb es wieder an, zuerst am falschen Ort.",
    howTop: "Rad obendrauf",
    howBelly: "Rad unter dem Bauch",
    howFront: "Wo es hingehört",
    helper: "Hilfe an: Sterne sind leichter zu fangen, und der Leim wartet, wenn es genau genug ist",
    play: "Spielen",
    keys: "Ein Finger macht alles: Tippe auf eine leuchtende Stelle, dann drücke den Leim heraus (tippen für einen Spritzer, halten für mehr). Dann halten und loslassen zum Fahren. Auf der Tastatur die Leertaste.",
    ranks: "Bestenliste",
    points: "Punkte",
    again: "Nochmal",
    home: "Start",
    fixed: ["Repariert!", "Super repariert!", "Perfekt repariert!"],
    detail: (stars, blocks) => `${stars} von ${ALL.stars} Sternen gefangen, ${blocks} Klötze umgefahren`,
    best: "Neuer Rekord auf diesem Gerät!",
    itself: "Diese Runde hat sich selbst gespielt. Sie wird nicht gespeichert.",
    spots: ["Rad obendrauf kleben", "Rad unter den Bauch kleben", "Rad vorne ankleben"],
    quit: "Zurück zum Start",
    sayBench: "Die Werkbank. Tippe auf eine leuchtende Stelle.",
    sayGlue: "Der Leim. Tippen für einen Spritzer oder halten für mehr. Er wird fest, wenn du aufhörst.",
    sayRide: ["Helikopter. Halten zum Steigen, loslassen zum Sinken.", "Hüpfmotorrad. Halten zum Ducken, loslassen zum Springen.", "Motorrad. Halten für Turbo."],
    sayPop: "Boing. Das Rad ist abgefallen.",
    langLabel: "Switch language: English",
    langButton: "EN",
  },
};
let lang = store.get("lang") || ((navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en");
const t = (key) => TEXT[lang][key] ?? TEXT.en[key];
rules.lang = () => lang; // the rankings speak the page's language

let nameButton = null; // the start card's "Playing as …" button, in the page's language
let bestRuns = null; // the start card's list of the best runs, in the page's language too
function applyLanguage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  nameButton?.refresh();
  bestRuns?.refresh();
  $("btn-lang").textContent = t("langButton");
  $("btn-lang").setAttribute("aria-label", t("langLabel"));
  $("btn-quit").setAttribute("aria-label", t("quit"));
  SPOTS.forEach((spot, i) => $(`spot-${spot}`).setAttribute("aria-label", t("spots")[i]));
  if (state === "finish") showFinishText();
}

// ---------- state ----------
// The run that plays itself: ?demo, or ?demo=belly:30,top:170 for an order and
// amounts of glue of one's own (percent of just enough). &wait holds it until
// the first key or tap, so that the sound is there from the start; &bare
// leaves nothing on the picture but the game; &helper=0 plays without help.
const query = new URLSearchParams(location.search);
const demo = query.has("demo") ? { plan: readPlan(query.get("demo")), wait: query.has("wait"), helper: query.get("helper") !== "0" } : null;
const canvas = $("scene"),
  renderer = new Renderer(canvas),
  game = $("game");
let state = "start",
  run = new Run(),
  attract = true, // behind the start card the game plays itself, silently
  itself = false, // the run on the page plays itself (?demo)
  waiting = false,
  record = null,
  tap = null,
  pressed = false, // a finger or key came down since the last step, however briefly
  shown = { score: -1, flow: 0, rides: "", spots: "" };
const fingers = new Set(),
  keys = new Set();
const holding = () => fingers.size > 0 || keys.size > 0;
function setState(next) {
  state = game.dataset.state = next;
  $("start").hidden = next !== "start";
  $("finish").hidden = next !== "finish";
  $("hud").hidden = next !== "play";
  $("way").hidden = next !== "play";
  if (next !== "play") $("spots").hidden = true;
}
const say = (text) => ($("say").textContent = text);

// ---------- sounds: all made on the spot ----------
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const later = (s) => sound.now + s;
const sfx = {
  tap: () => sound.tone({ freq: 620, dur: 0.06, type: "triangle", gain: 0.1 }),
  boing(size = 1) {
    sound.tone({ freq: 170, to: 170 + 430 * size, dur: 0.2, type: "sine", gain: 0.2 });
    sound.tone({ freq: 170 + 430 * size, to: 230, dur: 0.26, type: "sine", gain: 0.11, at: later(0.19) });
  },
  laugh: () => [660, 590, 520, 590, 520].forEach((freq, i) => sound.tone({ freq, to: freq * 0.82, dur: 0.1, type: "square", gain: 0.06, at: later(0.34 + i * 0.13) })),
  squeak() {
    sound.tone({ freq: 880, to: 1320, dur: 0.07, type: "square", gain: 0.07 });
    sound.tone({ freq: 1320, to: 760, dur: 0.1, type: "square", gain: 0.07, at: later(0.07) });
  },
  honk() {
    sound.tone({ freq: 392, dur: 0.2, type: "square", gain: 0.09 });
    sound.tone({ freq: 494, dur: 0.2, type: "square", gain: 0.09 });
  },
  pick: () => sound.tone({ freq: 300, to: 760, dur: 0.3, type: "triangle", gain: 0.14 }),
  nope() {
    sound.tone({ freq: 330, to: 300, dur: 0.14, type: "square", gain: 0.08 });
    sound.tone({ freq: 262, to: 230, dur: 0.2, type: "square", gain: 0.08, at: later(0.17) });
  },
  drip: (glue) => sound.tone({ freq: 190 + glue * 260, to: 120 + glue * 200, dur: 0.07, type: "sine", gain: 0.13 }),
  perfect: () => [0, 7].forEach((n, i) => sound.tone({ freq: midi(81 + n), dur: 0.22, type: "triangle", gain: 0.15, at: later(i * 0.09) })),
  stuck() {
    sound.tone({ freq: 520, to: 170, dur: 0.13, type: "sine", gain: 0.18 });
    sound.noise({ dur: 0.06, gain: 0.08, freq: 900, q: 1.4, at: later(0.1) });
  },
  empty: () => sound.noise({ dur: 0.34, gain: 0.16, freq: 420, to: 150, q: 2.4 }),
  morph(big) {
    sound.noise({ dur: 0.4, gain: 0.16, freq: 500, to: 3600, q: 0.9 });
    (big ? [0, 4, 7, 12, 16, 19, 24] : [0, 4, 7, 12]).forEach((n, i) => sound.tone({ freq: midi(64 + n), dur: big ? 0.3 : 0.16, type: "triangle", gain: 0.14, at: later(0.08 + i * (big ? 0.11 : 0.07)) }));
  },
  star(line, kind) {
    sound.tone({ freq: midi(76 + LADDER[Math.min(LADDER.length - 1, line)]), dur: 0.12, type: "triangle", gain: 0.1 });
    if (kind === "gold") [7, 12].forEach((n, i) => sound.tone({ freq: midi(88 + n), dur: 0.26, type: "sine", gain: 0.11, at: later(0.06 + i * 0.08) }));
    if (kind === "balloon") sound.noise({ dur: 0.07, gain: 0.2, freq: 1800, q: 0.7 });
  },
  flow: (level) => [0, 4, 7].forEach((n, i) => sound.tone({ freq: midi(72 + level * 2 + n), dur: 0.1, type: "square", gain: 0.06, at: later(i * 0.05) })),
  thud: (gain = 0.2) => sound.tone({ freq: 140, to: 60, dur: 0.16, type: "sine", gain }),
  bonk() {
    sound.tone({ freq: 240, to: 110, dur: 0.18, type: "square", gain: 0.11 });
    sound.noise({ dur: 0.1, gain: 0.14, freq: 700, q: 1 });
  },
  spring: (power) => sound.tone({ freq: 150 + power * 130, to: 300 + power * 520, dur: 0.1 + power * 0.14, type: "sine", gain: 0.1 + power * 0.1 }),
  drum() {
    sound.tone({ freq: 190, to: 80, dur: 0.3, type: "sine", gain: 0.26 });
    sound.noise({ dur: 0.08, gain: 0.1, freq: 2600, q: 0.8 });
  },
  whoosh: () => sound.noise({ dur: 0.5, gain: 0.16, freq: 400, to: 3000, q: 1.4 }),
  sputter: () => sound.noise({ dur: 0.07, gain: 0.07, freq: 240, q: 2 }),
  smash(e) {
    sound.noise({ dur: e.great ? 0.7 : 0.24, gain: e.great ? 0.34 : 0.24, freq: 1500, to: 220, q: 0.7 });
    const n = Math.min(8, 2 + e.cols * 2);
    for (let i = 0; i < n; i++) sound.tone({ freq: 500 + ((i * 197) % 900), dur: 0.05, type: "square", gain: 0.05, at: later(0.03 + i * 0.035) });
    sound.tone({ freq: midi(60 + LADDER[Math.min(10, e.flow * 2)]), dur: 0.16, type: "triangle", gain: 0.14 });
    if (e.great) [0, 4, 7, 12, 16].forEach((k, i) => sound.tone({ freq: midi(72 + k), dur: 0.24, type: "triangle", gain: 0.14, at: later(0.1 + i * 0.09) }));
  },
  wobble: () => [0, 1, 2, 3, 4].forEach((i) => sound.tone({ freq: i % 2 ? 420 : 520, dur: 0.07, type: "triangle", gain: 0.08, at: later(i * 0.08) })),
  gate: () => [0, 4, 7, 12].forEach((n, i) => sound.tone({ freq: midi(72 + n), dur: 0.2, type: "triangle", gain: 0.15, at: later(i * 0.09) })),
  done: (stars) => [0, 4, 7, 12, 16, 19, 24].slice(0, 2 + Math.ceil(stars / 2)).forEach((n, i) => sound.tone({ freq: midi(67 + n), dur: 0.3, type: "triangle", gain: 0.16, at: later(i * 0.12) })),
};
// The rotor and the engine: one humming voice whose pitch follows the bike.
const hum = {
  start(build) {
    const ctx = sound.unlock();
    this.stop();
    if (!ctx || build === "pogo") return;
    this.build = build;
    this.osc = ctx.createOscillator();
    this.osc.type = build === "heli" ? "triangle" : "sawtooth";
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 500;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.chop = ctx.createGain();
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = build === "heli" ? 13 : 0.01;
    this.depth = ctx.createGain();
    this.depth.gain.value = build === "heli" ? 0.5 : 0;
    this.lfo.connect(this.depth).connect(this.chop.gain);
    this.osc.connect(this.filter).connect(this.chop).connect(this.gain).connect(sound.fx);
    this.osc.start();
    this.lfo.start();
  },
  set(ride, hold) {
    if (!this.osc) return;
    const now = sound.ctx.currentTime,
      heli = this.build === "heli",
      pace = heli ? (hold ? 1 : 0.35) : clamp((ride.speed - 40) / 32, 0, 1);
    this.osc.frequency.setTargetAtTime(heli ? 74 + pace * 34 : 58 + pace * 70, now, 0.09);
    this.filter.frequency.setTargetAtTime(heli ? 520 + pace * 500 : 420 + pace * 1100, now, 0.1);
    this.lfo.frequency.setTargetAtTime(heli ? 11 + pace * 7 : 0.01, now, 0.1);
    this.gain.gain.setTargetAtTime(sound.muted ? 0 : heli ? 0.07 + pace * 0.04 : 0.04 + pace * 0.035, now, 0.1);
  },
  stop() {
    if (!this.osc) return;
    this.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.07);
    const voices = [this.osc, this.lfo];
    setTimeout(() => {
      for (const voice of voices)
        try {
          voice.stop();
        } catch {
          /* already stopped */
        }
    }, 400);
    this.osc = null;
  },
};
// A little tune that changes with what the bike is.
const CHORDS = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]]; // prettier-ignore
const PACE = { bench: 96, heli: 108, pogo: 116, moto: 138 };
let mood = "bench";
const music = new Sequencer(sound, PACE.bench, (step, at) => {
  const chord = CHORDS[Math.floor(step / 16) % 4],
    pos = step % 16,
    bus = sound.music;
  music.bpm = PACE[mood];
  if (mood === "bench") {
    if (pos % 4 === 0) sound.tone({ freq: midi([chord[2], chord[1] + 12, chord[2] + 12, chord[1] + 12][pos / 4]), dur: 0.3, type: "sine", gain: 0.035, at, bus });
    return;
  }
  const bass = mood === "moto" ? pos % 2 === 0 : mood === "pogo" ? pos % 4 === 0 : pos === 0 || pos === 6 || pos === 8 || pos === 14;
  if (bass) sound.tone({ freq: midi(chord[0] - (mood === "pogo" && pos % 8 === 4 ? -12 : 0) - (mood === "moto" ? 12 : 0)), dur: mood === "pogo" ? 0.1 : 0.18, type: mood === "moto" ? "sawtooth" : "triangle", gain: mood === "moto" ? 0.04 : 0.07, at, bus });
  if (pos % 2 === 0) sound.tone({ freq: midi([chord[2], chord[1] + 12, chord[2] + 12, chord[1] + 12][(pos / 2) % 4] + (mood === "heli" ? 12 : 0)), dur: mood === "pogo" ? 0.07 : 0.13, type: mood === "heli" ? "sine" : "triangle", gain: 0.04, at, bus });
  if (mood === "moto" && pos % 4 === 2) sound.noise({ dur: 0.03, gain: 0.03, freq: 6500, q: 0.6, at, bus });
});
function setMuted(muted) {
  sound.setMuted(muted);
  store.set("muted", muted ? "1" : "0");
  $("btn-sound").setAttribute("aria-pressed", String(!muted));
  $("btn-sound").textContent = muted ? "🔇" : "🔊";
  if (muted) hum.stop();
}
function wake() {
  if (!sound.unlock()) return;
  if (state !== "start") music.start();
}

// ---------- a run ----------
function showStart() {
  hum.stop();
  music.stop();
  attract = true;
  itself = false;
  game.classList.remove("demo", "bare");
  run = new Run();
  renderer.reset();
  setState("start");
}
function startRun(byItself = false) {
  wake();
  attract = false;
  itself = byItself;
  waiting = byItself && !!demo?.wait;
  record = null;
  tap = null;
  pressed = false;
  fingers.clear();
  keys.clear();
  run = new Run({ helper: byItself ? demo.helper : $("assist").checked });
  renderer.reset();
  shown = { score: -1, flow: 0, rides: "", spots: "" };
  mood = "bench";
  game.classList.toggle("demo", byItself);
  game.classList.toggle("bare", byItself && query.has("bare"));
  setState("play");
  if (sound.ready) music.start();
  say(t("sayBench"));
  canvas.focus?.();
}
/** What the rules say happened, turned into things to see and hear. */
function handle(e) {
  renderer.event(e, run);
  if (attract) return;
  const ride = run.ride;
  switch (e.type) {
    case "pick":
      sfx.pick();
      break;
    case "squeeze":
      say(t("sayGlue"));
      break;
    case "nope":
      sfx.nope();
      sfx.boing(0.5);
      break;
    case "silly":
      if (e.what === "bike") sfx.honk();
      else if (e.what === "duck") sfx.squeak();
      else if (e.what === "wheel") [0, 1, 2, 3, 4, 5].forEach((i) => sound.noise({ dur: 0.02, gain: 0.12, freq: 3200, q: 3, at: later(i * 0.06) }));
      else if (e.what === "tube") sfx.empty();
      else sfx.star(e.what === "done" ? 7 : 3);
      break;
    case "drip":
      sfx.drip(e.glue);
      break;
    case "perfect":
      sfx.perfect();
      break;
    case "stuck":
      sfx.stuck();
      break;
    case "glued":
      if (e.empty) sfx.empty();
      else sfx.tap();
      break;
    case "morph":
      sfx.morph(e.spot === "front");
      break;
    case "start":
      mood = e.build;
      hum.start(e.build);
      if (e.build === "pogo") sfx.boing(0.6);
      if (e.build === "moto") sfx.whoosh();
      say(t("sayRide")[SPOTS.indexOf(e.spot)]);
      break;
    case "star":
      sfx.star(ride.hits, e.kind);
      break;
    case "flow":
      sfx.flow(e.level);
      break;
    case "bonk":
      sfx.bonk();
      if (navigator.vibrate && !reduced.matches) navigator.vibrate(20);
      break;
    case "floor":
    case "stumble":
      sfx.thud(0.14);
      break;
    case "ceiling":
      sfx.thud(0.1);
      break;
    case "spring":
      sfx.spring(e.power);
      break;
    case "duck":
      sfx.squeak();
      sfx.spring(0.7);
      break;
    case "boing":
      if (e.kind === "drum") sfx.drum();
      else sfx.boing(0.5 + 0.4 * e.power);
      break;
    case "turbo":
    case "jump":
      sfx.whoosh();
      break;
    case "land":
      if (ride.build === "moto") sfx.thud();
      break;
    case "sputter":
      sfx.sputter();
      break;
    case "smash":
      sfx.smash(e);
      for (let i = 0; i < e.ducks; i++) sound.tone({ freq: 900 + i * 160, to: 1300, dur: 0.09, type: "square", gain: 0.06, at: later(0.1 + i * 0.09) });
      if (navigator.vibrate && !reduced.matches) navigator.vibrate(e.great ? 60 : 14);
      break;
    case "wobble":
      sfx.wobble();
      break;
    case "gate":
      hum.stop();
      sfx.gate();
      if (ride.spot !== "front") setTimeout(() => (sfx.boing(1), sfx.laugh()), 260);
      else setTimeout(() => sfx.whoosh(), 300);
      if (ride.spot !== "front") say(t("sayPop"));
      break;
    case "pop":
      hum.stop();
      sfx.boing(1);
      sfx.laugh();
      say(t("sayPop"));
      break;
    case "bench":
      mood = "bench";
      say(t("sayBench"));
      break;
    case "done":
      finish();
      break;
  }
}
function hud() {
  const ride = run.phase === "ride" ? run.ride : null,
    score = run.score + (ride ? ride.points : 0),
    flow = ride ? ride.flow : 1;
  if (score !== shown.score) $("score").textContent = formatInt((shown.score = score));
  if (flow !== shown.flow) {
    const chip = $("flow");
    chip.hidden = flow < 2;
    chip.textContent = `×${(shown.flow = flow)}`;
    chip.classList.remove("pop");
    void chip.offsetWidth;
    chip.classList.add("pop");
  }
  const rides = SPOTS.map((spot) => `${run.results[spot]?.rating ?? 0}${run.spot === spot && !run.results[spot] ? "n" : ""}`).join();
  if (rides !== shown.rides) {
    shown.rides = rides;
    for (const spot of SPOTS) {
      const li = $(`ride-${spot}`),
        rating = run.results[spot]?.rating ?? 0;
      li.classList.toggle("done", rating > 0);
      li.classList.toggle("now", run.spot === spot && !rating);
      [...li.children].forEach((star, i) => star.classList.toggle("on", i < rating));
    }
  }
  $("progress").style.transform = `scaleX(${(ride ? ride.progress : 0).toFixed(4)})`;
  // the buttons that lie over the glowing spots
  const open = run.phase === "bench" && !itself,
    spots = open ? renderer.spots(run) : null,
    key = open ? SPOTS.map((spot) => `${Math.round(spots[spot].x)},${Math.round(spots[spot].y)},${Math.round(spots[spot].r)}`).join() : "";
  if (key !== shown.spots) {
    shown.spots = key;
    $("spots").hidden = !open;
    if (open)
      for (const spot of SPOTS) {
        const style = $(`spot-${spot}`).style;
        style.left = `${spots[spot].x}px`;
        style.top = `${spots[spot].y}px`;
        style.width = style.height = `${spots[spot].r * 2}px`;
      }
  }
}
function showFinishText() {
  $("finish-title").textContent = t("fixed")[run.stars >= 9 ? 2 : run.stars >= 7 ? 1 : 0];
  for (const spot of SPOTS) {
    const rating = run.results[spot]?.rating ?? 0;
    [...$(`stars-${spot}`).children].forEach((star, i) => star.classList.toggle("off", i >= rating));
    $(`stars-${spot}`).setAttribute("aria-label", `${rating} / 3`);
  }
  $("final-score").textContent = formatInt(run.score);
  $("detail").textContent = t("detail")(run.collected, run.results.front?.smashed ?? 0);
  if (itself) $("save-status").textContent = t("itself");
}
function finish() {
  hum.stop();
  sfx.done(run.stars);
  const status = $("save-status");
  status.textContent = "";
  showFinishText();
  if (!itself) {
    // Every finished run is kept on this device and, on whatthe.ai, goes to the
    // rankings by itself, under the player's name.
    const mine = (record = makeRecord(run, player.recordName, runId()));
    rankings.finish(mine, {
      onStatus: (message, _state, result) => record === mine && (status.textContent = [result.improved ? t("best") : "", message].filter(Boolean).join(" ")),
    });
  }
  const ended = run;
  setTimeout(() => {
    if (run !== ended || attract) return;
    setState("finish");
    if (!itself) $("btn-again").focus();
  }, 900);
}

// ---------- one finger, or the space bar ----------
function press(e, what) {
  if (state !== "play" || itself) return;
  e.preventDefault();
  wake();
  fingers.add(e.pointerId);
  pressed = true;
  if (run.phase === "bench") tap = what ?? renderer.hit(e.clientX, e.clientY);
}
canvas.addEventListener("pointerdown", (e) => press(e));
for (const spot of SPOTS) {
  const button = $(`spot-${spot}`);
  button.addEventListener("pointerdown", (e) => press(e, spot));
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => fingers.delete(e.pointerId));
addEventListener("blur", () => (fingers.clear(), keys.clear()));
addEventListener("pointerdown", () => {
  wake();
  waiting = false;
});
const HOLD = [" ", "Enter", "ArrowUp", "w", "W"];
addEventListener("keydown", (e) => {
  waiting = false;
  if (e.target.closest?.("select, dialog") || state !== "play") return;
  if (e.key === "Escape") return showStart();
  if (itself) return;
  const number = "123".indexOf(e.key),
    focused = SPOTS.find((spot) => document.activeElement === $(`spot-${spot}`));
  if (!HOLD.includes(e.key) && number < 0) return;
  if (e.target.closest?.("button") && !focused) return; // the way out keeps its own keys
  e.preventDefault();
  if (e.repeat) return;
  wake();
  keys.add(e.key);
  pressed = true;
  if (run.phase === "bench") tap = number >= 0 ? SPOTS[number] : (focused ?? run.suggest);
});
addEventListener("keyup", (e) => keys.delete(e.key));

// ---------- buttons ----------
$("assist").checked = store.get("helper") !== "0";
$("assist").addEventListener("change", () => store.set("helper", $("assist").checked ? "1" : "0"));
$("btn-play").addEventListener("click", () => startRun());
$("btn-again").addEventListener("click", () => startRun(itself));
$("btn-home").addEventListener("click", showStart);
$("btn-quit").addEventListener("click", showStart);
// The panel is the site's own, the same in every game on whatthe.ai.
$("btn-ranks").addEventListener("click", () => rankings.open());
$("btn-sound").addEventListener("click", () => {
  setMuted(!sound.muted);
  if (!sound.muted) {
    wake();
    sfx.tap();
  }
});
$("btn-lang").addEventListener("click", () => {
  store.set("lang", (lang = lang === "de" ? "en" : "de"));
  applyLanguage();
});
nameButton = rankings.nameButton($("btn-name"));
// The best runs on the start card. Pressing the list opens the rankings.
bestRuns = rankings.shortlist($("shortlist"));

// ---------- the loop ----------
function pictures() {
  for (const build of Object.values(BUILDS)) for (const where of ["how", "pic"]) renderer.picture($(`${where}-${build}`), build);
}
function resize() {
  renderer.resize(innerWidth, innerHeight);
  shown.spots = "";
}
addEventListener("resize", resize);
resize();
let last = performance.now(),
  bank = 0,
  held = false;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (document.hidden) return requestAnimationFrame(frame);
  const still = (attract && reduced.matches) || (itself && waiting);
  bank = still ? 0 : bank + dt;
  while (bank >= STEP && !run.done) {
    bank -= STEP;
    const input = attract ? autoplay(run, DEMO_PLAN) : itself ? autoplay(run, demo.plan) : { hold: holding(), tap, press: pressed };
    tap = null;
    pressed = false;
    held = !!input.hold;
    run.update(STEP, input);
    for (const e of run.drainEvents()) handle(e);
  }
  if (run.done) {
    bank = 0;
    if (attract) {
      run = new Run();
      renderer.reset();
    }
  }
  if (state === "play") {
    hud();
    if (run.phase === "ride") hum.set(run.ride, held);
  }
  renderer.draw(run, dt, { ahead: bank, hold: held, hints: !attract && !itself, calm: reduced.matches });
  requestAnimationFrame(frame);
}

setMuted(store.get("muted") === "1");
document.title ||= t("title");
applyLanguage();
pictures();
document.fonts?.ready.then(pictures); // the gold letters need the page's font
if (demo) startRun(true);
else showStart();
requestAnimationFrame(frame);
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname))
  window.__glue = { get run() { return run; }, get state() { return state; }, renderer, startRun, showStart }; // prettier-ignore

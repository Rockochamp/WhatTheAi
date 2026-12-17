// Ari the Boxer — Claude Fable 5.2 edition. The page.
//
// The start screen with tonight's five, a bout from the first bell to the
// last toy, what is written over the ring while he boxes, the result, both
// languages, the sound, and a bout that boxes itself (?demo).
//
// The rules are in sim.js and are asked what time it is; the picture is
// stage.js and is told what happened; the sounds are sound.js.
import { clamp, prefs, runId } from "../../../js/fable/kit.js?v=2";
import { Bout, TOYS, PUNCH, toyOf } from "./sim.js?v=1";
import { rankings, rules, makeRecord, player, WORDS as NAMES } from "./records.js?v=1";
import { Sounds } from "./sound.js?v=2";
import { Stage, THREE } from "./stage.js?v=1";
import { makeToy, materials } from "./toys.js?v=1";

const $ = (id) => document.getElementById(id);
const store = prefs("ariBoxerFable.");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const query = new URLSearchParams(location.search);
/** A bout that boxes itself: ?demo, or ?demo=12 for that many punches a second. It is not saved. */
const demo = query.has("demo") ? { rate: clamp(Number(query.get("demo")) || 7, 1, 16) } : null;
const game = $("game");
const clock = () => performance.now() / 1000;
/**
 * What is due a moment from now is kept here and done by the frame that comes after it is due, not by a timer of
 * its own: a device that is busy drawing runs its timers late, and words would stand over the ring for seconds.
 */
const due = [];
const later = (seconds, what) => due.push({ at: clock() + seconds, what });

/* ------------------------------------------------------------------ words */

const WORDS = {
  en: {
    ranks: "Rankings",
    lede: "Five toys, two fists. Tap as fast as you can.",
    start: "Start the fight",
    spar: (toy) => `Box only: ${toy}`,
    how: "Tap left and right to punch. On a keyboard, Space or the arrow keys. A toy knocked out faster is worth more.",
    score: "Score",
    bonus: "Bonus",
    hits: "hits",
    fire: "Fire fists",
    burning: "Fists on fire!",
    round: (n, of) => `Round ${n} of ${of}`,
    roundBig: (n) => `Round ${n}`,
    practice: "Practice",
    fight: "Fight!",
    ko: "K.O.",
    launch: "Lift-off!",
    hint: "Tap! Left, right, left, right.",
    hintKeys: "Click, or press Space. Faster!",
    verdict: "All five knocked out",
    verdictOne: (toy) => `${toy} knocked out`,
    points: "points",
    seconds: (s) => `${s} s`,
    facts: (s, punches, best) => `${s} seconds of boxing, ${punches} punches, the longest combination ${best}.`,
    onlyPractice: "One toy alone is practice. A bout of all five goes to the rankings.",
    itself: "This bout boxed itself, so it is not saved.",
    again: "Again",
    home: "Start screen",
    loading: "Warming up…",
    noPicture: "Ari the Boxer needs a browser that can draw in 3D.",
    sound: ["Sound on", "Sound off"],
    quit: "Back to the start",
    otherLang: ["DE", "Sprache wechseln: Deutsch"],
    card: "Tonight’s five rounds",
    left: (toy, percent) => `${toy}: ${percent} percent left`,
    heat: (percent) => `Fire fists: ${percent} percent`,
    say: { arrive: (n, toy) => `Round ${n}: ${toy}.`, ko: (toy, points) => `${toy} knocked out. ${points} points.` },
  },
  de: {
    ranks: "Rangliste",
    lede: "Fünf Spielsachen, zwei Fäuste. Tippe, so schnell du kannst.",
    start: "Kampf starten",
    spar: (toy) => `Nur boxen: ${toy}`,
    how: "Tippe links und rechts, um zu boxen. Auf der Tastatur die Leertaste oder die Pfeiltasten. Je schneller ein Spielzeug k. o. geht, desto mehr zählt es.",
    score: "Punkte",
    bonus: "Bonus",
    hits: "Treffer",
    fire: "Feuerfäuste",
    burning: "Fäuste in Flammen!",
    round: (n, of) => `Runde ${n} von ${of}`,
    roundBig: (n) => `Runde ${n}`,
    practice: "Training",
    fight: "Box!",
    ko: "K.O.",
    launch: "Abflug!",
    hint: "Tippen! Links, rechts, links, rechts.",
    hintKeys: "Klicken oder Leertaste. Schneller!",
    verdict: "Alle fünf k. o.",
    verdictOne: (toy) => `${toy} k. o.`,
    points: "Punkte",
    seconds: (s) => `${s} s`,
    facts: (s, punches, best) => `${s} Sekunden geboxt, ${punches} Schläge, die längste Kombination ${best}.`,
    onlyPractice: "Ein einzelnes Spielzeug ist Training. In die Rangliste kommt ein Kampf gegen alle fünf.",
    itself: "Dieser Kampf hat sich selbst geboxt und wird nicht gespeichert.",
    again: "Nochmal",
    home: "Zum Start",
    loading: "Aufwärmen …",
    noPicture: "Ari the Boxer braucht einen Browser, der 3D zeichnen kann.",
    sound: ["Ton an", "Ton aus"],
    quit: "Zurück zum Start",
    otherLang: ["EN", "Switch language: English"],
    card: "Die fünf Runden von heute Abend",
    left: (toy, percent) => `${toy}: noch ${percent} Prozent`,
    heat: (percent) => `Feuerfäuste: ${percent} Prozent`,
    say: { arrive: (n, toy) => `Runde ${n}: ${toy}.`, ko: (toy, points) => `${toy} k. o. ${points} Punkte.` },
  },
};
let lang = store.get("lang") || ((navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en");
const t = () => WORDS[lang];
const toyName = (id) => NAMES[lang].toys[id];
const figure = (n) => Math.round(n).toLocaleString(lang === "de" ? "de-CH" : "en-US");
const tenths = (seconds) => seconds.toLocaleString(lang === "de" ? "de-CH" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
rules.lang = () => lang; // the rankings speak the page's language

/* ------------------------------------------------------------- the picture */

let stage = null;
try {
  stage = new Stage($("stage"), { quality: query.has("plain") ? 0 : 2 });
} catch (error) {
  console.error(error); // no 3D here: the page says so
}
/** What the toys are made of: one set for all of them. */
const kit = stage ? materials(THREE) : null;
const toy = (id) => makeToy(THREE, kit, id);
const sounds = new Sounds();
let muted = store.get("muted", "false") === "true";

let state = "start"; // start | bout | result
let bout = null;
let ranked = true; // a bout of all five that was boxed by hand
let lineup = TOYS;
let chosen = 0; // the toy on the lift while the start screen is up
let untouched = true; // nobody has picked a toy yet, so they take turns
let shown = 0; // the points on the screen, which run after the real ones
let lastCounted = -1e9;
let slow = { until: 0 };
let id = "";
let nameButton = null,
  best = null;
let itself = null; // the stand-in boxer of a bout that boxes itself

const wide = () => innerWidth >= 700 && innerWidth >= innerHeight;
/** Where the picture sits for what is on the screen. */
function settle(now = false) {
  if (!stage) return;
  if (state === "bout") stage.sitAt(0, wide() ? -0.04 : -0.015, wide() ? 0.94 : 0.97, now);
  else if (state === "result") wide() ? stage.sitAt(0.2, 0.02, 0.92, now) : stage.sitAt(0, 0.33, 0.62, now);
  else wide() ? stage.sitAt(0.2, 0, 0.94, now) : stage.sitAt(0.02, 0.1, 0.84, now);
}

/* ------------------------------------------------------------------ writing */

function write() {
  const w = t();
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = w[el.dataset.t];
  $("btn-lang").textContent = w.otherLang[0];
  $("btn-lang").setAttribute("aria-label", w.otherLang[1]);
  $("btn-quit").setAttribute("aria-label", w.quit);
  $("card").setAttribute("aria-label", w.card);
  $("btn-sound").setAttribute("aria-label", w.sound[muted ? 1 : 0]);
  drawCard();
  nameButton?.refresh();
  best?.refresh();
  if (state === "bout") writeRound();
  if (state === "result") writeResult();
}

/** Tonight's five, as buttons: pressing one puts that toy on the lift to look at. */
function drawCard() {
  const card = $("card");
  card.replaceChildren(
    ...TOYS.map((toy, i) => {
      const li = document.createElement("li"), button = document.createElement("button"), n = document.createElement("b"), name = document.createElement("span");
      button.type = "button";
      button.setAttribute("aria-pressed", String(i === chosen));
      n.textContent = String(i + 1);
      name.textContent = toyName(toy.id);
      button.append(n, name);
      button.addEventListener("click", () => {
        untouched = false;
        sounds.unlock();
        sounds.press();
        choose(i);
      });
      li.append(button);
      return li;
    }),
  );
  $("btn-spar").textContent = t().spar(toyName(TOYS[chosen].id));
}

function choose(i) {
  chosen = i;
  [...$("card").querySelectorAll("button")].forEach((button, k) => button.setAttribute("aria-pressed", String(k === i)));
  $("btn-spar").textContent = t().spar(toyName(TOYS[i].id));
  if (stage && state === "start") stage.enter(toy(TOYS[i].id));
}

/** Words stamped across the ring. They stay for `stay` seconds. */
let bannerUntil = 0,
  hintUntil = 0;
function banner(big, small = "", { red = false, stay = 1.1 } = {}) {
  const el = $("banner");
  $("banner-big").textContent = big;
  $("banner-small").textContent = small;
  el.classList.toggle("red", red);
  el.hidden = false;
  el.classList.remove("stamp");
  void el.offsetWidth;
  el.classList.add("stamp");
  bannerUntil = clock() + stay;
}

function writeRound() {
  const toy = bout?.toy;
  if (!toy) return;
  $("toy-name").textContent = toyName(toy.id);
  $("round").textContent = lineup.length > 1 ? t().round(bout.round + 1, lineup.length) : t().practice;
}

/* -------------------------------------------------------------------- a bout */

function setState(next) {
  state = next;
  game.dataset.state = next;
  $("start").hidden = next !== "start";
  $("result").hidden = next !== "result";
  $("hud").hidden = $("corner").hidden = next !== "bout";
  $("btn-quit").hidden = next === "start";
  if (next !== "bout") $("banner").hidden = $("hint").hidden = true;
  settle();
}

function toStart() {
  bout = null;
  itself = null;
  setState("start");
  if (!stage) return;
  stage.setPower(false);
  stage.fx.sweep();
  stage.ari.setMood("guard");
  stage.ari.bounce = 0.55;
  stage.enter(toy(TOYS[chosen].id));
  sounds.play("title", { key: 52 });
  sounds.hall(0.35);
  best?.refresh();
}

/** The first bell is on its way. `toys` is who he boxes; anything but all five is practice. */
function begin(toys = TOYS, byItself = false) {
  if (!stage) return;
  sounds.unlock();
  lineup = toys;
  ranked = toys === TOYS && !byItself;
  itself = byItself ? { next: 0, side: 1 } : null;
  bout = new Bout(toys);
  id = runId();
  shown = 0;
  lastCounted = -1e9;
  $("score").textContent = "0";
  $("combo").hidden = true;
  $("corner").classList.remove("burning");
  $("heat-word").textContent = t().fire;
  setState("bout");
  stage.setPower(false);
  stage.ari.bounce = 1;
  sounds.hall(1);
  happen(bout.start(clock()));
}

/** What the rules say happened, shown and made heard. */
function happen(events) {
  for (const event of events) {
    if (event.type === "arrive") arrive(event);
    else if (event.type === "bell") bell();
    else if (event.type === "cool") cool();
    else if (event.type === "over") over();
  }
}

const keyOf = (round) => 52 + Math.min(round, 4);

function arrive({ round, toy: who }) {
  const w = t();
  stage.ari.setMood("guard");
  stage.enter(toy(who));
  writeRound();
  $("health").style.transform = "scaleX(1)";
  $("health-bar").classList.remove("low");
  banner(lineup.length > 1 ? w.roundBig(round + 1) : w.practice, toyName(who), { stay: 1.5 });
  $("say").textContent = w.say.arrive(round + 1, toyName(who));
  sounds.round(keyOf(round));
  sounds.drop();
  sounds.play("fight", { key: keyOf(round), bpm: 152 + round * 4, level: 0 });
}

function bell() {
  banner(t().fight, "", { stay: 0.7 });
  sounds.bell(1);
  sounds.play("fight", { key: keyOf(bout.round), bpm: 152 + bout.round * 4, level: bout.burn > 0 ? 2 : 1 });
  if (bout.round === 0 && !itself) {
    const hint = $("hint");
    hint.textContent = matchMedia("(pointer: coarse)").matches ? t().hint : t().hintKeys;
    hint.hidden = false;
    hintUntil = clock() + 3.6;
  }
}

function cool() {
  stage.setPower(false);
  sounds.cool();
  $("corner").classList.remove("burning");
  $("heat-word").textContent = t().fire;
  if (bout?.phase === "fight") sounds.play("fight", { key: keyOf(bout.round), bpm: 152 + bout.round * 4, level: 1 });
}

/**
 * A tap. `side` is -1 for his left fist, 1 for his right, 0 for whichever
 * did not throw the last. On the start screen and between rounds he boxes
 * the air.
 */
function punch(side) {
  if (!stage || state === "result") return;
  sounds.unlock();
  if (state === "start") {
    stage.strike(side || (Math.random() < 0.5 ? -1 : 1), 1, { air: true });
    sounds.swish();
    return;
  }
  const now = clock(), r = bout.punch(now, side);
  happen(r.events.filter((event) => event.type !== "stage" && event.type !== "ko" && event.type !== "fire"));
  if (!r.thrown) return;
  sounds.swish(r.side, r.burning);
  if (!r.counted) return stage.strike(r.side, 1, { air: true });
  lastCounted = now;
  $("hint").hidden = true;
  for (const event of r.events) {
    if (event.type !== "fire") continue;
    stage.setPower(true);
    sounds.fire();
    $("corner").classList.add("burning");
    $("heat-word").textContent = t().burning;
    sounds.play("fight", { key: keyOf(bout.round), bpm: 152 + bout.round * 4, level: 2 });
  }
  // what a punch does to the toy shows when the fist gets there, a moment later
  const after = r.events.filter((event) => event.type === "stage" || event.type === "ko"), combo = r.combo, kind = stage.toy?.sound, mine = bout;
  stage.strike(r.side, r.burning ? 1.6 : 1, {
    then: () => {
      if (bout !== mine || state !== "bout") return; // the bout was left while the fist was on its way
      for (const event of after) {
        if (event.type === "stage") {
          stage.worsen(event.stage);
          sounds.worse(event.stage, kind);
        } else knockOut(event);
      }
    },
  });
  if (combo >= 3) {
    const el = $("combo");
    $("combo-count").textContent = String(combo);
    el.hidden = false;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
    if (combo % 10 === 0) sounds.combo(combo);
  }
}

let last = null; // what the toy that just went was worth
function knockOut(event) {
  last = event;
  if (stage.toy?.ending === "launch") banner(t().launch, "", { stay: 1.2 });
  stage.knockOut();
  $("health").style.transform = "scaleX(0)";
  $("combo").hidden = true;
}

function boomed(size) {
  // the toy is gone: the picture holds its breath for a moment, and the hall goes wild
  sounds.boom(size);
  sounds.knockout(keyOf(bout?.round ?? 0));
  if (!reduced.matches) {
    slow = { until: clock() + 0.42 };
    const glare = $("glare");
    glare.classList.remove("go");
    void glare.offsetWidth;
    glare.classList.add("go");
  }
  navigator.vibrate?.(reduced.matches ? 0 : [60, 30, 90]);
  if (!last || state !== "bout") return;
  banner(t().ko, `+${figure(last.points)}`, { red: true, stay: 1.7 });
  $("say").textContent = t().say.ko(toyName(last.toy), figure(last.points));
  stage.ari.setMood("brace");
  const final = last.last;
  later(0.52, () => {
    if (state !== "bout") return;
    stage.ari.setMood(final ? "cheer" : "flex");
    if (final) stage.ari.hop(1);
  });
  last = null;
}

function over() {
  const result = bout.result(), mine = id, status = $("save-status");
  setState("result");
  stage.setPower(false);
  stage.ari.setMood("cheer");
  stage.ari.hop(1.2);
  stage.cheer = 1;
  sounds.play(null);
  sounds.fanfare(keyOf(lineup.length - 1));
  sounds.cheer(1, 4.5);
  later(2.6, () => state === "result" && sounds.play("title", { key: 52 }));
  writeResult();
  if (itself) status.textContent = t().itself;
  else if (!ranked) status.textContent = t().onlyPractice;
  else {
    status.textContent = "";
    // Kept on this device and, on whatthe.ai, sent to the rankings.
    rankings.finish(makeRecord(result, player.recordName, id), { onStatus: (message) => mine === id && (status.textContent = message) });
  }
  if (itself) later(5, () => state === "result" && itself && begin(TOYS, true));
  else $("btn-again").focus({ preventScroll: true });
}

function writeResult() {
  if (!bout) return;
  const w = t(), result = bout.result();
  $("verdict").textContent = lineup.length > 1 ? w.verdict : w.verdictOne(toyName(lineup[0].id));
  $("final").textContent = figure(result.score);
  $("rounds").replaceChildren(
    ...bout.results.map((r, i) => {
      const row = document.createElement("tr");
      for (const [tag, text] of [["th", String(i + 1)], ["td", toyName(r.id)], ["td", w.seconds(tenths(r.time))], ["td", `+${figure(r.points)}`]]) {
        const cell = document.createElement(tag);
        if (tag === "th") cell.scope = "row";
        cell.textContent = text;
        row.append(cell);
      }
      return row;
    }),
  );
  $("facts").textContent = w.facts(tenths(result.time), figure(result.punches), result.best);
  if (itself) $("save-status").textContent = w.itself;
  else if (!ranked) $("save-status").textContent = w.onlyPractice;
}

/* --------------------------------------------------------------- the sounds */

if (stage) {
  stage.on.land = (info) => sounds.hit({ ...info, combo: bout?.combo ?? 0 });
  stage.on.shed = (kind, heavy, blown) => sounds.shed(kind, heavy, blown);
  stage.on.clatter = (kind, hard, heavy) => sounds.clatter(kind, hard, heavy);
  stage.on.thud = (toy) => sounds.thud(toy.sound);
  stage.on.boom = (size) => boomed(size);
  stage.on.launch = () => sounds.launch();
  stage.on.crackle = () => sounds.crackle();
}

function setMuted(value, byUser = true) {
  muted = value;
  store.set("muted", value);
  sounds.setMuted(value);
  if (!value && byUser) {
    sounds.unlock();
    sounds.setMuted(false);
  }
  $("btn-sound").setAttribute("aria-pressed", String(!value));
  $("btn-sound").setAttribute("aria-label", t().sound[value ? 1 : 0]);
}

/* ------------------------------------------------------------------ fingers */

const isControl = (target) => !!target.closest?.("button, a, input, whattheai-sign, whattheai-shortlist, whattheai-rankings, .bill, .result");
game.addEventListener("pointerdown", (e) => {
  if (isControl(e.target)) return;
  if (state === "result") return;
  e.preventDefault();
  // a finger says which fist by where it lands; a mouse button is simply the next fist
  punch(e.pointerType === "mouse" ? 0 : e.clientX < innerWidth / 2 ? -1 : 1);
});
game.addEventListener("contextmenu", (e) => state === "bout" && e.preventDefault());
const KEYS = { Space: 0, Enter: 0, ArrowLeft: -1, KeyA: -1, KeyF: -1, ArrowRight: 1, KeyD: 1, KeyJ: 1, ArrowUp: 0, ArrowDown: 0 };
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Escape" && state !== "start") return toStart();
  if (state !== "bout" || !(e.code in KEYS) || e.target.closest?.("button, a, input")) return;
  e.preventDefault();
  punch(KEYS[e.code]);
});

$("btn-start").addEventListener("click", () => {
  sounds.unlock();
  sounds.press();
  begin(TOYS);
});
$("btn-spar").addEventListener("click", () => {
  sounds.unlock();
  sounds.press();
  begin([toyOf(TOYS[chosen].id)]);
});
$("btn-again").addEventListener("click", () => begin(lineup));
$("btn-home").addEventListener("click", toStart);
$("btn-quit").addEventListener("click", toStart);
$("btn-sound").addEventListener("click", () => setMuted(!muted));
$("btn-lang").addEventListener("click", () => {
  lang = lang === "de" ? "en" : "de";
  store.set("lang", lang);
  write();
});
// The rankings panel is the site's own, the same in every game on whatthe.ai.
$("btn-ranks").addEventListener("click", () => rankings.open());
$("btn-result-ranks").addEventListener("click", () => rankings.open());
nameButton = rankings.nameButton($("btn-name"));
// The best bouts on the start screen. Pressing the list opens the rankings.
best = rankings.shortlist($("shortlist"));

document.addEventListener("visibilitychange", () => {
  // a hidden tab cannot keep time: the bout is called off instead of losing its bonus while nobody looks
  if (document.hidden) {
    sounds.sound.suspend();
    if (state === "bout" && !itself) toStart();
  } else if (!muted) sounds.unlock();
});

/* -------------------------------------------------------------------- frames */

function resize() {
  if (!stage) return;
  const density = Math.min(window.devicePixelRatio || 1, sharp);
  stage.resize(innerWidth, innerHeight, density);
  settle(true);
}
let sharp = 2; // the most pixels to a pixel; fewer on a device that cannot keep up
addEventListener("resize", resize);

let before = performance.now(), slowFrames = 0, frames = 0, sinceTurn = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const whole = Math.max(0, (ms - before) / 1000), real = Math.min(0.05, whole), now = clock();
  before = ms;
  if (document.hidden) return;
  for (let i = due.length - 1; i >= 0; i--) if (now >= due[i].at) due.splice(i, 1)[0].what();
  if (bannerUntil && now >= bannerUntil) {
    bannerUntil = 0;
    $("banner").hidden = true;
  }
  if (hintUntil && now >= hintUntil) {
    hintUntil = 0;
    $("hint").hidden = true;
  }
  sounds.tick();

  if (state === "bout" && bout) {
    if (itself && bout.phase === "fight" && now >= itself.next) {
      itself.next = now + 1 / demo.rate;
      punch((itself.side = -itself.side));
    }
    happen(bout.tick(now));
    if (state === "bout") {
      // what is written over the ring
      const left = bout.phase === "fight" ? bout.left : bout.phase === "arrive" ? 1 : 0;
      $("health").style.transform = `scaleX(${left.toFixed(3)})`;
      $("health-bar").classList.toggle("low", left < 0.3 && bout.phase === "fight");
      $("health-bar").setAttribute("aria-label", t().left(toyName(bout.toy.id), Math.round(left * 100)));
      $("bonus").textContent = figure(bout.bonus(now));
      if (shown !== bout.score) {
        const step = Math.max(7, Math.ceil((bout.score - shown) * real * 5));
        shown = Math.min(bout.score, shown + step);
        $("score").textContent = figure(shown);
        if (frames % 3 === 0) sounds.tally(shown / Math.max(1, bout.score));
      }
      $("heat").style.transform = `scaleX(${bout.heat.toFixed(3)})`;
      $("heat-bar").setAttribute("aria-label", t().heat(Math.round(bout.heat * 100)));
      if (now - lastCounted > PUNCH.keep) $("combo").hidden = true;
    }
  } else if (state === "start" && stage && untouched && !demo) {
    // nobody has picked one: the five take turns on the lift
    sinceTurn += real;
    if (sinceTurn > 6.5) {
      sinceTurn = 0;
      choose((chosen + 1) % TOYS.length);
    }
  }

  if (!stage) return;
  // The picture keeps the rules' time: where a frame took long, it is moved on in several small steps
  // instead of one long one, so that nothing in it falls behind the clock. The moment a toy goes is shown slowly.
  const pace = now < slow.until ? 0.28 : 1;
  stage.calm = reduced.matches;
  for (let rest = Math.min(0.25, whole) * pace; rest > 1e-5; rest -= 1 / 30) stage.update(Math.min(rest, 1 / 30));
  stage.render();

  // a device that cannot keep up gets fewer pixels first, then less to draw
  frames++;
  if (real > 0.034) slowFrames++;
  if (frames >= 90) {
    if (slowFrames > 45) {
      if (sharp > 1) {
        sharp = Math.max(1, sharp - 0.5);
        resize();
      } else stage.simpler();
    }
    frames = slowFrames = 0;
  }
}

/* --------------------------------------------------------------------- begin */

$("wait").hidden = !!stage;
if (!stage) {
  $("wait").hidden = false;
  $("wait").dataset.t = "noPicture";
}
setMuted(muted, false);
write();
resize();
toStart();
settle(true);
requestAnimationFrame(frame);
if (demo && stage) begin(TOYS, true);

if (/^(localhost|127\.0\.0\.1|whattheai\.local)$/.test(location.hostname))
  window.__ari = { stage, sounds, begin, punch, toStart, get bout() { return bout; }, get state() { return state; } }; // prettier-ignore

import { DragSteering } from "./controls.js";
import { Soundtrack } from "./music.js";
import {
  Flight,
  PHASE_COOLDOWN,
  ASTEROIDS_PER_LEVEL,
  SECTORS,
  clamp,
} from "./engine.js";
import { Renderer } from "./renderer.js";
import {
  readSessionRecords,
  addSessionRecord,
  rankings,
  player,
  bindNameField,
} from "./records.js?v=10";
const $ = (id) => document.getElementById(id),
  canvas = $("space"),
  stage = $("stage");
const storage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};
const tabStorage = {
  getItem: (key) => sessionStorage.getItem(key),
  setItem: (key, value) => sessionStorage.setItem(key, value),
};
const pref = (key, fallback) => {
  try {
    return storage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const setPref = (key, value) => {
  try {
    storage.setItem(key, value);
  } catch {
    /* Session play remains available. */
  }
};
const scoreText = (value) => Math.floor(value).toLocaleString("en-US");
const timeText = (value) =>
  `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
let flight = new Flight(),
  rounds = readSessionRecords(tabStorage);
let runId = "",
  generation = 0,
  roundNumber = rounds.reduce((max, record) => Math.max(max, record.round), 0);
const keys = new Set(),
  steering = new DragSteering();
let lastTime = 0,
  clock = 0,
  accumulator = 0,
  hudTime = 0,
  endAt = 0,
  messageUntil = 0;
const renderer = new Renderer(canvas),
  motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
let reduced =
  pref("cosmic_dodge_grok_reduce_motion", String(motionQuery.matches)) === "true";
let sound = pref("cosmic_dodge_grok_sound", "true") === "true",
  audioContext,
  music;
let musicVolume = clamp(
  Number(pref("cosmic_dodge_grok_music_volume", "0.65")) || 0,
  0,
  1,
);
function activateAudio() {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!audioContext && Audio) {
      audioContext = new Audio();
      music = new Soundtrack(audioContext, musicVolume);
    }
    if (flight.status === "playing") music?.start();
    audioContext?.resume().catch(() => {});
  } catch {
    /* Optional audio. */
  }
}
function tone(
  frequency,
  duration = 0.12,
  shape = "sine",
  volume = 0.03,
  end = frequency,
  delay = 0,
) {
  if (!sound || !audioContext || audioContext.state !== "running") return;
  const oscillator = audioContext.createOscillator(),
    gain = audioContext.createGain(),
    at = audioContext.currentTime + delay;
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.frequency.exponentialRampToValueAtTime(
    Math.max(20, end),
    at + duration,
  );
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.02);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}
function soundUI() {
  $("sound-button").setAttribute("aria-pressed", String(sound));
  $("sound-button").setAttribute(
    "aria-label",
    sound ? "Turn sound off" : "Turn sound on",
  );
  $("sound-button").innerHTML = sound
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4ZM15 8q5 4 0 8m3-11q8 7 0 14"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4ZM16 9l5 6m0-6-5 6"/></svg>';
}
function motionUI() {
  $("motion-button").textContent = `Reduce effects: ${reduced ? "on" : "off"}`;
  $("motion-button").setAttribute("aria-pressed", String(reduced));
}
// The start screen quotes the best run on this device; the full lists are in
// the site's rankings panel.
function showBest() {
  const best = rankings.device()[0];
  $("personal-best").textContent = best ? `LEVEL ${best.level}` : "—";
  $("personal-best-caption").textContent = best
    ? `${best.playerName} · ${timeText(best.elapsed)} in flight`
    : "Your next great run starts here.";
}
function view(name) {
  stage.dataset.state = flight.status;
  $("overlay").hidden = !name;
  for (const id of ["start", "pause", "result"])
    $(`${id}-content`).hidden = id !== name;
  $("world-caption").hidden = name !== "start";
  $("hud").hidden = flight.status === "ready";
  $("play-controls").hidden = flight.status !== "playing";
  if (name) $("flight-message").textContent = "";
  updateHUD();
}
function releaseSteering() {
  const pointerId = steering.pointer?.id;
  steering.clear();
  if (pointerId !== undefined && canvas.hasPointerCapture(pointerId))
    canvas.releasePointerCapture(pointerId);
}
function clearInput() {
  keys.clear();
  releaseSteering();
}
function message(text, duration = 2.2, warning = false) {
  $("flight-message").textContent = text;
  $("flight-message").classList.toggle("warning", warning);
  messageUntil = clock + duration;
}
function startFlight() {
  clearInput();
  generation++;
  roundNumber++;
  const seed = new Uint32Array(1);
  crypto.getRandomValues(seed);
  flight = new Flight({ width: renderer.w, height: renderer.h, seed: seed[0] });
  runId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${seed[0]}`;
  renderer.reset();
  accumulator = 0;
  endAt = 0;
  music?.stop();
  if (music) music.index = 0;
  lastTime = 0;
  flight.start();
  view(null);
  canvas.focus({ preventScroll: true });
  activateAudio();
  tone(160, 0.4, "triangle", 0.045, 650);
  tone(330, 0.5, "sine", 0.025, 990, 0.12);
  message("LEVEL 1 · TEN ROCKS. THEN IT GETS HONEST.", 2.8);
}
function pauseFlight() {
  if (flight.status !== "playing") return;
  flight.pause();
  music?.stop();
  clearInput();
  accumulator = 0;
  view("pause");
  $("resume-button").focus({ preventScroll: true });
}
function resumeFlight() {
  if (flight.status !== "paused") return;
  flight.resume();
  clearInput();
  accumulator = 0;
  lastTime = 0;
  activateAudio();
  view(null);
  canvas.focus({ preventScroll: true });
}
function hangar() {
  music?.stop();
  generation++;
  clearInput();
  flight = new Flight({ width: renderer.w, height: renderer.h });
  renderer.reset();
  accumulator = 0;
  endAt = 0;
  view("start");
  showBest();
  $("launch-form").querySelector("button").focus({ preventScroll: true });
}
function phase() {
  if (flight.phase()) {
    activateAudio();
    handleEvents();
    updateHUD();
  }
}
function finishFlight(showResults = true) {
  clearInput();
  accumulator = 0;
  endAt = 0;
  const token = generation;
  const record = {
    id: runId,
    round: roundNumber,
    playerName: player.recordName,
    score: flight.score,
    elapsed: Number(flight.elapsed.toFixed(2)),
    level: flight.level,
    distance: flight.distance,
    nearMisses: flight.nearMisses,
    starlight: flight.starlight,
    style: flight.bonus,
    ruleset: 1,
  };
  const previousBest = rankings.device()[0]?.score ?? -1;
  rounds = addSessionRecord(rounds, record, tabStorage);
  const sessionPlace = rounds.findIndex((entry) => entry.id === record.id) + 1;
  $("round-summary").textContent =
    `Round ${record.round} · #${sessionPlace} of ${rounds.length} this session`;
  $("result-kicker").textContent =
    record.score > previousBest ? "NEW PERSONAL BEST" : "SIGNAL LOST";
  $("result-title").textContent =
    record.score > previousBest ? "That’s a cleaner signal." : "The rocks are still out there.";
  $("final-score").textContent = record.level;
  $("final-time").textContent = timeText(record.elapsed);
  $("final-near").textContent = record.nearMisses;
  $("final-stars").textContent = record.score;
  if (showResults) {
    view("result");
    $("restart-button").focus({ preventScroll: true });
  }
  // Kept on this device and, on whatthe.ai, sent to the rankings.
  rankings.finish(record, {
    onStatus: (message) =>
      token === generation && ($("save-status").textContent = message),
  });
  showBest();
}
function updateHUD() {
  $("score").textContent = String(flight.level).padStart(2, "0");
  $("sector").textContent =
    `${flight.levelProgress} / ${ASTEROIDS_PER_LEVEL} TO LEVEL ${flight.level + 1}`;
  $("sector-name").textContent =
    SECTORS[Math.min(SECTORS.length - 1, Math.floor((flight.level - 1) / 10))];
  $("sector-fill").style.transform =
    `scaleX(${flight.levelProgress / ASTEROIDS_PER_LEVEL})`;
  $("combo").textContent = `${flight.combo}×`;
  $("combo-fill").style.transform = `scaleX(${flight.comboLeft / 5})`;
  $("combo-description").textContent = `STYLE ${scoreText(flight.bonus)}`;
  Array.from($("hull").children).forEach((part, i) =>
    part.classList.toggle("lost", i >= flight.hp - 1),
  );
  $("hull").setAttribute(
    "aria-label",
    flight.hp > 1 ? "Shield ready" : "No shield. One impact ends the run.",
  );
  $("shield-label").textContent = flight.hp > 1 ? "PROTECTED" : "ONE LIFE";
  $("timer").textContent = timeText(flight.elapsed);
  $("phase-label").textContent =
    flight.phaseLeft > 0
      ? "ACTIVE"
      : flight.cooldown > 0
        ? `${flight.cooldown.toFixed(1)}s`
        : "BURST";
  $("phase-button").disabled =
    flight.status !== "playing" || flight.cooldown > 0;
  $("phase-button").classList.toggle("active", flight.phaseLeft > 0);
  $("charge-ring").style.strokeDashoffset = String(
    (226.2 * flight.cooldown) / PHASE_COOLDOWN,
  );
  $("steering-hint").style.opacity = flight.elapsed < 9 ? "1" : "0";
}
function handleEvents() {
  for (const e of flight.drainEvents()) {
    renderer.event(e, reduced);
    switch (e.type) {
      case "star":
        tone(650 + flight.combo * 100, 0.15, "sine", 0.023, 1400);
        break;
      case "repair":
        tone(400, 0.2, "sine", 0.035, 850);
        tone(800, 0.25, "sine", 0.02, 1200, 0.1);
        break;
      case "near":
        tone(430 + e.combo * 90, 0.16, "triangle", 0.025, 950);
        break;
      case "slingshot":
        tone(220, 0.22, "sine", 0.03, 880);
        tone(660, 0.28, "triangle", 0.02, 1320, 0.08);
        message("SLINGSHOT · BURST RECHARGED", 1.6);
        break;
      case "well":
        tone(55, 0.4, "sine", 0.02, 28);
        message("GRAVITY WELL · SKIM, DON'T FALL", 2.2, true);
        break;
      case "hit":
        tone(90, 0.24, "sawtooth", 0.025, 25);
        if (flight.hp === 1) message("SHIELD GONE · ONE HIT LEFT", 1.8, true);
        break;
      case "shatter":
        tone(180, 0.12, "triangle", 0.016, 50);
        break;
      case "phase":
        tone(80, 0.5, "sawtooth", 0.018, 500);
        tone(500, 0.35, "sine", 0.025, 1800);
        break;
      case "level":
        message(
          `LEVEL ${e.level}${e.level >= 30 ? " · NO MORE METAPHORS" : " · FASTER. CLOSER. TRUE."}`,
          2.5,
        );
        tone(300, 0.5, "sine", 0.025, 600);
        break;
      case "warning":
        message(e.text, 1.5, true);
        tone(280, 0.16, "square", 0.008);
        break;
      case "over":
        music?.stop();
        clearInput();
        $("play-controls").hidden = true;
        stage.dataset.state = "over";
        endAt = clock + 0.75;
        tone(120, 0.65, "triangle", 0.04, 30);
        renderer.burst(
          flight.player.x,
          flight.player.y,
          "#f3ece0",
          reduced ? 10 : 65,
          1.8,
        );
        break;
    }
  }
}
function resize() {
  const rect = stage.getBoundingClientRect();
  if (rect.width < 100 || rect.height < 100) return;
  const changed = renderer.w && Math.abs(rect.width - renderer.w) > 100;
  if (changed && flight.status === "playing") pauseFlight();
  const w = rect.width,
    h = rect.height;
  renderer.resize(w, h, Math.min(devicePixelRatio || 1, 1.75));
  flight.resize(w, h);
  clearInput();
  updateHUD();
}
function frame(timestamp) {
  const dt = Math.min(
    0.075,
    Math.max(0, (timestamp - (lastTime || timestamp)) / 1000),
  );
  lastTime = timestamp;
  if (!document.hidden && flight.status !== "paused") clock += dt;
  if (flight.status === "playing") {
    accumulator += dt;
    const axis =
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    const vertical =
      Number(keys.has("ArrowDown") || keys.has("KeyS")) -
      Number(keys.has("ArrowUp") || keys.has("KeyW"));
    while (accumulator >= 1 / 120 && flight.status === "playing") {
      flight.update(1 / 120, { axis, vertical, target: steering.target });
      accumulator -= 1 / 120;
    }
    handleEvents();
    if (music) music.level = flight.level;
  }
  if (endAt && clock >= endAt) finishFlight();
  if (clock > messageUntil) $("flight-message").textContent = "";
  hudTime += dt;
  if (hudTime > 0.06) {
    updateHUD();
    hudTime = 0;
  }
  if (!document.hidden) renderer.draw(flight, clock, dt, reduced);
  requestAnimationFrame(frame);
}
// The nickname is the player's name on the whole site, not only here.
const nickname = bindNameField($("pilot-name"), { error: $("name-error") });
$("launch-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!nickname.commit()) return;
  startFlight();
});
$("restart-button").addEventListener("click", startFlight);
$("menu-button").addEventListener("click", hangar);
$("pause-button").addEventListener("click", pauseFlight);
$("resume-button").addEventListener("click", resumeFlight);
$("quit-button").addEventListener("click", () => {
  flight.status = "over";
  finishFlight(false);
  hangar();
});
$("phase-button").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  phase();
});
$("phase-button").addEventListener("click", (event) => {
  if (event.detail === 0) phase();
});
function openDialog(id) {
  pauseFlight();
  $(id).showModal();
}
// The rankings panel is the site's own, the same in every game on whatthe.ai.
// It has the same two lists in every game; data-ranking="device" (the personal best) opens it on
// everyone's list, where the player's own results are marked.
function openRankings(scope) {
  pauseFlight();
  rankings.open({ scope });
}
$("records-button").addEventListener("click", () => openRankings());
document
  .querySelectorAll("[data-ranking]")
  .forEach((button) =>
    button.addEventListener("click", () =>
      openRankings(button.dataset.ranking),
    ),
  );
// The best flights on the start screen. Pressing the list opens the same panel.
rankings.shortlist($("shortlist"));
$("help-button").addEventListener("click", () => openDialog("help-dialog"));
document
  .querySelectorAll(".close-dialog")
  .forEach((button) =>
    button.addEventListener("click", () => button.closest("dialog").close()),
  );
document.querySelectorAll("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    }
  }),
);
$("sound-button").addEventListener("click", () => {
  sound = !sound;
  setPref("cosmic_dodge_grok_sound", String(sound));
  soundUI();
  if (sound) {
    activateAudio();
    tone(660, 0.12);
  } else {
    music?.stop();
    audioContext?.suspend().catch(() => {});
  }
});
$("music-volume").value = String(Math.round(musicVolume * 100));
$("music-volume").addEventListener("input", (event) => {
  musicVolume = Number(event.target.value) / 100;
  setPref("cosmic_dodge_grok_music_volume", String(musicVolume));
  music?.setVolume(musicVolume);
});
$("motion-button").addEventListener("click", () => {
  reduced = !reduced;
  setPref("cosmic_dodge_grok_reduce_motion", String(reduced));
  motionUI();
});
motionQuery.addEventListener("change", (event) => {
  reduced = event.matches;
  motionUI();
});
$("fullscreen-button").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $("arcade").requestFullscreen();
  } catch {
    message("Fullscreen is unavailable in this browser.", 3);
  }
});
if (!document.fullscreenEnabled) $("fullscreen-button").hidden = true;
document.addEventListener("fullscreenchange", () => {
  $("fullscreen-button").setAttribute(
    "aria-label",
    document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen",
  );
  resize();
});
window.addEventListener("keydown", (event) => {
  if (
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLTextAreaElement ||
    event.target.isContentEditable ||
    document.querySelector("dialog[open]")
  )
    return;
  if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) {
    if (["playing", "paused"].includes(flight.status)) {
      event.preventDefault();
      flight.status === "playing" ? pauseFlight() : resumeFlight();
    }
    return;
  }
  if (flight.status !== "playing") return;
  if (
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "KeyA",
      "KeyD",
      "KeyW",
      "KeyS",
      "Space",
    ].includes(event.code)
  ) {
    if (event.code === "Space" && event.target instanceof HTMLButtonElement)
      return;
    event.preventDefault();
    if (event.code === "Space") {
      if (!event.repeat) phase();
    } else {
      releaseSteering();
      keys.add(event.code);
    }
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
canvas.addEventListener("pointerdown", (event) => {
  if (flight.status !== "playing" || !steering.begin(event, flight.player))
    return;
  event.preventDefault();
  keys.clear();
  canvas.setPointerCapture(event.pointerId);
  canvas.focus({ preventScroll: true });
  activateAudio();
});
canvas.addEventListener("pointermove", (event) => {
  if (flight.status === "playing" && steering.move(event, flight.bounds))
    event.preventDefault();
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(name, (event) => steering.end(event));
window.addEventListener("blur", pauseFlight);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseFlight();
  lastTime = 0;
});
new ResizeObserver(resize).observe(stage);
soundUI();
motionUI();
showBest();
resize();
view("start");
requestAnimationFrame(frame);

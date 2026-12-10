// The site's sign in an edition.
//
// Every edition looks the way its model built it, so the way back to the site
// and the way to the other versions of the same game used to be different in
// each, or missing. This file gives all of them the same three things, in the
// site's look and with the game's colour, like the rankings:
//
//   The sign    <whattheai-sign></whattheai-sign>, placed by the edition where
//               its own header has room. The wordmark leads home; the model's
//               name beside it opens the line-up. A game without a header
//               puts <whattheai-sign float> into its start screen: the sign
//               then stands in the top left corner while that screen shows.
//               An edition that places no sign gets one in that corner.
//   The line-up One sheet with every version of this game: which one this is,
//               which ones were played on this device, and the guide.
//   The screen  A third part of the sign gives the game the whole screen and
//               takes it back, where the browser can do that. On an iPhone,
//               where none can, it says once how the site is put on the Home
//               Screen, which is what has no browser around it there
//               (js/common/screen.js).
//   The next    When a game ends, the site deals the next version as a card
//   card        at the top of the screen: "Now try GPT-6 Astra’s". It leaves
//               as soon as the visitor does anything else.
//   A dare      "Beat my 1,240": a link to the edition with a number to beat
//               (js/common/dare.js). Whoever arrives through one is dealt the
//               number before the first game, and told how each game stands
//               against it. A personal best can be sent on as a dare, from
//               the card and from the line-up.
//
// The page generator (scripts/build-guides.py) writes what an edition needs
// to know into its head (#whattheai-edition) and loads this file there. The
// rankings tell the page when a game has ended ("whattheai:finish").
import { createDevice, dayKey, nextVersion, pathOf, readsVersion } from "../common/device.js?v=4";
import { count, screenOf, visitOf } from "../common/count.js?v=2";
import { TOLD_SHEET, fill, filling, namesIPhone, unfill, watchFilling, wayToFill } from "../common/screen.js?v=1";
import { dareLink, dareOf, dareable, readDare, standing, targetOf } from "../common/dare.js?v=1";
import { BOARDS } from "../rankings/boards.js?v=4";
import { orderOf, resultOf } from "../rankings/result.js?v=1";
import { BODY, DISPLAY, KEPT_INSIDE, inkOn, theme, wantFonts } from "../rankings/panel.js?v=4";

const SIGN = "whattheai-sign";
const LAYER = "whattheai-layer";
const INK = "#14162b";
/** How long the next card waits after a game ends, so it does not arrive with the last key press. */
const DEAL_AFTER = 900;
/** And how long it ignores what happens around it once it lies there. */
const SETTLE = 1200;

const TEXT = {
  en: {
    home: "What the Ai home",
    switchTo: (title, model, n) => `${title} by ${model}. Show all ${n} versions`,
    versions: (n) => `${n} versions`,
    built: (n, model) => `Built ${n === 1 ? "once" : n === 2 ? "twice" : `${n} times`}, each time by a different AI model. This is the ${model} edition.`,
    here: "You are here",
    played: "Played",
    play: (model) => `Play the ${model} edition`,
    open: (model) => `Open the ${model} edition`,
    guide: (app) => (app ? "How to use it and how the versions differ" : "How to play and how the versions differ"),
    all: "All games and apps",
    compare: "Compare the models",
    close: "Close",
    next: (model) => `Now try ${model}’s`,
    nextMore: (title) => `The same ${title}, built by another AI.`,
    best: "Which one did it best?",
    bestMore: (n, title) => `You have played ${n === 2 ? "two" : n} versions of ${title}. Pick your favourite.`,
    dismiss: "No thanks",
    german: "In German",
    dare: (n, by) => (by ? `${by} dares you: beat ${n}` : `A dare: beat ${n}`),
    dareMore: (title) => `Play a round of ${title} and see how you stand.`,
    dareToday: "It is today’s run: the same field for both of you.",
    dareOld: (day) => `That was the run of ${day}. Today’s field is a new one.`,
    beat: (n, by) => (by ? `You beat ${by}’s ${n}` : `You beat their ${n}`),
    beatMore: (mine) => `With ${mine}. Now it is their turn.`,
    level: (n, by) => (by ? `Level with ${by}’s ${n}` : `Level with their ${n}`),
    levelMore: () => "One better and it is yours.",
    short: (n, by) => (by ? `Not yet: ${by}’s ${n} stands` : `Not yet: their ${n} stands`),
    shortMore: (mine) => (mine ? `You got ${mine}. Another round?` : "Another round?"),
    send: (n) => `Dare a friend to beat your ${n}`,
    sendBack: (by) => (by ? `Dare ${by} back` : "Send the dare back"),
    yourBest: (n) => `Your best here is ${n}.`,
    sendBest: "Dare a friend to beat it",
    shareText: (n, title, model, daily) => `Beat my ${n} in ${title} by ${model}${daily ? ", on today’s field" : ""}.`,
    copied: "Link copied. Paste it to a friend.",
    sent: "Sent. Now they have to beat it.",
    copyThis: "Copy this link:",
    full: "Full screen",
    unfull: "Leave full screen",
    howFull: "Full screen: how it works here",
    howTitle: (iphone) => (iphone ? "Full screen on iPhone" : "Full screen"),
    howLead: (iphone) => `${iphone ? "No browser on an iPhone can" : "This browser cannot"} hide its bars for a game. An app on the Home Screen has none, and What the Ai becomes one in three steps.`,
    howSteps: ["Tap Share{share}. In Safari it is behind the button with the three dots, beside the address.", "Choose “Add to Home Screen”, then “Add”.", "Open What the Ai from its new icon. Every game then has the whole screen."],
    howNote: "Not in the list? A page that was opened inside another app has to be opened in Safari first. The app starts afresh: your name and your results in the browser stay in the browser.",
  },
  de: {
    home: "What the Ai, Startseite",
    switchTo: (title, model, n) => `${title} von ${model}. Alle ${n} Versionen zeigen`,
    versions: (n) => `${n} Versionen`,
    built: (n, model) => `${n === 1 ? "Einmal" : n === 2 ? "Zweimal" : `${n}-mal`} gebaut, jedes Mal von einem anderen KI-Modell. Das ist die Ausgabe von ${model}.`,
    here: "Hier bist du",
    played: "Gespielt",
    play: (model) => `Die Ausgabe von ${model} spielen`,
    open: (model) => `Die Ausgabe von ${model} öffnen`,
    guide: () => "Anleitung und Vergleich der Versionen (Englisch)",
    all: "Alle Spiele und Apps",
    compare: "Modelle vergleichen",
    close: "Schliessen",
    next: (model) => `Jetzt die Version von ${model}`,
    nextMore: (title) => `Dasselbe ${title}, von einer anderen KI gebaut.`,
    best: "Welche Version ist die beste?",
    bestMore: (n, title) => `Du hast ${n === 2 ? "zwei" : n} Versionen von ${title} gespielt. Wähle deinen Favoriten (Englisch).`,
    dismiss: "Nein danke",
    german: "Auf Deutsch",
    dare: (n, by) => (by ? `${by} fordert dich heraus: Schlag ${n}` : `Eine Herausforderung: Schlag ${n}`),
    dareMore: (title) => `Spiel eine Runde ${title} und schau, wo du stehst.`,
    dareToday: "Es ist die Runde von heute: dasselbe Feld für euch beide.",
    dareOld: (day) => `Das war die Runde vom ${day}. Heute ist das Feld neu.`,
    beat: (n, by) => (by ? `Du hast ${by} geschlagen` : `Geschlagen: ${n}`),
    beatMore: (mine) => `Mit ${mine}. Jetzt sind sie dran.`,
    level: (n) => `Gleichstand bei ${n}`,
    levelMore: () => "Eins mehr, und es gehört dir.",
    short: (n, by) => (by ? `Noch nicht: ${n} von ${by} bleibt stehen` : `Noch nicht: ${n} bleibt stehen`),
    shortMore: (mine) => (mine ? `Du hast ${mine}. Noch eine Runde?` : "Noch eine Runde?"),
    send: (n) => `Fordere jemanden heraus: ${n} schlagen`,
    sendBack: (by) => (by ? `${by} zurück herausfordern` : "Zurück herausfordern"),
    yourBest: (n) => `Dein Bestes hier: ${n}.`,
    sendBest: "Jemanden herausfordern",
    shareText: (n, title, model, daily) => `Schlag meine ${n} in ${title} von ${model}${daily ? ", auf dem Feld von heute" : ""}.`,
    copied: "Link kopiert. Schick ihn jemandem.",
    sent: "Gesendet. Jetzt sind sie dran.",
    copyThis: "Kopiere diesen Link:",
    full: "Vollbild",
    unfull: "Vollbild verlassen",
    howFull: "Vollbild: So geht es hier",
    howTitle: (iphone) => (iphone ? "Vollbild auf dem iPhone" : "Vollbild"),
    howLead: (iphone) => `${iphone ? "Kein Browser auf dem iPhone kann seine Leisten für ein Spiel ausblenden" : "Dieser Browser kann seine Leisten für ein Spiel nicht ausblenden"}. Eine App auf dem Home-Bildschirm hat keine, und What the Ai wird in drei Schritten zu einer.`,
    howSteps: ["Tippe auf «Teilen»{share}. In Safari steckt es hinter dem Knopf mit den drei Punkten neben der Adresse.", "Wähle «Zum Home-Bildschirm», dann «Hinzufügen».", "Öffne What the Ai über das neue Symbol. Jedes Spiel hat dann den ganzen Bildschirm."],
    howNote: "Nicht in der Liste? Eine Seite, die in einer anderen App geöffnet wurde, muss zuerst in Safari geöffnet werden. Die App beginnt neu: Dein Name und deine Resultate im Browser bleiben im Browser.",
  },
};
/** Whether the edition stands in a frame: next to another version (side-by-side.html). */
const FRAMED = (() => {
  try {
    return typeof window !== "undefined" && window.top !== window.self;
  } catch {
    return true;
  }
})();

const words = () => TEXT[(document.documentElement.lang || "en").toLowerCase().startsWith("de") ? "de" : "en"];

/* ------------------------------------------------------------- the edition */

/** What the page generator wrote about this edition, or null on a page that is not one. */
export function readEdition(doc = document) {
  try {
    const note = JSON.parse(doc.getElementById("whattheai-edition")?.textContent ?? "null");
    if (!note || !Array.isArray(note.versions) || !note.versions.some((version) => version.path === note.here)) return null;
    return note;
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- the sign */

const CARDS_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.2" y="1.8" width="8.6" height="10.4" rx="2" /><path d="M10.6 14.2H4.4a2.2 2.2 0 0 1-2.2-2.2V5.2" /></svg>';
// Four corners that reach for the edges of the screen, and four that come back from them.
const FILL_ICON = '<svg class="out" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.4 6V2.4H6M10 2.4h3.6V6M13.6 10v3.6H10M6 13.6H2.4V10" /></svg>';
const UNFILL_ICON = '<svg class="in" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2.4V6H2.4M13.6 6H10V2.4M10 13.6V10h3.6M2.4 10H6v3.6" /></svg>';

const SIGN_STYLE = `
:host { all: initial; display: inline-block; vertical-align: middle; flex: none; -webkit-tap-highlight-color: transparent; }
:host([hidden]) { display: none; }
/* A game without a header keeps the sign in the corner of its start screen (float). An edition that gave it no place at all has it there as well. */
:host([float]) { position: fixed; z-index: 2147483000; top: max(10px, env(safe-area-inset-top, 0px)); left: max(10px, env(safe-area-inset-left, 0px)); }
* { box-sizing: border-box; }
.pill {
  --c: #3d5cff; --on-c: #ffffff;
  display: inline-flex; align-items: stretch; height: 36px; border-radius: 99px;
  background: var(--c); color: var(--on-c); box-shadow: 0 0 0 1.5px ${INK};
  font: 400 14px/1 ${BODY}; white-space: nowrap; -webkit-user-select: none; user-select: none;
}
a, button { display: inline-flex; align-items: center; margin: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; touch-action: manipulation; }
:focus-visible { outline: 3px solid var(--on-c); outline-offset: -5px; border-radius: 99px; }
/* The site's wordmark, with the cursor it types with on the homepage. */
.home { padding: 0 11px 0 14px; font: 800 15px/1 ${DISPLAY}; letter-spacing: -0.03em; border-radius: 99px 0 0 99px; }
.home::after { content: ""; width: 2.5px; height: 0.9em; margin-left: 3px; background: currentColor; }
.switch { gap: 6px; padding: 0 13px 0 11px; font-weight: 650; border-radius: 0 99px 99px 0; border-left: 1.5px solid color-mix(in srgb, var(--on-c) 38%, transparent); }
.switch svg, .full svg { width: 15px; height: 15px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.count { display: none; font-variant-numeric: tabular-nums; }
/* The whole screen: the sign's third part, where the browser has it to give (or, on an iPhone, something to say about it). */
.full { padding: 0 13px 0 10px; border-radius: 0 99px 99px 0; border-left: 1.5px solid color-mix(in srgb, var(--on-c) 38%, transparent); }
.full[hidden] { display: none; }
.full svg { stroke-width: 1.8; }
.full .in, .full[aria-pressed="true"] .out { display: none; }
.full[aria-pressed="true"] .in { display: block; }
.three .switch { border-radius: 0; }
@media (hover: hover) {
  .home:hover, .switch:hover, .full:hover { background: color-mix(in srgb, var(--on-c) 16%, transparent); }
}
@media (pointer: coarse) { .pill { height: 40px; } }
/* Where a header is short of room the model's name gives way to the number of versions. */
@media (max-width: 640px) {
  .model { display: none; }
  .count { display: inline; }
  .home { padding: 0 9px 0 13px; }
  .switch { padding: 0 12px 0 9px; gap: 5px; }
}
:host([compact]) .model { display: none; }
:host([compact]) .count { display: inline; }
/* A sign of three parts is no wider than one of two was: on a phone held sideways the name gives way
   as well, and on one held upright the number of versions is written on the card. */
@media (max-width: 1100px) {
  .three .model { display: none; }
  .three .count { display: inline; }
}
@media (max-width: 640px) {
  .three .home { padding: 0 6px 0 11px; font-size: 13.5px; }
  .three .switch { position: relative; padding: 0 6px; gap: 0; }
  .three .switch svg { width: 19px; height: 19px; stroke-width: 1.35; }
  .three .count { position: absolute; left: calc(6px + 19px * 0.594); top: calc(50% - 19px * 0.0625); translate: -50% -50%; font: 800 9px/1 ${BODY}; }
  .three.many .count { font-size: 7.5px; letter-spacing: -0.06em; }
  .three .full { padding: 0 9px 0 6px; }
  .three .full svg { width: 16px; height: 16px; }
}
/* Where the edition gave it no place, it cannot know when a game is on. Once something was pressed it steps back to its wordmark. */
:host([fallback][quiet]) .pill { height: 28px; opacity: 0.62; }
:host([fallback][quiet]) .home { padding: 0 11px; font-size: 12.5px; border-radius: 99px; }
:host([fallback][quiet]) .switch, :host([fallback][quiet]) .full { display: none; }
@media (hover: hover) { :host([fallback][quiet]) .pill:hover { opacity: 1; } }
:host([fallback][quiet]) .pill:focus-within { opacity: 1; }
@media (prefers-reduced-motion: no-preference) { .pill { transition: opacity 0.2s ease, height 0.2s ease; } }
@media print { :host { display: none; } }
`;

const SIGN_MARKUP = `
<span class="pill" part="pill">
  <a class="home" href="/"><span aria-hidden="true">What the Ai</span></a>
  <button class="switch" type="button" aria-haspopup="dialog">${CARDS_ICON}<span class="model"></span><span class="count"></span></button>
  <button class="full" type="button" hidden>${FILL_ICON}${UNFILL_ICON}</button>
</span>`;

function defineSign(edition, layer, device) {
  if (customElements.get(SIGN)) return;
  const current = edition.versions.find((version) => version.path === edition.here);
  // Which way to the whole screen there is here, if any. An iPhone that was told how its way goes
  // is not told in every game again: the line-up keeps the answer for whoever asks later.
  const way = wayToFill({ framed: FRAMED });
  const offered = way === "screen" || (way === "home" && !device.wasTold(TOLD_SHEET));
  customElements.define(
    SIGN,
    class extends HTMLElement {
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        root.innerHTML = `<style>${SIGN_STYLE}</style>${SIGN_MARKUP}`;
        const text = words();
        const pill = root.querySelector(".pill");
        pill.style.setProperty("--c", edition.color);
        pill.style.setProperty("--on-c", inkOn(edition.color));
        root.querySelector(".home").setAttribute("aria-label", text.home);
        if (FRAMED) root.querySelector(".home").target = "_top";
        root.querySelector(".model").textContent = current.model;
        root.querySelector(".count").textContent = String(edition.versions.length);
        const button = root.querySelector(".switch");
        button.setAttribute("aria-label", text.switchTo(edition.title, current.model, edition.versions.length));
        // A game often starts on any tap or key. What happens on the sign is the sign's.
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        button.addEventListener("click", () => layer.lineup(button));
        this.full = root.querySelector(".full");
        if (offered) this.offerScreen(pill);
      }

      /** The sign's third part: the whole screen and back, or on an iPhone how to get it. */
      offerScreen(pill) {
        const { full } = this;
        pill.classList.add("three");
        // Ten versions or more are two figures, and the card on a phone's sign is small.
        pill.classList.toggle("many", edition.versions.length > 9);
        full.hidden = false;
        if (way === "home") {
          full.setAttribute("aria-haspopup", "dialog");
          full.setAttribute("aria-label", words().howFull);
          full.addEventListener("click", () => {
            device.setTold(TOLD_SHEET);
            layer.howFull(full);
          });
          return;
        }
        full.setAttribute("aria-label", words().full);
        this.show(!!filling());
        full.addEventListener("click", (event) => {
          // The browser says when the screen was given or taken back (connectedCallback); where it says so late, this does.
          (filling() ? unfill() : fill()).then((filled) => this.show(filled));
          // Pressed with a finger or the mouse, the button does not keep the keys: Space and Enter stay the game's.
          if (event.detail > 0) full.blur();
        });
      }

      /**
       * The button is a switch: it keeps its name ("Full screen") and is pressed
       * while the page has the screen, which is what a screen reader says when
       * that changes. What a pointer is told on it says what a press does now.
       */
      show(filled) {
        const text = words();
        this.full.setAttribute("aria-pressed", String(filled));
        this.full.title = filled ? text.unfull : text.full;
      }

      connectedCallback() {
        if (way === "screen" && offered) this.unwatch ??= watchFilling((filled) => this.show(filled));
      }

      disconnectedCallback() {
        this.unwatch?.();
        this.unwatch = null;
      }
    },
  );
}

/* ----------------------------------------------- the line-up and the card */

const PLAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath fill='%23fff' d='M3.2 1.6v8.8L10.4 6z'/%3E%3C/svg%3E\")";

const LAYER_STYLE = `
:host { all: initial; position: fixed; z-index: 2147483001; width: 0; height: 0; }
* { box-sizing: border-box; }
.look {
  --page: #eef0f7; --ink: ${INK}; --soft: #555a78; --line: #cfd3e3; --raised: #ffffff; --focus: #2a3fd6;
  --c: #3d5cff; --on-c: #ffffff;
  color: var(--ink); font: 400 16px/1.45 ${BODY}; text-align: left; -webkit-text-size-adjust: 100%;
}
:host([theme="dark"]) .look { --page: #0c0e1c; --ink: #eceeff; --soft: #a4a9c9; --line: #2a2e4a; --raised: #171a30; --focus: #a9b7ff; }
button, a { font: inherit; color: inherit; }
button { cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
[hidden] { display: none !important; }

/* The line-up: the same sheet as the rankings, with the versions of this game in it. */
dialog {
  display: none; flex-direction: column;
  width: min(520px, 100% - 32px); max-width: none; height: fit-content;
  max-height: min(760px, 100vh - 32px); max-height: min(760px, 100dvh - 32px);
  margin: auto; padding: 0; border: 0; border-radius: 28px; overflow: hidden; background: var(--raised);
}
dialog[open] { display: flex; }
dialog::backdrop { background: rgba(8, 10, 24, 0.66); }
.block { position: relative; padding: 20px 76px 20px 24px; background: var(--c); color: var(--on-c); }
.sign { margin: 0 0 12px; font: 800 0.95em/1 ${DISPLAY}; letter-spacing: -0.03em; }
.sign a { color: inherit; text-decoration: none; }
.sign a::after { content: ""; display: inline-block; width: 3px; height: 0.9em; margin-left: 3px; vertical-align: -0.08em; background: currentColor; }
.block :focus-visible { outline-color: var(--on-c); }
h2 { margin: 0; font: 800 2.4em/0.95 ${DISPLAY}; letter-spacing: -0.04em; text-wrap: balance; }
h2:focus { outline: none; }
.subtitle { margin: 10px 0 0; font-weight: 500; text-wrap: pretty; }
.close {
  position: absolute; top: 14px; right: 14px; width: 44px; height: 44px; display: grid; place-items: center;
  padding: 0; border: 1.5px solid currentColor; border-radius: 50%; background: none;
}
.close svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
.body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 4px 24px 8px; }
ol { margin: 0; padding: 0; list-style: none; }
.versions li { border-bottom: 1px solid var(--line); }
.versions li:last-child { border-bottom: 0; }
.row { display: grid; grid-template-columns: 68px minmax(0, 1fr) auto; column-gap: 16px; align-items: center; padding: 12px 0; text-decoration: none; }
/* A version's picture stands on the game's colour, as in the guides. */
.shot { display: block; margin: 0 5px 5px 0; border-radius: 12px; background: var(--c); }
.shot img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 12px; translate: 5px 5px; }
.who { font: 800 1.2em/1.1 ${DISPLAY}; letter-spacing: -0.02em; }
.more { display: block; margin-top: 3px; font-size: 0.86em; font-weight: 550; color: var(--soft); }
.more.done::before { content: ""; display: inline-block; width: 0.62em; height: 0.34em; margin: 0 6px 0.26em 1px; border: solid currentColor; border-width: 0 0 2.2px 2.2px; rotate: -45deg; }
.here { justify-self: end; padding: 4px 11px; border-radius: 99px; background: var(--c); color: var(--on-c); font-size: 0.82em; font-weight: 700; white-space: nowrap; }
.go { width: 34px; height: 34px; border-radius: 50%; background: var(--ink) ${PLAY} center / 12px no-repeat; }
:host([theme="dark"]) .go { background-color: #05060d; box-shadow: 0 0 0 1.5px var(--line); }
@media (hover: hover) {
  a.row:hover .who { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
  a.row:hover .shot img { translate: 0 0; }
}
@media (prefers-reduced-motion: no-preference) { .shot img { transition: translate 0.2s ease; } }
/* A dare: the number someone sent along, and the visitor's own best to send on. */
.dare { padding: 14px 24px 16px; border-top: 1px solid var(--line); }
.dare p { margin: 0; font-weight: 550; text-wrap: pretty; }
.dare .status { margin-top: 8px; font-size: 0.9em; color: var(--soft); overflow-wrap: anywhere; }
.dare .status:empty { display: none; }
.send { min-height: 44px; padding: 0 18px; border: 0; border-radius: 99px; background: var(--c); color: var(--on-c); font-weight: 700; text-align: center; }
.send:focus-visible { outline-offset: 3px; }
.dare .send { margin-top: 10px; }
@media (hover: hover) { .send:hover { box-shadow: inset 0 0 0 99px color-mix(in srgb, var(--on-c) 14%, transparent); } }
footer { display: flex; flex-wrap: wrap; gap: 4px 22px; padding: 12px 24px calc(14px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); font-size: 0.95em; font-weight: 650; }
footer a { display: inline-flex; align-items: center; min-height: 40px; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
footer a.guide { flex: 1 1 100%; }
footer button { display: inline-flex; align-items: center; min-height: 40px; padding: 0; border: 0; background: none; font-weight: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
/* How an iPhone gets the whole screen: three steps, counted on the game's colour. */
.steps { counter-reset: step; padding: 8px 0 4px; }
.steps li { counter-increment: step; display: grid; grid-template-columns: 34px minmax(0, 1fr); column-gap: 14px; align-items: start; padding: 10px 0; font-weight: 550; text-wrap: pretty; }
.steps li::before { content: counter(step); display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--c); color: var(--on-c); font: 800 1.05em/1 ${DISPLAY}; }
.steps li span { align-self: center; }
.steps svg { display: inline-block; width: 1.15em; height: 1.15em; margin: 0 1px -0.2em 2px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.note { margin: 0; padding: 12px 24px calc(16px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); font-size: 0.9em; color: var(--soft); text-wrap: pretty; }

/* The next card: one version, dealt at the top of the screen when a game has ended. */
.next {
  position: fixed; inset: max(12px, env(safe-area-inset-top, 0px)) 0 auto 0; z-index: 2147483001;
  width: min(420px, 100% - 24px); height: auto; margin: 0 auto; padding: 0; border: 0; overflow: visible; background: none; color: var(--ink);
}
.next:not(.dealt) { display: none; }
.card {
  display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 7px; border-radius: 16px; rotate: -1.1deg;
  background: var(--raised); box-shadow: 0 0 0 1.5px var(--ink), 0 8px 20px rgba(12, 14, 28, 0.3);
}
:host([theme="dark"]) .card { box-shadow: 0 0 0 1.5px var(--ink), 0 8px 24px rgba(0, 0, 0, 0.6); }
.take { flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 13px; border-radius: 10px; text-decoration: none; }
/* What the card can send on stands under what it says, the full width of the card. */
.card .send { flex: 1 1 100%; margin-top: 3px; border-radius: 10px; }
/* Under the offer of another version it is the second thing the card says, and looks it. */
.next:not(.plain) .card .send { background: color-mix(in srgb, var(--c) 16%, var(--raised)); color: var(--ink); }
.pic { position: relative; flex: none; width: 66px; border-radius: 10px; overflow: hidden; background: var(--c); }
.pic img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
/* every picture of a version is playable, and says so the same way */
.pic::after { content: ""; position: absolute; right: 5px; bottom: 5px; width: 24px; height: 24px; border-radius: 50%; background: rgba(12, 14, 28, 0.88) ${PLAY} center / 10px no-repeat; }
/* A card that leads into no game: it asks which version did it best, or says how a dare stands. */
.next.plain .pic::after { display: none; }
.say { min-width: 0; }
.say strong { display: block; font: 800 1.24em/1.08 ${DISPLAY}; letter-spacing: -0.025em; text-wrap: balance; }
.say span { display: block; margin-top: 4px; font-size: 0.86em; line-height: 1.3; color: var(--soft); text-wrap: pretty; }
.away { flex: none; align-self: flex-start; width: 36px; height: 36px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--soft); }
.away svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
@media (hover: hover) { .away:hover { background: var(--page); color: var(--ink); } .take[href]:hover strong { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; } }

@media (max-width: 560px) {
  dialog { width: 100%; margin: auto 0 0; border-radius: 28px 28px 0 0; max-height: 90vh; max-height: min(90dvh, 100dvh - 20px); }
  h2 { font-size: 2em; }
  .row { grid-template-columns: 60px minmax(0, 1fr) auto; column-gap: 14px; }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: rise 0.22s cubic-bezier(0.2, 0.8, 0.2, 1); }
  dialog[open]::backdrop { animation: fade 0.22s ease-out; }
  /* dealt like the cards on the homepage */
  .next.dealt .card { animation: deal 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
}
@keyframes rise { from { opacity: 0; transform: translateY(18px); } }
@keyframes fade { from { opacity: 0; } }
@keyframes deal { from { rotate: 0deg; translate: 0 calc(-100% - 40px); } }
`;

const CLOSE_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>';
// The sign an iPhone puts on "Share": a box with an arrow leaving it.
const SHARE_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 6.6h-.9a1.3 1.3 0 0 0-1.3 1.3v5a1.3 1.3 0 0 0 1.3 1.3h7.4a1.3 1.3 0 0 0 1.3-1.3v-5a1.3 1.3 0 0 0-1.3-1.3h-.9M8 9.8V1.8M5.5 4.2 8 1.7l2.5 2.5" /></svg>';

const LAYER_MARKUP = `
<dialog class="look" aria-labelledby="title">
  <header class="block">
    <p class="sign"><a href="/">What the Ai</a></p>
    <h2 id="title" tabindex="-1"></h2>
    <p class="subtitle"></p>
    <button class="close" type="button">${CLOSE_ICON}</button>
  </header>
  <div class="body"><ol class="versions"></ol></div>
  <div class="dare" hidden><p class="line"></p><button class="send" type="button"></button><p class="status" role="status"></p></div>
  <footer><a class="guide"></a><a class="all" href="/"></a><a class="compare" href="/models.html"></a><button class="how-link" type="button" hidden></button></footer>
</dialog>
<dialog class="look how" aria-labelledby="how-title">
  <header class="block">
    <p class="sign"><a href="/">What the Ai</a></p>
    <h2 id="how-title" tabindex="-1"></h2>
    <p class="subtitle"></p>
    <button class="close" type="button">${CLOSE_ICON}</button>
  </header>
  <div class="body"><ol class="steps"></ol></div>
  <p class="note"></p>
  <template class="share">${SHARE_ICON}</template>
</dialog>
<div class="next look" popover="manual">
  <div class="card">
    <a class="take"><span class="pic"><img alt="" width="480" height="480" decoding="async" /></span><span class="say"><strong></strong><span></span></span></a>
    <button class="away" type="button">${CLOSE_ICON}</button>
    <button class="send" type="button" hidden></button>
  </div>
</div>`;

/** Whether the visitor said "no thanks" to the next card in this tab. It then stays away. */
const DECLINED = "whattheai.next.declined";
function declined(set) {
  try {
    if (set) sessionStorage.setItem(DECLINED, "1");
    return sessionStorage.getItem(DECLINED) === "1";
  } catch {
    return false;
  }
}

/** "30 November", in the page's language. */
const dayName = (day, lang) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(`${day}T00:00:00Z`));

function defineLayer(edition, device) {
  if (customElements.get(LAYER)) return;
  const current = edition.versions.find((version) => version.path === edition.here);
  /** An iPhone, where the whole screen is had from the Home Screen: the line-up says how for as long as that is so. */
  const viaHome = wayToFill({ framed: FRAMED }) === "home";
  const played = (version) => device.played(version.path, version.board);
  /** The edition's board, where a result on it can be dared with (js/common/dare.js). */
  const board = current.board && dareable(BOARDS[current.board]) ? BOARDS[current.board] : null;
  /** The best this device has to dare with: of a daily run's day when `day` is given, otherwise of all. */
  const bestOf = (day = null) => {
    const records = board ? device.records(board.id) : [];
    return (day ? records.find((record) => record[board.daily?.field] === day) : records[0]) ?? null;
  };
  customElements.define(
    LAYER,
    class extends HTMLElement {
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        root.innerHTML = `<style>${LAYER_STYLE}</style>${LAYER_MARKUP}`;
        const $ = (selector) => root.querySelector(selector);
        this.el = { dialog: $("dialog"), title: $("h2"), subtitle: $(".subtitle"), close: $(".close"), versions: $(".versions"), guide: $(".guide"), all: $(".all"), compare: $(".compare"),
          next: $(".next"), take: $(".take"), picture: $(".pic img"), line: $(".say strong"), more: $(".say span"), away: $(".away"), send: $(".card .send"),
          dare: $(".dare"), dareLine: $(".dare .line"), dareSend: $(".dare .send"), dareStatus: $(".dare .status"),
          howLink: $(".how-link"), how: $("dialog.how"), howTitle: $(".how h2"), howLead: $(".how .subtitle"), howClose: $(".how .close"), howSteps: $(".how .steps"), howNote: $(".how .note"), share: $("template.share") }; // prettier-ignore
        /** The dare the visitor arrived on, the one the card would send, and the one the line-up would. */
        this.dare = null;
        this.toSend = null;
        this.best = null;
        for (const look of root.querySelectorAll(".look")) {
          look.style.setProperty("--c", edition.color);
          look.style.setProperty("--on-c", inkOn(edition.color));
        }
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        // Next to another version (side-by-side.html) only a link to a version stays in the frame.
        if (FRAMED) for (const link of [$(".sign a"), this.el.guide, this.el.all, this.el.compare]) link.target = "_top";
        const { dialog } = this.el;
        this.el.close.addEventListener("click", () => dialog.close());
        this.el.howClose.addEventListener("click", () => this.el.how.close());
        // A press on the dimmed page around a sheet closes it, as in the rankings.
        for (const sheet of [dialog, this.el.how]) {
          const outside = (event) => {
            const box = sheet.getBoundingClientRect();
            return event.target === sheet && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
          };
          let pressedOutside = false;
          sheet.addEventListener("pointerdown", (event) => (pressedOutside = outside(event)));
          sheet.addEventListener("click", (event) => pressedOutside && outside(event) && sheet.close());
        }
        dialog.addEventListener("close", () => this.opener?.focus?.());
        this.el.how.addEventListener("close", () => this.howOpener?.focus?.());
        this.el.howLink.addEventListener("click", () => {
          const opener = this.opener;
          dialog.close();
          this.howFull(opener);
        });
        this.el.away.addEventListener("click", () => {
          // "No thanks" is said to the offer of another version. A dare is only put away.
          if (this.el.take.hasAttribute("href")) declined(true);
          this.putAway();
        });
        this.el.send.addEventListener("click", async () => {
          const said = await this.send(this.toSend);
          if (!said) return;
          if (said.failed) this.el.more.textContent = said.text;
          else this.el.send.textContent = said.text;
          this.dealtAt = Date.now(); // it stays long enough to be read
        });
        this.el.dareSend.addEventListener("click", async () => {
          const said = await this.send(this.best);
          if (said) this.el.dareStatus.textContent = said.text;
        });
      }

      get board() {
        return board;
      }

      /**
       * Sends a dare: through the device's own share sheet where it has one,
       * otherwise as a link on the clipboard. Answers with what to say about
       * it, or nothing when the visitor closed the sheet.
       */
      async send(dare) {
        if (!dare) return null;
        const text = words();
        const url = dareLink(location.origin, edition.here, dare);
        const line = text.shareText(targetOf(board, dare), edition.title, current.model, !!dare.day);
        const copy = () => navigator.clipboard.writeText(`${line} ${url}`);
        try {
          if (navigator.share) await navigator.share({ text: line, url });
          else await copy();
          this.onSend?.();
          return { text: navigator.share ? text.sent : text.copied };
        } catch (error) {
          if (error?.name === "AbortError") return null;
          try {
            await copy();
            this.onSend?.();
            return { text: text.copied };
          } catch {
            return { failed: true, text: `${text.copyThis} ${url}` };
          }
        }
      }

      /** Opens the line-up: every version of this game, and the ways back to the site. */
      lineup(opener = null) {
        const text = words();
        const { dialog } = this.el;
        this.setAttribute("theme", theme());
        this.putAway();
        this.opener = opener;
        this.el.title.textContent = edition.title;
        this.el.subtitle.textContent = text.built(edition.versions.length, current.model);
        this.el.close.setAttribute("aria-label", text.close);
        this.el.versions.replaceChildren(
          ...edition.versions.map((version) => {
            const here = version === current;
            const item = document.createElement("li");
            const row = document.createElement(here ? "div" : "a");
            row.className = "row";
            if (!here) {
              row.href = version.path;
              row.setAttribute("aria-label", `${(edition.app ? text.open : text.play)(version.model)}${played(version) ? `, ${text.played.toLowerCase()}` : ""}`);
            } else row.setAttribute("aria-current", "page");
            const shot = Object.assign(document.createElement("span"), { className: "shot" });
            const img = Object.assign(new Image(480, 480), { alt: "", decoding: "async", src: version.thumb });
            img.addEventListener("error", () => (img.style.visibility = "hidden"));
            shot.append(img);
            const who = Object.assign(document.createElement("span"), { className: "who", textContent: version.model });
            const names = document.createElement("span");
            names.append(who);
            const foreign = version.lang && !version.lang.toLowerCase().startsWith("en");
            const notes = [foreign && version.lang.toLowerCase().startsWith("de") ? text.german : "", !here && played(version) ? text.played : ""].filter(Boolean);
            if (notes.length) names.append(Object.assign(document.createElement("span"), { className: `more${!here && played(version) ? " done" : ""}`, textContent: notes.join(", ") }));
            row.append(shot, names, Object.assign(document.createElement("span"), here ? { className: "here", textContent: text.here } : { className: "go" }));
            item.append(row);
            return item;
          }),
        );
        // A dare: the number the visitor arrived on, and their own best here, to send on.
        this.best = board ? dareOf(board, bestOf()) : null;
        const lines = [this.dare && `${text.dare(targetOf(board, this.dare), this.dare.by)}.`, this.best && text.yourBest(targetOf(board, this.best))].filter(Boolean);
        this.el.dare.hidden = !lines.length;
        this.el.dareLine.textContent = lines.join(" ");
        Object.assign(this.el.dareSend, { hidden: !this.best, textContent: text.sendBest });
        this.el.dareStatus.textContent = "";
        Object.assign(this.el.guide, { href: edition.hub, textContent: text.guide(edition.app) });
        this.el.all.textContent = text.all;
        this.el.compare.textContent = text.compare;
        Object.assign(this.el.howLink, { hidden: !viaHome, textContent: text.howTitle(namesIPhone()) });
        if (!dialog.open) dialog.showModal();
        this.el.title.focus();
      }

      /**
       * Says how an iPhone gets the whole screen: by putting the site on the
       * Home Screen, in three steps. Nothing here does it for the visitor: a
       * page cannot.
       */
      howFull(opener = null) {
        const text = words();
        const { how } = this.el;
        const iphone = namesIPhone();
        this.setAttribute("theme", theme());
        this.putAway();
        this.howOpener = opener;
        this.el.howTitle.textContent = text.howTitle(iphone);
        this.el.howLead.textContent = text.howLead(iphone);
        this.el.howClose.setAttribute("aria-label", text.close);
        this.el.howSteps.replaceChildren(
          ...text.howSteps.map((step) => {
            const item = document.createElement("li");
            const says = document.createElement("span");
            // Where a step names the sign for "Share", it shows it.
            const [before, after] = step.split("{share}");
            says.append(before);
            if (after !== undefined) says.append(this.el.share.content.firstElementChild.cloneNode(true), after);
            item.append(says);
            return item;
          }),
        );
        this.el.howNote.textContent = text.howNote;
        if (!how.open) how.showModal();
        this.el.howTitle.focus();
      }

      /**
       * Lays a card at the top of the screen. It is an offer, never in the
       * way for long: the first thing the visitor does anywhere else puts it
       * away. With `href` the card is a link; `send` is a dare its button
       * sends on.
       */
      lay({ href = null, picture, line, more, send = null, label = "" }) {
        const { next, take } = this.el;
        this.setAttribute("theme", theme());
        if (href) take.href = href;
        else take.removeAttribute("href");
        if (FRAMED && href && !edition.versions.some((version) => version.path === href)) take.target = "_top";
        else take.removeAttribute("target");
        this.el.picture.src = picture;
        this.el.line.textContent = line;
        this.el.more.textContent = more;
        // Only a card that leads into a version shows the mark of something to play.
        next.classList.toggle("plain", !edition.versions.some((version) => version.path === href));
        this.toSend = send;
        Object.assign(this.el.send, { hidden: !send, textContent: label });
        this.el.away.setAttribute("aria-label", words().dismiss);
        this.putAway();
        void next.offsetWidth; // so a second card is dealt, not swapped
        next.classList.add("dealt");
        // Above everything on the page, also above a game that fills the screen, where the browser can.
        try {
          next.showPopover?.();
        } catch {
          /* It lies on the page instead. */
        }
        this.dealtAt = Date.now();
        return true;
      }

      /** Someone arrived on a dare: the number to beat is dealt before the first game. */
      challenge(dare) {
        if (!board || !dare) return false;
        this.dare = dare;
        const text = words();
        const more = !dare.day ? text.dareMore(edition.title) : dare.day === dayKey(Date.now()) ? text.dareToday : text.dareOld(dayName(dare.day, document.documentElement.lang || "en"));
        return this.lay({ picture: current.thumb, line: text.dare(targetOf(board, dare), dare.by), more });
      }

      /**
       * A game has ended. A game played on a dare is told how it stands
       * against it. Otherwise the next version is dealt, and a personal best
       * can be sent on as a dare.
       * @param {object|null} record  The result as the device keeps it, where it does.
       */
      deal(record = null) {
        if (this.el.dialog.open) return false;
        const text = words();
        if (this.dare) {
          const state = record ? standing(board, this.dare, record, dayKey(Date.now())) : "short";
          if (state) {
            const mine = record ? resultOf(board, record[orderOf(board)]) : null;
            const back = state === "beat" ? dareOf(board, record) : null;
            return this.lay({
              picture: current.thumb,
              line: text[state](targetOf(board, this.dare), this.dare.by),
              more: text[`${state}More`](mine),
              send: back,
              label: back ? text.sendBack(this.dare.by) : "",
            });
          }
        }
        // A version in a language the visitor does not read is offered last, and the card says what it is.
        const reads = (other) => readsVersion(other, navigator.languages ?? [navigator.language]);
        const version = nextVersion(edition.versions, edition.here, played, reads);
        if (!version || declined()) return false;
        // Someone who has played two versions and not said which did it best is asked that, once on
        // this device. The answer is given on the guide, where all versions stand side by side.
        const tried = edition.versions.filter(played).length;
        if (edition.poll && tried > 1 && !device.pick(edition.poll) && !device.wasAsked(edition.poll)) {
          device.setAsked(edition.poll);
          return this.lay({ href: `${edition.hub}#pick`, picture: current.thumb, line: text.best, more: text.bestMore(tried, edition.title) });
        }
        // A personal best is something to dare a friend with: the best of the day after a shared daily run, otherwise of all.
        const day = record && board?.daily ? (record[board.daily.field] ?? null) : null;
        const best = record && bestOf(day)?.id === record.id ? dareOf(board, record) : null;
        return this.lay({
          href: version.path,
          picture: version.thumb,
          line: text.next(version.model),
          more: reads(version) || !String(version.lang).toLowerCase().startsWith("de") ? text.nextMore(edition.title) : `${text.nextMore(edition.title)} ${text.german}.`,
          send: best,
          label: best ? text.send(targetOf(board, best)) : "",
        });
      }

      get dealt() {
        return this.el.next.classList.contains("dealt");
      }

      /** Something else was pressed: the card leaves, unless it has only just arrived. */
      elsewhere() {
        if (this.dealt && Date.now() - this.dealtAt > SETTLE) this.putAway();
      }

      putAway() {
        const { next } = this.el;
        next.classList.remove("dealt");
        try {
          if (next.matches(":popover-open")) next.hidePopover();
        } catch {
          /* It was not above the page. */
        }
      }
    },
  );
}

/* -------------------------------------------------------------- the page */

/**
 * The site's list of words a name may not contain (js/common/blocklist.js),
 * loaded here where the page has not done so. Answers undefined when it does
 * not arrive: a name is then not shown.
 */
function wordList(doc) {
  const have = () => (typeof offensiveWords !== "undefined" ? offensiveWords : undefined); // eslint-disable-line no-undef
  if (have()) return Promise.resolve(have());
  let script = doc.querySelector('script[src*="common/blocklist.js"]');
  if (!script) {
    script = Object.assign(doc.createElement("script"), { src: "/js/common/blocklist.js", async: true });
    doc.head.append(script);
  }
  return new Promise((resolve) => {
    const done = () => resolve(have());
    script.addEventListener("load", done, { once: true });
    script.addEventListener("error", done, { once: true });
    setTimeout(done, 3000);
  });
}

/**
 * Sets the sign up on an edition's page. Runs by itself when this file is
 * loaded there; the tests call it with a document of their own.
 */
export function start({ doc = document, device = createDevice() } = {}) {
  const edition = readEdition(doc);
  if (!edition) return null;
  edition.here = pathOf(edition.here);
  wantFonts();
  defineLayer(edition, device);
  const layer = doc.createElement(LAYER);
  (doc.body ?? doc.documentElement).append(layer);
  defineSign(edition, layer, device);
  if (!doc.querySelector(SIGN)) {
    const sign = doc.createElement(SIGN);
    sign.setAttribute("float", "");
    sign.setAttribute("fallback", "");
    doc.body.append(sign);
  }

  // The service is told what happened, as a count: a visit began, this edition was opened, and whether
  // it is a second version of its game in this visit (js/common/count.js).
  const key = edition.versions.find((version) => version.path === edition.here)?.key;
  const visit = device.arrive();
  const others = device.visited.filter((path) => path !== edition.here);
  const first = device.open(edition.here) && !!key;
  count([visitOf(visit), screenOf(visit), first && ["open", key], first && edition.versions.some((version) => others.includes(version.path)) && ["second", key]]);
  const playing = () => device.play(edition.here) && key && count([["play", key]]);
  layer.onSend = () => key && count([["dare", key]]);

  // Someone who arrives on a dare is dealt the number to beat. The name in the link is only shown
  // once the site's list of words is there to check it against.
  if (layer.board && new URLSearchParams(location.search).has("beat")) {
    wordList(doc).then((blocklist) => {
      const dare = readDare(location.search, layer.board, blocklist);
      if (!dare) return;
      if (first) count([["dared", key]]);
      layer.challenge(dare);
    });
  }

  // The site can be put on a Home Screen as an app. A browser that would offer that by itself, in a bar
  // across the game, is asked not to: the offer stays in its menu, as on the site's own pages (js/site.js).
  addEventListener("beforeinstallprompt", (event) => event.preventDefault());

  // Whatever is pressed outside the sign is the edition's: the first press
  // means it is being played, and any press puts the next card away.
  const ours = (event) => event.composedPath().some((node) => node.localName === SIGN || node.localName === LAYER);
  let touched = false;
  const press = (event) => {
    if (ours(event)) return;
    if (!touched) {
      touched = true;
      playing();
      for (const sign of doc.querySelectorAll(`${SIGN}[fallback]`)) sign.setAttribute("quiet", "");
    }
    layer.elsewhere();
  };
  for (const type of ["pointerdown", "keydown"]) addEventListener(type, press, { capture: true, passive: true });

  // The rankings say when a game has ended (js/rankings/rankings.js, finish).
  let waiting = 0;
  addEventListener("whattheai:finish", (event) => {
    playing();
    if (event.detail?.day) device.daily(event.detail.day);
    for (const sign of doc.querySelectorAll(`${SIGN}[fallback]`)) sign.removeAttribute("quiet");
    clearTimeout(waiting);
    const record = layer.board ? (device.records(layer.board.id).find((entry) => entry.id === event.detail?.id) ?? null) : null;
    waiting = setTimeout(() => layer.deal(record), DEAL_AFTER);
  });
  return layer;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => start(), { once: true });
  else start();
}

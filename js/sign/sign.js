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
//   The next    When a game ends, the site deals the next version as a card
//   card        at the top of the screen: "Now try GPT-6 Astra’s". It leaves
//               as soon as the visitor does anything else.
//
// The page generator (scripts/build-guides.py) writes what an edition needs
// to know into its head (#whattheai-edition) and loads this file there. The
// rankings tell the page when a game has ended ("whattheai:finish").
import { createDevice, nextVersion, pathOf } from "../common/device.js?v=2";
import { count, visitOf } from "../common/count.js?v=1";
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
  },
};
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
.switch svg { width: 15px; height: 15px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.count { display: none; font-variant-numeric: tabular-nums; }
@media (hover: hover) {
  .home:hover, .switch:hover { background: color-mix(in srgb, var(--on-c) 16%, transparent); }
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
/* Where the edition gave it no place, it cannot know when a game is on. Once something was pressed it steps back to its wordmark. */
:host([fallback][quiet]) .pill { height: 28px; opacity: 0.62; }
:host([fallback][quiet]) .home { padding: 0 11px; font-size: 12.5px; border-radius: 99px; }
:host([fallback][quiet]) .switch { display: none; }
@media (hover: hover) { :host([fallback][quiet]) .pill:hover { opacity: 1; } }
:host([fallback][quiet]) .pill:focus-within { opacity: 1; }
@media (prefers-reduced-motion: no-preference) { .pill { transition: opacity 0.2s ease, height 0.2s ease; } }
@media print { :host { display: none; } }
`;

const SIGN_MARKUP = `
<span class="pill" part="pill">
  <a class="home" href="/"><span aria-hidden="true">What the Ai</span></a>
  <button class="switch" type="button" aria-haspopup="dialog">${CARDS_ICON}<span class="model"></span><span class="count"></span></button>
</span>`;

function defineSign(edition, layer) {
  if (customElements.get(SIGN)) return;
  const current = edition.versions.find((version) => version.path === edition.here);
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
        root.querySelector(".model").textContent = current.model;
        root.querySelector(".count").textContent = String(edition.versions.length);
        const button = root.querySelector(".switch");
        button.setAttribute("aria-label", text.switchTo(edition.title, current.model, edition.versions.length));
        // A game often starts on any tap or key. What happens on the sign is the sign's.
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        button.addEventListener("click", () => layer.lineup(button));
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
footer { display: flex; flex-wrap: wrap; gap: 4px 22px; padding: 12px 24px calc(14px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); font-size: 0.95em; font-weight: 650; }
footer a { display: inline-flex; align-items: center; min-height: 40px; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
footer a.guide { flex: 1 1 100%; }

/* The next card: one version, dealt at the top of the screen when a game has ended. */
.next {
  position: fixed; inset: max(12px, env(safe-area-inset-top, 0px)) 0 auto 0; z-index: 2147483001;
  width: min(420px, 100% - 24px); height: auto; margin: 0 auto; padding: 0; border: 0; overflow: visible; background: none; color: var(--ink);
}
.next:not(.dealt) { display: none; }
.card {
  display: flex; align-items: center; gap: 4px; padding: 7px; border-radius: 16px; rotate: -1.1deg;
  background: var(--raised); box-shadow: 0 0 0 1.5px var(--ink), 0 8px 20px rgba(12, 14, 28, 0.3);
}
:host([theme="dark"]) .card { box-shadow: 0 0 0 1.5px var(--ink), 0 8px 24px rgba(0, 0, 0, 0.6); }
.take { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 13px; border-radius: 10px; text-decoration: none; }
.pic { position: relative; flex: none; width: 66px; border-radius: 10px; overflow: hidden; background: var(--c); }
.pic img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
/* every picture of a version is playable, and says so the same way */
.pic::after { content: ""; position: absolute; right: 5px; bottom: 5px; width: 24px; height: 24px; border-radius: 50%; background: rgba(12, 14, 28, 0.88) ${PLAY} center / 10px no-repeat; }
/* The card that asks which version did it best leads to the guide, not into a game. */
.next.asks .pic::after { display: none; }
.say { min-width: 0; }
.say strong { display: block; font: 800 1.24em/1.08 ${DISPLAY}; letter-spacing: -0.025em; text-wrap: balance; }
.say span { display: block; margin-top: 4px; font-size: 0.86em; line-height: 1.3; color: var(--soft); text-wrap: pretty; }
.away { flex: none; align-self: flex-start; width: 36px; height: 36px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--soft); }
.away svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
@media (hover: hover) { .away:hover { background: var(--page); color: var(--ink); } .take:hover strong { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; } }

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

const LAYER_MARKUP = `
<dialog class="look" aria-labelledby="title">
  <header class="block">
    <p class="sign"><a href="/">What the Ai</a></p>
    <h2 id="title" tabindex="-1"></h2>
    <p class="subtitle"></p>
    <button class="close" type="button">${CLOSE_ICON}</button>
  </header>
  <div class="body"><ol class="versions"></ol></div>
  <footer><a class="guide"></a><a class="all" href="/"></a><a class="compare" href="/models.html"></a></footer>
</dialog>
<div class="next look" popover="manual">
  <div class="card">
    <a class="take"><span class="pic"><img alt="" width="480" height="480" decoding="async" /></span><span class="say"><strong></strong><span></span></span></a>
    <button class="away" type="button">${CLOSE_ICON}</button>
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

function defineLayer(edition, device) {
  if (customElements.get(LAYER)) return;
  const current = edition.versions.find((version) => version.path === edition.here);
  const played = (version) => device.played(version.path, version.board);
  customElements.define(
    LAYER,
    class extends HTMLElement {
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        root.innerHTML = `<style>${LAYER_STYLE}</style>${LAYER_MARKUP}`;
        const $ = (selector) => root.querySelector(selector);
        this.el = { dialog: $("dialog"), title: $("h2"), subtitle: $(".subtitle"), close: $(".close"), versions: $(".versions"), guide: $(".guide"), all: $(".all"), compare: $(".compare"),
          next: $(".next"), take: $(".take"), picture: $(".pic img"), line: $(".say strong"), more: $(".say span"), away: $(".away") }; // prettier-ignore
        for (const look of root.querySelectorAll(".look")) {
          look.style.setProperty("--c", edition.color);
          look.style.setProperty("--on-c", inkOn(edition.color));
        }
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        const { dialog } = this.el;
        this.el.close.addEventListener("click", () => dialog.close());
        // A press on the dimmed page around the sheet closes it, as in the rankings.
        const outside = (event) => {
          const box = dialog.getBoundingClientRect();
          return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
        };
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (event) => (pressedOutside = outside(event)));
        dialog.addEventListener("click", (event) => pressedOutside && outside(event) && dialog.close());
        dialog.addEventListener("close", () => this.opener?.focus?.());
        this.el.away.addEventListener("click", () => {
          declined(true);
          this.putAway();
        });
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
        Object.assign(this.el.guide, { href: edition.hub, textContent: text.guide(edition.app) });
        this.el.all.textContent = text.all;
        this.el.compare.textContent = text.compare;
        if (!dialog.open) dialog.showModal();
        this.el.title.focus();
      }

      /**
       * Deals the next version as a card at the top of the screen. It is an
       * offer, never in the way for long: the first thing the visitor does
       * anywhere else puts it away.
       */
      deal() {
        const version = nextVersion(edition.versions, edition.here, played);
        if (!version || declined() || this.el.dialog.open) return false;
        // Someone who has played two versions and not said which did it best is asked that, once on
        // this device. The answer is given on the guide, where all versions stand side by side.
        const tried = edition.versions.filter(played).length;
        const ask = !!edition.poll && tried > 1 && !device.pick(edition.poll) && !device.wasAsked(edition.poll);
        if (ask) device.setAsked(edition.poll);
        const text = words();
        const { next } = this.el;
        this.setAttribute("theme", theme());
        this.el.take.href = ask ? `${edition.hub}#pick` : version.path;
        this.el.picture.src = ask ? current.thumb : version.thumb;
        this.el.line.textContent = ask ? text.best : text.next(version.model);
        this.el.more.textContent = ask ? text.bestMore(tried, edition.title) : text.nextMore(edition.title);
        next.classList.toggle("asks", ask);
        this.el.away.setAttribute("aria-label", text.dismiss);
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
  defineSign(edition, layer);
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
  count([visitOf(visit), first && ["open", key], first && edition.versions.some((version) => others.includes(version.path)) && ["second", key]]);
  const playing = () => device.play(edition.here) && key && count([["play", key]]);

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
    waiting = setTimeout(() => layer.deal(), DEAL_AFTER);
  });
  return layer;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => start(), { once: true });
  else start();
}

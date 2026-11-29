// The rankings panel: one sheet, the same in every game on whatthe.ai.
//
// It is the site's layer on top of a game, so it wears the site's look (ink
// on a pale page, or the dark version if the visitor chose that on the
// homepage) and never imitates the game underneath. The game's colour appears
// in two places only: the block at the top and the player's own row.
//
// The panel knows nothing about games or databases. rankings.js hands it the
// words, the lists to choose from and a function that returns the rows of one.

const TAG = "whattheai-rankings";
// The site's two typefaces and its ink. The list on a game's start screen (shortlist.js) wears them too.
export const DISPLAY = '"Bricolage Grotesque", "Arial Narrow", system-ui, sans-serif';
export const BODY = '"Hanken Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif';
const INK = "#14162b";

// A custom element's styles cannot declare fonts, so the page does it once.
const FONTS = `
@font-face { font-family: "Bricolage Grotesque"; src: url("/fonts/bricolage-grotesque-latin-wght-normal.woff2") format("woff2"); font-weight: 200 800; font-display: swap; }
@font-face { font-family: "Hanken Grotesk"; src: url("/fonts/hanken-grotesk-latin-wght-normal.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }`;

const STYLE = `
:host { all: initial; position: fixed; width: 0; height: 0; }
* { box-sizing: border-box; }
dialog {
  --page: #eef0f7; --ink: ${INK}; --soft: #555a78; --line: #cfd3e3; --raised: #ffffff; --focus: #2a3fd6;
  --c: #3d5cff; --on-c: #ffffff;
  display: none; flex-direction: column;
  width: min(520px, 100% - 32px); max-width: none; height: fit-content;
  max-height: min(760px, 100vh - 32px); max-height: min(760px, 100dvh - 32px);
  margin: auto; padding: 0; border: 0; border-radius: 28px; overflow: hidden;
  background: var(--raised); color: var(--ink);
  font: 400 16px/1.45 ${BODY}; text-align: left; -webkit-text-size-adjust: 100%;
  /* Games often switch text selection off for the whole page; a name still has to be typed here. */
  -webkit-user-select: text; user-select: text;
}
:host([theme="dark"]) dialog {
  --page: #0c0e1c; --ink: #eceeff; --soft: #a4a9c9; --line: #2a2e4a; --raised: #171a30; --focus: #a9b7ff;
}
dialog[open] { display: flex; }
dialog::backdrop { background: rgba(8, 10, 24, 0.66); }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
[hidden] { display: none !important; }

.block { position: relative; padding: 20px 76px 20px 24px; background: var(--c); color: var(--on-c); }
/* The site's wordmark, with the cursor it types with on the homepage. */
.sign { margin: 0 0 12px; font: 800 0.95em/1 ${DISPLAY}; letter-spacing: -0.03em; }
.sign::after { content: ""; display: inline-block; width: 3px; height: 0.9em; margin-left: 3px; vertical-align: -0.08em; background: currentColor; }
.block :focus-visible { outline-color: var(--on-c); }
h2 { margin: 0; font: 800 2.4em/0.95 ${DISPLAY}; letter-spacing: -0.04em; }
/* Focus starts on the title, where a stray Space or Enter does nothing. It is not a control. */
h2:focus { outline: none; }
.subtitle { margin: 8px 0 0; font-weight: 500; text-wrap: balance; }
.close {
  position: absolute; top: 14px; right: 14px; width: 44px; height: 44px; display: grid; place-items: center;
  padding: 0; border: 1.5px solid currentColor; border-radius: 50%; background: none;
}
.close svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }

.tabs { display: flex; gap: 4px; margin: 16px 24px 0; padding: 4px; border-radius: 99px; background: var(--page); }
.tabs button {
  flex: 1 1 0; min-width: 0; min-height: 40px; padding: 0 8px; border: 0; border-radius: 99px;
  background: none; color: var(--soft); font-weight: 600; white-space: nowrap;
}
.tabs button[aria-selected="true"] { background: var(--ink); color: var(--raised); }

.menus { display: flex; flex-wrap: wrap; gap: 10px; margin: 12px 24px 0; }
.menus label { flex: 1 1 140px; display: grid; gap: 4px; font-size: 0.86em; color: var(--soft); }
select, input {
  width: 100%; min-height: 44px; padding: 0 14px; border: 1.5px solid var(--line); border-radius: 14px;
  background: var(--raised); color: var(--ink); font-size: 16px;
}

.board { flex: 1 1 auto; min-height: 168px; overflow-y: auto; overscroll-behavior: contain; padding: 6px 24px 12px; }
ol { margin: 0; padding: 0; list-style: none; }
li {
  display: grid; grid-template-columns: minmax(2.6em, max-content) minmax(0, 1fr) auto; column-gap: 10px; align-items: baseline;
  padding: 11px 0; border-bottom: 1px solid var(--line);
}
.board li:last-child { border-bottom: 0; }
.place { font: 800 1em/1 ${DISPLAY}; color: var(--soft); font-variant-numeric: tabular-nums; }
.name { font-weight: 650; overflow-wrap: anywhere; }
.you { margin-left: 8px; padding: 1px 8px; border: 1.5px solid currentColor; border-radius: 99px; font-size: 0.75em; font-weight: 700; white-space: nowrap; }
.detail { grid-column: 2 / -1; font-size: 0.86em; color: var(--soft); }
.score { font: 800 1.12em/1 ${DISPLAY}; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
/* The podium is made of type: the first three places are simply set larger. */
li.top .place { color: var(--ink); font-size: 1.45em; }
li.top .name { font-size: 1.08em; }
li.top .score { font-size: 1.3em; }
li.first .place { font-size: 1.95em; }
li.first .name { font-size: 1.2em; font-weight: 700; }
li.first .score { font-size: 1.55em; }
/* The player's own row is the one other place the game's colour appears. */
li.focus { margin: 0 -12px; padding-inline: 12px; border-radius: 14px; border-bottom-color: transparent; background: var(--c); color: var(--on-c); }
li.focus .place, li.focus .detail { color: inherit; }
.status { margin: 26px 0 14px; color: var(--soft); text-wrap: pretty; }
.link { min-height: 44px; padding: 0; border: 0; background: none; color: var(--ink); font-weight: 650; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
.more { display: block; margin: 4px 0 0; }
/* Under a week's list: the best of the weeks before it. */
.past { margin: 26px 0 0; padding-top: 16px; border-top: 2px solid var(--ink); }
.past h3 { margin: 0 0 2px; font: 800 1.05em/1.2 ${DISPLAY}; letter-spacing: -0.01em; }
.past li { grid-template-columns: minmax(0, max-content) minmax(0, 1fr) auto; }
/* The weeks share their columns, so the names stand under one another. */
@supports (grid-template-columns: subgrid) {
  .winners { display: grid; grid-template-columns: max-content minmax(0, 1fr) auto; column-gap: 10px; }
  .winners li { grid-column: 1 / -1; grid-template-columns: subgrid; }
}
.when { font-size: 0.86em; font-weight: 600; color: var(--soft); white-space: nowrap; }
.note, .about { margin: 14px 0 4px; font-size: 0.86em; color: var(--soft); text-wrap: pretty; }
.note:not([hidden]) + .about { margin-top: 6px; }

footer { display: grid; gap: 6px; padding: 10px 24px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); }
footer:not(:has(> :not([hidden]))) { display: none; }
.pinned li { border-bottom: 0; }
.pinned.away { display: none; }
.who { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; }
.who span { color: var(--soft); }
.who strong { font-weight: 700; overflow-wrap: anywhere; }
form { display: grid; gap: 8px; }
form label { font-weight: 650; }
form p { margin: 0; font-size: 0.86em; color: var(--soft); }
form p.error { color: var(--ink); font-weight: 650; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 18px; }
.primary { min-height: 44px; padding: 0 22px; border: 0; border-radius: 99px; background: var(--ink); color: var(--raised); font-weight: 650; }
/* Names a game offers, for anyone who would rather tap than type. */
.ideas { display: grid; gap: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips button { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line); border-radius: 99px; background: none; font-weight: 600; }
.chips button[aria-pressed="true"] { border-color: var(--ink); background: var(--ink); color: var(--raised); }

/* The same sheet when a game only asks who is playing: the name, and nothing else. */
dialog.naming .tabs, dialog.naming .menus, dialog.naming .board, dialog.naming .pinned, dialog.naming .who { display: none; }
dialog.naming footer { padding-top: 20px; padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px)); border-top: 0; }

@media (max-width: 560px) {
  dialog { width: 100%; margin: auto 0 0; border-radius: 28px 28px 0 0; max-height: 90vh; max-height: min(90dvh, 100dvh - 20px); }
  /* On a phone the name sheet hangs from the top, clear of the keyboard. */
  dialog.naming { margin: 0 0 auto; border-radius: 0 0 28px 28px; }
  dialog.naming .block { padding-top: calc(20px + env(safe-area-inset-top, 0px)); }
  dialog.naming footer { padding-bottom: 20px; }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: rise 0.22s cubic-bezier(0.2, 0.8, 0.2, 1); }
  dialog[open]::backdrop { animation: fade 0.22s ease-out; }
}
@media (prefers-reduced-motion: no-preference) and (max-width: 560px) {
  dialog.naming[open] { animation-name: drop; }
}
@keyframes rise { from { opacity: 0; transform: translateY(18px); } }
@keyframes drop { from { opacity: 0; transform: translateY(-18px); } }
@keyframes fade { from { opacity: 0; } }
`;

const MARKUP = `
<dialog aria-labelledby="title">
  <header class="block">
    <p class="sign">What the Ai</p>
    <h2 id="title" tabindex="-1"></h2>
    <p class="subtitle"></p>
    <button class="close" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button>
  </header>
  <div class="tabs" role="tablist"></div>
  <div class="menus" hidden></div>
  <div class="board" id="board" role="tabpanel" tabindex="0">
    <ol class="rows"></ol>
    <p class="status" role="status"></p>
    <button class="link retry" type="button" hidden></button>
    <button class="link more" type="button" hidden></button>
    <section class="past" aria-labelledby="past-title" hidden>
      <h3 id="past-title"></h3>
      <ol class="winners"></ol>
    </section>
    <p class="note" hidden></p>
    <p class="about" hidden></p>
  </div>
  <footer>
    <ol class="pinned" hidden></ol>
    <div class="who">
      <span class="as"></span> <strong class="current"></strong>
      <button class="link rename" type="button"></button>
    </div>
    <form hidden novalidate>
      <label for="name"></label>
      <input id="name" autocomplete="nickname" spellcheck="false" maxlength="16" enterkeyhint="done" />
      <div class="ideas" hidden>
        <p class="ideas-label" id="ideas-label"></p>
        <div class="chips" role="group" aria-labelledby="ideas-label"></div>
      </div>
      <p class="help"></p>
      <p class="error" role="alert"></p>
      <div class="actions">
        <button class="primary" type="submit"></button>
        <button class="link cancel" type="button"></button>
      </div>
    </form>
  </footer>
</dialog>`;

// Whatever a game listens for on the page (a tap to restart, Space to pause,
// arrow keys to steer) must not hear what happens inside the panel. The one
// thing it does hear is a key being let go: a key held down when the panel
// opened would otherwise stay "down" in the game for good.
export const KEPT_INSIDE = [
  "keydown", "keypress", "click", "dblclick", "contextmenu", "wheel",
  "pointerdown", "pointerup", "pointermove", "pointercancel",
  "mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend", "touchcancel",
]; // prettier-ignore

/** Dark ink or white, whichever reads better on the game's colour. */
export function inkOn(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(String(hex).slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (!Number.isFinite(light)) return "#ffffff";
  return (light + 0.05) / 0.0589 > 1.05 / (light + 0.05) ? INK : "#ffffff";
}

/** The theme the visitor picked on the homepage, or the device's. */
export function theme() {
  try {
    const choice = localStorage.getItem("darkMode");
    if (choice === "true") return "dark";
    if (choice === "false") return "light";
  } catch {
    /* Storage is optional. */
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Declares the site's typefaces on the page, once. */
export function wantFonts() {
  if (document.getElementById("whattheai-rankings-fonts")) return;
  const fonts = document.createElement("style");
  fonts.id = "whattheai-rankings-fonts";
  fonts.textContent = FONTS;
  document.head.append(fonts);
}

function define() {
  if (customElements.get(TAG)) return;
  wantFonts();

  customElements.define(
    TAG,
    class extends HTMLElement {
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        root.innerHTML = `<style>${STYLE}</style>${MARKUP}`;
        const $ = (selector) => root.querySelector(selector);
        this.el = {
          dialog: $("dialog"), title: $("h2"), subtitle: $(".subtitle"), close: $(".close"),
          tabs: $(".tabs"), menus: $(".menus"), board: $(".board"), rows: $(".rows"), status: $(".status"),
          retry: $(".retry"), more: $(".more"), pinned: $(".pinned"), note: $(".note"), about: $(".about"),
          past: $(".past"), pastTitle: $(".past h3"), winners: $(".winners"),
          who: $(".who"), as: $(".as"), current: $(".current"), rename: $(".rename"),
          form: $("form"), label: $("form label"), input: $("input"), help: $(".help"), error: $(".error"),
          ideas: $(".ideas"), ideasLabel: $(".ideas-label"), chips: $(".chips"),
          save: $(".primary"), cancel: $(".cancel"),
        }; // prettier-ignore
        this.request = 0;
        const { dialog } = this.el;
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        this.el.close.addEventListener("click", () => dialog.close());
        // A press on the dimmed page around the sheet closes it. Both ends of
        // the press must be out there, so a drag that slips off does not.
        const outside = (event) => {
          const box = dialog.getBoundingClientRect();
          return (
            event.target === dialog &&
            (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
          );
        };
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (event) => (pressedOutside = outside(event)));
        dialog.addEventListener("click", (event) => pressedOutside && outside(event) && dialog.close());
        dialog.addEventListener("close", () => {
          if (dialog.open) return; // opened again before this arrived
          this.removeAttribute("open");
          this.request++;
          const done = this.view?.onClose;
          this.view = null;
          done?.();
        });
        this.el.retry.addEventListener("click", () => this.load());
        this.el.more.addEventListener("click", () => {
          this.limit = 100;
          this.load();
        });
        this.el.tabs.addEventListener("click", (event) => {
          const tab = event.target.closest("button");
          if (tab) this.pick(tab.dataset.tab);
        });
        this.el.tabs.addEventListener("keydown", (event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          const keys = this.view.tabs.map(([key]) => key);
          const next = keys[(keys.indexOf(this.tab) + step + keys.length) % keys.length];
          this.pick(next);
          this.el.tabs.querySelector('[aria-selected="true"]').focus();
          event.preventDefault();
        });
        this.el.menus.addEventListener("change", () => this.load());
        this.el.rename.addEventListener("click", () => this.edit(true));
        // Opened only for the name, the sheet has nothing to go back to: it closes.
        this.el.cancel.addEventListener("click", () => (this.view.naming ? dialog.close() : this.edit(false)));
        this.el.input.addEventListener("input", () => {
          this.el.error.textContent = "";
          this.chosen();
        });
        // A tap on an offered name takes it: no typing and no second button, so a small child can do it.
        this.el.chips.addEventListener("click", (event) => {
          const idea = event.target.closest("button");
          if (!idea) return;
          this.el.input.value = idea.textContent;
          this.el.form.dispatchEvent(new Event("submit", { cancelable: true }));
        });
        this.el.form.addEventListener("submit", (event) => {
          event.preventDefault();
          const result = this.view.player.set(this.el.input.value);
          if (!result.ok) {
            this.el.error.textContent = this.view.text.nameBlocked;
            this.el.input.focus();
            return;
          }
          if (this.view.naming) return dialog.close();
          this.edit(false);
          this.el.rename.focus();
        });
      }

      show(view) {
        const { el } = this;
        const { text } = view;
        this.view = view;
        this.tab = view.tabs.some(([key]) => key === view.tab) ? view.tab : view.tabs[0][0];
        this.limit = 25;
        this.setAttribute("theme", theme());
        el.dialog.style.setProperty("--c", view.color);
        el.dialog.style.setProperty("--on-c", inkOn(view.color));
        el.dialog.classList.toggle("naming", !!view.naming);
        el.title.textContent = view.naming ? text.nameTitle : text.title;
        el.subtitle.textContent = view.subtitle;
        el.close.setAttribute("aria-label", text.close);
        el.dialog.lang = text.locale; // read aloud in the language it is written in, whatever the page says
        el.retry.textContent = text.retry;
        el.tabs.replaceChildren(
          ...view.tabs.map(([key, label]) => {
            const tab = document.createElement("button");
            tab.type = "button";
            tab.dataset.tab = key;
            tab.textContent = label;
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-controls", "board");
            return tab;
          }),
        );
        // One list (a copy of the page, with this device's records) needs nothing to choose from.
        const choice = view.tabs.length > 1;
        el.tabs.hidden = !choice;
        el.board.setAttribute("role", choice ? "tabpanel" : "group");
        if (choice) el.board.removeAttribute("aria-labelledby");
        else el.board.setAttribute("aria-labelledby", "title");
        el.menus.hidden = !view.menus.length;
        el.menus.replaceChildren(
          ...view.menus.map((menu) => {
            const label = document.createElement("label");
            const select = document.createElement("select");
            select.name = menu.key;
            for (const [value, name] of menu.options) select.add(new Option(name, value));
            select.value = menu.value;
            label.append(menu.label, select);
            return label;
          }),
        );
        el.who.hidden = !view.player;
        el.form.hidden = true;
        el.as.textContent = text.playingAs;
        el.rename.textContent = text.change;
        el.label.textContent = text.nameLabel;
        el.help.textContent = text.nameHelp;
        el.save.textContent = text.save;
        el.cancel.textContent = text.cancel;
        const ideas = view.player ? (view.names ?? []) : [];
        el.ideas.hidden = !ideas.length;
        el.ideasLabel.textContent = text.nameIdeas;
        el.chips.replaceChildren(
          ...ideas.map((name) => {
            const idea = document.createElement("button");
            idea.type = "button";
            idea.textContent = name;
            return idea;
          }),
        );
        this.who();
        if (!el.dialog.open) {
          // Above a game that fills the screen, the sheet has to live inside it.
          const home = document.fullscreenElement ?? document.body;
          if (this.parentNode !== home) home.append(this);
          el.dialog.showModal();
          // Not on the close button: in games played with Space or Enter, the next key press would shut the panel.
          el.title.focus({ preventScroll: true });
          this.setAttribute("open", ""); // so a game can tell: whattheai-rankings[open]
        }
        if (!view.naming) return this.pick(this.tab);
        this.request++; // nothing is listed, so nothing is read
        this.edit(true);
      }

      who() {
        const { player, text } = this.view;
        if (player) this.el.current.textContent = player.name || text.anonymous;
      }

      edit(open) {
        const { el } = this;
        el.who.hidden = open;
        el.form.hidden = !open;
        el.pinned.classList.toggle("away", open);
        el.error.textContent = "";
        if (!open) return this.who();
        el.input.value = this.view.player.name;
        this.chosen();
        // Where a game offers names, the keyboard waits until the field is touched,
        // so it does not cover them on a phone.
        if (this.view.naming && !el.ideas.hidden) return el.title.focus({ preventScroll: true });
        el.input.focus();
        el.input.select();
      }

      /** Marks the offered name that is in the field, if one is. */
      chosen() {
        for (const idea of this.el.chips.children)
          idea.setAttribute("aria-pressed", String(idea.textContent === this.el.input.value.trim()));
      }

      pick(tab) {
        this.tab = tab;
        for (const button of this.el.tabs.children) {
          const on = button.dataset.tab === tab;
          button.setAttribute("aria-selected", String(on));
          button.tabIndex = on ? 0 : -1;
        }
        this.limit = 25;
        this.load();
      }

      async load() {
        const { el, view } = this;
        const request = ++this.request;
        const part = view.menus.length
          ? Object.fromEntries([...el.menus.querySelectorAll("select")].map((s) => [s.name, s.value]))
          : null;
        el.menus.hidden = !view.menus.length;
        el.rows.replaceChildren();
        el.pinned.hidden = el.note.hidden = el.about.hidden = el.retry.hidden = el.more.hidden = el.past.hidden = true;
        el.status.hidden = false;
        el.status.textContent = this.tab === "device" ? "" : view.text.loading;
        el.board.setAttribute("aria-busy", "true");
        let result, failure;
        try {
          result = await view.rows({ tab: this.tab, part, limit: this.limit });
        } catch (error) {
          failure = error;
        }
        if (request !== this.request) return; // a newer tab, or the sheet was closed
        el.board.removeAttribute("aria-busy");
        if (failure) {
          el.status.textContent = view.text.failed;
          el.retry.hidden = false;
          return;
        }
        el.rows.replaceChildren(...result.rows.map((entry, index) => this.row(entry, index)));
        el.status.hidden = result.rows.length > 0;
        el.status.textContent = result.rows.length ? "" : result.empty;
        el.more.hidden = !result.more;
        el.more.textContent = view.text.more(100);
        el.pinned.hidden = !result.pinned;
        if (result.pinned) el.pinned.replaceChildren(this.row(result.pinned, 99));
        el.past.hidden = !result.past;
        if (result.past) {
          el.pastTitle.textContent = result.past.title;
          el.winners.replaceChildren(...result.past.rows.map((entry) => this.winner(entry)));
        }
        el.note.hidden = !result.note;
        el.note.textContent = result.note ?? "";
        // How this game counts a score, where the game says.
        el.about.hidden = !result.about;
        el.about.textContent = result.about ?? "";
        if (this.limit === 25) el.board.scrollTop = 0;
      }

      /** A row of an earlier week: when it was, who won it, and with what. */
      winner(entry) {
        const item = document.createElement("li");
        const cell = (className, content) => {
          const span = document.createElement("span");
          span.className = className;
          span.textContent = content;
          return span;
        };
        item.append(cell("when", entry.when), cell("name", entry.name), cell("score", entry.score));
        if (entry.detail) item.append(cell("detail", entry.detail));
        return item;
      }

      row(entry, index) {
        const item = document.createElement("li");
        const classes = [index < 3 && "top", index === 0 && "first", entry.focus && "focus"].filter(Boolean);
        if (classes.length) item.className = classes.join(" ");
        const cell = (className, content) => {
          const span = document.createElement("span");
          span.className = className;
          span.textContent = content;
          return span;
        };
        const name = cell("name", entry.name);
        if (entry.mine) name.append(cell("you", this.view.text.you));
        item.append(cell("place", entry.place), name, cell("score", entry.score));
        if (entry.detail) item.append(cell("detail", entry.detail));
        return item;
      }
    },
  );
}

let panel = null;

/** Opens the panel. There is one per page; opening again replaces what it shows. */
export function openPanel(view) {
  if (typeof document === "undefined" || typeof customElements === "undefined") return null;
  define();
  panel ??= document.createElement(TAG);
  panel.show(view);
  return panel;
}

export function closePanel() {
  panel?.el.dialog.close();
}

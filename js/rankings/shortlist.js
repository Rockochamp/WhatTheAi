// The best of a board, on a game's start screen.
//
// A short list of a board's best results, the same in every game on
// whatthe.ai. Pressing it opens the rankings. Like the panel it is the site's
// own, so it wears the site's look, with the game's colour in its header. The
// game decides where the list stands and how many rows it has room for:
//
//   <whattheai-shortlist id="best"></whattheai-shortlist>
//   whattheai-shortlist { width: 320px; --rows: 10; }
//   @media (max-width: 560px) { whattheai-shortlist { --rows: 5; } }
//
// `tone="dark"` or `tone="light"` says which of the site's two looks suits the
// screen it stands on; without it the list follows the visitor's choice, as
// the panel does. Given 500 pixels of width or more, the list sets its rows
// in two columns, so ten of them need the height of five.
//
// The list knows nothing about games or databases. rankings.js hands it the
// words and a function that returns the rows.
import { BODY, DISPLAY, KEPT_INSIDE, inkOn, theme, wantFonts } from "./panel.js?v=4";

const TAG = "whattheai-shortlist";
/** Rows where the game says nothing. */
const ROWS = 10;
/** From this width on, the rows stand in two columns. */
const WIDE = 500;

const STYLE = `
:host { all: initial; display: block; min-width: 0; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.card {
  --ink: #14162b; --soft: #555a78; --line: #d3d7e6; --raised: #ffffff; --focus: #2a3fd6;
  --c: #3d5cff; --on-c: #ffffff;
  display: flex; flex-direction: column; overflow: hidden;
  border: 1px solid var(--line); border-radius: 20px;
  background: var(--raised); color: var(--ink);
  font: 400 15px/1.35 ${BODY}; text-align: left; -webkit-text-size-adjust: 100%;
  cursor: pointer; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent;
}
:host([tone="dark"]) .card { --ink: #eceeff; --soft: #a4a9c9; --line: #2f3454; --raised: #171a30; --focus: #a9b7ff; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
[hidden] { display: none !important; }

.block { display: flex; align-items: center; gap: 10px; padding: 9px 9px 9px 16px; background: var(--c); color: var(--on-c); }
h2 { flex: 1 1 auto; min-width: 0; margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 7px; font: 800 1.18em/1.15 ${DISPLAY}; letter-spacing: -0.03em; }
/* The site's wordmark, with the cursor it types with on the homepage. */
.sign { font-size: 0.8em; white-space: nowrap; }
.sign::after { content: ""; display: inline-block; width: 2.5px; height: 0.9em; margin-left: 3px; vertical-align: -0.08em; background: currentColor; }
.open {
  flex: none; width: 34px; height: 34px; display: grid; place-items: center; padding: 0;
  border: 1.5px solid currentColor; border-radius: 50%; background: none; color: inherit; cursor: pointer;
}
.open svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
.block :focus-visible { outline-color: var(--on-c); }
@media (hover: hover) { .card:hover .open { background: var(--on-c); color: var(--c); } }

.which { margin: 0; padding: 8px 16px 0; font-size: 0.82em; font-weight: 650; color: var(--soft); }
ol { margin: 0; padding: 3px 16px 0; list-style: none; }
li {
  display: grid; grid-template-columns: minmax(1.5em, max-content) minmax(0, 1fr) auto; column-gap: 9px; align-items: baseline;
  padding: 5px 0; border-bottom: 1px solid var(--line);
}
li:last-child { border-bottom: 0; }
/* Wide enough for two columns: first to fifth, sixth to tenth. Every row keeps its line, so both columns end alike. */
.card.wide ol { column-count: 2; column-gap: 32px; }
.card.wide li { break-inside: avoid; }
.card.wide li:last-child { border-bottom: 1px solid var(--line); }
.place { font: 800 0.95em/1 ${DISPLAY}; color: var(--soft); font-variant-numeric: tabular-nums; }
li.top .place { color: var(--ink); }
.name { min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.you { margin-left: 6px; padding: 0 6px; border: 1.5px solid currentColor; border-radius: 99px; font-size: 0.72em; font-weight: 700; }
.score { font: 800 1em/1 ${DISPLAY}; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.status { margin: 0; padding: 12px 16px 4px; font-size: 0.92em; color: var(--soft); text-wrap: pretty; }
/* While the rows are on their way the list keeps the room of a few, so less moves when they arrive. */
.card[aria-busy="true"] .status { min-height: 5.6em; }

footer { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 8px 16px 11px; font-size: 0.86em; color: var(--soft); }
.all { flex: none; color: var(--ink); font-weight: 650; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
.count { min-width: 0; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;

const MARKUP = `
<section class="card" aria-labelledby="title">
  <header class="block">
    <h2 id="title"><span class="sign">What the Ai</span><span class="title"></span></h2>
    <button class="open" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3L3.5 12.5" /></svg></button>
  </header>
  <p class="which" hidden></p>
  <ol class="rows"></ol>
  <p class="status" role="status"></p>
  <footer><span class="all"></span><span class="count"></span></footer>
</section>`;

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
        this.el = { card: $(".card"), title: $(".title"), open: $(".open"), which: $(".which"), rows: $(".rows"), status: $(".status"), all: $(".all"), count: $(".count") };
        this.request = 0;
        this.result = null;
        // A game often starts on any tap or key. What happens on the list is the list's.
        for (const type of KEPT_INSIDE) this.addEventListener(type, (event) => event.stopPropagation());
        this.el.card.addEventListener("click", () => this.view?.open());
      }

      /** Shows a board. `view` is what rankings.js knows about it. */
      show(view) {
        this.stop();
        this.view = view;
        if (!this.hasAttribute("tone")) this.setAttribute("tone", theme());
        this.el.card.style.setProperty("--c", view.color);
        this.el.card.style.setProperty("--on-c", inkOn(view.color));
        const again = () => this.refresh();
        const unwatch = view.watch?.(again);
        // Read when the list comes into view: when the page opens, and again each time the start
        // screen is back after a game. A read that is seconds old is answered from memory.
        const seen =
          typeof IntersectionObserver === "function"
            ? new IntersectionObserver((entries) => {
                this.inView = entries[entries.length - 1].isIntersecting;
                if (this.inView) this.load();
              })
            : null;
        // Where the browser cannot say whether the list is in view, it counts as being so.
        this.inView = !seen;
        seen?.observe(this);
        let waiting = 0;
        const resized = () => {
          clearTimeout(waiting);
          waiting = setTimeout(() => this.draw(), 150);
        };
        // Its own width says whether there is room for two columns.
        const measured = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.el.card.classList.toggle("wide", this.clientWidth >= WIDE)) : null;
        measured?.observe(this);
        addEventListener("resize", resized);
        addEventListener("online", again);
        this.stop = () => {
          unwatch?.();
          seen?.disconnect();
          measured?.disconnect();
          clearTimeout(waiting);
          removeEventListener("resize", resized);
          removeEventListener("online", again);
          this.request++;
          this.stop = () => {};
        };
        this.words();
        // Until it has been read (it is read once it is in view), the list says that it is on its way.
        this.result = null;
        this.el.rows.replaceChildren();
        this.el.count.textContent = "";
        this.el.card.setAttribute("aria-busy", "true");
        this.el.status.hidden = false;
        this.el.status.textContent = view.text().loading;
        if (!seen) this.load();
      }

      stop() {}

      /** How many rows the game has room for: `--rows` on the element, as its stylesheet set it. */
      get room() {
        const asked = parseInt(getComputedStyle(this).getPropertyValue("--rows"), 10);
        return Math.max(1, Math.min(25, Number.isFinite(asked) ? asked : ROWS));
      }

      words() {
        const text = this.view.text();
        this.el.card.lang = text.locale;
        this.el.title.textContent = text.title;
        this.el.open.setAttribute("aria-label", text.openRankings);
        this.el.all.textContent = text.all;
      }

      /**
       * Reads the board again if the list can be seen. One that cannot (the game is on, the page
       * is scrolled past it, the stylesheet hides it) reads when it comes into view, so it asks
       * the service for nothing nobody looks at.
       */
      refresh() {
        if (this.inView) this.load();
      }

      /** Reads the board and shows it. Asked for again while a read is on its way, the newer one counts. */
      async load() {
        const { el, view } = this;
        if (!view) return;
        const request = ++this.request;
        this.words();
        if (!this.result) {
          el.card.setAttribute("aria-busy", "true");
          el.status.hidden = false;
          el.status.textContent = view.text().loading;
        }
        let result, failed;
        try {
          result = await view.rows(25);
        } catch {
          failed = true;
        }
        if (request !== this.request) return;
        el.card.removeAttribute("aria-busy");
        if (failed) {
          // What was there stays. An empty list says why it is empty.
          if (!this.result) el.status.textContent = view.text().failed;
          return;
        }
        this.result = result;
        this.draw();
      }

      draw() {
        const { el, result, view } = this;
        if (!result || !view) return;
        this.words();
        const which = view.label?.() ?? "";
        el.which.hidden = !which;
        el.which.textContent = which;
        const rows = result.rows.slice(0, this.room);
        el.rows.replaceChildren(
          ...rows.map((entry, index) => {
            const item = document.createElement("li");
            if (index < 3) item.className = "top";
            const cell = (className, content) => {
              const span = document.createElement("span");
              span.className = className;
              span.textContent = content;
              return span;
            };
            const name = cell("name", entry.name);
            if (entry.mine) name.append(cell("you", view.text().you));
            item.append(cell("place", entry.place), name, cell("score", entry.score));
            return item;
          }),
        );
        el.status.hidden = rows.length > 0;
        el.status.textContent = rows.length ? "" : result.empty;
        el.count.textContent = result.note ?? "";
      }
    },
  );
}

/**
 * Makes `host`, a <whattheai-shortlist> of the game's page, show a board.
 * Answers { refresh(), stop() }: refresh() reads the board again (after the
 * game changed which board it means, or its language) if the list is in view,
 * stop() lets go of it.
 */
export function showShortlist(host, view) {
  if (typeof customElements === "undefined" || !host) return { refresh() {}, stop() {} };
  define();
  customElements.upgrade(host);
  host.show(view);
  return { refresh: () => host.refresh(), stop: () => host.stop() };
}

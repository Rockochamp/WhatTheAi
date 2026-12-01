#!/usr/bin/env node
// Draws the picture a shared link shows, one per edition and one per guide.
//
// A link to an edition used to show its game's cover, which for a third of the
// editions was the picture of another version. Here every edition gets its
// own: the game's name, the model that built it, and the hand of cards from
// the homepage with this edition's own picture in front. A guide shows the
// hand as the guide itself opens it.
//
//   node scripts/share-images.cjs            draw the ones that are missing
//   node scripts/share-images.cjs --all      draw every one again
//
// The pictures go to images/share/ as 1200×630 JPEG: an edition's is named
// after its tile picture (images/thumbs/cosmic-fable.webp gives
// cosmic-fable.jpg), a guide's after its folder (guide-cosmic_dodge.jpg).
// scripts/build-guides.py names them in the pages once they exist. Draw them
// after adding an edition, changing a tile picture or renaming a model.
//
// The logo is asked for with a query because Playwright keeps a plain
// favicon.ico away from the page.
//
// Needs Playwright with Chromium (`npm install playwright`, or the one a
// Claude Code cloud session already has). Nothing is fetched from the network.
const { chromium } = require("playwright");
const { existsSync, mkdirSync, readFileSync } = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "images/share");
const ORIGIN = "http://whattheai.local";
const COUNT = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const count = (n) => COUNT[n] ?? String(n);

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const baseName = (file) => path.basename(file.split("?")[0]).replace(/\.\w+$/, "");

/** What to draw: [{ file, title, by, more, color, cards: [{ model, thumb }] }], the last card lying in front. */
function pictures(catalog) {
  const list = [];
  for (const game of catalog) {
    const n = game.versions.length;
    const card = (version) => ({ model: version.model, thumb: version.thumb });
    list.push({
      file: `guide-${path.basename(path.dirname(game.hub))}.jpg`,
      title: game.name,
      by: n > 1 ? `as ${count(n)} models built it` : `as ${game.versions[0].model} built it`,
      more: "Every version is free to play at whatthe.ai",
      color: game.color,
      cards: game.versions.map(card).reverse(),
    });
    for (const version of game.versions) {
      const others = game.versions.filter((other) => other !== version);
      list.push({
        file: `${baseName(version.thumb)}.jpg`,
        title: game.name,
        by: `as ${version.model} built it`,
        more: n > 1 ? `One of ${count(n)} versions to play at whatthe.ai` : "Free to play at whatthe.ai",
        color: game.color,
        cards: [...others.map(card).reverse(), card(version)],
      });
    }
  }
  return list;
}

function page(picture) {
  const n = picture.cards.length;
  const cards = picture.cards
    .map((card, i) => `<li style="--i: ${i}"><span>${escape(card.model)}</span><img src="${escape(card.thumb)}" alt="" /></li>`)
    .join("");
  return `<!doctype html><meta charset="utf-8" />
<style>
@font-face { font-family: "Bricolage Grotesque"; src: url("/fonts/bricolage-grotesque-latin-wght-normal.woff2") format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Hanken Grotesk"; src: url("/fonts/hanken-grotesk-latin-wght-normal.woff2") format("woff2"); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; display: grid; grid-template-columns: 1fr 540px; gap: 56px; padding: 45px 45px 45px 64px;
  background: #eef0f7; color: #14162b; font-family: "Hanken Grotesk", sans-serif; }
.words { display: flex; flex-direction: column; min-width: 0; padding: 6px 0 4px; }
.brand { display: flex; align-items: center; gap: 12px; font: 800 30px/1 "Bricolage Grotesque", sans-serif; letter-spacing: -0.02em; }
.brand img { width: 40px; height: 40px; }
.brand i { width: 4px; height: 30px; margin-left: -8px; border-radius: 2px; background: #3d4bd8; }
h1 { margin-top: auto; font: 800 88px/0.95 "Bricolage Grotesque", sans-serif; letter-spacing: -0.035em; text-wrap: balance; }
.by { margin-top: 18px; font-size: 36px; font-weight: 650; line-height: 1.15; letter-spacing: -0.01em; text-wrap: balance; }
.more { margin-top: auto; font-size: 24px; font-weight: 550; color: #4d5170; }
ol { --n: ${n}; --w: 250px; --pad: 28px; --tab: 44px; --frame: 8px; --step: min(calc((540px - 2 * var(--pad) - var(--w)) / max(var(--n) - 1, 1)), 100px);
  position: relative; list-style: none; padding: 0; height: 540px; border-radius: 44px; background: ${picture.color}; }
li { position: absolute; width: var(--w); padding: 0 var(--frame) var(--frame); border-radius: 18px; background: #fff;
  left: calc((540px - var(--w) - (var(--n) - 1) * var(--step)) / 2 + var(--i) * var(--step));
  top: calc((540px - var(--w) - var(--tab) + var(--frame) - (var(--n) - 1) * var(--tab)) / 2 + var(--i) * var(--tab));
  rotate: calc((var(--i) - (var(--n) - 1) / 2) * 1.3deg);
  box-shadow: 0 0 0 2px #14162b, 0 10px 24px rgba(12, 14, 28, 0.3); }
li span { display: flex; align-items: center; height: var(--tab); padding: 0 5px; font-size: 18px; font-weight: 750; line-height: 1.05; white-space: nowrap; overflow: hidden; }
li img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 11px; }
li:last-child::after { content: ""; position: absolute; right: 18px; bottom: 18px; width: 44px; aspect-ratio: 1; border-radius: 50%;
  background: rgba(12, 14, 28, 0.88) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath fill='%23fff' d='M3.2 1.6v8.8L10.4 6z'/%3E%3C/svg%3E") center / 38% no-repeat; }
</style>
<div class="words">
<p class="brand"><img src="/images/favicon.ico?drawn" alt="" />What the Ai<i></i></p>
<h1>${escape(picture.title)}</h1>
<p class="by">${escape(picture.by)}</p>
<p class="more">${escape(picture.more)}</p>
</div>
<ol>${cards}</ol>`;
}

(async () => {
  const all = process.argv.includes("--all");
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "seo/catalog.json"), "utf8"));
  const todo = pictures(catalog).filter((picture) => all || !existsSync(path.join(OUT, picture.file)));
  if (!todo.length) return console.log("Every picture is there. Pass --all to draw them again.");
  mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  let html = "";
  // The page and everything it names come from this folder; nothing else is reachable.
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    return file.startsWith(ROOT + path.sep) && existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  const tab = await context.newPage();
  for (const picture of todo) {
    html = page(picture);
    await tab.goto(ORIGIN + "/", { waitUntil: "load" });
    await tab.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
      // A long name is set smaller until it stays on three lines beside the cards.
      const title = document.querySelector("h1");
      for (let size = 88; size > 48 && (title.scrollWidth > title.clientWidth || title.offsetHeight > size * 0.95 * 3 + 2); size -= 4) title.style.fontSize = `${size - 4}px`;
    });
    await tab.screenshot({ path: path.join(OUT, picture.file), type: "jpeg", quality: 84 });
    console.log(picture.file);
  }
  await browser.close();
  console.log(`Drew ${todo.length} picture${todo.length === 1 ? "" : "s"} into images/share/. Run scripts/build-guides.py to name them in the pages.`);
})();

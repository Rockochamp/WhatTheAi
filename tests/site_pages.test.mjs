// The site's own pages, as scripts/build-guides.py writes them: the homepage,
// the guides and the model comparison. What they promise is checked against
// the catalog (seo/catalog.json), which is where every edition is declared.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name, "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const home = page("index.html");
const css = page("css/site.css");
const unescape = (text) => text.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

/** How well two colours read on each other, as WCAG measures it. */
function contrast(a, b) {
  const light = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("every version shows a picture of its own", () => {
  for (const game of catalog) {
    const pictures = game.versions.map((version) => version.thumb);
    assert.equal(new Set(pictures).size, pictures.length, `${game.name}: two versions share a picture. A tile shows what its version looks like, so a new edition needs its own (480×480 WebP in images/thumbs/).`);
    for (const picture of pictures) assert.ok(existsSync(root + picture.split("?")[0]), `${picture} is missing`);
  }
});

test("the homepage shows every game as a line-up: all its versions, in the catalog's order, each with its picture and its model", () => {
  const items = home.split('<article class="game-item"').slice(1).map((item) => item.split("</article>")[0]);
  assert.equal(items.length, catalog.length);
  items.forEach((item, i) => {
    const game = catalog[i];
    const takes = [...item.matchAll(/<li class="take"><a href="([^"]+)"[^>]*><span class="screen"(?: data-clip="[^"]+")?><img src="([^"]+)" alt="" width="480" height="480"[^>]*\/>(?:<span class="tongue" lang="[^"]+">[^<]+<\/span>)?<\/span><span class="visually-hidden">([^<]+), <\/span><span class="who">([^<]+)<\/span>/g)];
    assert.deepEqual(takes.map(([, href]) => href), game.versions.map((version) => version.path), game.name);
    assert.deepEqual(takes.map(([, , src]) => unescape(src)), game.versions.map((version) => version.thumb), game.name);
    assert.deepEqual(takes.map(([, , , , model]) => unescape(model)), game.versions.map((version) => version.model), game.name);
    for (const [, , , name] of takes) assert.equal(unescape(name), game.name, "a tile's link names the game too, for someone who hears the page");
    assert.ok(item.includes(`<a href="${game.hub}">`), `${game.name} links to its guide`);
  });
  const most = Math.max(...catalog.map((game) => game.versions.length));
  assert.match(home, new RegExp(`<section class="collection" id="games"[^>]* style="--cols: ${most}">`), "the tiles are sized so that the game with the most versions fills the row");
});

test("the pile on the homepage is one game as each model built it, the first-listed version in front", () => {
  const figure = home.match(/<figure class="hand" id="hand" style="--c: (#[0-9a-f]{6}); --on-c: (#[0-9a-f]{6}); --n: (\d+); --most: (\d+)">\n<ol>(.*?)<\/ol>\n<figcaption><span id="hand-caption"><a href="([^"]+)">/s);
  assert.ok(figure, "the pile is there");
  const [, color, , n, most, list, hub] = figure;
  const game = catalog.find((entry) => entry.hub === hub);
  assert.ok(game, "its caption names a game of the catalog");
  assert.equal(color, game.color);
  const cards = [...list.matchAll(/<li style="--i: (\d+)"><a href="([^"]+)" aria-label="([^"]+)"(?: data-clip="[^"]+")?><span>[^<]+<\/span><img src="([^"]+)"[^>]*?( fetchpriority="high")? \/><\/a><\/li>/g)];
  assert.equal(cards.length, Number(n));
  assert.deepEqual(cards.map(([, i]) => Number(i)), cards.map((_, i) => i));
  assert.deepEqual(cards.map(([, , href]) => href), game.versions.map((version) => version.path).reverse(), "the last card in the list lies in front, and that is the game's first version");
  assert.deepEqual(cards.map(([, , , name]) => unescape(name)), game.versions.map((version) => `${game.name} by ${version.model}`).reverse(), "a card's link names the game as well as the model");
  assert.deepEqual(cards.map((card) => !!card[5]), cards.map((_, i) => i === cards.length - 1), "the picture in front is the one the browser fetches first");
  assert.equal(Number(most), Math.max(...catalog.map((entry) => entry.versions.length)), "the pile keeps the room of the largest game, so dealing another one moves nothing");
  const newest = Math.max(...catalog.map((entry) => Date.parse(entry.updated)));
  assert.equal(Date.parse(game.updated), newest, "it opens with the game that changed last");
  assert.match(home, /<button class="deal" id="deal" type="button" hidden>Deal another game<\/button>/, "the button for another game appears only once the script can deal");
  const surprise = home.match(/<a class="button" id="surprise" href="([^"]+)">/);
  assert.ok(catalog.some((entry) => entry.versions.some((version) => version.path === surprise?.[1])), "without the script, Surprise me still opens a version");
});

test("every guide opens with the pile of its own versions", () => {
  for (const game of catalog) {
    const guide = page(game.hub.slice(1));
    const figure = guide.match(/<figure class="hand" style="--n: (\d+); --most: (\d+)"><ol>(.*?)<\/ol><figcaption>([^<]+)<\/figcaption><\/figure>/s);
    assert.ok(figure, game.name);
    assert.equal(Number(figure[1]), game.versions.length);
    assert.equal(figure[2], figure[1]);
    assert.deepEqual([...figure[3].matchAll(/<a href="([^"]+)" aria-label="[^"]+"(?: data-clip="[^"]+")?><span>([^<]+)<\/span>/g)].map(([, href]) => href), game.versions.map((version) => version.path).reverse());
    assert.match(guide, new RegExp(`<section class="hero guide-hero" style="--c: ${game.color}; --on-c: #[0-9a-f]{6}">`));
  }
});

test("the ink on a game's colour is the one that reads better there, and reads well enough for small type", () => {
  const pairs = new Map([...home.matchAll(/--c: (#[0-9a-f]{6}); --on-c: (#[0-9a-f]{6})/g)].map(([, color, ink]) => [color, ink]));
  assert.equal(pairs.size, catalog.length);
  for (const [color, ink] of pairs) {
    const other = ink === "#ffffff" ? "#14162b" : "#ffffff";
    assert.ok(["#ffffff", "#14162b"].includes(ink));
    assert.ok(contrast(ink, color) >= contrast(other, color), `${color}: ${ink} reads worse than ${other}`);
    assert.ok(contrast(ink, color) >= 4.5, `${color} with ${ink}: ${contrast(ink, color).toFixed(2)}`);
  }
});

test("the comparison stays a table for a screen reader when a narrow screen lays it out as a grid", () => {
  const models = page("models.html");
  const table = models.match(/<table class="matrix" role="table">.*?<\/table>/s)?.[0];
  assert.ok(table);
  assert.equal((table.match(/<tr role="row"/g) ?? []).length, (table.match(/<tr\b/g) ?? []).length);
  assert.equal((table.match(/<td\b/g) ?? []).length, (table.match(/<td [^>]*role="cell"/g) ?? []).length);
  assert.equal((table.match(/<th\b/g) ?? []).length, (table.match(/<th [^>]*role="(columnheader|rowheader)"/g) ?? []).length);
  assert.equal((table.match(/role="rowgroup"/g) ?? []).length, 3);
  assert.equal((table.match(/<tr role="row" style="--c: #[0-9a-f]{6}; --on-c: #[0-9a-f]{6}">/g) ?? []).length, catalog.length, "a row for every game, in its colour");
  // every edition is in it, once, with its picture
  const editions = catalog.flatMap((game) => game.versions.map((version) => version.path));
  for (const path of editions) assert.equal(table.split(`<a href="${path}"`).length - 1, 1, path);
});

test("the site's pages are read ahead when a link is aimed at, and change into each other without a flash", () => {
  for (const name of ["index.html", "models.html", "about.html", "404.html", "games/cosmic_dodge/index.html", "apps/agi_barometer/index.html"]) {
    const rules = page(name).match(/<script type="speculationrules">(.*?)<\/script>/s);
    assert.ok(rules, name);
    const { prefetch } = JSON.parse(rules[1]);
    assert.equal(prefetch.length, 1);
    assert.equal(prefetch[0].eagerness, "moderate", "on intent, not for every link on the page");
    assert.ok(JSON.stringify(prefetch[0].where).includes("target=_blank"), "links that leave the site are left alone");
  }
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition \{\s*navigation: auto;/, "only for visitors who have not asked for less movement");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*\{[^}]*\}\s*\* \{\s*transition: none !important;\s*animation: none !important;/);
});

test("no page of the site asks for a script, style or font from another address", () => {
  for (const name of ["index.html", "models.html", "about.html", "404.html", ...catalog.map((game) => game.hub.slice(1))]) {
    const html = page(name);
    const asks = [...html.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)="(https?:\/\/[^"]+)"/g)].map(([, url]) => url).filter((url) => !/^https:\/\/whatthe\.ai\//.test(url));
    // Cloudflare Web Analytics on the homepage is the one thing loaded from elsewhere.
    assert.deepEqual(asks.filter((url) => !url.startsWith("https://static.cloudflareinsights.com/")), [], name);
  }
});

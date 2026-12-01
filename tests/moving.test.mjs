// The moving pictures (js/moving.js): three seconds of an edition being
// played, in place of its still picture. What decides whether and which
// picture moves is checked here as plain functions; where a page says that a
// picture has a clip is read from the pages as they are generated, and
// compared with the recordings in images/clips.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { IN_VIEW, ROUNDS, ZONES, allowed, clipOf, nearest } from "../js/moving.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name.replace(/^\//, ""), "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const all = catalog.flatMap((game) => game.versions.map((version) => ({ game, version })));
/** The name an edition's recording carries: that of its tile picture. */
const nameOf = (version) => version.thumb.split("?")[0].split("/").pop().replace(/\.\w+$/, "");
const recorded = readdirSync(root + "images/clips").filter((file) => file.endsWith(".mp4")).map((file) => file.slice(0, -4));
const clipFor = (version) => (recorded.includes(nameOf(version)) ? `/images/clips/${nameOf(version)}.mp4` : null);
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* --------------------------------------------- whether a picture may move */

test("pictures move only for a visitor who did not ask for less movement or less data", () => {
  assert.equal(allowed(), true);
  assert.equal(allowed({ reduced: false, saveData: false, effectiveType: "4g" }), true);
  assert.equal(allowed({ reduced: true }), false);
  assert.equal(allowed({ saveData: true }), false);
  assert.equal(allowed({ effectiveType: "2g" }), false);
  assert.equal(allowed({ effectiveType: "slow-2g" }), false);
  assert.equal(allowed({ effectiveType: undefined }), true);
});

test("a clip is one of the site's own recordings, and nothing else", () => {
  assert.equal(clipOf("/images/clips/cosmic-fable.mp4"), "/images/clips/cosmic-fable.mp4");
  assert.equal(clipOf("/images/clips/leo_smash_race.mp4"), "/images/clips/leo_smash_race.mp4");
  for (const other of [undefined, null, "", 7, "https://example.com/images/clips/a.mp4", "//example.com/images/clips/a.mp4", "/images/clips/../../a.mp4", "/images/clips/a.mp4?x=1", "/images/thumbs/a.webp", "/images/clips/a.webm", "javascript:alert(1)"]) {
    assert.equal(clipOf(other), null, String(other));
  }
});

/* ------------------------------------------------- which picture moves */

test("on a touch screen the picture nearest the middle of the screen is the one that moves", () => {
  const view = { width: 390, height: 844 };
  const box = (left, top, size = 150) => ({ left, top, width: size, height: size });
  assert.equal(nearest([], view), -1);
  assert.equal(nearest([box(20, 40), box(120, 340), box(20, 660)], view), 1);
  assert.equal(nearest([box(20, 340), box(180, 340)], view), 1, "of two in a row, the one closer to the middle");
  // a row that scrolls sideways: the tile that left the screen no longer counts
  assert.equal(nearest([box(-140, 340), box(230, 340)], view), 1);
  assert.equal(nearest([box(120, -120), box(120, 800)], view), -1, "a picture that is mostly off the screen is not looked at");
  assert.equal(nearest([{ left: 100, top: 300, width: 0, height: 0 }], view), -1, "nor one that is not laid out");
  // just enough of it on the screen, and just too little
  const size = 100;
  assert.equal(nearest([box(0, view.height - size * IN_VIEW, size)], view), 0);
  assert.equal(nearest([box(0, view.height - size * IN_VIEW + 1, size)], view), -1);
});

test("a clip nobody pointed at plays twice and then rests", () => {
  assert.equal(ROUNDS, 2);
  for (const zone of [".take", ".hand li", ".version-list > li"]) assert.ok(ZONES.split(", ").includes(zone), zone);
});

/* ------------------------------------------------ what the pages say */

test("every recording belongs to an edition, and is small enough to be fetched on a whim", () => {
  const names = all.map(({ version }) => nameOf(version));
  assert.ok(recorded.length > 0);
  for (const name of recorded) {
    assert.ok(names.includes(name), `images/clips/${name}.mp4 is not named after a tile picture`);
    const size = statSync(`${root}images/clips/${name}.mp4`).size;
    assert.ok(size > 2000 && size <= 150_000, `${name}.mp4 is ${size} bytes`);
  }
});

test("the recorder has a recipe only for editions of the catalogue", () => {
  const script = page("scripts/moving-pictures.cjs");
  const recipes = script.slice(script.indexOf("const RECIPES = {"), script.indexOf("\n};", script.indexOf("const RECIPES = {")));
  const named = [...recipes.matchAll(/^ {2}"?([\w-]+)"?: \{/gm)].map(([, name]) => name);
  assert.ok(named.length >= recorded.length);
  const names = all.map(({ version }) => nameOf(version));
  for (const name of named) assert.ok(names.includes(name), `a recipe for ${name}, which is no tile picture`);
  for (const name of recorded) assert.ok(named.includes(name), `${name}.mp4 has no recipe, so it could not be recorded again`);
});

test("a tile on the homepage names its recording, and a tile without one names none", () => {
  const home = page("index.html");
  for (const { game, version } of all) {
    const tile = home.match(new RegExp(`<li class="take"><a href="${escaped(version.path)}"[^>]*><span class="screen"( data-clip="([^"]+)")?><img `));
    assert.ok(tile, `${game.name} by ${version.model}`);
    assert.equal(tile[2] ?? null, clipFor(version), `${game.name} by ${version.model}`);
  }
});

test("on a guide the pile and the list of versions name the same recordings", () => {
  for (const game of catalog) {
    const guide = page(game.hub);
    for (const version of game.versions) {
      const card = guide.match(new RegExp(`<a href="${escaped(version.path)}" aria-label="[^"]+"( data-clip="([^"]+)")?><span>`));
      const shot = guide.match(new RegExp(`<a class="shot" href="${escaped(version.path)}" tabindex="-1" aria-hidden="true"( data-clip="([^"]+)")?><img `));
      assert.ok(card && shot, `${game.name} by ${version.model}`);
      assert.equal(card[2] ?? null, clipFor(version), `the card of ${game.name} by ${version.model}`);
      assert.equal(shot[2] ?? null, clipFor(version), `the picture of ${game.name} by ${version.model}`);
    }
    // the builds in order are a second look at the same versions: they stay still
    const timeline = guide.match(/<section class="timeline".*?<\/section>/s)?.[0] ?? "";
    assert.ok(!timeline.includes("data-clip"), game.name);
  }
});

test("every address a page names as a recording is one, and the pages with moving pictures load the script for them", () => {
  const moving = ["index.html", "models.html", ...catalog.map((game) => game.hub)];
  for (const name of moving) {
    const html = page(name);
    const clips = [...html.matchAll(/ data-clip="([^"]+)"/g)].map(([, clip]) => clip);
    assert.ok(clips.length > 0, name);
    for (const clip of clips) {
      assert.equal(clipOf(clip), clip, `${name}: ${clip}`);
      assert.ok(recorded.includes(clip.slice("/images/clips/".length, -4)), `${name}: ${clip} is missing`);
    }
    assert.equal((html.match(/<script type="module" src="\/js\/moving\.js\?v=\d+"><\/script>/g) ?? []).length, 1, name);
  }
  for (const name of ["about.html", "404.html", "numbers.html", "side-by-side.html"]) {
    assert.ok(!page(name).includes("data-clip"), name);
    assert.ok(!page(name).includes("/js/moving.js"), name);
  }
});

test("a pile dealt on the homepage takes its recordings along", () => {
  const site = page("js/site.js");
  assert.match(site, /clip: a\.querySelector\("\[data-clip\]"\)\?\.dataset\.clip/);
  assert.match(site, /if \(card\.clip\) link\.dataset\.clip = card\.clip;/);
});

test("a moving picture lies over its still and under what the picture is marked with, and stays out of the way of a click", () => {
  const css = page("css/site.css");
  const rule = css.match(/\n\.clip \{([^}]*)\}/)?.[1] ?? "";
  for (const line of ["position: absolute;", "opacity: 0;", "pointer-events: none;", "object-fit: cover;"]) assert.ok(rule.includes(line), line);
  assert.match(css, /\n\.moving > \.clip \{\s*opacity: 1;\s*\}/);
});

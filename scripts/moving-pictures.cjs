#!/usr/bin/env node
// Records the moving picture of an edition: three seconds of it being played.
//
// A tile on the homepage shows a still picture of its version. Where this
// script has recorded one, the tile can also show the version in motion
// (js/moving.js): the edition is opened in a real browser, started and
// played by the recipe below, and three seconds of that are kept, silent.
// Nothing is staged: what moves is the edition's own page.
//
//   node scripts/moving-pictures.cjs                record the ones that are missing
//   node scripts/moving-pictures.cjs --all          record every one again
//   node scripts/moving-pictures.cjs cosmic-fable   record this one again (names as in images/thumbs/)
//   ... --sheet <folder>                            also write three frames of each as a picture, to look at
//
// The clips go to images/clips/ as 360×360 MP4 (H.264, no sound), named
// after the edition's tile picture: images/thumbs/cosmic-fable.webp gives
// images/clips/cosmic-fable.mp4. scripts/build-guides.py names a clip in the
// pages once it exists. An edition without a recipe keeps its still picture.
//
// To add an edition: give it a recipe (how it is started, how it is played,
// and when the three seconds begin), record it, and look at the result. A
// game can end badly in three seconds; record it again or move `from`.
//
// An edition that is too heavy to draw at speed without a graphics card can
// be filmed picture by picture instead (`film` in its recipe): the page's
// clock is held and moved on by a 24th of a second for each picture, so the
// clip shows the page as a machine that keeps up with it shows it.
//
// Needs Playwright with Chromium and ffmpeg. The pages are served from this
// folder. An edition that loads a font or a library from another site gets
// it from there, so that it looks the way visitors see it; nothing else is
// fetched, the visit counter is kept out, and off whatthe.ai an edition sends
// nothing to the site's service. On a machine that cannot reach those sites,
// WHATTHEAI_MIRROR names a folder that holds their files as
// <folder>/<host>/<path>, and they are read from there.
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "images/clips");
const ORIGIN = "http://whattheai.local";
const MIRROR = process.env.WHATTHEAI_MIRROR || null;
/** Where a file of another site would lie in the mirror. */
const mirrored = (url) => path.join(MIRROR, url.hostname, decodeURIComponent(url.pathname) + (url.search ? `@${encodeURIComponent(url.search)}` : ""));
/** The edition is played at this size and kept at half of it. */
const VIEW = 720;
const SIZE = 360;
const SECONDS = 3;
const FPS = 24;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".m4a": "audio/mp4" }; // prettier-ignore

const baseName = (file) => path.basename(file.split("?")[0]).replace(/\.\w+$/, "");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------ how to play */

/** Presses the button with this name, or the element a selector finds. */
const press = (what) => async (page) => {
  const target = (typeof what === "string" ? page.locator(what) : page.getByRole("button", { name: what })).first();
  try {
    await target.click({ timeout: 2500 });
  } catch {
    await target.evaluate((element) => element.click()); // something lies over it; it is pressed all the same
  }
};

/** Presses what a selector finds without bringing it into view, so the picture stays where it is. */
const quietly = (selector) => (page) => page.evaluate((found) => document.querySelector(found)?.click(), selector);

/** Types into a field. */
const fill = (selector, value) => (page) => page.locator(selector).first().fill(value, { timeout: 1500 });

/** Back to the top of the page, where a game that is played in a form shows its scene. */
const top = (page) => page.evaluate(() => scrollTo(0, 0));

/** Two ways of playing at once. */
const both = (one, other) => (page, ms) => Promise.all([one(page, ms), other(page, ms)]);


/** Steers: the pointer wanders over the field and the arrow keys take turns. `fire` is pressed along the way. */
const steer = ({ keys = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"], pointer = true, fire = null, hold = 240, reach = [200, 130], centre = [VIEW / 2, VIEW * 0.56] } = {}) =>
  async function play(page, ms) {
    const began = Date.now();
    for (let tick = 0; Date.now() - began < ms; tick++) {
      const t = (Date.now() - began) / 1000;
      if (pointer) await page.mouse.move(centre[0] + reach[0] * Math.sin(t * 1.7), centre[1] + reach[1] * Math.sin(t * 2.3 + 1));
      if (keys.length && tick % 6 === 0) {
        const key = keys[Math.floor(tick / 6) % keys.length];
        await page.keyboard.down(key);
        setTimeout(() => page.keyboard.up(key).catch(() => {}), hold);
      }
      if (fire && tick % 5 === 0) await page.keyboard.press(fire).catch(() => {});
      await wait(45);
    }
  };

/** Taps in a steady beat: a key, or a click on a place. */
const tap = ({ every = 420, key = null, at = [VIEW / 2, VIEW / 2] } = {}) =>
  async function play(page, ms) {
    const began = Date.now();
    while (Date.now() - began < ms) {
      if (key) await page.keyboard.press(key).catch(() => {});
      else await page.mouse.click(at[0], at[1]).catch(() => {});
      await wait(every);
    }
  };

/** Reads: the page is scrolled down slowly, as someone looking it over would. */
const read = ({ by = 5 } = {}) =>
  async function play(page, ms) {
    const began = Date.now();
    await page.mouse.move(VIEW / 2, VIEW / 2);
    while (Date.now() - began < ms) {
      await page.mouse.wheel(0, by);
      await wait(30);
    }
  };

/** Does one thing after another, over and over: each step is a function of the page, then a pause. */
const turns = (steps, pause = 550) =>
  async function play(page, ms) {
    const began = Date.now();
    for (let i = 0; Date.now() - began < ms; i++) {
      await steps[i % steps.length](page).catch(() => {});
      await wait(pause);
    }
  };

/** One finger: a key is held for a while first (a long press that does something of its own) and let go, then held and let go in turns. */
const holds = ({ first = "1", long = 2320, key = " ", hold = 420, rest = 260 } = {}) =>
  async function play(page, ms) {
    const began = Date.now();
    await page.keyboard.down(first);
    await wait(long);
    await page.keyboard.up(first);
    await wait(rest); // the finger is off before it comes down again: a key that takes over in the same moment is a second press on top of the first
    while (Date.now() - began < ms) {
      await page.keyboard.down(key);
      await wait(hold);
      await page.keyboard.up(key).catch(() => {});
      await wait(rest);
    }
  };

/**
 * A sling: a key hurries along what is being set up, the arrow keys aim (and pull `harder` times further), and the throw
 * is let go `shown` milliseconds after the three seconds were asked to begin. The recording itself begins a moment
 * after the page was opened, so that is later in the clip than it reads; `tail` keeps the page open that much longer.
 */
const sling = ({ hurry = " ", aim = "ArrowLeft", fire = " ", shown = 350, harder = 0, tail = 0 } = {}) =>
  async function play(page, ms) {
    const began = Date.now();
    const begins = ms - SECONDS * 1000 - 400; // when the three seconds begin
    await page.keyboard.press(hurry);
    while (Date.now() - began < begins - 600 && (await page.evaluate(() => document.querySelector("[data-state]")?.dataset.state)) !== "aim") await wait(100);
    await page.keyboard.press(aim); // the first key finds a throw that meets the wall
    for (let i = 0; i < harder; i++) await page.keyboard.press(aim);
    await wait(Math.max(0, begins + shown - (Date.now() - began))); // the pull is seen for a moment
    await page.keyboard.press(fire);
    await wait(Math.max(0, ms + tail - (Date.now() - began)));
  };

/**
 * For a film: a key pressed in a steady beat. Called before each picture with the time since the start, in
 * milliseconds. Between the two moments of each pair in `held` the key stays down instead.
 */
const beat = ({ key = " ", every = 90, held = [] } = {}) => {
  let next = 0, down = false;
  return async (page, ms) => {
    if (!down && ms < next - every) next = 0; // a new film
    const holding = held.some(([from, to]) => ms >= from && ms < to);
    if (holding !== down) {
      down = holding;
      next = ms + every;
      return holding ? page.keyboard.down(key) : page.keyboard.up(key);
    }
    if (down || ms < next) return;
    next = Math.max(next + every, ms);
    await page.keyboard.press(key);
  };
};

/** Presses whichever of these buttons is there. */
const any = (...names) => async (page) => {
  for (const name of names) {
    const button = typeof name === "string" ? page.locator(name) : page.getByRole("button", { name });
    if (await button.first().isVisible().catch(() => false)) return button.first().click({ timeout: 1500 });
  }
};

/**
 * A recipe per edition, under the name of its tile picture.
 *   start  what is pressed to get from the page as it opens into the game
 *   play   what happens then (see above)
 *   from   how many seconds of play pass before the three seconds begin
 *   film   in place of `play`, for a page filmed picture by picture: what is done before each picture (see `beat`)
 */
const RECIPES = {
  /* Cosmic Dodge */
  "cosmic-fable": { start: [press(/^launch$/i)], play: steer(), from: 1.6 },
  "cosmic-astra": { start: [press(/let.s fly/i)], play: steer(), from: 1.6 },
  "cosmic-grok": { start: [press(/^launch$/i)], play: steer(), from: 0.4 },
  "cosmic-gemini": { start: [press("#startGameBtn")], play: steer({ pointer: false, keys: ["a", "d", "d", "a"], hold: 300 }), from: 0.3 },
  CosmicDodge: { start: [press("#startGame")], play: steer({ pointer: false, keys: ["ArrowRight", "ArrowRight", "ArrowLeft"], hold: 420 }), from: 1 },
  /* Banana Survivors */
  "banana-fable": { start: [press(/start running/i)], play: steer({ keys: ["a", "w", "d", "s"] }), from: 6 },
  "banana-astra": { start: [press("#start-button")], play: steer({ keys: ["a", "w", "d", "s"] }), from: 2 },
  "banana-grok": { start: [press(/split open/i)], play: steer({ keys: ["a", "w", "d", "s"] }), from: 0.2 },
  // Drawn with WebGL, shadows and bloom: too slow for a browser without a graphics card, so it is drawn at half
  // the pixels (which is the size of the clip anyway). The dark arena is the game's own.
  BananaSurvivors: { density: 0.5, start: [press(".btn-primary")], play: steer({ keys: ["a", "w", "d", "s"] }), from: 7 },
  /* Steve Jobs – Hammurabi: a year is sealed, and the next one begins */
  "hammurabi-fable": { start: [press(/begin the reign/i), top], play: turns([quietly("#btn-seal")], 1300), from: 0.4 },
  "hammurabi-astra": { start: [press(/begin your reign/i), top], play: turns([quietly("#end-year")], 1300), from: 0.4 },
  "hammurabi-grok3": { start: [press("#startGame")], play: turns([fill("#plant", "100"), fill("#feed", "20"), press("#nextTurn")], 420), from: 0.4 },
  /* Ken.AI: one choice after another */
  "kenai-fable": { start: [press(/begin his life/i)], play: turns([press(".card")], 1100), from: 0.4 },
  kenai: { start: [press("#btnNew")], play: turns([press(".card")], 900), from: 0.4 },
  /* Crazy Clicker */
  "crazy-clicker-fable": { start: [press(/i have a beat/i)], play: tap({ key: " ", every: 430 }), from: 2.5 },
  "crazy-clicker-grok": { start: [press(/lock in/i)], play: tap({ key: " ", every: 430 }), from: 2.5 },
  "crazy-clicker-gemini": { start: [press("#startGame")], play: tap({ every: 500, at: [VIEW / 2, VIEW * 0.5] }), from: 0.3 },
  /* Leo's games */
  "leo-ricochet-rally": { start: [press("#play")], play: steer({ keys: ["ArrowLeft", "ArrowRight"], fire: " " }), from: 2 },
  "leos-smash-racer-fable": { start: [press(/^race now$/i)], play: steer({ pointer: false, keys: ["ArrowLeft", "ArrowRight"], fire: "ArrowUp" }), from: 4.5 },
  "smarleos-smash-racer": { start: [press("#quick-start")], play: steer({ pointer: false, keys: ["ArrowLeft", "ArrowRight"], fire: "ArrowUp" }), from: 4.5 },
  leo_smash_race: { start: [press("#bPlay"), press("#bRaceNow")], play: steer({ pointer: false, keys: ["ArrowUp", "ArrowDown"], fire: "Space" }), from: 4.5 },
  "leo-fire-evolution-fable": { start: [press("#btn-start")], play: steer({ keys: ["ArrowRight", "ArrowUp", "ArrowRight", "ArrowDown"], hold: 400 }), from: 2 },
  "leo-fire-evolution": { start: [press("#start"), top], play: both(steer({ pointer: false, keys: ["ArrowRight", "ArrowUp", "ArrowRight", "ArrowDown"], hold: 400 }), turns([quietly("#cast")], 800)), from: 1.5 },
  // Glue It Wrong: the wheel is glued on top with just enough glue, the bike turns into a helicopter and flies off.
  "glue-it-wrong-fable": { start: [press("#btn-play")], play: holds(), from: 3 },
  // Project Smasher: the wall of 150 wooden blocks is hurried up, the dragon truck is pulled back all the way and let
  // go. The three seconds are the pull, the throw, the moment it meets the wall (which the game shows slowly) and the
  // wall flying apart.
  "smasher-fable": { start: [press("#btn-build")], play: sling({ harder: 10, shown: 800, tail: 1200 }), from: 7, density: 0.5 },
  /* Ari the Boxer */
  // The racer drops onto the lift, the bell rings a good two seconds after the start, and from then on every press
  // of the space bar is a punch with the next fist. The three seconds are the racer's last ones: a second of
  // punches, then the space bar is held down for seven tenths of a second and a fist is held back until it is full,
  // the power punch lands, his fists catch fire, and the racer blows up. A ring with shadows and glow is too much
  // to draw at speed without a graphics card, so it is filmed picture by picture.
  "ari-the-boxer-fable": { start: [press("#btn-start")], film: beat({ key: " ", every: 85, held: [[4250, 4960]] }), from: 3.3 },
  /* The apps: looked over, as a reader would */
  // Yes! I Said It. by Claude has a room of sample statements for a visitor who is not on whatthe.ai. The other
  // two boards are empty off the site, so they keep their still pictures.
  "yes-fable": { start: [], play: turns([press("#btn-yes"), press(/next statement/i), press("#btn-no"), press(/next statement/i)], 750), from: 0.3 },
  "agi-fable": { start: [], play: read(), from: 0.2 },
  "agi-grokbot": { start: [], play: read(), from: 0.2 },
  "agi-gemini-flash": { start: [], play: read(), from: 0.2 },
  "agi-gemini-pro": { start: [], play: read(), from: 0.2 },
};

/* --------------------------------------------------------------- the work */

/** The pages come from this folder; what an edition fetches from another site comes from there, or from the mirror. */
function serve(context) {
  return context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname.endsWith("cloudflareinsights.com")) return route.abort(); // a recording is not a visit
    if (url.origin !== ORIGIN) {
      if (!MIRROR) return route.continue();
      const kept = mirrored(url);
      if (!kept.startsWith(MIRROR) || !existsSync(kept)) return route.abort();
      return route.fulfill({ body: readFileSync(kept), contentType: TYPES[path.extname(url.pathname).toLowerCase()] ?? (url.hostname === "fonts.googleapis.com" ? "text/css" : "application/octet-stream"), headers: { "Access-Control-Allow-Origin": "*" } });
    }
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
  });
}

const ENCODE = ["-an", "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-crf", "31", "-preset", "veryslow", "-movflags", "+faststart"];

async function record(browser, version, recipe, work) {
  if (recipe.film) return film(browser, version, recipe, work);
  const name = baseName(version.thumb);
  // `density` below 1 draws the page with fewer pixels on the same layout, for an edition that is heavy to draw.
  const side = Math.round(VIEW * (recipe.density ?? 1));
  const context = await browser.newContext({ viewport: { width: VIEW, height: VIEW }, deviceScaleFactor: recipe.density ?? 1, recordVideo: { dir: work, size: { width: side, height: side } } });
  await serve(context);
  const page = await context.newPage();
  const opened = Date.now();
  await page.goto(ORIGIN + version.path, { waitUntil: "load" });
  await wait(1500);
  for (const step of recipe.start) {
    await step(page);
    await wait(500);
  }
  const playing = Date.now();
  await recipe.play(page, (recipe.from + SECONDS) * 1000 + 400);
  const video = page.video();
  await context.close();
  const source = await video.path();
  const from = (playing - opened) / 1000 + recipe.from;
  mkdirSync(OUT, { recursive: true });
  const target = path.join(OUT, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", source, "-ss", from.toFixed(2), "-t", String(SECONDS), "-vf", `fps=${FPS},scale=${SIZE}:${SIZE}:flags=lanczos`, ...ENCODE, target]);
  return target;
}

/**
 * Films an edition picture by picture. The page's clock is in our hands (Playwright's): nothing in the page moves
 * until it is moved on, by a 24th of a second for each picture, and what the recipe's `film` does before a picture
 * (a key, a click) happens at that moment of the page's time. However long a picture takes to draw, the clip runs
 * at the page's own speed.
 */
async function film(browser, version, recipe, work) {
  const name = baseName(version.thumb), frames = path.join(work, name);
  mkdirSync(frames, { recursive: true });
  const context = await browser.newContext({ viewport: { width: VIEW, height: VIEW }, deviceScaleFactor: recipe.density ?? 1 });
  await serve(context);
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(ORIGIN + version.path, { waitUntil: "load" });
  await page.clock.pauseAt(new Date(Date.now() + 10 * 60_000)); // until here the clock ran by itself; now it is held
  await page.clock.runFor(1500);
  for (const step of recipe.start) {
    await step(page);
    await page.clock.runFor(500);
  }
  const before = Math.round(recipe.from * FPS), kept = SECONDS * FPS;
  for (let i = 0; i < before + kept; i++) {
    await recipe.film(page, (i * 1000) / FPS);
    await page.clock.runFor(Math.round(((i + 1) * 1000) / FPS) - Math.round((i * 1000) / FPS));
    if (i >= before) await page.screenshot({ path: path.join(frames, `${String(i - before).padStart(3, "0")}.png`) });
  }
  await context.close();
  mkdirSync(OUT, { recursive: true });
  const target = path.join(OUT, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "%03d.png"), "-vf", `scale=${SIZE}:${SIZE}:flags=lanczos`, ...ENCODE, target]);
  return target;
}

/** Three frames of a clip next to each other, to look at what was recorded. */
function sheet(clip, folder) {
  mkdirSync(folder, { recursive: true });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", clip, "-vf", "fps=1,tile=3x1", "-frames:v", "1", path.join(folder, `${baseName(clip)}.jpg`)]);
}

async function main() {
  const args = process.argv.slice(2);
  const sheets = args.includes("--sheet") ? args[args.indexOf("--sheet") + 1] : null;
  const names = args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--sheet");
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "seo/catalog.json"), "utf8"));
  const versions = catalog.flatMap((game) => game.versions);
  const wanted = versions.filter((version) => {
    const name = baseName(version.thumb);
    if (!RECIPES[name]) return false;
    return names.length ? names.includes(name) : args.includes("--all") || !existsSync(path.join(OUT, `${name}.mp4`));
  });
  for (const name of names) if (!RECIPES[name]) console.log(`${name}: no recipe`);
  if (!wanted.length) return console.log("Nothing to record.");
  const work = mkdtempSync(path.join(os.tmpdir(), "whattheai-clips-"));
  const browser = await chromium.launch();
  try {
    for (const version of wanted) {
      const name = baseName(version.thumb);
      try {
        const clip = await record(browser, version, RECIPES[name], work);
        if (sheets) sheet(clip, sheets);
        console.log(`${name}: recorded`);
      } catch (error) {
        console.log(`${name}: not recorded (${String(error.message).split("\n")[0]})`);
      }
    }
  } finally {
    await browser.close();
    rmSync(work, { recursive: true, force: true });
  }
  const left = versions.map((version) => baseName(version.thumb)).filter((name) => !existsSync(path.join(OUT, `${name}.mp4`)));
  console.log(`${readdirSync(OUT).filter((file) => file.endsWith(".mp4")).length} clips in images/clips.${left.length ? ` Still pictures only: ${left.join(", ")}.` : ""}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

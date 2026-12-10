// The whole screen for a game: which way to it a device has
// (js/common/screen.js), what the site's sign makes of that in every edition
// (js/sign/sign.js), the tip an iPhone gets once on the homepage (js/mine.js),
// and the site as an app on a Home Screen: its note for the browser
// (app.webmanifest), its pictures and what every page says about them. The
// pages are read as they are generated.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TOLD_SHEET, TOLD_TIP, canFill, fill, filling, isIOS, namesIPhone, standsAlone, unfill, watchFilling, wayToFill } from "../js/common/screen.js";
import { createDevice } from "../js/common/device.js";
import { showHomeHint } from "../js/mine.js";
import { fakeStorage } from "./helpers/service.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name.replace(/^\//, ""), "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const editions = catalog.flatMap((game) => game.versions.map((version) => version.path));
const sign = page("js/sign/sign.js");

/* ------------------------------------------------------------ the devices */

const SAYS = {
  chrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
  android: "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.1 Safari/605.1.15",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.1 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1",
  ipod: "Mozilla/5.0 (iPod touch; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
  ipadInApp: "Mozilla/5.0 (iPad; CPU OS 27_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 410.0",
};

/** A page as a browser shows it to the script: with the Fullscreen API ("standard"), with Safari's old names ("webkit"), or without. */
function fakePage(api = "standard", { refuses = false } = {}) {
  const heard = {};
  const asked = [];
  const doc = {
    addEventListener: (name, fn) => (heard[name] ??= new Set()).add(fn),
    removeEventListener: (name, fn) => heard[name]?.delete(fn),
    documentElement: {},
  };
  const say = (name) => heard[name]?.forEach((fn) => fn());
  const take = async (options) => {
    asked.push(options ?? null);
    if (refuses) throw new TypeError("Permissions check failed");
    doc[api === "webkit" ? "webkitFullscreenElement" : "fullscreenElement"] = doc.documentElement;
    say(api === "webkit" ? "webkitfullscreenchange" : "fullscreenchange");
  };
  const give = async () => {
    doc[api === "webkit" ? "webkitFullscreenElement" : "fullscreenElement"] = null;
    say(api === "webkit" ? "webkitfullscreenchange" : "fullscreenchange");
  };
  if (api === "standard") Object.assign(doc, { fullscreenEnabled: true, fullscreenElement: null, exitFullscreen: give }, { documentElement: { requestFullscreen: take } });
  if (api === "webkit") Object.assign(doc, { webkitFullscreenEnabled: true, webkitFullscreenElement: null, webkitExitFullscreen: give }, { documentElement: { webkitRequestFullscreen: take } });
  return { doc, asked, heard, leaveByItself: give };
}
const browser = (says, more = {}) => ({ userAgent: says, maxTouchPoints: 0, ...more });
const tab = { matchMedia: () => ({ matches: false }) };
const app = { matchMedia: () => ({ matches: true }) };

test("where the browser can hand a page the screen, the way is a button: a computer, Android, an iPad", () => {
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.chrome), win: tab }), "screen");
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.android, { maxTouchPoints: 5 }), win: tab }), "screen");
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.mac), win: tab }), "screen");
  // An iPad says it is a Mac, and can be touched. It has the screen to give, so it never comes to the question what it is.
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.mac, { maxTouchPoints: 5 }), win: tab }), "screen");
  assert.equal(wayToFill({ doc: fakePage("webkit").doc, nav: browser(SAYS.mac, { maxTouchPoints: 5 }), win: tab }), "screen", "Safari before 16.4 called it webkit…");
  // An app from the Home Screen that can still hide the system's own bars keeps the button, and so does a frame that was given the right.
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.android), win: app }), "screen");
  assert.equal(wayToFill({ doc: fakePage().doc, nav: browser(SAYS.chrome), win: tab, framed: true }), "screen");
  assert.equal(canFill(fakePage().doc), true);
  assert.equal(canFill(fakePage("none").doc), false);
  assert.equal(canFill({ fullscreenEnabled: false, documentElement: { requestFullscreen() {} } }), false, "a frame that was not allowed the screen");
  assert.equal(canFill({ fullscreenEnabled: true, documentElement: {} }), false);
});

test("an iPhone's browser cannot, whatever it is called: its way is the Home Screen", () => {
  const none = () => fakePage("none").doc;
  for (const says of [SAYS.iphone, SAYS.iphoneChrome, SAYS.ipod]) {
    assert.equal(wayToFill({ doc: none(), nav: browser(says, { maxTouchPoints: 5 }), win: tab }), "home", says);
    assert.equal(namesIPhone(browser(says)), true);
  }
  // "Request Desktop Website": it says Mac, has a screen to touch and no screen to give.
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.mac, { maxTouchPoints: 5 }), win: tab }), "home");
  assert.equal(isIOS(browser(SAYS.mac, { maxTouchPoints: 5 })), true);
  assert.equal(namesIPhone(browser(SAYS.mac, { maxTouchPoints: 5 })), false, "but it does not say so, and the sheet does not call it one");
  // An iPad's Safari has the screen to give. A page opened inside another app on an iPad may not: its way is the Home Screen too.
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.ipadInApp, { maxTouchPoints: 5 }), win: tab }), "home");
  assert.equal(namesIPhone(browser(SAYS.ipadInApp)), false);
  assert.equal(isIOS(browser(SAYS.mac)), false, "a Mac has no screen to touch");
  assert.equal(isIOS(browser(SAYS.android, { maxTouchPoints: 5 })), false);
  assert.equal(isIOS({}), false);
});

test("where there is nothing to offer, nothing is offered", () => {
  const none = () => fakePage("none").doc;
  // Opened from the Home Screen, an iPhone's page has no browser around it: that is the whole screen it can have.
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.iphone, { standalone: true }), win: tab }), null);
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.iphone), win: app }), null);
  assert.equal(standsAlone(tab, browser(SAYS.iphone, { standalone: true })), true);
  assert.equal(standsAlone(app, browser(SAYS.android)), true);
  assert.equal(standsAlone(tab, browser(SAYS.iphone)), false);
  assert.equal(standsAlone({}, {}), false);
  assert.equal(standsAlone({ matchMedia: () => { throw new Error("no"); } }, {}), false); // prettier-ignore
  // In a frame that was not given the screen, next to another version, there is nothing to say either.
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.iphone), win: tab, framed: true }), null);
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.chrome), win: tab, framed: true }), null);
  // A browser that knows neither way: an old one, or a page inside another app on Android.
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.android, { maxTouchPoints: 5 }), win: tab }), null);
  assert.equal(wayToFill({ doc: none(), nav: browser(SAYS.chrome), win: tab }), null);
});

test("a press gives the page the screen and another takes it back; a browser that refuses changes nothing", async () => {
  for (const api of ["standard", "webkit"]) {
    const { doc, asked } = fakePage(api);
    assert.equal(filling(doc), null);
    assert.equal(await fill(doc), true, api);
    assert.equal(filling(doc), doc.documentElement, "the whole page, so that the sign, the rankings and every sheet come along");
    assert.equal(await fill(doc), true, "asked for twice, it is taken once");
    assert.equal(asked.length, 1);
    if (api === "standard") assert.deepEqual(asked[0], { navigationUI: "hide" }, "on a phone the system's own bar goes as well");
    assert.equal(await unfill(doc), false);
    assert.equal(filling(doc), null);
    assert.equal(await unfill(doc), false, "and giving back what one does not have is nothing");
  }
  const { doc, asked } = fakePage("standard", { refuses: true });
  assert.equal(await fill(doc), false);
  assert.equal(asked.length, 1);
  assert.equal(filling(doc), null);
});

test("however the screen is given back (Escape, a swipe, the browser's own cross), whoever watches is told", async () => {
  for (const api of ["standard", "webkit"]) {
    const page = fakePage(api);
    const told = [];
    const stop = watchFilling((filled) => told.push(filled), page.doc);
    await fill(page.doc);
    await page.leaveByItself();
    await fill(page.doc);
    await unfill(page.doc);
    assert.deepEqual(told, [true, false, true, false], api);
    stop();
    await fill(page.doc);
    assert.equal(told.length, 4, "and no longer once it stopped watching");
    assert.ok(Object.values(page.heard).every((set) => set.size === 0));
  }
});

/* ---------------------------------------------- what a device is told once */

test("what the site says once, a device remembers apart from what it was asked", () => {
  const storage = fakeStorage();
  const note = createDevice({ storage });
  assert.equal(note.wasTold("full-screen"), false);
  note.setTold(TOLD_SHEET);
  note.setTold(TOLD_SHEET);
  assert.equal(note.wasTold("full-screen"), true);
  assert.equal(note.wasTold(TOLD_TIP), false, "one thing said is not another");
  assert.equal(note.wasAsked("full-screen"), false, "and being told is not being asked");
  note.setAsked("best/kenai");
  assert.equal(note.wasTold("best/kenai"), false);
  assert.equal(createDevice({ storage }).wasTold("full-screen"), true, "it is kept");
  assert.equal(JSON.parse(storage.getItem("whattheai.device")).asked.filter((entry) => entry === "told/full-screen").length, 1, "once");
  // A browser that keeps nothing is told every time, and nothing breaks.
  const forgetful = createDevice({ storage: fakeStorage({ blocked: true }) });
  forgetful.setTold("full-screen");
  assert.equal(forgetful.wasTold("full-screen"), false);
});

/* ------------------------------------------- the tip on the homepage, once */

/** The homepage as far as the tip goes: the tip, hidden, and its button. */
function fakeHome() {
  const pressed = [];
  const button = { addEventListener: (type, fn) => pressed.push(fn) };
  const hint = { hidden: true, querySelector: (selector) => (selector === "[data-app-hint-close]" ? button : null) };
  return { root: { querySelector: (selector) => (selector === "[data-app-hint]" ? hint : null) }, hint, press: () => pressed.forEach((fn) => fn()) };
}

test("an iPhone that has played here is told once on the homepage how its games get the whole screen", () => {
  const seen = [];
  const iphone = { doc: fakePage("none").doc, nav: browser(SAYS.iphone, { maxTouchPoints: 5 }), win: tab, whenSeen: (element, then) => seen.push(then) };
  const storage = fakeStorage();
  const note = createDevice({ storage });
  const played = new Set(["/games/smasher/claude_fable_5_2/game.html"]);

  // Someone who has not played anything yet has no use for it, and is not greeted with it.
  let home = fakeHome();
  assert.equal(showHomeHint(home.root, note, new Set(), iphone), false);
  assert.equal(home.hint.hidden, true);

  // After a game it is there. A visitor who leaves before scrolling as far as the tip has not been told yet.
  home = fakeHome();
  assert.equal(showHomeHint(home.root, note, played, iphone), true);
  assert.equal(home.hint.hidden, false);
  assert.equal(note.wasTold(TOLD_TIP), false, "shown is not seen");
  home = fakeHome();
  assert.equal(showHomeHint(home.root, createDevice({ storage }), played, iphone), true, "so the next visit shows it again");

  // Once it was on the screen, it has been said: it stays for this visit and is gone on the next.
  seen.at(-1)();
  assert.equal(note.wasTold(TOLD_TIP), true);
  assert.equal(home.hint.hidden, false);
  home = fakeHome();
  assert.equal(showHomeHint(home.root, createDevice({ storage }), played, iphone), false);
  assert.equal(home.hint.hidden, true);

  // The tip says "your iPhone": an iPad without a screen to give is not told that, and finds the sheet in every edition.
  home = fakeHome();
  assert.equal(showHomeHint(home.root, createDevice({ storage: fakeStorage() }), played, { ...iphone, nav: browser(SAYS.ipadInApp, { maxTouchPoints: 5 }) }), false);
  assert.equal(home.hint.hidden, true);

  // Whoever has read the three steps in an edition's sign is not given the short version afterwards.
  const read = createDevice({ storage: fakeStorage() });
  read.setTold(TOLD_SHEET);
  home = fakeHome();
  assert.equal(showHomeHint(home.root, read, played, iphone), false);
  assert.equal(home.hint.hidden, true);

  // “Got it” puts it away at once, and for good, whether or not it counted as seen.
  const other = createDevice({ storage: fakeStorage() });
  home = fakeHome();
  showHomeHint(home.root, other, played, iphone);
  home.press();
  assert.equal(home.hint.hidden, true);
  assert.equal(other.wasTold(TOLD_TIP), true);
});

test("nobody else ever sees the tip: not Android, not a computer, not an iPad, and not the site as an app", () => {
  const played = new Set(["/games/kenai/grokbot/game.html"]);
  const others = [
    { doc: fakePage().doc, nav: browser(SAYS.android, { maxTouchPoints: 5 }), win: tab },
    { doc: fakePage().doc, nav: browser(SAYS.chrome), win: tab },
    { doc: fakePage().doc, nav: browser(SAYS.mac, { maxTouchPoints: 5 }), win: tab },
    { doc: fakePage("none").doc, nav: browser(SAYS.iphone, { standalone: true, maxTouchPoints: 5 }), win: tab },
    { doc: fakePage("none").doc, nav: browser(SAYS.chrome), win: tab },
  ];
  for (const where of others) {
    const home = fakeHome();
    const note = createDevice({ storage: fakeStorage() });
    assert.equal(showHomeHint(home.root, note, played, where), false, where.nav.userAgent);
    assert.equal(home.hint.hidden, true);
    assert.equal(note.wasTold(TOLD_TIP), false);
  }
  // A page without the tip (a guide) is left alone.
  assert.equal(showHomeHint({ querySelector: () => null }, createDevice({ storage: fakeStorage() }), played, others[0]), false);
});

test("the homepage carries the tip hidden, and the answer for everyone under “Good to know”", () => {
  const home = page("index.html");
  const hints = [...home.matchAll(/<aside class="app-hint" data-app-hint hidden>([\s\S]*?)<\/aside>/g)];
  assert.equal(hints.length, 1, "the tip is there once, and not shown until the script says so");
  assert.match(hints[0][1], /Add to Home Screen/);
  assert.match(hints[0][1], /<button type="button" data-app-hint-close>Got it<\/button>/);
  assert.ok(home.indexOf("data-app-hint") < home.indexOf('id="games"'), "above the collection, where it is seen");
  assert.match(home, /<h3 id="full-screen">Can a game have the whole screen\?<\/h3>\s*<p>[^<]*computer[^<]*Android[^<]*iPad[^<]*iPhone[^<]*Add to Home Screen/);
  assert.match(page("css/site.css"), /\.app-hint\[hidden\] \{\s*display: none;/, "hidden stays hidden, whatever the tip's own layout says");
  for (const guide of catalog.map((game) => game.hub)) assert.ok(!page(guide).includes("data-app-hint"), `${guide}: only the homepage has it`);
  const about = page("about.html");
  assert.match(about, /That app keeps a storage of its own/, "About says what the app keeps");
  assert.match(about, /Twemoji<\/a>, © Twitter, Inc and other contributors, used under <a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/a>/, "and whose the wizard is");
});

/* ------------------------------------------------- the sign in an edition */

/** The words of one language, as the sign's file lists them. */
const wordsOf = (lang) => {
  const from = sign.indexOf(`  ${lang}: {`, sign.indexOf("const TEXT = {"));
  return sign.slice(from, sign.indexOf("\n  },", from));
};

test("the sign has a third part for the screen, in both languages, and keeps what happens on it to itself", () => {
  const keys = (lang) => [...wordsOf(lang).matchAll(/^    (\w+):/gm)].map((m) => m[1]);
  assert.deepEqual(keys("en"), keys("de"), "every word is there in both languages");
  assert.equal(new Set(keys("en")).size, keys("en").length);
  for (const key of ["full", "unfull", "howFull", "howTitle", "howLead", "howSteps", "howNote"]) assert.ok(keys("en").includes(key), key);
  assert.ok(!wordsOf("de").includes("ß"), "Swiss spelling");
  for (const lang of ["en", "de"]) {
    const steps = wordsOf(lang).match(/howSteps: \[("[^\]]+")\]/)[1].split('", "');
    assert.equal(steps.length, 3, `${lang}: three steps`);
    assert.equal(steps.filter((step) => step.includes("{share}")).length, 1, `${lang}: one of them shows the sign for “Share”`);
  }
  assert.match(sign, /<button class="full" type="button" hidden>\$\{FILL_ICON\}\$\{UNFILL_ICON\}<\/button>\n<\/span>`;/, "the third part is the last one, and not there until it has something to offer");
  assert.match(sign, /const way = wayToFill\(\{ framed: FRAMED \}\);/);
  assert.match(sign, /const offered = way === "screen" \|\| \(way === "home" && !device\.wasTold\(TOLD_SHEET\)\);/, "an iPhone is told once, not in every game");
  assert.match(sign, /device\.setTold\(TOLD_SHEET\);\s+layer\.howFull\(full\);/);
  assert.match(sign, /\(filling\(\) \? unfill\(\) : fill\(\)\)\.then\(\(filled\) => this\.show\(filled\)\);/);
  // A switch keeps its name and says whether it is pressed. One that changed its name as well would be read out as "Leave full screen, pressed".
  assert.match(sign, /full\.setAttribute\("aria-label", words\(\)\.full\);\n\s+this\.show\(!!filling\(\)\);/, "the switch is called “Full screen”, whichever way it stands");
  assert.match(sign, /this\.full\.setAttribute\("aria-pressed", String\(filled\)\);\n\s+this\.full\.title = filled \? text\.unfull : text\.full;/, "pressed while the page has the screen; the pointer is told what a press does now");
  assert.ok(!/setAttribute\("aria-label", filled \?/.test(sign), "and its name does not change with that");
  assert.match(sign, /if \(event\.detail > 0\) full\.blur\(\);/, "pressed with a finger, it does not keep Space and Enter from the game");
  assert.match(sign, /this\.unwatch \?\?= watchFilling\(\(filled\) => this\.show\(filled\)\)/, "Escape and a swipe change what the button says as well");
  assert.match(sign, /for \(const type of KEPT_INSIDE\) this\.addEventListener\(type, \(event\) => event\.stopPropagation\(\)\);/);
  assert.match(sign, /:host\(\[fallback\]\[quiet\]\) \.switch, :host\(\[fallback\]\[quiet\]\) \.full \{ display: none; \}/);
  // The line-up keeps the answer for an iPhone that was told, and for nobody else.
  assert.match(sign, /const viaHome = wayToFill\(\{ framed: FRAMED \}\) === "home";/);
  assert.match(sign, /Object\.assign\(this\.el\.howLink, \{ hidden: !viaHome, textContent: text\.howTitle\(namesIPhone\(\)\) \}\);/);
  assert.match(sign, /<dialog class="look how" aria-labelledby="how-title">/);
  assert.ok(!/innerHTML = (?!`<style>)/.test(sign), "nothing but the sign's own markup is written as markup");
});

test("on a phone the sign of three parts is no wider than the sign of two: no edition's header has to make room", () => {
  const style = sign.slice(sign.indexOf("const SIGN_STYLE = `"), sign.indexOf("const SIGN_MARKUP"));
  // Up to a small laptop the model's name gives way to the number of versions, which is narrower than the name was.
  assert.match(style, /@media \(max-width: 1100px\) \{\s+\.three \.model \{ display: none; \}\s+\.three \.count \{ display: inline; \}\s+\}/);
  // On a phone held upright the number is written on the card, and takes no room of its own.
  const narrow = style.match(/@media \(max-width: 640px\) \{\s+\.three \.home[\s\S]*?\n\}/)?.[0];
  assert.ok(narrow, "the phone's rules for a sign of three parts");
  assert.match(narrow, /\.three \.count \{ position: absolute;/);
  const px = (rule, property) => {
    const body = narrow.match(new RegExp(`\\.three \\.${rule} \\{([^}]*)\\}`))?.[1] ?? "";
    return body.match(new RegExp(`${property}: ([^;]+);`))?.[1] ?? "";
  };
  const sides = (padding) => {
    const parts = padding.split(" ").map((part) => parseFloat(part));
    return parts.length === 2 ? parts[1] * 2 : parts[1] + parts[3];
  };
  // What the two parts took before: the wordmark's and the button's paddings, the card, the gap and a figure.
  const before = 13 + 9 + (9 + 15 + 5 + 9 + 12);
  const after = sides(px("home", "padding")) + (sides(px("switch", "padding")) + parseFloat(px("switch svg", "width"))) + (sides(px("full", "padding")) + parseFloat(px("full svg", "width")) + 1.5);
  // The wordmark is set a little smaller: fifteen pixels of it are 81 wide, and it shrinks by as much as its size does.
  const wordmark = 81 * (1 - parseFloat(px("home", "font-size")) / 15);
  assert.ok(after - wordmark <= before + 2, `three parts take ${(after - wordmark).toFixed(1)} px beside the wordmark's letters, two took ${before}`);
});

/* ------------------------------------------------- the site as an app */

/** The side lengths a PNG file says it has. */
function sizeOf(file) {
  const bytes = readFileSync(root + file.replace(/^\//, ""));
  assert.equal(bytes.subarray(1, 4).toString("latin1"), "PNG", `${file} is a PNG`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("the note for the browser: the site opens from a Home Screen as an app of its own, with the collection", () => {
  const note = JSON.parse(page("app.webmanifest"));
  assert.equal(note.name, "What the Ai");
  assert.ok(note.short_name.length <= 12, "the name fits under an icon");
  assert.equal(note.display, "standalone", "no browser around it");
  assert.equal(note.start_url, "/");
  assert.equal(note.scope, "/", "every page of the site belongs to it, so a game opened from it has no browser around it either");
  assert.equal(note.id, "/");
  assert.match(note.background_color, /^#[0-9a-f]{6}$/);
  assert.equal(note.background_color, page("css/site.css").match(/--page: (#[0-9a-f]{6});/)[1], "it opens on the site's paper");
  const sizes = note.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"), "the two sizes Android asks for");
  assert.equal(note.icons.filter((icon) => icon.purpose === "maskable").length, 1, "and one it may cut to its own shape");
  for (const icon of note.icons) {
    assert.equal(icon.type, "image/png");
    assert.ok(existsSync(root + icon.src.slice(1)), `${icon.src} is missing: node scripts/app-icons.cjs`);
    assert.deepEqual(sizeOf(icon.src).join("x"), icon.sizes, `${icon.src} is as large as it says`);
  }
  assert.deepEqual(sizeOf("images/app/touch-180.png"), [180, 180], "what an iPhone puts on the Home Screen");
  assert.match(page("images/app/wizard.svg"), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 36 36">/, "the wizard's vector original is kept beside them");
  assert.match(page("scripts/app-icons.cjs"), /Twemoji[\s\S]*CC BY 4\.0/, "and the script that draws them says whose he is");
});

test("every page of the site says it belongs to the app, once: the site's own pages and all editions", () => {
  const own = ["index.html", "about.html", "models.html", "404.html", "numbers.html", "side-by-side.html", ...catalog.map((game) => game.hub)];
  for (const name of [...own, ...editions]) {
    const head = page(name).split("</head>")[0];
    assert.equal([...head.matchAll(/<link rel="manifest" href="\/app\.webmanifest" \/>/g)].length, 1, `${name} names the app's note once`);
    assert.equal([...head.matchAll(/<link rel="apple-touch-icon" href="\/images\/app\/touch-180\.png" \/>/g)].length, 1, `${name} names the picture for a Home Screen once`);
    assert.equal([...head.matchAll(/<meta name="apple-mobile-web-app-title" content="What the Ai" \/>/g)].length, 1, `${name} says what the app is called`);
    assert.equal([...head.matchAll(/rel="manifest"|rel="apple-touch-icon"/g)].length, 2, `${name} names no other`);
    // Under the status bar of a phone an edition would have to keep clear of it by itself, and not every one does.
    assert.ok(!/apple-mobile-web-app-status-bar-style/.test(head), `${name} leaves the status bar its own strip`);
  }
  assert.equal(editions.length, 32);
});

test("an edition next to another one may still be given the screen, and the sign loads what it needs under one address", () => {
  assert.match(page("side-by-side.html"), /<iframe allow="fullscreen; gamepad; autoplay">/);
  assert.match(sign, /import \{ TOLD_SHEET, fill, filling, namesIPhone, unfill, watchFilling, wayToFill \} from "\.\.\/common\/screen\.js\?v=\d+";/);
  const mine = page("js/mine.js");
  const asked = [sign, mine].map((file) => file.match(/common\/screen\.js\?v=(\d+)/)[1]);
  assert.equal(new Set(asked).size, 1, "the homepage and the sign ask for the same file");
  // Nobody is pushed to install anything: a browser's own bar for it is declined on the site's pages and in the editions.
  for (const file of [sign, page("js/site.js")]) assert.match(file, /addEventListener\("beforeinstallprompt", \(event\) => event\.preventDefault\(\)\);/);
  // What decides the way never looks at the page by itself: the tests hand it what a browser would.
  const screen = page("js/common/screen.js");
  assert.ok(!/^import /m.test(screen), "no imports");
  assert.ok(!/innerHTML|localStorage|fetch\(/.test(screen));
});

// Every edition is connected to the site's rankings in the same way. These
// checks read the game files themselves, so a new edition, or a change to an
// old one, that goes its own way again fails here.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BOARDS } from "../js/rankings/boards.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** The pages and scripts under a folder, as { file, text }. Third-party bundles are not ours to read. */
function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const full = path.join(directory, name);
    if (statSync(full).isDirectory()) return name === "node_modules" ? [] : walk(full);
    if (!/\.(js|html)$/.test(name) || /bundle/.test(name)) return [];
    return [{ file: path.relative(ROOT, full).split(path.sep).join("/"), text: readFileSync(full, "utf8") }];
  });
}
/** Every page and script of the games. */
const files = walk(path.join(ROOT, "games"));
/** And of everything a visitor's browser can be given: the games, the apps, the shared scripts and the pages at the top. */
const site = [
  ...files,
  ...walk(path.join(ROOT, "apps")),
  ...walk(path.join(ROOT, "js")),
  ...readdirSync(ROOT).filter((name) => name.endsWith(".html")).map((name) => ({ file: name, text: readFileSync(path.join(ROOT, name), "utf8") })),
];

/** The scripts a file refers to: imports, import() and <script src>. */
const REFERENCE = /(?:from\s*|import\s*\(\s*|import\s+|src\s*=\s*)["']([^"']+\.js)(\?[^"']*)?["']/g;
function references({ file, text }) {
  return [...text.matchAll(REFERENCE)]
    .filter(([, target]) => !/^https?:/.test(target))
    .map(([, target, query = ""]) => ({
      target: target.startsWith("/") ? target.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(file), target)),
      query,
    }));
}

test("every board is used by exactly one file of its edition", () => {
  for (const id of Object.keys(BOARDS)) {
    const users = files.filter(({ text }) => text.includes(`BOARDS["${id}"]`) || text.includes(`BOARDS['${id}']`)).map(({ file }) => file);
    assert.equal(users.length, 1, `${id}: ${users.join(", ") || "no file uses it"}`);
    const folder = id.split("/")[0].replace("banana_survivors", "BananaSurvivors");
    assert.ok(users[0].startsWith(`games/${folder}/`), `${id} is used by ${users[0]}`);
  }
});

test("every edition of every game in the site's catalog has a board, and no two share one", () => {
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "seo/catalog.json"), "utf8"));
  const pages = catalog.flatMap((title) => title.versions.map((version) => version.path.slice(1))).filter((page) => page.startsWith("games/"));
  assert.equal(pages.length, Object.keys(BOARDS).length, "as many boards as there are editions of games");
  const text = new Map(files.map((entry) => [entry.file, entry.text]));
  const boardOf = (source) => source.match(/BOARDS\[["']([a-z0-9_]+\/[a-z0-9_]+)["']\]/)?.[1];
  /** The board a page reaches: named in the page itself, or in a script it loads. */
  function reach(file, seen = new Set()) {
    if (seen.has(file) || !text.has(file)) return undefined;
    seen.add(file);
    const own = boardOf(text.get(file));
    if (own) return own;
    for (const { target } of references({ file, text: text.get(file) })) {
      const found = reach(target, seen);
      if (found) return found;
    }
    return undefined;
  }
  const reached = new Map();
  for (const page of pages) {
    const board = reach(page);
    assert.ok(board && BOARDS[board], `${page} has no board`);
    assert.ok(!reached.has(board), `${page} and ${reached.get(board)} share ${board}`);
    reached.set(board, page);
  }
  // The catalog names each edition's board, for the pages that show how often it was played.
  for (const title of catalog)
    for (const version of title.versions) {
      const page = version.path.slice(1);
      if (!page.startsWith("games/")) assert.equal(version.board, undefined, `${page} is an app: it has no board`);
      else {
        assert.equal(version.board, reach(page), `the catalog names another board for ${page} than the page uses`);
        assert.deepEqual([BOARDS[version.board].game, BOARDS[version.board].edition], [title.name, version.model], `${version.board} is known under another name`);
      }
    }
});

test("no edition asks before it saves a result, and none keeps a list of names of its own to choose from", () => {
  for (const { file, text } of files) {
    assert.ok(!/post:\s*false/.test(text), `${file} holds a result back until a button is used`);
    assert.ok(!/<select[^>]*id=["']alias/.test(text), `${file} has a name list of its own`);
  }
  for (const board of Object.values(BOARDS)) assert.equal(board.names, undefined, board.id);
});

test("the rankings are imported under one address everywhere, and each edition's own door to them too", () => {
  const addresses = new Map();
  for (const entry of files)
    for (const { target, query } of references(entry)) {
      if (!addresses.has(target)) addresses.set(target, new Map());
      addresses.get(target).set(entry.file, query);
    }
  for (const [module, version] of [["js/rankings/rankings.js", "?v=6"], ["js/rankings/boards.js", "?v=3"]]) {
    const versions = new Set(addresses.get(module)?.values());
    assert.deepEqual([...versions], [version], `${module} is imported as ${[...versions].join(" and ")}`);
  }
  assert.equal(addresses.has("js/rankings/panel.js"), false, "the panel is opened through rankings.open(), never imported by a game");
  assert.equal(addresses.has("js/rankings/shortlist.js"), false, "the list on a start screen is filled through rankings.shortlist(), never imported by a game");
  // A file that imports the rankings must itself be reachable under one address only,
  // or a browser could hold two copies of an edition's records.
  const doors = files.filter((entry) => references(entry).some(({ target }) => target === "js/rankings/rankings.js") && entry.file.endsWith(".js"));
  assert.ok(doors.length >= 14);
  for (const { file } of doors) {
    const versions = new Set(addresses.get(file)?.values());
    assert.ok(versions.size === 1, `${file} is referred to as ${[...versions].map((v) => v || "(no version)").join(" and ")}`);
    assert.ok([...versions][0].startsWith("?v="), `${file} is loaded without a version, so a cached copy could outlive a change`);
  }
});

test("every edition shows the best of its board on its start screen", () => {
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "seo/catalog.json"), "utf8"));
  const pages = catalog.flatMap((title) => title.versions.map((version) => version.path.slice(1))).filter((page) => page.startsWith("games/"));
  // Four of the oldest editions have listed a top of their own there since before the site's list
  // existed. They keep it, in their own look; pressing it opens the same panel.
  const OWN = {
    "games/cosmic_dodge/cosmic_dodge_chatgpt_o3_mini_high.html": "globalLeaderboardStart",
    "games/cosmic_dodge/cosmic_dodge_gemini_3_5_flash.html": "startLeaderboard",
    "games/crazy_clicker/gemini_2_5_pro/game.html": "globalLeaderboardStart",
    "games/steve_jobs_hammurabi/grok3_reasoning/game.html": "globalLeaderboardStart",
  };
  const text = new Map(files.map((entry) => [entry.file, entry.text]));
  const LIST = /<whattheai-shortlist\b[^>]*>/g;
  let withTheSitesList = 0;
  for (const page of pages) {
    const html = text.get(page);
    const lists = html.match(LIST) ?? [];
    if (OWN[page]) {
      assert.equal(lists.length, 0, `${page} lists a top of its own and needs no second list`);
      assert.ok(html.includes(`id="${OWN[page]}"`), `${page} no longer has its own list`);
      continue;
    }
    withTheSitesList++;
    assert.ok(lists.length >= 1, `${page} has no list on its start screen`);
    // The page and every script it loads, without the list's own markup.
    const seen = new Set();
    (function follow(file) {
      if (seen.has(file) || !text.has(file)) return;
      seen.add(file);
      for (const { target } of references({ file, text: text.get(file) })) follow(target);
    })(page);
    const scripts = [...seen].map((file) => text.get(file).replace(LIST, "")).join("\n");
    assert.ok(/\.shortlist\(/.test(scripts), `${page} never gives its list a board`);
    for (const list of lists) {
      const id = list.match(/\bid="([^"]+)"/)?.[1];
      assert.ok(id, `${page}: a list without an id cannot be given a board`);
      assert.ok(new RegExp(`["'#]${id}["']`).test(scripts), `${page}: no script gives the list "${id}" a board`);
      assert.ok(/\btone="(dark|light)"/.test(list), `${page}: the list "${id}" does not say which of the site's two looks suits its screen`);
    }
  }
  assert.equal(withTheSitesList, Object.keys(BOARDS).length - Object.keys(OWN).length);
});

test("no game talks to the database on its own or downloads the Firebase SDK", () => {
  for (const { file, text } of files) {
    assert.ok(!/gstatic\.com\/firebasejs/.test(text), `${file} loads the Firebase SDK`);
    assert.ok(!/firestore\.googleapis\.com|firebase\.initializeApp|firebase\.firestore\b/.test(text), `${file} reaches the database directly`);
  }
});

test("everything the site shares is kept by its own service, and reached in one way", () => {
  for (const { file, text } of site) {
    assert.ok(!/gstatic\.com\/firebasejs|firebaseapp\.com|firestore\.googleapis\.com|firebase\.(initializeApp|firestore)\b/.test(text), `${file} still reaches for Firebase`);
    // The address of the service is written down once.
    if (file !== "js/common/api.js") assert.ok(!/workers\.dev|api\.whatthe\.ai/.test(text), `${file} names the service's address itself`);
  }
  const asks = site.filter(({ text }) => /\bask\(/.test(text) && /(common|\.)\/api\.js/.test(text)).map(({ file }) => file).sort();
  assert.deepEqual(
    asks,
    ["js/common/count.js", "js/crowd.js", "js/mine.js", "js/numbers.js", "js/played.js", "js/rankings/rankings.js", "js/said/board.js"],
    "seven files talk to the service: the rankings, the board of Yes! I Said It., the play counts, the best result of the day, what is counted about visits, what visitors pick, and the page that shows the counts",
  );
});

test("every edition of Yes! I Said It. reads and writes the one board they share", () => {
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "seo/catalog.json"), "utf8"));
  const pages = catalog.flatMap((title) => title.versions.map((version) => version.path.slice(1))).filter((page) => page.startsWith("apps/yes_i_said_it/"));
  assert.equal(pages.length, 3);
  const text = new Map(site.map((entry) => [entry.file, entry.text]));
  for (const page of pages) {
    const seen = new Set();
    (function follow(file) {
      if (seen.has(file) || !text.has(file)) return;
      seen.add(file);
      for (const { target } of references({ file, text: text.get(file) })) follow(target);
    })(page);
    assert.ok(seen.has("js/said/board.js"), `${page} does not reach the shared board`);
    assert.ok(!seen.has("js/rankings/rankings.js"), `${page} has no need of the rankings`);
  }
});

test("a name from a board is never written into a page as markup", () => {
  for (const { file, text } of files) {
    const risky = text.match(/innerHTML[^;\n]*\b(playerName|alias)\b/);
    assert.ok(!risky, `${file}: ${risky?.[0].slice(0, 80)}`);
  }
});


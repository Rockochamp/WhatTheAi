// Two versions side by side (js/side.js, /side-by-side.html) and the builds
// of a title in order (the timeline on every guide). Both are read from the
// pages as scripts/build-guides.py writes them and compared with the
// catalogue.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PAGE, address, choose, readTitles } from "../js/side.js";
import { EDITIONS } from "../js/common/editions.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = (name) => readFileSync(root + name.replace(/^\//, ""), "utf8");
const catalog = JSON.parse(page("seo/catalog.json"));
const several = catalog.filter((game) => game.versions.length > 1);
const side = page("side-by-side.html");
/** An edition's short name, as the generator writes it: its board, or the two folders of its address. */
const keyOf = (version) => version.board ?? version.path.split("/").filter(Boolean).slice(-3, -1).join("/");
const unescape = (text) => text.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
/** A page as far as js/side.js reads it. */
const docOf = (html) => ({ getElementById: (id) => (id === "whattheai-titles" ? { textContent: html.match(/<script type="application\/json" id="whattheai-titles">(.*?)<\/script>/s)?.[1] } : null) });
const titles = readTitles(docOf(side));

/* ------------------------------------------------------- side by side */

test("the page knows every title with more than one version, under the names the rest of the site uses", () => {
  assert.deepEqual(titles.map((title) => title.name), several.map((game) => game.name));
  titles.forEach((title, i) => {
    const game = several[i];
    assert.equal(title.hub, game.hub);
    assert.equal(title.color, game.color);
    assert.match(title.on, /^#(ffffff|14162b)$/);
    assert.deepEqual(title.versions, game.versions.map((version) => ({ key: keyOf(version), model: version.model, path: version.path })));
    for (const version of title.versions) assert.ok(Object.hasOwn(EDITIONS, version.key), version.key);
  });
});

test("what the page cannot read leaves it with no titles instead of an error", () => {
  assert.deepEqual(readTitles(docOf("")), []);
  assert.deepEqual(readTitles(docOf('<script type="application/json" id="whattheai-titles">{not json</script>')), []);
  assert.deepEqual(readTitles(docOf('<script type="application/json" id="whattheai-titles">{"a":1}</script>')), []);
  assert.deepEqual(readTitles(docOf('<script type="application/json" id="whattheai-titles">[{"name":"One","versions":[{"key":"a/b"}]},null]</script>')), [], "a title needs two versions to be compared");
});

test("an address names two different versions of one title", () => {
  const [title] = titles;
  const [first, second, third] = title.versions;
  const pick = (search) => {
    const chosen = choose(titles, search);
    return chosen && [chosen.title.name, chosen.left.key, chosen.right.key];
  };
  assert.deepEqual(pick(`?left=${first.key}&right=${third.key}`), [title.name, first.key, third.key]);
  assert.deepEqual(pick(`?left=${third.key}&right=${first.key}`), [title.name, third.key, first.key]);
  assert.deepEqual(pick(`?left=${first.key}`), [title.name, first.key, second.key], "without a right side, the next version");
  assert.deepEqual(pick(`?left=${first.key}&right=${first.key}`), [title.name, first.key, second.key], "the same version twice is not a comparison");
  assert.deepEqual(pick(`?left=${second.key}&right=${second.key}`), [title.name, second.key, first.key]);
  assert.deepEqual(pick(`?left=${first.key}&right=${titles[1].versions[0].key}`), [title.name, first.key, second.key], "nor is a version of another title");
  assert.equal(pick(""), null);
  assert.equal(pick("?left=nothing/here"), null);
  assert.equal(pick(`?right=${first.key}`), null);
  assert.equal(pick("?left=__proto__"), null);
});

test("the address of a pair leads back to that pair", () => {
  for (const title of titles) {
    const [left, right] = title.versions;
    const link = address(left, right);
    assert.equal(link, `${PAGE}?left=${left.key}&right=${right.key}`);
    const chosen = choose(titles, new URL(link, "https://whatthe.ai").search);
    assert.deepEqual([chosen.title, chosen.left, chosen.right], [title, left, right]);
    assert.match(link, /^\/side-by-side\.html\?left=[\w/]+&right=[\w/]+$/, "a short name needs no escaping in an address");
  }
});

test("every guide to a title with two versions offers them side by side, the two newest first", () => {
  for (const game of catalog) {
    const links = [...page(game.hub).matchAll(/<p class="side-link"><a href="([^"]+)">Open two versions side by side<\/a><\/p>/g)].map(([, href]) => unescape(href));
    if (game.versions.length < 2) {
      assert.deepEqual(links, [], game.name);
      continue;
    }
    const title = titles.find((entry) => entry.name === game.name);
    assert.deepEqual(links, [address(title.versions[0], title.versions[1])], game.name);
  }
});

test("without a pair in its address the page lists one per title, and each of those opens", () => {
  const list = side.match(/<section class="side-pick">.*?<ul>(.*?)<\/ul><\/section>/s)?.[1] ?? "";
  const picks = [...list.matchAll(/<li style="--c: (#[0-9a-f]{6}); --on-c: #[0-9a-f]{6}"><a href="([^"]+)"><strong>([^<]+)<\/strong><span>([^<]+)<\/span><\/a><\/li>/g)];
  assert.equal(picks.length, several.length);
  picks.forEach(([, color, href, name, words], i) => {
    const game = several[i];
    assert.equal(color, game.color);
    assert.equal(unescape(name), game.name);
    assert.equal(unescape(words), `${game.versions[0].model} next to ${game.versions[1].model}`);
    const chosen = choose(titles, new URL(unescape(href), "https://whatthe.ai").search);
    assert.deepEqual([chosen?.left.path, chosen?.right.path], [game.versions[0].path, game.versions[1].path]);
  });
});

test("the page is a tool, not a page to be found: kept out of search, and what it frames is the edition itself", () => {
  assert.match(side, /<meta name="robots" content="noindex" \/>/);
  assert.ok(!page("sitemap.xml").includes("side-by-side"));
  assert.equal((side.match(/<iframe /g) ?? []).length, 2);
  assert.ok(!/<iframe [^>]*\bsrc=/.test(side), "a frame is loaded by the script, and only on a screen wide enough for two");
  assert.match(side, /<section class="side" data-side hidden /, "nothing empty is shown before the script has a pair");
  assert.equal((side.match(/<script type="module" src="\/js\/side\.js\?v=\d+"><\/script>/g) ?? []).length, 1);
  for (const hook of ["data-side-title", "data-swap", "data-side-guide", 'data-pane="left"', 'data-pane="right"', "data-alone-left", "data-alone-right", "data-side-alone hidden"]) assert.ok(side.includes(hook), hook);
  // the stylesheet and the script draw the line between one frame and two at the same width
  assert.match(page("js/side.js"), /const WIDE = "\(min-width: 900px\)";/);
  assert.match(page("css/site.css"), /@media \(min-width: 900px\)/);
});

test("inside a frame, a link that leaves the game takes the whole page along", () => {
  const sign = page("js/sign/sign.js");
  assert.match(sign, /const FRAMED = /);
  assert.match(sign, /if \(FRAMED\) root\.querySelector\("\.home"\)\.target = "_top";/, "the wordmark, which leads home");
  assert.match(sign, /if \(FRAMED\) for \(const link of \[[^\]]+\]\) link\.target = "_top";/, "the guide, all games and the comparison");
  assert.match(sign, /if \(FRAMED && href && !edition\.versions\.some\(\(version\) => version\.path === href\)\) take\.target = "_top";/, "a card, unless it deals another version of this title: that one stays in its frame");
});

/* ---------------------------------------------- the builds, in order */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (added) => {
  const [year, month, date] = added.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
};
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

test("every guide lists its versions in the order they were built, oldest first, each with its day", () => {
  for (const game of several) {
    const guide = page(game.hub);
    const section = guide.match(/<section class="timeline" id="timeline" style="--c: (#[0-9a-f]{6}); --on-c: #[0-9a-f]{6}">.*?<ol class="builds" style="--n: (\d+)">(.*?)<\/ol><\/section>/s);
    assert.ok(section, game.name);
    assert.equal(section[1], game.color);
    assert.equal(Number(section[2]), game.versions.length);
    const stops = [...section[3].matchAll(/<li>(?:<span class="since">([^<]+)<span class="visually-hidden"> later<\/span><\/span>)?<a href="([^"]+)"><span class="shot"><img src="([^"]+)"[^>]*\/><\/span><span class="what"><strong>([^<]+)<\/strong><time datetime="(\d{4}-\d{2}-\d{2})">([^<]+)<\/time><\/span><\/a>/g)];
    assert.equal(stops.length, game.versions.length, game.name);
    // oldest first; of two that joined on one day, the one the catalogue lists later is the older
    const expected = [...game.versions].reverse().sort((a, b) => a.added.localeCompare(b.added));
    assert.deepEqual(stops.map(([, , href]) => href), expected.map((version) => version.path), game.name);
    stops.forEach(([, since, , src, model, added, words], i) => {
      const version = expected[i];
      assert.equal(unescape(src), version.thumb);
      assert.equal(unescape(model), version.model);
      assert.equal(added, version.added);
      assert.equal(words, day(version.added));
      if (i === 0) return assert.equal(since, undefined, "nothing came before the first build");
      const days = daysBetween(expected[i - 1].added, version.added);
      assert.ok(since, `${game.name}: the time since the build before`);
      if (days === 0) assert.equal(since, "The same day");
      else if (days < 14) assert.match(since, /^(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|13) days?$/);
      else if (days < 56) assert.match(since, / weeks?$/);
      else assert.match(since, / (months?|years?)$/);
    });
  }
});

test("the timeline says what its dates are, and shows a prompt only where the catalogue has one", () => {
  for (const game of several) {
    const guide = page(game.hub);
    const section = guide.match(/<section class="timeline".*?<\/section>/s)[0];
    assert.ok(section.includes("A date is the day a version joined the collection."), game.name);
    const prompts = [game.prompt, ...game.versions.map((version) => version.prompt)].filter(Boolean);
    assert.equal((section.match(/<details class="prompt">/g) ?? []).length, prompts.length, game.name);
  }
});

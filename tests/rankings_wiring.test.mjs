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
/** Every page and script of the games, as { file, text }. Third-party bundles are not ours to read. */
const files = (function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const full = path.join(directory, name);
    if (statSync(full).isDirectory()) return walk(full);
    if (!/\.(js|html)$/.test(name) || /bundle/.test(name)) return [];
    return [{ file: path.relative(ROOT, full).split(path.sep).join("/"), text: readFileSync(full, "utf8") }];
  });
})(path.join(ROOT, "games"));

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

test("the rankings are imported under one address everywhere, and each edition's own door to them too", () => {
  const addresses = new Map();
  for (const entry of files)
    for (const { target, query } of references(entry)) {
      if (!addresses.has(target)) addresses.set(target, new Map());
      addresses.get(target).set(entry.file, query);
    }
  for (const module of ["js/rankings/rankings.js", "js/rankings/boards.js"]) {
    const versions = new Set(addresses.get(module)?.values());
    assert.deepEqual([...versions], ["?v=1"], `${module} is imported as ${[...versions].join(" and ")}`);
  }
  assert.equal(addresses.has("js/rankings/panel.js"), false, "the panel is opened through rankings.open(), never imported by a game");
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

test("no game talks to the database on its own or downloads the Firebase SDK", () => {
  for (const { file, text } of files) {
    assert.ok(!/gstatic\.com\/firebasejs/.test(text), `${file} loads the Firebase SDK`);
    assert.ok(!/firestore\.googleapis\.com|firebase\.initializeApp|firebase\.firestore\b/.test(text), `${file} reaches the database directly`);
  }
});

test("a name from a board is never written into a page as markup", () => {
  for (const { file, text } of files) {
    const risky = text.match(/innerHTML[^;\n]*\b(playerName|alias)\b/);
    assert.ok(!risky, `${file}: ${risky?.[0].slice(0, 80)}`);
  }
});

test("every ranked edition keeps the collection it had before the rankings became one system", () => {
  // The names as they were on the day of the change. A board whose name moves loses its scores.
  const before = {
    "cosmic_dodge/claude_fable_5_2": "leaderboard_cosmic_dodge_claude_fable_5_2_v1",
    "cosmic_dodge/gpt6_astra": "leaderboard_cosmic_dodge_gpt6_astra_levels_v3",
    "cosmic_dodge/grok_4_6": "leaderboard_cosmic_dodge_grok_4_6_levels_v1",
    "cosmic_dodge/gemini_3_5_flash": "leaderboard_cosmic_dodge_gemini_3_5_flash",
    "cosmic_dodge/chatgpt_o3_mini_high": "leaderboard_cosmic_dodge_chatgpt_o3_mini_high",
    "steve_jobs_hammurabi/claude_fable_5_2": "leaderboard_steve_jobs_hammurabi_claude_fable_5_2_v1",
    "steve_jobs_hammurabi/gpt6_astra": "leaderboard_steve_jobs_hammurabi_gpt6_astra_v1",
    "steve_jobs_hammurabi/grok3_reasoning": "leaderboard_steve_jobs_hammurabi_grok3_reasoning_half_hard_v6",
    "crazy_clicker/claude_fable_5_2": "leaderboard_crazy_clicker_claude_fable_5_2_v1",
    "crazy_clicker/grok_4_6": "leaderboard_crazy_clicker_grok_4_6_v1",
    "crazy_clicker/gemini_2_5_pro": "leaderboard_crazy_clicker_gemini_2_5_pro",
    "banana_survivors/claude_fable_5_2": "leaderboard_banana_survivors_claude_fable_5_2_v1",
    "banana_survivors/gpt6_astra": "leaderboard_banana_survivors_gpt6_astra_v3",
    "banana_survivors/grok_4_6": "leaderboard_banana_survivors_grok_4_6_v3",
    "kenai/claude_fable_5_2": "leaderboard_kenai_claude_fable_5_2_v1",
    "kenai/grokbot": "leaderboard_kenai_grokbot_v1",
    "leo_smash_race/claude_fable_5_2": "leaderboard_leo_smash_race_claude_fable_5_2_v1",
    "leo_smash_race/grokbot": "leaderboard_leo_smash_race_grokbot_v1",
    "leo_smash_race/sol": "leaderboard_smarleos_smash_racer_sol_v1_{course}_{mode}",
    "leo_fire_evolution/claude_fable_5_2": "leaderboard_leo_fire_evolution_claude_fable_5_2_v1",
    "leo_fire_evolution/ember": "leaderboard_leo_fire_evolution_v1_world_{world}",
  };
  assert.deepEqual(Object.fromEntries(Object.entries(BOARDS).map(([id, board]) => [id, board.collection])), before);
});

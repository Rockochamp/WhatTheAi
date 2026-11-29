// Every board on whatthe.ai, in one place.
//
// An entry says where an edition's results live and what a stored row looks
// like. Each edition keeps the collection it has always used, so no score was
// lost when the rankings became one system, and the system writes rows in
// exactly the shape that collection already holds.
//
//   game        The game's name, and `edition` the model that made this one.
//   color       The game's colour: the header of the rankings panel.
//   collection  Firestore collection. {placeholders} are filled from a part
//               (a course, a class, a world) for editions with several boards.
//   order       The field a board is sorted by. Default "score".
//   stamp       Fields added to every row. A server `timestamp` is added too,
//               unless `timestamp: false`.
//   stats       The play counter in `globalStats` that goes up with each row.
//   daily       A second collection for the game's shared daily run.
//   nameField   Default "playerName".
//   nameMax     Set on boards that used to take ten characters.
//   oldKeys     Where the edition kept device records before; read once.
//   oldSent     Where it kept the ids of its own rows on the board; read once,
//               so those rows are still marked as the player's.
//   noun        What one result is called, singular and plural.
//   fetch       How many rows to read at least, where several rows fold into
//               one result. `placement: false` and `total: false` where a
//               row's standing or the counter would mislead for that reason.
//
// To add an edition: add its entry here, then create its rankings with
// createRankings(BOARDS["game/edition"], rules). See README.md.

const COSMIC = { game: "Cosmic Dodge", color: "#6a4dff", noun: { en: ["run", "runs"] } };
const HAMMURABI = { game: "Steve Jobs – Hammurabi", color: "#c98a1f", noun: { en: ["reign", "reigns"] } };
const CLICKER = { game: "Crazy Clicker", color: "#f0357f", noun: { en: ["round", "rounds"] } };
const BANANA = { game: "Banana Survivors", color: "#e5b700", noun: { en: ["run", "runs"] } };
const KEN = { game: "Ken.AI", color: "#3b4bd8", noun: { en: ["life", "lives"] } };
const RACER = { game: "Leos Smash Racer", color: "#ef4444", noun: { en: ["race", "races"], de: ["Rennen", "Rennen"] } };
const FIRE = { game: "Leo’s Fire Evolution", color: "#f08c1a" };

/** The Claude editions all name their collections the same way. */
const claude = (title, slug) => ({
  edition: "Claude Fable 5.2",
  collection: `leaderboard_${slug}_claude_fable_5_2_v1`,
  stamp: { version: "claude_fable_5_2" },
  stats: { doc: `stats_${slug}_claude_fable_5_2_v1`, gameTitle: title, version: "claude_fable_5_2" },
  oldKeys: [`fable_board_${slug}_claude_fable_5_2_v1`],
});
/** The first editions on the site: a row is a name, one number and a version. */
const original = (title, version) => ({
  collection: `leaderboard_${title}_${version}`,
  stamp: { version },
  stats: { doc: `stats_${title}_${version}`, gameTitle: title, version },
  nameMax: 10,
});

const boards = {
  /* Cosmic Dodge */
  "cosmic_dodge/claude_fable_5_2": {
    ...COSMIC,
    ...claude("cosmic_dodge", "cosmic_dodge"),
    daily: { suffix: "_daily", field: "day" },
  },
  "cosmic_dodge/gpt6_astra": {
    ...COSMIC,
    edition: "GPT-6 Astra",
    collection: "leaderboard_cosmic_dodge_gpt6_astra_levels_v3",
    stamp: { version: "gpt6_astra" },
    stats: { doc: "stats_cosmic_dodge_gpt6_astra_levels_v3", gameTitle: "cosmic_dodge", version: "gpt6_astra" },
    oldKeys: ["cosmic_dodge_gpt6_astra_levels_v3"],
  },
  "cosmic_dodge/grok_4_6": {
    ...COSMIC,
    edition: "Grok 4.6",
    collection: "leaderboard_cosmic_dodge_grok_4_6_levels_v1",
    stamp: { version: "grok_4_6" },
    stats: { doc: "stats_cosmic_dodge_grok_4_6_levels_v1", gameTitle: "cosmic_dodge", version: "grok_4_6" },
    oldKeys: ["cosmic_dodge_grok_4_6_levels_v1"],
  },
  "cosmic_dodge/gemini_3_5_flash": {
    ...COSMIC,
    edition: "Gemini 3.5 Flash (High)",
    ...original("cosmic_dodge", "gemini_3_5_flash"),
    order: "level",
  },
  "cosmic_dodge/chatgpt_o3_mini_high": {
    ...COSMIC,
    edition: "ChatGPT o3-mini-high",
    ...original("cosmic_dodge", "chatgpt_o3_mini_high"),
    order: "level",
  },

  /* Steve Jobs – Hammurabi */
  "steve_jobs_hammurabi/claude_fable_5_2": {
    ...HAMMURABI,
    ...claude("steve_jobs_hammurabi", "steve_jobs_hammurabi"),
    daily: { suffix: "_daily", field: "day" },
  },
  "steve_jobs_hammurabi/gpt6_astra": {
    ...HAMMURABI,
    edition: "GPT-6 Astra",
    collection: "leaderboard_steve_jobs_hammurabi_gpt6_astra_v1",
    order: "finalPawns",
    stamp: { version: "gpt6_astra_v1" },
    stats: { doc: "stats_steve_jobs_hammurabi_gpt6_astra_v1", gameTitle: "steve_jobs_hammurabi", version: "gpt6_astra_v1" },
    nameMax: 10,
  },
  "steve_jobs_hammurabi/grok3_reasoning": {
    ...HAMMURABI,
    edition: "Grok 3 Reasoning",
    ...original("steve_jobs_hammurabi", "grok3_reasoning_half_hard_v6"),
    order: "finalPawns",
  },

  /* Crazy Clicker */
  "crazy_clicker/claude_fable_5_2": { ...CLICKER, ...claude("crazy_clicker", "crazy_clicker") },
  "crazy_clicker/grok_4_6": {
    ...CLICKER,
    edition: "Grok 4.6",
    collection: "leaderboard_crazy_clicker_grok_4_6_v1",
    stamp: { version: "grok_4_6" },
    stats: { doc: "stats_crazy_clicker_grok_4_6_v1", gameTitle: "crazy_clicker", version: "grok_4_6" },
    oldKeys: ["crazy_clicker_grok_4_6_v1"],
  },
  "crazy_clicker/gemini_2_5_pro": {
    ...CLICKER,
    edition: "Gemini 2.5 Pro",
    ...original("crazy_clicker", "gemini_2_5_pro"),
  },

  /* Banana Survivors */
  "banana_survivors/claude_fable_5_2": { ...BANANA, ...claude("banana_survivors", "banana_survivors") },
  "banana_survivors/gpt6_astra": {
    ...BANANA,
    edition: "GPT-6 Astra",
    collection: "leaderboard_banana_survivors_gpt6_astra_v3",
    stamp: { version: "gpt6_astra_v3" },
    stats: { doc: "stats_banana_survivors_gpt6_astra_v3", gameTitle: "banana_survivors", version: "gpt6_astra_v3" },
    nameMax: 10,
    oldKeys: ["banana_astra_device_v3"],
  },
  "banana_survivors/grok_4_6": {
    ...BANANA,
    edition: "Grok 4.6",
    collection: "leaderboard_banana_survivors_grok_4_6_v3",
    stamp: { version: "grok_4_6_v3" },
    stats: { doc: "stats_banana_survivors_grok_4_6_v3", gameTitle: "banana_survivors", version: "grok_4_6_v3" },
    nameMax: 10,
    oldKeys: ["banana_survivors_grok_4_6_device_v3"],
  },
  // The first Banana Survivors. It has no points, so a run is ranked by its kills.
  "banana_survivors/gemini_3_pro": {
    ...BANANA,
    edition: "Gemini 3 Pro",
    collection: "leaderboard_banana_survivors_gemini_3_pro_v1",
    order: "kills",
    stamp: { version: "gemini_3_pro" },
    stats: { doc: "stats_banana_survivors_gemini_3_pro_v1", gameTitle: "banana_survivors", version: "gemini_3_pro" },
    noun: { en: ["run", "runs"], de: ["Runde", "Runden"] },
  },

  /* Ken.AI */
  "kenai/claude_fable_5_2": { ...KEN, ...claude("kenai", "kenai") },
  "kenai/grokbot": {
    ...KEN,
    edition: "Grokbot",
    collection: "leaderboard_kenai_grokbot_v1",
    stamp: { version: "grokbot" },
    stats: { doc: "stats_kenai_grokbot_v1", gameTitle: "kenai", version: "grokbot" },
    oldSent: ["kenai.v2.myRanks"],
  },

  /* Leos Smash Racer */
  "leo_smash_race/claude_fable_5_2": {
    ...RACER,
    ...claude("leo_smash_race", "leo_smash_race"),
  },
  "leo_smash_race/grokbot": {
    ...RACER,
    edition: "Grokbot",
    collection: "leaderboard_leo_smash_race_grokbot_v1",
    stamp: { version: "grokbot" },
    stats: { doc: "stats_leo_smash_race_grokbot_v1", gameTitle: "leo_smash_race", version: "grokbot" },
    oldSent: ["leo.v1.myRanks"],
  },
  // One board per course and class. The name is from before the game was renamed.
  "leo_smash_race/sol": {
    ...RACER,
    edition: "GPT-6.1 Sol",
    collection: "leaderboard_smarleos_smash_racer_sol_v1_{course}_{mode}",
    order: "order",
    timestamp: false,
  },
  // Ricochet Rally. One board per table.
  "leo_smash_race/astra_6_2": {
    ...RACER,
    edition: "GPT 6.2 Astra",
    collection: "leaderboard_leo_smash_race_astra_6_2_v1_{table}",
    stamp: { version: "astra_6_2" },
    stats: { doc: "stats_leo_smash_race_astra_6_2_v1", gameTitle: "leo_smash_race", version: "astra_6_2" },
  },

  /* Leo’s Fire Evolution */
  // A journey adds a row for every place it lights, so the counter counts
  // places, not journeys, and a row's standing cannot be counted either.
  "leo_fire_evolution/claude_fable_5_2": {
    ...FIRE,
    ...claude("leo_fire_evolution", "leo_fire_evolution"),
    noun: { en: ["journey", "journeys"], de: ["Reise", "Reisen"] },
    fetch: 100,
    placement: false,
    total: false,
  },
  // One board per world.
  "leo_fire_evolution/ember": {
    ...FIRE,
    edition: "GPT 6.2 Astra",
    collection: "leaderboard_leo_fire_evolution_v1_world_{world}",
    nameField: "alias",
    timestamp: false,
    noun: { en: ["trail", "trails"] },
  },
};

/** @type {Record<string, object>} */
export const BOARDS = Object.fromEntries(Object.entries(boards).map(([id, board]) => [id, Object.freeze({ id, ...board })]));

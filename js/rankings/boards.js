// Every board on whatthe.ai, in one place.
//
// An entry names one edition of one game and says which of a result's fields
// the rankings go by. Two things read this list: the rankings on the page
// (rankings.js) and the site's service (api/), which only keeps results for
// the boards listed here. So an edition added here has its board the moment
// the site is deployed, and nothing else has to be set up for it.
//
//   game       The game's name, and `edition` the model that made this one.
//   color      The game's colour: the header of the rankings panel.
//   order      The field a board is sorted by, higher first. Default "score".
//   nameField  The field that holds the player's name. Default "playerName".
//   parts      For an edition with several boards: what tells them apart
//              (a course, a table, a world).
//   daily      Set where the game has a shared daily run; `field` holds its day.
//   oldKeys    Where the edition kept device records before the rankings were
//              one system; read once, so nobody loses their own records.
//   noun       What one result is called, singular and plural.
//   fetch      How many rows to read at least, where several rows fold into
//              one result. `placement: false` where a row's standing would
//              mislead for that reason.
//   run        For such a board: what separates the id of a game from the
//              step in a row's id ("-p" in "k3x9-p4"). The rows of one game
//              then count as one game played, not as one each.
//   total      `false` where the counter would mislead all the same.
//
// To add an edition: add its entry here, then create its rankings with
// createRankings(BOARDS["game/edition"], rules). See README.md.
//
// No imports and no browser APIs: the service loads this file as it is.

const COSMIC = { game: "Cosmic Dodge", color: "#6a4dff", noun: { en: ["run", "runs"] } };
const HAMMURABI = { game: "Steve Jobs – Hammurabi", color: "#c98a1f", noun: { en: ["reign", "reigns"] } };
const CLICKER = { game: "Crazy Clicker", color: "#f0357f", noun: { en: ["round", "rounds"] } };
const BANANA = { game: "Banana Survivors", color: "#e5b700", noun: { en: ["run", "runs"] } };
const KEN = { game: "Ken.AI", color: "#3b4bd8", noun: { en: ["life", "lives"] } };
const RACER = { game: "Leos Smash Racer", color: "#ef4444", noun: { en: ["race", "races"], de: ["Rennen", "Rennen"] } };
const FIRE = { game: "Leo’s Fire Evolution", color: "#f08c1a" };
const GLUE = { game: "Glue It Wrong", color: "#7aa5c9", noun: { en: ["run", "runs"], de: ["Runde", "Runden"] } };
const SMASHER = { game: "Project Smasher", color: "#2440b3", noun: { en: ["smash", "smashes"], de: ["Smash", "Smashes"] } };
const BOXER = { game: "Ari the Boxer", color: "#c8102e", noun: { en: ["bout", "bouts"], de: ["Kampf", "Kämpfe"] } };

/** The Claude editions all kept their device records under the same kind of key. */
const claude = (slug) => ({
  edition: "Claude Fable 5.2",
  oldKeys: [`fable_board_${slug}_claude_fable_5_2_v1`],
});

const boards = {
  /* Cosmic Dodge */
  "cosmic_dodge/claude_fable_5_2": { ...COSMIC, ...claude("cosmic_dodge"), daily: { field: "day" } },
  "cosmic_dodge/gpt6_astra": { ...COSMIC, edition: "GPT-6 Astra", oldKeys: ["cosmic_dodge_gpt6_astra_levels_v3"] },
  "cosmic_dodge/grok_4_6": { ...COSMIC, edition: "Grok 4.6", oldKeys: ["cosmic_dodge_grok_4_6_levels_v1"] },
  // The first editions on the site: a result is a name and the level reached.
  "cosmic_dodge/gemini_3_5_flash": { ...COSMIC, edition: "Gemini 3.5 Flash (High)", order: "level" },
  "cosmic_dodge/chatgpt_o3_mini_high": { ...COSMIC, edition: "ChatGPT o3-mini-high", order: "level" },

  /* Steve Jobs – Hammurabi */
  "steve_jobs_hammurabi/claude_fable_5_2": { ...HAMMURABI, ...claude("steve_jobs_hammurabi"), daily: { field: "day" } },
  "steve_jobs_hammurabi/gpt6_astra": { ...HAMMURABI, edition: "GPT-6 Astra", order: "finalPawns" },
  "steve_jobs_hammurabi/grok3_reasoning": { ...HAMMURABI, edition: "Grok 3 Reasoning", order: "finalPawns" },

  /* Crazy Clicker */
  "crazy_clicker/claude_fable_5_2": { ...CLICKER, ...claude("crazy_clicker") },
  "crazy_clicker/grok_4_6": { ...CLICKER, edition: "Grok 4.6", oldKeys: ["crazy_clicker_grok_4_6_v1"] },
  "crazy_clicker/gemini_2_5_pro": { ...CLICKER, edition: "Gemini 2.5 Pro" },

  /* Banana Survivors */
  "banana_survivors/claude_fable_5_2": { ...BANANA, ...claude("banana_survivors") },
  "banana_survivors/gpt6_astra": { ...BANANA, edition: "GPT-6 Astra", oldKeys: ["banana_astra_device_v3"] },
  "banana_survivors/grok_4_6": { ...BANANA, edition: "Grok 4.6", oldKeys: ["banana_survivors_grok_4_6_device_v3"] },
  // The first Banana Survivors. It has no points, so a run is ranked by its kills.
  "banana_survivors/gemini_3_pro": {
    ...BANANA,
    edition: "Gemini 3 Pro",
    order: "kills",
    noun: { en: ["run", "runs"], de: ["Runde", "Runden"] },
  },

  /* Ken.AI */
  "kenai/claude_fable_5_2": { ...KEN, ...claude("kenai") },
  "kenai/grokbot": { ...KEN, edition: "Grokbot" },

  /* Leos Smash Racer */
  "leo_smash_race/claude_fable_5_2": { ...RACER, ...claude("leo_smash_race") },
  "leo_smash_race/grokbot": { ...RACER, edition: "Grokbot" },
  // One board per course and class, sorted by points and time in one number.
  "leo_smash_race/sol": { ...RACER, edition: "GPT-6.1 Sol", order: "order", parts: ["course", "mode"] },
  // Ricochet Rally. One board per table.
  "leo_smash_race/astra_6_2": { ...RACER, edition: "GPT 6.2 Astra", parts: ["table"] },

  /* Leo’s Fire Evolution */
  // A journey adds a row for every place it lights ("<journey>-p<places>"). The
  // rows of a journey count as one journey; a row's standing cannot be counted.
  "leo_fire_evolution/claude_fable_5_2": {
    ...FIRE,
    ...claude("leo_fire_evolution"),
    noun: { en: ["journey", "journeys"], de: ["Reise", "Reisen"] },
    fetch: 100,
    run: "-p",
    placement: false,
  },
  // One board per world.
  "leo_fire_evolution/ember": {
    ...FIRE,
    edition: "GPT 6.2 Astra",
    nameField: "alias",
    parts: ["world"],
    noun: { en: ["trail", "trails"] },
  },

  /* Glue It Wrong */
  // A run is both wrong builds and the proper fix; its points are the three rides' together.
  "glue_it_wrong/claude_fable_5_2": { ...GLUE, edition: "Claude Fable 5.2" },

  /* Project Smasher */
  // A smash is one throw at one wall; a point is a kilogram of block moved a metre.
  "smasher/claude_fable_5_2": { ...SMASHER, edition: "Claude Fable 5.2" },

  /* Ari the Boxer */
  // A bout is five toys, one after the other; the faster each is knocked out, the more points.
  "ari_the_boxer/claude_fable_5_2": { ...BOXER, edition: "Claude Fable 5.2" },
};

/** @type {Record<string, object>} */
export const BOARDS = Object.fromEntries(Object.entries(boards).map(([id, board]) => [id, Object.freeze({ id, ...board })]));

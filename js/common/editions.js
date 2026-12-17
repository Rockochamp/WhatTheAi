// Every edition on whatthe.ai under a short name ("title/edition"), with the
// model family that built it.
//
// Written by scripts/build-guides.py from seo/catalog.json: change the
// catalogue and run the script, not this file. The site's service (api/) reads
// it. It counts visits and takes votes only for what is listed here, so an
// edition added to the catalogue is known to it the moment the site is
// deployed.
//
// No imports and no browser APIs: the service loads this file as it is.

/** The model families, in the order the comparison lists them. */
export const FAMILIES = ["claude", "gpt", "gemini", "grok"];

/** "title/edition": the family that built it. */
export const EDITIONS = {
  "cosmic_dodge/claude_fable_5_2": "claude",
  "cosmic_dodge/gpt6_astra": "gpt",
  "cosmic_dodge/grok_4_6": "grok",
  "cosmic_dodge/gemini_3_5_flash": "gemini",
  "cosmic_dodge/chatgpt_o3_mini_high": "gpt",
  "steve_jobs_hammurabi/claude_fable_5_2": "claude",
  "steve_jobs_hammurabi/gpt6_astra": "gpt",
  "steve_jobs_hammurabi/grok3_reasoning": "grok",
  "crazy_clicker/claude_fable_5_2": "claude",
  "crazy_clicker/grok_4_6": "grok",
  "crazy_clicker/gemini_2_5_pro": "gemini",
  "yes_i_said_it/claude_fable_5_2": "claude",
  "yes_i_said_it/gpt_6_1_sol_medium": "gpt",
  "yes_i_said_it/gemini_2_5_pro": "gemini",
  "banana_survivors/claude_fable_5_2": "claude",
  "banana_survivors/gpt6_astra": "gpt",
  "banana_survivors/grok_4_6": "grok",
  "banana_survivors/gemini_3_pro": "gemini",
  "agi_barometer/claude_fable_5_2": "claude",
  "agi_barometer/grokbot": "grok",
  "agi_barometer/gemini_3_5_flash": "gemini",
  "agi_barometer/gemini_3_1_pro": "gemini",
  "kenai/claude_fable_5_2": "claude",
  "kenai/grokbot": "grok",
  "leo_smash_race/astra_6_2": "gpt",
  "leo_smash_race/claude_fable_5_2": "claude",
  "leo_smash_race/sol": "gpt",
  "leo_smash_race/grokbot": "grok",
  "leo_fire_evolution/claude_fable_5_2": "claude",
  "leo_fire_evolution/ember": "gpt",
  "glue_it_wrong/claude_fable_5_2": "claude",
  "smasher/claude_fable_5_2": "claude",
  "ari_the_boxer/claude_fable_5_2": "claude",
};

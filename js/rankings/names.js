// What a player's name is, everywhere on whatthe.ai.
//
// The rankings in the browser and the site's service (api/) both tidy a name
// with this one function, so a board never holds a name the site would not
// have made itself. Every page that shows a name (the rankings, and the
// champions on the homepage) asks the same question before it does. No
// imports, no browser APIs.

export const NAME_MAX = 16;
/** What a record carries when the player gave no name. Stored in English on every board. */
export const ANONYMOUS = "Anonymous";

// Control characters, angle brackets, and the invisible marks that can hide
// or reorder the letters of a name.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f<>​-‏‪-‮⁠-⁩﻿]/g;

/** Tidies a typed name. Cuts by whole characters, so an emoji is never halved. */
export function cleanName(raw, max = NAME_MAX) {
  const text = String(raw ?? "")
    .replace(UNSAFE, "")
    .replace(/\s+/g, " ")
    .trim();
  let name = "";
  for (const character of text) {
    if (name.length + character.length > max) break;
    name += character;
  }
  return name.trimEnd();
}

/**
 * Checks a name against the site's blocklist (js/common/blocklist.js). Short
 * words must match a whole word, so "Thomas", "Cassie" and "Michelle" pass.
 */
export function nameAllowed(name, blocklist) {
  const list =
    blocklist ?? (typeof offensiveWords !== "undefined" ? offensiveWords : []); // eslint-disable-line no-undef
  const lower = String(name).toLowerCase();
  const squashed = lower.replace(/[^a-z0-9]/g, "");
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  return !list.some((word) => {
    const w = String(word).replace(/\s+/g, "");
    if (!w) return false;
    if (w.length >= 5) return squashed.includes(w);
    return tokens.includes(w) || squashed === w;
  });
}

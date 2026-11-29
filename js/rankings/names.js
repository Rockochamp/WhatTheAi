// What a player's name is, everywhere on whatthe.ai.
//
// The rankings in the browser and the site's service (api/) both tidy a name
// with this one function, so a board never holds a name the site would not
// have made itself. No imports, no browser APIs.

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

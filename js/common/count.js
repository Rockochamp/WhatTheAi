// Tells the site's service that something happened, so it can be counted.
//
// The service keeps a number per day for a few things: a visit that began, an
// edition that was opened or played, a second version tried (api/src/counts.js).
// A page says which of them just happened and nothing else: no name, no
// address, nothing about the device. Whether it is a first visit or a return
// is what the browser's own note says (js/common/device.js).
//
// Counting must never get in anyone's way: nothing here waits, and nothing
// here fails. Only the real site counts.
import { ask, isLiveSite } from "./api.js?v=1";

/**
 * @param {Array<[string, string] | false | null | undefined>} pairs  What happened and where,
 *        e.g. [["visit", "new"], ["open", "kenai/grokbot"]]. Empty entries are skipped, so a
 *        caller can write `fresh && ["visit", "new"]`.
 * @param {object} [options]  { live, fetch } for tests.
 * @returns {Promise<boolean>}  Whether the service took it.
 */
export async function count(pairs, { live = isLiveSite(), fetch = globalThis.fetch } = {}) {
  const counts = pairs.filter(Array.isArray);
  if (!live || !counts.length) return false;
  try {
    await ask("/v1/counts", { body: { counts }, keepalive: true, fetch });
    return true;
  } catch {
    return false;
  }
}

/** How a visit is counted: the browser's first, or one of a browser that was here before. */
export const visitOf = ({ fresh, count: nth }) => fresh && ["visit", nth > 1 ? "back" : "new"];

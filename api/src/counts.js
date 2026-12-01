// How the site is used, as numbers per day.
//
// The rankings only know about finished games. Whether anyone who opens an
// edition plays it, tries a second version or ever comes back could not be
// told. A page now says so when it happens, and the service adds one to a
// number: what happened, where, and on which day. Nothing else is kept. There
// is no visitor in these rows, no moment and no order, only a count, so they
// cannot be put together into what one person did.
//
//   visit   a visit to the site began: "new" for a browser's first, "back"
//           for one that has been here before
//   screen  the page that visit began on was as narrow as a phone's ("phone")
//           or wider ("wide"). Counted by itself, so it cannot be put
//           together with "new" or "back".
//   open    an edition was opened, once per visit
//   play    something was pressed in it or a game was finished, once per visit
//   second  it was opened in a visit that had already opened another version
//           of the same title
//   dare    a result in it was sent to someone as a dare ("Beat my 1,240")
//   dared   it was opened through such a link
//
// Whether a browser has been here before is something only that browser
// knows (js/common/device.js); it tells the service "new" or "back" and
// nothing about itself.
import { EDITIONS } from "../../js/common/editions.js";
import { dayKey, integer, invalid } from "./http.js";

const DAY_MS = 864e5;
/** A page sends what one moment gave rise to: a visit, an edition opened, a second version. */
const AT_ONCE = 6;
const anEdition = (place) => Object.hasOwn(EDITIONS, place);
/** What can be counted, and where. */
const KINDS = {
  visit: (place) => place === "new" || place === "back",
  screen: (place) => place === "phone" || place === "wide",
  open: anEdition,
  play: anEdition,
  second: anEdition,
  dare: anEdition,
  dared: anEdition,
};

/**
 * POST /v1/counts   { counts: [["open", "kenai/grokbot"], ["visit", "back"]] }
 * Adds one to each of today's numbers. Answers { counted }.
 */
export async function addCounts(db, body, now) {
  const sent = body.counts;
  if (!Array.isArray(sent) || !sent.length || sent.length > AT_ONCE) throw invalid(`Between one and ${AT_ONCE} things are counted at once.`);
  const pairs = new Map();
  for (const pair of sent) {
    const [what, place] = Array.isArray(pair) ? pair : [];
    if (typeof what !== "string" || typeof place !== "string" || !Object.hasOwn(KINDS, what) || !KINDS[what](place))
      throw invalid("That is not something the service counts.");
    pairs.set(`${what} ${place}`, [what, place]);
  }
  const day = dayKey(now);
  await db.batch(
    [...pairs.values()].map(([what, place]) =>
      db.prepare("INSERT INTO counts (day, what, place, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, what, place) DO UPDATE SET n = n + 1").bind(day, what, place),
    ),
  );
  return { counted: pairs.size };
}

/**
 * GET /v1/counts
 *   days  how many days back, today included: 1 to 92, default 28
 * Answers { from, to, rows: [{ day, what, place, n }] }, oldest day first. A
 * day on which nothing was counted has no rows.
 */
export async function listCounts(db, query, now) {
  const days = integer(query.get("days"), { min: 1, max: 92, fallback: 28 });
  const from = dayKey(now - (days - 1) * DAY_MS);
  const { results } = await db.prepare("SELECT day, what, place, n FROM counts WHERE day >= ? ORDER BY day, what, place").bind(from).all();
  return { from, to: dayKey(now), rows: results.map(({ day, what, place, n }) => ({ day, what, place, n })) };
}

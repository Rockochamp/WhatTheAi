// What visitors pick: which version of a game did it best, and which missing
// version they would like to see built.
//
// Both are the same thing to the service: a poll with a fixed set of choices,
// and a number per choice. The polls and their choices come from the list of
// editions (js/common/editions.js), so nobody can open a poll or add a choice
// the site does not have:
//
//   best/<title>   for a title with more than one version: its editions
//   next           every title a model family has not built yet, as
//                  "<title>/<family>"
//
// Like a vote on Yes! I Said It., a pick is not tied to anyone. The browser
// remembers what it picked and says so when it changes its mind (`from`), and
// the service moves one from there to here. It is a show of hands, not an
// election.
import { EDITIONS, FAMILIES } from "../../js/common/editions.js";
import { invalid, notFound } from "./http.js";

/** Every poll and what can be picked in it: { "best/kenai": Set, "next": Set }. */
export function polls(editions = EDITIONS, families = FAMILIES) {
  const titles = new Map();
  for (const [edition, family] of Object.entries(editions)) {
    const title = edition.split("/")[0];
    if (!titles.has(title)) titles.set(title, { editions: [], families: new Set() });
    titles.get(title).editions.push(edition);
    titles.get(title).families.add(family);
  }
  const all = { next: new Set() };
  for (const [title, { editions: versions, families: built }] of titles) {
    if (versions.length > 1) all[`best/${title}`] = new Set(versions);
    for (const family of families) if (!built.has(family)) all.next.add(`${title}/${family}`);
  }
  return all;
}
const POLLS = polls();

const tally = (rows, choices) => Object.fromEntries(rows.filter(({ choice, n }) => choices.has(choice) && n > 0).map(({ choice, n }) => [choice, n]));

/**
 * GET /v1/votes
 * Every poll in one answer: { polls: { "best/kenai": { "kenai/grokbot": 3 }, "next": { "kenai/gpt": 5 } } }.
 * A choice nobody picked is left out, and so is a poll without picks.
 */
export async function listVotes(db) {
  const { results } = await db.prepare("SELECT poll, choice, n FROM votes ORDER BY poll, choice").all();
  const answer = {};
  for (const [poll, choices] of Object.entries(POLLS)) {
    const counted = tally(results.filter((row) => row.poll === poll), choices);
    if (Object.keys(counted).length) answer[poll] = counted;
  }
  return { polls: answer };
}

/**
 * POST /v1/votes/best/<title>   or   POST /v1/votes/next
 *   { from, to }
 * `from` is what this browser had picked in the poll (or null) and `to` what
 * it picks now (or null to take a pick back). The numbers move in one step.
 * Answers { poll, votes: { choice: n } }: the poll as it stands afterwards.
 */
export async function moveVote(db, poll, body) {
  const choices = Object.hasOwn(POLLS, poll) ? POLLS[poll] : null;
  if (!choices) throw notFound("There is no such poll.");
  const from = body.from ?? null;
  const to = body.to ?? null;
  const fits = (choice) => choice === null || (typeof choice === "string" && choices.has(choice));
  if (!fits(from) || !fits(to) || from === to) throw invalid("A pick moves between the choices of its poll, or to none.");
  const answers = await db.batch([
    ...(from ? [db.prepare("UPDATE votes SET n = MAX(0, n - 1) WHERE poll = ? AND choice = ?").bind(poll, from)] : []),
    ...(to ? [db.prepare("INSERT INTO votes (poll, choice, n) VALUES (?, ?, 1) ON CONFLICT (poll, choice) DO UPDATE SET n = n + 1").bind(poll, to)] : []),
    db.prepare("SELECT choice, n FROM votes WHERE poll = ?").bind(poll),
  ]);
  return { poll, votes: tally(answers.at(-1).results, choices) };
}

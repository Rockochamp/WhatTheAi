// What the Ai — the site's own service.
//
// One small Worker in front of one database. It keeps for whatthe.ai the
// results behind every game's rankings, the statements of Yes! I Said It.,
// what visitors pick, and a few numbers about how the site is used. It does
// not know who a visitor is: no account, no cookie, and no address is ever
// stored.
//
//   GET  /v1/health
//   GET  /v1/rankings/:game/:edition          a board, best first
//   GET  /v1/rankings/:game/:edition/place    where a score would stand
//   GET  /v1/rankings/:game/:edition/champions  the best of each finished week
//   POST /v1/rankings/:game/:edition          add one result
//   GET  /v1/plays                            how often every board was played
//   GET  /v1/champions                        last week's best on every board
//   GET  /v1/counts                           how the site is used, per day
//   POST /v1/counts                           count a visit, an edition opened or played
//   GET  /v1/votes                            what visitors pick
//   POST /v1/votes/best/:title                pick the version that did it best
//   POST /v1/votes/next                       ask for a version that does not exist yet
//   GET  /v1/said                             the board of statements
//   GET  /v1/said/:id                         one statement and its conversation
//   POST /v1/said                             say something (a person, where the check is on: person.js)
//   POST /v1/said/:id/vote                    agree or disagree
//
// Answers are JSON. A request that is turned down gets
// { error: { code, message } } and a matching status.
import { BOARDS } from "../../js/rankings/boards.js";
import { Problem, notFound } from "./http.js";
import { asksForPerson, person } from "./person.js";
import { addCounts, listCounts } from "./counts.js";
import { addResult, listChampions, listPlays, listResults, listWeekChampions, placeOfScore } from "./rankings.js";
import { addPost, listPosts, readThread, votePost } from "./said.js";
import { migrate } from "./schema.js";
import { listVotes, moveVote } from "./votes.js";

/** The pages that may use the service from a browser. */
const ORIGINS = new Set(["https://whatthe.ai", "https://www.whatthe.ai"]);
/** Nothing a page sends is longer than this many characters. */
const BODY_MAX = 8192;

/**
 * Lets a request through, or not. The limits are per visitor address and per
 * minute (wrangler.jsonc sets them); the address is only used for this count
 * and is not kept. Where no limiter is set up (tests, a run on a laptop)
 * everything passes.
 */
async function allow(limiter, key) {
  if (!limiter) return;
  let outcome;
  try {
    outcome = await limiter.limit({ key });
  } catch {
    return; // A limiter that is down must not take the site down with it.
  }
  if (!outcome.success) throw new Problem(429, "rate_limited", "Too many requests. Try again in a minute.");
}

async function bodyOf(request) {
  if (Number(request.headers.get("Content-Length")) > BODY_MAX) throw new Problem(413, "too_large", "That is too long.");
  const text = await request.text();
  if (text.length > BODY_MAX) throw new Problem(413, "too_large", "That is too long.");
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Problem(400, "invalid", "The request could not be read.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Problem(400, "invalid", "The request could not be read.");
  return body;
}

const wrongMethod = (allowed) => Object.assign(new Problem(405, "invalid", "That is not something this address does."), { allowed });

/** Finds what a request is for and answers it: [status, body]. */
async function route({ method, url, body, env, visitor, now, isPerson }) {
  const db = env.DB;
  const [version, area, ...rest] = url.pathname.split("/").filter(Boolean);
  if (!version) return [200, { service: "whatthe.ai", site: "https://whatthe.ai" }];
  if (version !== "v1") throw notFound();

  if (area === "health" && !rest.length) {
    if (method !== "GET") throw wrongMethod("GET");
    await db.prepare("SELECT (SELECT COUNT(*) FROM plays) AS boards, (SELECT COUNT(*) FROM said WHERE seq = 0) AS none").first();
    // `personCheck`: whether a statement is only kept once Turnstile has confirmed a person wrote it (person.js).
    return [200, { ok: true, boards: Object.keys(BOARDS).length, personCheck: asksForPerson(env) }];
  }

  if (area === "rankings") {
    const [game, edition, extra, ...more] = rest;
    const id = `${game}/${edition}`;
    const board = Object.hasOwn(BOARDS, id) ? BOARDS[id] : null;
    if (!board || more.length) throw notFound("There is no such board.");
    if (extra === undefined) {
      if (method === "GET") {
        await allow(env.READS, visitor);
        return [200, await listResults(db, board, url.searchParams, now)];
      }
      if (method === "POST") {
        await allow(env.WRITES, visitor);
        const result = await addResult(db, board, await body(), now);
        return [result.fresh ? 201 : 200, result];
      }
      throw wrongMethod("GET, POST");
    }
    if (extra === "place") {
      if (method !== "GET") throw wrongMethod("GET");
      await allow(env.READS, visitor);
      return [200, await placeOfScore(db, board, url.searchParams)];
    }
    if (extra === "champions") {
      if (method !== "GET") throw wrongMethod("GET");
      await allow(env.READS, visitor);
      return [200, await listChampions(db, board, url.searchParams, now)];
    }
    throw notFound();
  }

  if (area === "plays" && !rest.length) {
    if (method !== "GET") throw wrongMethod("GET");
    await allow(env.READS, visitor);
    return [200, await listPlays(db, BOARDS)];
  }

  if (area === "champions" && !rest.length) {
    if (method !== "GET") throw wrongMethod("GET");
    await allow(env.READS, visitor);
    return [200, await listWeekChampions(db, BOARDS, now)];
  }

  if (area === "counts" && !rest.length) {
    if (method === "GET") {
      await allow(env.READS, visitor);
      return [200, await listCounts(db, url.searchParams, now)];
    }
    if (method === "POST") {
      await allow(env.WRITES, visitor);
      return [200, await addCounts(db, await body(), now)];
    }
    throw wrongMethod("GET, POST");
  }

  if (area === "votes") {
    if (!rest.length) {
      if (method !== "GET") throw wrongMethod("GET");
      await allow(env.READS, visitor);
      return [200, await listVotes(db)];
    }
    if (rest.length > 2) throw notFound();
    if (method !== "POST") throw wrongMethod("POST");
    await allow(env.WRITES, visitor);
    return [200, await moveVote(db, rest.join("/"), await body())];
  }

  if (area === "said") {
    const [id, extra, ...more] = rest;
    if (more.length) throw notFound();
    if (id === undefined) {
      if (method === "GET") {
        await allow(env.READS, visitor);
        return [200, await listPosts(db, url.searchParams)];
      }
      if (method === "POST") {
        await allow(env.POSTS, visitor);
        const sent = await body();
        return [201, await addPost(db, sent, now, () => isPerson(sent.token))];
      }
      throw wrongMethod("GET, POST");
    }
    if (extra === undefined) {
      if (method !== "GET") throw wrongMethod("GET");
      await allow(env.READS, visitor);
      return [200, await readThread(db, id, url.searchParams)];
    }
    if (extra === "vote") {
      if (method !== "POST") throw wrongMethod("POST");
      await allow(env.WRITES, visitor);
      return [200, await votePost(db, id, await body())];
    }
    throw notFound();
  }

  throw notFound();
}

/**
 * A database that has just been created has no tables yet, and one from an
 * earlier version of the service lacks what was added since. The first
 * request that notices brings the database up to date and is then answered as
 * if it had always been so: setting the service up, or changing what it
 * keeps, never needs a separate step.
 */
async function heal(env, work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Problem || !/no such table|no such column|has no column named/i.test(String(error?.message))) throw error;
    try {
      await migrate(env.DB);
    } catch (problem) {
      // Two requests can notice at the same moment. The one that comes second finds the work done.
      if (!/duplicate column name/i.test(String(problem?.message))) throw problem;
    }
    return work();
  }
}

/**
 * Answers one request. `env` needs DB (a D1 database). READS, WRITES and POSTS
 * are optional rate limiters, and TURNSTILE_SECRET switches on the check that
 * a person is writing. `fetch` is how that check reaches Cloudflare.
 */
export async function handle(request, env, { now = Date.now(), fetch = globalThis.fetch } = {}) {
  const origin = request.headers.get("Origin");
  const known = origin !== null && ORIGINS.has(origin);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...(known ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
  };
  const answer = (status, body, more = {}) =>
    new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...headers, ...more } });
  const turnDown = (problem) =>
    answer(problem.status, { error: { code: problem.code, message: problem.message } }, problem.allowed ? { Allow: problem.allowed } : {});

  try {
    const method = request.method;
    // Another website's pages may not use the board through their visitors' browsers.
    if (origin !== null && !known) throw new Problem(403, "forbidden", "This service is for whatthe.ai.");
    if (method === "OPTIONS") {
      if (!known) throw new Problem(403, "forbidden", "This service is for whatthe.ai.");
      return answer(204, null, {
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      });
    }
    // Reading needs no origin, so the service can be checked from anywhere. Writing does.
    if (method === "POST" && !known) throw new Problem(403, "forbidden", "This service is for whatthe.ai.");

    let sent;
    const body = () => (sent ??= bodyOf(request));
    const visitor = request.headers.get("CF-Connecting-IP") ?? "local";
    const url = new URL(request.url);
    // A token is good once. A request that is answered a second time (see heal) does not ask Turnstile twice.
    let confirmed = null;
    const isPerson = (token) => (confirmed ??= person(env, token, visitor, fetch));
    const [status, result] = await heal(env, () => route({ method, url, body, env, visitor, now, isPerson }));
    return answer(status, result);
  } catch (error) {
    if (error instanceof Problem) return turnDown(error);
    // Most often the database: asleep, over its daily allowance, or mid-deploy.
    console.error("whatthe.ai service:", error?.stack ?? error);
    return turnDown(new Problem(503, "unavailable", "The service could not answer just now."));
  }
}

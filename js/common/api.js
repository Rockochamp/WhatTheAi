// The site's own service (api/ in this repository): where the rankings of
// every game and the statements of Yes! I Said It. are kept.
//
// This file knows the service's address and how to ask it for something.
// Nothing else on the site talks to it in any other way.

/**
 * Where the service lives: the address Cloudflare gave it when it was deployed
 * (see api/README.md). A request is this address and a path, so nothing
 * follows the host here.
 */
export const API = "https://whattheai-api.rockochamp3000.workers.dev";

const LIVE_HOSTS = ["whatthe.ai", "www.whatthe.ai"];

/**
 * The service is only used on the real site, so a preview or a copy of a page
 * never writes to what everyone shares. (The service would not let it, either.)
 */
export const isLiveSite = (place = globalThis.location) => !!place && LIVE_HOSTS.includes(place.hostname);

export class ApiError extends Error {
  /**
   * @param {string} code  What went wrong, in a word: "offline" or "timeout" when the service
   *        could not be reached, otherwise its own answer ("invalid", "not_found",
   *        "rate_limited", "unavailable", …).
   * @param {string} [message]  The service's sentence about it, when it gave one.
   */
  constructor(code, message = code) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

/**
 * Asks the service. With a `body` the request adds something (POST),
 * without one it reads (GET). Answers with the parsed reply.
 *
 * A body travels as plain text. A browser sends that straight away instead of
 * first asking the service for permission, so a result can still leave while
 * its page is closing (`keepalive`).
 *
 * @param {string} path  "/v1/…"
 * @param {object} [options]  { body, keepalive, timeout, fetch }
 */
export async function ask(path, { body, keepalive = false, timeout = 9000, fetch = globalThis.fetch } = {}) {
  if (typeof fetch !== "function") throw new ApiError("offline");
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), timeout);
  try {
    const response = await fetch(API + path, {
      method: body === undefined ? "GET" : "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      keepalive,
      signal: control.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(data?.error?.code ?? `HTTP_${response.status}`, data?.error?.message);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(control.signal.aborted ? "timeout" : "offline");
  } finally {
    clearTimeout(timer);
  }
}

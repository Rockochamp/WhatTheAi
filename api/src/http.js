// Small pieces every route uses.

/** A request the service turns down, with the answer it gets. */
export class Problem extends Error {
  /**
   * @param {number} status  HTTP status.
   * @param {string} code    A word a page can act on: "invalid", "forbidden", "not_found",
   *                         "too_large", "rate_limited", "unavailable" or "internal"; for a
   *                         statement also "not_checked" and "not_set_up" (person.js).
   * @param {string} [message]  A sentence for a person.
   */
  constructor(status, code, message = code) {
    super(message);
    this.name = "Problem";
    this.status = status;
    this.code = code;
  }
}

export const invalid = (message) => new Problem(400, "invalid", message);
export const notFound = (message = "Nothing here.") => new Problem(404, "not_found", message);

/** A whole number from a query string, kept inside its bounds. */
export function integer(value, { min, max, fallback }) {
  if (value === null || value === undefined || value === "") return fallback;
  const number = Number(value);
  if (!Number.isInteger(number)) throw invalid("A number in the address is not a whole number.");
  return Math.min(max, Math.max(min, number));
}

/** A number from a query string or a body. `undefined` when it was left out. */
export function number(value, what) {
  if (value === null || value === undefined || value === "") return undefined;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > 1e15) throw invalid(`${what} is not a number the service can keep.`);
  return parsed;
}

/** UTC calendar day, e.g. "2026-11-29". */
export const dayKey = (ms) => new Date(ms).toISOString().slice(0, 10);

/** A week is named by its Monday (UTC), e.g. "2026-11-23" for Monday 23 to Sunday 29 November. */
export function weekKey(ms) {
  const day = new Date(ms);
  const sinceMonday = (day.getUTCDay() + 6) % 7;
  return dayKey(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - sinceMonday));
}

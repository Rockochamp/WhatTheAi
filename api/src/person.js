// Is a person writing?
//
// Before a statement of Yes! I Said It. is kept, Cloudflare Turnstile is asked
// whether the token that came with it belongs to a check a person's browser
// passed on whatthe.ai. The page gets that token before it sends the statement
// (see /js/said/human.js); here it is confirmed, once, with the widget's secret.
//
// The check is on when the Worker has a secret called TURNSTILE_SECRET (set in
// the Cloudflare dashboard, never in this repository). Without it nothing is
// asked for, so the service also runs where no widget exists: in tests, on a
// laptop, or before the widget has been created.
import { Problem } from "./http.js";

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** A token is only good for a check that ran on the site itself, */
const HOSTS = new Set(["whatthe.ai", "www.whatthe.ai"]);
/** and that was made for a statement (the page names it so: ACTION in /js/said/human.js). */
const ACTION = "said";
const TOKEN_MAX = 2048;
/** How long Turnstile may take to answer before the writer is asked to try again. */
const WITHIN_MS = 8_000;

const refused = () => new Problem(403, "not_checked", "Could not confirm that a person is writing. Reload the page and try again.");
// Better to ask the writer to try again than to keep what nobody checked.
const unreachable = () => new Problem(503, "unavailable", "The check that a person is writing could not be reached. Try again in a moment.");

// Pasted with a space or a line break at its end, it is still the same secret.
const secretOf = (env) => (typeof env.TURNSTILE_SECRET === "string" ? env.TURNSTILE_SECRET.trim() : "");

/** Whether the check is on. /v1/health says so, which is how to see that the secret has arrived. */
export const asksForPerson = (env) => secretOf(env) !== "";

/**
 * Lets a statement through, or not. `token` is what the page sent along,
 * `visitor` the address it came from (passed on for the check, not kept).
 */
export async function person(env, token, visitor, fetch = globalThis.fetch) {
  const secret = secretOf(env);
  if (!secret) return;
  if (typeof token !== "string" || !token || token.length > TOKEN_MAX) throw refused();
  let outcome;
  try {
    const response = await fetch(VERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token, ...(visitor && visitor !== "local" ? { remoteip: visitor } : {}) }),
      signal: AbortSignal.timeout(WITHIN_MS),
    });
    outcome = await response.json();
  } catch {
    throw unreachable();
  }
  const codes = Array.isArray(outcome?.["error-codes"]) ? outcome["error-codes"] : [];
  // Turnstile's own trouble is not the writer's: they are not told to reload, only to try again.
  if (codes.includes("internal-error")) throw unreachable();
  // Neither is a secret on the Worker that is not the widget's. That one is worth a line in the log.
  if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) {
    console.error("Turnstile does not accept TURNSTILE_SECRET. It has to be the secret key of the widget whose site key is in /js/said/human.js.");
    throw new Problem(503, "not_set_up", "The check that a person is writing is not set up correctly yet, so nothing can be posted right now.");
  }
  if (outcome?.success !== true || !HOSTS.has(outcome.hostname) || outcome.action !== ACTION) throw refused();
}

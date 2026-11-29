// Yes! I Said It. — the board that every edition of the app shares.
//
// The statements are kept by the site's own service (api/ in this
// repository). An edition looks and behaves the way its model made it; this
// file is only how it reads the board and writes to it, so all editions see
// the same conversations.
//
// A statement, as every edition gets it:
//   { id, text, parentId, upvotes, downvotes, score, replies, depth, branches, timestamp }
// `parentId` is null for a statement and the id of what it answers for a
// reply. `replies` counts the direct replies, `depth` how many statements it
// stands below, and `branches` how many statements below it have replies of
// their own. `timestamp` is in milliseconds.
import { ApiError, ask, isLiveSite } from "../common/api.js?v=1";
import { createHuman } from "./human.js?v=1";

export { isLiveSite };

/** Characters in a statement. The service holds every edition to it. */
export const TEXT_MAX = 420;

export class BoardError extends Error {
  /**
   * @param {string} code  "offline", "timeout", "invalid", "not_found", "rate_limited" or "unavailable";
   *        for a statement also "not_checked", "check_blocked", "check_cancelled" or "check_failed", when
   *        it could not be confirmed that a person is writing (human.js).
   */
  constructor(code, message) {
    super(message);
    this.name = "BoardError";
    this.code = code;
  }
}

// What went wrong, for a person. The service's own sentences are used where it has one.
const SENTENCES = {
  offline: "The board could not be reached. Check your connection and try again.",
  timeout: "The board took too long to answer. Try again.",
  unavailable: "The board is resting for a moment. Try again soon.",
  rate_limited: "That was a lot at once. Try again in a minute.",
  not_checked: "Could not confirm that a person is writing. Reload the page and try again.",
  check_failed: "Could not confirm that a person is writing. Try again.",
  check_cancelled: "Nothing was posted: the check that a person is writing was not finished.",
  check_blocked: "The check that a person is writing could not load. If a content blocker is on, allow it for this page and try again.",
};
const explain = (error) =>
  error instanceof BoardError
    ? error
    : new BoardError(
        error instanceof ApiError || error?.name === "CheckError" ? error.code : "offline",
        SENTENCES[error?.code] ?? (error instanceof ApiError && error.message !== error.code ? error.message : SENTENCES.offline),
      );

/**
 * Keeps something on the page up to date. `read` fetches it; `receive` gets it
 * once at the start and then whenever it has changed. The board is asked again
 * every few seconds while people are writing, less and less often while
 * nothing happens, and not at all while the page is in the background.
 * `fail` hears about it once when the board stops answering; `receive` is
 * called again as soon as it is back. Returns a function that stops it.
 */
function keepWatch(watchers, read, receive, fail = () => {}, { every = 10000, slowest = 60000 } = {}) {
  let stopped = false;
  let timer = 0;
  let wait = every;
  let last;
  let failed = false;
  let busy = false;
  let again = false;
  const hidden = () => typeof document !== "undefined" && document.hidden;

  async function look(soon = false) {
    if (stopped) return;
    if (soon) wait = every;
    if (busy) {
      again = soon || again; // something changed while the board was being read: read it once more
      return;
    }
    busy = true;
    clearTimeout(timer);
    try {
      const value = await read();
      if (stopped) return;
      const now = JSON.stringify(value);
      if (now !== last || failed) {
        last = now;
        failed = false;
        wait = every;
        receive(value);
      } else wait = Math.min(slowest, wait * 1.5);
    } catch (error) {
      if (stopped) return;
      wait = Math.min(slowest, wait * 2);
      if (!failed) {
        failed = true;
        fail(explain(error));
      }
    } finally {
      busy = false;
      if (!stopped) {
        if (again) {
          again = false;
          look(true);
        } else if (!hidden()) timer = setTimeout(look, wait);
      }
    }
  }
  const wake = () => (hidden() ? clearTimeout(timer) : look(true));
  const watcher = { look };
  watchers.add(watcher);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);
  look();
  return () => {
    stopped = true;
    clearTimeout(timer);
    watchers.delete(watcher);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", wake);
  };
}

/**
 * The board.
 *
 *   list({ order, limit, after })   One page: { posts, next }. order is "latest" (default),
 *                                   "top" (highest score first) or "bottom". Pass a page's
 *                                   `next` as `after` for the one that follows; null means
 *                                   there is none. Statements and replies alike.
 *   thread(id, { replies, limit })  One statement with its conversation:
 *                                   { post, ancestors, replies }, or null when it is not on
 *                                   the board. `ancestors` runs from the first statement
 *                                   down to the one it answers; replies come "oldest"
 *                                   (default) or "latest" first, up to `limit` (60).
 *   post(text, parentId)            Says something. Answers with the new statement. On the real
 *                                   site Turnstile first confirms that a person is writing: out
 *                                   of sight, or in a sheet of its own if it has to ask
 *                                   (human.js).
 *   vote(id, from, to)              Moves a vote between "upvote", "downvote" and null.
 *                                   Answers with the statement and its new counts.
 *   watch(read, receive, fail)      Live updates; see keepWatch above.
 *
 * Whatever goes wrong is thrown as a BoardError with a sentence a page can show.
 * On the real site this is the public board. Anywhere else (a preview, a
 * copy) it is an empty board kept in the page, so nothing leaves it.
 *
 * @param {object} [options]  For tests: { fetch, live, human }.
 */
export function openBoard({ fetch, live = isLiveSite(), human = isLiveSite() ? createHuman() : null } = {}) {
  if (!live) return memoryBoard();
  // The check starts when somebody begins to write, so it is done by the time they send.
  human?.watch?.();
  const watchers = new Set();
  const changed = () => {
    for (const watcher of watchers) watcher.look(true);
  };
  const send = (path, options) =>
    ask(path, { fetch, ...options }).catch((error) => {
      throw explain(error);
    });
  return {
    live: true,
    async list({ order = "latest", limit = 40, after = null } = {}) {
      const query = new URLSearchParams({ order, limit });
      if (after) query.set("after", after);
      const page = await send(`/v1/said?${query}`);
      return { posts: page?.posts ?? [], next: page?.next ?? null };
    },
    async thread(id, { replies = "oldest", limit = 60 } = {}) {
      try {
        return await send(`/v1/said/${encodeURIComponent(id)}?${new URLSearchParams({ replies, limit })}`);
      } catch (error) {
        if (error.code === "not_found") return null;
        throw error;
      }
    },
    async post(text, parentId = null) {
      const token = human
        ? await human.token().catch((error) => {
            throw explain(error);
          })
        : null;
      const { post } = await send("/v1/said", { body: token ? { text, parentId, token } : { text, parentId } });
      changed();
      return post;
    },
    async vote(id, from, to) {
      const { post } = await send(`/v1/said/${encodeURIComponent(id)}/vote`, { body: { from, to } });
      changed();
      return post;
    },
    watch: (read, receive, fail, pace) => keepWatch(watchers, read, receive, fail, pace),
  };
}

/** The same board, kept in the page. It starts empty and is gone when the page closes. */
function memoryBoard() {
  const posts = [];
  const watchers = new Set();
  const changed = () => {
    for (const watcher of watchers) watcher.look(true);
  };
  const find = (id) => posts.find((post) => post.id === id);
  const copy = (post) => ({ ...post });
  return {
    live: false,
    async list({ order = "latest", limit = 40, after = null } = {}) {
      const by = {
        latest: (a, b) => b.timestamp - a.timestamp || posts.indexOf(b) - posts.indexOf(a),
        top: (a, b) => b.score - a.score || posts.indexOf(b) - posts.indexOf(a),
        bottom: (a, b) => a.score - b.score || posts.indexOf(a) - posts.indexOf(b),
      }[order];
      if (!by) throw new BoardError("invalid", "The board can be read latest, top or bottom first.");
      const from = Number(after) || 0;
      const sorted = [...posts].sort(by);
      return { posts: sorted.slice(from, from + limit).map(copy), next: from + limit < sorted.length ? String(from + limit) : null };
    },
    async thread(id, { replies = "oldest", limit = 60 } = {}) {
      const post = find(id);
      if (!post) return null;
      const ancestors = [];
      for (let above = find(post.parentId); above && ancestors.length < 64; above = find(above.parentId)) ancestors.unshift(copy(above));
      const answers = posts.filter((entry) => entry.parentId === id);
      if (replies === "latest") answers.reverse();
      return { post: copy(post), ancestors, replies: answers.slice(0, limit).map(copy) };
    },
    async post(raw, parentId = null) {
      const text = String(raw ?? "").trim();
      if (!text) throw new BoardError("invalid", "Write something first.");
      if (Array.from(text).length > TEXT_MAX) throw new BoardError("invalid", `Keep it to ${TEXT_MAX} characters.`);
      const parent = parentId === null ? null : find(parentId);
      if (parentId !== null && !parent) throw new BoardError("not_found", "That statement is no longer on the board.");
      if (parent) {
        // A first reply makes its parent a branch of everything above it.
        if (!parent.replies) for (let above = find(parent.parentId); above; above = find(above.parentId)) above.branches += 1;
        parent.replies += 1;
      }
      const post = {
        id: `here-${posts.length + 1}`,
        text,
        parentId,
        upvotes: 0,
        downvotes: 0,
        score: 0,
        replies: 0,
        depth: parent ? parent.depth + 1 : 0,
        branches: 0,
        timestamp: Date.now(),
      };
      posts.push(post);
      changed();
      return copy(post);
    },
    async vote(id, from, to) {
      const post = find(id);
      if (!post) throw new BoardError("not_found", "That statement is no longer on the board.");
      const kinds = ["upvote", "downvote", null];
      if (!kinds.includes(from) || !kinds.includes(to) || from === to) throw new BoardError("invalid", "A vote moves between upvote, downvote and none.");
      post.upvotes = Math.max(0, post.upvotes + Number(to === "upvote") - Number(from === "upvote"));
      post.downvotes = Math.max(0, post.downvotes + Number(to === "downvote") - Number(from === "downvote"));
      post.score = post.upvotes - post.downvotes;
      changed();
      return copy(post);
    },
    watch: (read, receive, fail, pace) => keepWatch(watchers, read, receive, fail, pace),
  };
}

// Two stores with one interface: the live public board on whatthe.ai, and
// an in-memory room of sample statements everywhere else, so previews and
// tests can never write to the real board.
import { PAGE_SIZE, REPLY_LIMIT, VOTE_KEY, normalizePost, validateText, validId, voteChange, sortPosts } from "./core.js?v=1";
import { isLiveSite, openBoard } from "../../../js/said/board.js?v=1";

export function readJson(key, fallback, storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage.getItem(key));
    return value === null || value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
}
export function writeJson(key, value, storage = globalThis.localStorage) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function readVotes(storage) {
  const v = readJson(VOTE_KEY, {}, storage);
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
function rememberVote(id, vote, storage) {
  const votes = readVotes(storage);
  if (vote) votes[id] = vote;
  else delete votes[id];
  return writeJson(VOTE_KEY, votes, storage);
}

// How this edition's four views read the board. "Split" sorts what is loaded, newest first.
const ORDER = { latest: "latest", yes: "top", no: "bottom", split: "latest" };
const GONE = "That statement is no longer on the board.";

/** The live board. `board` is the site's board (js/said/board.js). */
export function createLiveStore(board, storage) {
  const busy = new Set(),
    list = (posts) => posts.map((p) => normalizePost(p.id, p)),
    gone = (error) => {
      throw error.code === "not_found" ? new Error(GONE) : error;
    };
  return {
    live: true,
    async page(mode = "latest", cursor = null) {
      const page = await board.list({ order: ORDER[mode] ?? ORDER.latest, limit: PAGE_SIZE, after: cursor });
      return { posts: list(page.posts), cursor: page.next, hasMore: page.next !== null };
    },
    async get(id) {
      if (!validId(id)) return null;
      const thread = await board.thread(id, { limit: 0 });
      return thread ? normalizePost(thread.post.id, thread.post) : null;
    },
    async replies(id) {
      if (!validId(id)) return [];
      const thread = await board.thread(id, { limit: REPLY_LIMIT });
      return thread ? list(thread.replies).sort((a, b) => a.timestamp - b.timestamp) : [];
    },
    async post(value, parentId = null) {
      if (globalThis.navigator?.onLine === false) throw new Error("You are offline. Your words are kept here until you reconnect.");
      const text = validateText(value);
      if (parentId !== null && !validId(parentId)) throw new Error("That statement cannot be replied to.");
      const post = await board.post(text, parentId).catch(gone);
      return normalizePost(post.id, post);
    },
    async vote(id, requested) {
      if (!validId(id)) throw new Error("That statement is unavailable.");
      if (busy.has(id)) return null;
      busy.add(id);
      try {
        const remembered = readVotes(storage)[id],
          previous = remembered === "upvote" || remembered === "downvote" ? remembered : null;
        // The same rule as everywhere in this edition: the same button twice takes the vote back.
        const { next } = voteChange({}, previous, requested);
        const post = await board.vote(id, previous, next).catch(gone);
        return { post: normalizePost(id, post), next, remembered: rememberVote(id, next, storage) };
      } finally {
        busy.delete(id);
      }
    },
  };
}

const SAMPLES = [
  ["Pineapple belongs on pizza.", 61, 58],
  ["The sequel is almost never better.", 44, 19],
  ["Remote work made us better at writing and worse at talking.", 37, 33],
  ["Every app should have an undo button for everything.", 92, 4],
  ["Breakfast is the least interesting meal.", 12, 71],
  ["A walk fixes more problems than a meeting.", 80, 9],
  ["Spoilers do not ruin a good story.", 28, 30],
  ["Board games are better with exactly four people.", 21, 17],
  ["Homework for small children should not exist.", 55, 22],
  ["Dark mode is easier on the eyes and harder to read.", 18, 24],
  ["The best feature a phone ever had was a battery that lasted a week.", 70, 6],
  ["If a recipe needs a story first, it should at least be a good story.", 33, 3],
];
/** An in-memory room with the same interface. Nothing leaves the page. */
export function createDemoStore(storage, now = () => Date.now()) {
  let n = 0;
  const posts = SAMPLES.map(([text, up, down], i) => normalizePost(`sample-${i + 1}`, { text, upvotes: up, downvotes: down, timestamp: now() - (i * 5 + 2) * 3600000 }));
  posts.push(normalizePost("sample-reply-1", { text: "Only if the pizza agrees.", parentId: "sample-1", upvotes: 9, downvotes: 1, timestamp: now() - 3000000 }));
  posts.push(normalizePost("sample-reply-2", { text: "Sweet and salty is the whole point.", parentId: "sample-1", upvotes: 14, downvotes: 6, timestamp: now() - 1000000 }));
  const find = (id) => posts.find((p) => p.id === id);
  return {
    live: false,
    async page(mode = "latest", cursor = null) {
      const all = sortPosts(posts, mode === "split" ? "latest" : mode),
        from = cursor ?? 0;
      return { posts: all.slice(from, from + PAGE_SIZE).map((p) => ({ ...p })), cursor: from + PAGE_SIZE, hasMore: from + PAGE_SIZE < all.length };
    },
    async get(id) {
      const p = find(id);
      return p ? { ...p } : null;
    },
    async replies(id) {
      return posts.filter((p) => p.parentId === id).sort((a, b) => a.timestamp - b.timestamp).map((p) => ({ ...p }));
    },
    async post(value, parentId = null) {
      const text = validateText(value);
      if (parentId !== null && !find(parentId)) throw new Error("That statement is no longer on the board.");
      const post = normalizePost(`mine-${++n}`, { text, parentId, upvotes: 0, downvotes: 0, timestamp: now() });
      posts.push(post);
      return { ...post };
    },
    async vote(id, requested) {
      const p = find(id);
      if (!p) throw new Error("That statement is no longer on the board.");
      const change = voteChange(p, readVotes(storage)[id] ?? null, requested);
      Object.assign(p, { upvotes: change.upvotes, downvotes: change.downvotes, score: change.score });
      return { post: { ...p }, next: change.next, remembered: rememberVote(id, change.next, storage) };
    },
  };
}

let connecting;
/** The live board on whatthe.ai; the sample room anywhere else. */
export function connect() {
  connecting ??= Promise.resolve(isLiveSite() ? createLiveStore(openBoard()) : createDemoStore());
  return connecting;
}

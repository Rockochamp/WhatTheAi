// The public board, as this edition uses it. The statements themselves are
// kept by the site's own service; js/said/board.js reads and writes them for
// every edition of the app.
import { PAGE_SIZE, VOTE_KEY, normalizePost, validateText, validId, voteChange } from './core.js';
import { openBoard } from '../../../js/said/board.js?v=1';


export function readStorage(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value === null ? fallback : value; } catch { return fallback; }
}
export function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function getVote(id) {
  const value = readStorage(VOTE_KEY, {});
  const vote = value && typeof value === 'object' ? value[id] : null;
  return ['upvote','downvote'].includes(vote) ? vote : null;
}
function saveVote(id, vote) {
  const old = readStorage(VOTE_KEY, {}), votes = old && typeof old === 'object' && !Array.isArray(old) ? old : {};
  if (vote) votes[id] = vote; else delete votes[id];
  return writeStorage(VOTE_KEY, votes);
}
let connecting;
export function connect() {
  if (!connecting) connecting = Promise.resolve(createBoardStore(openBoard()));
  return connecting;
}
// A statement as this edition's core reads one: its time is an object that can say its milliseconds.
function read(post) { return normalizePost(post.id, { ...post, timestamp: { toMillis: () => post.timestamp } }); }
export function createBoardStore(board) {
  const pendingVotes = new Set();
  const order = mode => mode === 'love' ? 'top' : mode === 'hate' ? 'bottom' : 'latest';
  async function page(mode, after = null) {
    const result = await board.list({ order: order(mode), limit: PAGE_SIZE, after });
    return { posts: result.posts.map(read), cursor: result.next, hasMore: result.next !== null };
  }
  // What the board has just told us, so asking for the same statement again right away costs nothing.
  const known = new Map();
  function remember(posts) {
    if (known.size > 400) known.clear();
    for (const post of posts) known.set(post.id, { post, at: Date.now() });
  }
  // A statement and its replies arrive in one answer; whoever listens to either shares it.
  const threads = new Map();
  function listenThread(id, listener) {
    let shared = threads.get(id);
    if (!shared) {
      shared = { listeners: new Set(), heard: false, thread: null };
      threads.set(id, shared);
      shared.stop = board.watch(() => board.thread(id, { limit: 60 }), thread => {
        shared.heard = true; shared.thread = thread;
        if (thread) remember(thread.ancestors);
        for (const each of [...shared.listeners]) each.receive(thread);
      }, error => { for (const each of [...shared.listeners]) each.fail?.(error); });
    } else if (shared.heard) queueMicrotask(() => { if (shared.listeners.has(listener)) listener.receive(shared.thread); });
    shared.listeners.add(listener);
    return () => { shared.listeners.delete(listener); if (!shared.listeners.size && threads.get(id) === shared) { shared.stop(); threads.delete(id); } };
  }
  return {
    listenFeed(mode, receive, fail) {
      return board.watch(() => page(mode), result => receive({ ...result, cached: false }), fail);
    },
    more(mode, cursor) { return page(mode, cursor); },
    async getPost(id) {
      if (!validId(id)) throw new Error('This conversation link is invalid.');
      const fresh = known.get(id);
      if (fresh && Date.now() - fresh.at < 30000) return read(fresh.post);
      const thread = await board.thread(id, { limit: 0 });
      if (thread) remember([thread.post, ...thread.ancestors]);
      return thread ? read(thread.post) : null;
    },
    listenPost(id, receive, fail) {
      return listenThread(id, { receive: thread => receive(thread ? read(thread.post) : null), fail });
    },
    listenReplies(id, receive, fail) {
      return listenThread(id, { receive: thread => receive(thread ? thread.replies.map(read).sort((a,b)=>a.timestamp-b.timestamp) : []), fail });
    },
    async post(value, parentId = null) {
      if (navigator.onLine === false) throw new Error('You’re offline. Your draft is kept here; reconnect before sending.');
      const text = validateText(value);
      if (parentId !== null && !validId(parentId)) throw new Error('Choose a valid conversation first.');
      try { return read(await board.post(text, parentId)); }
      catch (error) { throw error.code === 'not_found' ? new Error('This conversation is no longer available.') : error; }
    },
    async vote(id, requested) {
      if (!validId(id)) throw new Error('This statement is unavailable.');
      if (pendingVotes.has(id)) return null;
      pendingVotes.add(id);
      const perform = async () => {
        const previous = getVote(id), { next } = voteChange({}, previous, requested);
        let post;
        try { post = await board.vote(id, previous, next); }
        catch (error) { throw error.code === 'not_found' ? new Error('This statement is no longer available.') : error; }
        // The browser remembers the vote only once the board has it.
        const result = { post: read(post), next };
        result.remembered = saveVote(id, next);
        return result;
      };
      try { return navigator.locks ? await navigator.locks.request(`yesisaidit-vote-${id}`,perform) : await perform(); }
      finally { pendingVotes.delete(id); }
    }
  };
}

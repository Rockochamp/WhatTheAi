import test from 'node:test';
import assert from 'node:assert/strict';
import {validateText, voteChange, normalizePost, visiblePosts, divisiveness, validId} from '../apps/yes_i_said_it/gpt_6_1_sol_medium/core.js';
import {createBoardStore, getVote} from '../apps/yes_i_said_it/gpt_6_1_sol_medium/store.js';
import {PAGE_SIZE} from '../apps/yes_i_said_it/gpt_6_1_sol_medium/core.js';
import {openBoard} from '../js/said/board.js';
import {fakeService} from './helpers/service.mjs';

test('opinions reject blank and over-limit text, preserve literal markup and Unicode',()=>{
  assert.throws(()=>validateText(' \n '));assert.throws(()=>validateText('a'.repeat(421)));
  assert.equal(validateText(' 😀 '.repeat(140)).length>0,true);
  assert.equal(validateText('  <img onerror=alert(1)>\r\nI said it. '),'<img onerror=alert(1)>\nI said it.');
  assert.equal(validateText('é'.repeat(420)).length,420);assert.throws(()=>validateText('😀'.repeat(421)));
});
test('vote new, cancel and switch keep both counters and net score consistent',()=>{
  assert.deepEqual(voteChange({upvotes:4,downvotes:2},null,'upvote'),{next:'upvote',upvotes:5,downvotes:2,score:3});
  assert.deepEqual(voteChange({upvotes:4,downvotes:2},'upvote','upvote'),{next:null,upvotes:3,downvotes:2,score:1});
  assert.deepEqual(voteChange({upvotes:4,downvotes:2},'upvote','downvote'),{next:'downvote',upvotes:3,downvotes:3,score:0});
  assert.deepEqual(voteChange({upvotes:0,downvotes:0},'upvote','downvote'),{next:'downvote',upvotes:0,downvotes:1,score:-1});
  assert.throws(()=>voteChange({},null,'bogus'));
});
test('divisive feed prioritises actual balanced debate, filters search and hidden voices',()=>{
  const a={id:'a',text:'AI creativity',upvotes:10,downvotes:10,score:0,timestamp:1};
  const b={id:'b',text:'Games',upvotes:100,downvotes:0,score:100,timestamp:2};
  assert.ok(divisiveness(a)>divisiveness(b));
  assert.equal(visiblePosts([b,a],'debate','',new Set())[0].id,'a');
  assert.equal(visiblePosts([a,b],'love','',new Set())[0].id,'b');
  assert.equal(visiblePosts([a,b],'hate','',new Set())[0].id,'a');
  assert.deepEqual(visiblePosts([a,b],'recent','ai',new Set()).map(p=>p.id),['a']);
  assert.equal(visiblePosts([a,b],'recent','',new Set(['a'])).length,1);
});
test('legacy posts normalise safely and invalid IDs cannot become document paths',()=>{
  const p=normalizePost('safe',{text:'hello',upvotes:4,downvotes:2,score:999,parentId:'../bad',timestamp:{seconds:100}});
  assert.equal(p.score,2);assert.equal(p.parentId,null);assert.equal(p.timestamp,100000);
  assert.equal(normalizePost('a',{upvotes:NaN,downvotes:-4}).score,0);
  assert.ok(validId('Abc_123-x'));assert.ok(!validId('a/b'));assert.ok(!validId(''));
});
/** The store on the site's real service code, with a database in memory. */
function live(seed = []) {
  const service = fakeService();
  for (const statement of seed) service.said.seed(statement);
  return { service, store: createBoardStore(openBoard({ fetch: service.fetch, live: true })) };
}
const gets = service => service.calls.filter(call => call.method === 'GET').length;
/** Resolves the next time `listen` hears something. */
function hearing() {
  let wake = () => {};
  return { heard: () => wake(), next: () => new Promise(resolve => { wake = resolve; }) };
}

test('a vote is counted once, and the browser remembers it only after the board has it', async () => {
  const storage = new Map(); globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
  const { service, store } = live([{ id: 'voice', text: 'A thought', upvotes: 5, downvotes: 1 }]);
  const counts = () => { const [row] = service.said.rows(); return [row.up, row.down]; };
  await store.vote('voice', 'upvote');
  assert.deepEqual(counts(), [6, 1]); assert.equal(getVote('voice'), 'upvote');
  service.offline = true;
  await assert.rejects(store.vote('voice', 'downvote'), /could not be reached/);
  assert.equal(getVote('voice'), 'upvote'); assert.deepEqual(counts(), [6, 1]);
  service.offline = false;
  const switched = await store.vote('voice', 'downvote');
  assert.deepEqual(counts(), [5, 2]); assert.equal(getVote('voice'), 'downvote');
  assert.deepEqual([switched.next, switched.post.upvotes, switched.post.downvotes, switched.post.score, switched.remembered], ['downvote', 5, 2, 3, true]);
  // Two taps at once: the second is ignored while the first is on its way.
  const [first, second] = await Promise.all([store.vote('voice', 'downvote'), store.vote('voice', 'downvote')]);
  assert.ok(first && second === null); assert.equal(first.next, null); assert.deepEqual(counts(), [5, 1]);
  await assert.rejects(store.vote('gone', 'upvote'), /no longer available/);
  await assert.rejects(store.vote('bad/path', 'upvote'), /unavailable/);
});
test('posting goes to the shared board and refuses orphan replies', async () => {
  const { service, store } = live();
  const post = await store.post(' A real opinion ');
  const [row] = service.said.rows();
  assert.deepEqual([row.id, row.text, row.parent, row.at], [post.id, 'A real opinion', null, post.timestamp]);
  await assert.rejects(store.post('reply', 'missing'), /no longer/);
  await assert.rejects(store.post('reply', 'bad/path'), /valid conversation/);
  await assert.rejects(store.post('   '), /few words/);
  const reply = await store.post('I see it differently.', post.id);
  assert.equal(reply.parentId, post.id);
  assert.equal(service.said.rows().length, 2);
});
test('the feed is live: it arrives at once, and again as soon as someone posts or votes', async () => {
  const { service, store } = live([{ id: 'one', text: 'First.' }]);
  const seen = [], { heard, next } = hearing();
  const stop = store.listenFeed('recent', result => { seen.push(result); heard(); }, error => { throw error; });
  await next();
  assert.deepEqual(seen[0].posts.map(p => p.text), ['First.']);
  assert.deepEqual([seen[0].cached, seen[0].hasMore], [false, false]);
  let arrives = next(); await store.post('Second.'); await arrives;
  assert.deepEqual(seen.at(-1).posts.map(p => p.text), ['Second.', 'First.']);
  arrives = next(); await store.vote(seen.at(-1).posts[0].id, 'upvote'); await arrives;
  assert.equal(seen.at(-1).posts[0].score, 1);
  assert.equal(seen.length, 3, 'nothing is drawn again when nothing changed');
  stop();
  const before = gets(service);
  await store.post('Third.');
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(gets(service), before, 'a feed that was closed asks for nothing more');
});
test('the feed reads by love and by hate, and more voices continue where a page ended', async () => {
  const seed = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => ({ id: `p${i}`, text: `t${i}`, upvotes: i % 5, downvotes: i === 7 ? 9 : 0 }));
  const { store } = live(seed);
  const first = async mode => { const { heard, next } = hearing(); let page; const stop = store.listenFeed(mode, result => { page = result; heard(); }); await next(); stop(); return page; };
  const recent = await first('recent');
  assert.deepEqual([recent.posts.length, recent.hasMore, recent.posts[0].id], [PAGE_SIZE, true, `p${PAGE_SIZE + 2}`]);
  const older = await store.more('recent', recent.cursor);
  assert.deepEqual([older.posts.map(p => p.id), older.hasMore], [['p2', 'p1', 'p0'], false]);
  assert.equal((await first('love')).posts[0].score, 4);
  assert.equal((await first('hate')).posts[0].id, 'p7');
  assert.equal((await first('debate')).posts[0].id, recent.posts[0].id, 'debate sorts what the recent page holds');
});
test('a conversation arrives in one answer: the statement, its replies, and the path above it', async () => {
  const { service, store } = live([{ id: 'a', text: 'a' }, { id: 'b', text: 'b', parentId: 'a' }, { id: 'c', text: 'c', parentId: 'b' }, { id: 'd', text: 'd', parentId: 'c' }, { id: 'e', text: 'e', parentId: 'c' }]);
  const got = {}, { heard, next } = hearing();
  const stops = [
    store.listenPost('c', post => { got.post = post; if (got.replies) heard(); }),
    store.listenReplies('c', replies => { got.replies = replies; if (got.post) heard(); }),
  ];
  await next();
  assert.deepEqual([got.post.text, got.post.parentId], ['c', 'b']);
  assert.deepEqual(got.replies.map(p => p.id), ['d', 'e']);
  assert.ok(got.post.timestamp > 0 && got.replies[0].timestamp < got.replies[1].timestamp, 'times this edition can read, oldest reply first');
  assert.equal(gets(service), 1, 'one question to the board for both');
  // The page then walks up the conversation, one statement at a time. The board has already said who they are.
  assert.equal((await store.getPost('b')).parentId, 'a');
  assert.equal((await store.getPost('a')).parentId, null);
  assert.equal(gets(service), 1);
  assert.equal(await store.getPost('nobody'), null);
  await assert.rejects(store.getPost('bad/path'), /invalid/);
  // A reply shows up for both listeners without waiting for the next look.
  const arrives = next(); got.post = got.replies = null;
  await store.post('f', 'c'); await arrives;
  assert.deepEqual(got.replies.map(p => p.text), ['d', 'e', 'f']);
  stops[0]();
  const before = gets(service);
  const again = next(); got.post = { kept: true }; await store.post('g', 'c'); await again;
  assert.equal(got.replies.length, 4, 'the replies are still heard after the statement stopped listening');
  assert.deepEqual(got.post, { kept: true });
  stops[1]();
  assert.ok(gets(service) > before);
  // A statement that is not there is told as such.
  const gone = hearing(); let missing = 'unset';
  const stop = store.listenPost('nobody', post => { missing = post; gone.heard(); });
  await gone.next(); stop();
  assert.equal(missing, null);
});

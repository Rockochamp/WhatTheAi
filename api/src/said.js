// Yes! I Said It. — the public board that every edition of the app shares.
//
// A statement is a short text. A reply is a statement with a parent. Anyone
// can add one and anyone can vote; nobody has an account, so the board keeps
// no author at all.
import { integer, invalid, notFound } from "./http.js";

const ID = /^[A-Za-z0-9_-]{1,128}$/;
/** Characters in a statement: the limit the app has always had. */
export const TEXT_MAX = 420;
/** How far up a conversation is read back in one go. */
export const ANCESTORS_MAX = 64;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const COLUMNS = "seq, id, parent, depth, text, up, down, score, replies, branches, at";

// Control characters (line breaks and tabs stay), and the marks that can make
// a text read in a different order than it was written.
const UNSAFE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufeff]/g;

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(40));
  let id = "";
  for (const byte of bytes) if (byte < 248 && id.length < 20) id += LETTERS[byte % 62];
  return id.padEnd(20, "0");
}

function textOf(raw) {
  if (typeof raw !== "string") throw invalid("Write something first.");
  const text = raw
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .normalize("NFC")
    .replace(UNSAFE, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) throw invalid("Write something first.");
  if (Array.from(text).length > TEXT_MAX) throw invalid(`Keep it to ${TEXT_MAX} characters.`);
  return text;
}

/** A row as the apps know a statement. */
const read = (row) => ({
  id: row.id,
  text: row.text,
  parentId: row.parent,
  upvotes: row.up,
  downvotes: row.down,
  score: row.score,
  replies: row.replies,
  depth: row.depth,
  branches: row.branches,
  timestamp: row.at,
});

/**
 * GET /v1/said
 *   order  "latest" (default), "top" (highest score first) or "bottom"
 *   limit  1 to 100, default 40
 *   after  the `next` of the page before
 * Statements and replies alike, as the board has always listed them.
 * Answers { posts, next }; `next` is null on the last page.
 */
export async function listPosts(db, query) {
  const order = query.get("order") ?? "latest";
  const limit = integer(query.get("limit"), { min: 1, max: 100, fallback: 40 });
  const after = query.get("after") ?? "";
  const pages = {
    latest: { by: "seq DESC", mark: /^l\.(\d+)$/, from: "seq < ?", next: (row) => `l.${row.seq}` },
    top: { by: "score DESC, seq DESC", mark: /^t\.(-?\d+)\.(\d+)$/, from: "(score, seq) < (?, ?)", next: (row) => `t.${row.score}.${row.seq}` },
    bottom: { by: "score ASC, seq ASC", mark: /^b\.(-?\d+)\.(\d+)$/, from: "(score, seq) > (?, ?)", next: (row) => `b.${row.score}.${row.seq}` },
  };
  const page = Object.hasOwn(pages, order) ? pages[order] : null;
  if (!page) throw invalid("The board can be read latest, top or bottom first.");
  let where = "hidden = 0";
  let values = [];
  if (after) {
    const place = page.mark.exec(after);
    if (!place) throw invalid("That page of the board does not exist.");
    where += ` AND ${page.from}`;
    values = place.slice(1).map(Number);
  }
  // One row more than asked for says whether there is another page.
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM said WHERE ${where} ORDER BY ${page.by} LIMIT ?`)
    .bind(...values, limit + 1)
    .all();
  const rows = results.slice(0, limit);
  return { posts: rows.map(read), next: results.length > limit ? page.next(rows.at(-1)) : null };
}

/**
 * GET /v1/said/:id
 *   replies  "oldest" (default) or "latest" first
 *   limit    0 to 200 replies, default 60
 * One statement with its conversation: what it answers, from the first
 * statement down, and the replies to it.
 * Answers { post, ancestors, replies }.
 */
export async function readThread(db, id, query) {
  if (!ID.test(id)) throw notFound("That statement is not on the board.");
  const order = query.get("replies") ?? "oldest";
  if (order !== "oldest" && order !== "latest") throw invalid("Replies can be read oldest or latest first.");
  const limit = integer(query.get("limit"), { min: 0, max: 200, fallback: 60 });
  const [post, ancestors, replies] = await db.batch([
    db.prepare(`SELECT ${COLUMNS} FROM said WHERE id = ? AND hidden = 0`).bind(id),
    db
      .prepare(
        `WITH RECURSIVE above(id, steps) AS (
          SELECT parent, 1 FROM said WHERE id = ?
          UNION ALL
          SELECT s.parent, above.steps + 1 FROM said s JOIN above ON s.id = above.id WHERE above.steps < ?
        )
        SELECT s.seq, s.id, s.parent, s.depth, s.text, s.up, s.down, s.score, s.replies, s.branches, s.at
        FROM above JOIN said s ON s.id = above.id WHERE s.hidden = 0 ORDER BY above.steps DESC`,
      )
      .bind(id, ANCESTORS_MAX),
    db
      .prepare(`SELECT ${COLUMNS} FROM said WHERE parent = ? AND hidden = 0 ORDER BY seq ${order === "latest" ? "DESC" : "ASC"} LIMIT ?`)
      .bind(id, limit),
  ]);
  if (!post.results.length) throw notFound("That statement is not on the board.");
  return { post: read(post.results[0]), ancestors: ancestors.results.map(read), replies: replies.results.map(read) };
}

/**
 * POST /v1/said   { text, parentId?, token? }
 * Answers { post }. `allowed`, where there is one, is asked once what was sent
 * can be read as a statement and before it is kept: it throws to turn the
 * statement down (see person.js for the check that a person is writing).
 */
export async function addPost(db, body, now, allowed = null) {
  const text = textOf(body.text);
  const parent = body.parentId ?? null;
  if (parent !== null && (typeof parent !== "string" || !ID.test(parent))) throw invalid("That statement cannot be replied to.");
  if (allowed) await allowed();
  const id = newId();
  // A reply is only written if what it answers is still there, in the same step.
  const statement =
    parent === null
      ? db.prepare(`INSERT INTO said (id, parent, depth, text, at) VALUES (?, NULL, 0, ?, ?) RETURNING ${COLUMNS}`).bind(id, text, now)
      : db
          .prepare(
            `INSERT INTO said (id, parent, depth, text, at) SELECT ?, p.id, p.depth + 1, ?, ? FROM said p WHERE p.id = ? AND p.hidden = 0 RETURNING ${COLUMNS}`,
          )
          .bind(id, text, now, parent);
  const { results } = await statement.all();
  if (!results.length) throw notFound("That statement is no longer on the board.");
  return { post: read(results[0]) };
}

/**
 * POST /v1/said/:id/vote   { from, to }
 * `from` is the vote this visitor had ("upvote", "downvote" or null) and `to`
 * the one they have now. The counts move in one step, so two people voting at
 * the same moment are both counted.
 * Answers { post }.
 */
export async function votePost(db, id, body) {
  if (!ID.test(id)) throw notFound("That statement is not on the board.");
  const kinds = ["upvote", "downvote", null];
  const from = body.from ?? null;
  const to = body.to ?? null;
  if (!kinds.includes(from) || !kinds.includes(to) || from === to)
    throw invalid("A vote moves between upvote, downvote and none.");
  const up = Number(to === "upvote") - Number(from === "upvote");
  const down = Number(to === "downvote") - Number(from === "downvote");
  const { results } = await db
    .prepare(
      `UPDATE said SET up = MAX(0, up + ?), down = MAX(0, down + ?), score = MAX(0, up + ?) - MAX(0, down + ?)
       WHERE id = ? AND hidden = 0 RETURNING ${COLUMNS}`,
    )
    .bind(up, down, up, down, id)
    .all();
  if (!results.length) throw notFound("That statement is no longer on the board.");
  return { post: read(results[0]) };
}

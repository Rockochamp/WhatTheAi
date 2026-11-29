// The service's tables.
//
// Each entry is one statement, so it can be prepared by itself. Everything is
// "IF NOT EXISTS": running the list again changes nothing, which is how a new
// database gets its tables (see heal() in app.js).
//
//   results  One row per finished game. Rows are only ever added. `seq` is
//            the order they arrived in, so between equal scores the earlier
//            one stands first. `part` is a course, table or world for the
//            editions with several boards, "" for the others. `day` is set on
//            a shared daily run. `data` is the rest of the result as the game
//            wrote it, as JSON.
//   plays    How many results each board has taken, kept by a trigger so the
//            count and the row can never disagree.
//   said     The statements of Yes! I Said It. `parent` makes a reply, `depth`
//            is how far down its conversation it sits, `replies` how many
//            direct replies it has, and `branches` how many statements below
//            it have replies of their own. A trigger keeps the last two.
//
// `hidden = 1` takes a row off every list without deleting it.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS results (
    seq INTEGER PRIMARY KEY,
    board TEXT NOT NULL,
    part TEXT NOT NULL DEFAULT '',
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    score REAL NOT NULL,
    day TEXT,
    data TEXT NOT NULL DEFAULT '{}',
    at INTEGER NOT NULL,
    hidden INTEGER NOT NULL DEFAULT 0,
    UNIQUE (board, id)
  )`,
  `CREATE INDEX IF NOT EXISTS results_top ON results (board, part, score DESC) WHERE hidden = 0`,
  `CREATE INDEX IF NOT EXISTS results_day ON results (board, part, day, score DESC) WHERE day IS NOT NULL AND hidden = 0`,
  `CREATE TABLE IF NOT EXISTS plays (
    board TEXT PRIMARY KEY,
    n INTEGER NOT NULL
  ) WITHOUT ROWID`,
  `CREATE TRIGGER IF NOT EXISTS results_played AFTER INSERT ON results BEGIN
    INSERT INTO plays (board, n) VALUES (NEW.board, 1) ON CONFLICT (board) DO UPDATE SET n = n + 1;
  END`,
  `CREATE TABLE IF NOT EXISTS said (
    seq INTEGER PRIMARY KEY,
    id TEXT NOT NULL UNIQUE,
    parent TEXT,
    depth INTEGER NOT NULL DEFAULT 0,
    text TEXT NOT NULL,
    up INTEGER NOT NULL DEFAULT 0,
    down INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0,
    replies INTEGER NOT NULL DEFAULT 0,
    branches INTEGER NOT NULL DEFAULT 0,
    at INTEGER NOT NULL,
    hidden INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS said_score ON said (score) WHERE hidden = 0`,
  `CREATE INDEX IF NOT EXISTS said_parent ON said (parent) WHERE parent IS NOT NULL`,
  // A first reply turns its parent into a statement with replies of its own:
  // every statement above that parent gains a branch. The climb stops after
  // 64 steps, so one reply can never cost more than that.
  `CREATE TRIGGER IF NOT EXISTS said_replied AFTER INSERT ON said WHEN NEW.parent IS NOT NULL BEGIN
    UPDATE said SET branches = branches + 1 WHERE id IN (
      WITH RECURSIVE above(id, steps) AS (
        SELECT parent, 1 FROM said WHERE id = NEW.parent AND replies = 0
        UNION ALL
        SELECT s.parent, above.steps + 1 FROM said s JOIN above ON s.id = above.id WHERE above.steps < 64
      )
      SELECT id FROM above WHERE id IS NOT NULL
    );
    UPDATE said SET replies = replies + 1 WHERE id = NEW.parent;
  END`,
];

/** Creates whatever is missing. Safe to run at any time. */
export const migrate = (db) => db.batch(SCHEMA.map((statement) => db.prepare(statement)));

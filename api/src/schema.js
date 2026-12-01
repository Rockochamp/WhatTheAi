// The service's tables.
//
// Each entry is one statement, so it can be prepared by itself. Everything is
// "IF NOT EXISTS": running the list again changes nothing, which is how a new
// database gets its tables, and an older one whatever it lacks (see migrate()
// below and heal() in app.js).
//
//   results  One row per finished game. Rows are only ever added. `seq` is
//            the order they arrived in, so between equal scores the earlier
//            one stands first. `part` is a course, table or world for the
//            editions with several boards, "" for the others. `day` is set on
//            a shared daily run. `week` is the Monday (UTC) of the week the
//            result arrived in, which is what the weekly lists go by. `data`
//            is the rest of the result as the game wrote it, as JSON.
//            `counted` is 0 for a row that continues a game an earlier row
//            already stands for (boards.js: `run`).
//   plays    How many games each board has taken, kept by a trigger so the
//            count and the rows can never disagree.
//   said     The statements of Yes! I Said It. `parent` makes a reply, `depth`
//            is how far down its conversation it sits, `replies` how many
//            direct replies it has, and `branches` how many statements below
//            it have replies of their own. A trigger keeps the last two.
//   counts   How the site is used, one number per day, kind and place: a
//            visit that began, an edition that was opened or played
//            (counts.js). No row says who or when.
//   votes    What visitors pick, one number per poll and choice: the version
//            of a game that did it best, the missing version to build next
//            (votes.js).
//
// `hidden = 1` takes a row off every list without deleting it.
const TABLES = [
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
    week TEXT,
    counted INTEGER NOT NULL DEFAULT 1,
    UNIQUE (board, id)
  )`,
  `CREATE TABLE IF NOT EXISTS plays (
    board TEXT PRIMARY KEY,
    n INTEGER NOT NULL
  ) WITHOUT ROWID`,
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
  `CREATE TABLE IF NOT EXISTS counts (
    day TEXT NOT NULL,
    what TEXT NOT NULL,
    place TEXT NOT NULL,
    n INTEGER NOT NULL,
    PRIMARY KEY (day, what, place)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS votes (
    poll TEXT NOT NULL,
    choice TEXT NOT NULL,
    n INTEGER NOT NULL,
    PRIMARY KEY (poll, choice)
  ) WITHOUT ROWID`,
];

/**
 * What `results` gained after the service first went online. A database from
 * before gets these columns added; a new one has them from the start.
 */
const ADDED = [
  ["week", "ALTER TABLE results ADD COLUMN week TEXT"],
  ["counted", "ALTER TABLE results ADD COLUMN counted INTEGER NOT NULL DEFAULT 1"],
];
/** The Monday (UTC) of the week a row arrived in, in SQL. http.js has the same in JavaScript (weekKey). */
const WEEK_OF_ROW = "date(at / 1000, 'unixepoch', 'weekday 0', '-6 days')";

const INDEXES_AND_TRIGGERS = [
  `CREATE INDEX IF NOT EXISTS results_top ON results (board, part, score DESC) WHERE hidden = 0`,
  `CREATE INDEX IF NOT EXISTS results_day ON results (board, part, day, score DESC) WHERE day IS NOT NULL AND hidden = 0`,
  `CREATE INDEX IF NOT EXISTS results_week ON results (board, part, week, score DESC) WHERE week IS NOT NULL AND hidden = 0`,
  // Until the weekly lists, every row counted as a game (the trigger was called results_played).
  `DROP TRIGGER IF EXISTS results_played`,
  `CREATE TRIGGER IF NOT EXISTS results_counted AFTER INSERT ON results WHEN NEW.counted = 1 BEGIN
    INSERT INTO plays (board, n) VALUES (NEW.board, 1) ON CONFLICT (board) DO UPDATE SET n = n + 1;
  END`,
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

/** Everything a new database needs, in the order it has to be created. */
export const SCHEMA = [...TABLES, ...INDEXES_AND_TRIGGERS];

/**
 * Creates whatever is missing. Safe to run at any time: a new database gets
 * everything, one from an earlier version of the service gets the columns it
 * lacks (and every row it already holds gets its week), and one that is up to
 * date is left as it is. The second step is one transaction, so a database is
 * never left halfway.
 */
export async function migrate(db) {
  await db.batch(TABLES.map((statement) => db.prepare(statement)));
  const columns = await db.prepare("PRAGMA table_info(results)").all();
  const have = new Set(columns.results.map((column) => column.name));
  const missing = ADDED.filter(([name]) => !have.has(name));
  await db.batch([
    ...missing.map(([, statement]) => db.prepare(statement)),
    ...(missing.some(([name]) => name === "week") ? [db.prepare(`UPDATE results SET week = ${WEEK_OF_ROW} WHERE week IS NULL`)] : []),
    ...INDEXES_AND_TRIGGERS.map((statement) => db.prepare(statement)),
  ]);
}

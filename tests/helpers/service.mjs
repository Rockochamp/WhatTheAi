// The site's service, running inside a test.
//
// This is not a stand-in: it is the real code of api/src, answering real
// requests, with a real SQLite database in memory where Cloudflare has D1.
// The only thing made up is the thin layer that lets SQLite be spoken to the
// way a Worker speaks to D1 (prepare, bind, all, run, first, batch).
import { DatabaseSync } from "node:sqlite";
import { handle } from "../../api/src/app.js";
import { weekKey } from "../../api/src/http.js";
import { SCHEMA } from "../../api/src/schema.js";

/** The page the requests come from, as a browser on the site would say it. */
export const ORIGIN = "https://whatthe.ai";

/** SQLite with the interface of a D1 database. `log` receives every statement that runs. */
export function d1(sqlite = new DatabaseSync(":memory:"), log = () => {}) {
  function run(sql, values) {
    for (const value of values)
      if (value === undefined) throw new TypeError("D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'");
    log({ sql, values });
    const statement = sqlite.prepare(sql);
    const writes = /^\s*(insert|update|delete|replace)\b/i.test(sql);
    if (writes && !/\breturning\b/i.test(sql)) {
      const info = statement.run(...values);
      return { success: true, results: [], meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) } };
    }
    const results = statement.all(...values).map((row) => ({ ...row }));
    const changes = writes ? Number(sqlite.prepare("SELECT changes() AS n").get().n) : 0;
    return { success: true, results, meta: { changes } };
  }
  const prepared = (sql, values = []) => ({
    bind: (...next) => prepared(sql, next),
    all: async () => run(sql, values),
    run: async () => run(sql, values),
    first: async (column) => {
      const row = run(sql, values).results[0] ?? null;
      return column === undefined ? row : (row?.[column] ?? null);
    },
    now: () => run(sql, values),
  });
  return {
    prepare: (sql) => prepared(sql),
    /** All or nothing, like D1. */
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const answers = statements.map((statement) => statement.now());
        sqlite.exec("COMMIT");
        return answers;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

/**
 * The service with an empty database. `fetch` is what a page's fetch() would
 * reach; everything else is for a test to look inside or set a scene.
 */
/**
 * `tables`: true for a database that is up to date, false for one that was
 * just created and has nothing yet, and "first" for one left as the first
 * version of the service made it (see FIRST_SCHEMA below).
 */
export function fakeService({ offline = false, tables = true, limits = {}, turnstile = null } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  const statements = [];
  const env = { DB: d1(sqlite, (entry) => statements.push(entry)), ...limits, ...(turnstile ? { TURNSTILE_SECRET: turnstile.secret } : {}) };
  /** What the service asked Turnstile, where the check that a person is writing is on. */
  const verified = [];
  /** And how it asked: the options of each of those requests. */
  const verifying = [];
  // Turnstile's side of that check: `turnstile.verify` answers for a token as Cloudflare would.
  const siteverify = async (url, init) => {
    const asked = JSON.parse(init.body);
    verified.push({ url: String(url), ...asked });
    verifying.push(init);
    if (turnstile.down) throw new TypeError("fetch failed");
    return Response.json(turnstile.verify(asked.response, asked));
  };
  let clock = Date.parse("2026-11-28T12:00:00Z");
  const all = (sql, ...values) => sqlite.prepare(sql).all(...values).map((row) => ({ ...row }));

  const service = {
    env,
    sqlite,
    /** Every request a page made: { method, path, body }. */
    calls: [],
    /** Every SQL statement the service ran: { sql, values }. */
    statements,
    verified,
    verifying,
    offline,
    /** The time the service believes it is. Each request that writes moves it on a second. */
    get now() {
      return clock;
    },
    set now(value) {
      clock = value;
    },
    /** A fetch() that reaches the service, with the Origin a browser on whatthe.ai sends. */
    fetch: async (url, init = {}) => {
      if (service.offline) throw new TypeError("Failed to fetch");
      const method = init.method ?? "GET";
      const address = new URL(String(url));
      service.calls.push({ method, path: address.pathname + address.search, body: readable(init.body) });
      if (method !== "GET") clock += 1000;
      const headers = { Origin: ORIGIN, ...(init.headers ?? {}) };
      for (const [key, value] of Object.entries(headers)) if (value === null) delete headers[key];
      return handle(new Request(address, { method, headers, body: init.body }), env, { now: clock, fetch: siteverify });
    },
    /** One request, answered: { status, body, headers }. */
    async call(method, path, body, headers) {
      const response = await service.fetch(`https://service.test${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
    },
    /** The rows of an edition's boards (or of one of them) in the order they arrived, for assertions. */
    rows(board, part) {
      const rows =
        part === undefined
          ? all("SELECT * FROM results WHERE board = ? ORDER BY seq", board)
          : all("SELECT * FROM results WHERE board = ? AND part = ? ORDER BY seq", board, part);
      return rows.map(({ id, part, name, score, day, at, hidden, data }) => ({ id, part, name, score, day, at, hidden, data: JSON.parse(data) }));
    },
    /** How many results a board has taken. */
    plays: (board) => all("SELECT n FROM plays WHERE board = ?", board)[0]?.n ?? 0,
    /** Puts a result straight onto a board, as an earlier game would have. */
    seed(board, { id, name = "Anonymous", score, part = "", day = null, data = {}, at, hidden = 0 }) {
      clock += 1000;
      const first = tables === "first";
      sqlite
        .prepare(`INSERT INTO results (board, part, id, name, score, day, data, at, hidden${first ? "" : ", week"}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?${first ? "" : ", ?"})`)
        .run(board, part, id, name, score, day, JSON.stringify(data), at ?? clock, hidden, ...(first ? [] : [weekKey(at ?? clock)]));
    },
    said: {
      rows: () => all("SELECT * FROM said ORDER BY seq"),
      /** Puts a statement straight onto the board. */
      seed({ id, text, parentId = null, upvotes = 0, downvotes = 0, at, hidden = 0 }) {
        clock += 1000;
        const depth = parentId === null ? 0 : (all("SELECT depth FROM said WHERE id = ?", parentId)[0]?.depth ?? 0) + 1;
        sqlite
          .prepare("INSERT INTO said (id, parent, depth, text, up, down, score, at, hidden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .run(id, parentId, depth, text, upvotes, downvotes, upvotes - downvotes, at ?? clock, hidden);
      },
    },
  };
  if (tables) for (const statement of tables === "first" ? FIRST_SCHEMA : SCHEMA) sqlite.exec(statement);
  return service;
}

/** What a page sent, as an object where it is one. */
function readable(body) {
  if (!body) return null;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

/**
 * The database as the first version of the service created it, on the day the
 * site moved to it (29 November 2026): no weeks, and every row counted as a
 * game. The live database started like this, so the service has to be able to
 * bring one like it up to date by itself.
 */
export const FIRST_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS results (
    seq INTEGER PRIMARY KEY, board TEXT NOT NULL, part TEXT NOT NULL DEFAULT '', id TEXT NOT NULL, name TEXT NOT NULL,
    score REAL NOT NULL, day TEXT, data TEXT NOT NULL DEFAULT '{}', at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0,
    UNIQUE (board, id)
  )`,
  `CREATE INDEX IF NOT EXISTS results_top ON results (board, part, score DESC) WHERE hidden = 0`,
  `CREATE INDEX IF NOT EXISTS results_day ON results (board, part, day, score DESC) WHERE day IS NOT NULL AND hidden = 0`,
  `CREATE TABLE IF NOT EXISTS plays (board TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE TRIGGER IF NOT EXISTS results_played AFTER INSERT ON results BEGIN
    INSERT INTO plays (board, n) VALUES (NEW.board, 1) ON CONFLICT (board) DO UPDATE SET n = n + 1;
  END`,
  ...SCHEMA.filter((statement) => /\bsaid\b/.test(statement) && !/results/.test(statement)),
];

/** A localStorage that lives in memory. Pass `blocked: true` for a browser that refuses to store. */
export function fakeStorage({ blocked = false } = {}) {
  const values = new Map();
  return {
    values,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => {
      if (blocked) throw new Error("blocked");
      values.set(key, String(value));
    },
    removeItem: (key) => values.delete(key),
  };
}

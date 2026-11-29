// A small stand-in for the site's Firestore database, for tests. It answers
// the three REST calls the rankings use (runQuery, commit, runAggregationQuery)
// and a document read, and keeps everything in memory.
const ROOT = "https://firestore.googleapis.com/v1/projects/cosmicdodge-5ae20/databases/(default)/documents";
const NAME = "projects/cosmicdodge-5ae20/databases/(default)/documents/";

const plain = (value) => {
  if (!value || typeof value !== "object") return undefined;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  return undefined;
};

export function fakeFirestore({ deny = () => false, offline = false } = {}) {
  /** @type {Map<string, Map<string, {fields: object}>>} */
  const collections = new Map();
  const calls = [];
  let clock = Date.parse("2026-11-28T12:00:00Z");
  const table = (name) => collections.get(name) ?? collections.set(name, new Map()).get(name);
  const document = (collection, id) => ({ name: `${NAME}${collection}/${id}`, fields: table(collection).get(id).fields });
  const problem = (code, status) => ({ status: code, body: { error: { code, status, message: status } } });

  const db = {
    collections,
    calls,
    offline,
    /** Rows of a collection as plain objects, for assertions. */
    rows(collection) {
      return [...table(collection)].map(([id, row]) => ({
        id,
        ...Object.fromEntries(Object.entries(row.fields).map(([key, value]) => [key, plain(value)])),
      }));
    },
    /** Puts a row straight into a collection, as an earlier game would have. */
    seed(collection, id, fields) {
      table(collection).set(id, { fields });
    },
    /** Answers one request: { status, body }. */
    handle(method, url, text) {
      const path = decodeURI(url).slice(ROOT.length);
      const body = text ? JSON.parse(text) : null;
      calls.push({ method, path, body });
      if (path === ":runQuery") {
        const query = body.structuredQuery;
        const name = query.from[0].collectionId;
        if (deny(name, "list")) return problem(403, "PERMISSION_DENIED");
        let rows = [...table(name).keys()].map((id) => document(name, id));
        const filter = query.where?.fieldFilter;
        if (filter) rows = rows.filter((row) => plain(row.fields[filter.field.fieldPath]) === plain(filter.value));
        const order = query.orderBy?.[0];
        if (order) {
          const key = order.field.fieldPath;
          rows = rows.filter((row) => key in row.fields).sort((a, b) => plain(b.fields[key]) - plain(a.fields[key]));
        }
        rows = rows.slice(0, query.limit ?? rows.length);
        return { status: 200, body: rows.length ? rows.map((row) => ({ document: row, readTime: "t" })) : [{ readTime: "t" }] };
      }
      if (path === ":runAggregationQuery") {
        const query = body.structuredAggregationQuery.structuredQuery;
        const name = query.from[0].collectionId;
        if (deny(name, "list")) return problem(403, "PERMISSION_DENIED");
        const filters = query.where.compositeFilter?.filters.map((entry) => entry.fieldFilter) ?? [query.where.fieldFilter];
        const passes = (row, filter) => {
          const value = plain(row.fields[filter.field.fieldPath]);
          const bound = plain(filter.value);
          if (filter.op === "GREATER_THAN") return value > bound;
          if (filter.op === "GREATER_THAN_OR_EQUAL") return value >= bound;
          if (filter.op === "LESS_THAN_OR_EQUAL") return value <= bound;
          throw new Error(`The stand-in database does not know ${filter.op}`);
        };
        const n = [...table(name).values()].filter((row) => filters.every((filter) => passes(row, filter))).length;
        const alias = body.structuredAggregationQuery.aggregations[0].alias;
        return { status: 200, body: [{ result: { aggregateFields: { [alias]: { integerValue: String(n) } } }, readTime: "t" }] };
      }
      if (path === ":commit") {
        const writes = body.writes.map((write) => {
          const [collection, id] = write.update.name.slice(NAME.length).split("/");
          return { write, collection, id };
        });
        // All or nothing, like the real thing.
        for (const { write, collection, id } of writes) {
          const exists = table(collection).has(id);
          if (write.currentDocument?.exists === false && exists) return problem(409, "ALREADY_EXISTS");
          if (deny(collection, exists ? "update" : "create", write.update.fields, id)) return problem(403, "PERMISSION_DENIED");
        }
        clock += 1000;
        for (const { write, collection, id } of writes) {
          const before = table(collection).get(id)?.fields ?? {};
          const fields = write.updateMask ? { ...before } : {};
          for (const [key, value] of Object.entries(write.update.fields ?? {})) fields[key] = value;
          for (const transform of write.updateTransforms ?? []) {
            if (transform.setToServerValue === "REQUEST_TIME")
              fields[transform.fieldPath] = { timestampValue: new Date(clock).toISOString() };
            else if (transform.increment)
              fields[transform.fieldPath] = {
                integerValue: String((plain(before[transform.fieldPath]) ?? 0) + plain(transform.increment)),
              };
          }
          table(collection).set(id, { fields });
        }
        return { status: 200, body: { writeResults: writes.map(() => ({ updateTime: "t" })), commitTime: "t" } };
      }
      const [collection, id] = path.slice(1).split("/");
      if (method === "GET" && id) {
        if (!table(collection).has(id)) return problem(404, "NOT_FOUND");
        return { status: 200, body: document(collection, id) };
      }
      return problem(400, "INVALID_ARGUMENT");
    },
    /** A fetch() that talks to this database. */
    fetch: async (url, init = {}) => {
      if (db.offline) throw new TypeError("Failed to fetch");
      const answer = db.handle(init.method ?? "GET", String(url), init.body);
      return { ok: answer.status < 400, status: answer.status, json: async () => answer.body };
    },
  };
  return db;
}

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

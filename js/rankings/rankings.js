// What the Ai rankings. One system for every game on the site.
//
// A game describes one result (a "record") and how two results compare. This
// file does everything else the same way everywhere: the player's name, the
// records kept on this device, the shared boards, and the words a result
// screen uses. The panel that shows a board is in panel.js, and the list of
// boards is in boards.js.
//
// Pure functions are safe to import in Node tests; browser APIs are only
// touched inside functions that need them.
import { openPanel } from "./panel.js?v=1";

/* ------------------------------------------------------------------ site */

// The site's Firebase project. Boards are read and written over Firestore's
// REST interface, so no game has to download the Firebase SDK.
const DOCUMENTS = "projects/cosmicdodge-5ae20/databases/(default)/documents";
const ENDPOINT = `https://firestore.googleapis.com/v1/${DOCUMENTS}`;
const LIVE_HOSTS = ["whatthe.ai", "www.whatthe.ai"];

/** Shared boards are only used on the real site, so previews and copies never write to them. */
export const isLiveSite = (place = globalThis.location) =>
  !!place && LIVE_HOSTS.includes(place.hostname);

export class RankingsError extends Error {
  /** @param {string} code "preview", "invalid", "offline", "timeout" or a Firestore status */
  constructor(code, message = code) {
    super(message);
    this.name = "RankingsError";
    this.code = code;
  }
}

/** UTC calendar day, e.g. "2026-11-21". Daily boards share it. */
export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

export function runId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * An id in the form Firestore gives a row that is added without one. The
 * site's first editions saved their rows that way, so theirs keep that form.
 */
export function autoId() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const random = globalThis.crypto?.getRandomValues?.(new Uint8Array(40)) ?? Array.from({ length: 40 }, () => Math.random() * 256);
  let id = "";
  for (const byte of random) if (byte < 248 && id.length < 20) id += letters[byte % 62];
  return id.padEnd(20, "0");
}

/* ---------------------------------------------------------------- words */

const TEXT = {
  en: {
    locale: "en-US",
    title: "Rankings",
    by: (game, model) => `${game} by ${model}`,
    everyone: "Everyone",
    today: "Today",
    device: "This device",
    close: "Close rankings",
    you: "you",
    anonymous: "Anonymous",
    loading: "Loading the rankings…",
    empty: (noun) => `No ${noun[1]} here yet. Be the first.`,
    emptyToday: (noun) => `Nobody has finished today’s ${noun[0]} yet. Be the first.`,
    emptyDevice: (noun) => `No ${noun[1]} on this device yet.`,
    preview: "Online rankings work on whatthe.ai. This copy keeps your records on this device.",
    failed: "The rankings did not answer.",
    retry: "Try again",
    more: (count) => `Show the top ${count}`,
    total: (count, noun) => `${count} ${noun[Number(count !== "1")]} played worldwide.`,
    scope: "Scores count for this edition only.",
    playingAs: "Playing as",
    change: "Change name",
    nameTitle: "Your name",
    nameLabel: "Your name in the rankings",
    nameHelp: "Up to 16 characters. New scores use it in every game on whatthe.ai.",
    nameIdeas: "Or pick one",
    nameBlocked: "Please pick a different name.",
    save: "Save name",
    cancel: "Cancel",
    savedDevice: "Saved on this device.",
    notStored: "This browser blocks storage, so this result lasts until you close the tab.",
    previewShort: "Online rankings work on whatthe.ai.",
    sending: "Sending your result to the rankings…",
    placed: (place) => `You are number ${place} in the rankings.`,
    sent: "Your result is in the rankings.",
    unreachable: "Could not reach the rankings.",
    refused: "The rankings did not accept this result.",
  },
  de: {
    locale: "de-CH",
    title: "Rangliste",
    by: (game, model) => `${game} von ${model}`,
    everyone: "Alle",
    today: "Heute",
    device: "Dieses Gerät",
    close: "Rangliste schliessen",
    you: "du",
    anonymous: "Anonym",
    loading: "Rangliste wird geladen …",
    empty: () => "Hier steht noch nichts. Hol dir den ersten Platz.",
    emptyToday: () => "Heute steht hier noch nichts. Hol dir den ersten Platz.",
    emptyDevice: () => "Auf diesem Gerät steht noch nichts.",
    preview:
      "Die Online-Rangliste gibt es auf whatthe.ai. Diese Kopie merkt sich deine Ergebnisse auf diesem Gerät.",
    failed: "Die Rangliste antwortet gerade nicht.",
    retry: "Nochmal versuchen",
    more: (count) => `Die besten ${count} zeigen`,
    total: (count, noun) => `${count} ${noun[Number(count !== "1")]} weltweit gespielt.`,
    scope: "Die Punkte zählen nur für diese Ausgabe.",
    playingAs: "Du spielst als",
    change: "Namen ändern",
    nameTitle: "Dein Name",
    nameLabel: "Dein Name in der Rangliste",
    nameHelp: "Bis zu 16 Zeichen. Neue Ergebnisse tragen ihn in jedem Spiel auf whatthe.ai.",
    nameIdeas: "Oder such dir einen aus",
    nameBlocked: "Bitte wähle einen anderen Namen.",
    save: "Namen speichern",
    cancel: "Abbrechen",
    savedDevice: "Auf diesem Gerät gespeichert.",
    notStored: "Dieser Browser speichert nichts. Das Ergebnis bleibt, bis du den Tab schliesst.",
    previewShort: "Die Online-Rangliste gibt es auf whatthe.ai.",
    sending: "Dein Ergebnis wird in die Rangliste eingetragen …",
    placed: (place) => `Du bist auf Platz ${place} der Rangliste.`,
    sent: "Dein Ergebnis steht in der Rangliste.",
    unreachable: "Die Rangliste war nicht erreichbar.",
    refused: "Die Rangliste hat dieses Ergebnis nicht angenommen.",
  },
};

/** The words for a language; anything but German reads in English. */
export const words = (lang) => TEXT[lang === "de" ? "de" : "en"];

/* ---------------------------------------------------------------- names */

export const NAME_MAX = 16;
/** What a record carries when the player gave no name. Stored in English on every board. */
export const ANONYMOUS = "Anonymous";

// Control characters, angle brackets, and the invisible marks that can hide
// or reorder the letters of a name.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f<>​-‏‪-‮⁠-⁩﻿]/g;

/** Tidies a typed name. Cuts by whole characters, so an emoji is never halved. */
export function cleanName(raw, max = NAME_MAX) {
  const text = String(raw ?? "")
    .replace(UNSAFE, "")
    .replace(/\s+/g, " ")
    .trim();
  let name = "";
  for (const character of text) {
    if (name.length + character.length > max) break;
    name += character;
  }
  return name.trimEnd();
}

/**
 * Checks a name against the site's blocklist (js/common/blocklist.js). Short
 * words must match a whole word, so "Thomas", "Cassie" and "Michelle" pass.
 */
export function nameAllowed(name, blocklist) {
  const list =
    blocklist ?? (typeof offensiveWords !== "undefined" ? offensiveWords : []); // eslint-disable-line no-undef
  const lower = String(name).toLowerCase();
  const squashed = lower.replace(/[^a-z0-9]/g, "");
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  return !list.some((word) => {
    const w = String(word).replace(/\s+/g, "");
    if (!w) return false;
    if (w.length >= 5) return squashed.includes(w);
    return tokens.includes(w) || squashed === w;
  });
}

// Pages that take typed names load the blocklist themselves. This covers a
// page that forgot: the list arrives long before anyone has typed a name.
function wantBlocklist() {
  if (typeof document === "undefined" || typeof offensiveWords !== "undefined") return; // eslint-disable-line no-undef
  if (document.querySelector('script[src*="common/blocklist.js"]')) return;
  const script = document.createElement("script");
  script.src = "/js/common/blocklist.js";
  script.async = true;
  document.head.append(script);
}

/** A name as a board shows it: tidy, never rude, and never empty. */
export function displayName(raw, lang) {
  const name = cleanName(raw);
  if (!name || name === ANONYMOUS || !nameAllowed(name)) return words(lang).anonymous;
  return name;
}

/* -------------------------------------------------------------- storage */

/** localStorage wrapper that never throws (private mode, blocked storage). */
function box(storage) {
  const at = () => storage ?? globalThis.localStorage;
  return {
    get(key) {
      try {
        return at().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        at().setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    json(key, fallback = null) {
      try {
        const value = at().getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch {
        return fallback;
      }
    },
  };
}

/* --------------------------------------------------------------- player */

const PLAYER_KEY = "whattheai.player";
// Where editions used to keep a name of their own. Read once, so nobody has
// to type their name again.
const OLD_NAME_KEYS = [
  "cd_fable_name",
  "hm_fable_name",
  "cc_fable_name",
  "bn_fable_name",
  "ken_fable_name",
  "cosmic_dodge_astra_pilot",
  "cosmic_dodge_grok_pilot",
  "crazy_clicker_grok_pilot",
  "hammurabi_astra_name",
  "banana_astra_name",
];

/** The player's name: one for the whole site, kept on this device. */
export function createPlayer({ storage, blocklist } = {}) {
  const saved = box(storage);
  const listeners = new Set();
  let unsaved = null; // the name for this visit when storage is blocked

  function adopt() {
    for (const key of OLD_NAME_KEYS) {
      let old = saved.get(key);
      if (!old) continue;
      if (old.startsWith('"')) {
        try {
          old = JSON.parse(old);
        } catch {
          /* Keep it as typed. */
        }
      }
      const name = cleanName(old);
      if (name && name !== ANONYMOUS && nameAllowed(name, blocklist)) {
        saved.set(PLAYER_KEY, name);
        return name;
      }
    }
    return "";
  }
  const read = () => {
    if (unsaved !== null) return unsaved;
    const name = saved.get(PLAYER_KEY);
    return name === null ? adopt() : cleanName(name);
  };

  if (typeof addEventListener === "function" && !storage)
    addEventListener("storage", (event) => {
      if (event.key === PLAYER_KEY) for (const fn of listeners) fn(read());
    });

  return {
    /** The name, or "" when the player has not given one. */
    get name() {
      return read();
    },
    /** The name a record carries. */
    get recordName() {
      return read() || ANONYMOUS;
    },
    /** Checks and keeps a typed name. An empty name is allowed: it plays as Anonymous. */
    set(raw) {
      const name = cleanName(raw);
      if (name && !nameAllowed(name, blocklist)) return { ok: false, name: read() };
      unsaved = saved.set(PLAYER_KEY, name) ? null : name;
      for (const fn of listeners) fn(name);
      return { ok: true, name };
    },
    /**
     * A name the player chose in one game before the site had one name for all
     * of them. It becomes their name unless they already have one, or have
     * said they want none.
     */
    offer(raw) {
      if (unsaved !== null || saved.get(PLAYER_KEY) !== null || read()) return false;
      const name = cleanName(raw);
      return !!name && name !== ANONYMOUS && this.set(name).ok;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const player = createPlayer();

/**
 * Wires a game's own name field to the site name. The field stays where the
 * game put it and keeps its look; it only gains the shared rules.
 * Returns commit(): call it when the player starts a game. It is false, with
 * a message in `error`, when the name has to change.
 */
export function bindNameField(input, { error = null, lang = "en", who = player } = {}) {
  wantBlocklist();
  input.maxLength = NAME_MAX;
  // Pages that load the rankings after their first paint may already have someone typing.
  const typing = () => input === input.ownerDocument?.activeElement;
  if (!(typing() && input.value)) input.value = who.name;
  const stop = who.subscribe((name) => {
    if (!typing()) input.value = name;
  });
  const say = (message) => error && (error.textContent = message);
  input.addEventListener("input", () => say(""));
  return {
    commit() {
      const result = who.set(input.value);
      if (!result.ok) {
        say(words(typeof lang === "function" ? lang() : lang).nameBlocked);
        input.focus();
        return false;
      }
      input.value = result.name;
      say("");
      return true;
    },
    stop,
  };
}

/* ------------------------------------------------------------ Firestore */

/** A JavaScript value as Firestore's REST interface writes it (as the SDK did). */
export function toValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "number" && Number.isFinite(value))
    return Number.isSafeInteger(value) && !Object.is(value, -0)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  if (typeof value === "object") return { mapValue: { fields: toFields(value) } };
  throw new RankingsError("invalid");
}
export function toFields(object) {
  const fields = {};
  for (const [key, value] of Object.entries(object))
    if (value !== undefined) fields[key] = toValue(value);
  return fields;
}
export function fromValue(value) {
  if (!value || typeof value !== "object") return undefined;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("nullValue" in value) return null;
  if ("mapValue" in value) return fromFields(value.mapValue?.fields);
  if ("arrayValue" in value) return (value.arrayValue?.values ?? []).map(fromValue);
  return undefined;
}
export function fromFields(fields) {
  const object = {};
  for (const [key, value] of Object.entries(fields ?? {})) object[key] = fromValue(value);
  return object;
}

async function request(path, body, { fetch = globalThis.fetch, timeout = 9000, keepalive } = {}) {
  if (typeof fetch !== "function") throw new RankingsError("offline");
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), timeout);
  try {
    const response = await fetch(ENDPOINT + path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      keepalive,
      signal: control.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const problem = (Array.isArray(data) ? data[0] : data)?.error;
      throw new RankingsError(problem?.status ?? `HTTP_${response.status}`, problem?.message);
    }
    return data;
  } catch (error) {
    if (error instanceof RankingsError) throw error;
    throw new RankingsError(control.signal.aborted ? "timeout" : "offline");
  } finally {
    clearTimeout(timer);
  }
}

const field = (name) => ({ fieldPath: name });

export function queryBody({ collection, order, where, limit }) {
  const query = { from: [{ collectionId: collection }], limit };
  if (where)
    query.where = {
      fieldFilter: { field: field(where[0]), op: where[2] ?? "EQUAL", value: toValue(where[1]) },
    };
  if (order) query.orderBy = [{ field: field(order), direction: "DESCENDING" }];
  return { structuredQuery: query };
}

/**
 * One atomic write: the new row, which must not exist yet, and the board's
 * play counter. Sending it twice changes nothing, so a retry cannot count a
 * game twice.
 */
export function commitBody({ collection, id, fields, timestamp, stats }) {
  const row = {
    update: { name: `${DOCUMENTS}/${collection}/${id}`, fields: toFields(fields) },
    currentDocument: { exists: false },
  };
  if (timestamp)
    row.updateTransforms = [{ fieldPath: "timestamp", setToServerValue: "REQUEST_TIME" }];
  return { writes: stats ? [row, counterWrite(stats)] : [row] };
}
/** One more game on an edition's play counter. */
const counterWrite = (stats) => ({
  update: {
    name: `${DOCUMENTS}/globalStats/${stats.doc}`,
    fields: toFields({ gameTitle: stats.gameTitle, version: stats.version }),
  },
  updateMask: { fieldPaths: ["gameTitle", "version"] },
  updateTransforms: [{ fieldPath: "totalGamesPlayed", increment: { integerValue: "1" } }],
});

/** Counts the rows at least as good as a score. Rows above `ceiling` are not ones a game could have made. */
export function countBody({ collection, order, atLeast, ceiling }) {
  const asGood = { fieldFilter: { field: field(order), op: "GREATER_THAN_OR_EQUAL", value: toValue(atLeast) } };
  const real = { fieldFilter: { field: field(order), op: "LESS_THAN_OR_EQUAL", value: toValue(ceiling ?? 0) } };
  return {
    structuredAggregationQuery: {
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: Number.isFinite(ceiling) ? { compositeFilter: { op: "AND", filters: [asGood, real] } } : asGood,
      },
      aggregations: [{ alias: "n", count: { upTo: "100000" } }],
    },
  };
}

/* ------------------------------------------------------------- rankings */

const OUTBOX_KEY = "whattheai.rankings.outbox";
const OUTBOX_DAYS = 14;
const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;
/** Rows on the first page of a list. */
const PAGE = 25;
const REFUSALS = ["PERMISSION_DENIED", "INVALID_ARGUMENT", "invalid"];
const count = (n, lang) => Math.floor(n).toLocaleString(words(lang).locale);

/**
 * The rankings of one edition of one game.
 *
 * @param {object} board  Where its results live: one entry of boards.js.
 * @param {object} rules  What the game knows about a result.
 * @param {(record: object) => boolean} rules.valid  Is this a result the game could have produced?
 * @param {(a: object, b: object) => number} [rules.compare]  Best first. Default: higher score.
 * @param {(record: object, lang: string) => {score?: string, detail?: string}} [rules.row]
 *        How a result reads on a board.
 * @param {(record: object) => object} [rules.wire]  The fields a board stores. Default: the record.
 * @param {(record: object) => string} [rules.rowId]  The row's id on the board. Default: the record's.
 * @param {(fields: object, part: object|null) => object} [rules.read]  A stored row as a record.
 * @param {(record: object) => object|null} [rules.partOf]  Which of the edition's boards a
 *        result belongs to, for editions with one board per course or world.
 * @param {Array} [rules.parts]  Those boards, as menus: [{ key, label, options: [[value, label]] }].
 * @param {(record: object) => boolean} [rules.daily]  Does it belong on the daily board?
 * @param {(records: object[]) => object[]} [rules.reduce]  Folds rows before ranking.
 * @param {number} [rules.ceiling]  The highest value the board's ordering field can really have.
 * @param {string | ((lang: string) => string)} [rules.about]  How a score is made, in a sentence
 *        or two. Shown under the lists.
 * @param {(read: (key: string) => any) => object[]} [rules.adopt]  Old device records kept in a
 *        shape of their own, as records. They stay on the device; nothing is sent again.
 * @param {string[]} [rules.names]  Names the game likes to offer. Whoever would rather not type
 *        one can take one of these with a tap; it is the same site-wide name either way.
 * @param {string | (() => string)} [rules.lang]  "en" or "de".
 * @param {object} [env]  For tests: { storage, fetch, live, player }.
 */
export function createRankings(board, rules, env = {}) {
  const saved = box(env.storage);
  const who = env.player ?? player;
  const live = () => env.live ?? isLiveSite();
  const send = (path, body, options) => request(path, body, { fetch: env.fetch, ...options });
  const lang = () => (typeof rules.lang === "function" ? rules.lang() : rules.lang) ?? "en";
  const nameField = board.nameField ?? "playerName";
  const order = board.order ?? "score";
  const keep = board.keep ?? 10;
  const deviceKey = `whattheai.rankings.${board.id}`;
  wantBlocklist();

  /** The number a board is sorted by, as it is stored. */
  const orderOf = (record) => (rules.wire ? rules.wire(record) : record)[order];
  const valid = (record) => {
    try {
      return (
        !!record &&
        typeof record.id === "string" &&
        SAFE_ID.test(record.id) &&
        !!rules.valid(record) &&
        // Nothing above what the game can produce. Such rows are not counted either (see placeOf).
        !(Number.isFinite(rules.ceiling) && orderOf(record) > rules.ceiling)
      );
    } catch {
      return false;
    }
  };
  const compare = rules.compare ?? ((a, b) => b[order] - a[order]);
  // Between equal results the earlier one keeps its place. A row's server time is text
  // ("2026-11-20T10:00:00.5Z"), a record's own `createdAt` a number; both are a moment.
  const moment = (record) => {
    const time = record.timestamp ?? record.createdAt;
    return typeof time === "string" ? Date.parse(time) : time;
  };
  const earlier = (a, b) => {
    const x = moment(a),
      y = moment(b);
    return Number.isFinite(x) && Number.isFinite(y) ? Math.sign(x - y) : 0;
  };
  const best = (a, b) => compare(a, b) || earlier(a, b);
  const partOf = (record) => rules.partOf?.(record) ?? null;
  const partKey = (part) =>
    part
      ? Object.keys(part)
          .sort()
          .map((key) => `${key}=${part[key]}`)
          .join("&")
      : "";
  const samePart = (record, part) => partKey(partOf(record)) === partKey(part ?? null);

  /* ----- this device ----- */

  let memory = null; // the device records when storage is blocked

  function rank(records) {
    const groups = new Map();
    const seen = new Set();
    for (const record of records) {
      if (!valid(record) || seen.has(record.id)) continue;
      seen.add(record.id);
      const key = partKey(partOf(record));
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(record);
    }
    return [...groups.values()].flatMap((group) => group.sort(best).slice(0, keep));
  }
  function load() {
    if (memory) return memory;
    const state = saved.json(deviceKey);
    if (state && Array.isArray(state.records))
      return { records: rank(state.records), sent: Array.isArray(state.sent) ? state.sent : [] };
    // First visit since the shared rankings: keep what the edition had saved.
    const old = [];
    for (const key of board.oldKeys ?? []) {
      const list = saved.json(key);
      if (Array.isArray(list)) old.push(...list);
    }
    const rows = old.map((record) => record?.id); // these were rows of the board already
    try {
      old.push(...(rules.adopt?.((key) => saved.json(key)) ?? []));
    } catch {
      /* Old data in an unexpected shape is simply not carried over. */
    }
    const records = rank(old);
    const kept = new Set(records.map((record) => record.id));
    const sent = new Set(rows.filter((id) => kept.has(id)));
    // And so were the rows an edition kept a list of, to mark them as the player's.
    for (const key of board.oldSent ?? []) {
      const ids = saved.json(key);
      if (Array.isArray(ids)) for (const id of ids.slice(0, 200)) if (typeof id === "string" && SAFE_ID.test(id)) sent.add(id);
    }
    const state0 = { records, sent: [...sent] };
    if (records.length || sent.size) store(state0);
    return state0;
  }
  function store(state) {
    const persisted = saved.set(deviceKey, JSON.stringify(state));
    memory = persisted ? null : state;
    return persisted;
  }
  function device(part = null) {
    return load()
      .records.filter((record) => samePart(record, part))
      .sort(best);
  }
  function addDevice(record) {
    const state = load();
    const records = rank([...state.records.filter((r) => r.id !== record.id), record]);
    return store({ records, sent: state.sent });
  }
  function markSent(id) {
    const state = load();
    if (state.sent.includes(id)) return;
    store({ records: state.records, sent: [id, ...state.sent].slice(0, 200) });
  }
  const mine = () => {
    const state = load();
    return new Set([...state.sent, ...state.records.map((record) => record.id)]);
  };

  /* ----- the shared boards ----- */

  function collection(part, daily = false) {
    const name = board.collection.replace(/\{(\w+)\}/g, (_, key) => {
      const value = String(part?.[key] ?? "");
      const menu = rules.parts?.find((entry) => entry.key === key);
      if (!/^[a-z0-9_]{1,40}$/i.test(value) || (menu && !menu.options.some(([v]) => String(v) === value)))
        throw new RankingsError("invalid");
      return value;
    });
    return daily ? name + board.daily.suffix : name;
  }
  const isDaily = (record) => !!board.daily && (rules.daily ? rules.daily(record) : record.mode === "daily");
  const wire = (record) => ({ ...(rules.wire ? rules.wire(record) : record), ...(board.stamp ?? {}) });
  const fromRow = (document, part) => {
    const fields = fromFields(document.fields);
    const id = document.name.split("/").pop();
    return rules.read ? rules.read({ ...fields, id }, part) : { ...fields, id };
  };

  const cache = new Map();
  /**
   * The best shared results. scope: "everyone" or "today".
   * A board is read a page at a time: one read serves every list of up to 25
   * rows (a game's own short list, the panel's first page and the place a new
   * result is given), a second one the panel's "show more".
   */
  function top({ scope = "everyone", part = null, limit = 25 } = {}) {
    const today = scope === "today";
    // A few rows more than are shown, since rows that do not pass `valid` are left out.
    const size = Math.min(100, Math.max(limit <= PAGE ? PAGE + 15 : 100, board.fetch ?? 0));
    const key = today ? `today|${partKey(part)}` : `everyone|${partKey(part)}|${size}`;
    let hit = cache.get(key);
    if (!hit || Date.now() - hit.at >= 15000) {
      const rows = (async () => {
        if (!live()) throw new RankingsError("preview");
        const sources = today
          ? [{ collection: collection(part, true), where: [board.daily.field, dayKey()], limit: 200 }]
          : [collection(part), ...(board.daily ? [collection(part, true)] : [])].map((name) => ({
              collection: name,
              order,
              limit: size,
            }));
        const answers = await Promise.all(sources.map((source) => send(":runQuery", queryBody(source))));
        let records = answers
          .flatMap((rows) => (Array.isArray(rows) ? rows : []))
          .flatMap((row) => (row.document ? [fromRow(row.document, part)] : []))
          .filter(valid);
        if (rules.reduce) records = rules.reduce(records);
        return records.sort(best);
      })();
      hit = { at: Date.now(), rows };
      cache.set(key, hit);
      rows.catch(() => cache.get(key) === hit && cache.delete(key));
    }
    return hit.rows.then((records) => records.slice(0, limit));
  }

  /** Puts one result on its shared board. Safe to repeat. */
  async function submit(record) {
    if (!valid(record)) throw new RankingsError("invalid");
    if (!live()) throw new RankingsError("preview");
    const fields = wire(record);
    const id = rules.rowId ? rules.rowId(record) : record.id;
    if (!SAFE_ID.test(id)) throw new RankingsError("invalid");
    const write = (name, counted) =>
      send(
        ":commit",
        commitBody({
          collection: collection(partOf(record), isDaily(record)),
          id,
          fields: { ...fields, [nameField]: name },
          timestamp: board.timestamp !== false,
          stats: counted ? board.stats : null,
        }),
        { keepalive: true },
      ).catch((error) => {
        if (error.code !== "ALREADY_EXISTS") throw error; // an earlier try did arrive
      });
    // A result and its play count travel together. Should a board refuse that, it is offered the
    // forms it took before the rankings were one system: the name as short as that board used to
    // take it, and then the result by itself, as the site's first editions sent it.
    const name = fields[nameField];
    const short = board.nameMax && typeof name === "string" ? cleanName(name, board.nameMax) : name;
    const forms = [[name, true]];
    if (short !== name) forms.push([short, true]);
    if (board.stats) forms.push([short, false]);
    let refusal = null;
    for (const [as, counted] of forms) {
      try {
        await write(as, counted && !!board.stats);
        refusal = null;
        // The count is then tried once by itself; a board that will not take it is left be.
        if (!counted) send(":commit", { writes: [counterWrite(board.stats)] }).catch(() => {});
        break;
      } catch (error) {
        if (error.code !== "PERMISSION_DENIED") throw error;
        refusal = error;
      }
    }
    if (refusal) throw refusal;
    markSent(record.id);
    cache.clear();
    totals.clear();
  }

  /**
   * Where a result stands among everyone's, as the panel numbers its list:
   * its row there when it is on the first page, and further down the number
   * of results at least as good (between equals, the earlier one stands first).
   */
  async function placeOf(record) {
    if (!live() || board.placement === false) return null;
    const part = partOf(record);
    const page = await top({ scope: "everyone", part, limit: PAGE }).catch(() => []);
    const row = page.findIndex((entry) => entry.id === record.id);
    if (row >= 0) return row + 1;
    const atLeast = orderOf(record);
    const names = [collection(part), ...(board.daily ? [collection(part, true)] : [])];
    const counts = await Promise.all(
      names.map((name) =>
        send(":runAggregationQuery", countBody({ collection: name, order, atLeast, ceiling: rules.ceiling })),
      ),
    );
    const asGood = counts.reduce(
      (sum, rows) => sum + Number(rows?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0),
      0,
    );
    // The count includes the result itself once it is on the board.
    return load().sent.includes(record.id) ? Math.max(1, asGood) : asGood + 1;
  }

  const totals = new Map();
  /** How many games the board has counted, or null when it keeps no count. */
  function total() {
    if (!board.stats || board.total === false || !live()) return Promise.resolve(null);
    if (!totals.has("n"))
      totals.set(
        "n",
        send(`/globalStats/${board.stats.doc}`).then(
          (document) => Number(document?.fields?.totalGamesPlayed?.integerValue ?? 0) || null,
          () => (totals.clear(), null),
        ),
      );
    return totals.get("n");
  }

  /* ----- results made while offline ----- */

  const outbox = () => (saved.json(OUTBOX_KEY) ?? []).filter((entry) => entry && entry.record);
  function keepForLater(record) {
    const fresh = Date.now() - OUTBOX_DAYS * 864e5;
    const waiting = outbox().filter(
      (entry) => entry.at > fresh && !(entry.board === board.id && entry.record.id === record.id),
    );
    saved.set(OUTBOX_KEY, JSON.stringify([...waiting, { board: board.id, record, at: Date.now() }].slice(-20)));
  }
  function forget(id) {
    const waiting = outbox();
    const rest = waiting.filter((entry) => !(entry.board === board.id && entry.record.id === id));
    if (rest.length !== waiting.length) saved.set(OUTBOX_KEY, JSON.stringify(rest));
  }
  /** Sends what could not be sent last time. Runs by itself when a game opens on the live site. */
  async function flush() {
    if (!live()) return;
    for (const entry of outbox().filter((entry) => entry.board === board.id)) {
      try {
        await submit(entry.record);
        forget(entry.record.id);
      } catch (error) {
        if (REFUSALS.includes(error.code) || Date.now() - entry.at > OUTBOX_DAYS * 864e5) forget(entry.record.id);
        else break; // still offline; try again next visit
      }
    }
  }

  /* ----- the end of a game ----- */

  let last = null;
  /**
   * Call once when a game ends. Keeps the result on this device and, on the
   * live site, sends it to its board. `onStatus(message, state)` receives the
   * line for the result screen, in the same words in every game.
   * The returned `post()` sends it once more, for a "try again" button.
   */
  function finish(record, { onStatus = () => {} } = {}) {
    const text = words(lang());
    const result = { record, state: "invalid", message: "", place: null, first: false, improved: false, persisted: false };
    const say = (state, message) => {
      result.state = state;
      result.message = message;
      try {
        onStatus(message, state, result);
      } catch {
        /* A result screen that is already gone. */
      }
      return result;
    };
    const idle = (state, message) => {
      result.done = Promise.resolve(say(state, message));
      return result;
    };
    result.post = () => result.done;
    if (!valid(record)) return idle("invalid", "");

    const before = device(partOf(record))[0] ?? null;
    result.first = !before;
    result.improved = !!before && compare(record, before) < 0;
    result.persisted = addDevice(record);
    last = result;
    const local = result.persisted ? text.savedDevice : text.notStored;
    if (!live()) return idle("preview", `${local} ${text.previewShort}`);

    result.post = () => {
      say("sending", text.sending);
      result.done = submit(record).then(
        async () => {
          forget(record.id);
          result.place = await placeOf(record).catch(() => null);
          return say("saved", result.place ? text.placed(count(result.place, lang())) : text.sent);
        },
        (error) => {
          if (REFUSALS.includes(error.code)) return say("refused", `${text.refused} ${local}`);
          keepForLater(record);
          return say("failed", `${text.unreachable} ${local}`);
        },
      );
      return result.done;
    };
    result.post();
    return result;
  }

  /* ----- the panel ----- */

  const noun = () => board.noun?.[lang() === "de" ? "de" : "en"] ?? board.noun?.en ?? ["game", "games"];
  function row(record, index) {
    const cells = rules.row?.(record, lang()) ?? {};
    return {
      id: record.id,
      place: count(index + 1, lang()),
      name: displayName(record[nameField], lang()),
      detail: cells.detail ?? "",
      // A board sorted by a number of its own making (points and time in one) says what its score is in `row`.
      score: cells.score ?? (Number.isFinite(record[order]) ? count(record[order], lang()) : ""),
    };
  }
  /**
   * Opens the rankings. scope: "everyone", "today" or "device"; by default,
   * and for a scope this board does not have, the shared board on the live
   * site and this device's records elsewhere. With `name: true` it opens as
   * the small sheet that asks for the player's name, and closes when that is done.
   */
  function open({ scope, part = null, onClose, name = false } = {}) {
    const text = words(lang());
    const tabs = [["everyone", text.everyone]];
    if (board.daily) tabs.unshift(["today", text.today]);
    tabs.push(["device", text.device]);
    return openPanel({
      text,
      color: board.color,
      subtitle: text.by(board.game, board.edition),
      tabs,
      tab: tabs.some(([key]) => key === scope) ? scope : live() ? "everyone" : "device",
      menus: (rules.parts ?? []).map((menu) => ({
        ...menu,
        label: typeof menu.label === "function" ? menu.label(lang()) : menu.label,
        options: menu.options.map(([value, label]) => [String(value), typeof label === "function" ? label(lang()) : label]),
        value: String((part ?? (last ? partOf(last.record) : null) ?? {})[menu.key] ?? menu.options[0][0]),
      })),
      player: who,
      names: rules.names ?? [],
      naming: name,
      onClose,
      /** The rows of one tab, and the lines under them. */
      async rows({ tab, part: chosen, limit }) {
        const state = load();
        const latest = last?.record.id;
        const about = (typeof rules.about === "function" ? rules.about(lang()) : rules.about) ?? "";
        if (tab === "device")
          return {
            rows: device(chosen).map((record, index) => ({ ...row(record, index), focus: record.id === latest })),
            empty: text.emptyDevice(noun()),
            about,
          };
        const ids = mine();
        const records = await top({ scope: tab, part: chosen, limit });
        const rows = records.map((record, index) => ({ ...row(record, index), mine: ids.has(record.id) }));
        const result = { rows, empty: tab === "today" ? text.emptyToday(noun()) : text.empty(noun()), about };
        // One row is the player's: the game just played, or else their best.
        const at = (id) => rows.find((entry) => entry.id === id);
        let own = at(latest);
        if (!own && tab === "everyone") {
          const fresh = last?.state === "saved" && samePart(last.record, chosen) ? last : null;
          const record = fresh?.record ?? device(chosen).find((candidate) => state.sent.includes(candidate.id));
          own = record && at(record.id);
          if (record && !own) {
            // Not on the list above: show where it stands anyway.
            const place = fresh?.place ?? (await placeOf(record).catch(() => null));
            if (place) result.pinned = { ...row(record, place - 1), mine: true, focus: true };
          }
        }
        own ??= result.pinned ? null : rows.find((entry) => entry.mine);
        if (own) own.focus = true;
        if (tab !== "everyone") return result;
        result.more = records.length >= limit && limit < 100;
        const played = await total();
        result.note = [played ? text.total(count(played, lang()), noun()) : "", text.scope].filter(Boolean).join(" ");
        return result;
      },
    });
  }

  /**
   * For a game without a name field: makes one of the game's own buttons the
   * place where the player's name shows and changes ("Playing as Mira"). The
   * button keeps the game's look; pressing it opens the site's name sheet.
   * Returns { refresh, stop }; call refresh() when the page changes language.
   */
  function nameButton(button, { onOpen, onClose } = {}) {
    const refresh = () => {
      const text = words(lang());
      const name = who.name || text.anonymous;
      button.textContent = `${text.playingAs} ${name}`;
      button.setAttribute("aria-label", `${text.playingAs} ${name}. ${text.change}`);
    };
    const press = () => {
      onOpen?.();
      open({ name: true, onClose });
    };
    refresh();
    const unsubscribe = who.subscribe(refresh);
    button.addEventListener("click", press);
    return {
      refresh,
      stop() {
        unsubscribe();
        button.removeEventListener("click", press);
      },
    };
  }

  if (live() && typeof setTimeout === "function" && !env.fetch) setTimeout(() => flush().catch(() => {}), 2500);

  return {
    board,
    /** Records on this device, best first. */
    device,
    valid,
    compare: best,
    finish,
    submit,
    top,
    placeOf,
    total,
    flush,
    open,
    nameButton,
    /** The result of the last finished game, if any. */
    get last() {
      return last;
    },
  };
}

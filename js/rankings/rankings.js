// What the Ai rankings. One system for every game on the site.
//
// A game describes one result (a "record") and how two results compare. This
// file does everything else the same way everywhere: the player's name, the
// records kept on this device, the shared boards, and the words a result
// screen uses. The panel that shows a board is in panel.js, the short list on
// a game's start screen in shortlist.js, the list of boards in boards.js, and
// the boards themselves are kept by the site's own service (api/ in this
// repository; js/common/api.js asks it).
//
// Pure functions are safe to import in Node tests; browser APIs are only
// touched inside functions that need them.
import { ask, isLiveSite } from "../common/api.js?v=1";
import { ANONYMOUS, NAME_MAX, cleanName } from "./names.js?v=1";
import { openPanel } from "./panel.js?v=4";
import { showShortlist } from "./shortlist.js?v=1";

// Shared boards are only used on the real site, so previews and copies never write to them.
export { ANONYMOUS, NAME_MAX, cleanName, isLiveSite };

/* ------------------------------------------------------------------ site */

export class RankingsError extends Error {
  /** @param {string} code "preview", "invalid", "offline", "timeout", or the service's own word for a refusal */
  constructor(code, message = code) {
    super(message);
    this.name = "RankingsError";
    this.code = code;
  }
}

export function runId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/** A short id of twenty letters and digits. The site's first editions name their results this way. */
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
    week: "This week",
    close: "Close rankings",
    all: "All rankings",
    openRankings: "Open the rankings",
    you: "you",
    anonymous: "Anonymous",
    loading: "Loading the rankings…",
    empty: (noun) => `No ${noun[1]} here yet. Be the first.`,
    emptyWeek: (noun) => `No ${noun[1]} this week yet. Be the first.`,
    weekNote: "A week runs from Monday to Sunday (UTC). Its best result stays on as that week’s champion.",
    champions: "Weekly champions",
    lastWeek: "Last week",
    weekOf: (date) => `Week of ${date}`,
    emptyDevice: (noun) => `No ${noun[1]} on this device yet.`,
    preview: "Online rankings work on whatthe.ai. This copy keeps your records on this device.",
    failed: "The rankings did not answer.",
    retry: "Try again",
    more: (count) => `Show the top ${count}`,
    total: (count, noun) => `${count} ${noun[Number(count !== "1")]} played worldwide.`,
    played: (count, noun) => `${count} ${noun[Number(count !== "1")]} played`,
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
    week: "Diese Woche",
    close: "Rangliste schliessen",
    all: "Ganze Rangliste",
    openRankings: "Rangliste öffnen",
    you: "du",
    anonymous: "Anonym",
    loading: "Rangliste wird geladen …",
    empty: () => "Hier steht noch nichts. Hol dir den ersten Platz.",
    emptyWeek: () => "Diese Woche steht hier noch nichts. Hol dir den ersten Platz.",
    weekNote: "Eine Woche läuft von Montag bis Sonntag (UTC). Ihr bestes Ergebnis bleibt als Wochensieg stehen.",
    champions: "Wochensiege",
    lastWeek: "Letzte Woche",
    weekOf: (date) => `Woche vom ${date}`,
    emptyDevice: () => "Auf diesem Gerät steht noch nichts.",
    preview:
      "Die Online-Rangliste gibt es auf whatthe.ai. Diese Kopie merkt sich deine Ergebnisse auf diesem Gerät.",
    failed: "Die Rangliste antwortet gerade nicht.",
    retry: "Nochmal versuchen",
    more: (count) => `Die besten ${count} zeigen`,
    total: (count, noun) => `${count} ${noun[Number(count !== "1")]} weltweit gespielt.`,
    played: (count, noun) => `${count} ${noun[Number(count !== "1")]} gespielt`,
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

/* ------------------------------------------------------------- rankings */

const OUTBOX_KEY = "whattheai.rankings.outbox";
const OUTBOX_DAYS = 14;
const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;
/** Rows on the first page of a list. */
const PAGE = 25;
/** Answers that asking again cannot change. Anything else is kept and sent on a later visit. */
const REFUSALS = ["invalid", "too_large"];
const count = (n, lang) => Math.floor(n).toLocaleString(words(lang).locale);

/**
 * The rankings of one edition of one game.
 *
 * @param {object} board  The edition's entry in boards.js.
 * @param {object} rules  What the game knows about a result.
 * @param {(record: object) => boolean} rules.valid  Is this a result the game could have produced?
 * @param {(a: object, b: object) => number} [rules.compare]  Best first. Default: higher score.
 * @param {(record: object, lang: string) => {score?: string, detail?: string}} [rules.row]
 *        How a result reads on a board.
 * @param {(record: object) => object} [rules.wire]  The fields a board keeps. Default: the record.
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
 * @param {object} [env]  For tests: { storage, fetch, live, player, panel, shortlist }.
 */
export function createRankings(board, rules, env = {}) {
  const saved = box(env.storage);
  const who = env.player ?? player;
  const live = () => env.live ?? isLiveSite();
  const send = (path, options) =>
    ask(path, { fetch: env.fetch, ...options }).catch((error) => {
      throw new RankingsError(error.code, error.message);
    });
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
    // Those were on the edition's board when the boards still lived elsewhere. They are sent to
    // the new board once, so a returning player finds their best results there too.
    const posted = new Set(old.map((record) => record?.id));
    try {
      old.push(...(rules.adopt?.((key) => saved.json(key)) ?? []));
    } catch {
      /* Old data in an unexpected shape is simply not carried over. */
    }
    const records = rank(old);
    const state0 = { records, sent: [] };
    if (records.length) {
      store(state0);
      for (const record of records) if (posted.has(record.id)) keepForLater(record);
    }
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

  const address = `/v1/rankings/${board.id}`;
  /** Which of the edition's boards, as the service spells it: "" or "course=canyon&mode=race". */
  function partText(part) {
    return [...(board.parts ?? [])]
      .sort()
      .map((key) => {
        const value = String(part?.[key] ?? "");
        const menu = rules.parts?.find((entry) => entry.key === key);
        if (!/^[a-z0-9_]{1,40}$/i.test(value) || (menu && !menu.options.some(([v]) => String(v) === value)))
          throw new RankingsError("invalid");
        return `${key}=${value}`;
      })
      .join("&");
  }
  /** What every question about a board says: which one, and how high a score a game can really give. */
  function query(part, more = {}) {
    const asked = new URLSearchParams(more);
    const text = partText(part);
    if (text) asked.set("part", text);
    if (Number.isFinite(rules.ceiling)) asked.set("max", String(rules.ceiling));
    return asked;
  }
  const isDaily = (record) => !!board.daily && (rules.daily ? rules.daily(record) : record.mode === "daily");
  /**
   * A result as the service keeps it: the name, the number its board is sorted
   * by, and everything else the game wrote, as it wrote it.
   */
  function wire(record) {
    const data = { ...(rules.wire ? rules.wire(record) : record) };
    const name = data[nameField];
    const score = data[order];
    for (const key of [nameField, order, "id"]) delete data[key];
    return { name, score, data };
  }
  /** And back: a row of a board as the record the game knows. */
  function read(row, part) {
    try {
      const fields = { ...row.data, [nameField]: row.name, [order]: row.score, timestamp: new Date(row.at).toISOString(), id: row.id };
      return rules.read ? rules.read(fields, part) : fields;
    } catch {
      return null; // A row that cannot be read is left out.
    }
  }

  const cache = new Map();
  let plays; // How many results the edition's boards have taken. It comes with every answer.
  /**
   * The best shared results. scope: "everyone", "week" (since Monday, UTC) or
   * "today" (the shared daily run of a game that has one; the rankings window
   * does not list it).
   * A board is read a page at a time: one read serves every list of up to 25
   * rows (a game's own short list, the panel's first page and the place a new
   * result is given), a second one the panel's "show more". A day's or a
   * week's list is read in one go.
   */
  function top({ scope = "everyone", part = null, limit = 25 } = {}) {
    const narrow = scope === "today" || scope === "week" ? scope : null;
    // A few rows more than are shown, since rows that do not pass `valid` are left out.
    const size = narrow ? 200 : Math.min(100, Math.max(limit <= PAGE ? PAGE + 15 : 100, board.fetch ?? 0));
    const key = `${narrow ?? "everyone"}|${partKey(part)}|${size}`;
    let hit = cache.get(key);
    if (!hit || Date.now() - hit.at >= 15000) {
      const rows = (async () => {
        if (!live()) throw new RankingsError("preview");
        const answer = await send(`${address}?${query(part, narrow ? { scope: narrow, limit: size } : { limit: size })}`);
        if (Number.isFinite(answer?.plays)) plays = answer.plays;
        let records = (Array.isArray(answer?.rows) ? answer.rows : []).map((row) => read(row, part)).filter(valid);
        if (rules.reduce) records = rules.reduce(records);
        return records.sort(best);
      })();
      hit = { at: Date.now(), rows };
      cache.set(key, hit);
      rows.catch(() => cache.get(key) === hit && cache.delete(key));
    }
    return hit.rows.then((records) => records.slice(0, limit));
  }

  const crowned = new Map();
  /**
   * The best result of each finished week, newest week first:
   * [{ week: "2026-11-16", last: true, record }]. `week` is the week's Monday
   * (UTC), and `last` marks the week just before the one that is running.
   * Finished weeks do not change, so one answer serves for a while.
   */
  function champions({ part = null } = {}) {
    const key = partKey(part);
    let hit = crowned.get(key);
    if (!hit || Date.now() - hit.at >= 120000) {
      const weeks = (async () => {
        if (!live()) throw new RankingsError("preview");
        const asked = query(part).toString();
        const answer = await send(`${address}/champions${asked ? `?${asked}` : ""}`);
        const running = Date.parse(`${answer?.week}T00:00:00Z`);
        const before = Number.isFinite(running) ? new Date(running - 7 * 864e5).toISOString().slice(0, 10) : null;
        return (Array.isArray(answer?.weeks) ? answer.weeks : []).flatMap(({ week, rows }) => {
          if (typeof week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(week)) return [];
          let records = (Array.isArray(rows) ? rows : []).map((row) => read(row, part)).filter(valid);
          if (rules.reduce) records = rules.reduce(records);
          const record = records.sort(best)[0];
          return record ? [{ week, last: week === before, record }] : [];
        });
      })();
      hit = { at: Date.now(), weeks };
      crowned.set(key, hit);
      weeks.catch(() => crowned.get(key) === hit && crowned.delete(key));
    }
    return hit.weeks;
  }

  /** Where the service said a result stands, from the answer to the request that added it. */
  const standing = new Map();
  /** The lists on the page that show this edition's boards (see shortlist). They read again when a result arrives. */
  const lists = new Set();
  /**
   * Puts one result on its shared board. Safe to repeat: a board only ever
   * grows, and a result it already has is left as it is.
   */
  async function submit(record) {
    if (!valid(record)) throw new RankingsError("invalid");
    if (!live()) throw new RankingsError("preview");
    const id = rules.rowId ? rules.rowId(record) : record.id;
    if (!SAFE_ID.test(id)) throw new RankingsError("invalid");
    const body = { id, ...wire(record) };
    const part = partText(partOf(record));
    if (part) body.part = part;
    if (isDaily(record)) body.day = record[board.daily.field];
    if (Number.isFinite(rules.ceiling)) body.max = rules.ceiling;
    const answer = await send(address, { body, keepalive: true });
    if (Number.isFinite(answer?.plays)) plays = answer.plays;
    standing.set(record.id, answer?.asGood ?? null);
    markSent(record.id);
    cache.clear();
    for (const again of lists) again();
  }

  /**
   * Where a result stands among everyone's, as the panel numbers its list:
   * its row there when it is on the first page, and further down the number
   * of results at least as good (between equals, the earlier one stands
   * first). Very far down the service stops counting, and there is no number.
   */
  async function placeOf(record) {
    if (!live() || board.placement === false) return null;
    const part = partOf(record);
    const page = await top({ scope: "everyone", part, limit: PAGE }).catch(() => []);
    const row = page.findIndex((entry) => entry.id === record.id);
    if (row >= 0) return row + 1;
    const asGood = standing.has(record.id)
      ? standing.get(record.id)
      : (await send(`${address}/place?${query(part, { score: orderOf(record) })}`))?.asGood;
    if (!Number.isFinite(asGood)) return null;
    // The count includes the result itself once it is on the board.
    return load().sent.includes(record.id) ? Math.max(1, asGood) : asGood + 1;
  }

  /**
   * How many games the edition has counted, or null where it has none yet or
   * a count would mislead. The number comes with every list, so asking for it
   * costs nothing more.
   */
  function total() {
    if (board.total === false || !live()) return Promise.resolve(null);
    if (plays !== undefined) return Promise.resolve(plays || null);
    const part = rules.parts?.length ? Object.fromEntries(rules.parts.map((menu) => [menu.key, menu.options[0][0]])) : null;
    return top({ scope: "everyone", part, limit: PAGE }).then(
      () => plays || null,
      () => null,
    );
  }

  /* ----- results made while offline ----- */

  function outbox() {
    const waiting = saved.json(OUTBOX_KEY);
    return (Array.isArray(waiting) ? waiting : []).filter((entry) => entry && entry.record);
  }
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
    load(); // a first visit may have results to bring along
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
   * Tells the page that a game has ended. The site's sign listens for it
   * (js/sign/sign.js) and offers the next version of the same game; a shared
   * daily run comes with its day, which the device keeps for the streak.
   */
  function announce(record) {
    if (typeof dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
    const day = isDaily(record) ? record[board.daily.field] : null;
    try {
      dispatchEvent(new CustomEvent("whattheai:finish", { detail: { board: board.id, id: record.id, day } }));
    } catch {
      /* Nobody has to hear it. */
    }
  }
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
    announce(record);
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
   * Opens the rankings. On whatthe.ai that is two lists, the same two in every
   * game: this week's and everyone's. `scope` says which one shows first:
   * "week" or "everyone" (the default, also for anything else a game asks
   * for). A game that asks for the player's own records ("device") gets
   * everyone's list as well: the player's results are marked there, and their
   * best is shown with its place even when it is far down.
   *
   * A copy of the page has no shared lists. There the window shows the
   * records kept on this device, and says why.
   *
   * With `name: true` it opens as the small sheet that asks for the player's
   * name, and closes when that is done.
   */
  function open({ scope, part = null, onClose, name = false } = {}) {
    const text = words(lang());
    const shared = live();
    // From the shorter stretch of time to the longer.
    const tabs = shared ? [["week", text.week], ["everyone", text.everyone]] : [["device", ""]];
    return (env.panel ?? openPanel)({
      text,
      color: board.color,
      subtitle: text.by(board.game, board.edition),
      tabs,
      tab: !shared ? "device" : scope === "week" ? "week" : "everyone",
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
            note: text.preview,
            about,
          };
        const ids = mine();
        const records = await top({ scope: tab, part: chosen, limit });
        const rows = records.map((record, index) => ({ ...row(record, index), mine: ids.has(record.id) }));
        const empty = tab === "week" ? text.emptyWeek(noun()) : text.empty(noun());
        const result = { rows, empty, about };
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
        result.more = records.length >= limit && limit < 100;
        if (tab === "week") {
          // Under this week's list: who won the weeks before. The list stands without it.
          const winners = await champions({ part: chosen }).catch(() => []);
          const day = (week) => new Date(`${week}T00:00:00Z`).toLocaleDateString(text.locale, { day: "numeric", month: "short", timeZone: "UTC" });
          if (winners.length)
            result.past = {
              title: text.champions,
              rows: winners.map(({ week, last, record }) => {
                const cells = row(record, 0);
                return { when: last ? text.lastWeek : text.weekOf(day(week)), name: cells.name, score: cells.score, detail: cells.detail };
              }),
            };
          result.note = text.weekNote;
          return result;
        }
        const played = await total();
        result.note = [played ? text.total(count(played, lang()), noun()) : "", text.scope].filter(Boolean).join(" ");
        return result;
      },
    });
  }

  /**
   * Shows the best of a board on the game's start screen: a short list, the
   * same in every game, that opens the rankings when it is pressed. `host` is
   * a <whattheai-shortlist> element of the page; the game's stylesheet says
   * where it stands and how many rows it has room for (`--rows`, ten at most
   * by default). See shortlist.js.
   *
   * `part` says which of the edition's boards, for an edition with several: a
   * value, or a function that answers with what is picked right now. Without
   * it the list shows the first one. `onOpen` is called before the rankings
   * open (a game pauses, say), `onClose` when they close.
   *
   * Returns { refresh, stop }: call refresh() when the game changes which
   * board it means, or its language. A new result shows up by itself.
   */
  function shortlist(host, { part = null, onOpen, onClose } = {}) {
    const first = rules.parts?.length ? Object.fromEntries(rules.parts.map((menu) => [menu.key, menu.options[0][0]])) : null;
    const chosen = () => (typeof part === "function" ? part() : part) ?? first;
    const cells = (records, ids) => records.map((record, index) => ({ ...row(record, index), mine: !!ids?.has(record.id) }));
    return (env.shortlist ?? showShortlist)(host, {
      color: board.color,
      text: () => words(lang()),
      /** Which of the edition's boards, in the words of its own menus: "Amethyst Mine". */
      label() {
        const part = chosen();
        return (rules.parts ?? [])
          .map((menu) => {
            const label = menu.options.find(([value]) => String(value) === String(part?.[menu.key]))?.[1];
            return typeof label === "function" ? label(lang()) : (label ?? "");
          })
          .filter(Boolean)
          .join(", ");
      },
      /** The best `limit` results, and the line under them. */
      async rows(limit) {
        const text = words(lang());
        const part = chosen();
        // A copy of the page has no shared board: the list is this device's own.
        if (!live()) return { rows: cells(device(part).slice(0, limit)), empty: text.emptyDevice(noun()), note: text.previewShort };
        const records = await top({ scope: "everyone", part, limit });
        const played = await total(); // it came with the same answer
        return { rows: cells(records, mine()), empty: text.empty(noun()), note: played ? text.played(count(played, lang()), noun()) : "" };
      },
      open() {
        onOpen?.();
        open({ part: chosen(), onClose });
      },
      watch(again) {
        lists.add(again);
        return () => lists.delete(again);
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
    champions,
    placeOf,
    total,
    flush,
    open,
    shortlist,
    nameButton,
    /** The result of the last finished game, if any. */
    get last() {
      return last;
    },
  };
}

// What this device remembers about its own visits.
//
// The site has no accounts, so "you" is a browser. It keeps a short note in
// its own storage: which editions were opened and played, when the last visit
// was, on which days a shared daily run was finished, and what it picked in
// the site's polls. The homepage reads the note to tick off what was played
// and to mark what is new since last time; an edition reads it to offer a
// version that has not been tried yet.
//
// The note stays on the device. What a page tells the site's service because
// of it is only ever a count (js/common/count.js) or a pick (js/crowd.js). No imports and no browser APIs outside the
// functions that are handed a storage, so the tests run it as it is.

const KEY = "whattheai.device";
/** Where the rankings keep a board's records on the device (js/rankings/rankings.js). */
const RECORDS = (board) => `whattheai.rankings.${board}`;
/** A visit ends after this long without a page of the site being opened. */
export const VISIT_GAP = 30 * 60_000;
/** Daily runs remembered, newest last. */
const DAYS_KEPT = 60;
/** Editions remembered per visit, and versions asked for: more than the site has of either. */
const VISIT_KEPT = 80;
const WISHES_KEPT = 80;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** The day of a moment, as the daily runs name it: "2026-12-01" (UTC). */
export const dayKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
const dayBefore = (day) => dayKey(Date.parse(`${day}T00:00:00Z`) - 864e5);

/** An edition's address as the catalogue spells it: no host, no query, no "index.html" guesswork. */
export const pathOf = (place) => String(place?.pathname ?? place ?? "").replace(/\/{2,}/g, "/");

function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Storage can be switched off. Nothing is remembered then, and nothing breaks.
  }
}

/**
 * The note, read and written through one object.
 * @param {object} [options]  { storage, now } for tests.
 */
export function createDevice({ storage = browserStorage(), now = () => Date.now() } = {}) {
  const blank = () => ({ v: 1, visit: null, opened: {}, played: {}, days: [], picks: {}, asked: [], wishes: [] });
  const list = (value) => (Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : []);

  function read() {
    try {
      const note = JSON.parse(storage?.getItem(KEY) ?? "null");
      if (!note || typeof note !== "object") return blank();
      return {
        v: 1,
        visit: note.visit && Number.isFinite(note.visit.started) ? { ...note.visit, opened: list(note.visit.opened), played: list(note.visit.played) } : null,
        opened: note.opened && typeof note.opened === "object" ? note.opened : {},
        played: note.played && typeof note.played === "object" ? note.played : {},
        days: list(note.days).filter((day) => DAY.test(day)),
        picks: note.picks && typeof note.picks === "object" && !Array.isArray(note.picks) ? note.picks : {},
        asked: list(note.asked),
        wishes: list(note.wishes),
      };
    } catch {
      return blank();
    }
  }
  function write(note) {
    try {
      storage?.setItem(KEY, JSON.stringify(note));
      return true;
    } catch {
      return false;
    }
  }
  /** Reads the note, changes it and keeps it. Answers with what `change` returned. */
  function update(change) {
    const note = read();
    const result = change(note);
    write(note);
    return result;
  }

  /**
   * Call once when a page of the site opens. A page opened within half an hour
   * of the last one belongs to the same visit. Answers with
   * { fresh, before, count }: whether a new visit began with this page, when
   * the visit before it began (null on a first visit), and which visit this is.
   */
  function arrive() {
    return update((note) => {
      const at = now();
      const last = note.visit;
      const fresh = !last || at - last.last > VISIT_GAP || at < last.started;
      if (fresh) note.visit = { started: at, last: at, before: last?.started ?? null, count: (last?.count ?? 0) + 1, opened: [], played: [] };
      else last.last = at;
      return { fresh, before: note.visit.before, count: note.visit.count };
    });
  }

  /** Notes that something happened to an edition during this visit. Answers whether that is the first time in it. */
  function during(note, what, path) {
    if (!note.visit) return true; // No visit was begun (the page did not call arrive): every time counts as a first.
    if (note.visit[what].includes(path)) return false;
    note.visit[what] = [...note.visit[what], path].slice(-VISIT_KEPT);
    return true;
  }

  /** The records the rankings keep for a board on this device, best first within each of its parts. */
  function records(board) {
    try {
      const kept = JSON.parse(storage?.getItem(RECORDS(board)) ?? "null");
      return Array.isArray(kept?.records) ? kept.records : [];
    } catch {
      return [];
    }
  }

  return {
    arrive,
    /** When the visit before this one began, or null on a first visit. */
    get before() {
      return read().visit?.before ?? null;
    },
    /** An edition was opened. Answers whether that is the first time in this visit. */
    open(path) {
      return update((note) => {
        note.opened[path] ??= now();
        return during(note, "opened", path);
      });
    },
    /** The editions opened in this visit, in that order. */
    get visited() {
      return read().visit?.opened ?? [];
    },
    /** Was this edition opened on this device? */
    opened(path) {
      return !!read().opened[path];
    },
    /** An edition was played: something was pressed in it, or a game was finished. Answers whether that is the first time in this visit. */
    play(path) {
      return update((note) => {
        note.opened[path] ??= now();
        note.played[path] ??= now();
        return during(note, "played", path);
      });
    },
    /** Was this edition played on this device? A finished game on its board counts as well. */
    played(path, board) {
      return !!read().played[path] || (!!board && records(board).length > 0);
    },
    /** Every edition that was played, as a set of addresses. `boards` maps an address to its board, for games finished before this note existed. */
    playedAll(boards = {}) {
      const all = new Set(Object.keys(read().played));
      for (const [path, board] of Object.entries(boards)) if (board && records(board).length) all.add(path);
      return all;
    },
    records,
    /** What this device picked in a poll ("best/kenai"), or null. */
    pick(poll) {
      const choice = read().picks[poll];
      return typeof choice === "string" ? choice : null;
    },
    /** Remembers a pick, or with null forgets it. */
    setPick(poll, choice) {
      update((note) => {
        if (choice === null) delete note.picks[poll];
        else note.picks[poll] = choice;
      });
    },
    /** Whether this device was already asked for its pick in a poll. An edition asks once, and then leaves it be. */
    wasAsked(poll) {
      return read().asked.includes(poll);
    },
    /** It has been asked now. */
    setAsked(poll) {
      update((note) => {
        if (!note.asked.includes(poll)) note.asked = [...note.asked, poll].slice(-WISHES_KEPT);
      });
    },
    /** Whether this device was already told something the site says once ("full-screen"). Kept in the same list as what it was asked. */
    wasTold(what) {
      return read().asked.includes(`told/${what}`);
    },
    /** It has been told now. */
    setTold(what) {
      update((note) => {
        if (!note.asked.includes(`told/${what}`)) note.asked = [...note.asked, `told/${what}`].slice(-WISHES_KEPT);
      });
    },
    /** The versions nobody built yet that this device asked for ("kenai/gpt"). */
    get wishes() {
      return read().wishes;
    },
    /** Asks for one, or takes that back. */
    wish(choice, on = true) {
      update((note) => {
        note.wishes = note.wishes.filter((entry) => entry !== choice);
        if (on) note.wishes = [...note.wishes, choice].slice(-WISHES_KEPT);
      });
    },
    /** A shared daily run was finished on this day. */
    daily(day = dayKey(now())) {
      if (!DAY.test(day)) return;
      update((note) => {
        if (!note.days.includes(day)) note.days = [...note.days, day].sort().slice(-DAYS_KEPT);
      });
    },
    /** The days on which a daily run was finished, oldest first. */
    get days() {
      return read().days;
    },
    /**
     * Days in a row with a finished daily run, counted back from today. A streak
     * is still alive on a day that has no run yet, as long as yesterday had one.
     * Answers with { days, today }: the length, and whether today is already in it.
     */
    streak(today = dayKey(now())) {
      const done = new Set(read().days);
      const playedToday = done.has(today);
      let day = playedToday ? today : dayBefore(today);
      let days = 0;
      while (done.has(day)) {
        days += 1;
        day = dayBefore(day);
      }
      return { days, today: playedToday };
    },
  };
}

/**
 * Whether a visitor reads a version. One in English is read by everyone who found the site; one in
 * another language (`lang` in what the page generator writes) by those whose browser lists it.
 * @param {{lang?: string}} version
 * @param {readonly string[]} languages  navigator.languages
 */
export function readsVersion(version, languages = []) {
  const lang = String(version?.lang ?? "en").slice(0, 2).toLowerCase();
  return lang === "en" || languages.some((spoken) => String(spoken).slice(0, 2).toLowerCase() === lang);
}

/**
 * Which version to offer after this one: the next one in the catalogue's
 * order that was not played yet, and when all were, simply the next one.
 * A version the visitor reads comes before one in a language they do not.
 * @param {Array<{path: string}>} versions  A title's editions, newest first.
 * @param {string} here  The address of the edition the visitor is in.
 * @param {(version: object) => boolean} played
 * @param {(version: object) => boolean} reads
 */
export function nextVersion(versions, here, played = () => false, reads = () => true) {
  const at = versions.findIndex((version) => version.path === here);
  if (at < 0 || versions.length < 2) return null;
  const others = [...versions.slice(at + 1), ...versions.slice(0, at)];
  const fresh = others.filter((version) => !played(version));
  return fresh.find(reads) ?? fresh[0] ?? others.find(reads) ?? others[0];
}

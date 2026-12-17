// Ari the Boxer — the rules, without a picture.
//
// A bout is five toys, one after the other. Every tap is a punch, a punch
// takes a little off the toy, and when nothing is left the toy is done for and
// the next one arrives. What counts is how fast: each toy comes with a bonus
// that runs down from the bell until the toy is knocked out.
//
// Nothing here draws, makes a sound or looks at a clock: the page says what
// time it is (in seconds) with everything it asks, so the same taps at the
// same times always give the same bout. The tests play whole bouts this way.

/** Raised when a rule changes what a result is worth, so that old results are not listed beside new ones. */
export const RULESET = 1;

/**
 * The five, in the order he meets them. `hits` is how many plain punches one
 * takes, `bonus` what it is worth the moment the bell rings, and `par` after
 * how many seconds of boxing nothing of that is left.
 */
export const TOYS = [
  { id: "racer", hits: 64, bonus: 2000, par: 16 },
  { id: "offroader", hits: 86, bonus: 3000, par: 21 },
  { id: "hotrod", hits: 110, bonus: 4000, par: 27 },
  { id: "monster", hits: 136, bonus: 5000, par: 33 },
  { id: "astronaut", hits: 166, bonus: 6000, par: 40 },
];
export const toyOf = (id) => TOYS.find((toy) => toy.id === id);

/** What knocking a toy out is worth, however long it took. Nobody leaves a round with nothing. */
export const KNOCKOUT = 500;

/** The six times a toy gets visibly worse before it is done for, as parts of what it can take. */
export const STAGES = [0.14, 0.28, 0.42, 0.57, 0.72, 0.87];

export const PUNCH = {
  /** The least time between two punches that count, in seconds: 16 or 17 a second, more than two hands manage. */
  gap: 0.06,
  /** The least time between two punches of the same fist: an arm has to come back first. */
  same: 0.11,
  /** Punches no further apart than this are a combination. */
  keep: 0.8,
  /** Every punch of a combination is this much harder than the one before, up to `most` punches in. */
  build: 0.02,
  most: 30,
  /** After this many punches his fists catch fire. */
  full: 40,
  /** How long they burn, in seconds of boxing, and how much harder a burning fist hits. */
  burn: 4.5,
  fire: 2,
  /**
   * A toy that has outlasted its bonus tires: from then on every punch is
   * harder by this much for each further length of its par, up to `worn`
   * times as hard. Nothing is left to win by then, so this changes no
   * result; it only spares whoever taps slowly a long slog.
   */
  tire: 3,
  worn: 5,
};

/** How long a toy takes to arrive before the bell, and how long its end is watched, in seconds. */
export const PAUSE = { arrive: 2.2, down: 2.6, launch: 3.6 };

/** The most a punch can take off a toy. */
export const HARDEST = (1 + PUNCH.most * PUNCH.build) * PUNCH.fire;
/** The least time a toy can last, in seconds: every punch the hardest there is, as fast as punches count. A result quicker than this was not boxed. */
export const leastTime = (toy) => Math.floor(((toy.hits / HARDEST - 1) * PUNCH.gap) * 100) / 100;
/** What a toy's bonus still is `seconds` after its bell. */
export const bonusAt = (toy, seconds) => Math.max(0, Math.round(toy.bonus * (1 - seconds / toy.par)));
/** The most a bout of these toys can be worth: every bonus whole. No bout gets there. */
export const mostPoints = (lineup = TOYS) => lineup.reduce((sum, toy) => sum + toy.bonus + KNOCKOUT, 0);
/** What a bout is worth whose toys took these many seconds each, in the order of `lineup`. */
export const pointsFor = (times, lineup = TOYS) => lineup.reduce((sum, toy, i) => sum + bonusAt(toy, times[i]) + KNOCKOUT, 0);
export const MAX_SCORE = mostPoints();

export class Bout {
  /** @param lineup the toys to box, in order */
  constructor(lineup = TOYS) {
    this.lineup = lineup;
    /** "ready", then for each toy "arrive", "fight" and "down", and at last "over". */
    this.phase = "ready";
    this.round = -1;
    this.score = 0;
    this.results = [];
    this.punches = 0;
    this.best = 0; // the longest combination
    this.combo = 0;
    this.charge = 0;
    this.burn = 0;
    this.last = { at: -1e9, side: 0, by: { [-1]: -1e9, 1: -1e9 } };
    this.since = 0; // when the phase began
    this.took = 0; // what the toy has taken
    this.stage = 0;
    this.began = 0;
  }

  get toy() {
    return this.lineup[this.round] ?? null;
  }
  /** How much of the toy is left, from 1 to 0. */
  get left() {
    return this.toy ? Math.max(0, 1 - this.took / this.toy.hits) : 0;
  }
  /** How long this toy has been boxed, in seconds. */
  clock(now) {
    return this.phase === "fight" ? now - this.since : this.phase === "down" || this.phase === "over" ? (this.results.at(-1)?.time ?? 0) : 0;
  }
  /** What this toy's bonus is at this moment. */
  bonus(now) {
    return this.toy ? (this.phase === "fight" ? bonusAt(this.toy, now - this.since) : this.phase === "arrive" ? this.toy.bonus : (this.results.at(-1)?.bonus ?? 0)) : 0;
  }
  /** How full his fists are of what sets them on fire, from 0 to 1; 1 while they burn. */
  get heat() {
    return this.burn > 0 ? 1 : this.charge / PUNCH.full;
  }
  /** All the time the toys were boxed, in seconds. */
  get time() {
    return this.results.reduce((sum, result) => sum + result.time, 0);
  }

  /** The bout begins: the first toy is on its way. */
  start(now) {
    if (this.phase !== "ready") return [];
    this.began = this.asked = now;
    return this.#arrive(now);
  }

  #arrive(at) {
    this.round++;
    this.phase = "arrive";
    this.since = at;
    this.took = 0;
    this.stage = 0;
    this.combo = 0;
    this.count = 0;
    return [{ type: "arrive", round: this.round, toy: this.toy.id }];
  }

  /**
   * A tap: a punch with his left fist (`side` -1) or his right (1), or with
   * the one that did not throw the last (0). Says what came of it:
   *   { thrown, side, counted, hit, combo, burning, events }
   * `thrown` is false for a tap that came too soon after the last to be a
   * punch at all. `counted` is true when it took something off the toy.
   */
  punch(now, side = 0) {
    const events = this.tick(now), last = this.last;
    if (!side) side = last.side === 1 ? -1 : 1;
    if (now - last.at < PUNCH.gap || now - last.by[side] < PUNCH.same) return { thrown: false, side, counted: false, hit: 0, combo: this.combo, burning: this.burn > 0, events };
    const kept = now - last.at <= PUNCH.keep;
    last.at = last.by[side] = now;
    last.side = side;
    if (this.phase !== "fight") return { thrown: true, side, counted: false, hit: 0, combo: 0, burning: this.burn > 0, events };
    const toy = this.toy;
    this.combo = kept ? this.combo + 1 : 1;
    this.best = Math.max(this.best, this.combo);
    this.punches++;
    this.count++;
    const burning = this.burn > 0;
    const late = (now - this.since) / toy.par - 1, tired = late > 0 ? Math.min(PUNCH.worn, 1 + PUNCH.tire * late) : 1;
    const hit = (1 + Math.min(this.combo - 1, PUNCH.most) * PUNCH.build) * (burning ? PUNCH.fire : 1) * tired;
    this.took += hit;
    if (!burning && ++this.charge >= PUNCH.full) {
      this.charge = 0;
      this.burn = PUNCH.burn;
      events.push({ type: "fire" });
    }
    while (this.stage < STAGES.length && this.took >= STAGES[this.stage] * toy.hits && this.took < toy.hits) events.push({ type: "stage", stage: ++this.stage });
    if (this.took >= toy.hits) {
      const time = Math.round((now - this.since) * 1000) / 1000, bonus = bonusAt(toy, time);
      this.results.push({ id: toy.id, time, bonus, points: bonus + KNOCKOUT, punches: this.count });
      this.score += bonus + KNOCKOUT;
      this.phase = "down";
      this.since = now;
      events.push({ type: "ko", toy: toy.id, time, bonus, points: bonus + KNOCKOUT, last: this.round === this.lineup.length - 1 });
    }
    return { thrown: true, side, counted: true, hit, combo: this.combo, burning, events };
  }

  /**
   * Time passes. Says what happened since it was last asked: the next toy, a bell, fists that went out, the end.
   * Whatever was due happened when it was due, not when it was asked about: a bout does not depend on how often
   * that is.
   */
  tick(now) {
    const events = [], before = this.asked ?? now;
    this.asked = now;
    for (;;) {
      if (this.phase === "arrive" && now - this.since >= PAUSE.arrive) {
        this.phase = "fight";
        this.since += PAUSE.arrive;
        events.push({ type: "bell", round: this.round });
      } else if (this.phase === "down" && now - this.since >= this.#watched) {
        const at = this.since + this.#watched;
        if (this.round + 1 < this.lineup.length) events.push(...this.#arrive(at));
        else {
          this.phase = "over";
          events.push({ type: "over", score: this.score, time: this.time });
        }
      } else break;
    }
    if (this.phase === "fight" && this.burn > 0) {
      // his fists burn only while he boxes: what is left of a fire goes with him into the next round
      this.burn -= Math.max(0, now - Math.max(before, this.since));
      if (this.burn <= 0) {
        this.burn = 0;
        events.push({ type: "cool" });
      }
    }
    return events;
  }
  /** How long the end of this toy is watched before the next one comes. */
  get #watched() {
    return this.toy.id === "astronaut" ? PAUSE.launch : PAUSE.down;
  }

  /** The bout, as what is kept of it. */
  result() {
    return { score: this.score, time: this.time, punches: this.punches, best: this.best, toys: this.results.map((r) => ({ id: r.id, time: r.time, bonus: r.bonus })) };
  }
}

/**
 * A stand-in boxer, for a bout that plays itself and for the tests: taps
 * `rate` times a second, both fists in turn, from the bell on. Returns the
 * finished bout. `hands` 1 boxes with one fist only.
 */
export function autoplay(rate = 8, { lineup = TOYS, hands = 2, step = 1 / 120, limit = 3600 } = {}) {
  const bout = new Bout(lineup);
  let now = 0, next = 0, side = 1;
  bout.start(now);
  while (bout.phase !== "over" && now < limit) {
    now += step;
    bout.tick(now);
    if (bout.phase === "fight" && now >= next) {
      side = hands === 1 ? 1 : -side;
      bout.punch(now, side);
      next = now + 1 / rate;
    }
  }
  return bout;
}

// Glue It Wrong — Claude Fable 5.2 edition. The rules, without drawing.
// A toy motorcycle has lost its front wheel. Before the wheel goes back where
// it belongs it is glued on in the wrong places: on top the bike is a
// helicopter, under the belly a pogo bike, and on the front, last, a real
// motorcycle. Nothing can go wrong: every ride ends by itself, and so does a
// run nobody touches.
import { clamp } from "../../../js/fable/kit.js?v=1";

export const VERSION = "claude_fable_5_2";
export const RULESET = 1;
export const STEP = 1 / 60;
/** Where the wheel can be glued, and what the bike becomes there. */
export const SPOTS = ["top", "belly", "front"];
export const BUILDS = { top: "heli", belly: "pogo", front: "moto" };
/** The playroom is this high, floor to ceiling. One unit is a hundredth of that. */
export const ROOM = 100;
/** A star, a golden star, a balloon: what they count before anything multiplies them. */
export const WORTH = { star: 10, gold: 50, balloon: 20 };
export const GATE_BONUS = 200;
export const TOY_BONUS = 100;
export const BLOCK_POINTS = 5;
/** Stars taken one after the other build a line: every eighth raises it a step. */
export const FLOW_EVERY = 8;
export const FLOW_TIME = 1.4;
export const FLOW_MAX = { helper: 3, solo: 5 };
/** How far the bike reaches for a star, with and without the helper. */
export const REACH = { helper: 11, solo: 8, toy: 5.5 };

/* ------------------------------------------------------------------ glue */

// A squeeze runs from a drop to an empty tube. How much there is decides
// three things: how long the wheel holds, what a star is worth, and how many
// toys stick to the bike.
// After a tap on a spot the tube waits to be squeezed: every new press is a squirt, holding pours,
// and the glue sets `rest` seconds after the last finger lifted.
export const GLUE = { min: 0.1, max: 2, perSecond: 0.75, perfect: [1, 1.15], pause: 0.35, toyFrom: 1.15, toyStep: 0.17, toysMax: 5, squirt: 0.16, rest: 0.8 };
/** The part of a ride the wheel holds for. On the front, where it belongs, it always holds. */
export const glueHold = (glue, spot) => (spot === "front" ? 1 : clamp(0.25 + 0.75 * glue, 0.3, 1));
/** Toys that stick to the bike when there is far too much. */
export const glueToys = (glue) => clamp(Math.floor((glue - GLUE.toyFrom) / GLUE.toyStep + 1e-9), 0, GLUE.toysMax);
export const gluePerfect = (glue) => glue >= GLUE.perfect[0] && glue <= GLUE.perfect[1];
/** What glue does to every star: double when it is just enough, less the further off it is. */
export function glueWorth(glue) {
  const [low, high] = GLUE.perfect,
    off = glue < low ? low - glue : glue > high ? glue - high : 0;
  return 1 + clamp(1 - off / 0.4, 0, 1);
}

/* --------------------------------------------------------------- courses */

// The three rides. Each has its own way of moving, so each has its own
// things in the room and its own lines of stars.
export const HELI = { length: 560, speed: 32, climb: 46, sink: 40, quick: 4.2, top: 74, centre: 10, head: 26 };
export const POGO = { speed: 30, gravity: 150, small: 50, big: 138, crouch: 0.6, wait: 0.3, tuck: 2.2, centre: 15 };
export const MOTO = { length: 880, speed: 48, turbo: 72, tank: 3, gravity: 120, launch: 1.6, centre: 9, block: 6 };

const star = (x, y, kind = "star") => ({ x, y, kind, worth: WORTH[kind], taken: false });
/** `n` stars from one point to another. */
const line = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => star(x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)));
/** Stars on a wave: `turns` ups and downs between x0 and x1. */
const wave = (x0, x1, mid, swing, turns, n, phase = 0) =>
  Array.from({ length: n }, (_, i) => star(x0 + ((x1 - x0) * i) / (n - 1), mid + swing * Math.sin(phase + (turns * 2 * Math.PI * i) / (n - 1))));
const ring = (x, y, r, n) => Array.from({ length: n }, (_, i) => star(x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)));
const finish = (course) => {
  course.stars.sort((a, b) => a.x - b.x);
  course.total = course.stars.reduce((sum, s) => sum + s.worth, 0);
  return course;
};

/** Wheel on top. Towers of blocks to fly over, lamps to dive under, balloons up high. */
function heliCourse() {
  const towers = [
    { x: 150, w: 14, h: 36 },
    { x: 318, w: 14, h: 30 },
    { x: 408, w: 14, h: 42 },
  ];
  const lamps = [
    { x: 268, w: 16, drop: 36 },
    { x: 452, w: 16, drop: 30 },
  ];
  const stars = [
    ...wave(24, 110, 38, 13, 1, 15), // a first easy wave
    ...line(116, 34, 140, 56, 5), // up and over the first tower
    ...line(146, 60, 168, 60, 4),
    ...line(174, 56, 198, 34, 5),
    ...line(204, 30, 250, 30, 7), // low along the room, with balloons for whoever leaves the line
    star(222, 74, "balloon"),
    star(234, 80, "balloon"),
    star(246, 74, "balloon"),
    ...line(256, 34, 292, 34, 6), // under the lamp
    ...line(298, 40, 314, 54, 3), // over a tower
    ...line(320, 58, 334, 58, 3),
    ...line(342, 62, 382, 76, 7), // along the ceiling for whoever never lets go
    star(394, 80, "gold"),
    ...line(402, 72, 426, 66, 4),
    ...line(434, 58, 448, 44, 3), // and down under the second lamp
    ...line(454, 40, 472, 40, 4),
    ...line(480, 44, 500, 62, 4), // one more climb
    star(508, 72, "gold"),
    ...ring(538, 46, 9, 8), // the last cluster, just before the gate
    star(538, 46, "gold"),
    ...line(40, 11, 100, 11, 6), // and a few along the floor for whoever never presses
    ...line(210, 11, 250, 11, 5),
  ];
  return finish({ build: "heli", ...HELI, towers, lamps, stars });
}

/**
 * One step of the pogo bike. Used by the ride and by the course itself, which
 * is laid out along the jumps of a bike that is ridden well.
 * `s`: { x, y, vy, grounded, crouch, held, springs, fall }, `weight` 1 or more.
 * Returns what happened: null, or { type, ... }.
 */
export function pogoStep(s, hold, pads, dt, weight = 1) {
  const P = POGO,
    surface = (x) => pads.reduce((top, p) => (x >= p.x && x <= p.x + p.w && p.h > top ? p.h : top), 0),
    padAt = (x, h) => pads.find((p) => x >= p.x && x <= p.x + p.w && p.h === h),
    lift = 1 / Math.sqrt(weight);
  let event = null;
  const before = surface(s.x);
  s.x += P.speed * dt;
  let ground = surface(s.x);
  if (ground > s.y + 0.5 && ground > before) {
    // Something stands in the way: the bike bounces up onto it. Nothing ever stops it.
    s.y = ground;
    s.vy = 0;
    s.grounded = true;
    s.crouch = 0;
    s.held = 0;
    s.fall = 0;
    event = { type: "stumble" };
  }
  if (s.grounded) {
    if (ground < s.y) {
      s.grounded = false; // rolled off an edge
      s.vy = 0;
    } else {
      s.y = ground;
      const pad = padAt(s.x, ground);
      if (pad?.bounce) {
        // a duck, the foam roller, the drum: they spring by themselves, the harder the bike comes down the higher
        const power = clamp((s.fall * 1.2) / pad.bounce, 0.55, 1);
        s.vy = pad.bounce * power * lift;
        s.grounded = false;
        s.crouch = 0;
        return { type: "bounce", pad, power };
      }
      if (hold && s.crouch < 1) s.crouch = Math.min(1, s.crouch + dt / P.crouch);
      else if (hold) s.held += dt;
      if (!hold || s.held >= P.wait) {
        const power = s.crouch;
        s.vy = (P.small + (P.big - P.small) * power ** 0.85) * lift;
        s.grounded = false;
        s.crouch = 0;
        s.held = 0;
        s.springs++;
        return { type: "spring", power };
      }
      return event;
    }
  }
  s.vy -= P.gravity * (hold && s.vy < 0 ? P.tuck : 1) * dt;
  s.y += s.vy * dt;
  ground = surface(s.x);
  if (s.y <= ground && s.vy <= 0) {
    s.y = ground;
    s.fall = -s.vy;
    s.vy = 0;
    s.grounded = true;
    s.crouch = 0;
    s.held = 0;
    event = { type: "land", pad: padAt(s.x, ground) ?? null };
  }
  return event;
}

/**
 * Wheel under the belly. The course is a dance: `steps` says how hard a
 * well-ridden bike springs each time it lands (0 is the small hop it does by
 * itself), and the stars hang along the jumps that makes. Ducks, a drum and
 * things to land on stand where that bike comes down.
 */
function pogoCourse() {
  const P = POGO,
    pads = [],
    stars = [],
    steps = [];
  const s = { x: -36, y: 0, vy: 0, grounded: true, crouch: 0, held: 0, springs: 0, fall: 0 };
  /** One whole jump: from the ground, through the air, to the next landing. Returns the way through the air. */
  const fly = (state, hold) => {
    const path = [];
    for (let i = 0; i < 2000; i++) {
      const event = pogoStep(state, hold(state), pads, STEP);
      if (!state.grounded) path.push([state.x, state.y]);
      if (event?.type === "land" || event?.type === "stumble") break;
    }
    return path;
  };
  /** Stars along a jump. Those of a real jump hang where a bike that only hops cannot reach. */
  const hang = (path, { every = 4, gold = false, above = 0 } = {}) => {
    let next = 0;
    for (const [x, y] of path) {
      if (x < next || x < 16 || y + P.centre < above) continue;
      stars.push(star(x, y + P.centre));
      next = x + every;
    }
    const top = path.reduce((best, p) => (p[1] > best[1] ? p : best), [0, -1]);
    if (gold) stars.push(star(top[0], top[1] + P.centre + 6, "gold"));
    return top;
  };
  /** Puts a thing where the bike, flying on as it is, comes down through its top. */
  const put = (on, hold) => {
    const state = { ...s };
    if (state.grounded) pogoStep(state, hold(state), pads, STEP);
    const path = fly(state, hold),
      down = path.findIndex(([, y], i) => i > 0 && y <= on.h && path[i - 1][1] > y);
    pads.push({ x: path[Math.max(0, down)][0] - on.lead, w: on.w, h: on.h, kind: on.kind, bounce: on.bounce ?? 0 });
  };
  /** Springs with this much crouch and hangs stars along the jump. `on` puts something under the landing. */
  const jump = (power, { on = null, bare = false, ...how } = {}) => {
    steps.push(power);
    const hold = (state) => state.grounded && state.crouch < power;
    if (on) put(on, hold);
    const path = fly(s, hold);
    return bare ? null : hang(path, { above: power > 0 ? HIGH : 0, ...how });
  };
  /** What a duck, the roller or the drum does by itself as soon as it is touched. */
  const rebound = ({ on = null, ...how } = {}) => {
    if (on) put(on, () => false);
    pogoStep(s, false, pads, STEP);
    return hang(fly(s, () => false), { above: HIGH, every: 8, ...how });
  };
  const DUCK = { kind: "duck", w: 9, h: 4, bounce: 96, lead: 4.5 },
    DRUM = { kind: "drum", w: 16, h: 7, bounce: 150, lead: 8 },
    HIGH = 36;

  jump(0, { bare: true }); // into the room
  jump(0, { bare: true });
  jump(0); // two small hops
  jump(0);
  jump(0.8, { on: { kind: "roller", w: 12, h: 8, lead: 6, bounce: 84 } }); // a real jump, onto the foam roller, which is springy
  rebound();
  jump(0.7, { on: DUCK }); // from duck to duck to duck
  rebound({ on: DUCK });
  rebound({ on: DUCK });
  rebound({ gold: true });
  jump(0.75, { on: { kind: "chest", w: 30, h: 26, lead: 3 } }); // up onto the toy chest
  jump(1, { gold: true }); // a great leap off it
  jump(0.6, { on: DRUM }); // onto the drum, and up to the last cluster
  const top = rebound({ gold: true, every: 5 });
  pads.filter((pad) => pad.kind === "duck").forEach((pad, id) => (pad.id = id));
  const length = Math.ceil(top[0] + 14); // the gate hangs where that last bounce is highest
  // a few along the floor, for whoever only ever hops
  for (let x = 70; x < length - 30; x += 36) if (!pads.some((p) => x > p.x - 6 && x < p.x + p.w + 6)) stars.push(star(x, P.centre + 4));
  return finish({ build: "pogo", ...P, length, pads, stars: stars.filter((one) => one.x < length - 3), steps });
}

/** Wheel on the front, where it belongs. Towers to smash, ramps to fly from, one great tower at the end. */
function motoCourse() {
  const M = MOTO,
    towers = [],
    ramps = [],
    stars = [];
  const tower = (x, cols, rows, ducks = 0) => towers.push({ x, cols, rows, ducks, w: cols * M.block, h: rows * M.block, smashed: false });
  const ground = (x0, x1, n) => stars.push(...line(x0, M.centre + 1, x1, M.centre + 1, n));
  /** A ramp, with stars along the long jump a bike in turbo makes from it. A rolling bike gets the first few. */
  const ramp = (x) => {
    ramps.push({ x, w: 16, h: 8 });
    const up = M.turbo * M.launch,
      air = (2 * up) / M.gravity;
    for (let i = 1; i <= 8; i++) {
      const t = (air * (i - 0.4)) / 8.4;
      stars.push(star(x + 16 + M.turbo * t, 8 + up * t - 0.5 * M.gravity * t * t + M.centre));
    }
    stars.push(star(x + 16 + M.turbo * (air / 2), 8 + (up * up) / (2 * M.gravity) + M.centre + 4, "gold"));
  };
  ground(20, 70, 6);
  tower(90, 1, 3);
  tower(116, 2, 3);
  tower(146, 2, 4, 1);
  ground(166, 206, 5);
  ramp(220);
  tower(330, 2, 8); // too tall to jump at a roll, and flown over in turbo
  tower(400, 3, 4, 1);
  tower(430, 2, 6);
  ground(452, 500, 6);
  ramp(512);
  tower(610, 3, 5);
  tower(690, 2, 7);
  tower(720, 3, 6, 2);
  ground(744, 790, 6);
  tower(806, 5, 9, 3); // the great tower, full of stars
  const great = towers.at(-1);
  great.great = true;
  const inside = [...ring(821, 30, 10, 8), star(821, 30, "gold")];
  for (const one of inside) one.inside = true;
  stars.push(...inside);
  const blocks = towers.reduce((sum, t) => sum + t.cols * t.rows, 0);
  const course = finish({ build: "moto", ...M, towers, ramps, stars, blocks });
  course.total += blocks * BLOCK_POINTS; // a block smashed at speed counts toward the ride's stars as well
  return course;
}

/** A fresh course for a spot: nothing taken, nothing smashed. The same every time. */
export function buildCourse(spot) {
  return spot === "top" ? heliCourse() : spot === "belly" ? pogoCourse() : motoCourse();
}

/** The most a ride on this spot could ever count, with room to spare: every star and block at the top of everything. */
export function maxPoints(spot) {
  const course = buildCourse(spot),
    best = FLOW_MAX.solo * 2;
  return Math.round(course.total * best + (course.blocks ?? 0) * BLOCK_POINTS * best * 2 + GATE_BONUS + TOY_BONUS * GLUE.toysMax);
}
export const MAX_SCORE = SPOTS.reduce((sum, spot) => sum + maxPoints(spot), 0);

/* ----------------------------------------------------------------- a ride */

export class Ride {
  constructor(spot, glue = 1, helper = true) {
    this.spot = SPOTS.includes(spot) ? spot : "top";
    this.build = BUILDS[this.spot];
    this.glue = clamp(Number(glue) || GLUE.min, GLUE.min, GLUE.max);
    this.helper = !!helper;
    this.course = buildCourse(this.spot);
    this.toys = glueToys(this.glue);
    this.weight = 1 + 0.1 * this.toys;
    this.worth = glueWorth(this.glue);
    /** Where the glue gives up. Past the gate means it never does. */
    this.end = glueHold(this.glue, this.spot) * this.course.length;
    this.early = this.end < this.course.length;
    this.x = -36;
    this.y = 0;
    this.vy = 0;
    this.speed = this.course.speed;
    this.t = 0;
    this.points = 0;
    this.got = 0; // what was collected, before anything multiplied it
    this.taken = 0;
    this.smashed = 0;
    this.flow = 1;
    this.hits = 0;
    this.flowLeft = 0;
    this.bestFlow = 1;
    this.over = false;
    this.wobbling = false;
    this.events = [];
    this.trail = [];
    this.from = 0; // the first star that still matters
    // each build's own state
    this.grounded = this.build !== "heli";
    this.crouch = 0;
    this.held = 0;
    this.springs = 0;
    this.fall = 0;
    this.tank = 1;
    this.turbo = false;
    this.bump = 0;
  }
  get centre() {
    return this.y + this.course.centre;
  }
  get progress() {
    return clamp(this.x / this.course.length, 0, 1);
  }
  /** One to three: taking part, a good third of the stars, most of them. */
  get rating() {
    const part = this.got / this.course.total;
    return 1 + (part >= 0.35 ? 1 : 0) + (part >= 0.7 ? 1 : 0);
  }
  drainEvents() {
    return this.events.splice(0);
  }
  /** Where a toy stuck to the bike is right now: it trails behind and hangs lower. */
  toyAt(i) {
    const back = this.trail[Math.max(0, this.trail.length - 1 - (i + 1) * 12)] ?? [this.x, this.centre];
    const low = this.build === "heli" ? 3.2 * (i + 1) : 0;
    return [back[0] - (this.build === "heli" ? 0 : 4 * (i + 1)), Math.max(this.build === "heli" ? 4 : 3, back[1] - low - (this.build === "heli" ? 0 : this.course.centre - 3))];
  }
  /**
   * Where the bike would like to be, for the helper and for a stand-in rider:
   * at the height of the next star, and clear of what stands or hangs ahead.
   * Null when there is nothing near.
   */
  aim(ahead = 5, far = 60) {
    const C = this.course;
    let want = null;
    for (let i = this.from; i < C.stars.length; i++) {
      const s = C.stars[i];
      if (s.x > this.x + far) break;
      if (s.taken || s.x < this.x + ahead || s.kind === "balloon" || s.y < 14) continue;
      want = s.y;
      break;
    }
    if (this.build !== "heli") return want;
    for (const t of C.towers) if (t.x - this.x < 30 && t.x + t.w - this.x > -9) want = Math.max(want ?? this.centre, t.h + C.centre + 5);
    for (const l of C.lamps) if (l.x - this.x < 30 && l.x + l.w - this.x > -10) want = Math.min(want ?? this.centre, ROOM - l.drop - C.head + C.centre - 5);
    return want;
  }
  award(base) {
    const points = Math.round(base * this.flow * this.worth);
    this.points += points;
    return points;
  }
  hit(n) {
    this.hits += n;
    this.flowLeft = FLOW_TIME;
    const level = Math.min(this.helper ? FLOW_MAX.helper : FLOW_MAX.solo, 1 + Math.floor(this.hits / FLOW_EVERY));
    if (level > this.flow) {
      this.flow = level;
      this.bestFlow = Math.max(this.bestFlow, level);
      this.events.push({ type: "flow", level });
    }
  }
  drop() {
    if (this.flow > 1) this.events.push({ type: "flowEnd" });
    this.hits = 0;
    this.flow = 1;
  }
  collect() {
    const stars = this.course.stars,
      reach = this.helper ? REACH.helper : REACH.solo,
      spots = [[this.x, this.centre, reach]];
    for (let i = 0; i < this.toys; i++) spots.push([...this.toyAt(i), REACH.toy]);
    while (this.from < stars.length && stars[this.from].x < this.x - 110) this.from++;
    for (let i = this.from; i < stars.length; i++) {
      const s = stars[i];
      if (s.x > this.x + 24) break;
      if (s.taken || s.inside) continue;
      const by = spots.findIndex(([x, y, r]) => (s.x - x) ** 2 + (s.y - y) ** 2 <= r * r);
      if (by < 0) continue;
      s.taken = true;
      this.taken++;
      this.got += s.worth;
      this.hit(s.kind === "gold" ? 3 : 1);
      this.events.push({ type: "star", kind: s.kind, x: s.x, y: s.y, points: this.award(s.worth), flow: this.flow, by });
    }
  }

  update(dt, hold = false) {
    if (this.over || !(dt > 0)) return;
    dt = Math.min(dt, 0.05);
    hold = !!hold;
    this.t += dt;
    if (this.build === "heli") this.fly(dt, hold);
    else if (this.build === "pogo") this.hop(dt, hold);
    else this.race(dt, hold);
    this.trail.push([this.x, this.centre]);
    if (this.trail.length > 90) this.trail.shift();
    this.collect();
    this.flowLeft -= dt;
    if (this.flowLeft <= 0 && this.hits > 0) this.drop();
    if (this.early && !this.wobbling && this.x >= this.end - 14) {
      this.wobbling = true;
      this.events.push({ type: "wobble" });
    }
    if (this.x >= this.end) {
      this.over = true;
      const gate = !this.early;
      if (gate) this.points += GATE_BONUS + TOY_BONUS * this.toys;
      this.events.push({ type: gate ? "gate" : "pop", toys: gate ? this.toys : 0 });
    }
  }

  /** Helicopter: hold to rise, let go to sink. The floor and the ceiling are soft. */
  fly(dt, hold) {
    const C = this.course;
    let want = hold ? C.climb / this.weight : -C.sink * (1 + 0.06 * this.toys);
    if (this.helper) {
      const aim = this.aim();
      if (aim !== null) want += clamp((aim - this.centre) * 1.3, -15, 15); // drifts toward the next star
    }
    this.vy += (want - this.vy) * Math.min(1, (C.quick / Math.sqrt(this.weight)) * dt);
    let pace = 1;
    for (const t of C.towers)
      if (this.x + 9 > t.x && this.x - 9 < t.x + t.w && this.y < t.h) {
        // against a tower: up and over
        this.vy = Math.max(this.vy, 70);
        pace = 0.3;
        this.bonk(t, "tower");
      }
    for (const l of C.lamps)
      if (this.x + 10 > l.x && this.x - 10 < l.x + l.w && this.y + C.head > ROOM - l.drop) {
        this.vy = Math.min(this.vy, -70);
        pace = 0.3;
        this.bonk(l, "lamp");
      }
    this.y += this.vy * dt;
    if (this.y <= 0) {
      this.y = 0;
      this.vy = Math.max(0, this.vy);
      if (!this.grounded) this.events.push({ type: "floor" });
      this.grounded = true;
    } else {
      this.grounded = false;
      if (this.y >= C.top) {
        this.y = C.top;
        if (this.vy > 12 && this.bump <= 0) {
          this.events.push({ type: "ceiling" });
          this.bump = 0.6;
        }
        this.vy = Math.min(0, this.vy);
      }
    }
    this.bump -= dt;
    this.speed = C.speed * pace;
    this.x += this.speed * dt;
  }
  bonk(thing, kind) {
    if (thing.bonked) return;
    thing.bonked = true;
    this.drop();
    this.events.push({ type: "bonk", kind, x: thing.x });
  }

  /** Pogo: hold to crouch, let go to spring. Left alone it hops by itself. */
  hop(dt, hold) {
    const event = pogoStep(this, hold, this.course.pads, dt, this.weight);
    if (!event) return;
    if (event.type === "stumble") this.drop();
    if (event.type === "bounce" && event.pad.kind === "duck") {
      this.hit(2);
      this.events.push({ type: "duck", x: event.pad.x, id: event.pad.id, points: this.award(30) });
      event.pad.squashed = this.t;
    } else if (event.type === "bounce") {
      this.events.push({ type: "boing", kind: event.pad.kind, x: event.pad.x, power: event.power });
      event.pad.squashed = this.t;
    } else this.events.push(event);
  }

  /** Motorcycle: hold for turbo while the tank lasts. Towers are there to be driven through. */
  race(dt, hold) {
    const C = this.course,
      was = this.turbo;
    this.turbo = hold && this.tank > 0;
    if (this.turbo && this.grounded) this.tank = Math.max(0, this.tank - dt / C.tank); // in the air the flame is free
    if (this.turbo && !was) this.events.push({ type: "turbo" });
    if (hold && !this.turbo && (this.bump -= dt) <= 0) {
      this.bump = 0.35;
      this.events.push({ type: "sputter" }); // an empty tank still answers
    }
    this.sputter = hold && !this.turbo;
    const want = this.turbo ? C.turbo - 3 * this.toys : C.speed;
    if (this.grounded) this.speed += (want - this.speed) * Math.min(1, 3.2 * dt); // a flying bike keeps the speed it left the ramp with
    const before = this.x;
    this.x += this.speed * dt;
    if (this.grounded) {
      const ramp = C.ramps.find((r) => before >= r.x && before < r.x + r.w);
      if (ramp && this.x >= ramp.x + ramp.w) {
        this.y = ramp.h;
        this.vy = (this.speed * C.launch) / Math.sqrt(this.weight);
        this.grounded = false;
        this.events.push({ type: "jump", turbo: this.turbo });
      } else this.y = ramp ? ((this.x - ramp.x) / ramp.w) * ramp.h : 0;
    } else {
      this.vy -= C.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.grounded = true;
        this.events.push({ type: "land" });
      }
    }
    for (const t of C.towers) {
      if (t.smashed || this.x + 11 < t.x || this.y >= t.h - 2) continue;
      if (before + 11 > t.x + t.w) continue; // flown over
      t.smashed = true;
      t.from = Math.floor(this.y / C.block); // the rows under a flying bike stay
      const blocks = t.cols * (t.rows - t.from),
        fast = clamp((this.speed - C.speed) / (C.turbo - C.speed), 0, 1); // how much of the turbo's speed the bike really has
      this.smashed += blocks;
      this.hit(t.great ? 12 : 4);
      const points = this.award(blocks * BLOCK_POINTS * (1 + fast));
      this.got += blocks * BLOCK_POINTS * fast;
      this.tank = Math.min(1, this.tank + 0.05 + 0.012 * blocks);
      this.events.push({ type: "smash", x: t.x, cols: t.cols, rows: t.rows, from: t.from, ducks: t.ducks, great: !!t.great, fast, points, flow: this.flow });
      // the great tower is full of stars, and whoever breaks it gets them
      if (t.great)
        for (const s of C.stars) {
          if (!s.inside || s.taken) continue;
          s.taken = true;
          this.taken++;
          this.got += s.worth;
          this.events.push({ type: "star", kind: s.kind, x: s.x, y: s.y, points: this.award(s.worth), flow: this.flow, by: 0 });
        }
    }
  }
}

/** A stand-in rider, for tests, for the run that plays itself and for the moving picture. */
export function pilot(ride) {
  if (ride.build === "heli") {
    const aim = ride.aim(4, 70) ?? 44;
    return ride.centre + ride.vy * 0.14 < aim;
  }
  if (ride.build === "pogo") return ride.grounded && ride.crouch < (ride.course.steps[ride.springs] ?? 0);
  // Turbo where it counts: up to speed before a tower or a ramp, and never an empty tank at the great tower.
  const C = ride.course,
    great = C.towers.at(-1),
    left = great.x - ride.x,
    far = C.turbo * 0.9;
  if (!ride.grounded) return true;
  if (!great.smashed && left < 230) return left < ride.tank * C.tank * C.turbo * 0.9;
  return C.towers.some((t) => !t.smashed && t.x + t.w > ride.x && t.x < ride.x + far) || C.ramps.some((r) => r.x + r.w > ride.x && r.x + r.w < ride.x + far);
}

/* ------------------------------------------------------------------ a run */

// A run is the workbench and three rides: both wrong builds in either order,
// then the proper fix. `phase` says where it is:
//   bench   the bike waits for a spot to be tapped
//   nope    the front was tapped too early: the wheel hops there and back
//   fly     the wheel flies to the spot
//   glue    the tube is at the wheel. A finger that stayed down since the spot was picked
//           squeezes until it lifts. After a tap the tube waits: every press is a squirt,
//           holding pours, and the glue sets a moment after the last finger lifted. A finger
//           that stayed down and lifts with less glue than a tube left alone gives itself was
//           only slow to leave the spot: that is a tap as well, and the tube waits for it
//   set     the glue sets
//   morph   the bike becomes what the spot makes it
//   ride    the ride
//   pop     the wheel pops off
//   cheer   after the last ride, where the wheel holds
//   done    the run is over
export const PHASE = { nope: 1, fly: 0.5, set: 0.5, morph: 1.3, pop: 1.9, cheer: 2.8 };
/**
 * Left alone at the workbench, the wheel goes by itself after this long, with this much glue.
 * A tube that waits to be squeezed and is left alone squeezes by itself after `squeeze` seconds,
 * to the same amount. That amount is also where a squeeze begins for a finger kept down from the
 * spot: lifted with less, it was a slow tap, so no single press ends with less than a tap does.
 */
export const IMPATIENT = { hint: 5, go: 12, glue: 0.72, squeeze: 8 };

export class Run {
  constructor({ helper = true } = {}) {
    this.helper = !!helper;
    this.phase = "bench";
    this.t = 0; // time in this phase
    this.time = 0;
    this.idle = 0;
    this.spot = null;
    this.glue = 0;
    this.pause = 0;
    this.paused = false;
    this.through = false; // the finger that picked the spot has stayed down ever since
    this.touched = false; // a finger has squeezed the tube
    this.down = false; // a finger was down in the last step
    this.rest = 0; // how long the tube has been left alone: since the last finger lifted from it, or since it began to wait for one
    this.pouring = false; // glue is coming out right now
    this.auto = false;
    this.ride = null;
    this.results = {};
    this.order = [];
    this.events = [];
  }
  /** Can the wheel go there now? The front opens once both wrong builds were tried. */
  open(spot) {
    if (!SPOTS.includes(spot) || this.results[spot]) return false;
    return spot !== "front" || (!!this.results.top && !!this.results.belly);
  }
  /** The spot the bike looks at: the next one worth trying. */
  get suggest() {
    return SPOTS.find((spot) => this.open(spot)) ?? null;
  }
  get done() {
    return this.phase === "done";
  }
  get score() {
    return SPOTS.reduce((sum, spot) => sum + (this.results[spot]?.points ?? 0), 0);
  }
  /** Three to nine: the stars of the three rides. */
  get stars() {
    return SPOTS.reduce((sum, spot) => sum + (this.results[spot]?.rating ?? 0), 0);
  }
  get collected() {
    return SPOTS.reduce((sum, spot) => sum + (this.results[spot]?.taken ?? 0), 0);
  }
  drainEvents() {
    return this.events.splice(0);
  }
  go(phase) {
    this.phase = phase;
    this.t = 0;
  }
  pick(spot, auto = false) {
    this.spot = spot;
    this.glue = GLUE.min;
    this.pause = 0;
    this.paused = false;
    this.through = true;
    this.touched = false;
    this.down = false;
    this.rest = 0;
    this.pouring = false;
    this.auto = auto;
    this.events.push({ type: "pick", spot, auto });
    this.go("fly");
  }

  /**
   * `input.tap` is what was tapped since the last step, once: a spot, or
   * "bike", "wheel", "tube", "duck", "air". `input.hold` is whether a finger
   * (or Space) is down right now. `input.press` says that a finger came down
   * since the last step, however briefly: a quick tap can begin and end
   * between two steps, and must still count. `input.sure` says that the finger
   * lifts exactly where it means to, however early: only the stand-in says so,
   * whose plan may ask for less glue than a finger can choose. The page never
   * says it for a real finger.
   */
  update(dt, input = {}) {
    if (!(dt > 0) || this.phase === "done") return;
    dt = Math.min(dt, 0.05);
    const hold = !!input?.hold,
      press = !!input?.press,
      sure = !!input?.sure,
      tap = typeof input?.tap === "string" ? input.tap : null;
    this.t += dt;
    this.time += dt;
    switch (this.phase) {
      case "bench":
        this.idle += dt;
        if (tap) {
          this.idle = 0;
          if (this.open(tap)) this.pick(tap);
          else if (tap === "front" && !this.results.front) {
            this.events.push({ type: "nope" });
            this.go("nope");
          } else this.events.push({ type: "silly", what: SPOTS.includes(tap) ? "done" : tap, spot: SPOTS.includes(tap) ? tap : null });
        } else if (this.idle >= IMPATIENT.go) this.pick(this.suggest, true);
        break;
      case "nope":
        if (this.t >= PHASE.nope) {
          this.idle = 0;
          this.go("bench");
        }
        break;
      case "fly":
        if (!hold) this.through = false; // the finger lifted on the way: a tap, so the tube will wait
        if (this.t >= PHASE.fly) {
          this.touched = this.through && !this.auto;
          this.down = hold && this.through; // a finger that came back down on the way presses the tube as it arrives: a squirt, like every new press
          this.rest = 0;
          this.events.push({ type: "squeeze", waiting: !this.through && !this.auto });
          this.go("glue");
        }
        break;
      case "glue": {
        const before = this.glue;
        let pour = false;
        if (!this.auto) {
          // A finger kept down from the spot that lifts before there is as much glue as a tube left
          // alone gives itself has not squeezed, it was slow to leave the spot (small children press
          // slowly, and a finger may rest there to watch the wheel fly). That is a tap: the tube
          // keeps what has come out and waits, as it does after any tap.
          if (this.through && !hold && !sure && this.glue < IMPATIENT.glue) {
            this.through = false;
            this.touched = false; // `rest` is at nought under a finger that was down until now: the wait begins here
            this.events.push({ type: "wait" });
          }
          const fresh = press || (hold && !this.down); // a finger has just come down
          if (fresh) {
            this.glue = Math.min(GLUE.max, this.glue + GLUE.squirt); // every new press is a squirt
            this.touched = true;
            this.rest = 0;
          }
          if (hold) {
            this.touched = true;
            this.rest = 0;
            pour = true;
          } else if (!fresh) {
            this.rest += dt;
            if (!this.touched && this.rest >= IMPATIENT.squeeze) this.auto = true; // left alone, the tube squeezes by itself
          }
          this.down = hold;
        }
        if (this.auto) pour = this.glue < IMPATIENT.glue; // after the lines above: a tube that has just given up waiting pours in this very step
        if (pour && this.pause > 0) this.pause -= dt;
        else if (pour) this.glue = Math.min(GLUE.max, this.glue + GLUE.perSecond * dt);
        this.pouring = pour;
        if (this.glue > before) {
          if (before < GLUE.perfect[0] && this.glue >= GLUE.perfect[0]) {
            this.events.push({ type: "perfect" });
            // with the helper the tube waits a moment when it is just enough
            if (this.helper && !this.paused) {
              this.pause = GLUE.pause;
              this.paused = true;
            }
          }
          if (glueToys(this.glue) > glueToys(before)) this.events.push({ type: "stuck", toys: glueToys(this.glue) });
          if (Math.floor(this.glue * 8) > Math.floor(before * 8)) this.events.push({ type: "drip", glue: this.glue });
        }
        // A finger that never lifted since the spot was picked ends it by lifting (one that lifted too
        // early for that is no longer `through`). After a tap the glue sets a moment after the last
        // finger lifted, so that one tap can follow another.
        const set = this.auto ? !pour : this.touched && !hold && (this.through || this.rest >= GLUE.rest);
        if (set || this.glue >= GLUE.max) {
          this.pouring = false;
          this.events.push({ type: "glued", glue: this.glue, perfect: gluePerfect(this.glue), toys: glueToys(this.glue), empty: this.glue >= GLUE.max });
          this.go("set");
        }
        break;
      }
      case "set":
        if (this.t >= PHASE.set) {
          this.events.push({ type: "morph", spot: this.spot, build: BUILDS[this.spot] });
          this.go("morph");
        }
        break;
      case "morph":
        if (this.t >= PHASE.morph * (this.spot === "front" ? 1.4 : 1)) {
          this.ride = new Ride(this.spot, this.glue, this.helper);
          this.events.push({ type: "start", spot: this.spot, build: this.ride.build });
          this.go("ride");
        }
        break;
      case "ride": {
        const ride = this.ride;
        ride.update(dt, hold);
        this.events.push(...ride.drainEvents());
        if (ride.over) {
          this.results[ride.spot] = { points: ride.points, got: ride.got, taken: ride.taken, rating: ride.rating, glue: ride.glue, toys: ride.toys, early: ride.early, flow: ride.bestFlow, smashed: ride.smashed };
          this.order.push(ride.spot);
          this.go(ride.spot === "front" ? "cheer" : "pop");
        }
        break;
      }
      case "pop":
        if (this.t >= PHASE.pop) {
          this.ride = null;
          this.spot = null;
          this.idle = 0;
          this.events.push({ type: "bench" });
          this.go("bench");
        }
        break;
      case "cheer":
        if (this.t >= PHASE.cheer) {
          this.events.push({ type: "done", score: this.score, stars: this.stars });
          this.go("done");
        }
        break;
    }
  }
}

/** The run that plays itself, when no plan is given: one build with just enough glue, one with far too much, then the fix. */
export const DEMO_PLAN = [
  { spot: "top", glue: 1.05 },
  { spot: "belly", glue: 1.7 },
  { spot: "front", glue: 1.05 },
];
/**
 * Reads a plan such as "belly:30,top:170" (a spot and its glue in percent of
 * just enough). Whatever a run still needs is filled in, the front last, so
 * any plan is a whole run.
 */
export function readPlan(text) {
  const plan = [];
  for (const part of String(text ?? "").split(",")) {
    const [spot, amount] = part.trim().toLowerCase().split(":");
    if (!SPOTS.includes(spot) || plan.some((step) => step.spot === spot)) continue;
    const percent = Number(amount);
    plan.push({ spot, glue: clamp(Number.isFinite(percent) && amount !== "" && amount !== undefined ? percent / 100 : DEMO_PLAN.find((step) => step.spot === spot).glue, GLUE.min, GLUE.max) });
  }
  for (const step of DEMO_PLAN) if (!plan.some((own) => own.spot === step.spot)) plan.push({ ...step });
  return [...plan.filter((step) => step.spot !== "front"), plan.find((step) => step.spot === "front")];
}
/**
 * Plays a run by a plan, hands-free: taps the spot, keeps the finger down
 * until there is as much glue as the plan says, rides with the stand-in
 * rider. Returns the input for the run's next step. Its finger is `sure`:
 * it lifts where the plan says, so a plan can ask for as little as a drop,
 * which a real finger cannot choose.
 */
export function autoplay(run, plan = DEMO_PLAN) {
  const step = plan.find((own) => run.open(own.spot)) ?? plan.find((own) => own.spot === run.spot);
  switch (run.phase) {
    case "bench":
      return run.t >= 1.1 && step ? { tap: step.spot, hold: true } : {};
    case "fly":
      return { hold: !!step }; // the finger stays down, so the glue is the plan's, down to a drop
    case "glue":
      return { hold: !!step && run.glue < step.glue, sure: true };
    case "ride":
      return { hold: pilot(run.ride) };
    default:
      return {};
  }
}

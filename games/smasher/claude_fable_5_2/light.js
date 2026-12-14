// Project Smasher — Claude Fable 5.2 edition. The light-speed sling: what
// happens when a toy leaves the sling at up to 99.9999 % of the speed of light.
//
// Nothing here is the engine's business. At such a speed the toy is at the
// wall some billionths of a second after it was let go, and in that time no
// block can move: not even the push gets from one block to the next. So a
// shot is worked out on paper, by rules of thumb that say in plain numbers
// what a physicist would expect, and only what is left of the wall after it
// goes to the engine (Smash.blast), which then lets it fall as it lets any
// wall fall.
//
// The rules of thumb, all of them rough: good for "which of ten is it", not
// for the second digit. Nobody has thrown a gram at a wall at this speed.
//
//   Energy. A thing of mass m at the part β of the speed of light has the
//   energy of motion (γ − 1)·m·c², with γ = 1/√(1 − β²). Up to a tenth of
//   light speed that is the ½·m·v² of every other throw; near light speed it
//   grows without end, which is why nothing that weighs anything gets there.
//
//   The air cannot get out of the way: what the toy meets, it catches and
//   takes along (sweep). Speed is lost and heat set free, in such a way that
//   energy and momentum come out right. A toy meets 1.2 kg of air on every
//   square metre of its face per metre of flight: a mosquito more than its
//   own weight on the way to the wall. But the fastest of the air's atoms go
//   through a thin thing instead of stopping in it (caught): their nuclei
//   then meet the toy's nuclei at energies where they merge or shatter, and
//   only the few that do leave their energy. The heat stays where it was set
//   free as far as the toy is slow; the faster the toy, the more of it flies
//   on with it as light and particles, and arrives where the toy does.
//
//   The wall stops what a block's worth of it can stop: everything in the
//   toy's way is caught, block by block, and the heat is set free where that
//   happens. Once the toy has lost all but a hundredth of its energy it has
//   stopped. A heavy toy is not stopped by any wall here: most of its energy
//   goes on, out of the far side and out of the hall.
//
//   Heat that is set free in a few billionths of a second is a fireball. A
//   block that takes up more of it than it takes to pull the block apart into
//   single atoms (ATOMISE) is no block any more, but plasma. The others are
//   pushed by the blast: near it by C·√(ρ·E/r) for every square metre they
//   show it (the one way an energy E, the air's density ρ and a distance r
//   combine to a push, with the factor C a wall gets that faces an
//   explosion), and beyond the distance at which the blast is spent,
//   ∛(E/p) with the air's pressure p, less and less, as a bang does. A block
//   that would leave faster than the engine throws anything is blown off the
//   stage at once; the rest get their push and are the engine's.
//
// No DOM and no drawing: the tests run the same shots in Node.
import { AIR, BLOCK, BOND, FASTEST, SLING, STAGE, SOUND, clampAngle, faceOf, materialOf, roofOf, toyOf, wallOf, wallStart } from "./sim.js?v=7";

/** The speed of light, m/s. */
export const C = 299792458;
/** The part of the speed of light the shortest pull and the full one give: 30 km a second, about as fast as the Earth goes round the Sun, and 99.9999 %. */
export const LIGHT = Object.freeze({ least: 1e-4, most: 0.999999 });
/**
 * What it takes to pull a kilogram of a material apart into single atoms, in joules: the heats of
 * formation of its atoms as gases less its own, from the tables. Gold and iron as they are;
 * concrete as the quartz and lime most of it is; wood as cellulose; styrofoam as polystyrene.
 * The light materials take the most for a kilogram, and the least for a block.
 */
export const ATOMISE = Object.freeze({ styrofoam: 71e6, wood: 54e6, concrete: 30e6, steel: 7.4e6, gold: 1.9e6 });
/**
 * How a blast meets a block. `takes` is the part of the heat coming its way that a block takes up,
 * `inside` the part of the heat set free within a block that stays there, `push` the factor C above,
 * `face` the area a block shows, in m², and `pressure` that of the air, in pascals. And a toy that has
 * no more than the part `spent` of its energy left has stopped.
 */
export const BLAST = Object.freeze({ takes: 0.3, inside: 0.5, push: 0.25, face: BLOCK * BLOCK, pressure: 101325, spent: 0.01 });
/**
 * How far the air's atoms get into a thing before they stop, as kilograms of it per square metre:
 * 22 (2.2 cm of water) at an energy of 100 MeV for each particle of their nuclei, growing with the
 * power 1.7 of that energy, as the ranges of ions do; and no further than `through`, the 85 cm of
 * water in which a fast proton hits a nucleus whatever its energy (a whole nucleus, sooner).
 */
export const RANGE = Object.freeze({ at100: 22, power: 1.7, through: 850 });
const NUCLEON = 931.5; // the energy of the mass of one particle of a nucleus, MeV

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** γ − 1 for a speed given as a part of light speed, without the rounding that 1/√(1 − β²) − 1 has for small speeds. */
export const excessOf = (beta) => {
  const s = Math.sqrt(1 - beta * beta);
  return (beta * beta) / (s * (1 + s));
};
/** The other way round: the part of light speed that has this γ − 1. */
export const betaOf = (excess) => Math.sqrt(excess * (excess + 2)) / (excess + 1);
const LEAST = excessOf(LIGHT.least), MOST = excessOf(LIGHT.most);
/**
 * The speed the light-speed sling throws at, as a part of light speed, for a pull given as a part of
 * the full one. Every equal length of pull multiplies the energy by the same number: the first half
 * goes from 0.01 % to 6 % of light speed, the second on to 99.9999 %.
 */
export const lightSpeed = (power) => betaOf(LEAST * (MOST / LEAST) ** clamp((power - SLING.least) / (1 - SLING.least), 0, 1));
/** The pull that throws at this part of light speed. */
export const lightPull = (beta) => SLING.least + (1 - SLING.least) * clamp(Math.log(excessOf(clamp(beta, LIGHT.least, LIGHT.most)) / LEAST) / Math.log(MOST / LEAST), 0, 1);
/** The energy of motion of a mass at a part of light speed, in joules. */
export const lightEnergy = (mass, beta) => excessOf(beta) * mass * C * C;

/**
 * A thing of mass `m` (kg) with γ − 1 = `excess` catches a mass `M` that was at rest and takes it
 * along. Returns the γ − 1 the two go on with, and the heat that is set free, as a part of c² for
 * every kilogram (so times c² it is joules): what the energy of motion before is more than the
 * energy of motion after. Energy and momentum are kept, as Einstein has them.
 */
export function sweep(m, excess, M) {
  if (!(M > 0)) return { excess, heat: 0 };
  const total = (1 + excess) * m + M; // energy over c²
  const lump = Math.sqrt(m * m + M * M + 2 * (1 + excess) * m * M); // what the two weigh together, hot
  const after = (excess * (excess + 2) * m * m) / ((total + lump) * lump); // γ − 1 of the lump
  return { excess: after, heat: excess * m - after * (m + M) };
}
/**
 * The part of the air in its way that a thing catches, for a speed and for how much of the thing lies
 * behind every square metre of its face (kg/m²). All of it while the air's atoms stop inside the
 * thing; less the further they would go through it.
 */
export function caught(beta, areal) {
  const energy = excessOf(beta) * NUCLEON; // MeV for each particle of a nucleus
  const range = Math.min(RANGE.through, RANGE.at100 * (energy / 100) ** RANGE.power);
  return 1 - Math.exp(-areal / range);
}
/** How long a fireball of this energy (J) takes to reach a place `r` metres off, in seconds: no faster than light, and then as a blast in air does (Taylor's law: r⁵ = E·t²/ρ, with a factor of 1.03). */
export const reachTime = (r, energy) => Math.max(r / C, (r / 1.03) ** 2.5 * Math.sqrt(AIR / Math.max(energy, 1e-300)));
/** And how far it has got after `t` seconds. */
export const reachOf = (t, energy) => (t <= 0 ? 0 : Math.min(C * t, 1.03 * ((energy * t * t) / AIR) ** 0.2));
/** When a fireball of this energy has slowed to twice the speed of sound: from there on it is a bang and no more a fireball. */
export const spentAt = (energy) => ((0.4 * 1.03 * (energy / AIR) ** 0.2) / (2 * SOUND)) ** (5 / 3);

/** The push a blast of this energy gives every square metre that faces it, `r` metres off, in pascal seconds. */
export const pushOf = (energy, r) => (BLAST.push * Math.sqrt((AIR * energy) / r)) / Math.sqrt(1 + r / Math.cbrt(energy / BLAST.pressure));

/** What became of a block: nothing yet (it stands, or was pushed), plasma, or blown off the stage. */
export const FATE = Object.freeze({ stands: 0, plasma: 1, blown: 2 });

/**
 * What heat that is set free in an instant does to blocks: the rule of the fireball, for whoever has one (a
 * shot with the light-speed sling, and the charge in the tank robot's rod).
 *
 *   sources   where the heat is: { x, y, t, energy, block } each (the block it is in, or -1: in the air)
 *   count     how many blocks there are, and placeOf(i) → [x, y] where each is; skip(i) → true for one that is not there
 *   stuff     what they are made of
 *   way       [dx, dy]: a block that holds a source is pushed this way, the others away from the source
 *   more(i)   a velocity [vx, vy] that block i has besides, or null
 *
 * Returns, per block: `fate` (FATE), `when` the fire reaches it (seconds, counted as the sources' t is),
 * `heat` (what it takes up, as a part of what it takes to atomise it) and `kick` (the velocity the blast gives
 * it: vx, vy, m/s); and `counts`: how many are plasma, blown off the stage, pushed, and left alone; and the
 * speed of the `fastest` of those that are pushed.
 */
export function fireOn({ sources, count, placeOf, stuff, way = [1, 0], skip = null, more = null }) {
  const n = count, [dx, dy] = way;
  const fate = new Uint8Array(n), when = new Float32Array(n).fill(Infinity), heat = new Float32Array(n), kick = new Float32Array(n * 2);
  const needs = stuff.mass * ATOMISE[stuff.id], perKilo = BLAST.face / stuff.mass;
  const counts = { plasma: 0, blown: 0, pushed: 0, alone: 0 };
  let fastest = 0;
  for (let i = 0; i < n; i++) {
    if (skip?.(i)) continue;
    const [bx, by] = placeOf(i);
    let taken = 0, vx = 0, vy = 0, first = Infinity;
    for (const source of sources) {
      const ox = bx - source.x, oy = by - source.y;
      const r = Math.max(Math.hypot(ox, oy), BLOCK / 2);
      taken += source.block === i ? BLAST.inside * source.energy : Math.min(0.5, BLAST.face / (4 * Math.PI * r * r)) * BLAST.takes * source.energy;
      const push = pushOf(source.energy, r) * perKilo;
      // a block is pushed away from where the heat is; one that holds it, the way the toy was going
      vx += push * (source.block === i ? dx : ox / r);
      vy += push * (source.block === i ? dy : oy / r);
      first = Math.min(first, source.t + reachTime(source.block === i ? 0 : r, source.energy));
    }
    heat[i] = taken / needs;
    when[i] = first;
    if (taken >= needs) {
      fate[i] = FATE.plasma;
      counts.plasma++;
      continue;
    }
    const extra = more?.(i);
    if (extra) {
      vx += extra[0];
      vy += extra[1];
    }
    const speed = Math.hypot(vx, vy);
    kick[i * 2] = vx;
    kick[i * 2 + 1] = vy;
    if (speed >= FASTEST) {
      fate[i] = FATE.blown;
      counts.blown++;
    } else if (speed > 0.02) {
      counts.pushed++;
      fastest = Math.max(fastest, speed);
    } else counts.alone++;
  }
  return { fate, when, heat, kick, counts, fastest };
}

/**
 * One shot with the light-speed sling, worked out from the pull to what is left for the engine.
 *
 *   const shot = lightShot({ toy: "mosquito", material: "gold", count: 150, power: 0.6, angle: 0 });
 *   shot.beta, shot.gamma, shot.energy      how fast it leaves, and with what energy (J)
 *   shot.legs       the way cut into pieces: where each begins (s, metres along the way) and when
 *                   (t, seconds), how fast the toy is in it (beta), the heat set free in it (J)
 *                   and the block it lies in (-1: air)
 *   shot.hit        where and when it first meets a block, or the floor: { s, t, x, y, floor }, or null
 *   shot.out        where and when it has the wall behind it, or has stopped in it: { s, t }; null for a shot that met no block
 *   shot.end        where and when its way ends, and why: "stopped", "floor" or "away"
 *   shot.sources    where heat is set free: { x, y, t, energy, block }, and for the picture how long the piece of
 *                   the way is that it stands for (span, metres) and how fast the toy was there (speed, m/s)
 *   shot.fate       per block: FATE
 *   shot.when       per block: when the fireball reaches it, seconds after the sling let go
 *   shot.heat       per block: the heat it takes up, as a part of what it takes to atomise it
 *   shot.kick       per block: the velocity the blast gives it (vx, vy), m/s
 *   shot.blast      the fireball as one: its middle, when it begins and its energy
 *   shot.counts     how many blocks are plasma, blown away, pushed, and left alone
 *
 * `power` and `angle` are the pull as the sling allows it (pullOf): the toy leaves from the fork.
 */
export function lightShot({ toy = "mosquito", material = "wood", count = 150, distance, power = 1, angle = 0 } = {}) {
  const kind = toyOf(toy), stuff = materialOf(material), wall = wallOf(count), wallX = wallStart(distance);
  const beta = lightSpeed(power), excess = excessOf(beta), energy = excess * kind.mass * C * C;
  const a = clampAngle(angle), dx = Math.cos(a), dy = Math.sin(a);
  const face = faceOf(kind), n = wall.count, cols = wall.cols;
  const home = (i) => [wallX + wall.spots[i * 2], wall.spots[i * 2 + 1]];
  /** The block at a place, or -1. */
  const blockAt = (x, y) => {
    const row = Math.floor(y / BLOCK);
    if (row < 0 || row >= wall.rows) return -1;
    const col = Math.floor((x - wallX) / BLOCK - (row % 2 && wall.rows > 1 ? BOND : 0));
    const i = row * cols + col;
    return col >= 0 && col < cols && i < n ? i : -1;
  };

  // ---- the way: a straight line (in forty billionths of a second a thing falls less than an atom is wide)
  const right = wallX + wall.width + STAGE.beyond, roof = roofOf(wall);
  let far = (right - SLING.x) / dx, why = "away";
  if (dy > 0) far = Math.min(far, (roof - SLING.y) / dy);
  if (dy < 0 && -SLING.y / dy < far) {
    far = -SLING.y / dy;
    why = "floor";
  }
  // where it could be in the wall: between its near face and its far one
  const near = (wallX - SLING.x) / dx, beyond = (wallX + wall.width - SLING.x) / dx;
  const legs = [], sources = [];
  let s = 0, t = 0, mass = kind.mass, g = excess, hit = null, out = null, stopped = false, last = -1, held = null, ahead = 0;
  const fine = BLOCK / 4, coarse = Math.max(0.5, near / 16);
  while (s < far - 1e-9 && !stopped) {
    const inWall = s >= near - 1e-9 && s < beyond;
    if (hit && !out && !inWall) out = { s, t }; // it has left the wall by its far side, or by its top
    const ds = Math.min(inWall ? fine : coarse, far - s, s < near ? near - s : Infinity);
    const x = SLING.x + dx * (s + ds / 2), y = SLING.y + dy * (s + ds / 2);
    const block = inWall ? blockAt(x, y) : -1;
    const b = betaOf(g);
    if (block >= 0 && !hit) hit = { s, t, x: SLING.x + dx * s, y: SLING.y + dy * s, floor: false };
    // what is in its way on this piece: a block's worth of the wall, or air, of which it catches a part
    const met = block >= 0 ? stuff.density * face * ds : AIR * face * ds * caught(b, mass / face);
    const after = sweep(mass, g, met);
    let heat = after.heat * C * C;
    mass += met;
    g = after.excess;
    if (block < 0) {
      // in the air: what the toy's speed takes along of the heat flies on with it
      const on = betaOf(g) * heat;
      ahead += on;
      heat -= on;
    } else {
      // in a block: what came along arrives here
      heat += ahead;
      ahead = 0;
      // Slower than anything the other sling throws, or all but spent: it is stopped there, and what it still had is set free too.
      if (betaOf(g) * C < FASTEST || g * mass < BLAST.spent * excess * kind.mass) {
        heat += g * mass * C * C;
        stopped = true;
        why = "stopped";
      }
    }
    legs.push({ s, t, ds, beta: b, heat, block });
    if (block !== last) held = null;
    if (heat > 0) {
      // the heat of several pieces in one block is one source, in the middle of what was crossed of it
      if (held) {
        held.x += ((x - held.x) * heat) / (held.energy + heat);
        held.y += ((y - held.y) * heat) / (held.energy + heat);
        held.energy += heat;
        held.span += ds;
      } else {
        sources.push({ x, y, t: t + ds / (2 * b * C), energy: heat, block, span: ds, speed: b * C });
        if (block >= 0) held = sources[sources.length - 1];
      }
    }
    last = block;
    t += ds / (b * C);
    s += ds;
  }
  // The floor stops whatever reaches it: all it still has is set free there.
  if (!stopped && why === "floor") {
    const left = g * mass * C * C + ahead;
    ahead = 0;
    if (!hit) hit = { s, t, x: SLING.x + dx * s, y: 0, floor: true };
    sources.push({ x: SLING.x + dx * s, y: 0.02, t, energy: left, block: -1, span: 0, speed: betaOf(g) * C });
    legs.push({ s, t, ds: 0, beta: betaOf(g), heat: left, block: -1 });
    g = 0;
  }
  const end = { s, t, x: SLING.x + dx * s, y: SLING.y + dy * s, why, beta: stopped ? 0 : betaOf(g), energy: stopped ? 0 : g * mass * C * C + ahead };
  out ??= hit ? { s, t } : null;

  // ---- what the blocks get of it. What stopped in a block that is still a block gave it its momentum, too: all it left the
  // sling with, for the air it caught on the way has that as well.
  const p = betaOf(excess) * (1 + excess) * kind.mass * C;
  const { fate, when, heat, kick, counts, fastest } = fireOn({ sources, count: n, placeOf: home, stuff, way: [dx, dy], more: (i) => (stopped && i === last ? [(p * dx) / stuff.mass, (p * dy) / stuff.mass] : null) });

  // ---- the fireball as one thing, for the picture: all the heat; its middle where the heat in the wall (or on the floor) is, or else
  // where all of it is; and it begins when the toy first meets something, or else when it leaves the sling
  let all = 0, solid = 0, cx = 0, cy = 0, wx = 0, wy = 0;
  for (const source of sources) {
    all += source.energy;
    cx += source.x * source.energy;
    cy += source.y * source.energy;
    if (source.block < 0 && !(hit?.floor && source === sources[sources.length - 1])) continue;
    solid += source.energy;
    wx += source.x * source.energy;
    wy += source.y * source.energy;
  }
  const blast = !all ? null : { x: solid ? wx / solid : cx / all, y: solid ? wy / solid : cy / all, t: hit ? hit.t : sources[0].t, energy: all, solid };

  return { toy: kind, material: stuff, wall, wallX, power, angle: a, beta, gamma: 1 + excess, energy, dx, dy, legs, hit, out, end, sources, fate, when, heat, kick, blast, counts, fastest, left: n - counts.plasma - counts.blown };
}

/** Where the toy is `t` seconds after the sling let it go: how far along its way (s), where (x, y), and how fast, as a part of light speed. At the end of its way it stays there. */
export function whereAt(shot, t) {
  const legs = shot.legs;
  let leg = legs[0];
  for (let i = 1; i < legs.length && legs[i].t <= t; i++) leg = legs[i];
  const s = t >= shot.end.t ? shot.end.s : Math.min(leg.s + leg.ds, leg.s + (t - leg.t) * leg.beta * C);
  return { s, x: SLING.x + shot.dx * s, y: SLING.y + shot.dy * s, beta: t >= shot.end.t ? shot.end.beta : leg.beta };
}

/**
 * The film of a shot: which moment (seconds after the sling let go) is shown at which second of
 * the film. Three parts.
 *
 *   flight    from the sling to where it first meets something (or to the end of its way), in
 *             `flight` seconds of film, at one even rate: so many million times slower
 *   through   on at that rate while it goes through the wall, for `through` seconds at most
 *             (what it does beyond the wall is not waited for)
 *   fireball  from there time is shown faster and faster, each second of film so many times as
 *             much time as the one before, until the fireball has reached every block it does
 *             anything to, or is spent: `fireball` seconds of film. Where it leaves no block
 *             on the stage, it is shown until it has grown past the sling as well.
 *
 * Returns { parts: [{ name, from, to, t0, t1 }], length, at(film) → t, rate(film) → seconds per second of film }.
 */
export function filmOf(shot, { flight = 3.4, through = 2, fireball = 3.6 } = {}) {
  const met = shot.hit ? shot.hit.t : shot.end.t;
  const rate = met / flight;
  const parts = [{ name: "flight", from: 0, to: flight, t0: 0, t1: met }];
  let film = flight, t = met;
  if (shot.out && shot.out.t > met) {
    // through the wall: at the flight's rate, or faster where that would take too long
    const long = Math.min(through, (shot.out.t - met) / rate);
    if (long > 0.02) {
      parts.push({ name: "through", from: film, to: film + long, t0: met, t1: shot.out.t });
      film += long;
      t = shot.out.t;
    }
  }
  if (shot.blast) {
    // until the fireball has got to the last block it does anything to; but no longer than it is one, and long enough to be seen at all
    let last = 0;
    for (let i = 0; i < shot.when.length; i++) if ((shot.fate[i] || Math.hypot(shot.kick[i * 2], shot.kick[i * 2 + 1]) > 0.02) && shot.when[i] > last) last = shot.when[i];
    const spent = shot.blast.t + spentAt(shot.blast.energy), least = t + 3 * rate;
    const all = shot.left ? 0 : shot.blast.t + reachTime(1.3 * (shot.wallX + shot.wall.width) + 8, shot.blast.energy);
    const t1 = Math.max(least, Math.min(Math.max(last * 1.15, t + reachTime(2.5, shot.blast.energy), all), Math.max(spent, least)));
    // a fireball that was spent before the toy had the wall behind it has been seen by now: a moment more, and that is all
    const long = spent > t ? fireball : Math.min(fireball, 0.8);
    parts.push({ name: "fireball", from: film, to: film + long, t0: t, t1 });
    film += long;
  }
  const origin = shot.blast ? Math.min(shot.blast.t, met) : met; // the fireball's time is counted from here
  const lag = rate * 0.12; // so that its first moments are not over in one picture
  const at = (f) => {
    const part = parts.find((p) => f < p.to) ?? parts[parts.length - 1];
    const u = clamp((f - part.from) / (part.to - part.from), 0, 1);
    if (part.name !== "fireball") return part.t0 + (part.t1 - part.t0) * u;
    const a = part.t0 - origin + lag, b = part.t1 - origin + lag;
    return origin - lag + a * (b / a) ** u;
  };
  return { parts, length: film, at, rate: (f) => (at(Math.min(film, f + 0.01)) - at(Math.max(0, f - 0.01))) / (Math.min(film, f + 0.01) - Math.max(0, f - 0.01)), part: (f) => (parts.find((p) => f < p.to) ?? parts[parts.length - 1]).name };
}

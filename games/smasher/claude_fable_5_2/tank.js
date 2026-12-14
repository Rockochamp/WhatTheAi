// Project Smasher — the tank robot: its measures, and the rules of its two weapons.
//
// One of the toys is not thrown. It is a tank that folds up into a robot, it stands where the sling
// stands otherwise, and it has two weapons: as a tank its cannon, as a robot a sound laser in each arm.
// This file says where its parts are and what its weapons do, without drawing and without the engine:
// sim.js does the physics with these numbers, tankmodel.js draws the thing, tanksound.js is what it
// sounds like.
import { BLOCK, SHELL, TANK_ROBOT, depthIn } from "./sim.js?v=7";
import { C, fireOn } from "./light.js?v=3";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * The tank as it stands in the hall. It is drawn after the toy and, like the other toys, far larger
 * than the toy is: its hull is 4 m long, a little over half of a real battle tank's, so that it is
 * something beside blocks of 20 cm, and as a robot it stands 7 m tall. `x` is where the middle of
 * its hull stands, in metres from the sling's fork (which is not there while the tank is); `scale` is
 * how many metres one unit of its drawing is (its hull is two units long, see tankmodel.js); `turn`
 * is how long it takes to fold up or down, in seconds.
 *
 * `gun` is the cannon, in units of the drawing from the middle of the hull on the floor: where it
 * turns up and down (x, y), how long it is from there to the muzzle, and how far it can be raised
 * and lowered (radians). `arm` is a robot's arm: where the two shoulders are once it stands (x, y,
 * and z to either side), how long an arm is to the hand that holds the laser, and how far it can
 * be raised and lowered.
 */
export const TANK = Object.freeze({
  x: TANK_ROBOT.place.x, // (sim.js has it too: there its hull is a box that blocks bounce off)
  scale: 2,
  turn: 1.8,
  gun: Object.freeze({ x: 0.42, y: 0.57, long: 0.94, low: -0.17, high: 1.25 }),
  arm: Object.freeze({ x: -0.74, y: 2.12, z: 0.43, long: 1.0, low: -0.7, high: 1.45 }),
});
/** Where the muzzle is for a cannon raised by `angle`, in metres: [x, y]. */
export const muzzleAt = (angle) => [TANK.x + TANK.scale * (TANK.gun.x + TANK.gun.long * Math.cos(angle)), TANK.scale * (TANK.gun.y + TANK.gun.long * Math.sin(angle))];
/** The elevation that points the cannon at (x, y): a straight line from where it turns, within what it can do. */
export const gunAngle = (x, y) => clamp(Math.atan2(y - TANK.scale * TANK.gun.y, x - (TANK.x + TANK.scale * TANK.gun.x)), TANK.gun.low, TANK.gun.high);
/** The middle between the robot's two shoulders, in metres: where its arms point from. */
export const SHOULDER = Object.freeze([TANK.x + TANK.scale * TANK.arm.x, TANK.scale * TANK.arm.y]);

/* ------------------------------------------------------------------ the cannon */

// The cannon fires a rod with a megaton in it (sim.js has the rod, and how it bores into the wall: SHELL).
//
// A megaton is what a million tonnes of TNT set free: 4.184 × 10¹⁵ joules. No explosive gets that into a
// thing two fingers thick. One thing could: antimatter. When antimatter meets as much ordinary matter, both
// are gone and all their mass is energy, E = m·c²: 90 thousand million million joules for every kilogram.
// So a megaton is 23.3 g of antimatter and 23.3 g of the rod itself. (In truth a part of that energy leaves
// as particles that go through everything, so it would take more.) Nobody can make that: all the antimatter
// ever made in laboratories is some billionths of a gram, and CERN reckons it could make a billionth of a
// gram a year if it did nothing else. It is the one made-up thing about this shot; what such an energy does
// when it is set free in the middle of a wall is the light-speed sling's fireball, by the same rules.

/** What a shot brings, in joules: the energy of the rod's motion, and that of its charge. And the antimatter that charge takes, in kilograms (as much ordinary matter goes with it). */
export const SHOT = Object.freeze({ motion: 0.5 * SHELL.mass * SHELL.speed ** 2, charge: SHELL.charge, all: 0.5 * SHELL.mass * SHELL.speed ** 2 + SHELL.charge, megatons: SHELL.charge / 4.184e15, antimatter: SHELL.charge / (2 * C * C) });
/** How long the cannon takes to be loaded, in seconds. */
export const RELOAD = 1.1;
/** How deep the rod goes into a wall of this material by Newton's rule, in metres, and how many times denser than it the rod is. */
export const boreOf = (material) => ({ depth: depthIn(material), denser: SHELL.density / material.density });
/**
 * The rod's charge has gone off at (x, y) in this smash: what becomes of every block that is still there,
 * by the fireball's rule (fireOn in light.js): fate, when, heat and kick per block, and counts. The engine
 * is told with smash.blast.
 */
export function megaton(smash, x, y) {
  const { place, out } = smash;
  return { x, y, energy: SHELL.charge, ...fireOn({ sources: [{ x, y, t: 0, energy: SHELL.charge, block: -1 }], count: smash.count, placeOf: (i) => [place[i * 3], place[i * 3 + 1]], skip: (i) => out[i] === 1, stuff: smash.material }) };
}

/* ------------------------------------------------------------- the sound lasers */

// A laser of sound is a real thing: physicists call it a saser, and have built ones the size of a
// grain that hum far above anything an ear can hear. The robot's two are made up. What is true about
// them is what they are made up from:
//
//   Sound in a solid thing is that thing being squeezed and pulled, wave after wave, and the louder
//   the sound, the harder the pull. Every material holds together only so well (its tensile strength).
//   A sound that pulls harder than that tears it, on the first wave: no shaking it for a while first.
//   How loud that is, is a matter of three numbers: the strength, the density, and how fast sound runs
//   in the stuff (tearsAt). Concrete, strong when it is squeezed and weak when it is pulled, gives
//   first, at 177 decibels; steel last, at 213. Doctors do it to kidney stones, from outside the body.
//   In air no sound can be louder than 194 decibels: there the troughs of the wave are empty space.
//   In a solid there is no such limit before the stuff itself gives.
//
//   And everything rings at a pitch of its own, as a glass does when it is tapped. For a block it is
//   the note whose half wave is as long as the block: the speed of sound in the stuff, over twice
//   20 cm. Sound runs fast in what is stiff and light, so steel rings highest, then wood, concrete,
//   gold, and styrofoam far below them all.
//
// So the beams carry sound of 220 decibels, more than anything here can hold: ten thousand million
// watts through every square metre, a large power station's worth through a beam half a metre wide.
// They go straight through the wall, and whatever they touch is no block any more but the note it
// rang with. What the game adds of its own: that a beam of light could carry such sound at all, and
// that the note is played four octaves lower so that it can be heard, which keeps the notes of the
// five materials as far apart as they really are. Which note of a scale a block gives by its place in
// the wall is music and no physics.

/** How stiff each material is, in pascals (Young's modulus): wood along its grain, concrete and styrofoam as they commonly are. */
export const STIFFNESS = Object.freeze({ styrofoam: 6e6, wood: 10e9, concrete: 30e9, steel: 200e9, gold: 79e9 });
/** How fast sound runs along a bar of a material, in metres a second. */
export const soundIn = (material) => Math.sqrt(STIFFNESS[material.id] / material.density);
/** The pitch a block of it rings at, in hertz. */
export const ringOf = (material) => soundIn(material) / (2 * BLOCK);
/** How hard each material can be pulled before it tears, in pascals (its tensile strength): wood along its grain, the others as they commonly are. */
export const TENSILE = Object.freeze({ styrofoam: 0.2e6, wood: 40e6, concrete: 3e6, steel: 400e6, gold: 120e6 });
/** The power a sound of so many decibels carries through every square metre, in watts (0 dB is a millionth of a millionth of a watt, and every 10 dB more is ten times as much). */
export const powerOf = (decibels) => 1e-12 * 10 ** (decibels / 10);
/**
 * How loud a sound has to be in a material to tear it, in decibels: so loud that the wave pulls as hard
 * as the stuff can be pulled. A wave whose pull is σ carries σ²/(2·ρ·c) watts through a square metre.
 */
export const tearsAt = (material) => 10 * Math.log10(TENSILE[material.id] ** 2 / (2 * material.density * soundIn(material)) / 1e-12);
/**
 * The lasers. `level` is how loud the sound in a beam is, in decibels; `wide` how wide the two of them are
 * together, in metres; `reach` how far they go. `octaves` is how many octaves lower than it rings a block
 * is heard. And no more than `most` blocks are turned into sound in one picture: the rest in the next.
 */
export const SASER = Object.freeze({ octaves: 4, reach: 90, wide: 0.5, level: 220, most: 160 });
/** The steps of the scale the wall is played in, in half tones: five to the octave, none of which sounds wrong with another. */
const SCALE = [0, 2, 4, 7, 9];
/**
 * The note a block gives when it turns into sound, in hertz: the material's own, four octaves down,
 * for a block at half the wall's height; lower ones lower and higher ones higher along the scale, an
 * octave either way from the floor to the top.
 */
export function noteOf(material, y, height) {
  const step = Math.round((clamp(y / Math.max(height, BLOCK), 0, 1.6) - 0.5) * 10);
  const octave = Math.floor(step / 5), degree = ((step % 5) + 5) % 5;
  return (ringOf(material) / 2 ** SASER.octaves) * 2 ** (octave + SCALE[degree] / 12);
}

/**
 * What the beams' middle line meets first: from (ox, oy) along the direction (dx, dy) of length 1, no
 * further than `reach` metres. `smash` is the smash whose blocks are in its way: where each is and how
 * it is turned (place), and which are gone (out). Returns { block, far }: the block (or -1: none, the
 * line ends at the floor or at its reach) and how far along the line that is.
 */
export function firstBlock(smash, ox, oy, dx, dy, reach = SASER.reach) {
  const { place, out, count } = smash, half = BLOCK / 2, round = half * Math.SQRT2;
  let far = dy < -1e-9 ? Math.min(reach, -oy / dy) : reach, block = -1;
  for (let i = 0; i < count; i++) {
    if (out[i]) continue;
    const rx = place[i * 3] - ox, ry = place[i * 3 + 1] - oy, along = rx * dx + ry * dy;
    if (along < -round || along - round > far || Math.abs(rx * dy - ry * dx) > round) continue;
    // the line as the block sees it: where it comes from and which way it goes, with the block lying square
    const c = Math.cos(place[i * 3 + 2]), s = Math.sin(place[i * 3 + 2]);
    const lx = -(c * rx + s * ry), ly = s * rx - c * ry, vx = c * dx + s * dy, vy = c * dy - s * dx;
    let enter = -Infinity, leave = Infinity;
    if (Math.abs(vx) < 1e-9) {
      if (Math.abs(lx) > half) continue;
    } else {
      const a = (-half - lx) / vx, b = (half - lx) / vx;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (Math.abs(vy) < 1e-9) {
      if (Math.abs(ly) > half) continue;
    } else {
      const a = (-half - ly) / vy, b = (half - ly) / vy;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (leave < 0 || enter > leave || enter >= far) continue;
    far = Math.max(enter, 0);
    block = i;
  }
  return { block, far };
}
/**
 * The beams are on: from (ox, oy) along the direction (dx, dy) of length 1 they go straight through
 * everything, to the floor or as far as `reach`, and every block they touch is turned into sound at once
 * (smash.vanish). A block is touched when its middle is no further from the beams' middle line than half
 * their width and a little of its own. The nearest go first, and no more than SASER.most in one call.
 * Returns the blocks that went, in that order, with where each was, how far the beams go, and whether
 * some they touch are left for the next call: { gone: [{ block, x, y }], far, more }.
 */
export function cut(smash, ox, oy, dx, dy, reach = SASER.reach) {
  const { place, out, count } = smash, within = SASER.wide / 2 + 0.35 * BLOCK;
  const far = dy < -1e-9 ? Math.min(reach, -oy / dy) : reach, met = [];
  for (let i = 0; i < count; i++) {
    if (out[i]) continue;
    const rx = place[i * 3] - ox, ry = place[i * 3 + 1] - oy, along = rx * dx + ry * dy;
    if (along < -BLOCK / 2 || along > far + BLOCK / 2 || Math.abs(rx * dy - ry * dx) > within) continue;
    met.push([along, i]);
  }
  met.sort((a, b) => a[0] - b[0]);
  const gone = [];
  for (const [, i] of met.slice(0, SASER.most)) {
    const x = place[i * 3], y = place[i * 3 + 1];
    if (smash.vanish(i)) gone.push({ block: i, x, y });
  }
  return { gone, far, more: met.length > SASER.most };
}

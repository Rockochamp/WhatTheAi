// Project Smasher — the tank robot: its measures, and the rules of its two weapons.
//
// One of the toys is not thrown. It is a tank that folds up into a robot, it stands where the sling
// stands otherwise, and it has two weapons: as a tank its cannon, as a robot a sound laser in each arm.
// This file says where its parts are and what its weapons do, without drawing and without the engine:
// sim.js does the physics with these numbers, tankmodel.js draws the thing, tanksound.js is what it
// sounds like.
import { BLOCK, SHELL, TANK_ROBOT } from "./sim.js?v=6";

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

/** What a shot brings: the energy of the shell's motion and that of its charge, in joules (sim.js has the shell). */
export const SHOT = Object.freeze({ motion: 0.5 * SHELL.mass * SHELL.speed ** 2, charge: SHELL.charge, all: 0.5 * SHELL.mass * SHELL.speed ** 2 + SHELL.charge });
/** How long the cannon takes to be loaded again, in seconds. */
export const RELOAD = 1.1;

/* ------------------------------------------------------------- the sound lasers */

// A laser of sound is a real thing: physicists call it a saser, and have built ones the size of a
// grain that hum far above anything an ear can hear. The robot's two are made up. What is true about
// them is what they are made up from:
//
//   Everything rings at a pitch of its own, as a glass does when it is tapped. For a block it is the
//   note whose half wave is as long as the block: the speed of sound in the stuff, over twice 20 cm.
//   Sound runs fast in what is stiff and light and slowly in what is soft or heavy (the root of its
//   stiffness over its density), so steel rings highest, then wood, concrete, gold, and styrofoam far
//   below them all.
//   Sound at exactly that pitch makes a thing shake more with every wave, until it gives: resonance.
//   A singer can break a glass that way.
//
// So each beam hums at the block's own pitch, the block shakes, and then it is no block any more but
// what it rang with. What the game adds of its own: how long that takes (`takes`), and that the note
// is played four octaves lower so that it can be heard, which keeps the notes of the five materials
// as far apart as they really are. Which note of a scale a block gives by its place in the wall is
// music and no physics.

/** How stiff each material is, in pascals (Young's modulus): wood along its grain, concrete and styrofoam as they commonly are. */
export const STIFFNESS = Object.freeze({ styrofoam: 6e6, wood: 10e9, concrete: 30e9, steel: 200e9, gold: 79e9 });
/** How fast sound runs along a bar of a material, in metres a second. */
export const soundIn = (material) => Math.sqrt(STIFFNESS[material.id] / material.density);
/** The pitch a block of it rings at, in hertz. */
export const ringOf = (material) => soundIn(material) / (2 * BLOCK);
/**
 * The lasers. `octaves` is how many octaves lower than it rings a block is heard; `reach` how far a
 * beam goes, in metres; `wide` how wide it is. `takes` is how long one beam needs for a block of
 * wood, in seconds: other blocks take longer the heavier they are (as the fourth root of how much
 * heavier: gold, forty times as heavy as wood, takes two and a half times as long), and two beams on
 * the same block need half the time.
 */
export const SASER = Object.freeze({ octaves: 4, reach: 90, wide: 0.06, takes: 0.024 });
/** How long one beam needs to take a block of this material apart, in seconds. */
export const takesFor = (material) => SASER.takes * (material.density / 480) ** 0.25;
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
 * What a beam meets first: from (ox, oy) along the direction (dx, dy) of length 1, no further than
 * `reach` metres. `smash` is the smash whose blocks are in its way: where each is and how it is
 * turned (place), and which are gone (out). Returns { block, far }: the block (or -1: none, the beam
 * ends at the floor or at its reach) and how far along the beam that is.
 */
export function firstBlock(smash, ox, oy, dx, dy, reach = SASER.reach) {
  const { place, out, count } = smash, half = BLOCK / 2 + SASER.wide / 2, round = half * Math.SQRT2;
  let far = dy < -1e-9 ? Math.min(reach, -oy / dy) : reach, block = -1;
  for (let i = 0; i < count; i++) {
    if (out[i]) continue;
    const rx = place[i * 3] - ox, ry = place[i * 3 + 1] - oy, along = rx * dx + ry * dy;
    if (along < -round || along - round > far || Math.abs(rx * dy - ry * dx) > round) continue;
    // the beam as the block sees it: where it comes from and which way it goes, with the block lying square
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
 * The beams cut for `seconds`. `dose` holds, for every block, how far it is on its way to being sound
 * (0 to 1): the block a beam meets first gets more of it, and one that has had it all is taken apart,
 * after which the beam goes on to the next. `beams` is how many are on the same line, one or two.
 * Returns the blocks that were taken apart, in the order they went, and where the beam ends now:
 * { gone: [{ block, x, y }], far, at } with `at` the block it is working on, or -1.
 */
export function cut(smash, dose, ox, oy, dx, dy, seconds, beams = 2, reach = SASER.reach) {
  const each = takesFor(smash.material) / beams, gone = [];
  let left = seconds, hit = firstBlock(smash, ox, oy, dx, dy, reach);
  // no more than a few dozen in one picture, however long that picture took
  for (let i = 0; i < 40 && hit.block >= 0 && left > 0; i++) {
    const needs = (1 - dose[hit.block]) * each;
    if (needs > left) {
      dose[hit.block] += left / each;
      break;
    }
    left -= needs;
    const b = hit.block;
    gone.push({ block: b, x: smash.place[b * 3], y: smash.place[b * 3 + 1] });
    dose[b] = 0;
    smash.vanish(b);
    hit = firstBlock(smash, ox, oy, dx, dy, reach);
  }
  return { gone, far: hit.far, at: hit.block };
}

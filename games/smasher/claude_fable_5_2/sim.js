// Project Smasher — Claude Fable 5.2 edition. The rules and the physics,
// without drawing: what a block weighs, how a wall is laid, how hard the sling
// throws, and one smash from the pull to the last block coming to rest.
//
// Everything is in SI units and to one scale: a block is a cube of 20 cm, a
// toy weighs what the table below says, gravity is 9.81 m/s², the air has a
// density of 1.2 kg/m³. The rigid bodies are Rapier's (lib/physics.bundle.js),
// stepped 120 times a second, and more often the faster things are; this file
// adds what the engine does not know: the sling, the drag of the air, which
// blocks it has to look at at all, and what counts as smashed.
// No DOM and no drawing, so the tests run the same smash in Node.
import RAPIER from "./lib/physics.bundle.js?v=1";
import { MEASURED } from "./toys.data.js?v=2";

/** Raised when the rules change in a way that makes old results incomparable. 2: the sling throws many times harder. 3: every toy up to the speed of sound, at the weight of the real thing, and every metre counts. 4: one pull from 1 km/h to ten times the speed of sound, and walls of up to 10,000 blocks. */
export const RULESET = 4;
/** The longest step of the physics, in seconds. See stepFor for the shorter ones. */
export const STEP = 1 / 120;
export const GRAVITY = 9.81;
/** Density of air, kg/m³, and the speed of sound in it, m/s: air at 20 °C. That is 1235 km/h, or Mach 1. */
export const AIR = 1.2;
export const SOUND = 343;
/** From five times the speed of sound on, a thing is called hypersonic: Mach 5, 6174 km/h. */
export const HYPERSONIC = 5 * SOUND;
/** The slowest and the fastest the sling throws, m/s: 1 km/h, and ten times the speed of sound (Mach 10, 12,348 km/h). */
export const SLOWEST = 1 / 3.6;
export const FASTEST = 10 * SOUND;
/** A block is a cube with this edge, in metres. */
export const BLOCK = 0.2;
/** Every second course of a wall is set over by this part of a block, so the courses hold each other. */
export const BOND = 0.4;
/** How many blocks a wall can have, and how many the page starts with. */
export const COUNT = { min: 1, max: 10000, start: 150 };
/** A block has been smashed once it lies further than this from where it stood. */
export const MOVED = BLOCK / 2;
/** No block is said to have gone further than this, in metres: a hundred kilometres. */
export const FURTHEST = 100000;
/**
 * No step lets anything near the wall travel further than this, in metres. Blocks that pass
 * through each other between two steps are the one thing a fast smash must not do, so a step is as
 * short as the fastest thing there needs it, down to SHORTEST seconds: a toy at the speed of sound
 * is stepped thousands of times a second on its way into the wall, and the blocks it sends off
 * faster than it came, more often still.
 */
export const TRAVEL = BLOCK / 4;
/**
 * How often the engine goes over the contacts in one step: `most` times in the longest step, and in a
 * shorter one as often as keeps each pass as short as those are, `least` times at least.
 */
export const PASSES = Object.freeze({ most: 8, least: 2 });
/**
 * How stiff two things touching are, as the frequency in hertz the engine springs them apart with,
 * in the longest step: there it lets a loose wall sixty courses high stand still. A shorter pass
 * holds a stiffer contact, by as much as it is shorter, and then blocks give far less under a hard blow.
 */
export const STIFF = 240;
/**
 * The stage: as far as there is anything to hit, or to see. It reaches from `behind` metres behind
 * the sling (or `back` metres before the wall's foot, if that is further) to `beyond` metres past
 * the wall's end, and up to a roof far above anything the picture shows (roofOf). Whatever leaves
 * it has nothing left in its way, so its flight is finished on paper, with the sums the engine
 * would have done, and it counts where it comes down. Up to `busy` metres above the wall's top a
 * thing is near enough to hit something: those are the ones a step has to be short enough for.
 */
export const STAGE = Object.freeze({ behind: 8, back: 12, beyond: 16, busy: 6 });
/** How high the stage's roof is over a wall, in metres: several times as high as the wall and what lies about it are wide. */
export const roofOf = (wall) => Math.max(60, 2.5 * (wall.width + 20));
/** How far the wall's foot stands from the sling, in metres: as near and as far as it can be put, and where it stands unless it is moved. */
export const DISTANCE = Object.freeze({ min: 4, max: 60, start: 12 });
/**
 * When a round is over. The blocks are looked at every `every` seconds: once none of them has
 * moved more than `still` metres between two looks for `quiet` seconds, and the toy is slower
 * than `slow` m/s (it can no longer knock anything over), everything has come to rest. A pile
 * that only trembles counts as resting, and nothing is waited for longer than `longest` seconds
 * after the throw.
 */
export const REST = Object.freeze({ every: 0.25, still: 0.012, quiet: 1, slow: 0.8, longest: 16 });

/**
 * The engine lets nothing be faster than `top` metres a second: its guard against things that fly
 * apart. Here things do fly faster, so for a throw that needs it the engine is given a slower clock
 * (clockFor): it is told that every second lasts so many times as long, and every speed, the pull
 * of gravity, the drag of the air and the stiffness of contacts are given to it to match. What
 * happens is the same; the engine only counts its time in another unit, in which nothing is too
 * fast for it. `near` is how near two things must be to count as touching, `sunk` how deep they may
 * sink into each other, in metres.
 */
export const ENGINE = Object.freeze({ top: 400, near: 0.02, sunk: 0.005 });
/** How many times slower the engine's clock runs for a throw at this speed: what the toy hits may leave at twice its speed. */
export const clockFor = (speed) => Math.max(1, Math.ceil((2.2 * speed) / ENGINE.top));
/** The shortest step there is, in seconds: what the fastest thing the engine lets fly needs. */
export const SHORTEST = TRAVEL / (ENGINE.top * clockFor(FASTEST));
/**
 * A block that nothing moves stands where it is, and is then not the engine's business: it is held
 * there and costs nothing. Before the throw that is every block. What lets them loose depends on
 * the toy that comes:
 *
 * A toy that could move the courses it is about to meet, from end to end, faster than `weak` m/s
 * if they took all it brings, shakes the whole wall: a blow runs through blocks that touch as
 * through a row of marbles, so from the moment such a toy is within reach every block is loose,
 * and stays loose for as long as the toy is that strong and that near.
 *
 * Otherwise a block is let loose as soon as anything that moves faster than `speed` m/s comes
 * within reach of it (reachOf): the blocks next to a thing that creeps, `least` blocks round one
 * that is faster than `brisk` m/s, one more for every doubling of that, `most` at most; and round
 * a brisk thing `above` courses up as well, because what stands on it is about to lose its
 * footing. That is further than a thing gets in a step and further than its blow is passed on at
 * any strength, so a block is loose before anything reaches it. What the blocks beyond would have
 * done is less than a millimetre: friction stops a block at `weak` m/s within that.
 *
 * A loose block that has lain still for `rest` seconds with nothing moving in reach stands again,
 * where it lies. A wall that has just been let loose sinks into itself by a few centimetres at the
 * top and sways as it does (the engine's contacts are springs, and the lowest carry the most):
 * for `settle` seconds after it was let loose, a block within `sunk` metres of its place, on blocks
 * that are in theirs, counts as lying still while it is slower than `sink` m/s; and so does, at any
 * time, a block that only sinks that slowly where it was let loose.
 *
 * So a wall of ten thousand that is only scratched is a matter of the blocks round the scratch,
 * and a heap that has come to rest does not keep the engine busy.
 */
export const LOOSE = Object.freeze({ speed: 0.02, brisk: 0.25, least: 2, most: 24, above: 3, weak: 0.1, rest: 0.3, settle: 1.2, sink: 0.25, sunk: 0.06 });
/** How many blocks around a thing of this speed are let loose. */
export const reachOf = (speed) => (speed > LOOSE.brisk ? clamp(Math.ceil(LOOSE.least + Math.log2(speed / LOOSE.brisk)), LOOSE.least, LOOSE.most) : 1);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** How long a step may be while the fastest thing near the wall has this speed, m/s. */
export const stepFor = (speed) => clamp(TRAVEL / Math.max(speed, 1e-6), SHORTEST, STEP);
/** How often the engine goes over a step of this length. */
export const passesFor = (dt) => clamp(Math.ceil((PASSES.most * dt) / STEP), PASSES.least, PASSES.most);
/**
 * One step of a flight with nothing in its way, taken as the engine takes it: in as many passes as
 * it goes over a step of this length, each with gravity and then the move; and when the step is
 * over, the drag of the air for all of it, as it was when the step began. `at` holds x, y and the
 * velocity, and is changed.
 */
function glide(at, dt, k, g) {
  const passes = passesFor(dt), h = dt / passes, slow = 1 / (1 + dt * k * Math.hypot(at[2], at[3]));
  for (let i = 0; i < passes; i++) {
    at[3] -= g * h;
    at[0] += at[2] * h;
    at[1] += at[3] * h;
  }
  at[2] *= slow;
  at[3] *= slow;
}

/**
 * What the blocks can be made of. `density` is the real one, in kg/m³, and
 * with a block's 8 litres gives its weight; `friction` and `bounce` are the
 * coefficients of friction and of restitution of two such blocks meeting.
 * `drag` says whether the air is worth computing for it (see dragOf).
 */
export const MATERIALS = [
  { id: "styrofoam", density: 25, friction: 0.5, bounce: 0.3 },
  { id: "wood", density: 480, friction: 0.45, bounce: 0.35 },
  { id: "concrete", density: 2400, friction: 0.65, bounce: 0.15 },
  { id: "steel", density: 7850, friction: 0.5, bounce: 0.4 },
  { id: "gold", density: 19300, friction: 0.45, bounce: 0.12 },
].map((m) => Object.freeze({ ...m, mass: m.density * BLOCK ** 3 }));
export const materialOf = (id) => MATERIALS.find((m) => m.id === id) ?? MATERIALS[1];

/**
 * The toys, lightest first. Their outlines and sizes are measured on the
 * photos (toys.data.js); what a photo cannot say is here:
 *   mass    in kilograms: what the real thing weighs, not the toy. A little
 *           alien as much as a twelve-year-old, a hero as a grown man in his
 *           armour, a racer as a Formula 1 car (768 kg at least in 2026, a
 *           good hundred more with its fuel), the truck as a monster truck
 *           (4.5 to 5.4 t). They are drawn at toy size beside blocks of
 *           20 cm; to a wall it is the weight that matters. The mosquito is
 *           the other way round: drawn as large as the toys, and a gram,
 *           which is a fat one (a real yellow fever mosquito weighs one to
 *           two thousandths of that).
 *   air     the area it shows the air, in m², where its outline does not say
 *           that: the air takes the mosquito at the size of a real one that
 *           weighs a gram, a square centimetre
 *   volume  and how much room it takes up, in m³, for the same reason: a
 *           cubic centimetre, as much as a gram of water
 *   bounce  coefficient of restitution
 *   lead    which way the toy points on the sling, as an angle added to the
 *           throw's direction (the cars go nose first, the hero head first);
 *           null for a toy that stays upright whichever way it is thrown
 *   deep    how far its relief stands out, in metres (drawing only)
 *   weapons, shell  the tank's alone: see below
 */
/**
 * What the tank's cannon fires: a rod that bores into the wall, and in it a charge that no shell has.
 *
 * The rod is a real one's. What a battle tank fires at armour is no shell that bursts but a long, thin
 * rod of very heavy metal, and nothing else: it goes through by its speed and its weight alone. One of
 * them (its maker's figures for the round called M829A3) weighs 10 kg, is 924 mm long and leaves the
 * muzzle at 1,552.5 m/s, four and a half times as fast as sound. That one is of uranium; others are of
 * tungsten, as this one is: 19.25 g to the cubic centimetre, as heavy as gold. So it is 2.7 cm thick.
 *
 * How deep such a rod goes is the oldest rule of thumb there is for it, Newton's: until it has pushed
 * as much stuff out of its way as it weighs itself. That is its own length, times how many times
 * denser it is than what it goes into (depthIn): 37 m of wood, 7.4 m of concrete, 2.3 m of steel, and
 * of gold, which is as dense as it is, just its own length. (A rule of thumb: a hard thing wears the rod
 * away as well, and it gets less far.) It is not the engine's body: nothing the engine could do with a
 * thing that goes through others. Its nose goes along a straight line (in the few hundredths of a second
 * it is on its way it falls less than a finger is wide), every block the nose gets into is no block any
 * more, and the more of the wall it has behind it the slower it is, as a thing is that brakes evenly to a
 * stop at that depth.
 *
 * Its charge, `charge`, is a megaton: what a million tonnes of TNT set free, 4.184 × 10¹⁵ joules. No
 * explosive does that in a thing of this size; the one thing that could is antimatter (tank.js says how
 * much). It goes off in the middle of the rod's way through the wall, where its fuse is set to, or where
 * the rod has stopped before it got there, or on the floor. What that does to the blocks is what the light-speed
 * sling's fireball does (light.js), and is worked out by its rules: the engine is told (blast).
 *
 * The rest is what a toy has, so that the engine can be built round it as round a toy: it is never used.
 */
export const SHELL = Object.freeze({
  id: "shell", mass: 10, speed: 1552.5, long: 0.924, density: 19250, charge: 4.184e15,
  bounce: 0.05, friction: 0.5, lead: 0, deep: 0.027,
  size: [0.924, 0.027], hull: [[-0.462, -0.0135], [0.4, -0.0135], [0.462, 0], [0.4, 0.0135], [-0.462, 0.0135]], middle: [0, 0],
  hullArea: 0.0245, air: Math.PI * 0.0135 ** 2, volume: 10 / 19250,
});
/** How deep the tank's rod goes into a material before it has stopped, in metres: its length times how many times denser it is (Newton's rule of thumb). */
export const depthIn = (material, rod = SHELL) => (rod.long * rod.density) / material.density;
export const TOYS = [
  { id: "mosquito", mass: 0.001, bounce: 0.3, friction: 0.4, lead: 0, deep: 0.16, air: 1e-4, volume: 1e-6 },
  { id: "alien", mass: 40, bounce: 0.55, friction: 0.6, lead: null, deep: 0.24 },
  { id: "hero", mass: 100, bounce: 0.2, friction: 0.5, lead: -Math.PI / 2, deep: 0.2 },
  { id: "blue", mass: 800, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "teal", mass: 900, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "dragon", mass: 5000, bounce: 0.15, friction: 0.5, lead: 0, deep: 0.27 },
].map((t) => Object.freeze({ ...t, ...MEASURED[t.id] }));
/**
 * The tank robot. It is not a toy for the sling: it is not thrown (`weapons` says so) but stands where the sling
 * stands, at `place` (the middle of its hull, how long that is and how high, in metres: a box that blocks bounce
 * off), and has two weapons (tank.js). Its weight is a real battle tank's, about 60 t; what flies is its `shell`.
 * It is no photo but a model (tankmodel.js), so its picture is one of that model, and it has no outline.
 */
export const TANK_ROBOT = Object.freeze({ id: "tank", mass: 60000, bounce: 0, friction: 0.6, lead: 0, deep: 0, weapons: true, shell: SHELL, place: Object.freeze({ x: -2.7, long: 4, high: 1 }), image: "art/tank.webp", pixels: [640, 308], size: [5.4, 1.7] });
/** All there is to choose from: the toys for the sling, and the tank robot. */
export const CHOICES = Object.freeze([...TOYS, TANK_ROBOT]);
export const toyOf = (id) => CHOICES.find((t) => t.id === id) ?? TOYS.find((t) => t.id === "blue");

/**
 * The sling. It is the one thing here that no workshop could build: with it
 * a longer pull is not so many newtons more, it is so many times as fast.
 * The shortest pull that still throws (`least`, as a part of the full one)
 * lets a toy go at 1 km/h, the full one (`pull` metres) at ten times the
 * speed of sound, and every equal length of pull between them multiplies the
 * speed by the same number: a little under a quarter of the way is ten times
 * as fast. So the first half is for a careful hand, 1, 10 and 100 km/h, and
 * the last tenth is faster than anything with wings. It is the same for
 * every toy: how far it is pulled says how fast, which toy says how heavy,
 * and the two can be tried apart.
 */
export const SLING = Object.freeze({ x: 0, y: 1.9, pull: 2.4, least: 0.1, low: -0.3, high: 1.45 });
/** The hall's floor. */
export const FLOOR = Object.freeze({ friction: 0.6, bounce: 0.1 });

/** Speed a toy leaves the sling with, in m/s, for a pull given as a part of the full one: the same for every toy. */
export const launchSpeed = (toy, power) => SLOWEST * (FASTEST / SLOWEST) ** clamp((power - SLING.least) / (1 - SLING.least), 0, 1);
/** The other way round: the pull, as a part of the full one, that throws at this speed. */
export const pullFor = (speed) => SLING.least + (1 - SLING.least) * clamp(Math.log(Math.max(speed, SLOWEST) / SLOWEST) / Math.log(FASTEST / SLOWEST), 0, 1);
/** The energy of motion the toy leaves with, in joules: half its mass times the square of its speed. */
export const energyOf = (toy, power) => 0.5 * toy.mass * launchSpeed(toy, power) ** 2;
/** How long the sling takes to throw, in seconds. It pushes evenly from where it was let go to the fork: twice that length over the speed the toy leaves with. */
export const strokeTime = (toy, power) => (2 * clamp(power, SLING.least, 1) * SLING.pull) / launchSpeed(toy, power);
/** How much of the pull is left when this part (0 to 1) of the stroke's time is over: an even push covers ground with the square of the time. */
export const strokeLeft = (part) => 1 - clamp(part, 0, 1) ** 2;
/**
 * The drag of the air on a body, as the factor k in a = k·v² (1/m): half the
 * air's density times a drag coefficient of 1.05 (a cube, a blunt toy) times
 * the area it shows, over its mass.
 */
export const dragOf = (mass, area) => (0.5 * AIR * 1.05 * area) / mass;
/** The area a toy shows the air, in m²: it flies edge on about as often as flat, so half of what its outline encloses, unless the toy says otherwise. */
export const faceOf = (toy) => toy.air ?? toy.hullArea * 0.5;
const toyDrag = (toy) => dragOf(toy.mass, faceOf(toy));
/** How dense a toy is, kg/m³: its weight over the room its relief takes up, unless the toy says how much that is. */
const toyDensity = (toy) => toy.mass / (toy.volume ?? toy.hullArea * toy.deep);
/** How much of its weight the air carries: nothing worth mentioning, except for styrofoam. */
const lift = (density) => 1 - AIR / density;

/**
 * A wall of `count` blocks: as many columns as make it a little wider than
 * high, laid course by course from the left, every second course set over by
 * BOND. `spots` holds the middle of each block (x, y), measured from the
 * wall's left foot, in the order they are laid.
 */
export function wallOf(count) {
  const n = clamp(Math.round(Number(count) || 0), COUNT.min, COUNT.max);
  const cols = Math.max(1, Math.round(Math.sqrt(n * 1.3)));
  const rows = Math.ceil(n / cols);
  const shift = rows > 1 ? BOND : 0;
  const spots = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    spots[i * 2] = ((i % cols) + 0.5 + (row % 2 ? shift : 0)) * BLOCK;
    spots[i * 2 + 1] = (row + 0.5) * BLOCK;
  }
  return { count: n, cols, rows, width: (Math.min(cols, n) + shift) * BLOCK, height: rows * BLOCK, spots };
}
/** Where the wall's left foot stands for a distance that was asked for: no nearer and no further than the sling can do anything with. */
export const wallStart = (distance = DISTANCE.start) => clamp(Number(distance) || DISTANCE.start, DISTANCE.min, DISTANCE.max);

/** The direction of a throw with this elevation. */
const heading = (angle) => ({ x: Math.cos(angle), y: Math.sin(angle) });
/** A throw's elevation, kept between the sling's lowest and highest. */
export const clampAngle = (angle) => clamp(angle, SLING.low, SLING.high);
/** How far a toy needs its middle above the floor so that no part of it is under it, at an angle. */
function clearance(toy, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  let low = 0;
  for (const [x, y] of toy.hull) low = Math.min(low, x * s + y * c);
  return -low;
}
/** The angle a toy lies at on the sling for a throw of this elevation. */
export const poseOf = (toy, angle) => (toy.lead === null ? 0 : angle + toy.lead);
/**
 * A pull the sling allows: its elevation within the sling's range and its
 * length short enough that the toy stays above the floor. Returns
 * { power, angle, x, y }: the pouch's place for it.
 */
export function pullOf(toy, power, angle) {
  const a = clampAngle(angle);
  const dir = heading(a);
  let p = clamp(power, 0, 1);
  const floor = clearance(toy, poseOf(toy, a)) + 0.03;
  if (dir.y > 0) p = Math.min(p, Math.max(0, (SLING.y - floor) / (dir.y * SLING.pull)));
  return { power: p, angle: a, x: SLING.x - dir.x * p * SLING.pull, y: SLING.y - dir.y * p * SLING.pull };
}

/**
 * Where a throw goes while nothing is in its way: points [x, y] every
 * `every` seconds (with 0, one for every step), under gravity and the drag
 * of the air, until the floor, `seconds` or `reach` metres from the sling,
 * and the point where it ends. The same sums as the engine does, in the same
 * steps, so the dots are where the toy will be.
 */
export function flightPath(toy, power, angle, { seconds = 2.5, every = 0.05, reach = Infinity } = {}) {
  const dir = heading(clampAngle(angle));
  const speed = launchSpeed(toy, power);
  const k = toyDrag(toy), g = GRAVITY * lift(toyDensity(toy));
  const at = [SLING.x, SLING.y, dir.x * speed, dir.y * speed];
  const points = [[at[0], at[1]]];
  // steps as long as the engine takes them at this speed, a point whenever `every` seconds are over, and one where it ends
  let kept = true;
  for (let t = 0, due = every; t < seconds && at[1] > 0 && at[0] <= reach; ) {
    const dt = stepFor(Math.hypot(at[2], at[3]));
    glide(at, dt, k, g);
    t += dt;
    kept = t >= due - 1e-9;
    if (kept) {
      points.push([at[0], at[1]]);
      due += every;
    }
  }
  if (!kept) points.push([at[0], at[1]]);
  return points;
}

/**
 * Where a thing that flies at (x, y) with the velocity (vx, vy) comes down when nothing is in its
 * way: the engine's sums again, to the floor. `k` is its drag, `g` the gravity it feels and `low`
 * how high its middle is when it touches the floor.
 */
export function comesDown(x, y, vx, vy, k, g, low = 0) {
  const at = [x, y, vx, vy];
  for (let i = 0; i < 24000 && (at[1] > low || at[3] > 0); i++) glide(at, STEP, k, g);
  return [at[0], Math.max(at[1], low)];
}

/**
 * A throw that meets a point: the elevation for this power whose path passes
 * (x, y), the flatter of the two there may be. Null when the power does not
 * reach that far.
 */
export function aimAt(toy, x, y, power = 1) {
  const miss = (angle) => {
    // how far above (+) or below (−) the point the path passes it
    const path = flightPath(toy, power, angle, { seconds: 6, every: STEP, reach: x });
    for (let i = 1; i < path.length; i++) {
      if (path[i][0] >= x) {
        const [ax, ay] = path[i - 1], [bx, by] = path[i];
        return ay + ((by - ay) * (x - ax)) / (bx - ax || 1) - y;
      }
    }
    return -Infinity;
  };
  let best = null;
  const steps = 60;
  for (let i = 0; i < steps; i++) {
    const a = SLING.low + ((SLING.high - SLING.low) * i) / steps, b = SLING.low + ((SLING.high - SLING.low) * (i + 1)) / steps;
    const fa = miss(a), fb = miss(b);
    if (fa <= 0 && fb > 0) {
      let lo = a, hi = b;
      for (let k = 0; k < 18; k++) {
        const mid = (lo + hi) / 2;
        if (miss(mid) > 0) hi = mid;
        else lo = mid;
      }
      best = (lo + hi) / 2;
      break;
    }
  }
  return best;
}

/**
 * What a smash is worth. Every block that ends up more than half a block
 * from where it stood scores its weight in kilograms times the metres it was
 * moved: a kilogram carried a metre is a point. A block that flew off the
 * stage counts to where it came down.
 * `home` and `now` hold x, y per block.
 */
export function tally(material, home, now) {
  let points = 0, smashed = 0, far = 0;
  for (let i = 0; i < home.length; i += 2) {
    const d = Math.min(FURTHEST, Math.hypot(now[i] - home[i], now[i + 1] - home[i + 1]));
    if (!(d > MOVED)) continue; // also leaves out a block whose place is not a number
    smashed++;
    far = Math.max(far, d);
    points += material.mass * d;
  }
  return { score: Math.round(points), smashed, far };
}
/** The most this many blocks can score when none of them went further than `far` metres. */
export const mostPoints = (material, count, far = FURTHEST) => Math.ceil(material.mass * clamp(far, 0, FURTHEST) * clamp(count, COUNT.min, COUNT.max));
/** The most any smash can score: the largest wall, of gold, each block as far as a block is ever said to have gone. */
export const MAX_SCORE = Math.max(...MATERIALS.map((m) => mostPoints(m, COUNT.max)));

let loading = null;
/** The engine has to be fetched and compiled once before the first smash. */
export const loadPhysics = () => (loading ??= RAPIER.init());

/**
 * One smash: a wall, a toy on the sling, and everything that happens to them.
 *
 *   const smash = new Smash({ toy: "hero", material: "wood", count: 150 });
 *   smash.aim(0.9, 0.3);          // how far the sling is pulled (0..1) and the throw's elevation
 *   smash.release();              // lets go
 *   smash.advance(1 / 60);        // as often as there are frames; or step() by step
 *   smash.done                    // true once everything has come to rest
 *   smash.result()                // what it was worth
 *
 * With `held: false` every block is the engine's from the start and none ever
 * stands again (LOOSE): many times the work for the same smash, there to
 * compare with.
 *
 * A tank is not thrown: it fires (`fire`), as often as is asked of it, and its sound lasers take
 * blocks apart (`vanish`). Its wall is never "done": when everything has come to rest the phase is
 * "aim" again, until the next shot or cut.
 *
 * `phase` is "aim", "stroke" (the sling is throwing), "fly" or "done".
 * `place` holds x, y and angle of every block, `before` the same one step
 * earlier (to draw between two steps), `toy` and `toyBefore` those of the
 * toy. A step is `dt` seconds long, and the next will be `next`: shorter the
 * faster things are (stepFor). `out` marks the blocks that have flown off the
 * stage (STAGE); their place is where they came down. `drain()` gives what
 * happened since it was last asked: the throw, the toy meeting something,
 * blocks knocking into each other.
 */
export class Smash {
  constructor({ toy = "blue", material = "wood", count = COUNT.start, distance = DISTANCE.start, held = true } = {}) {
    this.held = held;
    this.kind = toyOf(toy); // what was chosen,
    this.toyKind = this.kind.shell ?? this.kind; // and what flies: a tank stays where it is and fires its rod
    this.armed = !!this.kind.weapons;
    this.shots = 0; // how often a tank has fired,
    this.sung = 0; // how many blocks its lasers have turned into sound,
    this.bored = 0; // how many its rod has gone through,
    this.rod = null; // the rod while it is on its way: where its nose is, which way and how fast it goes, how much of the wall it has behind it
    this.burst = null; // and where and when its charge went off
    this.material = materialOf(material);
    this.wall = wallOf(count);
    this.wallX = wallStart(distance);
    this.count = this.wall.count;
    this.phase = "aim";
    this.time = 0;
    this.thrownAt = null;
    this.impact = null; // the first time the toy met a block: { time, speed, energy, x, y }
    this.spare = 0;
    this.quiet = 0;
    this.looked = 0;
    this.events = [];
    this.dt = STEP; // how long the last step was, in seconds
    this.steps = 0;
    this.busiest = 0; // the fastest thing that is near enough to the wall to hit something, m/s, after the last step
    this.clock = 1; // how many times slower the engine's clock runs than the world's (clockFor): set when the toy is let go
    this.awake = 0;
    this.left = 0; // how many blocks have left the stage
    this.toyOut = false;

    const world = (this.world = new RAPIER.World({ x: 0, y: -GRAVITY }));
    world.timestep = STEP;
    // Eight passes over stiff contacts: with fewer, or softer ones, a wall thirty courses high sags and sways by itself.
    world.integrationParameters.numSolverIterations = PASSES.most;
    world.integrationParameters.contact_natural_frequency = STIFF;
    world.integrationParameters.normalizedPredictionDistance = ENGINE.near;
    world.integrationParameters.normalizedAllowedLinearError = ENGINE.sunk;
    this.queue = new RAPIER.EventQueue(true);

    const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -2));
    this.ground = world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 2).setFriction(FLOOR.friction).setRestitution(FLOOR.bounce), ground);
    // A tank is not thrown and nothing shifts it, but it is in the way of what comes back at it: its hull, as a box that stands.
    if (this.kind.place) {
      const { x, long, high } = this.kind.place;
      world.createCollider(RAPIER.ColliderDesc.cuboid(long / 2, high / 2).setFriction(this.kind.friction).setRestitution(0.1), world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, high / 2)));
    }

    const n = this.count, m = this.material;
    this.home = new Float32Array(n * 2);
    this.place = new Float32Array(n * 3);
    this.before = new Float32Array(n * 3);
    this.velocity = new Float32Array(n * 2);
    this.slowed = new Float32Array(n); // the damping each block was last given, for the air
    this.out = new Uint8Array(n); // 1 for a block that has left the stage
    this.lies = new Float32Array(n * 2); // and where it came down: what it counts with
    this.bodies = new Array(n);
    this.blockDrag = dragOf(m.mass, BLOCK * BLOCK);
    this.airy = this.blockDrag > 0.004; // only where the air takes more than a hundredth of a g at 5 m/s is it worth a call per block
    for (let i = 0; i < n; i++) {
      const x = this.wallX + this.wall.spots[i * 2], y = this.wall.spots[i * 2 + 1];
      this.home[i * 2] = this.place[i * 3] = x;
      this.home[i * 2 + 1] = this.place[i * 3 + 1] = y;
      // A block stands (LOOSE) until it is let loose, and then it is never put to sleep by the engine's own rule, which counts in the engine's seconds.
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setGravityScale(lift(m.density)).setCanSleep(false).setUserData(i));
      world.createCollider(RAPIER.ColliderDesc.cuboid(BLOCK / 2, BLOCK / 2).setMass(m.mass).setFriction(m.friction).setRestitution(m.bounce), body);
      this.bodies[i] = body;
    }
    this.before.set(this.place);
    this.seen = this.spots(); // where the blocks were when they were last looked at, to tell when they have come to rest
    // Which blocks stand (LOOSE), how long each loose one has lain still, and the stage as a grid of
    // squares one block wide, in which every step marks what moves and how far round it blocks are let loose.
    this.stands = new Uint8Array(n).fill(1);
    this.standing = n;
    this.calm = new Float32Array(n);
    this.stood = Float32Array.from(this.home); // where each block stood when it was last let loose,
    this.since = new Float64Array(n); // and when that was
    const left = Math.min(this.wallX - STAGE.back, -STAGE.behind), right = this.wallX + this.wall.width + STAGE.beyond;
    const cols = Math.ceil((right - left) / BLOCK), rows = this.wall.rows + 10;
    this.grid = { left, cols, rows, stir: new Uint8Array(cols * rows), x0: cols, x1: -1, y0: rows, y1: -1, most: 0 };
    // The standing blocks of each square: the square each is in, the first of every square, and for each block the next in its square.
    this.square = new Int32Array(n);
    this.first = new Int32Array(cols * rows).fill(-1);
    this.chain = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) this.#enter(i, this.home[i * 2], this.home[i * 2 + 1]);
    this.settled = []; // loose blocks that have lain still long enough to stand again
    // The one or two blocks each block of the wall is laid on (-1: none, or the floor).
    this.under = new Int32Array(n * 2).fill(-1);
    for (let i = this.wall.cols; i < n; i++) {
      const row = Math.floor(i / this.wall.cols), col = i % this.wall.cols, below = (row - 1) * this.wall.cols;
      if (row % 2) {
        this.under[i * 2] = below + col;
        if (col + 1 < this.wall.cols) this.under[i * 2 + 1] = below + col + 1;
      } else {
        if (col > 0) this.under[i * 2] = below + col - 1;
        this.under[i * 2 + 1] = below + col;
      }
    }
    if (!held) for (let i = 0; i < n; i++) this.#loosen(i);

    // The toy waits on the sling, held, until it is let go.
    const t = this.toyKind;
    this.toyDrag = toyDrag(t);
    this.toyWide = Math.ceil(Math.max(...t.hull.map(([x, y]) => Math.hypot(x, y))) / BLOCK); // how many blocks its outline reaches from its middle
    // What the courses it can meet at once weigh, from end to end; whether it is shaking the whole wall now (LOOSE), and whether it ever has.
    this.courses = Math.min(this.wall.rows, 2 * this.toyWide + 1) * Math.min(this.wall.cols, n) * m.mass;
    this.strong = false;
    this.shaken = false;
    this.shake = 0; // how many blocks round such a toy are loose by now
    this.grow = Math.ceil(Math.max(this.wall.cols, this.wall.rows) / 20);
    this.pull = pullOf(t, 0.75, 0.35);
    this.toy = new Float32Array([this.pull.x, this.pull.y, poseOf(t, this.pull.angle)]);
    this.toyBefore = new Float32Array(this.toy);
    this.toyVelocity = this.toyWas = { x: 0, y: 0 };
    this.toyBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(this.toy[0], this.toy[1]).setRotation(this.toy[2]).setCcdEnabled(true).setCanSleep(false).setUserData(-1));
    const shape = RAPIER.ColliderDesc.convexHull(new Float32Array(t.hull.flat())) ?? RAPIER.ColliderDesc.ball(Math.min(...t.size) / 2);
    this.toyCollider = world.createCollider(shape.setMass(t.mass).setFriction(t.friction).setRestitution(t.bounce).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), this.toyBody);
    this.toyBody.setGravityScale(lift(toyDensity(t)), false);
    if (this.armed) {
      // A tank throws nothing. What it fires is not the engine's (SHELL), and what its lasers leave only falls.
      this.toyBody.setEnabled(false);
      this.toyOut = true;
    }
  }

  /** Pulls the sling: `power` is the pull as a part of the full one, `angle` the elevation of the throw. Returns the pull the sling allows. */
  aim(power, angle) {
    if (this.phase !== "aim" || this.armed) return this.pull;
    this.pull = pullOf(this.toyKind, power, angle);
    this.toy[0] = this.pull.x;
    this.toy[1] = this.pull.y;
    this.toy[2] = poseOf(this.toyKind, this.pull.angle);
    this.toyBefore.set(this.toy);
    this.toyBody.setTranslation({ x: this.toy[0], y: this.toy[1] }, false);
    this.toyBody.setRotation(this.toy[2], false);
    return this.pull;
  }
  /** The speed the toy would leave with now, m/s. */
  get speed() {
    return launchSpeed(this.toyKind, this.pull.power);
  }
  /** Lets go. False when the sling is hardly pulled: that is not a throw. */
  release() {
    if (this.phase !== "aim" || this.armed || this.pull.power < SLING.least) return false;
    this.phase = "stroke";
    this.strokeAt = this.time;
    this.events.push({ type: "release", power: this.pull.power });
    return true;
  }

  /**
   * What a shot with the light-speed sling leaves of the wall (light.js) becomes the engine's. Such a
   * shot is over before a block can move, so there is nothing for the engine to do until then; the
   * toy is no more by that time, and neither are the blocks whose `fate` is not 0 (1: turned to
   * plasma where they stood, 2: blown off the stage). Every other block gets the velocity the blast
   * gave it (`kick`: vx, vy per block, m/s), and from here on the smash runs as any other does.
   * `speed` and `energy` are what the toy left the sling with, (x, y) where the heat was set free.
   * False when the sling has let go before.
   */
  blast({ fate, kick, speed, energy, x, y, power = 1, angle = 0 }) {
    if (this.phase !== "aim" && !(this.burst && !this.burst.spent)) return false; // (a tank's charge may go off while blocks are still falling: once)
    if (this.burst) this.burst.spent = true;
    const n = this.count, k = this.blockDrag;
    let fastest = 0;
    for (let i = 0; i < n; i++) if (!fate[i] && !this.out[i]) fastest = Math.max(fastest, Math.hypot(kick[i * 2], kick[i * 2 + 1]));
    const clock = (this.clock = clockFor(fastest));
    this.world.gravity = { x: 0, y: -GRAVITY / (clock * clock) };
    this.toyBody.setEnabled(false);
    this.toyOut = true;
    this.toyVelocity = this.toyWas = { x: 0, y: 0 };
    for (let i = 0; i < n; i++) {
      const vx = kick[i * 2], vy = kick[i * 2 + 1], v = Math.hypot(vx, vy);
      if (this.out[i] || (!fate[i] && v <= LOOSE.speed)) continue; // (what a tank's lasers or its rod took before is not there)
      this.#loosen(i);
      const body = this.bodies[i];
      if (fate[i]) {
        // It counts where it stood if it is plasma, and if it was blown away, about where the air lets a thing of its
        // weight get to in a few seconds. Either way it is not on the stage any more.
        const far = fate[i] === 2 ? Math.log(1 + 3 * k * v) / k : 0;
        this.lies[i * 2] = this.home[i * 2] + (far * vx) / (v || 1);
        this.lies[i * 2 + 1] = fate[i] === 2 ? BLOCK / 2 : this.home[i * 2 + 1];
        this.place[i * 3 + 1] = 1e6;
        this.out[i] = 1;
        this.left++;
        body.setEnabled(false);
        continue;
      }
      body.setLinvel({ x: vx / clock, y: vy / clock }, true);
      // a blast does not push a block through its middle: it leaves turning, this way or that
      body.setAngvel((clamp((v / BLOCK) * 0.5, 0, 40) * (((Math.imul(i + 1, 2654435761) >>> 0) / 4294967296) * 2 - 1)) / clock, true);
      this.velocity[i * 2] = vx;
      this.velocity[i * 2 + 1] = vy;
    }
    this.before.set(this.place);
    this.phase = "fly";
    this.thrownAt = this.time;
    this.thrown = { speed, angle, power, energy };
    this.impact = { time: 0, speed, energy, x, y };
    this.busiest = fastest;
    this.events.push({ type: "blast", energy, x, y });
    return true;
  }

  /** Something is about to move on a tank's stage: the engine has work again. */
  #rouse() {
    if (this.phase === "fly") return;
    this.phase = "fly";
    this.quiet = 0;
    this.looked = this.time;
    this.thrownAt ??= this.time;
  }
  /**
   * The tank fires: its rod leaves the muzzle at (x, y) with this elevation. False for anything that is not a
   * tank, while a rod is on its way, and once one has gone off: after a megaton there is nothing to fire at.
   */
  fire(x, y, angle) {
    if (!this.armed || this.rod || this.burst) return false;
    const t = this.toyKind, dir = heading(angle);
    this.#rouse();
    // Its fuse is set to the middle of its way through the wall as the wall was built: for a level shot the middle of the
    // wall's width, for a steep one that leaves by the top, half of what it has of the wall. (A shot that would miss the
    // wall goes off over the middle of its width.)
    const near = this.wallX, wide = this.wall.width, high = this.wall.height;
    let enter = dir.x > 1e-9 ? (near - x) / dir.x : 0, leave = dir.x > 1e-9 ? (near + wide - x) / dir.x : Infinity;
    if (dir.y > 1e-9) leave = Math.min(leave, (high - y) / dir.y);
    else if (dir.y < -1e-9) {
      enter = Math.max(enter, (high - y) / dir.y);
      leave = Math.min(leave, -y / dir.y);
    } else if (y > high) leave = -1;
    const fuse = leave > enter && Number.isFinite(leave) ? (Math.max(enter, 0) + leave) / 2 : dir.x > 1e-9 ? (near + wide / 2 - x) / dir.x : Infinity;
    this.rod = { x, y, dx: dir.x, dy: dir.y, angle, speed: t.speed, gone: 0, deep: 0, left: 0, depth: depthIn(this.material, t), fuse };
    this.toy.set([x, y, angle]);
    this.toyBefore.set(this.toy);
    this.toyVelocity = this.toyWas = { x: dir.x * t.speed, y: dir.y * t.speed };
    this.toyOut = false;
    this.impact = null;
    this.thrownAt = this.time;
    this.thrown = { speed: t.speed, angle, power: 1, energy: 0.5 * t.mass * t.speed * t.speed + t.charge };
    this.busiest = Math.max(this.busiest, t.speed);
    this.shots++;
    this.events.push({ type: "throw", speed: t.speed, x, y });
    return true;
  }
  /** The block a place lies in, or -1. */
  #blockAt(x, y) {
    const { place, out } = this, half = BLOCK / 2, round = half * Math.SQRT2;
    for (let i = 0; i < this.count; i++) {
      if (out[i]) continue;
      const rx = x - place[i * 3], ry = y - place[i * 3 + 1];
      if (Math.abs(rx) > round || Math.abs(ry) > round) continue;
      const c = Math.cos(place[i * 3 + 2]), s = Math.sin(place[i * 3 + 2]);
      if (Math.abs(c * rx + s * ry) <= half && Math.abs(c * ry - s * rx) <= half) return i;
    }
    return -1;
  }
  /**
   * The rod goes on for one step: its nose a little further along its line (no further than a quarter of a
   * block: the steps are as short as that needs), in moves of a sixteenth of a block, so that no corner of a
   * block is passed unnoticed. A block the nose gets into is bored through and gone. What the rod has of a
   * block before it, it goes through: that much more of the wall is behind it, and it is that much slower. It can
   * go as deep as Newton's rule lets it, and there it stops: in the middle of a block, if that is where. It ends,
   * and its charge goes off, where its fuse is set to (the middle of its way through the wall), where it has
   * stopped, or on the floor; a rod that leaves the stage without any of that is gone for nothing.
   */
  #bores(dt) {
    const rod = this.rod, t = this.toyKind, whole = rod.speed * dt, moves = Math.max(1, Math.ceil(whole / (BLOCK / 16)));
    let x = rod.x, y = rod.y, ends = false;
    for (let move = 0; move < moves && !ends; move++) {
      let far = whole / moves;
      if (rod.gone + far >= rod.fuse) {
        far = Math.max(0, rod.fuse - rod.gone);
        ends = true;
      }
      let through = Math.min(far, rod.left);
      if (through > 0 && rod.deep + through >= rod.depth) {
        far = through = Math.max(0, rod.depth - rod.deep); // as deep as it can go: here it stops
        ends = true;
      }
      rod.deep += through;
      rod.left = Math.max(0, rod.left - through);
      rod.gone += far;
      x += rod.dx * far;
      y += rod.dy * far;
      if (y <= 0.02) {
        if (rod.dy < -1e-9) x -= (rod.dx * (y - 0.02)) / rod.dy;
        y = 0.02;
        ends = true;
      }
      const i = this.#blockAt(x, y);
      if (i >= 0) {
        if (!this.impact) {
          this.impact = { time: this.time - this.thrownAt, speed: rod.speed, energy: 0.5 * t.mass * rod.speed * rod.speed, x, y };
          this.events.push({ type: "impact", ...this.impact });
        } else if (through > 0 && through < far) rod.deep = Math.min(rod.depth, rod.deep + far - through); // it came straight out of the block before: the rest of this move was in this one
        const bx = this.place[i * 3], by = this.place[i * 3 + 1];
        this.#gone(i);
        this.bored++;
        // a block's width of the wall is before it now (more, for a rod that goes through it at a slant)
        rod.left = BLOCK / Math.max(Math.abs(rod.dx), 0.5);
        this.events.push({ type: "bore", block: i, x: bx, y: by, speed: rod.speed });
      }
      rod.speed = t.speed * Math.sqrt(Math.max(0, 1 - rod.deep / rod.depth));
      if (rod.speed < 1) ends = true; // (stopped, or as good as)
    }
    rod.x = x;
    rod.y = y;
    this.toy[0] = x;
    this.toy[1] = y;
    this.toyVelocity = { x: rod.dx * rod.speed, y: rod.dy * rod.speed };
    if (ends) {
      // The charge goes off where the rod is, and the rod is no more. What that does to the blocks is not the engine's to say (blast).
      const from = this.impact ? Math.hypot(x - this.impact.x, y - this.impact.y) : 0;
      this.burst = { x, y, time: this.time - this.thrownAt, energy: t.charge, deep: from, depth: rod.depth, stopped: rod.speed < 1, bored: this.bored };
      this.events.push({ type: "burst", ...this.burst });
    } else if (x <= this.wallX + this.wall.width + STAGE.beyond && y <= roofOf(this.wall) && rod.dx > 1e-9) return;
    this.rod = null;
    this.toyOut = true;
    this.toyVelocity = this.toyWas = { x: 0, y: 0 };
  }
  /** A block is taken out of the engine's hands: what stood on it or leaned on it is let loose, to fall or to stay. False for one that was gone already. */
  #gone(i) {
    if (!(i >= 0 && i < this.count) || this.out[i]) return false;
    if (this.stands[i]) this.#loosen(i);
    const x = this.place[i * 3], y = this.place[i * 3 + 1];
    this.bodies[i].setEnabled(false);
    this.out[i] = 1;
    this.left++;
    // it is counted apart from the smashed, so for those it lies where it began
    this.lies[i * 2] = this.home[i * 2];
    this.lies[i * 2 + 1] = this.home[i * 2 + 1];
    this.place[i * 3 + 1] = this.before[i * 3 + 1] = 1e6;
    this.velocity[i * 2] = this.velocity[i * 2 + 1] = 0;
    this.#rouse();
    this.#stirs(x, y, 2 * LOOSE.brisk, 1);
    return true;
  }
  /** A block is no more: the tank's sound lasers have turned it into sound (`sung` counts them). False for one that was gone already. */
  vanish(i) {
    if (!this.#gone(i)) return false;
    this.sung++;
    return true;
  }

  /**
   * How long the next step will be, in seconds. While nothing flies it is STEP; a toy on its way and
   * blocks knocked about get steps as short as the fastest of them needs (stepFor), and the sling's
   * stroke, which is over in a few hundredths of a second, is cut into a dozen.
   */
  get next() {
    if (this.phase === "fly") return stepFor(this.busiest);
    if (this.phase !== "stroke") return STEP;
    const whole = strokeTime(this.toyKind, this.pull.power), fine = Math.min(STEP, whole / 12);
    // the step that lets the toy go is the first of its flight, and as long as that one is
    return this.time - this.strokeAt + fine >= whole ? stepFor(launchSpeed(this.toyKind, this.pull.power)) : fine;
  }
  /** One step of the physics. */
  step() {
    const dt = (this.dt = this.next), world = this.world, ip = world.integrationParameters;
    this.time += dt;
    this.steps++;
    this.before.set(this.place);
    this.toyBefore.set(this.toy);
    this.toyWas = this.toyVelocity; // what it flew at before this step: the speed it meets something with
    if (this.phase === "stroke") this.#stroke();
    const clock = this.clock;
    ip.dt = dt * clock;
    // A shorter step is gone over less often, and its contacts are as much stiffer as its passes are shorter.
    const passes = passesFor(dt);
    ip.numSolverIterations = passes;
    ip.contact_natural_frequency = (STIFF * STEP * passes) / (PASSES.most * dt * clock);
    if (this.phase === "fly" && !this.toyOut && !this.armed) this.toyBody.setLinearDamping((this.toyDrag * Math.hypot(this.toyVelocity.x, this.toyVelocity.y)) / clock);
    // The engine's step alone, without the housekeeping its wrapper does after every one: that asks about each body, and here none comes or goes during a step.
    world.physicsPipeline.step(world.gravity, ip, world.islands, world.broadPhase, world.narrowPhase, world.bodies, world.colliders, world.softBodies, world.impulseJoints, world.multibodyJoints, world.ccdSolver, this.queue, undefined);
    this.#read();
    this.queue.drainCollisionEvents((a, b, started) => started && this.#met(a === this.toyCollider.handle ? b : a));
    if (this.rod) {
      this.#bores(dt);
      if (this.rod) this.busiest = Math.max(this.busiest, this.rod.speed);
    }
    if (this.phase === "fly") this.#rest();
  }
  /**
   * As many steps as fit into `seconds` (what is left over is kept for the next call). Returns how
   * many it took: never more than `most`, and none after `budget` milliseconds of work. The step in
   * which the toy first meets the wall is the last of its call, whatever time is left: whoever shows
   * the smash may want to slow time from that very moment.
   */
  advance(seconds, most = 8, budget = Infinity) {
    this.spare += seconds;
    const began = budget < Infinity ? performance.now() : 0;
    let steps = 0, held = false;
    while (this.phase !== "done" && this.spare >= this.next) {
      if (steps >= most || (steps > 0 && budget < Infinity && performance.now() - began >= budget)) {
        held = true;
        break;
      }
      const met = this.impact;
      this.spare -= this.next;
      this.step();
      steps++;
      if (this.impact !== met) {
        held = true;
        break;
      }
    }
    if (held || this.phase === "done") this.spare = Math.min(this.spare, this.next);
    return steps;
  }
  /** How far the time has run into the next step, 0..1: where between `before` and `place` things are now. */
  get between() {
    return clamp(this.spare / this.next, 0, 1);
  }
  get done() {
    return this.phase === "done";
  }
  /** What happened since this was last asked. */
  drain() {
    const events = this.events;
    this.events = [];
    return events;
  }

  /** The sling throws: the toy rides the bands from where it was pulled to as far as the fork, and leaves there at its fastest. */
  #stroke() {
    const t = this.toyKind, pull = this.pull, dir = heading(pull.angle);
    const length = pull.power * SLING.pull, whole = strokeTime(t, pull.power), into = this.time - this.strokeAt;
    if (into < whole) {
      const left = length * strokeLeft(into / whole);
      this.toyBody.setTranslation({ x: SLING.x - dir.x * left, y: SLING.y - dir.y * left }, false);
      return;
    }
    const speed = launchSpeed(t, pull.power);
    // From here on the engine counts its time in a unit in which this throw is not too fast for it (ENGINE).
    const clock = (this.clock = clockFor(speed));
    this.world.gravity = { x: 0, y: -GRAVITY / (clock * clock) };
    this.toyBody.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.toyBody.setTranslation({ x: SLING.x, y: SLING.y }, true);
    this.toyBody.setLinvel({ x: (dir.x * speed) / clock, y: (dir.y * speed) / clock }, true);
    // A toy that stays upright on the sling is sent off with a slow tumble; the others fly as they lay.
    this.toyBody.setAngvel(t.lead === null ? -1.5 / clock : 0, true);
    this.toyBody.setAngularDamping(0.15 / clock);
    this.toyVelocity = { x: dir.x * speed, y: dir.y * speed };
    this.busiest = speed;
    this.phase = "fly";
    this.thrownAt = this.time;
    this.thrown = { speed, angle: pull.angle, power: pull.power, energy: 0.5 * t.mass * speed * speed };
    this.events.push({ type: "throw", speed, x: SLING.x, y: SLING.y });
  }

  /**
   * Reads back where everything that is loose has got to, and gives the light things their drag for
   * the next step. How fast a block goes is taken from how far it got in the step: that is what a
   * step has to be short enough for, and it saves asking the engine a second question about each.
   */
  #read() {
    const { place, velocity, slowed, material, calm, dt, clock } = this;
    const flying = this.phase === "fly";
    const back = Math.min(this.wallX - STAGE.back, -STAGE.behind), beyond = this.wallX + this.wall.width + STAGE.beyond, near = this.wall.height + STAGE.busy;
    const roof = roofOf(this.wall);
    let busiest = 0, awake = 0, loudest = null, din = 0, leaving = null;
    this.strong = false;
    const { under, stood, since } = this;
    this.world.forEachActiveRigidBody((body) => {
      const i = body.userData;
      if (i < 0) {
        const at = body.translation(), v = body.linvel();
        v.x *= clock;
        v.y *= clock;
        this.toy[0] = at.x;
        this.toy[1] = at.y;
        this.toy[2] = body.rotation();
        this.toyVelocity = v;
        if (!flying) return;
        const speed = Math.hypot(v.x, v.y);
        if (at.x < back || at.x > beyond || (at.y > roof && v.y > 0)) return void (leaving ??= []).push(body);
        if (speed > LOOSE.speed) this.#stirs(at.x, at.y, speed, this.toyWide);
        // Is it strong enough to shake the wall, and within reach of where the wall was built? Then it lets all of it loose,
        // the nearest blocks first and the furthest a dozen steps later, long before it touches any.
        const far = (reachOf(speed) + this.toyWide) * BLOCK;
        this.strong = ((1 + this.toyKind.bounce) * this.toyKind.mass * speed) / this.courses >= LOOSE.weak && at.x > this.wallX - far && at.x < this.wallX + this.wall.width + far && at.y < this.wall.height + far;
        if (this.strong) {
          this.shaken = true;
          this.#stirs(at.x, at.y, 0, (this.shake = Math.min(250, this.shake + this.grow)));
        } else this.shake = 0;
        // on its way to the wall the toy counts wherever it is: the pen's dots are stepped the same way
        if (!this.impact || at.y < near) busiest = Math.max(busiest, speed);
        return;
      }
      if (this.stands[i] || this.out[i]) return; // the engine goes on listing a block that stands again
      awake++;
      const at = body.translation(), turn = body.rotation();
      const vx = (at.x - place[i * 3]) / dt, vy = (at.y - place[i * 3 + 1]) / dt;
      const speed = Math.hypot(vx, vy);
      // What it stirs: how fast it goes, or how fast its corners go round. But a wall that has just been let loose settles, and
      // sways as it does: for a moment a block that is still in its place, on blocks that are in theirs, stirs nothing while it is
      // slow; and a block that only sinks where it was let loose never stirs anything.
      const round = (Math.abs(turn - place[i * 3 + 2]) / dt) * BLOCK * 0.7;
      const settles = this.time - since[i] < LOOSE.settle && this.#inPlace(i, at.x, at.y)
        ? speed < LOOSE.sink && this.#inPlace(under[i * 2]) && this.#inPlace(under[i * 2 + 1])
        : vy <= 0 && vy > -LOOSE.sink && Math.abs(vx) < LOOSE.speed && Math.abs(at.x - stood[i * 2]) < 0.005 && stood[i * 2 + 1] - at.y < LOOSE.sunk;
      const stir = settles && round < LOOSE.sink / 2 ? 0 : Math.max(speed, round);
      place[i * 3] = at.x;
      place[i * 3 + 1] = at.y;
      place[i * 3 + 2] = turn;
      if (at.x < back || at.x > beyond || (at.y > roof && vy > 0)) return void (leaving ??= []).push(body);
      if (stir > LOOSE.speed) {
        calm[i] = 0;
        this.#stirs(at.x, at.y, stir, 0);
      } else if ((calm[i] += dt) >= LOOSE.rest) this.settled.push(i);
      // A block that changed its velocity by more than gravity can in one step has knocked into something.
      const jolt = Math.hypot(vx - velocity[i * 2], vy - velocity[i * 2 + 1]);
      if (jolt > 1.1) {
        const blow = jolt * material.mass;
        din += blow;
        if (!loudest || blow > loudest.blow) loudest = { type: "knock", x: at.x, y: at.y, blow, jolt };
      }
      velocity[i * 2] = vx;
      velocity[i * 2 + 1] = vy;
      if (at.y < near) busiest = Math.max(busiest, speed);
      if (this.airy) {
        const drag = this.blockDrag * speed;
        if (Math.abs(drag - slowed[i]) > 0.02 + 0.1 * slowed[i]) body.setLinearDamping((slowed[i] = drag) / clock);
      }
    });
    if (leaving) for (const body of leaving) this.#leaves(body, back, beyond);
    if (this.held) this.#spread();
    this.busiest = busiest;
    this.awake = awake;
    if (loudest) this.events.push({ ...loudest, din });
  }

  /** Is this block in its place in the wall, to within what a wall gives as it settles? Given where it is now, or else where it was last seen. True for no block at all: the floor is in its place. */
  #inPlace(i, x = this.place[i * 3], y = this.place[i * 3 + 1]) {
    return i < 0 || (!this.out[i] && Math.abs(x - this.home[i * 2]) < LOOSE.sunk && Math.abs(y - this.home[i * 2 + 1]) < LOOSE.sunk);
  }
  /** The square of the grid a place is in. */
  #squareOf(x, y) {
    const g = this.grid;
    return clamp(Math.floor(y / BLOCK), 0, g.rows - 1) * g.cols + clamp(Math.floor((x - g.left) / BLOCK), 0, g.cols - 1);
  }
  /** Something moves here, at this speed: marks its square with how many blocks round it are to be loose (`wide` more for a thing that is itself that wide). */
  #stirs(x, y, speed, wide) {
    const g = this.grid;
    let reach = reachOf(speed) + wide, cx = Math.floor((x - g.left) / BLOCK), cy = Math.floor(y / BLOCK);
    // from beside the grid it counts from the nearest square, with what is left of its reach there
    const beside = Math.max(-cx, cx - g.cols + 1, -cy, cy - g.rows + 1, 0);
    if (beside >= reach) return;
    reach -= beside;
    cx = clamp(cx, 0, g.cols - 1);
    cy = clamp(cy, 0, g.rows - 1);
    this.#marks(cx, cy, reach);
    // and, of a brisk thing, what stands on it: a mark that far above, which covers the courses between
    if (speed > LOOSE.brisk && !beside && cy + LOOSE.above < g.rows) this.#marks(cx, cy + LOOSE.above, LOOSE.above);
  }
  #marks(cx, cy, reach) {
    const g = this.grid, at = cy * g.cols + cx;
    if (g.stir[at] >= reach) return;
    g.stir[at] = reach;
    if (cx < g.x0) g.x0 = cx;
    if (cx > g.x1) g.x1 = cx;
    if (cy < g.y0) g.y0 = cy;
    if (cy > g.y1) g.y1 = cy;
    if (reach > g.most) g.most = reach;
  }
  /**
   * Lets loose every standing block within reach of something that moves, and lets stand again every
   * loose one that has lain still out of reach of all of it. Each mark is spread over the squares
   * round it, one less for every square further, in two passes over the part of the grid it can reach.
   */
  #spread() {
    const g = this.grid, { stir, cols } = g;
    if (this.strong) this.settled.length = 0; // while a toy shakes the wall, nothing stands again
    if (g.x1 >= 0 && (this.standing > 0 || this.settled.length > 0)) {
      const x0 = Math.max(0, g.x0 - g.most), x1 = Math.min(cols - 1, g.x1 + g.most);
      const y0 = Math.max(0, g.y0 - g.most), y1 = Math.min(g.rows - 1, g.y1 + g.most);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0, at = y * cols + x0; x <= x1; x++, at++) {
          let v = stir[at] + 1;
          if (x > x0 && stir[at - 1] > v) v = stir[at - 1];
          if (y > y0) {
            if (stir[at - cols] > v) v = stir[at - cols];
            if (x > x0 && stir[at - cols - 1] > v) v = stir[at - cols - 1];
            if (x < x1 && stir[at - cols + 1] > v) v = stir[at - cols + 1];
          }
          stir[at] = v - 1;
        }
      }
      for (let y = y1; y >= y0; y--) {
        for (let x = x1, at = y * cols + x1; x >= x0; x--, at--) {
          let v = stir[at] + 1;
          if (x < x1 && stir[at + 1] > v) v = stir[at + 1];
          if (y < y1) {
            if (stir[at + cols] > v) v = stir[at + cols];
            if (x < x1 && stir[at + cols + 1] > v) v = stir[at + cols + 1];
            if (x > x0 && stir[at + cols - 1] > v) v = stir[at + cols - 1];
          }
          stir[at] = v - 1;
        }
      }
      if (this.standing > 0) {
        const { first, chain } = this;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0, at = y * cols + x0; x <= x1; x++, at++) {
            if (!stir[at]) continue;
            for (let i = first[at], then; i >= 0; i = then) {
              then = chain[i];
              this.#loosen(i);
            }
          }
        }
      }
      this.#settle(stir);
      for (let y = y0; y <= y1; y++) stir.fill(0, y * cols + x0, y * cols + x1 + 1);
    } else if (g.x1 >= 0) {
      for (let y = g.y0; y <= g.y1; y++) stir.fill(0, y * cols + g.x0, y * cols + g.x1 + 1);
    } else this.#settle(null);
    g.x0 = cols;
    g.y0 = g.rows;
    g.x1 = g.y1 = -1;
    g.most = 0;
    this.settled.length = 0;
  }
  /**
   * Lets the loose blocks that have lain still stand again: those out of reach of everything that
   * moves, and only on the floor or on blocks that stand, the lowest first. So what stands always
   * stands on something, and a tower that still sways is not held by its top.
   */
  #settle(stir) {
    const { settled, place } = this;
    if (!settled.length) return;
    if (settled.length > 1) settled.sort((a, b) => place[a * 3 + 1] - place[b * 3 + 1]);
    for (const i of settled) {
      const x = place[i * 3], y = place[i * 3 + 1];
      if (stir && stir[this.#squareOf(x, y)]) continue;
      if (this.#rests(x, y)) this.#stand(i);
    }
  }
  /**
   * Does a block here lie on the floor, or on blocks that stand: lower ones near enough to touch it, one under
   * it or one to either side? It has lain still, so it lies on something; this is to make sure that what it
   * lies on is not about to move.
   */
  #rests(x, y) {
    if (y < BLOCK * 0.75) return true;
    const g = this.grid, { first, chain, place } = this;
    const cx = clamp(Math.floor((x - g.left) / BLOCK), 0, g.cols - 1), cy = Math.floor(y / BLOCK);
    let left = false, right = false;
    for (let row = Math.min(cy, g.rows - 1); row >= Math.max(0, cy - 2); row--) {
      for (let col = Math.max(0, cx - 2); col <= Math.min(g.cols - 1, cx + 2); col++) {
        for (let j = first[row * g.cols + col]; j >= 0; j = chain[j]) {
          const dy = y - place[j * 3 + 1], dx = place[j * 3] - x;
          if (dy < BLOCK * 0.1 || Math.hypot(dx, dy) > BLOCK * 1.45) continue;
          if (Math.abs(dx) <= BLOCK * 0.75) return true;
          if (dx < 0) left = true;
          else right = true;
          if (left && right) return true;
        }
      }
    }
    return false;
  }
  /** Puts a standing block into the chain of its square. */
  #enter(i, x, y) {
    const at = (this.square[i] = this.#squareOf(x, y));
    this.chain[i] = this.first[at];
    this.first[at] = i;
  }
  /** A standing block becomes the engine's. */
  #loosen(i) {
    const at = this.square[i];
    if (this.first[at] === i) this.first[at] = this.chain[i];
    else for (let j = this.first[at]; j >= 0; j = this.chain[j]) if (this.chain[j] === i) this.chain[j] = this.chain[i];
    this.chain[i] = -1;
    this.stands[i] = 0;
    this.standing--;
    this.calm[i] = 0;
    this.slowed[i] = 0;
    this.stood[i * 2] = this.place[i * 3];
    this.stood[i * 2 + 1] = this.place[i * 3 + 1];
    this.since[i] = this.time;
    const body = this.bodies[i];
    body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    body.setAngularDamping((this.airy ? 0.6 : 0.05) / this.clock);
    body.setLinearDamping(0);
  }
  /** A loose block that lies still stands again, where it lies. */
  #stand(i) {
    const body = this.bodies[i];
    body.setLinvel({ x: 0, y: 0 }, false);
    body.setAngvel(0, false);
    body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    this.stands[i] = 1;
    this.standing++;
    this.calm[i] = 0;
    this.velocity[i * 2] = this.velocity[i * 2 + 1] = 0;
    this.#enter(i, this.place[i * 3], this.place[i * 3 + 1]);
  }

  /**
   * A thing has left the stage: there is nothing in its way any more, so where it comes down is worked out,
   * and that is where it counts. It is drawn there too, unless it went through the roof and comes down
   * on the stage again: such a block is not shown any more. A toy on its way that would come down on the
   * stage has not missed yet, and flies on.
   */
  #leaves(body, back, beyond) {
    const i = body.userData, at = body.translation(), v = body.linvel();
    v.x *= this.clock;
    v.y *= this.clock;
    if (i < 0) {
      const t = this.toyKind;
      const [x, y] = comesDown(at.x, at.y, v.x, v.y, this.toyDrag, GRAVITY * lift(toyDensity(t)), clearance(t, this.toy[2]));
      if (!this.impact && x >= back && x <= beyond) return;
      this.toy[0] = x;
      this.toy[1] = y;
      this.toyVelocity = { x: 0, y: 0 };
      this.toyOut = true;
    } else {
      const [x, y] = comesDown(at.x, at.y, v.x, v.y, this.blockDrag, GRAVITY * lift(this.material.density), BLOCK / 2);
      this.lies[i * 2] = x;
      this.lies[i * 2 + 1] = y;
      const hidden = x >= back && x <= beyond;
      this.place[i * 3] = hidden ? at.x : x;
      this.place[i * 3 + 1] = hidden ? 1e6 : y;
      this.velocity[i * 2] = this.velocity[i * 2 + 1] = 0;
      this.out[i] = 1;
      this.left++;
    }
    body.setEnabled(false);
  }

  /** The toy has touched something. */
  #met(other) {
    if (this.phase !== "fly") return;
    const speed = Math.hypot(this.toyWas.x, this.toyWas.y);
    const floor = other === this.ground.handle;
    if (!floor && !this.impact) {
      this.impact = { time: this.time - this.thrownAt, speed, energy: 0.5 * this.toyKind.mass * speed * speed, x: this.toy[0], y: this.toy[1] };
      this.events.push({ type: "impact", ...this.impact });
    } else this.events.push({ type: "bump", floor, speed, x: this.toy[0], y: this.toy[1] });
  }

  /** Has everything come to rest? */
  #rest() {
    const flown = this.time - this.thrownAt;
    if (this.time - this.looked >= REST.every) {
      this.looked = this.time;
      const { place, seen } = this;
      let most = 0;
      for (let i = 0; i < this.count; i++) {
        if (this.out[i]) continue; // what has left the stage is not waited for
        most = Math.max(most, Math.abs(place[i * 3] - seen[i * 2]), Math.abs(place[i * 3 + 1] - seen[i * 2 + 1]));
        seen[i * 2] = place[i * 3];
        seen[i * 2 + 1] = place[i * 3 + 1];
      }
      const slow = Math.hypot(this.toyVelocity.x, this.toyVelocity.y) < REST.slow;
      this.quiet = most < REST.still && slow ? this.quiet + REST.every : 0;
    }
    if (this.armed) {
      // A tank's wall is at rest until the next shot or cut, and that is all: there is no last one.
      if (this.quiet >= REST.quiet && this.toyOut) {
        this.phase = "aim";
        this.events.push({ type: "rest", after: flown });
      }
      return;
    }
    // A toy that left the stage without touching anything is not waited for.
    const gone = !this.impact && this.toyOut;
    if (this.quiet >= REST.quiet || flown >= REST.longest || gone) {
      this.phase = "done";
      this.events.push({ type: "rest", after: flown });
    }
  }

  /** Where every block is now, or came down if it has left the stage, as x, y per block (the shape tally() takes). */
  spots() {
    const now = new Float32Array(this.count * 2);
    for (let i = 0; i < this.count; i++) {
      now[i * 2] = this.out[i] ? this.lies[i * 2] : this.place[i * 3];
      now[i * 2 + 1] = this.out[i] ? this.lies[i * 2 + 1] : this.place[i * 3 + 1];
    }
    return now;
  }
  /** What the smash is worth so far: tally()'s numbers, with the throw and the wall beside them. */
  result() {
    const worth = tally(this.material, this.home, this.spots());
    return {
      ...worth,
      toy: this.kind.id,
      material: this.material.id,
      blocks: this.count,
      weight: worth.smashed * this.material.mass,
      speed: this.thrown?.speed ?? 0,
      angle: this.thrown?.angle ?? 0,
      energy: this.thrown?.energy ?? 0,
      hit: this.impact ? { ...this.impact } : null,
      seconds: this.thrownAt === null ? 0 : this.time - this.thrownAt,
    };
  }
  /** Gives the engine's memory back. A smash is not used after this. */
  free() {
    this.queue.free();
    this.world.free();
    this.world = null;
  }
}

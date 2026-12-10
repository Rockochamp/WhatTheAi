// Project Smasher — Claude Fable 5.2 edition. The rules and the physics,
// without drawing: what a block weighs, how a wall is laid, how hard the sling
// throws, and one smash from the pull to the last block coming to rest.
//
// Everything is in SI units and to one scale: a block is a cube of 20 cm, a
// toy weighs what the table below says, gravity is 9.81 m/s², the air has a
// density of 1.2 kg/m³. The rigid bodies are Rapier's (lib/physics.bundle.js),
// stepped 120 times a second, and more often the faster things are; this file
// adds what the engine does not know: the sling as a spring, the drag of the
// air, and what counts as smashed.
// No DOM and no drawing, so the tests run the same smash in Node.
import RAPIER from "./lib/physics.bundle.js?v=1";
import { MEASURED } from "./toys.data.js?v=1";

/** Raised when the rules change in a way that makes old results incomparable. 2: the sling throws many times harder. 3: every toy up to the speed of sound, at the weight of the real thing, and every metre counts. */
export const RULESET = 3;
/** The longest step of the physics, in seconds. See stepFor for the shorter ones. */
export const STEP = 1 / 120;
export const GRAVITY = 9.81;
/** Density of air, kg/m³, and the speed of sound in it, m/s: air at 20 °C. That is 1235 km/h, and as fast as the sling throws. */
export const AIR = 1.2;
export const SOUND = 343;
/** A block is a cube with this edge, in metres. */
export const BLOCK = 0.2;
/** Every second course of a wall is set over by this part of a block, so the courses hold each other. */
export const BOND = 0.4;
/** How many blocks a wall can have, and how many the page starts with. */
export const COUNT = { min: 1, max: 5000, start: 150 };
/** A block has been smashed once it lies further than this from where it stood. */
export const MOVED = BLOCK / 2;
/** No block is said to have gone further than this, in metres: a hundred kilometres. */
export const FURTHEST = 100000;
/**
 * No step lets anything near the wall travel further than this, in metres: a quarter of a block.
 * Blocks that pass through each other between two steps are the one thing a fast smash must not
 * do, so a step is as short as the fastest thing there needs it, down to SHORTEST seconds: a toy
 * at the speed of sound is stepped 6860 times a second on its way into the wall, and the blocks
 * it sends off faster than it came, more often still.
 */
export const TRAVEL = BLOCK / 4;
export const SHORTEST = 1 / 12000;
/**
 * How often the engine goes over the contacts in one step: `most` times in the longest step, and in a
 * shorter one as often as keeps each pass as short as those are, `least` times at least.
 */
export const PASSES = Object.freeze({ most: 8, least: 2 });
/**
 * How stiff two things touching are, as the frequency in hertz the engine springs them apart with.
 * `least` is for the longest step, where it lets a wall sixty courses high stand still; a shorter
 * pass can hold a stiffer contact, up to `most`, and then blocks give far less under a hard blow.
 */
export const STIFF = Object.freeze({ least: 240, most: 4000 });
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

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** How long a step may be while the fastest thing near the wall has this speed, m/s. */
export const stepFor = (speed) => clamp(TRAVEL / Math.max(speed, 1e-6), SHORTEST, STEP);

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
 *           20 cm; to a wall it is the weight that matters.
 *   bounce  coefficient of restitution
 *   lead    which way the toy points on the sling, as an angle added to the
 *           throw's direction (the cars go nose first, the hero head first);
 *           null for a toy that stays upright whichever way it is thrown
 *   deep    how far its relief stands out, in metres (drawing only)
 */
export const TOYS = [
  { id: "alien", mass: 40, bounce: 0.55, friction: 0.6, lead: null, deep: 0.24 },
  { id: "hero", mass: 100, bounce: 0.2, friction: 0.5, lead: -Math.PI / 2, deep: 0.2 },
  { id: "blue", mass: 800, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "teal", mass: 900, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "dragon", mass: 5000, bounce: 0.15, friction: 0.5, lead: 0, deep: 0.27 },
].map((t) => Object.freeze({ ...t, ...MEASURED[t.id] }));
export const toyOf = (id) => TOYS.find((t) => t.id === id) ?? TOYS.find((t) => t.id === "blue");

/**
 * The sling. Its bands are rubber, and rubber gets stiffer the further it is
 * drawn: they pull with the cube of the pull, so the speed a toy leaves with
 * grows with the square of it. And it is strung to suit what lies in it,
 * with as many bands as the toy is heavy: pulled back all the way (`pull`
 * metres), any toy leaves at the speed of sound. So how far it is pulled
 * says how fast, which toy says how heavy, and the two can be tried apart.
 * `least` is the shortest pull that still throws, as a part of the full one.
 */
export const SLING = Object.freeze({ x: 0, y: 1.9, pull: 2.4, least: 0.1, low: -0.3, high: 1.45 });
/** The hall's floor. */
export const FLOOR = Object.freeze({ friction: 0.6, bounce: 0.1 });

/** Speed a toy leaves the sling with, in m/s, for a pull given as a part of the full one: the same for every toy. */
export const launchSpeed = (toy, power) => SOUND * clamp(power, 0, 1) ** 2;
/** The energy of motion the toy leaves with, in joules: half its mass times the square of its speed. */
export const energyOf = (toy, power) => 0.5 * toy.mass * launchSpeed(toy, power) ** 2;
/** How stiff the sling is strung for a toy: its bands pull back with this many newtons times the cube of the metres they are drawn. */
export const stiffness = (toy) => (2 * toy.mass * SOUND ** 2) / SLING.pull ** 4;
// How the pouch runs from where it was let go to the fork, for bands that pull with the cube of their
// stretch: STROKE[i] is how much of the pull is left after i/64 of the stroke. (u″ = −2u³ from u = 1 at
// rest, where a pull of 1 is let go and time is counted in pulls per final speed; it reaches the fork
// after QUARTER of those.)
const QUARTER = 1.3110287771461;
const STROKE = (() => {
  const parts = 64, fine = 40, h = QUARTER / (parts * fine);
  const left = [1];
  let u = 1, w = 0;
  for (let i = 1; i <= parts * fine; i++) {
    // Runge and Kutta's step for u′ = w, w′ = −2u³
    const k1 = -2 * u ** 3, u2 = u + (h / 2) * w, k2 = -2 * u2 ** 3, u3 = u + (h / 2) * w + (h * h / 4) * k1, k3 = -2 * u3 ** 3, u4 = u + h * w + (h * h / 2) * k2, k4 = -2 * u4 ** 3;
    u += h * w + (h * h / 6) * (k1 + k2 + k3);
    w += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (i % fine === 0) left.push(Math.max(0, u));
  }
  left[parts] = 0;
  return left;
})();
/** How long the sling takes to throw, in seconds: the harder the pull, the shorter. */
export const strokeTime = (toy, power) => (QUARTER * SLING.pull) / (SOUND * clamp(power, SLING.least, 1));
/** How much of the pull is left when this part (0 to 1) of the stroke's time is over. */
export function strokeLeft(part) {
  const at = clamp(part, 0, 1) * (STROKE.length - 1), i = Math.min(STROKE.length - 2, Math.floor(at));
  return STROKE[i] + (STROKE[i + 1] - STROKE[i]) * (at - i);
}
/**
 * The drag of the air on a body, as the factor k in a = k·v² (1/m): half the
 * air's density times a drag coefficient of 1.05 (a cube, a blunt toy) times
 * the area it shows, over its mass.
 */
export const dragOf = (mass, area) => (0.5 * AIR * 1.05 * area) / mass;
/** The area a toy shows the air: it flies edge on about as often as flat, so half of what its outline encloses. */
const toyDrag = (toy) => dragOf(toy.mass, toy.hullArea * 0.5);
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
  const k = toyDrag(toy), g = GRAVITY * lift(toy.mass / (toy.hullArea * toy.deep));
  let x = SLING.x, y = SLING.y, vx = dir.x * speed, vy = dir.y * speed;
  const points = [[x, y]];
  // steps as long as the engine takes them at this speed, a point whenever `every` seconds are over, and one where it ends
  let kept = true;
  for (let t = 0, due = every; t < seconds && y > 0 && x <= reach; ) {
    const dt = stepFor(Math.hypot(vx, vy));
    vy -= g * dt;
    const slow = 1 / (1 + dt * k * Math.hypot(vx, vy));
    vx *= slow;
    vy *= slow;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    kept = t >= due - 1e-9;
    if (kept) {
      points.push([x, y]);
      due += every;
    }
  }
  if (!kept) points.push([x, y]);
  return points;
}

/**
 * Where a thing that flies at (x, y) with the velocity (vx, vy) comes down when nothing is in its
 * way: the engine's sums again, to the floor. `k` is its drag, `g` the gravity it feels and `low`
 * how high its middle is when it touches the floor.
 */
export function comesDown(x, y, vx, vy, k, g, low = 0) {
  for (let i = 0; i < 24000 && (y > low || vy > 0); i++) {
    vy -= g * STEP;
    const slow = 1 / (1 + STEP * k * Math.hypot(vx, vy));
    vx *= slow;
    vy *= slow;
    x += vx * STEP;
    y += vy * STEP;
  }
  return [x, Math.max(y, low)];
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
  constructor({ toy = "blue", material = "wood", count = COUNT.start, distance = DISTANCE.start } = {}) {
    this.toyKind = toyOf(toy);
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
    this.awake = 0;
    this.left = 0; // how many blocks have left the stage
    this.toyOut = false;

    const world = (this.world = new RAPIER.World({ x: 0, y: -GRAVITY }));
    world.timestep = STEP;
    // Eight passes over stiff contacts: with fewer, or softer ones, a wall thirty courses high sags and sways by itself.
    world.integrationParameters.numSolverIterations = PASSES.most;
    world.integrationParameters.contact_natural_frequency = STIFF.least;
    this.queue = new RAPIER.EventQueue(true);

    const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -2));
    this.ground = world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 2).setFriction(FLOOR.friction).setRestitution(FLOOR.bounce), ground);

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
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setGravityScale(lift(m.density)).setAngularDamping(this.airy ? 0.6 : 0.05).setUserData(i));
      world.createCollider(RAPIER.ColliderDesc.cuboid(BLOCK / 2, BLOCK / 2).setMass(m.mass).setFriction(m.friction).setRestitution(m.bounce), body);
      this.bodies[i] = body;
    }
    this.before.set(this.place);
    this.seen = this.spots(); // where the blocks were when they were last looked at, to tell when they have come to rest

    // The toy waits on the sling, held, until it is let go.
    const t = this.toyKind;
    this.toyDrag = toyDrag(t);
    this.pull = pullOf(t, 0.75, 0.35);
    this.toy = new Float32Array([this.pull.x, this.pull.y, poseOf(t, this.pull.angle)]);
    this.toyBefore = new Float32Array(this.toy);
    this.toyVelocity = this.toyWas = { x: 0, y: 0 };
    this.toyBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(this.toy[0], this.toy[1]).setRotation(this.toy[2]).setCcdEnabled(true).setAngularDamping(0.15).setUserData(-1));
    const shape = RAPIER.ColliderDesc.convexHull(new Float32Array(t.hull.flat())) ?? RAPIER.ColliderDesc.ball(Math.min(...t.size) / 2);
    this.toyCollider = world.createCollider(shape.setMass(t.mass).setFriction(t.friction).setRestitution(t.bounce).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), this.toyBody);
    this.toyBody.setGravityScale(lift(t.mass / (t.hullArea * t.deep)), false);
  }

  /** Pulls the sling: `power` is the pull as a part of the full one, `angle` the elevation of the throw. Returns the pull the sling allows. */
  aim(power, angle) {
    if (this.phase !== "aim") return this.pull;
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
  /**
   * Lets go. False when the sling is hardly pulled: that is not a throw.
   * Nothing has touched the wall yet, so it stands, and if the engine has not found that out by now
   * (a large wall takes it a second) it is told: a wall still counted as moving would make every one
   * of the toy's short steps as dear as a step of the whole wall. A wall the engine has never looked
   * at cannot be told so: it has not found out yet what touches what.
   */
  release() {
    if (this.phase !== "aim" || this.pull.power < SLING.least) return false;
    if (this.steps > 0) for (const body of this.bodies) body.sleep();
    this.phase = "stroke";
    this.strokeAt = this.time;
    this.events.push({ type: "release", power: this.pull.power });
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
    const dt = (this.dt = this.next);
    this.world.timestep = dt;
    // A shorter step is gone over less often, and its contacts are as much stiffer as its passes are shorter.
    const passes = clamp(Math.ceil((PASSES.most * dt) / STEP), PASSES.least, PASSES.most);
    this.world.integrationParameters.numSolverIterations = passes;
    this.world.integrationParameters.contact_natural_frequency = Math.min(STIFF.most, (STIFF.least * STEP * passes) / (PASSES.most * dt));
    this.time += dt;
    this.steps++;
    this.before.set(this.place);
    this.toyBefore.set(this.toy);
    this.toyWas = this.toyVelocity; // what it flew at before this step: the speed it meets something with
    if (this.phase === "stroke") this.#stroke();
    if (this.phase === "fly" && !this.toyOut) this.toyBody.setLinearDamping(this.toyDrag * Math.hypot(this.toyVelocity.x, this.toyVelocity.y));
    this.world.step(this.queue);
    this.#read();
    this.queue.drainCollisionEvents((a, b, started) => started && this.#met(a === this.toyCollider.handle ? b : a));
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
    this.toyBody.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.toyBody.setTranslation({ x: SLING.x, y: SLING.y }, true);
    this.toyBody.setLinvel({ x: dir.x * speed, y: dir.y * speed }, true);
    // A toy that stays upright on the sling is sent off with a slow tumble; the others fly as they lay.
    this.toyBody.setAngvel(t.lead === null ? -1.5 : 0, true);
    this.toyVelocity = { x: dir.x * speed, y: dir.y * speed };
    this.busiest = speed;
    this.phase = "fly";
    this.thrownAt = this.time;
    this.thrown = { speed, angle: pull.angle, power: pull.power, energy: 0.5 * t.mass * speed * speed };
    this.events.push({ type: "throw", speed, x: SLING.x, y: SLING.y });
  }

  /** Reads back where everything that is awake has got to, and gives the light things their drag for the next step. */
  #read() {
    const { place, velocity, slowed, material } = this;
    const flying = this.phase === "fly";
    const back = Math.min(this.wallX - STAGE.back, -STAGE.behind), beyond = this.wallX + this.wall.width + STAGE.beyond, near = this.wall.height + STAGE.busy;
    const roof = roofOf(this.wall);
    let busiest = 0, awake = 0, loudest = null, din = 0, leaving = null;
    this.world.forEachActiveRigidBody((body) => {
      const i = body.userData, at = body.translation(), v = body.linvel();
      const speed = Math.hypot(v.x, v.y);
      const off = at.x < back || at.x > beyond || (at.y > roof && v.y > 0);
      if (i < 0) {
        this.toy[0] = at.x;
        this.toy[1] = at.y;
        this.toy[2] = body.rotation();
        this.toyVelocity = v;
        if (!flying) return;
        if (off) (leaving ??= []).push(body);
        // on its way to the wall the toy counts wherever it is: the pen's dots are stepped the same way
        else if (!this.impact || at.y < near) busiest = Math.max(busiest, speed);
        return;
      }
      awake++;
      place[i * 3] = at.x;
      place[i * 3 + 1] = at.y;
      place[i * 3 + 2] = body.rotation();
      if (off) return void (leaving ??= []).push(body);
      // A block that changed its velocity by more than gravity can in one step has knocked into something.
      const jolt = Math.hypot(v.x - velocity[i * 2], v.y - velocity[i * 2 + 1]);
      if (jolt > 1.1) {
        const blow = jolt * material.mass;
        din += blow;
        if (!loudest || blow > loudest.blow) loudest = { type: "knock", x: at.x, y: at.y, blow, jolt };
      }
      velocity[i * 2] = v.x;
      velocity[i * 2 + 1] = v.y;
      if (at.y < near) busiest = Math.max(busiest, speed);
      if (this.airy) {
        const drag = this.blockDrag * speed;
        if (Math.abs(drag - slowed[i]) > 0.02 + 0.1 * slowed[i]) body.setLinearDamping((slowed[i] = drag));
      }
    });
    if (leaving) for (const body of leaving) this.#leaves(body, back, beyond);
    this.busiest = busiest;
    this.awake = awake;
    if (loudest) this.events.push({ ...loudest, din });
  }

  /**
   * A thing has left the stage: there is nothing in its way any more, so where it comes down is worked out,
   * and that is where it counts. It is drawn there too, unless it went through the roof and comes down
   * on the stage again: such a block is not shown any more. A toy on its way that would come down on the
   * stage has not missed yet, and flies on.
   */
  #leaves(body, back, beyond) {
    const i = body.userData, at = body.translation(), v = body.linvel();
    if (i < 0) {
      const t = this.toyKind;
      const [x, y] = comesDown(at.x, at.y, v.x, v.y, this.toyDrag, GRAVITY * lift(t.mass / (t.hullArea * t.deep)), clearance(t, this.toy[2]));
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
      toy: this.toyKind.id,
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

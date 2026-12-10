// Project Smasher — Claude Fable 5.2 edition. The rules and the physics,
// without drawing: what a block weighs, how a wall is laid, how hard the sling
// throws, and one smash from the pull to the last block coming to rest.
//
// Everything is in SI units and to one scale: a block is a cube of 20 cm, a
// toy weighs what the table below says, gravity is 9.81 m/s², the air has a
// density of 1.2 kg/m³. The rigid bodies are Rapier's (lib/physics.bundle.js),
// stepped 120 times a second; this file adds what the engine does not know:
// the sling as a spring, the drag of the air, and what counts as smashed.
// No DOM and no drawing, so the tests run the same smash in Node.
import RAPIER from "./lib/physics.bundle.js?v=1";
import { MEASURED } from "./toys.data.js?v=1";

/** Raised when the rules change in a way that makes old results incomparable. */
export const RULESET = 1;
/** One step of the physics, in seconds. */
export const STEP = 1 / 120;
export const GRAVITY = 9.81;
/** Density of air, kg/m³. */
export const AIR = 1.2;
/** A block is a cube with this edge, in metres. */
export const BLOCK = 0.2;
/** Every second course of a wall is set over by this part of a block, so the courses hold each other. */
export const BOND = 0.4;
/** How many blocks a wall can have, and how many the page starts with. */
export const COUNT = { min: 1, max: 1000, start: 150 };
/** A block has been smashed once it lies further than this from where it stood. */
export const MOVED = BLOCK / 2;
/** A block scores for the distance it was moved, up to this many metres. */
export const REACH = 10;
/**
 * When a round is over. The blocks are looked at every `every` seconds: once none of them has
 * moved more than `still` metres between two looks for `quiet` seconds, and the toy is slower
 * than `slow` m/s (it can no longer knock anything over), everything has come to rest. A pile
 * that only trembles counts as resting, and nothing is waited for longer than `longest` seconds
 * after the throw.
 */
export const REST = Object.freeze({ every: 0.25, still: 0.012, quiet: 1, slow: 0.8, longest: 16 });

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
 *   mass    in kilograms, for a toy grown to the size it has in the game
 *   bounce  coefficient of restitution
 *   lead    which way the toy points on the sling, as an angle added to the
 *           throw's direction (the cars go nose first, the hero head first);
 *           null for a toy that stays upright whichever way it is thrown
 *   deep    how far its relief stands out, in metres (drawing only)
 */
export const TOYS = [
  { id: "alien", mass: 12, bounce: 0.55, friction: 0.6, lead: null, deep: 0.24 },
  { id: "blue", mass: 60, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "teal", mass: 68, bounce: 0.25, friction: 0.45, lead: 0, deep: 0.16 },
  { id: "hero", mass: 90, bounce: 0.2, friction: 0.5, lead: -Math.PI / 2, deep: 0.2 },
  { id: "dragon", mass: 240, bounce: 0.15, friction: 0.5, lead: 0, deep: 0.27 },
].map((t) => Object.freeze({ ...t, ...MEASURED[t.id] }));
export const toyOf = (id) => TOYS.find((t) => t.id === id) ?? TOYS[1];

/**
 * The sling: a spring. Pulled back all the way (`pull` metres) it holds
 * `energy` joules, and it gives them to the toy and to its own moving parts,
 * which weigh as much as `band` kilograms at the pouch. So a light toy leaves
 * fast and a heavy one slowly, with more momentum. `least` is the shortest
 * pull that still throws, as a part of the full one.
 */
export const SLING = Object.freeze({ x: 0, y: 1.9, pull: 1.6, energy: 24000, band: 12, least: 0.18, low: -0.3, high: 1.45 });
/** The hall's floor. */
export const FLOOR = Object.freeze({ friction: 0.6, bounce: 0.1 });

/** Spring constant of the sling, N/m. */
export const stiffness = () => (2 * SLING.energy) / SLING.pull ** 2;
/** Speed a toy leaves the sling with, in m/s, for a pull given as a part of the full one. */
export const launchSpeed = (toy, power) => clamp(power, 0, 1) * Math.sqrt((2 * SLING.energy) / (toy.mass + SLING.band));
/** How long the sling takes to throw: a quarter of the spring's period, whatever the pull. */
export const strokeTime = (toy) => (Math.PI / 2) * Math.sqrt((toy.mass + SLING.band) / stiffness());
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
/** How far the wall's left foot stands from the sling: further for a higher wall, so that a throw can still come down on it. */
export const wallStart = (wall) => 6 + 0.2 * wall.height;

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
 * `every` seconds, under gravity and the drag of the air, until the floor or
 * `seconds`. The same sums as the engine does, so the dots are where the toy
 * will be.
 */
export function flightPath(toy, power, angle, { seconds = 2.5, every = 0.05 } = {}) {
  const dir = heading(clampAngle(angle));
  const speed = launchSpeed(toy, power);
  const k = toyDrag(toy), g = GRAVITY * lift(toy.mass / (toy.hullArea * toy.deep));
  let x = SLING.x, y = SLING.y, vx = dir.x * speed, vy = dir.y * speed;
  const points = [[x, y]];
  const per = Math.max(1, Math.round(every / STEP));
  for (let i = 1; i * STEP <= seconds && y > 0; i++) {
    vy -= g * STEP;
    const slow = 1 / (1 + STEP * k * Math.hypot(vx, vy));
    vx *= slow;
    vy *= slow;
    x += vx * STEP;
    y += vy * STEP;
    if (i % per === 0) points.push([x, y]);
  }
  return points;
}

/**
 * A throw that meets a point: the elevation for this power whose path passes
 * (x, y), the flatter of the two there may be. Null when the power does not
 * reach that far.
 */
export function aimAt(toy, x, y, power = 1) {
  const miss = (angle) => {
    // how far above (+) or below (−) the point the path passes it
    const path = flightPath(toy, power, angle, { seconds: 6, every: STEP });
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
 * moved, ten at most: a kilogram carried a metre is a point.
 * `home` and `now` hold x, y per block.
 */
export function tally(material, home, now) {
  let points = 0, smashed = 0, far = 0;
  for (let i = 0; i < home.length; i += 2) {
    const d = Math.hypot(now[i] - home[i], now[i + 1] - home[i + 1]);
    if (!(d > MOVED)) continue; // also leaves out a block whose place is not a number
    smashed++;
    far = Math.max(far, d);
    points += material.mass * Math.min(d, REACH);
  }
  return { score: Math.round(points), smashed, far };
}
/** The most a wall of this many blocks can score: every block carried as far as counts. */
export const mostPoints = (material, count) => Math.round(material.mass * REACH * clamp(count, COUNT.min, COUNT.max));
/** The most any smash can score. */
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
 * toy. `drain()` gives what happened since it was last asked: the throw, the
 * toy meeting something, blocks knocking into each other.
 */
export class Smash {
  constructor({ toy = "blue", material = "wood", count = COUNT.start } = {}) {
    this.toyKind = toyOf(toy);
    this.material = materialOf(material);
    this.wall = wallOf(count);
    this.wallX = wallStart(this.wall);
    this.count = this.wall.count;
    this.phase = "aim";
    this.time = 0;
    this.thrownAt = null;
    this.impact = null; // the first time the toy met a block: { time, speed, energy, x, y }
    this.spare = 0;
    this.quiet = 0;
    this.looked = 0;
    this.events = [];
    this.fastest = 0; // the fastest thing in the hall, m/s, after the last step
    this.awake = 0;

    const world = (this.world = new RAPIER.World({ x: 0, y: -GRAVITY }));
    world.timestep = STEP;
    // Eight passes over stiff contacts: with fewer, or softer ones, a wall thirty courses high sags and sways by itself.
    world.integrationParameters.numSolverIterations = 8;
    world.integrationParameters.contact_natural_frequency = 240;
    this.queue = new RAPIER.EventQueue(true);

    const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -2));
    this.ground = world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 2).setFriction(FLOOR.friction).setRestitution(FLOOR.bounce), ground);

    const n = this.count, m = this.material;
    this.home = new Float32Array(n * 2);
    this.place = new Float32Array(n * 3);
    this.before = new Float32Array(n * 3);
    this.velocity = new Float32Array(n * 2);
    this.slowed = new Float32Array(n); // the damping each block was last given, for the air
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
  /** Lets go. False when the sling is hardly pulled: that is not a throw. */
  release() {
    if (this.phase !== "aim" || this.pull.power < SLING.least) return false;
    this.phase = "stroke";
    this.strokeAt = this.time;
    this.events.push({ type: "release", power: this.pull.power });
    return true;
  }

  /** One step of the physics. */
  step() {
    this.time += STEP;
    this.before.set(this.place);
    this.toyBefore.set(this.toy);
    this.toyWas = this.toyVelocity; // what it flew at before this step: the speed it meets something with
    if (this.phase === "stroke") this.#stroke();
    if (this.phase === "fly") this.toyBody.setLinearDamping(this.toyDrag * Math.hypot(this.toyVelocity.x, this.toyVelocity.y));
    this.world.step(this.queue);
    this.#read();
    this.queue.drainCollisionEvents((a, b, started) => started && this.#met(a === this.toyCollider.handle ? b : a));
    if (this.phase === "fly") this.#rest();
  }
  /** As many steps as fit into `seconds` (what is left over is kept for the next call). Returns how many it took. */
  advance(seconds, most = 8) {
    this.spare += seconds;
    let steps = 0;
    while (this.spare >= STEP && steps < most && this.phase !== "done") {
      this.step();
      this.spare -= STEP;
      steps++;
    }
    if (steps === most || this.phase === "done") this.spare = Math.min(this.spare, STEP);
    return steps;
  }
  /** How far the time has run into the next step, 0..1: where between `before` and `place` things are now. */
  get between() {
    return clamp(this.spare / STEP, 0, 1);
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

  /** The sling throws: the toy rides the spring from where it was pulled to, a quarter of a swing, and leaves at the top of it. */
  #stroke() {
    const t = this.toyKind, pull = this.pull, dir = heading(pull.angle);
    const length = pull.power * SLING.pull, whole = strokeTime(t), into = this.time - this.strokeAt;
    if (into < whole) {
      const left = length * Math.cos((into / whole) * (Math.PI / 2));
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
    this.phase = "fly";
    this.thrownAt = this.time;
    this.thrown = { speed, angle: pull.angle, power: pull.power, energy: 0.5 * t.mass * speed * speed };
    this.events.push({ type: "throw", speed, x: SLING.x, y: SLING.y });
  }

  /** Reads back where everything that is awake has got to, and gives the light things their drag for the next step. */
  #read() {
    const { place, velocity, slowed, material } = this;
    let fastest = 0, awake = 0, loudest = null, din = 0;
    this.world.forEachActiveRigidBody((body) => {
      const i = body.userData, at = body.translation(), v = body.linvel();
      const speed = Math.hypot(v.x, v.y);
      if (i < 0) {
        this.toy[0] = at.x;
        this.toy[1] = at.y;
        this.toy[2] = body.rotation();
        this.toyVelocity = v;
        if (this.phase === "fly") fastest = Math.max(fastest, speed);
        return;
      }
      awake++;
      place[i * 3] = at.x;
      place[i * 3 + 1] = at.y;
      place[i * 3 + 2] = body.rotation();
      // A block that changed its velocity by more than gravity can in one step has knocked into something.
      const jolt = Math.hypot(v.x - velocity[i * 2], v.y - velocity[i * 2 + 1]);
      if (jolt > 1.1) {
        const blow = jolt * material.mass;
        din += blow;
        if (!loudest || blow > loudest.blow) loudest = { type: "knock", x: at.x, y: at.y, blow, jolt };
      }
      velocity[i * 2] = v.x;
      velocity[i * 2 + 1] = v.y;
      fastest = Math.max(fastest, speed);
      if (this.airy) {
        const drag = this.blockDrag * speed;
        if (Math.abs(drag - slowed[i]) > 0.02 + 0.1 * slowed[i]) body.setLinearDamping((slowed[i] = drag));
      }
    });
    this.fastest = fastest;
    this.awake = awake;
    if (loudest) this.events.push({ ...loudest, din });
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
        most = Math.max(most, Math.abs(place[i * 3] - seen[i * 2]), Math.abs(place[i * 3 + 1] - seen[i * 2 + 1]));
        seen[i * 2] = place[i * 3];
        seen[i * 2 + 1] = place[i * 3 + 1];
      }
      const slow = Math.hypot(this.toyVelocity.x, this.toyVelocity.y) < REST.slow;
      this.quiet = most < REST.still && slow ? this.quiet + REST.every : 0;
    }
    // A toy that left the hall without touching anything is not waited for.
    const gone = !this.impact && (this.toy[0] > this.wallX + this.wall.width + 60 || this.toy[0] < -60);
    if (this.quiet >= REST.quiet || flown >= REST.longest || gone) {
      this.phase = "done";
      this.events.push({ type: "rest", after: flown });
    }
  }

  /** Where every block is now, as x, y per block (the shape tally() takes). */
  spots() {
    const now = new Float32Array(this.count * 2);
    for (let i = 0; i < this.count; i++) {
      now[i * 2] = this.place[i * 3];
      now[i * 2 + 1] = this.place[i * 3 + 1];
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

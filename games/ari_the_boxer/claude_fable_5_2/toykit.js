// Ari the Boxer — what a toy is, before it is any toy in particular.
//
// The toys are the family's own, the ones in the photos this game was built
// from: built here from scratch, as their kind and their colours, with names
// and markings of the game's own and nothing their makers printed on them.
// Every one is a solid thing made in the page: bodywork that is worked out
// point by point (so that a punch can push it in where it lands), paint that
// is a canvas (so that it can chip), and parts that are things of their own
// (so that they can come off).
//
// A toy stands on the lift's plate at its group's origin and faces +z, which
// is towards Ari. Lengths are metres, at the size the game shows them: a toy
// car here is as long as Ari is tall.
import { TAU, clamp, lerp, smooth, dice, painted, grain, loft, squircle, smoothNormals, Spring } from "./make.js?v=1";

const fn = (v) => (typeof v === "function" ? v : () => v);

/* -------------------------------------------------------------- materials */

/** What toys are made of. One set for all of them, so that the page compiles each kind once. */
export function materials(THREE) {
  const made = new Map();
  const keep = (key, make) => {
    if (!made.has(key)) {
      const material = make();
      material.userData.shared = true; // every toy has it: it stays when a toy goes (see scrap)
      made.set(key, material);
    }
    return made.get(key);
  };
  return {
    /** Die-cast paint: metal flake under a clear coat. `map` is a livery, if there is one. */
    paint: (colour, { map = null, flake = 0.55, gloss = 0.3 } = {}) => new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : colour, map, metalness: flake, roughness: gloss, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 2.2 }),
    // (what mirrors, mirrors the hall brighter than it lights anything: a dark hall would leave chrome black)
    chrome: () => keep("chrome", () => new THREE.MeshStandardMaterial({ color: 0xeef2f7, metalness: 1, roughness: 0.14, envMapIntensity: 4.2 })),
    steel: () => keep("steel", () => new THREE.MeshStandardMaterial({ color: 0xc3cad4, metalness: 0.85, roughness: 0.36, envMapIntensity: 3.2 })),
    gold: () => keep("gold", () => new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 1, roughness: 0.24, envMapIntensity: 4 })),
    rubber: (colour = 0x15161a) => keep("rubber" + colour, () => new THREE.MeshStandardMaterial({ color: colour, metalness: 0, roughness: 0.82 })),
    plastic: (colour, gloss = 0.42) => keep("plastic" + colour + gloss, () => new THREE.MeshPhysicalMaterial({ color: colour, metalness: 0, roughness: gloss, clearcoat: 0.35, clearcoatRoughness: 0.3 })),
    dark: () => keep("dark", () => new THREE.MeshStandardMaterial({ color: 0x101116, metalness: 0.2, roughness: 0.6 })),
    /** Tinted glass. Not shared: a pane's cracks are its own. */
    glass: (tint, map = null) => new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : tint, map, metalness: 0, roughness: 0.04, transparent: true, opacity: map ? 1 : 0.62, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }),
    /** A lamp that is on. */
    lamp: (colour, power = 2.4) => new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: power, roughness: 0.25 }),
  };
}

/* ---------------------------------------------------------------- bodywork */

/**
 * A pod of bodywork, carried from its back end (v = 0) to its front (v = 1)
 * along z. At every place along it the outline is a rounded box: `half` wide
 * to each side, from `bottom` to `top`, `square` saying how boxy (2 is round),
 * `lean` how much narrower its top is than its waist. All may be numbers or
 * functions of v. Around it, u starts on its right side (+x), is a quarter on
 * top, a half on its left and three quarters underneath.
 */
export function pod(THREE, { length, half, top, bottom, square = 2.6, lean = 0, around = 30, along: rings = 34, x = 0, z = 0, bow = 0 }) {
  const w = fn(half), yt = fn(top), yb = fn(bottom), sq = fn(square), ln = fn(lean), bw = fn(bow);
  const geometry = loft(THREE, around, rings, (u, v) => {
    const [c, s] = squircle(u * TAU, sq(v));
    const mid = (yt(v) + yb(v)) / 2, tall = (yt(v) - yb(v)) / 2;
    return [x + c * w(v) * (1 - ln(v) * Math.max(0, s)) + bw(v), mid + s * tall, z + (v - 0.5) * length];
  }, { flip: true });
  /** How far round the pod is at v, in metres: for laying something on its picture at its true size. */
  geometry.userData.girth = (v) => 2 * (w(v) * 2 + (yt(v) - yb(v))) * 0.86;
  geometry.userData.length = length;
  return geometry;
}

/**
 * A livery: a pod's paint as a picture. `draw(ctx, on)` paints what is on
 * the paint; `on` turns places on the pod into places on the picture:
 * on.x(u), on.y(v), and on.w(metres, v) and on.h(metres) for sizes.
 */
export function livery(THREE, geometry, colour, draw, { size = 512, seed = 1, flake = 5 } = {}) {
  const girth = geometry.userData.girth, length = geometry.userData.length;
  return painted(THREE, size, size, (ctx, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    grain(ctx, w, h, flake, seed);
    const on = { x: (u) => u * w, y: (v) => (1 - v) * h, w: (metres, v) => (metres / girth(v)) * w, h: (metres) => (metres / length) * h, width: w, height: h };
    draw?.(ctx, on);
  });
}

/**
 * A wheel on its axle (the axle is x; +x is the outside). `rim` says what is
 * in the tyre: "ring" (a dark dish with a bright ring), "spokes" or "dish".
 */
export function wheel(THREE, kit, { radius, width, tyre = 0x15161a, rim = "spokes", bright = null, hub = null, spokes = 5, lugs = 0 }) {
  const group = new THREE.Group(), r = radius, half = width / 2, wall = r * 0.3;
  // the tyre: a profile turned round the axle
  const edge = Math.min(half * 0.6, wall * 0.7), profile = [new THREE.Vector2(r - wall, -half * 0.86), new THREE.Vector2(r - wall * 0.55, -half)];
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    profile.push(new THREE.Vector2(r - edge + Math.sin(a) * edge, -half + edge - Math.cos(a) * edge));
  }
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    profile.push(new THREE.Vector2(r - edge + Math.cos(a) * edge, half - edge + Math.sin(a) * edge));
  }
  profile.push(new THREE.Vector2(r - wall * 0.55, half), new THREE.Vector2(r - wall, half * 0.86));
  const rubber = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), kit.rubber(tyre));
  rubber.rotation.z = -Math.PI / 2;
  group.add(rubber);
  if (lugs) {
    // a tread you could climb a wall with: bars across the tyre, in two rows that lean against each other
    const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(half * 1.04, r * 0.11, r * 0.17), kit.rubber(tyre), lugs * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), lean = new THREE.Quaternion(), place = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const axle = new THREE.Vector3(1, 0, 0), out = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < lugs * 2; i++) {
      const row = i % 2 ? 1 : -1, a = ((Math.floor(i / 2) + (row > 0 ? 0.5 : 0)) / lugs) * TAU;
      q.setFromAxisAngle(axle, a).multiply(lean.setFromAxisAngle(out, row * 0.42));
      place.set(row * half * 0.47, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
      tread.setMatrixAt(i, m.compose(place, q, one));
    }
    group.add(tread);
  }
  // what is in it
  const inner = r - wall;
  const dishColour = rim === "ring" ? kit.dark() : hub ?? kit.chrome();
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(inner, inner, width * 0.72, 28), dishColour);
  dish.rotation.z = Math.PI / 2;
  group.add(dish);
  const face = half * 0.74;
  if (rim === "ring") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(inner * 0.72, inner * 0.11, 10, 32), bright ?? kit.gold());
    ring.rotation.y = Math.PI / 2;
    ring.position.x = face;
    group.add(ring);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(inner * 0.3, 16, 10), kit.dark());
    cap.scale.x = 0.45;
    cap.position.x = face;
    group.add(cap);
  } else {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(inner * 0.9, inner * 0.1, 8, 32), bright ?? kit.steel());
    lip.rotation.y = Math.PI / 2;
    lip.position.x = face;
    group.add(lip);
    if (rim === "spokes")
      for (let i = 0; i < spokes; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width * 0.16, inner * 0.92, inner * 0.36), bright ?? kit.steel());
        spoke.position.set(face - width * 0.02, 0, 0);
        const turn = new THREE.Group();
        turn.rotation.x = (i / spokes) * TAU;
        spoke.position.y = inner * 0.46;
        turn.add(spoke);
        group.add(turn);
      }
    const well = new THREE.Mesh(new THREE.CylinderGeometry(inner * 0.9, inner * 0.9, width * 0.06, 24), kit.dark());
    well.rotation.z = Math.PI / 2;
    well.position.x = face - width * 0.1;
    group.add(well);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(inner * 0.27, 16, 10), bright ?? kit.chrome());
    cap.scale.x = 0.5;
    cap.position.x = face;
    group.add(cap);
  }
  return group;
}

/** Every mesh in a thing throws a shadow and takes one. */
export function solid(object) {
  object.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return object;
}

/** Gives back what a thing took from the graphics card: its shapes and its own pictures. What all toys share stays. */
export function scrap(object) {
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!material || material.userData.shared) continue;
      material.map?.dispose();
      material.dispose();
    }
  });
}

/* ------------------------------------------------------------------- a toy */

export class Toy {
  constructor(THREE, id, { sound = "metal", seed = 7 } = {}) {
    this.THREE = THREE;
    this.id = id;
    /** What it sounds like when it is hit: "metal", "plastic" or "rubber". */
    this.sound = sound;
    this.group = new THREE.Group();
    /** Everything that slides and turns when it is hit. */
    this.frame = new THREE.Group();
    /** What rocks on its springs over the wheels. */
    this.body = new THREE.Group();
    this.group.add(this.frame);
    this.frame.add(this.body);
    this.panels = [];
    this.parts = [];
    this.zones = [];
    /** Where smoke and fire come from, in the body's own space. */
    this.vents = [];
    this.lamps = [];
    this.rnd = dice(seed);
    this.shove = new Spring(0, 150, 9);
    this.yaw = new Spring(0, 80, 7);
    this.pitch = new Spring(0, 130, 8);
    this.roll = new Spring(0, 120, 7);
    this.hop = new Spring(0, 320, 13);
    this.squash = new Spring(0, 340, 11);
    /** What it has lost does to how it stands. */
    this.sag = { roll: new Spring(0, 40, 9), pitch: new Spring(0, 40, 9), drop: new Spring(0, 40, 9) };
    this.stage = 0;
    this.shiver = 0;
    this.clock = 0;
    /** The way it is turned to be looked at, in radians. */
    this.facing = 0;
    this.v = new THREE.Vector3();
    this.d = new THREE.Vector3();
    this.dirty = 0;
  }

  /** Bodywork that a punch can push in. `give` is how deep, at most; `paint` its livery, if it can chip. */
  panel(mesh, { give = 0.06, chips = true } = {}) {
    const map = mesh.material.map;
    this.panels.push({ mesh, home: mesh.geometry.attributes.position.array.slice(), give, paint: chips && map?.image?.getContext ? { ctx: map.image.getContext("2d"), map, w: map.image.width, h: map.image.height } : null });
    return mesh;
  }

  /**
   * Something that comes off: at which of the six stages (1 to 6; 7 is "only
   * when it blows up"), how it sounds as it goes, and what its loss does to
   * how the toy stands.
   */
  part(object, stage, { sound = "metal", sag = null, heavy = 1, with: followers = [] } = {}) {
    this.parts.push({ object, stage, sound, sag, heavy, followers, loose: false });
    return object;
  }

  /** A place on its front where a punch can land, in the frame's space. `glass` is a pane there, if any. */
  zone(x, y, z, more = {}) {
    this.zones.push({ at: [x, y, z], ...more });
  }

  /** Where the next punch from that fist lands, in the world: `side` is -1 for Ari's left and 1 for his right. */
  aim(side, out = new this.THREE.Vector3()) {
    const mine = this.zones.filter((zone) => zone.at[0] * side >= -0.02);
    const zone = (mine.length ? mine : this.zones)[Math.floor(this.rnd() * (mine.length || this.zones.length))];
    this.last = zone;
    out.set(zone.at[0] + (this.rnd() - 0.5) * 0.05, zone.at[1] + (this.rnd() - 0.5) * 0.04, zone.at[2]);
    this.frame.updateWorldMatrix(true, false);
    return out.applyMatrix4(this.frame.matrixWorld);
  }

  /**
   * A punch lands at a place in the world, going `dir`: the bodywork there
   * is pushed in, its paint chips, and the whole toy takes the blow.
   * `strength` is 1 for a punch like any other.
   */
  hit(point, dir, strength = 1, side = 0) {
    const T = this.THREE, rnd = this.rnd;
    const radius = 0.09 + 0.03 * strength, depth = 0.019 * strength;
    for (const panel of this.panels) {
      const { mesh, home, give } = panel, pos = mesh.geometry.attributes.position;
      if (!mesh.visible || !mesh.parent) continue;
      mesh.updateWorldMatrix(true, false);
      const inverse = (this.inverse ??= new T.Matrix4()).copy(mesh.matrixWorld).invert();
      const p = this.v.copy(point).applyMatrix4(inverse), d = this.d.copy(dir).transformDirection(inverse);
      const sphere = mesh.geometry.boundingSphere ?? (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
      if (p.distanceTo(sphere.center) > sphere.radius + radius) continue;
      let touched = false, nearest = -1, least = radius;
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - p.x, dy = pos.getY(i) - p.y, dz = pos.getZ(i) - p.z, far = Math.hypot(dx, dy, dz);
        if (far >= radius) continue;
        if (far < least) (least = far), (nearest = i);
        const k = (1 - (far / radius) ** 2) ** 2, push = depth * k * (0.7 + 0.6 * rnd());
        let x = pos.getX(i) + d.x * push + (rnd() - 0.5) * depth * 0.5 * k, y = pos.getY(i) + d.y * push + (rnd() - 0.5) * depth * 0.5 * k, z = pos.getZ(i) + d.z * push + (rnd() - 0.5) * depth * 0.5 * k;
        // no deeper than the metal gives
        const ox = x - home[i * 3], oy = y - home[i * 3 + 1], oz = z - home[i * 3 + 2], off = Math.hypot(ox, oy, oz);
        if (off > give) (x = home[i * 3] + (ox / off) * give), (y = home[i * 3 + 1] + (oy / off) * give), (z = home[i * 3 + 2] + (oz / off) * give);
        pos.setXYZ(i, x, y, z);
        touched = true;
      }
      if (!touched) continue;
      // where the surface closes on itself, both edges moved; make sure they still meet
      const grid = mesh.geometry.userData.grid;
      if (grid && !grid.open) {
        const cols = grid.nu + 1;
        for (let j = 0; j <= grid.nv; j++) pos.setXYZ(j * cols + grid.nu, pos.getX(j * cols), pos.getY(j * cols), pos.getZ(j * cols));
      }
      pos.needsUpdate = true;
      smoothNormals(mesh.geometry);
      if (panel.paint && nearest >= 0) this.#chip(panel, mesh.geometry.attributes.uv.getX(nearest), mesh.geometry.attributes.uv.getY(nearest), strength);
    }
    // and the whole thing takes it: back, round, and down on its springs
    const local = this.v.copy(point);
    this.frame.worldToLocal(local);
    this.shove.kick(-1.5 * strength);
    this.yaw.kick(-local.x * 26 * strength + side * -1.2);
    this.pitch.kick(-3.4 * strength);
    this.roll.kick(local.x * 14 * strength);
    this.hop.kick(0.5 * strength);
    this.squash.kick(4 * strength);
  }

  /** Paint comes off where it was hit: bare metal with a dark edge, and scratches away from it. */
  #chip(panel, u, v, strength) {
    const { ctx, w, h } = panel.paint, rnd = this.rnd, x = u * w, y = (1 - v) * h, size = (5 + rnd() * 9) * (0.7 + 0.5 * strength) * (w / 512);
    for (const dx of x < size * 3 ? [0, w] : x > w - size * 3 ? [0, -w] : [0]) {
      ctx.save();
      ctx.translate(x + dx, y);
      ctx.rotate(rnd() * TAU);
      const blot = (grow, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU, r = size * grow * (0.55 + 0.6 * rnd());
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
        }
        ctx.fill();
      };
      blot(1.25, "rgba(20,20,24,0.55)");
      blot(1, `rgb(${150 + rnd() * 40},${154 + rnd() * 40},${160 + rnd() * 40})`);
      ctx.strokeStyle = "rgba(205,208,214,0.75)";
      ctx.lineWidth = 0.8 + rnd();
      for (let i = 0; i < 3; i++) {
        const a = rnd() * TAU, l = size * (1.5 + rnd() * 2.5);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * size * 0.4, Math.sin(a) * size * 0.4);
        ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
        ctx.stroke();
      }
      ctx.restore();
    }
    this.dirty = Math.max(this.dirty, 0.001);
    panel.paint.stale = true;
  }

  /**
   * The whole of it is more battered than before: dents wherever, deeper the
   * worse it has got, not only where the fists landed. Once per stage.
   */
  batter(stage) {
    const rnd = this.rnd;
    for (const panel of this.panels) {
      const { mesh, home, give } = panel, pos = mesh.geometry.attributes.position, sphere = mesh.geometry.boundingSphere ?? (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
      const dents = 2 + stage, reach = sphere.radius * (0.22 + 0.04 * stage), deep = give * (0.1 + 0.05 * stage);
      for (let k = 0; k < dents; k++) {
        const at = Math.floor(rnd() * pos.count), ax = pos.getX(at), ay = pos.getY(at), az = pos.getZ(at);
        // pushed in towards its own middle, and a little down
        let dx = sphere.center.x - ax, dy = sphere.center.y - ay - reach * 0.3, dz = sphere.center.z - az;
        const dl = Math.hypot(dx, dy, dz) || 1;
        dx /= dl; dy /= dl; dz /= dl;
        for (let i = 0; i < pos.count; i++) {
          const far = Math.hypot(pos.getX(i) - ax, pos.getY(i) - ay, pos.getZ(i) - az);
          if (far >= reach) continue;
          const push = deep * (1 - (far / reach) ** 2) ** 2 * (0.6 + 0.8 * rnd());
          let x = pos.getX(i) + dx * push, y = pos.getY(i) + dy * push, z = pos.getZ(i) + dz * push;
          const ox = x - home[i * 3], oy = y - home[i * 3 + 1], oz = z - home[i * 3 + 2], off = Math.hypot(ox, oy, oz);
          if (off > give) (x = home[i * 3] + (ox / off) * give), (y = home[i * 3 + 1] + (oy / off) * give), (z = home[i * 3 + 2] + (oz / off) * give);
          pos.setXYZ(i, x, y, z);
        }
      }
      const grid = mesh.geometry.userData.grid;
      if (grid && !grid.open) {
        const cols = grid.nu + 1;
        for (let j = 0; j <= grid.nv; j++) pos.setXYZ(j * cols + grid.nu, pos.getX(j * cols), pos.getY(j * cols), pos.getZ(j * cols));
      }
      pos.needsUpdate = true;
      smoothNormals(mesh.geometry);
    }
  }

  /** Soot over everything: how burnt it looks, from 0 to 1, laid on once per stage. */
  scorch(amount) {
    for (const panel of this.panels) {
      if (!panel.paint) continue;
      const { ctx, w, h } = panel.paint, rnd = this.rnd;
      for (let i = 0; i < 5 + amount * 9; i++) {
        const x = rnd() * w, y = rnd() * h, r = (30 + rnd() * 70) * (w / 512);
        const soot = ctx.createRadialGradient(x, y, 0, x, y, r);
        soot.addColorStop(0, `rgba(14,12,12,${0.22 + amount * 0.35})`);
        soot.addColorStop(1, "rgba(14,12,12,0)");
        ctx.fillStyle = soot;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      panel.paint.stale = true;
    }
  }

  /**
   * It has got worse: `stage` is how many of the six times that has happened.
   * Every part that is due comes off, and `loose(part)` is told so that the
   * stage can let it fly.
   */
  worsen(stage, loose) {
    for (const part of this.parts) {
      if (part.loose || part.stage > stage) continue;
      this.shed(part, loose);
    }
    this.stage = stage;
    this.shiver = Math.max(this.shiver, stage >= 6 ? 1 : stage >= 5 ? 0.45 : 0);
    if (stage >= 3) this.scorch((stage - 2) / 4);
    this.onStage?.(stage);
  }

  shed(part, loose) {
    part.loose = true;
    if (part.sag) for (const key in part.sag) this.sag[key].target += part.sag[key];
    this.panels = this.panels.filter((panel) => panel.mesh !== part.object && !part.followers.includes(panel.mesh));
    loose?.(part);
  }

  /** Everything it still has comes off at once. */
  burst(loose) {
    for (const part of this.parts) if (!part.loose) this.shed(part, loose);
  }

  update(dt) {
    this.clock += dt;
    const s = this.shiver, t = this.clock;
    const shake = s ? Math.sin(t * 71) * 0.006 * s : 0;
    this.frame.position.set(shake, this.hop.step(dt) * 0.012 * -1 + Math.abs(this.hop.value) * 0.004, this.shove.step(dt) * 0.03);
    this.frame.rotation.set(0, this.facing + this.yaw.step(dt) * 0.02, 0);
    const sagRoll = this.sag.roll.step(dt), sagPitch = this.sag.pitch.step(dt), drop = this.sag.drop.step(dt);
    this.body.position.y = -drop + (s ? Math.sin(t * 93) * 0.004 * s : 0);
    this.body.rotation.set(this.pitch.step(dt) * 0.02 + sagPitch, 0, this.roll.step(dt) * 0.022 + sagRoll + (s ? Math.sin(t * 57) * 0.012 * s : 0));
    const q = this.squash.step(dt) * 0.012;
    this.body.scale.set(1 + q * 0.5, 1 - q, 1 - q * 0.6);
    // paint that changed is sent to the graphics card a few times a second, not after every punch
    this.dirty += dt;
    if (this.dirty > 0.11) {
      this.dirty = 0;
      for (const panel of this.panels) if (panel.paint?.stale) (panel.paint.map.needsUpdate = true), (panel.paint.stale = false);
    }
  }
}

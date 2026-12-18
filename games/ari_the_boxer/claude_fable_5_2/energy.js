// Ari the Boxer — the strength a fist gathers while it is held back, where it can be seen.
//
// A glow on the fist, a flame of light round it that streams upward, small lightning that jumps off it, motes of
// light that are drawn into it, and a ring round it that closes as it fills; and once the fist is more than half
// full, the same flame round all of him. All of it is light added to the picture, and all of it grows with how
// much the fist has gathered (0 to 1). When the fist is let go the light goes with it, and what it does where it
// lands is the stage's business.
//
// It is gold: the ring's canvas is blue, and nothing shows on blue as gold does.
import { TAU, BRIGHTEST, clamp, lerp, dice, glow } from "./make.js?v=2";

/** What the light is made of: gold at its edge, almost white inside; `out` is what a spark of it dies away as. */
export const TINT = { rim: [1, 0.66, 0.1], core: [1, 0.96, 0.78], out: [1, 0.3, 0] };

const VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// A flame without a picture: two layers of noise that run upward eat at the edge of a drop, which is widest at what
// burns (a third of the way up the picture) and narrows above it. Its edge is the brightest of it, as a flame's is;
// `uHeart` says how much of a white heart it has, `uTaper` how quickly it narrows.
const FLAME = `
uniform float uTime;
uniform float uAmount;
uniform float uFull;
uniform float uSee;
uniform float uHeart;
uniform float uTaper;
uniform vec3 uRim;
uniform vec3 uCore;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y * 3.0 - 1.0);
  float up = max(p.y, 0.0);
  float n = noise(vec2(p.x * 4.0, p.y * 1.7 - uTime * 3.6)) * 0.62 + noise(vec2(p.x * 8.5 + 3.1, p.y * 3.6 - uTime * 6.3)) * 0.38;
  float wide = max(0.12, 1.0 - up * uTaper);
  float far = length(vec2(p.x / wide, p.y < 0.0 ? p.y * 1.35 : p.y * 0.56));
  float edge = far + (n - 0.5) * (0.5 + up * 0.75);
  float fill = smoothstep(0.98, 0.8, edge);
  float rim = fill * smoothstep(0.3, 0.82, edge);
  float heart = smoothstep(0.6, 0.0, far) * uHeart;
  float fade = smoothstep(2.0, 1.15, p.y) * smoothstep(1.0, 0.8, abs(p.x));
  vec3 colour = (uRim * (0.5 * fill + 1.5 * rim) + uCore * heart * heart * 0.8) * (0.75 + 0.6 * uAmount + 0.5 * uFull);
  float a = (0.3 * fill + 0.7 * rim + 0.8 * heart) * fade * uSee;
  gl_FragColor = vec4(min(colour, vec3(${BRIGHTEST.toFixed(1)})), min(a, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const ARCS = 5, POINTS = 7;

export class Energy {
  /** @param fx the stage's sparks and rings (fx.js): the motes are its points of light */
  constructor(THREE, scene, fx) {
    const T = (this.THREE = THREE);
    this.fx = fx;
    this.rnd = dice(808);
    /** How much the fist has gathered, as told; and how much of it is showing, which runs after that. */
    this.amount = 0;
    this.shown = 0;
    this.holding = false;
    this.flying = false;
    this.full = 0; // a pulse when it fills, dying away
    this.see = 1; // how much of its light is shown (see `plain`)
    this.wasFull = false;
    this.clock = 0;
    this.motes = 0;
    this.around = 0; // how much of the flame round all of him is showing
    this.sinceArcs = 1;
    this.at = new T.Vector3();
    this.group = new T.Group();
    this.group.visible = false;
    scene.add(this.group);
    const soft = glow(T, { size: 128, stops: [[0, 1], [0.2, 0.55], [0.55, 0.14], [1, 0]] });
    const light = (more) => ({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, ...more });

    // ---- the glow: a halo behind the fist, and a small hot middle that shines through it
    this.halo = new T.Sprite(new T.SpriteMaterial(light({ map: soft, color: new T.Color(...TINT.rim) })));
    this.halo.renderOrder = 6;
    this.heart = new T.Sprite(new T.SpriteMaterial(light({ map: soft, color: new T.Color(...TINT.core), depthTest: false })));
    this.heart.renderOrder = 9;
    // ---- the flame, turned to whoever looks
    const flame = (heart, taper) =>
      new T.Mesh(
        new T.PlaneGeometry(1, 1).translate(0, 1 / 6, 0), // what burns is a third of the way up
        new T.ShaderMaterial(light({ uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uFull: { value: 0 }, uSee: { value: 0 }, uHeart: { value: heart }, uTaper: { value: taper }, uRim: { value: new T.Color(...TINT.rim) }, uCore: { value: new T.Color(...TINT.core) } }, vertexShader: VERTEX, fragmentShader: FLAME, side: T.DoubleSide })),
      );
    this.flame = flame(1, 0.42);
    this.flame.renderOrder = 7;
    // ---- and the same round all of him, once the fist is more than half full: it stands in him, so that he
    // hides the middle of it and it shows round his outline
    this.aura = flame(0, 0.27);
    this.aura.renderOrder = 4;
    this.aura.visible = false;
    scene.add(this.aura);
    // ---- the ring that closes as the fist fills, over a faint one that shows how far there is to go
    const ringShape = (inner, outer) => new T.RingGeometry(inner, outer, 64, 1, Math.PI / 2, -TAU);
    this.gauge = new T.Mesh(ringShape(0.089, 0.1), new T.MeshBasicMaterial(light({ color: new T.Color(1, 0.8, 0.3).multiplyScalar(1.6), depthTest: false, side: T.DoubleSide })));
    this.track = new T.Mesh(ringShape(0.0915, 0.0975), new T.MeshBasicMaterial(light({ color: new T.Color(...TINT.rim), opacity: 0.22, depthTest: false, side: T.DoubleSide })));
    this.gauge.renderOrder = this.track.renderOrder = 9;
    // ---- lightning: a few ribbons that are made anew many times a second
    const places = new Float32Array(ARCS * POINTS * 2 * 3), index = [];
    for (let a = 0; a < ARCS; a++)
      for (let i = 0; i < POINTS - 1; i++) {
        const k = (a * POINTS + i) * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    const arcs = new T.BufferGeometry();
    arcs.setAttribute("position", new T.BufferAttribute(places, 3).setUsage(T.DynamicDrawUsage));
    arcs.setIndex(index);
    this.arcs = new T.Mesh(arcs, new T.MeshBasicMaterial(light({ color: new T.Color(1, 0.95, 0.7).multiplyScalar(1.9), side: T.DoubleSide })));
    this.arcs.frustumCulled = false;
    this.arcs.renderOrder = 8;
    this.group.add(this.halo, this.flame, this.arcs, this.track, this.gauge, this.heart);
    // ---- and its light on the canvas under it
    this.pool = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(light({ map: soft, color: new T.Color(...TINT.rim), opacity: 0 })));
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.renderOrder = 3;
    this.pool.visible = false;
    scene.add(this.pool);
    this.a = new T.Vector3();
    this.b = new T.Vector3();
    this.c = new T.Vector3();
  }

  /**
   * Where the picture is drawn straight onto the screen, light added to what is there is white at once: the canvas
   * is bright, and a screen holds no more than white. There the flame, the glow and the ring are laid over the
   * picture instead of added to it, so that they stay gold.
   */
  plain(on) {
    const T = this.THREE;
    this.see = on ? 0.8 : 1;
    for (const part of [this.halo, this.flame, this.aura, this.pool, this.gauge, this.track]) {
      part.material.blending = on ? T.NormalBlending : T.AdditiveBlending;
      part.material.needsUpdate = true;
    }
  }

  /** A fist is held back and has gathered this much (0 to 1). Said again with every picture while it is held. */
  hold(amount) {
    this.amount = clamp(amount, 0, 1);
    this.holding = true;
    this.flying = false;
  }
  /** The fist is let go: the light goes with it until it is `spent`. */
  let() {
    this.holding = false;
    this.flying = true;
  }
  /** It has landed, or was lowered again: the light dies away. */
  spent() {
    this.holding = this.flying = false;
    this.amount = 0;
  }

  /** Lightning from the fist: each ribbon from a place on it to another, or out into the air, by a crooked way. */
  #strike(camera) {
    const places = this.arcs.geometry.attributes.position, r = this.rnd, e = this.shown;
    const toEye = this.c.copy(camera.position).sub(this.at).normalize();
    const lit = e < 0.12 ? 0 : Math.min(ARCS, 1 + Math.floor(e * ARCS + r() * 1.2));
    for (let arc = 0; arc < ARCS; arc++) {
      const on = arc < lit, reach = r() < 0.35 + 0.3 * this.full;
      // from a place on the fist…
      const u = r() * TAU, v = Math.acos(2 * r() - 1), near = 0.045 + 0.02 * e;
      const from = this.a.set(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
      // …to another, or straight out
      const to = this.b.set(r() - 0.5, r() - 0.3, r() - 0.5).normalize();
      if (!reach) to.lerp(from, 0.35).normalize();
      const far = reach ? near + 0.03 + 0.07 * e * r() : near * (1 + 0.5 * r()), thick = on ? (0.0015 + 0.0018 * e) * (reach ? 1.2 : 1) : 0;
      let px = 0, py = 0, pz = 0;
      for (let i = 0; i < POINTS; i++) {
        const t = i / (POINTS - 1), wild = Math.sin(t * Math.PI) * (reach ? 0.04 + 0.04 * e : 0.034);
        const dx = lerp(from.x, to.x, t), dy = lerp(from.y, to.y, t), dz = lerp(from.z, to.z, t), l = Math.hypot(dx, dy, dz) || 1, d = lerp(near, far, t) + Math.sin(t * Math.PI) * 0.02;
        const x = (dx / l) * d + (r() - 0.5) * wild, y = (dy / l) * d + (r() - 0.5) * wild, z = (dz / l) * d + (r() - 0.5) * wild;
        // the ribbon's width lies across the way it runs, as seen from where the camera is
        let sx = (y - py) * toEye.z - (z - pz) * toEye.y, sy = (z - pz) * toEye.x - (x - px) * toEye.z, sz = (x - px) * toEye.y - (y - py) * toEye.x;
        if (i === 0) (sx = toEye.y), (sy = -toEye.x), (sz = 0);
        const sl = Math.hypot(sx, sy, sz) || 1, w = (thick * (0.35 + 0.65 * Math.sin(t * Math.PI))) / sl, k = (arc * POINTS + i) * 2;
        places.setXYZ(k, x + sx * w, y + sy * w, z + sz * w);
        places.setXYZ(k + 1, x - sx * w, y - sy * w, z - sz * w);
        (px = x), (py = y), (pz = z);
      }
    }
    places.needsUpdate = true;
  }

  /**
   * Moves it on by `dt` seconds. `fist` is where the knuckles are in the world, `body` where the middle of him
   * is. Returns true at the moment the fist has filled.
   */
  update(dt, fist, body, camera, calm = false) {
    this.clock = (this.clock + dt) % 64;
    const goal = this.holding || this.flying ? this.amount : 0;
    // it comes quickly and goes more quickly still
    this.shown += (goal - this.shown) * Math.min(1, dt * (goal > this.shown ? 22 : 16));
    if (this.shown < 0.004 && !goal) this.shown = 0;
    const e = this.shown, on = e > 0;
    this.group.visible = this.pool.visible = on;
    if (!on) this.aura.visible = false;
    const filled = this.holding && this.amount >= 1;
    const just = filled && !this.wasFull;
    this.wasFull = filled;
    if (just) this.full = 1;
    this.full = Math.max(filled ? 0.35 : 0, this.full - dt * 2.6);
    if (!on) return just;

    const at = this.at.copy(fist), full = this.full, flick = 0.9 + 0.1 * Math.sin(this.clock * 47) + (calm ? 0 : 0.06 * Math.sin(this.clock * 113)), see = this.see;
    this.group.position.copy(at);
    const big = (0.15 + 0.17 * e + 0.07 * full) * flick, bright = 0.9 + 0.4 * e + 0.25 * full;
    this.halo.scale.set(big, big, 1);
    this.halo.material.opacity = (0.3 + 0.35 * e) * see;
    this.halo.material.color.setRGB(TINT.rim[0] * bright, TINT.rim[1] * bright, TINT.rim[2] * bright);
    const small = (0.05 + 0.055 * e + 0.035 * full) * flick;
    this.heart.scale.set(small, small, 1);
    this.heart.material.opacity = (0.2 + 0.26 * e + 0.16 * full) * see;
    const flame = this.flame, u = flame.material.uniforms;
    flame.quaternion.copy(camera.quaternion);
    flame.scale.set(0.15 + 0.13 * e + 0.03 * full, 0.27 + 0.33 * e + 0.07 * full, 1);
    u.uTime.value = this.clock;
    u.uAmount.value = e;
    u.uFull.value = full;
    u.uSee.value = (0.4 + 0.6 * e) * see;
    // round all of him: nothing below half, then more and more
    const all = this.holding ? clamp((e - 0.5) / 0.5, 0, 1) : 0, aura = this.aura, v = aura.material.uniforms;
    this.around += (all - this.around) * Math.min(1, dt * (all > this.around ? 10 : 20));
    aura.visible = this.around > 0.01;
    if (aura.visible) {
      aura.position.copy(body);
      aura.quaternion.copy(camera.quaternion);
      aura.scale.set(0.74 + 0.06 * full, 1.12 + 0.22 * this.around + 0.1 * full, 1);
      v.uTime.value = this.clock * 0.8 + 7;
      v.uAmount.value = 0.3 * this.around;
      v.uFull.value = 0.4 * full;
      v.uSee.value = ((calm ? 0.22 : 0.36) * this.around + 0.14 * full) * see;
    }
    for (const ring of [this.gauge, this.track]) ring.quaternion.copy(camera.quaternion);
    this.gauge.geometry.setDrawRange(0, Math.round(64 * clamp(this.holding ? this.amount : e, 0, 1)) * 6);
    this.gauge.scale.setScalar(1 + 0.22 * full);
    this.track.material.opacity = this.holding ? 0.22 : 0.22 * e;
    this.gauge.visible = this.track.visible = this.holding;

    this.sinceArcs += dt;
    if (this.sinceArcs > (calm ? 0.12 : 0.045)) {
      this.sinceArcs = 0;
      this.#strike(camera);
    }
    this.arcs.material.opacity = (0.55 + 0.45 * e) * (0.5 + 0.5 * see);

    // motes of light, drawn into the fist while it is held, and left behind it when it flies
    this.motes += dt * (this.holding ? 14 + 36 * e : this.flying ? 160 : 0);
    const r = this.rnd;
    while (this.motes > 1) {
      this.motes--;
      const hot = 0.9 + 0.9 * r(), c0 = [TINT.rim[0] * hot, TINT.rim[1] * hot, TINT.rim[2] * hot, 0.95], c1 = [TINT.core[0] * 1.3, TINT.core[1] * 1.3, TINT.core[2] * 1.3, 0];
      if (this.flying) {
        this.fx.light.add(at.x + (r() - 0.5) * 0.05, at.y + (r() - 0.5) * 0.05, at.z + (r() - 0.5) * 0.05, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, 0.6 + r() * 0.8, 0.12 + r() * 0.14, 0.05 + 0.05 * e, 0.01, c0, [TINT.out[0], TINT.out[1], TINT.out[2], 0], 0, 2);
        continue;
      }
      const a = r() * TAU, b = Math.acos(2 * r() - 1), far = 0.2 + 0.2 * r() + 0.12 * e, life = 0.2 + 0.14 * r();
      const x = Math.sin(b) * Math.cos(a) * far, y = Math.cos(b) * far * 0.8 - 0.06, z = Math.sin(b) * Math.sin(a) * far;
      this.fx.light.add(at.x + x, at.y + y, at.z + z, -x / life, -y / life, -z / life, life, 0.026 + 0.02 * r() + 0.014 * e, 0.008, c0, c1);
    }

    // what it lights on the canvas
    this.pool.position.set(at.x, 0.012, at.z);
    this.pool.scale.setScalar(0.6 + 0.8 * e + 0.3 * full);
    this.pool.material.opacity = (0.05 + 0.12 * e + 0.08 * full) * flick * see;
    return just;
  }
}

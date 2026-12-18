// Ari the Boxer — what flies: sparks, flakes of paint, splinters of glass,
// smoke, fire, the star where a punch lands, and the parts that come off.
//
// Sparks, smoke and fire are points of light or of soot, each with a place, a
// speed and a short life, moved here and drawn in one go. What comes off a
// toy is the part itself: it is handed over, flies, hits the canvas, bounces
// and lies there until it is swept away.
import { TAU, BRIGHTEST, clamp, lerp, dice, painted, glow } from "./make.js?v=2";
import { scrap } from "./toykit.js?v=2";

const VERTEX = `
attribute vec4 aColor;
attribute float aSize;
uniform float uScale;
varying vec4 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / max(0.1, -mv.z);
}`;
const FRAGMENT = `
uniform sampler2D uMap;
varying vec4 vColor;
void main() {
  float a = texture2D(uMap, gl_PointCoord).a * vColor.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(min(vColor.rgb, vec3(${BRIGHTEST.toFixed(1)})), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** A cloud of points, each living for a moment: `glowing` ones add their light to the picture, the others cover it. */
export class Cloud {
  constructor(THREE, count, map, glowing) {
    this.count = count;
    this.next = 0;
    this.alive = 0;
    const n = count;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 4);
    this.size = new Float32Array(n);
    // per point: age, life, size at birth, size at death, gravity, drag, and its colour at birth and at death
    this.age = new Float32Array(n);
    this.life = new Float32Array(n);
    this.s0 = new Float32Array(n);
    this.s1 = new Float32Array(n);
    this.fall = new Float32Array(n);
    this.drag = new Float32Array(n);
    this.c0 = new Float32Array(n * 4);
    this.c1 = new Float32Array(n * 4);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(this.col, 4));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1));
    this.material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map }, uScale: { value: 600 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = glowing ? 6 : 5;
  }
  /** One point: where, how fast, how long, how big at first and at last, its colours [r, g, b, a] at first and at last. */
  add(x, y, z, vx, vy, vz, life, s0, s1, c0, c1, fall = 0, drag = 0) {
    const i = this.next;
    this.next = (i + 1) % this.count;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.age[i] = 0; this.life[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.fall[i] = fall; this.drag[i] = drag;
    for (let k = 0; k < 4; k++) (this.c0[i * 4 + k] = c0[k]), (this.c1[i * 4 + k] = c1[k]);
  }
  update(dt) {
    const { pos, vel, col, size, age, life } = this;
    for (let i = 0; i < this.count; i++) {
      if (life[i] <= 0) continue;
      age[i] += dt;
      const t = age[i] / life[i];
      if (t >= 1) {
        life[i] = 0;
        size[i] = 0;
        col[i * 4 + 3] = 0;
        continue;
      }
      const slow = Math.max(0, 1 - this.drag[i] * dt);
      vel[i * 3] *= slow; vel[i * 3 + 1] = vel[i * 3 + 1] * slow - this.fall[i] * dt; vel[i * 3 + 2] *= slow;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      size[i] = lerp(this.s0[i], this.s1[i], t);
      for (let k = 0; k < 4; k++) col[i * 4 + k] = lerp(this.c0[i * 4 + k], this.c1[i * 4 + k], t);
    }
    const g = this.points.geometry.attributes;
    g.position.needsUpdate = g.aColor.needsUpdate = g.aSize.needsUpdate = true;
  }
}

/** A puff of smoke: several soft balls run together. */
function puff(THREE) {
  return painted(THREE, 128, 128, (ctx, w) => {
    const rnd = dice(5);
    for (let i = 0; i < 14; i++) {
      const x = w / 2 + (rnd() - 0.5) * w * 0.42, y = w / 2 + (rnd() - 0.5) * w * 0.42, r = w * (0.16 + rnd() * 0.16);
      const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
      fill.addColorStop(0, "rgba(255,255,255,0.5)");
      fill.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, w);
    }
  });
}

/** The star that flashes where a punch lands, as in every comic. */
function star(THREE) {
  return painted(THREE, 256, 256, (ctx, w) => {
    ctx.translate(w / 2, w / 2);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    halo.addColorStop(0, "rgba(255,255,255,0.9)");
    halo.addColorStop(0.35, "rgba(255,255,255,0.25)");
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-w / 2, -w / 2, w, w);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    const rnd = dice(12);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU, r = i % 2 ? w * 0.13 : w * (0.3 + rnd() * 0.18);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
  });
}

const UP = [0, 1, 0];

export class Fx {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.rnd = dice(31337);
    this.light = new Cloud(THREE, 900, glow(THREE, { size: 64, stops: [[0, 1], [0.25, 0.7], [1, 0]] }), true);
    this.soot = new Cloud(THREE, 260, puff(THREE), false);
    scene.add(this.soot.points, this.light.points);

    // ---- stars and rings: flat pictures that face the camera, or lie on the floor
    const starMap = star(THREE), ringMap = painted(THREE, 256, 256, (ctx, w) => {
      const fill = ctx.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
      fill.addColorStop(0, "rgba(255,255,255,0)");
      fill.addColorStop(0.78, "rgba(255,255,255,0.9)");
      fill.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, w);
    });
    this.stars = Array.from({ length: 6 }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: starMap, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      sprite.renderOrder = 8;
      sprite.visible = false;
      scene.add(sprite);
      return { sprite, age: 1, life: 0.1, size: 0.3 };
    });
    this.rings = Array.from({ length: 4 }, () => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide }));
      mesh.renderOrder = 7;
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, age: 1, life: 0.4, from: 0.2, to: 2 };
    });

    // ---- splinters: small blocks in a toy's colours
    const block = new THREE.BoxGeometry(1, 1, 1);
    this.bits = new THREE.InstancedMesh(block, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35 }), 180);
    this.bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bits.castShadow = true;
    this.bits.frustumCulled = false;
    this.bit = Array.from({ length: 180 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), spin: new THREE.Vector3(), turn: new THREE.Euler(), size: new THREE.Vector3(), age: 0 }));
    this.nextBit = 0;
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.zero = new THREE.Vector3(0, 0, 0);
    this.s = new THREE.Vector3();
    const colour = new THREE.Color(0), nothing = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 180; i++) (this.bits.setColorAt(i, colour), this.bits.setMatrixAt(i, nothing));
    scene.add(this.bits);

    /** The parts that came off, flying or lying. */
    this.loose = [];
    /** How far the canvas reaches from the middle of the ring: past it, things fall off. */
    this.floor = { cx: 0, cz: -0.55, half: 2.1 };
    this.colour = new THREE.Color();
  }

  /* ---------------------------------------------------------------- small */

  /** Sparks off a place, mostly along `dir` (three numbers). `tint` is their colour, `last` what they go out as. */
  sparks(p, dir, count = 10, power = 1, tint = [1, 0.78, 0.35], last = [tint[0] * 1.5, tint[1] * 0.4, 0]) {
    const r = this.rnd;
    for (let i = 0; i < count; i++) {
      const speed = (1.2 + r() * 3.2) * power, spread = 1.1;
      const vx = dir[0] * speed * 0.5 + (r() - 0.5) * speed * spread, vy = dir[1] * speed * 0.5 + (r() - 0.2) * speed * spread, vz = dir[2] * speed * 0.5 + (r() - 0.5) * speed * spread;
      const hot = 2.2 + r() * 2.5;
      this.light.add(p.x, p.y, p.z, vx, vy, vz, 0.25 + r() * 0.45, 0.03 + r() * 0.03, 0.006, [tint[0] * hot, tint[1] * hot, tint[2] * hot, 1], [last[0], last[1], last[2], 0], 6.5, 1.2);
    }
  }

  /** Flakes of paint or crumbs of plastic, in a colour (a number). */
  flakes(p, colour, count = 6, power = 1) {
    for (let i = 0; i < count; i++) this.#bit(p, colour, 0.008 + this.rnd() * 0.014, 1.1 * power, 0.9);
  }

  /** Splinters of glass. */
  glass(p, count = 14, tint = [0.7, 1, 0.95]) {
    const r = this.rnd;
    for (let i = 0; i < count; i++) {
      const speed = 0.8 + r() * 2.4;
      this.light.add(p.x + (r() - 0.5) * 0.1, p.y + (r() - 0.5) * 0.06, p.z + (r() - 0.5) * 0.1, (r() - 0.5) * speed * 1.6, r() * speed, (r() - 0.2) * speed * 1.4, 0.5 + r() * 0.5, 0.035, 0.012, [tint[0] * 2.2, tint[1] * 2.2, tint[2] * 2.2, 0.95], [tint[0], tint[1], tint[2], 0], 7, 0.6);
    }
  }

  /** A puff of smoke: pale from something that is only hurt, black from something that burns. */
  smoke(p, dark = 0, size = 1) {
    const r = this.rnd, grey = lerp(0.62, 0.05, dark);
    this.soot.add(p.x + (r() - 0.5) * 0.05, p.y, p.z + (r() - 0.5) * 0.05, (r() - 0.5) * 0.25, 0.5 + r() * 0.5, (r() - 0.5) * 0.25 - 0.1, 1 + r() * 0.9, 0.1 * size, (0.45 + r() * 0.3) * size, [grey, grey, grey * 1.05, 0.5 + dark * 0.25], [grey * 0.7, grey * 0.7, grey * 0.75, 0], -0.25, 0.6);
  }

  /** A tongue of flame. */
  flame(p, size = 1) {
    const r = this.rnd;
    this.light.add(p.x + (r() - 0.5) * 0.07 * size, p.y, p.z + (r() - 0.5) * 0.07 * size, (r() - 0.5) * 0.3, 0.7 + r() * 0.9, (r() - 0.5) * 0.3, 0.28 + r() * 0.3, (0.13 + r() * 0.08) * size, 0.02, [2.3, 1.05 + r() * 0.55, 0.18, 0.7], [1.6, 0.15, 0, 0], -1.2, 1.5);
  }

  /** The star where a punch lands. `size` is its width in metres, `colour` three numbers. */
  pow(p, size = 0.34, colour = [1, 0.9, 0.5]) {
    const star = this.stars.reduce((old, s) => (s.age / s.life > old.age / old.life ? s : old));
    star.age = 0;
    star.life = 0.11;
    star.size = size * (0.85 + this.rnd() * 0.3);
    star.sprite.position.copy(p);
    star.sprite.material.color.setRGB(colour[0] * 1.7, colour[1] * 1.7, colour[2] * 1.7);
    star.sprite.material.rotation = this.rnd() * TAU;
    star.sprite.visible = true;
  }

  /** A ring of light that widens: flat on the floor (`lying`), or facing whoever looks. */
  ring(p, from, to, life = 0.4, colour = [1, 0.85, 0.6], lying = true) {
    const ring = this.rings.reduce((old, s) => (s.age / s.life > old.age / old.life ? s : old));
    Object.assign(ring, { age: 0, life, from, to, lying });
    ring.mesh.position.copy(p);
    ring.mesh.rotation.set(lying ? -Math.PI / 2 : 0, 0, 0);
    ring.mesh.material.color.setRGB(colour[0] * 2, colour[1] * 2, colour[2] * 2);
    ring.mesh.visible = true;
  }

  #bit(p, colour, size, power, life) {
    const r = this.rnd, i = this.nextBit;
    this.nextBit = (i + 1) % this.bit.length;
    const bit = this.bit[i];
    bit.life = life * (0.7 + r() * 0.6);
    bit.age = 0;
    bit.p.set(p.x + (r() - 0.5) * 0.06, p.y + (r() - 0.5) * 0.06, p.z + (r() - 0.5) * 0.06);
    bit.v.set((r() - 0.5) * 3 * power, (0.8 + r() * 3.2) * power, (r() - 0.3) * 3 * power);
    bit.spin.set((r() - 0.5) * 30, (r() - 0.5) * 30, (r() - 0.5) * 30);
    bit.turn.set(r() * 6, r() * 6, r() * 6);
    bit.size.set(size * (0.6 + r()), size * (0.4 + r() * 0.6), size * (0.6 + r()));
    this.bits.setColorAt(i, this.colour.set(colour));
    this.bits.instanceColor.needsUpdate = true;
  }

  /* ------------------------------------------------------------------ big */

  /**
   * A part that came off: it flies from where it is, turns, falls, bounces on
   * the canvas and lies there. `velocity` and `spin` are three numbers each.
   */
  fling(object, velocity, spin, heavy = 1, bounced = null) {
    this.scene.attach(object);
    const box = new this.THREE.Box3().setFromObject(object), size = box.getSize(new this.THREE.Vector3());
    this.loose.push({ object, v: new this.THREE.Vector3(...velocity), spin: new this.THREE.Vector3(...spin), rest: Math.max(0.012, Math.min(size.x, size.y, size.z) * 0.5), heavy, bounced, age: 0, still: 0, gone: -1, scale: object.scale.clone() });
    if (this.loose.length > 70) this.#drop(this.loose.shift());
  }

  #drop(part) {
    part.object.removeFromParent();
    scrap(part.object);
  }

  /** Something blows up: a flash, a ball of fire, smoke, sparks, splinters in its colours, and a ring across the floor. */
  explode(p, size = 1, colours = [0xffffff]) {
    const r = this.rnd;
    this.light.add(p.x, p.y, p.z, 0, 0, 0, 0.1, 0.5 * size, 2.2 * size, [5, 4.2, 3, 0.9], [3, 1.2, 0.2, 0]);
    for (let i = 0; i < 24; i++) {
      const a = r() * TAU, up = r() * 1.2 - 0.2, speed = (0.5 + r() * 2.1) * size;
      this.light.add(p.x, p.y, p.z, Math.cos(a) * speed, up * speed, Math.sin(a) * speed, 0.32 + r() * 0.42, 0.22 * size, (0.42 + r() * 0.4) * size, [3, 1.4 + r() * 0.7, 0.25, 0.7], [0.9, 0.08, 0, 0], -0.8, 3);
    }
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU, speed = (0.4 + r() * 1.5) * size;
      this.soot.add(p.x, p.y, p.z, Math.cos(a) * speed, 0.5 + r() * 1.6, Math.sin(a) * speed, 1.5 + r() * 1.3, 0.35 * size, (1.1 + r() * 0.8) * size, [0.07, 0.06, 0.06, 0.75], [0.16, 0.15, 0.16, 0], -0.2, 1.4);
    }
    this.sparks(p, UP, 70, 1.9 * size);
    for (let i = 0; i < 80; i++) this.#bit(p, colours[Math.floor(r() * colours.length)], 0.018 + r() * 0.034, 1.25 * size, 2.6);
    this.ring(p, 0.3 * size, 3.6 * size, 0.55, [0.5, 0.4, 0.25], true);
    this.ring(p, 0.2 * size, 2.4 * size, 0.3, [0.55, 0.5, 0.42], false);
  }

  /** A rocket bursts, high up: a ball of stars in a few colours that hang and fall. */
  firework(p, colours, size = 1) {
    const r = this.rnd;
    this.light.add(p.x, p.y, p.z, 0, 0, 0, 0.14, 0.4 * size, 2.2 * size, [6, 6, 6, 1], [2, 2, 2, 0]);
    for (let i = 0; i < 120; i++) {
      const c = this.colour.set(colours[i % colours.length]), a = r() * TAU, b = Math.acos(2 * r() - 1), speed = (1.6 + r() * 0.5) * size;
      this.light.add(p.x, p.y, p.z, Math.sin(b) * Math.cos(a) * speed, Math.cos(b) * speed, Math.sin(b) * Math.sin(a) * speed, 0.9 + r() * 0.7, 0.07, 0.02, [c.r * 4, c.g * 4, c.b * 4, 1], [c.r, c.g, c.b, 0], 1.3, 2.2);
    }
  }

  /** What lies about is swept away: it shrinks to nothing. */
  sweep() {
    for (const part of this.loose) if (part.gone < 0) part.gone = 0;
  }

  /** Everything gone at once. */
  clear() {
    for (const part of this.loose) this.#drop(part);
    this.loose.length = 0;
    for (const bit of this.bit) bit.life = 0;
  }

  /* --------------------------------------------------------------- moving */

  /** @param camera whoever is looking, for the size of the points */
  update(dt, camera, height) {
    const scale = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.light.material.uniforms.uScale.value = this.soot.material.uniforms.uScale.value = scale;
    this.light.update(dt);
    this.soot.update(dt);
    for (const star of this.stars) {
      if (!star.sprite.visible) continue;
      star.age += dt;
      const t = star.age / star.life;
      if (t >= 1) {
        star.sprite.visible = false;
        continue;
      }
      const s = star.size * (0.45 + 0.75 * Math.sqrt(t));
      star.sprite.scale.set(s, s, 1);
      star.sprite.material.opacity = 1 - t * t;
    }
    for (const ring of this.rings) {
      if (!ring.mesh.visible) continue;
      ring.age += dt;
      const t = ring.age / ring.life;
      if (t >= 1) {
        ring.mesh.visible = false;
        continue;
      }
      const s = lerp(ring.from, ring.to, 1 - (1 - t) ** 2);
      ring.mesh.scale.set(s, s, 1);
      ring.mesh.material.opacity = (1 - t) * 0.85;
      if (!ring.lying) ring.mesh.quaternion.copy(camera.quaternion);
    }

    // ---- the parts that came off
    const floor = this.floor, g = 8.5;
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const part = this.loose[i], o = part.object;
      part.age += dt;
      if (part.gone >= 0) {
        part.gone += dt;
        const k = Math.max(0, 1 - part.gone / 0.35);
        o.scale.copy(part.scale).multiplyScalar(k);
        if (k <= 0) {
          this.#drop(part);
          this.loose.splice(i, 1);
        }
        continue;
      }
      if (part.still > 0.5) {
        if (part.age > 9) part.gone = 0;
        continue;
      }
      part.v.y -= g * dt;
      o.position.addScaledVector(part.v, dt);
      o.rotateX(part.spin.x * dt);
      o.rotateY(part.spin.y * dt);
      o.rotateZ(part.spin.z * dt);
      const ground = Math.abs(o.position.x - floor.cx) < floor.half && Math.abs(o.position.z - floor.cz) < floor.half ? part.rest : -0.5 + part.rest;
      if (o.position.y < ground) {
        o.position.y = ground;
        if (part.v.y < -0.9) {
          part.bounced?.(Math.min(1, -part.v.y / 5), part);
          part.v.y *= -0.38;
        } else part.v.y = 0;
        part.v.x *= 0.62;
        part.v.z *= 0.62;
        part.spin.multiplyScalar(0.55);
        if (part.v.lengthSq() < 0.05) part.still += dt * 6;
      }
      if (o.position.y < -0.45 || part.age > 14) {
        this.#drop(part);
        this.loose.splice(i, 1);
      }
    }

    // ---- splinters
    let any = false;
    for (let i = 0; i < this.bit.length; i++) {
      const bit = this.bit[i];
      if (bit.life <= 0) continue;
      any = true;
      bit.age += dt;
      const t = bit.age / bit.life;
      if (t >= 1) {
        bit.life = 0;
        this.bits.setMatrixAt(i, this.m.compose(this.zero, this.q.identity(), this.zero));
        continue;
      }
      bit.v.y -= g * dt;
      bit.p.addScaledVector(bit.v, dt);
      const ground = Math.abs(bit.p.x - floor.cx) < floor.half && Math.abs(bit.p.z - floor.cz) < floor.half ? 0.01 : -0.5;
      if (bit.p.y < ground) {
        bit.p.y = ground;
        bit.v.y *= -0.35;
        bit.v.x *= 0.6;
        bit.v.z *= 0.6;
        bit.spin.multiplyScalar(0.5);
      }
      bit.turn.x += bit.spin.x * dt;
      bit.turn.y += bit.spin.y * dt;
      bit.turn.z += bit.spin.z * dt;
      const shrink = t > 0.8 ? (1 - t) / 0.2 : 1;
      this.bits.setMatrixAt(i, this.m.compose(bit.p, this.q.setFromEuler(bit.turn), this.s.copy(bit.size).multiplyScalar(shrink)));
    }
    if (any || this.hadBits) this.bits.instanceMatrix.needsUpdate = true;
    this.hadBits = any;
  }
}

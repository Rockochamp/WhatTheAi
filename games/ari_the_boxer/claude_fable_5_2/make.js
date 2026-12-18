// Ari the Boxer — what the models are made with.
//
// Nothing in this game is a file that was drawn or scanned somewhere else:
// Ari, the toys and the ring are built in the page, from surfaces that are
// worked out point by point (a "loft": a closed outline carried along a path)
// and from pictures painted on a canvas. This file is the workshop for that.
// It knows nothing about the game.

export const TAU = Math.PI * 2;

/**
 * Nothing in the picture is brighter than this (white is 1). The picture is drawn into a buffer that holds 65504 at
 * most. A lamp close to chrome gives a glint brighter than that, which a graphics card writes down as infinite; the
 * glow that is added afterwards spreads it over half the screen, and what is infinite comes out black. A software
 * renderer writes 65504 instead, so it only shows on a real device. Everything is cut off here, where it is made.
 */
export const BRIGHTEST = 64;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** A bump of height 1 around `at`, `width` wide at its foot. */
export const bump = (v, at, width) => {
  const d = Math.abs(v - at) / (width / 2);
  return d >= 1 ? 0 : (1 + Math.cos(d * Math.PI)) / 2;
};

/** A random number maker that gives the same numbers every time. */
export function dice(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Values given at a few places along 0..1, read anywhere between them: [[at, value], ...]. Smooth by default. */
export function along(stops, { ease = true } = {}) {
  return (t) => {
    if (t <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        const [a, va] = stops[i - 1], [b, vb] = stops[i];
        let k = (t - a) / (b - a || 1);
        if (ease) k = k * k * (3 - 2 * k);
        return va + (vb - va) * k;
      }
    }
    return stops[stops.length - 1][1];
  };
}

/* ---------------------------------------------------------------- pictures */

/** A picture painted on a canvas, as a texture. `draw(ctx, width, height)` paints it. */
export function painted(THREE, width, height, draw, { repeat = null, colour = true, mips = true } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  texture.anisotropy = 4;
  texture.generateMipmaps = mips;
  return texture;
}

/** Speckles every pixel of what is on a canvas a little lighter or darker: cloth, cast metal, moulded plastic. */
export function grain(ctx, width, height, amount, seed = 1) {
  const rnd = dice(seed), image = ctx.getImageData(0, 0, width, height), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const k = (rnd() - 0.5) * 2 * amount;
    d[i] = clamp(d[i] + k, 0, 255);
    d[i + 1] = clamp(d[i + 1] + k, 0, 255);
    d[i + 2] = clamp(d[i + 2] + k, 0, 255);
  }
  ctx.putImageData(image, 0, 0);
}

/** A soft round light on a transparent ground: what glows, smokes or sparks is made of these. */
export function glow(THREE, { size = 128, stops = [[0, 1], [0.3, 0.5], [1, 0]] } = {}) {
  return painted(THREE, size, size, (ctx) => {
    const fill = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, alpha] of stops) fill.addColorStop(at, `rgba(255,255,255,${alpha})`);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  });
}

/* ---------------------------------------------------------------- surfaces */

/**
 * A surface worked out point by point: `point(u, v)` gives where it is for u
 * (around, 0..1, closed unless `open`) and v (along, 0..1). `nu` by `nv`
 * quads. Its picture coordinates are u and v themselves.
 */
export function loft(THREE, nu, nv, point, { open = false, flip = false } = {}) {
  const cols = nu + 1, rows = nv + 1;
  const positions = new Float32Array(cols * rows * 3), uvs = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const u = i / nu, v = j / nv, p = point(open ? u : i === nu ? 0 : u, v), k = j * cols + i;
      positions[k * 3] = p[0];
      positions[k * 3 + 1] = p[1];
      positions[k * 3 + 2] = p[2];
      uvs[k * 2] = u;
      uvs[k * 2 + 1] = v;
    }
  const index = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      if (flip) index.push(a, b, c, b, d, c);
      else index.push(a, c, b, b, c, d);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.userData.grid = { nu, nv, open };
  smoothNormals(geometry);
  return geometry;
}

/**
 * Works out which way a lofted surface faces at every point, and makes the
 * two edges that meet where it closes agree, so that no line shows there.
 * The points at its two ends, where an outline has shrunk to nothing, agree
 * too.
 */
export function smoothNormals(geometry) {
  geometry.computeVertexNormals();
  const grid = geometry.userData.grid;
  if (!grid) return geometry;
  const { nu, nv, open } = grid, cols = nu + 1, n = geometry.attributes.normal, p = geometry.attributes.position;
  const set = (k, x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(k, x / l, y / l, z / l);
  };
  if (!open)
    for (let j = 0; j <= nv; j++) {
      const a = j * cols, b = a + nu;
      set(a, n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b));
      n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a));
    }
  for (const j of [0, nv]) {
    // an end that is one point: every corner there faces the same way
    const a = j * cols;
    let same = true;
    for (let i = 1; i < cols && same; i++) same = Math.abs(p.getX(a + i) - p.getX(a)) + Math.abs(p.getY(a + i) - p.getY(a)) + Math.abs(p.getZ(a + i) - p.getZ(a)) < 1e-6;
    if (!same) continue;
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < cols; i++) (x += n.getX(a + i)), (y += n.getY(a + i)), (z += n.getZ(a + i));
    for (let i = 0; i < cols; i++) set(a + i, x, y, z);
  }
  n.needsUpdate = true;
  return geometry;
}

/**
 * A round thing, shaped by hand: `shape(x, y, z)` is given a point of a ball
 * of radius 1 (y up) and returns where that point of the thing is.
 */
export function ball(THREE, nu, nv, shape) {
  return loft(THREE, nu, nv, (u, v) => {
    const polar = v * Math.PI, around = u * TAU, s = Math.sin(polar);
    return shape(Math.cos(around) * s, Math.cos(polar), Math.sin(around) * s);
  }, { flip: true });
}

/** The corner of a rounded outline: cos and sin, squared off by `n` (2 is a circle, more is boxier). */
export const squircle = (angle, n) => {
  const c = Math.cos(angle), s = Math.sin(angle), e = 2 / n;
  return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e];
};

/**
 * A hose that can be bent anew every frame: a sleeve, a trouser leg. Its
 * middle line is laid through the places given to `bend`, its width along the
 * way is `radius(t)`, and its picture keeps one side (`ref`) facing the same
 * way however it is bent, so that a stripe down a sleeve stays where it is.
 */
export class Hose {
  constructor(THREE, { around = 18, rings = 22, radius, material, flat = () => 1 }) {
    this.THREE = THREE;
    this.around = around;
    this.rings = rings;
    this.radius = radius;
    this.flat = flat;
    this.geometry = loft(THREE, around, rings, (u, v) => [Math.cos(u * TAU) * 0.01, v * 0.1, Math.sin(u * TAU) * 0.01]);
    this.geometry.userData.grid = null; // normals are set by hand below
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.lengthScale = 1;
  }
  /**
   * Lays the hose from `a` over `b` to `c` (arrays of three numbers, in the
   * space of the mesh's parent). `ref` is the way the middle of its picture
   * faces. `swell` makes it fatter everywhere (a punch that lands).
   */
  bend(a, b, c, ref, swell = 1) {
    const { around, rings } = this, cols = around + 1;
    const pos = this.geometry.attributes.position, nor = this.geometry.attributes.normal;
    // a curve through b: a quadratic whose middle is b
    const kx = 2 * b[0] - 0.5 * (a[0] + c[0]), ky = 2 * b[1] - 0.5 * (a[1] + c[1]), kz = 2 * b[2] - 0.5 * (a[2] + c[2]);
    for (let j = 0; j <= rings; j++) {
      const t = j / rings, s = 1 - t;
      const x = s * s * a[0] + 2 * s * t * kx + t * t * c[0], y = s * s * a[1] + 2 * s * t * ky + t * t * c[1], z = s * s * a[2] + 2 * s * t * kz + t * t * c[2];
      let tx = 2 * s * (kx - a[0]) + 2 * t * (c[0] - kx), ty = 2 * s * (ky - a[1]) + 2 * t * (c[1] - ky), tz = 2 * s * (kz - a[2]) + 2 * t * (c[2] - kz);
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      // one side of the hose keeps facing `ref`; where the hose points along it, down takes over
      const w = smooth(0.7, 0.97, Math.abs(tx * ref[0] + ty * ref[1] + tz * ref[2]));
      let rx = ref[0] * (1 - w), ry = ref[1] * (1 - w) - w, rz = ref[2] * (1 - w);
      const along = rx * tx + ry * ty + rz * tz;
      rx -= tx * along; ry -= ty * along; rz -= tz * along;
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl; ry /= rl; rz /= rl;
      const bx = ry * tz - rz * ty, by = rz * tx - rx * tz, bz = rx * ty - ry * tx; // ref × along: so that the hose's skin faces out
      const r = this.radius(t) * swell, flat = this.flat(t);
      for (let i = 0; i <= around; i++) {
        const angle = (i / around) * TAU, ca = Math.cos(angle), sa = Math.sin(angle), k = j * cols + i;
        const nx = rx * ca + bx * sa * flat, ny = ry * ca + by * sa * flat, nz = rz * ca + bz * sa * flat;
        pos.setXYZ(k, x + nx * r, y + ny * r, z + nz * r);
        nor.setXYZ(k, rx * ca + bx * sa, ry * ca + by * sa, rz * ca + bz * sa);
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  }
}

/**
 * Where the middle joint of a limb of two bones is: from `a` to `c`, the
 * bones `la` and `lb` long, bent towards `pole`. Returns [joint, reach]:
 * `reach` is where the limb's end really is, which is nearer than `c` when
 * `c` is further away than the limb is long.
 */
export function elbow(a, c, la, lb, pole) {
  let dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2];
  const far = Math.hypot(dx, dy, dz) || 1e-6;
  const d = clamp(far, Math.abs(la - lb) + 1e-4, (la + lb) * 0.999);
  dx /= far; dy /= far; dz /= far;
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  let px = pole[0], py = pole[1], pz = pole[2];
  const on = px * dx + py * dy + pz * dz;
  px -= dx * on; py -= dy * on; pz -= dz * on;
  const pl = Math.hypot(px, py, pz) || 1;
  px /= pl; py /= pl; pz /= pl;
  return [
    [a[0] + dx * x + px * h, a[1] + dy * x + py * h, a[2] + dz * x + pz * h],
    [a[0] + dx * d, a[1] + dy * d, a[2] + dz * d],
  ];
}

/** A spring that follows a value: stiff and quick, or soft and wobbly. Good for everything that has weight. */
export class Spring {
  constructor(value = 0, stiffness = 120, damping = 14) {
    this.value = value;
    this.target = value;
    this.speed = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  kick(by) {
    this.speed += by;
    return this;
  }
  step(dt) {
    // in small steps, so that a slow frame cannot make it fly apart
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      this.speed += ((this.target - this.value) * this.stiffness - this.speed * this.damping) * h;
      this.value += this.speed * h;
    }
    return this.value;
  }
}

/**
 * Lays a picture over a rigid thing from six sides, like wrapping paper cut
 * to fit each face: every triangle is seen from the side it faces most. For
 * pictures without a direction (speckled cloth, cast metal) no seam shows,
 * and nothing is stretched the way it is at the poles of a ball. The thing
 * can no longer be reshaped afterwards. `size` is how many metres one copy
 * of the picture covers.
 */
export function wrapped(THREE, geometry, size = 0.1) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i);
    const ux = p.getX(i + 1) - ax, uy = p.getY(i + 1) - ay, uz = p.getZ(i + 1) - az;
    const vx = p.getX(i + 2) - ax, vy = p.getY(i + 2) - ay, vz = p.getZ(i + 2) - az;
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    for (let k = i; k < i + 3; k++) {
      const x = p.getX(k) / size, y = p.getY(k) / size, z = p.getZ(k) / size;
      if (nx >= ny && nx >= nz) (uv[k * 2] = z), (uv[k * 2 + 1] = y);
      else if (ny >= nz) (uv[k * 2] = x), (uv[k * 2 + 1] = z);
      else (uv[k * 2] = x), (uv[k * 2 + 1] = y);
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.grid = null;
  return g;
}

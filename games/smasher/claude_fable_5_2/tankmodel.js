// Project Smasher — the tank robot, as a thing to look at.
//
// The other toys are photos laid over a relief. This one has to fold up into a robot, so it is built
// as a solid thing, from outlines pushed into depth, boxes and tubes, after photos of the toy: green
// with tan patches, black tracks on seven wheels with white rings a side, a red muzzle that lights
// up, a strip of blue light under its nose. The toy's own way of folding is kept:
//
//   the upper shell, with the turret on it, swings up about its rear end until it stands; its
//   underside is the robot's front, with a chest, a red cog and two legs moulded on it;
//   the cannon then points at the ceiling, behind the head, which comes out of the nose;
//   the front halves of the two tracks are the arms, and hang from the shoulders;
//   the lower hull stays on the floor, with the rear halves of the tracks, as what the robot stands on.
//
// What it does beyond the toy: the robot turns its chest a little towards whoever looks, and its arms
// can point at a place, because each has a laser in its hand (tank.js).
//
// Lengths here are in units of half the hull: it is two units long, from x = -1 at its rear to x = 1
// at its nose, y is up from the floor and z to its left. TANK.scale metres go to the unit.
import { TANK } from "./tank.js?v=2";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (t) => t * t * (3 - 2 * t);
/** How far one stage of the folding has got, 0 to 1, when the whole of it is at `t`. */
const stage = (t, from, to) => ease(clamp((t - from) / (to - from), 0, 1));

/** Where the upper shell is hinged: at its rear end, on top of the lower hull. */
const HINGE = [-0.9, 0.36];
/** Where an arm hangs from, as the tank lies: near the front end of the track's front half. */
const SHOULDER = [0.86, 0.2, TANK.arm.z];
/** How far the robot turns its chest towards whoever looks, in radians. */
const TURNED = 1.0;

/** A random number maker that gives the same numbers every time. */
function dice(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** The toy's paint: green, with patches of tan and of a darker green, as a picture that can be laid side by side with itself. */
function camouflage(THREE) {
  const size = 512, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"), rnd = dice(2658);
  ctx.fillStyle = "#4b7340";
  ctx.fillRect(0, 0, size, size);
  // a patch is a handful of discs that run into each other; drawn nine times over, so that it goes on across the picture's edges
  const patch = (colour, count, reach) => {
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i++) {
      let x = rnd() * size, y = rnd() * size, way = rnd() * Math.PI * 2;
      const discs = [];
      for (let k = 0, n = 4 + Math.floor(rnd() * 5); k < n; k++) {
        discs.push([x, y, reach * (0.5 + 0.6 * rnd())]);
        way += (rnd() - 0.5) * 2.2;
        x += Math.cos(way) * reach * 0.9;
        y += Math.sin(way) * reach * 0.9;
      }
      for (const dx of [-size, 0, size])
        for (const dy of [-size, 0, size])
          for (const [cx, cy, r] of discs) {
            ctx.beginPath();
            ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
            ctx.fill();
          }
    }
  };
  patch("#3b5f35", 7, 34);
  patch("#b3996b", 9, 30);
  // moulded plastic is not quite even
  const grain = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < grain.data.length; i += 4) {
    const d = (rnd() - 0.5) * 10;
    grain.data[i] += d;
    grain.data[i + 1] += d;
    grain.data[i + 2] += d;
  }
  ctx.putImageData(grain, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.15, 1.15); // a little under one unit of the drawing to the picture
  texture.anisotropy = 4;
  return texture;
}

/** A track's rubber: bars across it. */
function tread(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 8;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#17181a";
  ctx.fillRect(0, 0, 32, 8);
  ctx.fillStyle = "#2e3034";
  ctx.fillRect(0, 0, 14, 8);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 1);
  return texture;
}

/** A soft round light, for what glows in the dark. */
function shine(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"), fill = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, "rgba(255,255,255,1)");
  fill.addColorStop(0.25, "rgba(255,255,255,0.55)");
  fill.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** The strip of light under the nose: bars of light behind a dark pane. */
function bars(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0a1026";
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) ctx.fillRect(8 + i * 13, 5, 8, 22);
  return new THREE.CanvasTexture(canvas);
}

export class TankModel {
  /** @param THREE the drawing library, as the stage has it */
  constructor(THREE) {
    const T = (this.THREE = THREE);
    this.group = new T.Group();
    this.group.scale.setScalar(TANK.scale);
    this.clock = 0;
    this.rolled = 0;

    // ---- what it is made of
    const camo = new T.MeshStandardMaterial({ map: camouflage(T), roughness: 0.6, metalness: 0.04 });
    const rubber = new T.MeshStandardMaterial({ map: (this.tread = tread(T)), roughness: 0.9, metalness: 0 });
    const black = new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.75, metalness: 0 });
    const white = new T.MeshStandardMaterial({ color: 0xe9e8e2, roughness: 0.5, metalness: 0 });
    const hull = new T.MeshStandardMaterial({ color: 0x35493a, roughness: 0.7, metalness: 0.05 });
    const grey = new T.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.55, metalness: 0.1 });
    const dark = new T.MeshStandardMaterial({ color: 0x5a5f68, roughness: 0.6, metalness: 0.1 });
    const red = new T.MeshStandardMaterial({ color: 0xd0392c, roughness: 0.5, metalness: 0.05 });
    const glass = new T.MeshStandardMaterial({ color: 0xbfe2f2, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.8 });
    // In a dark hall it still shows, as a toy with lamps in it does: each of these can be made to give a little of its own colour.
    this.body = [camo, rubber, black, white, hull, grey, dark, red];
    for (const material of this.body) {
      if (material.map) {
        material.emissiveMap = material.map;
        material.emissive.set(0xffffff);
      } else material.emissive.copy(material.color);
      material.emissiveIntensity = 0;
    }
    // what lights up: each has its colour, and is made as bright as it is lit (pose)
    const lamp = (r, g, b, extra = {}) => Object.assign(new T.MeshBasicMaterial({ color: 0xffffff, ...extra }), { userData: { colour: [r, g, b] } });
    this.lamps = {
      muzzle: Object.assign(new T.MeshStandardMaterial({ color: 0xe8281c, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.86, emissive: 0xff2a14, emissiveIntensity: 0.25 }), { userData: {} }),
      nose: lamp(0.16, 0.42, 1, { map: bars(T) }),
      eyes: lamp(0.5, 0.9, 1),
      hands: [lamp(0.2, 0.55, 1), lamp(1, 0.22, 0.75)],
      feet: lamp(0.2, 1, 0.35),
    };
    const glowMap = shine(T);
    this.glowMap = glowMap; // (the stage draws the glow of the rod's nose with it)
    const glow = (colour, size) => {
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: colour, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
      sprite.scale.setScalar(size);
      sprite.userData.size = size;
      return sprite;
    };

    // ---- how its parts are cut out
    /** An outline seen from the side (x, y), from z0 to z1. */
    const slab = (points, z0, z1) => {
      const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false });
      g.translate(0, 0, z0);
      return g;
    };
    /** An outline seen from above (x, z), from y0 up to y1. */
    const plate = (points, y0, y1) => {
      const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.translate(0, y0, 0);
      return g;
    };
    /** The same, with edges that slope: by `slope` at the top and at the bottom. */
    const wedge = (points, y0, y1, slope) => {
      const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))), { depth: y1 - y0 - 2 * slope, bevelEnabled: true, bevelThickness: slope, bevelSize: slope, bevelOffset: -slope, bevelSegments: 1 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, y0 + slope, 0);
      return g;
    };
    /** What an outline pushed into depth is made of: its two faces, and the rim round them. */
    const split = (g) =>
      g.groups.map(({ start, count }) => {
        const piece = new T.BufferGeometry();
        for (const name of ["position", "normal", "uv"]) {
          const from = g.attributes[name];
          piece.setAttribute(name, new T.BufferAttribute(from.array.slice(start * from.itemSize, (start + count) * from.itemSize), from.itemSize));
        }
        return piece;
      });
    /** A box between two corners, with the paint lying on it at its true size. */
    const box = (x0, x1, y0, y1, z0, z1) => {
      const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
      const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sides[i >> 2][0], uv.getY(i) * sides[i >> 2][1]);
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      return g;
    };
    /** A tube along x from x0 to x1, round (y, z). */
    const tube = (x0, x1, y, z, r0, r1 = r0, sides = 18) => {
      const g = new T.CylinderGeometry(r1, r0, x1 - x0, sides);
      g.rotateZ(-Math.PI / 2);
      g.translate((x0 + x1) / 2, y, z);
      return g;
    };
    /** A disc that faces sideways, at (x, y), from z0 to z1. */
    const disc = (x, y, z0, z1, r, sides = 22) => {
      const g = new T.CylinderGeometry(r, r, Math.abs(z1 - z0), sides);
      g.rotateX(Math.PI / 2);
      g.translate(x, y, (z0 + z1) / 2);
      return g;
    };
    /** A flat ring that faces sideways: to the left (side 1) or to the right (-1). */
    const ring = (x, y, z, inner, outer, side) => {
      const g = new T.RingGeometry(inner, outer, 26);
      if (side < 0) g.rotateY(Math.PI);
      g.translate(x, y, z);
      return g;
    };
    /** Several pieces as one: fewer things to draw. */
    const join = (pieces) => {
      const flat = pieces.map((g) => (g.index ? g.toNonIndexed() : g));
      const count = flat.reduce((n, g) => n + g.attributes.position.count, 0);
      const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2);
      let at = 0;
      for (const g of flat) {
        position.set(g.attributes.position.array, at * 3);
        normal.set(g.attributes.normal.array, at * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, at * 2);
        at += g.attributes.position.count;
        g.dispose();
      }
      const all = new T.BufferGeometry();
      all.setAttribute("position", new T.BufferAttribute(position, 3));
      all.setAttribute("normal", new T.BufferAttribute(normal, 3));
      all.setAttribute("uv", new T.BufferAttribute(uv, 2));
      return all;
    };
    /** A part of the tank that moves as one: pieces are added by what they are made of, and `done` makes a mesh of each kind. */
    const part = (parent, shift = [0, 0, 0]) => {
      const kinds = new Map();
      return {
        add(material, ...pieces) {
          if (!kinds.has(material)) kinds.set(material, []);
          kinds.get(material).push(...pieces);
        },
        done() {
          for (const [material, pieces] of kinds) {
            const geometry = join(pieces);
            geometry.translate(-shift[0], -shift[1], -shift[2]);
            const mesh = new T.Mesh(geometry, material);
            mesh.castShadow = mesh.receiveShadow = true;
            parent.add(mesh);
          }
        },
      };
    };
    /** Half a track, seen from the side: the rear half or the front one. Its end is rounded, where the last wheel turns it. */
    const half = (front) => {
      const s = front ? 1 : -1, cut = -0.14;
      return [[cut, 0], [0.9 * s, 0], [0.98 * s, 0.08], [1.0 * s, 0.2], [0.97 * s, 0.3], [0.88 * s, 0.36], [cut, 0.36]];
    };
    /** Half a track with its wheels, on one side: the belt is ribbed rubber, its sides are plain, and the wheels are black with the toy's two white rings. */
    const track = (into, front, side) => {
      const [faces, belt] = split(slab(half(front), side > 0 ? 0.3 : -0.56, side > 0 ? 0.56 : -0.3));
      into.add(black, faces);
      into.add(rubber, belt);
      const z = 0.56 * side;
      for (const x of front ? [0, 0.28, 0.56, 0.84] : [-0.84, -0.56, -0.28]) {
        into.add(black, disc(x, 0.15, z - 0.01 * side, z + 0.016 * side, 0.128));
        into.add(white, ring(x, 0.15, z + 0.018 * side, 0.078, 0.104, side), ring(x, 0.15, z + 0.018 * side, 0.022, 0.046, side));
      }
    };

    // ---- the lower hull: it stays on the floor
    const base = part(this.group);
    base.add(hull, slab([[-1, 0.1], [0.72, 0.1], [0.86, 0.2], [0.86, 0.33], [-1, 0.33]], -0.3, 0.3));
    base.add(dark, tube(-0.01, 0.01, 0, 0, 0.17, 0.17, 28).rotateZ(Math.PI / 2).translate(0.5, 0.335, 0)); // the round plate the robot turns on
    for (const side of [1, -1]) {
      track(base, false, side);
      base.add(camo, box(-1.0, -0.14, 0.36, 0.4, side > 0 ? 0.29 : -0.57, side > 0 ? 0.57 : -0.29));
    }
    base.done();
    // two small lamps at its front corners, green or red as the toy's are
    this.group.add(new T.Mesh(join([1, -1].map((side) => new T.SphereGeometry(0.035, 12, 10).translate(0.85, 0.22, 0.24 * side))), this.lamps.feet));
    this.footGlow = glow(0x33ff66, 0.5);
    this.footGlow.position.set(0.9, 0.2, 0);
    this.group.add(this.footGlow);

    // ---- the upper shell: it swings up about its rear end, and then turns about its own length
    const hinge = (this.hinge = new T.Group());
    hinge.position.set(HINGE[0], HINGE[1], 0);
    this.group.add(hinge);
    const waist = (this.waist = new T.Group());
    hinge.add(waist);
    const at = [HINGE[0], HINGE[1], 0]; // everything on it is given as the tank lies, and moved to hang on the hinge
    const shell = part(waist, at);
    // the deck, and the nose with its sloping plates
    shell.add(camo, slab([[-0.98, 0.36], [0.86, 0.36], [0.86, 0.2], [0.9, 0.12], [1.0, 0.27], [1.0, 0.31], [0.6, 0.47], [-0.9, 0.47], [-0.98, 0.43]], -0.3, 0.3));
    // the robot's front, on the underside: a chest, a red cog, a belly, two legs with red knees
    shell.add(grey, box(0.26, 0.82, 0.3, 0.36, -0.25, 0.25), box(-0.46, -0.06, 0.29, 0.36, 0.05, 0.2), box(-0.46, -0.06, 0.29, 0.36, -0.2, -0.05));
    shell.add(dark, box(-0.06, 0.26, 0.31, 0.36, -0.17, 0.17), box(-0.9, -0.58, 0.3, 0.36, 0.05, 0.21), box(-0.9, -0.58, 0.3, 0.36, -0.21, -0.05));
    shell.add(red, box(-0.6, -0.44, 0.27, 0.36, 0.04, 0.21), box(-0.6, -0.44, 0.27, 0.36, -0.21, -0.04));
    const cog = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, r = i % 2 ? 0.125 : 0.095;
      cog.push([0.54 + Math.cos(a - 0.07) * r, Math.sin(a - 0.07) * r], [0.54 + Math.cos(a + 0.07) * r, Math.sin(a + 0.07) * r]);
    }
    shell.add(red, plate(cog, 0.27, 0.3));
    shell.add(grey, tube(-0.012, 0.012, 0, 0, 0.055, 0.055, 20).rotateZ(Math.PI / 2).translate(0.54, 0.262, 0));
    // the turret: a wedge, with a hatch, a round window and a box at its back
    shell.add(camo, wedge([[0.52, 0.11], [0.36, 0.28], [-0.42, 0.3], [-0.64, 0.22], [-0.64, -0.22], [-0.42, -0.3], [0.36, -0.28], [0.52, -0.11]], 0.47, 0.69, 0.045));
    shell.add(camo, box(-0.76, -0.62, 0.5, 0.64, -0.18, 0.18), tube(-0.02, 0.02, 0, 0, 0.07, 0.07, 16).rotateZ(Math.PI / 2).translate(-0.24, 0.705, -0.11));
    shell.add(glass, tube(-0.008, 0.008, 0, 0, 0.06, 0.06, 20).rotateZ(Math.PI / 2).translate(0.06, 0.698, 0.1));
    for (let i = 0; i < 4; i++) shell.add(black, box(-0.95 + i * 0.05, -0.925 + i * 0.05, 0.468, 0.476, -0.2, 0.2)); // the slats over its motor
    for (const side of [1, -1]) shell.add(dark, disc(SHOULDER[0], SHOULDER[1], 0.26 * side, 0.34 * side, 0.1)); // where an arm is held
    shell.done();
    // the strip of light under the nose: on the plate that slopes down and back
    const strip = new T.Mesh(new T.PlaneGeometry(0.5, 0.13), this.lamps.nose);
    strip.position.set(0.957 - at[0], 0.193 - at[1], 0);
    strip.rotation.set(0, Math.PI / 2, 0);
    strip.rotateX(Math.atan2(0.1, 0.15)); // leant back, as the plate is
    waist.add(strip);
    this.noseGlow = glow(0x2a6bff, 0.9);
    this.noseGlow.position.set(1.0 - at[0], 0.16 - at[1], 0);
    waist.add(this.noseGlow);

    // the cannon turns up and down where it leaves the turret
    const gun = (this.gun = new T.Group());
    gun.position.set(TANK.gun.x - at[0], TANK.gun.y - at[1], 0);
    waist.add(gun);
    this.barrel = new T.Group(); // it jumps back when it fires
    gun.add(this.barrel);
    const cannon = part(this.barrel);
    cannon.add(camo, box(-0.02, 0.14, -0.08, 0.08, -0.1, 0.1), tube(0.1, 0.8, 0, 0, 0.04), tube(0.5, 0.56, 0, 0, 0.052), tube(0.62, 0.67, 0, 0, 0.052), tube(0.74, 0.8, 0, 0, 0.048));
    cannon.done();
    const tip = new T.Mesh(join([tube(0.8, 0.9, 0, 0, 0.058, 0.058, 20), tube(0.9, 0.94, 0, 0, 0.058, 0.074, 20)]), this.lamps.muzzle);
    tip.castShadow = true;
    this.barrel.add(tip);
    this.muzzleGlow = glow(0xff3a1c, 0.7);
    this.muzzleGlow.position.set(0.9, 0, 0);
    this.barrel.add(this.muzzleGlow);
    this.muzzleTip = new T.Object3D();
    this.muzzleTip.position.set(TANK.gun.long, 0, 0);
    this.barrel.add(this.muzzleTip);

    // the head waits inside the nose and comes out of it
    const head = (this.head = new T.Group());
    head.position.set(0.76 - at[0], 0.27 - at[1], 0);
    waist.add(head);
    const face = part(head);
    face.add(grey, box(-0.12, 0.12, -0.1, 0.1, -0.12, 0.12), box(0.12, 0.17, -0.06, 0.06, -0.07, 0.07));
    face.add(red, box(-0.1, 0.07, -0.118, -0.07, -0.1, 0.1), box(0.03, 0.21, -0.022, 0.022, -0.022, 0.022));
    face.done();
    const eyes = new T.Mesh(join([box(0.02, 0.06, -0.124, -0.11, 0.025, 0.085), box(0.02, 0.06, -0.124, -0.11, -0.085, -0.025)]), this.lamps.eyes);
    head.add(eyes);
    this.eyeGlow = glow(0x88ddff, 0.5);
    this.eyeGlow.position.set(0.04, -0.14, 0);
    head.add(this.eyeGlow);

    // the arms: the front halves of the tracks, each hanging from its shoulder
    this.arms = [1, -1].map((side, which) => {
      const arm = new T.Group();
      arm.position.set(SHOULDER[0] - at[0], SHOULDER[1] - at[1], SHOULDER[2] * side);
      waist.add(arm);
      const made = part(arm, [SHOULDER[0], SHOULDER[1], SHOULDER[2] * side]);
      track(made, true, side);
      made.add(camo, box(-0.14, 1.0, 0.36, 0.4, side > 0 ? 0.29 : -0.57, side > 0 ? 0.57 : -0.29), box(0.78, 0.94, 0.4, 0.425, side > 0 ? 0.34 : -0.52, side > 0 ? 0.52 : -0.34));
      // the hand: a dark mount at the cut end, where the two halves of the track meet while it is a tank
      made.add(dark, tube(-0.15, -0.1, 0.2, SHOULDER[2] * side, 0.09, 0.09, 20));
      made.done();
      const lens = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.012, 20), this.lamps.hands[which]);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(-1.008, 0, 0);
      arm.add(lens);
      const light = glow(which ? 0xff48c0 : 0x3a8cff, 0.6);
      light.position.set(-1.03, 0, 0);
      arm.add(light);
      const hand = new T.Object3D();
      hand.position.set(-TANK.arm.long, 0, 0);
      arm.add(hand);
      return { arm, hand, light, side };
    });

    this.pose({});
  }

  /**
   * Puts it as it is to be seen.
   *   form    0 a tank, 1 a robot, and between them folding up or down
   *   gun     how far the cannon is raised, in radians (a tank's)
   *   aim     the place its arms point at, [x, y] in the stage's metres, or null for arms at ease (a robot's)
   *   recoil  how far back the barrel has jumped, 0 to 1
   *   rock    how far the hull is thrown back by the shot, 0 to 1
   *   lit     how bright its lamps are, 0 to 1 and beyond: { muzzle, nose, eyes, hands: [left, right], feet }, and `feet` may be "red"
   */
  pose({ form = 0, gun = 0, aim = null, recoil = 0, rock = 0, lit = {} } = {}) {
    const T = this.THREE, t = clamp(form, 0, 1);
    this.form = t;
    // it swings up, a little too far, and comes to stand
    const up = stage(t, 0.04, 0.58), settle = Math.sin(Math.PI * clamp((t - 0.58) / 0.16, 0, 1)) * 0.035;
    this.hinge.rotation.z = (Math.PI / 2) * (up + settle);
    const turned = stage(t, 0.56, 0.94), breath = t >= 1 ? Math.sin(this.clock * 1.7) : 0;
    this.waist.rotation.x = -TURNED * turned + 0.012 * breath;
    // the cannon lies level before the shell lifts, and stays so
    this.gun.rotation.z = gun * (1 - stage(t, 0, 0.12));
    this.barrel.position.x = -0.16 * recoil;
    this.group.rotation.z = 0.03 * rock * (1 - t);
    this.group.position.y = 0;
    this.head.position.x = 0.76 - HINGE[0] + 0.4 * stage(t, 0.62, 0.84);
    // the arms: as the tank lies they are its tracks; on the robot they come forward a little, and point where it aims
    const ready = stage(t, 0.5, 0.88);
    this.group.updateMatrixWorld(true);
    for (const { arm, side } of this.arms) {
      const ease = (this.atEase ??= new T.Quaternion()), want = (this.wanted ??= new T.Quaternion());
      ease.setFromEuler(new T.Euler(0, 0.1 * side, 0.1 + 0.025 * breath * side, "ZYX"));
      if (aim && t >= 1) {
        // the way to that place, as the shell it hangs on sees it
        const to = this.waist.worldToLocal(new T.Vector3(aim[0], aim[1], 0)).sub(arm.position).normalize();
        want.setFromUnitVectors(new T.Vector3(-1, 0, 0), to);
        arm.userData.aimed = Math.min(1, (arm.userData.aimed ?? 0) + 0.25);
      } else arm.userData.aimed = Math.max(0, (arm.userData.aimed ?? 0) - 0.12);
      arm.quaternion.identity().slerp(ease, ready);
      if (arm.userData.aimed > 0) arm.quaternion.slerp(aim && t >= 1 ? want : (arm.userData.last ?? ease), arm.userData.aimed);
      if (aim && t >= 1) (arm.userData.last ??= new T.Quaternion()).copy(want);
    }
    // ---- its lamps
    const { muzzle = 0.25, nose = 0.5, eyes = 0, hands = [0, 0], feet = 0.6, dark = 0, hot = 0 } = lit;
    for (const material of this.body) material.emissiveIntensity = 0.55 * dark + 1.5 * hot; // (and in the light of a fireball it glows by itself)
    this.lamps.muzzle.emissiveIntensity = 0.2 + 2.6 * muzzle;
    this.muzzleGlow.material.opacity = clamp(muzzle * 0.9, 0, 1);
    this.muzzleGlow.scale.setScalar(this.muzzleGlow.userData.size * (0.6 + 0.8 * muzzle));
    const set = (material, level) => {
      const [r, g, b] = material.userData.colour, k = 0.12 + 1.9 * level;
      material.color.setRGB(r * k, g * k, b * k);
    };
    set(this.lamps.nose, nose);
    this.noseGlow.material.opacity = clamp(nose * 0.6, 0, 1);
    set(this.lamps.eyes, eyes * stage(t, 0.8, 1));
    this.eyeGlow.material.opacity = clamp(eyes * 0.7 * stage(t, 0.8, 1), 0, 1);
    this.arms.forEach(({ light }, which) => {
      set(this.lamps.hands[which], hands[which] ?? 0);
      light.material.opacity = clamp((hands[which] ?? 0) * 0.9, 0, 1);
      light.scale.setScalar(light.userData.size * (0.7 + 0.9 * (hands[which] ?? 0)));
    });
    const stop = feet === "red";
    this.lamps.feet.userData.colour = stop ? [1, 0.16, 0.1] : [0.2, 1, 0.35];
    set(this.lamps.feet, stop ? 0.8 : feet);
    this.footGlow.material.color.setHex(stop ? 0xff3a22 : 0x33ff66);
    this.footGlow.material.opacity = clamp((stop ? 0.8 : feet) * 0.5, 0, 1);
    this.group.updateMatrixWorld(true);
  }

  /** Time passes: its tracks run while it drives (`rolls` metres a second), and a robot at ease is never quite still. */
  update(dt, rolls = 0) {
    this.clock += dt;
    this.rolled += (rolls / TANK.scale) * dt;
    this.tread.offset.x = -this.rolled * this.tread.repeat.x * 0.5;
  }

  /** Where the muzzle is, in the stage's metres: [x, y, z]. */
  muzzle() {
    return this.muzzleTip.getWorldPosition(new this.THREE.Vector3()).toArray();
  }
  /** Where the two hands are, the left one first. */
  hands() {
    return this.arms.map(({ hand }) => hand.getWorldPosition(new this.THREE.Vector3()).toArray());
  }
}

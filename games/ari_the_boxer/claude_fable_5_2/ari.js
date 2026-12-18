// Ari the Boxer — Ari himself.
//
// He is only ever seen from behind, the way the photos show him that he was
// built after: a small boy in a grey marl hoodie with the hood up, dark panels
// down the backs of its sleeves, brown jogging trousers and bare feet, both
// fists in the air. There is no face under the hood, only its shadow.
//
// Nothing of him is a file. His hood, his hoodie and his trousers are
// surfaces worked out point by point (make.js), his sleeves and trouser legs
// are hoses that are bent anew for every picture, so that an arm has no
// joints that show, and the cloth is painted on a canvas: marl, ribbed cuffs,
// the seams. What his maker's label would be on the left sleeve is a small
// star of his own.
//
// He stands on the floor at his group's origin and faces -z; +x is his right.
// Lengths are metres: he is 91 cm tall with his hood up.
import { TAU, clamp, lerp, smooth, bump, dice, along, painted, grain, loft, ball, squircle, Hose, elbow, Spring, wrapped } from "./make.js?v=2";

/** What he measures. Places are from the middle of his hips, which is `hip` above the floor when he stands straight. */
export const BODY = {
  hip: 0.36,
  shoulder: [0.128, 0.268, 0.004],
  upper: 0.135,
  fore: 0.135,
  /** From the wrist to the front of the knuckles. */
  fist: 0.05,
  socket: [0.062, -0.04, 0],
  thigh: 0.16,
  shin: 0.16,
  head: [0, 0.415, -0.012],
  /** Each foot stands this far from his middle. */
  stance: 0.092,
};

/**
 * How long a punch takes to get there, how long the fist stays, and how long it takes to come back, in seconds. A
 * power punch comes from further back and goes through what it hits: `more` is how much longer each of the three
 * takes for a fist that was full.
 */
export const PUNCH = { out: 0.065, stay: 0.03, back: 0.17, more: { out: 0.03, stay: 0.085, back: 0.19 } };

const GREY = "#b6b8bc", NAVY = "#1b1d29", BROWN = "#7a563f", SKIN = 0xf1bea1;

/* ------------------------------------------------------------------ cloth */

/** Grey marl: a grey knit with flecks of lighter and darker thread. */
function marl(ctx, w, h, base, seed, { dark = "70,74,84", light = "255,255,255", flecks = 5200 } = {}) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const rnd = dice(seed);
  for (let i = 0; i < flecks; i++) {
    const x = rnd() * w, y = rnd() * h, l = 2 + rnd() * 5, darker = rnd() < 0.55;
    ctx.strokeStyle = darker ? `rgba(${dark},${0.1 + rnd() * 0.22})` : `rgba(${light},${0.1 + rnd() * 0.22})`;
    ctx.lineWidth = 0.7 + rnd() * 0.7;
    // drawn again a picture's width away, so that the picture goes on across its own edges
    for (const dx of [0, -w, w])
      for (const dy of [0, -h, h]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy);
        ctx.lineTo(x + dx + l * 0.55, y + dy + l);
        ctx.stroke();
      }
  }
  grain(ctx, w, h, 7, seed + 1);
}

/** The ribs of a knitted cuff, between two heights of a picture. */
function ribs(ctx, w, y0, y1, count, shade = "40,44,54") {
  const top = Math.min(y0, y1), tall = Math.abs(y1 - y0);
  ctx.fillStyle = `rgba(${shade},0.13)`;
  ctx.fillRect(0, top, w, tall);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count) * w;
    ctx.fillStyle = `rgba(${shade},0.42)`;
    ctx.fillRect(x - w / count / 4, top, w / count / 2.2, tall);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x + w / count / 4, top, w / count / 5, tall);
  }
  ctx.fillStyle = `rgba(${shade},0.55)`;
  ctx.fillRect(0, y0 > y1 ? top : top + tall - 3, w, 3); // the seam where it is sewn on
}

/** A sleeve, laid flat: across is around the arm (the middle of the dark panel at both edges), up is from the shoulder (bottom) to the cuff. */
function sleevePicture(THREE, left) {
  return painted(THREE, 512, 512, (ctx, w, h) => {
    const Y = (v) => (1 - v) * h;
    marl(ctx, w, h, GREY, left ? 31 : 37);
    // the dark panel down the back of the arm
    const half = 0.285 * w, from = Y(0.045), to = Y(0.845);
    ctx.fillStyle = NAVY;
    for (const [x, width] of [[0, half], [w - half, half]]) ctx.fillRect(x, to, width, from - to);
    const rnd = dice(9);
    for (let i = 0; i < 1500; i++) {
      // a twill that is not quite one colour
      const x = rnd() < 0.5 ? rnd() * half : w - rnd() * half, y = to + rnd() * (from - to);
      ctx.fillStyle = `rgba(255,255,255,${0.02 + rnd() * 0.05})`;
      ctx.fillRect(x, y, 1.5, 3);
    }
    // its seams: a shadow where the panel is sewn on, and a row of stitches inside it
    for (const x of [half, w - half]) {
      ctx.fillStyle = "rgba(20,22,30,0.5)";
      ctx.fillRect(x - 2, to, 4, from - to);
      ctx.strokeStyle = "rgba(190,194,202,0.55)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      const inside = x < w / 2 ? x - 8 : x + 8;
      ctx.moveTo(inside, to + 6);
      ctx.lineTo(inside, from - 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "rgba(20,22,30,0.45)";
    ctx.fillRect(0, to - 2, half, 4);
    ctx.fillRect(w - half, to - 2, half, 4);
    // the cuff
    ribs(ctx, w, Y(0.878), Y(1), 34);
    if (left) {
      // where a maker's label would sit: a little star of his own
      const x = 0.39 * w, y = Y(0.79);
      ctx.fillStyle = "#f4f4f1";
      ctx.beginPath();
      ctx.roundRect(x - 15, y - 12, 30, 24, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(60,64,74,0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#e23b2e";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 3.6 : 8.5, a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.fill();
    }
  });
}

/** The hoodie's body, laid flat: across is around him, up is from the hem to the neck. */
function hoodiePicture(THREE) {
  return painted(THREE, 512, 512, (ctx, w, h) => {
    const Y = (v) => (1 - v) * h;
    marl(ctx, w, h, GREY, 11);
    ribs(ctx, w, Y(0), Y(0.15), 62);
    // side seams, faint
    ctx.fillStyle = "rgba(60,64,74,0.22)";
    for (const u of [0, 0.5, 1]) ctx.fillRect(u * w - 1.5, 0, 3, Y(0.15));
    // the shade under the hood, where it lies on his back
    const shade = ctx.createLinearGradient(0, Y(0.99), 0, Y(0.72));
    shade.addColorStop(0, "rgba(40,44,54,0.38)");
    shade.addColorStop(1, "rgba(40,44,54,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, Y(1), w, Y(0.72) - Y(1));
  });
}

/** A trouser leg, laid flat: brown jersey, a seam and a cargo pocket down the outside, an elastic cuff at the ankle. */
function legPicture(THREE, left) {
  return painted(THREE, 256, 512, (ctx, w, h) => {
    const Y = (v) => (1 - v) * h, out = (left ? 0.75 : 0.25) * w;
    marl(ctx, w, h, BROWN, left ? 51 : 57, { dark: "40,26,18", light: "255,225,200", flecks: 1600 });
    ctx.fillStyle = "rgba(40,24,14,0.3)";
    ctx.fillRect(out - 1.5, 0, 3, h);
    // the pocket: a patch with a flap, sewn on
    const top = Y(0.2), bottom = Y(0.5), half = 0.125 * w;
    ctx.fillStyle = "rgba(255,225,200,0.07)";
    ctx.fillRect(out - half, top, half * 2, bottom - top);
    ctx.strokeStyle = "rgba(40,24,14,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(out - half, top, half * 2, bottom - top);
    ctx.fillStyle = "rgba(40,24,14,0.2)";
    ctx.fillRect(out - half - 2, top - 4, half * 2 + 4, (bottom - top) * 0.3);
    ctx.strokeStyle = "rgba(255,225,200,0.3)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(out - half + 5, top + 5, half * 2 - 10, bottom - top - 10);
    ctx.setLineDash([]);
    ribs(ctx, w, Y(0.915), Y(1), 22, "40,24,14");
  });
}

/** The seat of the trousers, with their elastic waistband. */
function seatPicture(THREE) {
  return painted(THREE, 512, 256, (ctx, w, h) => {
    const Y = (v) => (1 - v) * h;
    marl(ctx, w, h, BROWN, 53, { dark: "40,26,18", light: "255,225,200", flecks: 2600 });
    ctx.fillStyle = "rgba(255,220,190,0.14)";
    ctx.fillRect(0, Y(1), w, Y(0.8) - Y(1));
    ribs(ctx, w, Y(0.8), Y(1), 70, "40,24,14");
    // the seam down the middle of the seat
    ctx.fillStyle = "rgba(40,24,14,0.28)";
    ctx.fillRect(0.25 * w - 1.5, Y(0.8), 3, h);
  });
}

/* ------------------------------------------------------------------ shapes */

/**
 * The hood, up: a head's worth of cloth with room behind it, a peak where its
 * seams end, a waist at the nape of the neck and a skirt that lies on the
 * shoulders. `u` is around (0 is his right, a quarter is his back), `v` from
 * the top (0) to underneath (1). Metres from the middle of his head.
 */
const HOOD = { rx: 0.139, ry: 0.127, rz: 0.142 };
const hoodWide = along([[0.6, 0.951], [0.7, 0.87], [0.8, 0.75], [0.9, 0.62], [0.97, 0.56], [1, 0.42]]);
const hoodTall = along([[0.6, -0.309], [0.7, -0.56], [0.8, -0.78], [0.9, -0.96], [0.97, -1.07], [1, -1.1]]);
function hoodPoint(u, v) {
  const a = u * TAU, ca = Math.cos(a), sa = Math.sin(a), back = Math.max(0, sa);
  const wide = v <= 0.6 ? Math.sin(v * Math.PI) : hoodWide(v), tall = v <= 0.6 ? Math.cos(v * Math.PI) : hoodTall(v);
  let x = HOOD.rx * wide * ca, y = HOOD.ry * tall, z = HOOD.rz * wide * sa * (1 + 0.1 * back * (1 - smooth(0.62, 0.8, v)));
  // the peak, up and back, where the middle panel's two seams run out
  const peak = 0.017 * bump(v, 0.17, 0.34) * back * back;
  y += peak * 0.74;
  z += peak * 0.67;
  // at the nape the cloth hangs slack, in a bag, before it is sewn to the collar; in front the hood is open and cut straight
  const slack = bump(v, 0.74, 0.42) * back;
  z += 0.03 * slack;
  x *= 1 + 0.07 * slack;
  if (sa < 0) z *= 0.86;
  // cloth is never quite even: a crease across the crown, folds where it gathers at the nape, a pucker at the back of the head
  const crease = -0.005 * bump(v, 0.3, 0.1) * back * (0.6 + 0.4 * Math.sin(a * 2 + 0.4));
  const fold = 0.006 * bump(v, 0.86, 0.24) * Math.sin(a * 6 + 0.6) * back + 0.005 * bump(v, 0.66, 0.14) * back * (0.5 + 0.5 * Math.cos(a * 2 - 0.5));
  const pucker = -0.008 * bump(v, 0.55, 0.2) * bump(u, 0.25, 0.14);
  const even = 1 + (crease + fold + pucker) / 0.13 + 0.014 * Math.sin(a * 3 + v * 9) * smooth(0.1, 0.4, v) + 0.008 * Math.sin(a * 2 - v * 5 + 1);
  return [x * even, y, z * even];
}

/** One of the two seams over the top of the hood, as a line of points just off its cloth: `side` is -1 or 1. */
function hoodSeam(side, off = 0.0016) {
  const x0 = 0.043, points = [];
  const at = (v, sign) => {
    const wide = v <= 0.6 ? Math.sin(v * Math.PI) : hoodWide(v), k = clamp(x0 / (HOOD.rx * wide), -1, 1);
    const a = sign * Math.acos(k), u = (((side > 0 ? a : Math.PI - a) / TAU) % 1 + 1) % 1;
    const p = hoodPoint(u, v), l = Math.hypot(p[0], p[1], p[2]) || 1;
    return [p[0] * (1 + off / l), p[1] * (1 + off / l), p[2] * (1 + off / l)];
  };
  const least = Math.asin(x0 / HOOD.rx) / Math.PI + 0.002;
  for (let v = 0.5; v > least; v -= 0.03) points.push(at(v, -1)); // up the front
  points.push(at(least, 1));
  for (let v = least + 0.03; v < 0.93; v += 0.03) points.push(at(v, 1)); // and down the back, to the collar
  return points;
}

const bodyWide = along([[0, 0.112], [0.07, 0.117], [0.15, 0.117], [0.25, 0.143], [0.38, 0.147], [0.56, 0.142], [0.7, 0.146], [0.8, 0.14], [0.88, 0.112], [0.95, 0.074], [1, 0]]);
const bodyDeep = along([[0, 0.09], [0.15, 0.096], [0.25, 0.118], [0.4, 0.123], [0.6, 0.113], [0.8, 0.099], [0.9, 0.082], [0.96, 0.056], [1, 0]]);
/** The hoodie's body: a ribbed hem, the cloth that bags over it, a small boy's tummy, round shoulders. */
function bodyPoint(u, v) {
  const a = u * TAU, [c, s] = squircle(a, 2.3);
  const bag = 1 + 0.024 * Math.sin(a * 7 + 1.3) * bump(v, 0.25, 0.2) + 0.014 * Math.sin(a * 4 + v * 17) * bump(v, 0.5, 0.6) + 0.012 * Math.sin(a * 9 - v * 8) * bump(v, 0.6, 0.5) * Math.max(0, s);
  return [bodyWide(v) * c * bag, lerp(0.028, 0.345, v), bodyDeep(v) * s * bag - 0.012 * bump(v, 0.38, 0.5) + 0.006 * bump(v, 0.76, 0.4)];
}

const seatWide = along([[0, 0], [0.1, 0.07], [0.3, 0.118], [0.55, 0.128], [0.8, 0.122], [1, 0.112]]);
const seatDeep = along([[0, 0], [0.1, 0.066], [0.3, 0.104], [0.55, 0.113], [0.8, 0.104], [1, 0.094]]);
function seatPoint(u, v) {
  const a = u * TAU, [c, s] = squircle(a, 2.3);
  return [seatWide(v) * c, lerp(-0.1, 0.075, v), seatDeep(v) * s + 0.013 * bump(v, 0.45, 0.6)];
}

const armWide = along([[0, 0.064], [0.12, 0.06], [0.35, 0.053], [0.5, 0.0505], [0.7, 0.047], [0.8, 0.0495], [0.86, 0.046], [0.885, 0.037], [1, 0.0345]]);
const legWide = along([[0, 0.074], [0.2, 0.073], [0.45, 0.064], [0.55, 0.061], [0.75, 0.057], [0.85, 0.06], [0.9, 0.055], [0.93, 0.04], [1, 0.038]]);

/* ------------------------------------------------------------------- poses */

// Where the right wrist is, from the middle of the hips (the left is its mirror image), which way the elbow points
// and how the body is held. The poses are the photos: fists up at his ears, both arms flexed, both arms in the air.
const POSES = {
  guard: { hand: [0.188, 0.292, -0.125], pole: [0.62, -0.75, 0.22], lean: -0.1, crouch: 0.012 },
  ready: { hand: [0.15, 0.2, -0.12], pole: [0.75, -0.4, 0.5], lean: -0.05, crouch: 0.004 },
  flex: { hand: [0.238, 0.392, -0.01], pole: [0.95, -0.5, 0.1], lean: 0.05, crouch: 0 },
  cheer: { hand: [0.16, 0.525, -0.015], pole: [1, -0.1, 0.25], lean: 0.07, crouch: 0 },
  brace: { hand: [0.085, 0.405, -0.14], pole: [0.8, -0.6, 0.1], lean: 0.2, crouch: 0.03 },
};
/** A fist held back for a power punch: up behind his shoulder, the elbow out and back. */
const HELD = { hand: [0.208, 0.4, 0.05], pole: [0.85, -0.2, 0.6] };

export class Ari {
  /** @param THREE the drawing library, as the stage has it */
  constructor(THREE) {
    const T = (this.THREE = THREE);
    this.group = new T.Group();
    this.clock = 0;
    this.mood = "guard";
    this.weights = { guard: 1, ready: 0, flex: 0, cheer: 0, brace: 0 };
    /** How lively he is on his feet: 0 stands still, 1 bounces like a boxer. */
    this.bounce = 1;
    this.beat = 2.5; // bounces a second
    this.lift = 0; // off the floor, when he jumps for joy

    // ---- what he is made of
    const cloth = (map, more = {}) => new T.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 0.9, roughness: 0.95, metalness: 0, sheen: 0.22, sheenRoughness: 0.6, sheenColor: new T.Color(0xcfd6e6), ...more });
    const marlMap = painted(T, 256, 256, (ctx, w, h) => marl(ctx, w, h, GREY, 5), { repeat: [1, 1] });
    const hoodCloth = cloth(marlMap);
    const bodyCloth = cloth(hoodiePicture(T));
    const brown = { sheenColor: new T.Color(0xffd9bf), sheen: 0.18 };
    const seatCloth = cloth(seatPicture(T), brown);
    const skin = (this.skin = new T.MeshPhysicalMaterial({ color: SKIN, roughness: 0.58, metalness: 0, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new T.Color(0xff8a66) }));
    const thread = new T.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.95 });
    const shadow = new T.MeshBasicMaterial({ color: 0x0b0c11 });
    const mesh = (geometry, material, parent) => {
      const m = new T.Mesh(geometry, material);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // ---- hips, chest and head: three things that turn a little differently, so that a punch goes through him
    this.hips = new T.Group();
    this.chest = new T.Group();
    this.head = new T.Group();
    this.group.add(this.hips);
    this.hips.add(this.chest);
    this.chest.add(this.head);
    this.head.position.fromArray(BODY.head);

    mesh(loft(T, 44, 16, seatPoint), seatCloth, this.hips);
    mesh(loft(T, 56, 34, bodyPoint), bodyCloth, this.chest);

    const hood = mesh(wrapped(T, loft(T, 64, 44, hoodPoint, { flip: true }), 0.085), hoodCloth, this.head);
    hood.geometry.computeBoundingSphere();
    for (const side of [-1, 1]) {
      const line = new T.CatmullRomCurve3(hoodSeam(side).map((p) => new T.Vector3(...p)));
      mesh(new T.TubeGeometry(line, 48, 0.0021, 5), thread, this.head).castShadow = false;
    }
    // inside the hood there is only its own shadow
    const face = new T.Mesh(new T.SphereGeometry(0.1, 24, 16), shadow);
    face.position.set(0, -0.006, -0.036);
    face.scale.set(0.9, 1.06, 0.9);
    this.head.add(face);
    // the hood's edge round the opening
    const edge = mesh(new T.TorusGeometry(0.097, 0.011, 10, 40), hoodCloth, this.head);
    edge.position.set(0, -0.006, -0.094);
    edge.scale.set(0.93, 1.08, 1);

    // ---- arms: a sleeve each, a fist at its end, and a glove for when he is on fire
    this.arms = [-1, 1].map((side) => {
      const hose = new Hose(T, { around: 20, rings: 26, radius: armWide, material: cloth(sleevePicture(T, side < 0)) });
      this.chest.add(hose.mesh);
      const hand = new T.Group(), mirror = new T.Group();
      mirror.scale.set(side * 1.16, 1.16, 1.16);
      hand.add(mirror);
      this.chest.add(hand);
      this.#fist(mirror, skin);
      const glove = this.#glove(mirror);
      // back: how far the fist is held back (0 to 1, it gets there quickly); gathered: how much strength is in it
      return { side, hose, hand, glove, gloved: new Spring(0, 260, 18), at: -1, from: [0, 0, 0], target: new T.Vector3(), reach: [0, 0, 0], swell: new Spring(1, 500, 22), wrist: new T.Vector3(), knuckles: new T.Vector3(), holding: false, back: 0, gathered: 0, out: PUNCH.out, stay: PUNCH.stay, home: PUNCH.back };
    });

    // ---- legs and bare feet
    this.legs = [-1, 1].map((side) => {
      const hose = new Hose(T, { around: 18, rings: 22, radius: legWide, material: cloth(legPicture(T, side < 0), brown) });
      this.group.add(hose.mesh);
      const foot = new T.Group(), mirror = new T.Group();
      mirror.scale.x = side;
      foot.add(mirror);
      this.group.add(foot);
      this.#foot(mirror, skin);
      // an orthodox stance: the left foot a little ahead
      return { side, hose, foot, home: [side * BODY.stance, 0, side > 0 ? 0.05 : -0.035], step: new Spring(0, 520, 20), toe: side * -0.24 };
    });

    // ---- what gives him weight
    this.twist = new Spring(0, 210, 15); // the turn of his shoulders into a punch
    this.lean = new Spring(0, 170, 17); // forward (negative) and back
    this.lunge = new Spring(0, 240, 20); // his whole body towards the toy
    this.dip = new Spring(0, 260, 16); // down into his knees
    this.sway = new Spring(0, 90, 11); // from foot to foot
    this.nod = new Spring(0, 130, 9); // the hood, a moment behind the rest
    this.turn = new Spring(0, 110, 9);
    this.coil = 0; // his shoulders turned away from the toy, behind the fist he holds back
    this.load = 0; // and his weight on his back foot
    this.#pose(0);
  }

  /** A small boy's fist: round, four fingers rolled over the front, the thumb on top. Built as the right one; -z is where the knuckles point. */
  #fist(parent, skin) {
    const T = this.THREE;
    const part = (geometry, x, y, z) => {
      const m = new T.Mesh(geometry, skin);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    // the hand itself: boxier than a ball, as a fist is
    part(ball(T, 22, 16, (x, y, z) => [0.0275 * Math.sign(x) * Math.abs(x) ** 0.8, 0.033 * Math.sign(y) * Math.abs(y) ** 0.82, 0.031 * Math.sign(z) * Math.abs(z) ** 0.85]), 0, 0, -0.018);
    for (let i = 0; i < 4; i++) {
      const y = -0.0215 + i * 0.0143, small = i === 0 ? 0.9 : 1;
      const finger = part(new T.CapsuleGeometry(0.0086 * small, 0.026, 6, 12), -0.002, y, -0.043 + (i === 0 || i === 3 ? 0.003 : 0));
      finger.rotation.z = Math.PI / 2;
      part(new T.SphereGeometry(0.0088 * small, 12, 10), 0.0205, y, -0.036); // a knuckle
    }
    const thumb = part(new T.CapsuleGeometry(0.0098, 0.02, 6, 12), -0.006, 0.0335, -0.028);
    thumb.rotation.x = Math.PI / 2 - 0.25;
    thumb.rotation.z = 0.2;
    const wrist = part(new T.CapsuleGeometry(0.0235, 0.04, 6, 14), 0, 0, 0.018);
    wrist.rotation.x = Math.PI / 2;
  }

  /** A boxing glove over the fist, for when he is on fire: gold, with a white cuff. */
  #glove(parent) {
    const T = this.THREE, glove = new T.Group();
    const leather = (this.leather = this.leather ?? new T.MeshPhysicalMaterial({ color: 0xf2a814, roughness: 0.32, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.25, emissive: 0xff6a00, emissiveIntensity: 0.55 }));
    const trim = (this.trim = this.trim ?? new T.MeshStandardMaterial({ color: 0xfaf6ec, roughness: 0.6 }));
    const add = (geometry, material, x, y, z) => {
      const m = new T.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = true;
      glove.add(m);
      return m;
    };
    add(ball(T, 26, 18, (x, y, z) => [0.05 * x, 0.056 * y * (1 - 0.12 * Math.max(0, z)), 0.058 * (z < 0 ? Math.sign(z) * Math.abs(z) ** 0.8 : z)]), leather, 0, 0, -0.026);
    add(ball(T, 16, 12, (x, y, z) => [0.02 * x, 0.027 * y, 0.036 * z]), leather, -0.043, 0.004, -0.02); // the thumb, on the inside
    const cuff = add(new T.CylinderGeometry(0.039, 0.036, 0.042, 22, 1), trim, 0, 0, 0.044);
    cuff.rotation.x = Math.PI / 2;
    const band = add(new T.TorusGeometry(0.0385, 0.005, 8, 24), leather, 0, 0, 0.024);
    void band;
    glove.scale.setScalar(0.001);
    glove.visible = false;
    parent.add(glove);
    return glove;
  }

  /** A bare foot, built as the right one: toes towards -z, the big toe on the inside. */
  #foot(parent, skin) {
    const T = this.THREE;
    const part = (geometry, x, y, z) => {
      const m = new T.Mesh(geometry, skin);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    part(ball(T, 20, 14, (x, y, z) => [0.031 * x * (1 - 0.18 * Math.max(0, z)), 0.021 * y, 0.056 * z]), 0, 0.021, -0.018);
    part(new T.SphereGeometry(0.026, 16, 12), 0, 0.025, 0.027); // the heel
    part(ball(T, 16, 12, (x, y, z) => [0.027 * x, 0.036 * y, 0.029 * z]), 0, 0.052, 0.022); // the ankle, up into the cuff
    for (let i = 0; i < 5; i++) part(new T.SphereGeometry(0.0108 - i * 0.0011, 10, 8), -0.021 + i * 0.0108, 0.0125 - i * 0.0006, -0.071 + i * i * 0.0022);
  }

  /* ---------------------------------------------------------------- acting */

  /** How he holds himself when he is not punching: "guard", "ready", "flex", "cheer" or "brace". */
  setMood(mood) {
    this.mood = mood;
  }

  /** Gloves on or off. */
  setGloves(on) {
    for (const arm of this.arms) {
      arm.gloved.target = on ? 1 : 0;
      if (on) arm.glove.visible = true;
    }
  }

  /**
   * Holds a fist back for a power punch: up behind his shoulder, his body turned away with it. `gathered` is how
   * much strength is in it, from 0 to 1: it shakes with it. Said again with every picture while he holds it.
   */
  hold(side, gathered = 0) {
    for (const arm of this.arms) {
      arm.holding = arm.side === (side < 0 ? -1 : 1);
      arm.gathered = arm.holding ? clamp(gathered, 0, 1) : 0;
    }
  }

  /** Lowers a fist he held back, without a punch. */
  lower() {
    for (const arm of this.arms) (arm.holding = false), (arm.gathered = 0);
  }

  /**
   * Throws a punch at a place in the world. `side` is -1 for his left fist
   * and 1 for his right; `power` is 1 for a punch like any other. `wound` is
   * how much strength the fist had gathered while it was held back (0 for a
   * plain punch): all of him goes into that one. Returns after how many
   * seconds the fist is there.
   */
  punch(side, target, power = 1, wound = 0) {
    const arm = this.arms[side < 0 ? 0 : 1], big = 1 + 1.5 * wound;
    arm.from = [...arm.reach];
    arm.target.copy(target);
    arm.at = 0;
    arm.power = power * (1 + wound);
    arm.holding = false;
    arm.gathered = 0;
    arm.out = PUNCH.out + PUNCH.more.out * wound;
    arm.stay = PUNCH.stay + PUNCH.more.stay * wound;
    arm.home = PUNCH.back + PUNCH.more.back * wound;
    // the shoulder goes with it, he leans in and comes off his back foot
    this.twist.kick(side * 7.5 * power * big);
    this.lean.kick(-2.1 * power * big);
    this.lunge.kick(-0.85 * power * big);
    this.dip.kick(0.22 * big);
    this.sway.kick(side * 0.25 * big);
    this.turn.kick(-side * 3);
    this.nod.kick(1.6 * big);
    this.legs[side < 0 ? 0 : 1].step.kick(0.55 * big);
    return arm.out;
  }

  /** Something blew up in front of him: he rocks back. */
  flinch(strength = 1) {
    this.lean.kick(5.5 * strength);
    this.lunge.kick(1.7 * strength);
    this.dip.kick(0.9 * strength);
    this.nod.kick(-7 * strength);
  }

  /** A jump for joy. */
  hop(strength = 1) {
    this.jump = { at: 0, height: 0.11 * strength };
  }

  /** Where a fist's knuckles are, in the world. */
  knuckles(side) {
    return this.arms[side < 0 ? 0 : 1].knuckles;
  }

  /** Moves him on by `dt` seconds. */
  update(dt) {
    this.clock += dt;
    for (const mood in this.weights) this.weights[mood] += ((mood === this.mood ? 1 : 0) - this.weights[mood]) * Math.min(1, dt * 9);
    for (const spring of [this.twist, this.lean, this.lunge, this.dip, this.sway, this.nod, this.turn]) spring.step(dt);
    // a fist is held back in a tenth of a second or so, and with it his shoulders turn away and his weight goes back
    let coil = 0, load = 0;
    for (const arm of this.arms) {
      arm.back += ((arm.holding ? 1 : 0) - arm.back) * Math.min(1, dt * (arm.holding ? 15 : 22));
      coil -= arm.side * arm.back;
      load = Math.max(load, arm.back);
      arm.swell.target = 1 + 0.2 * arm.gathered;
    }
    this.coil += (coil - this.coil) * Math.min(1, dt * 14);
    this.load += (load - this.load) * Math.min(1, dt * 14);
    if (this.jump) {
      this.jump.at += dt;
      const t = this.jump.at / 0.42;
      this.lift = t >= 1 ? 0 : this.jump.height * 4 * t * (1 - t);
      if (t >= 1) this.jump = null;
    }
    this.#pose(dt);
  }

  #pose(dt) {
    const T = this.THREE, w = this.weights, t = this.clock;
    const mix = (key, i) => {
      let sum = 0;
      for (const mood in w) sum += w[mood] * (i === undefined ? POSES[mood][key] : POSES[mood][key][i]);
      return sum;
    };
    // on his toes: a boxer's bounce, and the weight going from one foot to the other
    const lively = this.bounce * (w.guard + 0.5 * w.ready + 0.25 * w.cheer);
    const beat = t * this.beat * TAU;
    const hopping = Math.max(0, Math.sin(beat)) ** 1.5 * 0.011 * lively;
    const shift = Math.sin(beat / 2) * 0.012 * lively + this.sway.value * 0.02;
    const breath = Math.sin(t * 2.1) * 0.0025;

    // ---- hips, chest, head
    const coil = this.coil, load = this.load;
    const crouch = mix("crouch") + Math.max(0, this.dip.value) * 0.03 + load * 0.02;
    this.hips.position.set(shift + coil * 0.012, BODY.hip - crouch + hopping * (1 - 0.7 * load) + this.lift, this.lunge.value * 0.045 + load * 0.022);
    this.hips.rotation.set(this.lean.value * 0.03, this.twist.value * 0.22 + coil * 0.2, -shift * 0.9, "YXZ");
    this.chest.rotation.set(mix("lean") + this.lean.value * 0.075 + breath + load * 0.07, this.twist.value * 0.34 + coil * 0.36, shift * 0.6, "YXZ");
    this.chest.scale.set(1, 1 + breath * 1.6, 1);
    // his hood stays on the toy while the rest of him turns away
    this.head.rotation.set(-0.06 + this.nod.value * 0.035 - mix("lean") * 0.6 - load * 0.05, this.turn.value * 0.05 - this.twist.value * 0.1 - coil * 0.42, this.sway.value * 0.03, "YXZ");
    this.hips.updateMatrix();
    this.chest.updateMatrix();
    this.group.updateWorldMatrix(true, false);
    const chestInGroup = (this.m1 ??= new T.Matrix4()).multiplyMatrices(this.hips.matrix, this.chest.matrix);
    const worldToChest = (this.m2 ??= new T.Matrix4()).multiplyMatrices(this.group.matrixWorld, chestInGroup).invert();
    const chestToWorld = (this.m3 ??= new T.Matrix4()).multiplyMatrices(this.group.matrixWorld, chestInGroup);
    const v = (this.v ??= new T.Vector3());

    // ---- arms
    for (const arm of this.arms) {
      const s = arm.side, shoulder = [s * BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2]];
      const rest = [s * mix("hand", 0) + Math.sin(beat + s) * 0.004 * lively, mix("hand", 1) + hopping * 0.6 + Math.sin(beat * 0.5 + s * 1.3) * 0.004, mix("hand", 2)];
      // held back, the fist is beside his shoulder, and the more it has gathered the more it shakes
      const back = smooth(0, 1, arm.back), shaking = arm.gathered * arm.gathered * 0.0042;
      if (back > 0.001) {
        rest[0] = lerp(rest[0], s * HELD.hand[0] + Math.sin(t * 83 + s) * shaking, back);
        rest[1] = lerp(rest[1], HELD.hand[1] + 0.02 * arm.gathered + Math.sin(t * 97) * shaking, back);
        rest[2] = lerp(rest[2], HELD.hand[2] + 0.02 * arm.gathered + Math.sin(t * 71 + 2) * shaking, back);
      }
      let wrist = rest, struck = 0;
      if (arm.at >= 0) {
        arm.at += dt;
        // out fast, a moment there, and back more slowly
        v.copy(arm.target).applyMatrix4(worldToChest);
        let dx = v.x - shoulder[0], dy = v.y - shoulder[1], dz = v.z - shoulder[2];
        const far = Math.hypot(dx, dy, dz) || 1;
        // the wrist stops a fist short of what is hit, and no further out than the arm is long
        const stop = Math.min(far - BODY.fist * 0.92, (BODY.upper + BODY.fore) * 0.985);
        const there = [shoulder[0] + (dx / far) * stop, shoulder[1] + (dy / far) * stop, shoulder[2] + (dz / far) * stop];
        if (arm.at < arm.out) {
          const k = 1 - (1 - arm.at / arm.out) ** 2.4;
          wrist = [lerp(arm.from[0], there[0], k), lerp(arm.from[1], there[1], k), lerp(arm.from[2], there[2], k)];
          struck = k;
        } else if (arm.at < arm.out + arm.stay) {
          wrist = there;
          struck = 1;
          if (!arm.landed) {
            arm.landed = true;
            arm.swell.kick(3.2 * (arm.power ?? 1));
          }
        } else {
          const k = smooth(0, 1, (arm.at - arm.out - arm.stay) / arm.home);
          wrist = [lerp(there[0], rest[0], k), lerp(there[1], rest[1], k), lerp(there[2], rest[2], k)];
          struck = 1 - k;
          if (k >= 1) arm.at = -1;
        }
        if (arm.at >= 0 && arm.at < arm.out) arm.landed = false;
      }
      const held = back * (1 - struck);
      const pole = [s * lerp(mix("pole", 0), HELD.pole[0], held), lerp(mix("pole", 1), HELD.pole[1], held) - struck * 0.25, lerp(mix("pole", 2), HELD.pole[2], held) + struck * 0.2];
      const [joint, reach] = elbow(shoulder, wrist, BODY.upper, BODY.fore, pole);
      arm.reach = reach;
      arm.swell.step(dt);
      arm.hose.bend(shoulder, joint, reach, [0, -0.55, 0.83], arm.swell.value);
      // the fist carries on where the forearm points, and turns over as it lands
      let fx = reach[0] - joint[0], fy = reach[1] - joint[1], fz = reach[2] - joint[2];
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl; fy /= fl; fz /= fl;
      const zAxis = (this.a ??= new T.Vector3()).set(-fx, -fy, -fz);
      const xAxis = (this.b ??= new T.Vector3()).set(1, 0, 0.0001).addScaledVector(zAxis, -zAxis.x).normalize();
      const yAxis = (this.c ??= new T.Vector3()).crossVectors(zAxis, xAxis);
      arm.hand.matrix.makeBasis(xAxis, yAxis, zAxis);
      arm.hand.quaternion.setFromRotationMatrix(arm.hand.matrix);
      arm.hand.rotateZ(s * struck * 1.25);
      arm.hand.position.set(reach[0] + fx * 0.012, reach[1] + fy * 0.012, reach[2] + fz * 0.012);
      const grown = arm.swell.value;
      arm.hand.scale.setScalar(1 + (grown - 1) * 0.6);
      arm.gloved.step(dt);
      const g = clamp(arm.gloved.value, 0, 1.4);
      arm.glove.scale.setScalar(Math.max(0.001, g));
      if (g < 0.02 && arm.gloved.target === 0) arm.glove.visible = false;
      arm.wrist.set(reach[0], reach[1], reach[2]).applyMatrix4(chestToWorld);
      arm.knuckles.set(reach[0] + fx * BODY.fist, reach[1] + fy * BODY.fist, reach[2] + fz * BODY.fist).applyMatrix4(chestToWorld);
    }

    // ---- legs: the feet stay where they are, the knees take up what the hips do
    for (const leg of this.legs) {
      const s = leg.side;
      leg.step.step(dt);
      const up = Math.max(0, leg.step.value) * 0.03 + this.lift * 0.85;
      // on a bounce the heels come off the floor first
      const heel = hopping * 2.2 + Math.max(0, leg.step.value) * 0.5;
      leg.foot.position.set(leg.home[0], up, leg.home[2]);
      leg.foot.rotation.set(heel * 3.2 + (this.lift > 0.01 ? 0.5 : 0), leg.toe, 0, "YXZ");
      v.set(s * BODY.socket[0], BODY.socket[1], BODY.socket[2]).applyMatrix4(this.hips.matrix);
      const hip = [v.x, v.y, v.z], ankle = [leg.home[0], up + 0.058 + heel * 0.6, leg.home[2] + 0.02];
      const [knee, end] = elbow(hip, ankle, BODY.thigh, BODY.shin, [s * 0.28, 0.1, -1]);
      leg.hose.bend(hip, knee, end, [s * 0.3, 0, 1]);
    }
  }
}

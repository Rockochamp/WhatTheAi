// Glue It Wrong — Claude Fable 5.2 edition. Everything that is drawn: the toy
// motorcycle in its four shapes, the workbench and Leo's playroom. All of it
// is canvas paths; there are no picture files.
import { clamp, lerp, TAU, rng } from "../../../js/fable/kit.js?v=1";
import { SPOTS, BUILDS, GLUE, PHASE, IMPATIENT, glueToys } from "./sim.js?v=2";

const INK = "#1c2340",
  BLOCKS = ["#ff5a4d", "#ffd23b", "#3d7bff", "#4fd06a", "#ff9a3d", "#b46bff"],
  PAINT = { body: "#7f9fbd", light: "#a9c4dc", dark: "#5f809f", black: "#22252f", silver: "#d5dce2", steel: "#aeb8c1", gold: "#f6b92b", glass: "rgba(203, 235, 255, 0.62)", rim: "#8fd0f5", tyre: "#282a33", glue: "#fff3b0" };
/** One unit of the bike's own drawing is this many units of the room. */
export const K = 0.3;
/** Where the wheel is glued on, in the bike's own drawing: the joint, how the fork is turned, how far the bike is lifted for it. */
const MOUNT = { top: { at: [52, 57], turn: Math.PI, lift: 0 }, belly: { at: [48, 11], turn: 0, lift: 29 }, front: { at: [77, 41], turn: 0.32, lift: 0 } };
/** The middle of each glowing spot. */
const SPOT = { top: [50, 64], belly: [44, 2], front: [85, 27] };
const EYE = [85.2, 46.2];

const hash = (n) => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const poly = (g, pts) => {
  g.beginPath();
  for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
  g.closePath();
};
const paint = (g, fill, line = 1.4, stroke = INK) => {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (line) {
    g.lineWidth = line;
    g.strokeStyle = stroke;
    g.stroke();
  }
};
const circle = (g, x, y, r) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
};
const oval = (g, x, y, rx, ry, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
};
const box = (g, x, y, w, h, r = 0) => {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
const stroke = (g, x0, y0, x1, y1, width, color = INK) => {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
};
/** A five-pointed star, point up where y points up. */
const starPath = (g, x, y, r, turn = Math.PI / 2, inner = 0.5) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (i * Math.PI) / 5,
      q = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
};

/* ------------------------------------------------------------- the bike */

// The bike is drawn in its own units, y pointing up: the rear wheel stands
// on y = 0, the nose is at x = 90. The front end is a drawing of its own.

function wheel(g, x, y, r, spin, kind) {
  g.lineWidth = r * 0.3;
  g.strokeStyle = PAINT.tyre;
  circle(g, x, y, r * 0.85);
  g.stroke();
  g.lineWidth = 1.1;
  g.strokeStyle = INK;
  circle(g, x, y, r);
  g.stroke();
  if (kind === "rear") {
    // a white disc with a light-blue ring
    circle(g, x, y, r * 0.71);
    paint(g, "#fff", 1);
    g.lineWidth = r * 0.16;
    g.strokeStyle = PAINT.rim;
    circle(g, x, y, r * 0.5);
    g.stroke();
    g.fillStyle = PAINT.rim;
    for (let i = 0; i < 5; i++) {
      const a = spin + (i * TAU) / 5;
      circle(g, x + Math.cos(a) * r * 0.26, y + Math.sin(a) * r * 0.26, r * 0.075);
      g.fill();
    }
    circle(g, x, y, r * 0.13);
    paint(g, PAINT.silver, 0.8);
  } else {
    // silver spokes you can see through
    g.lineWidth = 0.9;
    g.strokeStyle = PAINT.steel;
    for (let i = 0; i < 9; i++) {
      const a = spin + (i * TAU) / 9;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68);
      g.stroke();
    }
    g.lineWidth = r * 0.13;
    g.strokeStyle = PAINT.silver;
    circle(g, x, y, r * 0.655);
    g.stroke();
    g.lineWidth = 0.8;
    g.strokeStyle = INK;
    circle(g, x, y, r * 0.72);
    g.stroke();
    circle(g, x, y, r * 0.18);
    paint(g, "#eef2f5", 0.8);
  }
}

/** The part that broke off, drawn from where it snapped: the fork points down to the wheel. */
function frontEnd(g, { spin = 0, length = 32, spring = false } = {}) {
  const L = length;
  g.lineJoin = g.lineCap = "round";
  wheel(g, 0, -L, 14, spin, "front");
  box(g, -2.1, -L * 0.62, 4.2, L * 0.62 + 1, 1.2);
  paint(g, "#eef2f5", 1.1);
  box(g, -3, -L - 1.5, 6, L * 0.5, 1.6);
  paint(g, PAINT.silver, 1.1);
  if (spring) {
    // on the pogo bike the fork is a spring
    g.beginPath();
    const n = 6,
      low = -L + 14.5;
    for (let i = 0; i <= n; i++) g.lineTo(i % 2 ? 4.8 : -4.8, -2.5 + ((low + 2.5) * i) / n);
    g.lineWidth = 2.6;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 1.3;
    g.strokeStyle = "#ff5a4d";
    g.stroke();
  }
  // the mudguard: a shiny black arc over the wheel
  g.beginPath();
  g.arc(0, -L, 16.3, 0.11 * TAU, 0.43 * TAU);
  g.lineWidth = 4.2;
  g.strokeStyle = INK;
  g.stroke();
  g.lineWidth = 2.4;
  g.strokeStyle = "#17181f";
  g.stroke();
  g.beginPath();
  g.arc(0, -L, 16.7, 0.2 * TAU, 0.3 * TAU);
  g.lineWidth = 0.8;
  g.strokeStyle = "rgba(255,255,255,0.9)";
  g.stroke();
  box(g, -3.8, -2.6, 7.6, 5, 1.2); // the clamp it snapped off at
  paint(g, PAINT.steel, 1.1);
}

/** The wheel lying flat on its mast and spinning: a rotor. */
function rotor(g, x, y, spin) {
  box(g, x - 2.1, y - 2, 4.2, 14, 1.2);
  paint(g, "#eef2f5", 1.1);
  box(g, x - 3, y + 8, 6, 9.5, 1.6);
  paint(g, PAINT.silver, 1.1);
  const top = y + 19.5;
  oval(g, x, top, 40, 5.8);
  paint(g, "rgba(255,255,255,0.55)", 0.7, "rgba(28, 35, 64, 0.35)");
  g.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) {
    const a = spin * 0.6 + (i * TAU) / 3;
    g.strokeStyle = i ? "rgba(255,255,255,0.95)" : "rgba(28, 35, 64, 0.4)";
    g.beginPath();
    g.ellipse(x, top, 35.5, 4.6, 0, a, a + 1.1);
    g.stroke();
  }
  oval(g, x, top, 17.5, 4);
  paint(g, PAINT.tyre, 1.2);
  oval(g, x, top, 12.6, 2.7);
  paint(g, "#4a4f5d", 0);
  g.strokeStyle = PAINT.silver;
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * TAU) / 5;
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + Math.cos(a) * 12, top + Math.sin(a) * 2.5);
    g.stroke();
  }
  // the mudguard has become its cap
  g.beginPath();
  g.ellipse(x, top + 1.2, 7.6, 5.6, 0, 0, Math.PI);
  g.closePath();
  paint(g, "#17181f", 1.2);
  g.beginPath();
  g.ellipse(x, top + 1.2, 5.4, 4, 0, 0.5 * Math.PI, 0.85 * Math.PI);
  g.lineWidth = 0.8;
  g.strokeStyle = "rgba(255,255,255,0.9)";
  g.stroke();
}

/** The bike without its front end. `eye` is where the headlight looks, each part from -1 to 1. */
function body(g, { spin = 0, eye = [0.5, 0], blink = false, stub = false, flame = 0, t = 0 } = {}) {
  g.lineJoin = g.lineCap = "round";
  // the far mirror
  stroke(g, 72.6, 58, 71.4, 64.6, 1.6);
  oval(g, 70.4, 66.6, 3.6, 2.3, -0.25);
  paint(g, "#3b4050", 1.1);
  // swingarm and rear wheel
  poly(g, [[16, 11.5], [44, 15], [44, 22], [16, 16.5]]); // prettier-ignore
  paint(g, PAINT.black, 1.2);
  wheel(g, 16, 14, 14, spin, "rear");
  if (flame > 0) {
    // turbo: a flame from the exhaust
    const len = (20 + 7 * Math.sin(t * 47) + 4 * Math.sin(t * 31)) * flame;
    g.beginPath();
    g.moveTo(27, 13.4);
    g.quadraticCurveTo(27 - len * 0.5, 15.5, 27 - len, 9.4);
    g.quadraticCurveTo(27 - len * 0.5, 3.6, 27, 5.6);
    g.closePath();
    paint(g, "#ff8a2b", 0.9);
    g.beginPath();
    g.moveTo(27, 11.6);
    g.quadraticCurveTo(27 - len * 0.3, 12.2, 27 - len * 0.58, 9.4);
    g.quadraticCurveTo(27 - len * 0.3, 6.6, 27, 7.2);
    g.closePath();
    paint(g, "#fff3a0", 0);
  }
  poly(g, [[26, 6.4], [42, 8], [42, 13], [27, 12]]); // the exhaust
  paint(g, PAINT.silver, 1.1);
  // frame
  poly(g, [[30, 26], [48, 13], [64, 15], [62, 42], [42, 46], [32, 42]]); // prettier-ignore
  paint(g, PAINT.black, 1.2);
  // tail and seat
  poly(g, [[1, 54], [9, 46.5], [26, 40], [43, 40], [43, 46], [27, 47.5], [13, 52], [4, 57.5]]); // prettier-ignore
  paint(g, PAINT.body, 1.4);
  poly(g, [[1, 54], [4.4, 50.8], [6.6, 54], [4, 57.5]]); // prettier-ignore
  paint(g, "#ff5a4d", 1);
  poly(g, [[13, 51.5], [26, 47], [45, 46], [47, 51], [41, 52.5], [27, 52.5], [16, 55.5]]); // prettier-ignore
  paint(g, PAINT.black, 1.3);
  if (stub) {
    // where the fork snapped off
    poly(g, [[75.4, 39], [80, 40], [82, 33.6], [79.8, 35.2], [79.2, 32], [77.4, 34.8], [75.6, 32.6]]); // prettier-ignore
    paint(g, PAINT.silver, 1);
  }
  // the fairing, grey-blue
  poly(g, [[35, 13], [62, 9], [70, 22], [77, 36], [85, 40.5], [89.5, 45], [84, 52.5], [73, 55.5], [64, 57.5], [54, 58.5], [47, 55], [45, 47], [42, 36], [36, 24]]); // prettier-ignore
  paint(g, PAINT.body, 1.5);
  poly(g, [[49.5, 55], [55, 57], [64, 56], [73, 54], [82.5, 51], [78, 49.4], [66, 51.6], [52, 52.4]]); // prettier-ignore
  paint(g, PAINT.light, 0);
  poly(g, [[36.6, 14.4], [61.4, 10.6], [65, 16.8], [39, 20]]); // prettier-ignore
  paint(g, PAINT.dark, 0);
  for (let i = 0; i < 3; i++) {
    const x = 57.2 + i * 4.5; // air vents
    poly(g, [[x, 22.6], [x + 2.4, 22.6], [x + 5.2, 32.6], [x + 2.8, 32.6]]); // prettier-ignore
    paint(g, "#2a3242", 0);
  }
  // the checker stripe, and the gold letters on it
  g.save();
  g.translate(45, 36.4);
  g.rotate(0.085);
  const q = 2.75;
  box(g, 0, 0, q * 12, q * 2, 0.4);
  paint(g, "#fff", 0);
  g.fillStyle = "#16171d";
  for (let i = 0; i < 12; i++) g.fillRect(i * q, i % 2 ? 0 : q, q, q);
  box(g, 0, 0, q * 12, q * 2, 0.4);
  paint(g, null, 0.8);
  g.translate(q * 6, q - 2.35);
  g.scale(1, -1);
  g.font = '700 6.6px "Fredoka", "Trebuchet MS", sans-serif';
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineWidth = 1.7;
  g.strokeStyle = "#16171d";
  g.strokeText("S.W.A.T", 0, 0);
  g.fillStyle = PAINT.gold;
  g.fillText("S.W.A.T", 0, 0);
  g.restore();
  // windshield
  g.beginPath();
  g.moveTo(68.6, 56.6);
  g.quadraticCurveTo(70, 66.5, 76.5, 66.4);
  g.quadraticCurveTo(82, 62, 86.8, 50.6);
  g.lineTo(84, 52.5);
  g.closePath();
  paint(g, PAINT.glass, 1.2);
  stroke(g, 74.6, 63.6, 80.4, 57.4, 0.9, "rgba(255,255,255,0.9)");
  // the headlight, which is also its eye
  oval(g, EYE[0], EYE[1], 3.4, 3.1);
  paint(g, "#fffbe6", 1);
  if (blink) stroke(g, EYE[0] - 2.2, EYE[1] - 0.2, EYE[0] + 2.2, EYE[1] - 0.2, 1);
  else {
    circle(g, EYE[0] + eye[0] * 1.4, EYE[1] + eye[1] * 1.2, 1.5);
    paint(g, INK, 0);
    circle(g, EYE[0] + eye[0] * 1.4 + 0.5, EYE[1] + eye[1] * 1.2 + 0.5, 0.45);
    paint(g, "#fff", 0);
  }
  // the near mirror and the grip
  stroke(g, 78.6, 56.4, 81.4, 62, 1.8);
  oval(g, 83, 64, 4.1, 2.6, 0.3);
  paint(g, PAINT.black, 1.1);
  oval(g, 83.7, 64.6, 1.7, 0.8, 0.3);
  paint(g, PAINT.rim, 0);
  stroke(g, 63, 58.6, 68, 61.4, 3.2);
}

/**
 * The whole bike in one of its shapes, standing with (50, 0) of its drawing
 * on the origin. `o.build` is "bench" (no front end), "heli", "pogo" or "moto".
 */
function bike(g, o) {
  const pose = { spin: o.spin, eye: o.eye, blink: o.blink, t: o.t };
  g.save();
  if (o.build === "pogo") {
    const L = o.length ?? 26;
    g.translate(0, 14 + L); // up to the joint under the belly
    g.save();
    g.rotate(o.sway ?? 0);
    frontEnd(g, { spin: o.spin, length: L, spring: true });
    g.restore();
    g.rotate(o.tilt ?? 0.14);
    g.scale(1 + (o.squash ?? 0) * 0.07, 1 - (o.squash ?? 0) * 0.1);
    g.translate(-48, -11);
    body(g, pose);
  } else {
    const about = o.build === "moto" ? [16, 0] : [50, 30];
    g.translate(about[0] - 50, about[1]);
    g.rotate(o.tilt ?? 0);
    g.translate(-about[0], -about[1]);
    if (o.build === "moto") {
      g.save();
      g.translate(MOUNT.front.at[0], MOUNT.front.at[1]);
      g.rotate(MOUNT.front.turn + (o.sway ?? 0));
      frontEnd(g, { spin: o.spin });
      g.restore();
    }
    body(g, { ...pose, stub: o.build === "bench", flame: o.flame ?? 0 });
    if (o.build === "heli") {
      g.save();
      g.translate(MOUNT.top.at[0], MOUNT.top.at[1]);
      g.rotate(o.sway ?? 0);
      rotor(g, 0, 0, o.rotor ?? 0);
      g.restore();
    }
  }
  g.restore();
}

/* ------------------------------------------------------------- the toys */

// Each is drawn standing on the origin, about ten units wide, y pointing up.
function duck(g, squash = 0) {
  g.save();
  g.scale(1 + squash * 0.3, 1 - squash * 0.5);
  poly(g, [[-4.2, 4.8], [-6.8, 7.4], [-3, 6.4]]); // prettier-ignore
  paint(g, "#ffd23b", 0.7);
  oval(g, 0, 3.4, 5.2, 3.4);
  paint(g, "#ffd23b", 0.7);
  circle(g, 3.1, 7.4, 2.7);
  paint(g, "#ffd23b", 0.7);
  poly(g, [[5.3, 7.9], [7.8, 7.1], [5.3, 6.3]]); // prettier-ignore
  paint(g, "#ff8a3d", 0.6);
  circle(g, 3.9, 8.1, 0.55);
  paint(g, INK, 0);
  g.restore();
}
function toy(g, kind) {
  if (kind === 0) return duck(g);
  if (kind === 1) {
    box(g, -4, 0, 8, 8, 1);
    paint(g, BLOCKS[2], 0.7);
    starPath(g, 0, 4, 2.6);
    paint(g, "#fff", 0);
  } else if (kind === 2) {
    circle(g, 0, 4.5, 4.5);
    paint(g, "#ff5a4d", 0.7);
    g.beginPath();
    g.arc(0, 4.5, 4.5, 0.2 * TAU, 0.55 * TAU);
    g.lineTo(0, 4.5);
    g.closePath();
    paint(g, "#fff", 0);
    circle(g, 0, 4.5, 4.5);
    paint(g, null, 0.7);
  } else if (kind === 3) {
    for (const x of [-3.2, 3.2]) {
      circle(g, x, 7.8, 1.7);
      paint(g, "#b9773f", 0.7);
    }
    circle(g, 0, 4.4, 4.3);
    paint(g, "#b9773f", 0.7);
    oval(g, 0, 3.2, 2.2, 1.6);
    paint(g, "#f0d2a8", 0);
    for (const x of [-1.6, 1.6]) {
      circle(g, x, 5.4, 0.5);
      paint(g, INK, 0);
    }
    circle(g, 0, 3.6, 0.6);
    paint(g, INK, 0);
  } else {
    box(g, -2.6, 4.2, 5.6, 3, 1.2);
    paint(g, "#bfe9ff", 0.7);
    box(g, -5.2, 1.4, 10.4, 3.8, 1.4);
    paint(g, "#4fd06a", 0.7);
    for (const x of [-3, 3]) {
      circle(g, x, 1.5, 1.5);
      paint(g, PAINT.tyre, 0.5);
    }
  }
}

/** The glue: a small yellow-and-black tube. Its nozzle is on the origin and points down. */
function tube(g, squeeze = 0) {
  g.lineJoin = "round";
  poly(g, [[-0.9, 0], [0.9, 0], [2, 4.6], [-2, 4.6]]); // prettier-ignore
  paint(g, PAINT.black, 0.8);
  box(g, -2.7, 4.2, 5.4, 2.3, 0.6);
  paint(g, PAINT.black, 0.8);
  const pinch = 0.6 + 4 * (1 - 0.35 * squeeze);
  poly(g, [[-3.7, 6.3], [3.7, 6.3], [pinch, 21], [5.5, 25.6], [-5.5, 25.6], [-pinch, 21]]); // prettier-ignore
  paint(g, "#ffd400", 0.9);
  poly(g, [[-4, 10.6], [4, 10.6], [4.3, 16.6], [-4.3, 16.6]]); // prettier-ignore
  paint(g, PAINT.black, 0);
  g.beginPath();
  g.moveTo(0, 15.6);
  g.quadraticCurveTo(2.3, 12.9, 0, 11.6);
  g.quadraticCurveTo(-2.3, 12.9, 0, 15.6);
  paint(g, "#ffd400", 0);
  box(g, -5.8, 25, 11.6, 2.5, 0.5);
  paint(g, PAINT.black, 0.8);
}

/** A hand that shows where to tap. The fingertip is on the origin. */
function hand(g) {
  g.lineJoin = "round";
  box(g, -2, -11, 4, 12, 2);
  paint(g, "#fff", 1.1);
  box(g, -3.4, -19, 10.5, 10, 3);
  paint(g, "#fff", 1.1);
  stroke(g, 2, -10, 2, -13.5, 0.9);
  stroke(g, 4.6, -10, 4.6, -13.5, 0.9);
}

/* -------------------------------------------------------------- drawing */

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
    this.view = { w: 1, h: 1, dpr: 1 };
    this.reset();
  }
  /** Before a run: nothing in the air, nothing remembered. */
  reset() {
    this.t = 0;
    this.random = rng(11);
    this.bits = [];
    this.shake = 0;
    this.spin = 0; // the wheels
    this.whirl = 0; // the rotor
    this.tilt = 0;
    this.blinkAt = 2.4;
    this.silly = null;
    this.stuckAt = [];
    this.loose = null; // the wheel after it popped off
    this.fallen = null; // and the bike it popped off from
    this.swing = {}; // lamps and towers that were bumped: when
    this.pressed = false;
    this.calm = false;
    this.lean = 0; // how far the picture leans forward: turbo
  }
  resize(w, h) {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    this.view = { w, h, dpr };
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  /* -- measures -- */

  /** The workbench, in the bike's own units: the bike stands at x = 0 to 100 on the line y = 0. */
  bench() {
    const { w, h } = this.view,
      wide = w > h * 1.05,
      s = wide ? Math.min(w * 0.0046, h * 0.0058) : Math.min(w * 0.0076, h * 0.0047),
      table = h * (wide ? 0.7 : 0.54),
      ox = w * 0.5 - (wide ? 62 : 50) * s,
      left = -ox / s,
      right = (w - ox) / s,
      bottom = -(h - table) / s;
    return {
      s,
      table,
      ox,
      left,
      right,
      bottom,
      top: table / s,
      wide,
      rest: wide ? [Math.min(right - 20, 136), -3] : [78, -42], // where the wheel lies
      tube: wide ? [Math.max(left + 15, -30), -13] : [22, -46],
      toys: [0, 1, 2, 3, 4].map((i) => (wide ? [lerp(left + 14, right - 14, i / 4), Math.max(bottom + 4, bottom * 0.7)] : [lerp(8, 94, i / 4), Math.max(bottom + 6, -84)])),
      spot: Math.max(9.5, 36 / s),
      gauge: wide ? Math.max(bottom + 14, bottom * 0.4) : -20,
    };
  }
  /** Where the three spots are on the page, for the buttons that lie over them: { top: { x, y, r }, ... } in CSS pixels. */
  spots(run) {
    const B = this.bench(),
      lift = run && ["fly", "glue", "set"].includes(run.phase) ? MOUNT[run.spot].lift : 0;
    return Object.fromEntries(SPOTS.map((spot) => [spot, { x: B.ox + SPOT[spot][0] * B.s, y: B.table - (SPOT[spot][1] + lift) * B.s, r: B.spot * B.s }]));
  }
  /** What lies under a tap on the workbench: "bike", "wheel", "tube", "duck" or "air". */
  hit(px, py) {
    const B = this.bench(),
      x = (px - B.ox) / B.s,
      y = (B.table - py) / B.s,
      near = ([a, b], r) => (x - a) ** 2 + (y - b) ** 2 <= r * r;
    this.tapAt = [x, y];
    if (near(B.rest, 17) || near([B.rest[0] - 28, B.rest[1] + 12], 12)) return "wheel";
    if (near([B.tube[0] + 12, B.tube[1] + 3], 15)) return "tube";
    if (B.toys.some((at) => near([at[0], at[1] + 4], 9))) return "duck";
    return x > 0 && x < 92 && y > 0 && y < 70 ? "bike" : "air";
  }
  /** The playroom for a build: pixels per unit, where the floor is, where the bike stands on the page. */
  room(build) {
    const { w, h } = this.view,
      wide = w > h,
      high = build === "pogo" ? 126 : build === "moto" ? 90 : 104,
      bar = Math.min(54, h * 0.13),
      deep = wide ? 12 : 20,
      sc = Math.min((h - bar) / (high + deep), w / (wide ? 108 : 92)),
      top = bar + Math.max(0, h - bar - (high + deep) * sc) * 0.36; // on a tall screen the floor gets most of what is left, for the finger
    return { sc, high, floor: top + high * sc, wall: top + (high - 9) * sc, ox: w * ((wide ? 0.27 : 0.23) - this.lean * 0.07) };
  }

  /* -- little things in the air -- */

  spawn(space, o) {
    this.bits.push({ space, kind: "dot", x: 0, y: 0, vx: 0, vy: 0, pull: 0, age: 0, life: 0.6, size: 1, color: "#fff", turn: 0, twirl: 0, floor: null, ...o });
    if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);
  }
  burst(space, x, y, n, o = {}) {
    const R = this.random;
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        v = (o.speed ?? 30) * (0.4 + R() * 0.8);
      this.spawn(space, { x, y, vx: Math.cos(a) * v + (o.carry ?? 0), vy: Math.sin(a) * v + (o.up ?? 0), pull: o.pull ?? 40, life: (o.life ?? 0.5) * (0.7 + R() * 0.6), size: (o.size ?? 1) * (0.6 + R() * 0.8), color: o.colors ? o.colors[Math.floor(R() * o.colors.length)] : (o.color ?? "#fff"), kind: o.kind ?? "dot", turn: R() * TAU, twirl: (R() - 0.5) * 12, floor: o.floor ?? null });
    }
  }
  confetti(space, x, y, n, spread = 40) {
    this.burst(space, x, y, n, { kind: "paper", colors: BLOCKS, speed: spread, up: spread * 0.9, pull: 70, life: 2.2, size: 1.5 });
  }
  moveBits(dt) {
    for (const b of this.bits) {
      b.age += dt;
      b.vy -= b.pull * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.twirl * dt;
      if (b.floor !== null && b.y < b.floor && b.vy < 0) {
        b.y = b.floor;
        b.vy *= -0.42;
        b.vx *= 0.7;
        b.twirl *= 0.5;
      }
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
  }
  drawBits(space) {
    const g = this.g;
    for (const b of this.bits) {
      if (b.space !== space) continue;
      const left = 1 - b.age / b.life;
      g.globalAlpha = clamp(left * 3, 0, 1);
      if (b.kind === "ring") {
        circle(g, b.x, b.y, b.size * (1 + (b.grow ?? 3) * (1 - left)));
        paint(g, null, b.width ?? 0.6, b.color);
      } else if (b.kind === "puff") {
        circle(g, b.x, b.y, b.size * (1 + 1.6 * (1 - left)));
        g.globalAlpha = clamp(left, 0, 1) * 0.55;
        paint(g, b.color, 0);
      } else {
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.turn);
        if (b.kind === "block") {
          box(g, -b.size / 2, -b.size / 2, b.size, b.size, b.size * 0.14);
          paint(g, b.color, 0.45);
        } else if (b.kind === "spark") {
          starPath(g, 0, 0, b.size);
          paint(g, b.color, 0);
        } else if (b.kind === "paper") {
          g.scale(1, Math.cos(b.turn * 1.7));
          g.fillStyle = b.color;
          g.fillRect(-b.size * 0.6, -b.size * 0.4, b.size * 1.2, b.size * 0.8);
        } else if (b.kind === "duck") {
          g.translate(0, -4);
          duck(g);
        } else {
          circle(g, 0, 0, b.size);
          paint(g, b.color, 0);
        }
        g.restore();
      }
    }
    g.globalAlpha = 1;
  }

  /* -- what the rules say happened -- */

  /** Turns something that happened in the run into something to see. */
  event(e, run) {
    const ride = run.ride,
      R = this.random,
      floor = ride ? 0 : null;
    switch (e.type) {
      case "star": {
        const gold = e.kind === "gold";
        this.burst("room", e.x, e.y, gold ? 12 : e.kind === "balloon" ? 9 : 5, { kind: e.kind === "balloon" ? "dot" : "spark", colors: e.kind === "balloon" ? ["#ff5a4d", "#fff"] : ["#ffd23b", "#fff7c2"], speed: gold ? 46 : 28, size: gold ? 1.5 : 1, carry: ride.speed * 0.5, life: gold ? 0.7 : 0.45 });
        this.spawn("room", { kind: "ring", x: e.x, y: e.y, vx: ride.speed * 0.5, size: gold ? 4 : 2.4, grow: gold ? 2.4 : 1.3, width: 0.5, color: "#fff", life: gold ? 0.3 : 0.22 });
        break;
      }
      case "flow":
        this.spawn("room", { kind: "ring", x: ride.x, y: ride.centre, vx: ride.speed, size: 9, grow: 2, width: 1, color: "#ffd23b", life: 0.45 });
        break;
      case "bonk":
        this.swing[`${e.kind}${e.x}`] = this.t;
        this.shake = Math.max(this.shake, 0.3);
        this.burst("room", ride.x + 8, ride.centre + (e.kind === "lamp" ? 12 : 0), 7, { kind: "spark", color: "#fff", speed: 34, size: 1.3 });
        break;
      case "floor":
        this.burst("room", ride.x, 1, 6, { kind: "puff", color: "#f3e3c8", speed: 14, up: 6, pull: 0, size: 2, life: 0.5 });
        break;
      case "ceiling":
        this.burst("room", ride.x + 1, ride.y + 26, 5, { kind: "spark", color: "#fff", speed: 22, up: -16, size: 1.1 });
        break;
      case "spring":
        if (e.power > 0.25) this.spawn("room", { kind: "ring", x: ride.x, y: ride.y + 1, size: 3 + 4 * e.power, grow: 1.6, color: "#fff", life: 0.3 });
        break;
      case "land":
        if (ride.build === "moto") this.burst("room", ride.x - 8, 1, 6, { kind: "puff", color: "#f3e3c8", speed: 16, up: 8, pull: 0, size: 2, life: 0.45 });
        break;
      case "stumble":
        this.burst("room", ride.x + 3, ride.y + 2, 5, { kind: "spark", color: "#fff", speed: 24, size: 1.1 });
        break;
      case "duck":
      case "boing":
        this.spawn("room", { kind: "ring", x: ride.x, y: ride.y + 2, size: 5, grow: 2, color: e.type === "duck" ? "#ffd23b" : "#fff", life: 0.35, width: 0.8 });
        break;
      case "turbo":
        this.spawn("room", { kind: "ring", x: ride.x - 12, y: ride.y + 5, vx: ride.speed * 0.4, size: 4, grow: 2.4, color: "#ffb347", life: 0.3, width: 0.9 });
        break;
      case "sputter":
        this.spawn("room", { kind: "puff", x: ride.x - 13, y: ride.y + 3, vx: ride.speed * 0.3, vy: 6, size: 1.6, color: "#8d93a3", life: 0.5 });
        break;
      case "smash": {
        const C = ride.course,
          push = ride.speed * (0.7 + 0.5 * e.fast);
        for (let c = 0; c < e.cols; c++)
          for (let r = e.from; r < e.rows; r++)
            this.spawn("room", { kind: "block", x: e.x + (c + 0.5) * C.block, y: (r + 0.5) * C.block, vx: push * (0.55 + R() * 0.9), vy: 18 + R() * (50 + 60 * e.fast) + r * 3, pull: 150, life: 1.5 + R() * 0.6, size: C.block, color: BLOCKS[Math.floor(hash(e.x * 31 + c * 7 + r) * 6)], turn: 0, twirl: (R() - 0.5) * 14, floor: C.block / 2 });
        for (let i = 0; i < e.ducks; i++) this.spawn("room", { kind: "duck", x: e.x + 4 + i * 8, y: e.rows * C.block + 4, vx: push * (0.7 + R() * 0.5), vy: 70 + R() * 40, pull: 130, life: 2, twirl: (R() - 0.5) * 9, floor: 4 });
        this.burst("room", e.x + 3, e.rows * 3, e.great ? 26 : 8, { kind: "spark", colors: ["#fff", "#ffd23b"], speed: e.great ? 80 : 46, carry: push * 0.6, size: 1.5, life: 0.6 });
        this.shake = Math.max(this.shake, e.great ? 0.7 : 0.2 + 0.25 * e.fast);
        if (e.great) this.confetti("room", e.x + 15, 40, 60, 60);
        break;
      }
      case "gate":
        this.confetti("room", ride.course.length + 2, ride.build === "pogo" ? ride.centre + 10 : 60, 70, 55);
        if (ride.spot !== "front") this.popOff(ride);
        break;
      case "pop":
        this.popOff(ride);
        this.burst("room", ride.x, ride.centre + 6, 12, { kind: "spark", colors: ["#fff", PAINT.glue], speed: 50, size: 1.4 });
        break;
      // the workbench
      case "pick":
        this.stuckAt = [];
        break;
      case "perfect":
        this.gleam = this.t;
        break;
      case "stuck":
        this.stuckAt[e.toys - 1] = this.t;
        break;
      case "morph":
        this.poof = this.t;
        break;
      case "silly":
        this.silly = { what: e.what, spot: e.spot, at: this.tapAt ?? [50, 30], t: this.t };
        if (e.what === "air") this.burst("bench", this.silly.at[0], this.silly.at[1], 7, { kind: "spark", colors: ["#fff", "#ffd23b"], speed: 30, size: 1.6 });
        if (e.what === "tube") {
          const B = this.bench();
          this.burst("bench", B.tube[0] - 2, B.tube[1] + 2, 4, { color: PAINT.glue, speed: 22, up: 26, pull: 120, size: 1.3, floor: B.tube[1] - 4, life: 0.8 });
        }
        break;
      case "bench":
        this.bits = [];
        this.loose = this.fallen = null;
        break;
    }
    void floor;
  }
  /** The wheel pops off: it flies up and bounces away, and the bike sits down. */
  popOff(ride) {
    const up = ride.build === "heli" ? 24 : ride.build === "pogo" ? 5 : 8;
    this.loose = { x: ride.x + 2, y: ride.y + up, vx: 26 + ride.speed * 0.5, vy: 78, turn: 0, twirl: -9 };
    this.fallen = { x: ride.x, y: ride.y + (ride.build === "pogo" ? 12 : 0), vx: ride.speed * 0.7, vy: 22, turn: 0 };
    this.spawn("room", { kind: "ring", x: ride.x, y: ride.y + up, size: 6, grow: 3, color: "#fff", life: 0.4, width: 1 });
  }

  /* -- a frame -- */

  /**
   * Draws the run as it is. `ahead` is how long ago the rules last moved (so
   * the picture can run on smoothly between steps), `hold` whether a finger
   * is down, `hints` whether the little pictures that explain are shown.
   */
  draw(run, dt, { ahead = 0, hold = false, hints = true, calm = false } = {}) {
    const g = this.g,
      { w, h, dpr } = this.view;
    this.t += dt;
    this.calm = calm;
    this.hold = hold;
    this.hints = hints;
    if (this.t > this.blinkAt + 0.13) this.blinkAt = this.t + 1.6 + hash(Math.floor(this.t * 60)) * 2.6;
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.moveBits(dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineJoin = g.lineCap = "round";
    const inRoom = !!run.ride && ["ride", "pop", "cheer", "done"].includes(run.phase);
    g.save();
    if (this.shake > 0 && !calm) g.translate(Math.sin(this.t * 97) * this.shake * 7, Math.cos(this.t * 83) * this.shake * 7);
    if (inRoom) this.drawRoom(run, dt, ahead);
    else this.drawBench(run, dt);
    g.restore();
    // the picture opens and closes like an eye between the bench and the room
    const turn = PHASE.morph * (run.spot === "front" ? 1.4 : 1),
      shut =
        run.phase === "morph" ? clamp((run.t - (turn - 0.26)) / 0.26, 0, 1)
        : run.phase === "pop" ? clamp((run.t - (PHASE.pop - 0.26)) / 0.26, 0, 1)
        : run.phase === "ride" ? clamp(1 - run.ride.t / 0.32, 0, 1)
        : run.phase === "bench" && run.order.length ? clamp(1 - run.t / 0.32, 0, 1)
        : 0; // prettier-ignore
    if (shut > 0) {
      const B = this.bench(),
        R = inRoom ? this.room(run.ride.build) : null,
        cx = inRoom ? R.ox : B.ox + 50 * B.s,
        cy = inRoom ? R.floor - 20 * R.sc : B.table - 30 * B.s,
        r = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * (1 - ease(shut));
      g.beginPath();
      g.rect(0, 0, w, h);
      g.arc(cx, cy, r, 0, TAU, true);
      g.fillStyle = INK;
      g.fill("evenodd");
    }
  }

  /* -- the workbench -- */

  drawBench(run, dt) {
    const g = this.g,
      { w, h } = this.view,
      B = this.bench(),
      t = this.t,
      phase = run.phase,
      spot = run.spot,
      busy = ["fly", "glue", "set"].includes(phase),
      morph = phase === "morph",
      mount = spot ? MOUNT[spot] : null;
    // the wall: a pegboard
    g.fillStyle = "#f1e0bb";
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(B.ox, B.table);
    g.scale(B.s, -B.s);
    g.fillStyle = "#dcc594";
    for (let x = Math.ceil(B.left / 9) * 9; x < B.right; x += 9) for (let y = 16; y < B.top; y += 9) g.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
    this.tools(B);
    // the table
    g.fillStyle = "#c98f55";
    g.fillRect(B.left, B.bottom, B.right - B.left, 8 - B.bottom);
    g.fillStyle = "#e0aa6c";
    g.fillRect(B.left, 6.6, B.right - B.left, 1.4);
    g.fillStyle = "rgba(120, 70, 25, 0.28)";
    for (let y = -11, gap = 15; y > B.bottom; y -= gap, gap *= 1.25) g.fillRect(B.left, y, B.right - B.left, 0.5);
    for (let i = 0; i < 9; i++) {
      const x = B.left + hash(i * 13) * (B.right - B.left),
        y = lerp(4, B.bottom, hash(i * 29 + 3));
      g.fillRect(x, y, 5 + hash(i) * 14, 0.45);
    }
    const glow = g.createRadialGradient(50, 34, 6, 50, 34, 120);
    glow.addColorStop(0, "rgba(255,255,255,0.5)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow;
    g.fillRect(B.left, B.bottom, B.right - B.left, B.top - B.bottom);

    // how far along the wheel is on its way
    const u = phase === "fly" ? ease(clamp(run.t / PHASE.fly, 0, 1)) : busy || morph ? 1 : phase === "nope" ? Math.sin(Math.PI * clamp(run.t / PHASE.nope, 0, 1)) * 0.55 : 0,
      to = phase === "nope" ? MOUNT.front : mount,
      lift = to && (busy || morph) ? to.lift * u : 0,
      glue = busy || morph ? run.glue : 0,
      stuck = busy || morph ? glueToys(glue) : 0;

    // toys on the table, and those the glue has caught
    const tail = (i) => [-7 - i * 10.5, 14 + lift + 3 * Math.sin(t * 5 + i)];
    B.toys.forEach((at, i) => {
      if (morph) return;
      let [x, y] = at,
        hop = 0;
      if (i < stuck) {
        const k = ease(clamp((t - (this.stuckAt[i] ?? -9)) / 0.3, 0, 1)),
          end = tail(i);
        x = lerp(x, end[0], k);
        y = lerp(y, end[1], k) + 16 * Math.sin(Math.PI * k);
      } else if (this.silly?.what === "duck" && Math.abs(this.silly.at[0] - x) < 9 && t - this.silly.t < 0.5) hop = Math.sin(((t - this.silly.t) / 0.5) * Math.PI);
      if (i < stuck) {
        const from = i ? tail(i - 1) : [4, 46 + lift];
        g.beginPath();
        g.moveTo(from[0], from[1] + (i ? 4 : 0));
        g.quadraticCurveTo((from[0] + x) / 2, Math.min(from[1], y) - 4, x, y + 4);
        paint(g, null, 1.6);
        paint(g, null, 0.8, PAINT.glue);
      } else {
        oval(g, x, y - 0.4, 5.4, 1.1);
        paint(g, "rgba(90, 50, 10, 0.2)", 0);
      }
      g.save();
      g.translate(x, y + hop * 9);
      g.scale(1.15, 1.15);
      if (i === 0 && hop) duck(g, -hop * 0.4);
      else toy(g, i);
      g.restore();
    });

    // the bike
    const jig = this.silly?.what === "bike" && t - this.silly.t < 0.45 ? Math.sin((t - this.silly.t) * 40) * (0.45 - (t - this.silly.t)) * 0.16 : 0,
      no = phase === "nope" ? Math.sin(run.t * 26) * 0.03 : 0,
      suggest = run.suggest,
      target = busy ? SPOT[spot] : phase === "nope" ? [B.rest[0], B.rest[1] + 10] : this.silly?.what === "air" && t - this.silly.t < 1 ? this.silly.at : suggest && !morph ? (Math.sin(t * 0.9) > 0.86 ? [B.rest[0], B.rest[1] + 10] : SPOT[suggest]) : [140, 46],
      away = Math.hypot(target[0] - EYE[0], target[1] - EYE[1]) || 1,
      eye = [(target[0] - EYE[0]) / away, (target[1] - EYE[1]) / away],
      blink = t > this.blinkAt;
    oval(g, 50, -1.2, 47, 2.6);
    paint(g, "rgba(90, 50, 10, 0.22)", 0);
    if (!morph) {
      // the block the nose rests on while the front end is missing
      const out = spot === "front" && busy ? u : 0;
      if (out < 1) {
        g.globalAlpha = 1 - out;
        box(g, 56 + out * 26, 0, 10, 9.4, 1.2);
        paint(g, BLOCKS[0], 0.9);
        g.globalAlpha = 1;
      }
      g.save();
      g.translate(50, lift);
      g.rotate(jig + no);
      if (busy && to.lift) g.rotate(0.03 * Math.sin(t * 6)); // balancing on the wheel
      if (busy && u >= 1) this.frontAt(g, to, { spin: this.spin, wobble: 0.04 * Math.sin(t * 9), from: [-50, 0] });
      bike(g, { build: "bench", spin: this.spin, eye, blink, t });
      g.restore();
    } else {
      // it turns into what the spot makes it
      const build = BUILDS[spot],
        k = clamp(run.t / 0.9, 0, 1),
        big = spot === "front";
      if (big) {
        // the proper fix gets the sun behind it
        g.save();
        g.translate(50, 34);
        g.rotate(t * 0.6);
        g.fillStyle = "rgba(255, 210, 59, 0.5)";
        for (let i = 0; i < 12; i++) {
          g.rotate(TAU / 12);
          poly(g, [[0, 0], [150, -13], [150, 13]]); // prettier-ignore
          g.fill();
        }
        g.restore();
      }
      this.whirl += dt * 30;
      this.spin -= dt * (build === "moto" ? 22 : 5);
      const bounce = Math.abs(Math.sin(run.t * 7)) * (1 - k * 0.5),
        drop = big ? Math.max(0, 1 - run.t / 0.32) ** 2 * 26 + (run.t > 0.32 ? Math.abs(Math.sin((run.t - 0.32) * 9)) * 5 * Math.max(0, 1 - (run.t - 0.32)) : 0) : 0;
      g.save();
      g.translate(50, build === "heli" ? 10 * ease(k) + 2 * Math.sin(t * 7) : build === "pogo" ? 16 * bounce : drop);
      bike(g, { build, spin: this.spin, rotor: this.whirl, eye: [0.9, 0.3], blink, t, tilt: build === "heli" ? -0.06 : build === "moto" ? (run.t > 0.5 ? 0.1 * Math.abs(Math.sin(run.t * 5)) : 0) : 0.14, length: 26 - 7 * (1 - bounce) * (1 - k), squash: (1 - bounce) * 0.6, flame: build === "moto" && run.t > 0.5 ? 1 : 0 });
      g.restore();
      const since = t - (this.poof ?? -9);
      if (since < 0.5) {
        g.globalAlpha = 1 - since / 0.5;
        circle(g, 50, 34, 20 + since * 190);
        paint(g, "#fff", 0);
        g.globalAlpha = 1;
      }
      if (big && Math.floor(run.t * 40) > Math.floor((run.t - dt) * 40)) this.confetti("bench", 10 + hash(Math.floor(run.t * 40)) * 80, 80, 1, 30);
    }

    // the loose front end: lying on the table, or on its way
    if (!morph && !(busy && u >= 1)) {
      const lying = { at: [B.rest[0] - 30, B.rest[1] + 11], turn: 1.22 },
        twirl = this.silly?.what === "wheel" && t - this.silly.t < 0.7 ? (t - this.silly.t) * 26 : 0,
        ready = suggest === "front" && phase === "bench" ? Math.abs(Math.sin(t * 5)) * 3 : 0;
      g.save();
      if (to && u > 0) {
        g.translate(lerp(lying.at[0], to.at[0] + 50 - 50, u), lerp(lying.at[1], to.at[1] + lift, u) + 26 * Math.sin(Math.PI * u) * (phase === "nope" ? 0.6 : 1));
        g.rotate(lerp(lying.turn, to.turn, u));
      } else {
        oval(g, B.rest[0], B.rest[1] - 14.6, 15, 2.2);
        paint(g, "rgba(90, 50, 10, 0.22)", 0);
        g.translate(lying.at[0], lying.at[1] + ready + (twirl ? 5 * Math.sin((t - this.silly.t) * 4.5) : 0));
        g.rotate(lying.turn);
      }
      frontEnd(g, { spin: this.spin + twirl + u * 9 });
      g.restore();
    }

    // the tube, and the glue it has squeezed out
    if (!morph) {
      const joint = to && busy ? [to.at[0], to.at[1] + lift] : null,
        squeezing = phase === "glue" && run.pouring, // after a tap the tube waits; it only works while glue comes out
        hop = this.silly?.what === "tube" && t - this.silly.t < 0.4 ? Math.sin(((t - this.silly.t) / 0.4) * Math.PI) * 7 : 0;
      if (joint && u >= 1) {
        const r = 1.6 + 4.4 * Math.sqrt(glue);
        g.beginPath();
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * TAU,
            q = r * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + t * (squeezing ? 9 : 0)));
          g.lineTo(joint[0] + Math.cos(a) * q, joint[1] + Math.sin(a) * q * 0.8);
        }
        g.closePath();
        paint(g, PAINT.glue, 0.9);
        if (glue > 0.5) {
          const len = (glue - 0.5) * 9;
          box(g, joint[0] - r * 0.5, joint[1] - r * 0.6 - len, 2.2, len + 1, 1.1);
          paint(g, PAINT.glue, 0.8);
        }
        circle(g, joint[0] - r * 0.3, joint[1] + r * 0.25, r * 0.22);
        paint(g, "#fff", 0);
        const gleam = t - (this.gleam ?? -9);
        if (gleam < 0.5) {
          g.globalAlpha = 1 - gleam / 0.5;
          starPath(g, joint[0], joint[1], 6 + gleam * 30);
          paint(g, "#fff", 0);
          g.globalAlpha = 1;
        }
      }
      g.save();
      if (joint) {
        const k = ease(u);
        g.translate(lerp(B.tube[0], joint[0] + 2.5, k), lerp(B.tube[1], joint[1] + 2, k) + (squeezing ? 0.5 * Math.sin(t * 30) : 0));
        g.rotate(lerp(-1.35, -0.75, k));
      } else {
        oval(g, B.tube[0] + 13, B.tube[1] - 4.4, 13, 1.6);
        paint(g, "rgba(90, 50, 10, 0.2)", 0);
        g.translate(B.tube[0], B.tube[1] + hop);
        g.rotate(-1.35);
      }
      tube(g, squeezing ? 0.5 + 0.5 * Math.sin(t * 14) : 0);
      g.restore();
      if (busy && phase !== "fly") this.gauge(B, glue);
      // After a tap the tube waits to be squeezed. Until a finger has been there, a hand shows
      // how: it presses the tube, again and again. Once one has, a ring runs down to the moment
      // the glue sets, so it is plain that another squirt still fits in.
      if (joint && phase === "glue" && !run.auto && !run.through) {
        if (!run.touched) {
          if (this.hints) {
            const press = this.calm ? 1 : Math.sin(Math.PI * ((t * 1.5) % 1));
            g.save();
            g.translate(joint[0] + 16.4 + 4 * (1 - press), joint[1] + 10.7 - 4 * (1 - press));
            g.rotate(0.6);
            g.scale(1.25, 1.25);
            hand(g);
            g.restore();
          }
        } else if (!run.pouring) {
          g.beginPath();
          g.arc(joint[0], joint[1], 12, Math.PI / 2, Math.PI / 2 - TAU * clamp(1 - run.rest / GLUE.rest, 0, 1), true);
          paint(g, null, 3.2, INK);
          paint(g, null, 1.8, "#fff");
        }
      }
    }

    // the glowing spots
    if (phase === "bench" || phase === "nope") {
      for (const name of SPOTS) {
        const [x, y] = SPOT[name],
          r = B.spot,
          done = run.results[name],
          open = run.open(name),
          gold = name === "front",
          beat = 0.5 + 0.5 * Math.sin(t * 4.2 + x);
        if (done) {
          // tried already: its stars
          for (let i = 0; i < 3; i++) {
            starPath(g, x + (i - 1) * 6.2, y + (i === 1 ? 1.6 : 0), 3.3, Math.PI / 2 + (this.silly?.spot === name ? (t - this.silly.t) * 9 * Math.max(0, 1 - (t - this.silly.t)) : 0));
            paint(g, i < done.rating ? "#ffd23b" : "rgba(255,255,255,0.75)", 0.8);
          }
        } else if (open) {
          const halo = g.createRadialGradient(x, y, r * 0.2, x, y, r * 1.5);
          halo.addColorStop(0, gold ? "rgba(255, 210, 59, 0.95)" : "rgba(255, 255, 255, 0.95)");
          halo.addColorStop(0.5, gold ? "rgba(255, 210, 59, 0.6)" : "rgba(255, 246, 190, 0.7)");
          halo.addColorStop(1, gold ? "rgba(255, 210, 59, 0)" : "rgba(255, 246, 190, 0)");
          circle(g, x, y, r * 1.5);
          paint(g, halo, 0);
          if (gold)
            for (let i = 0; i < 8; i++) {
              const a = t * 0.9 + (i * TAU) / 8;
              stroke(g, x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15, x + Math.cos(a) * r * (1.45 + 0.2 * beat), y + Math.sin(a) * r * (1.45 + 0.2 * beat), 1.6, "#ffd23b");
            }
          circle(g, x, y, r * (0.84 + 0.1 * beat));
          paint(g, null, 2.8, INK);
          paint(g, null, 1.7, gold ? "#ffd23b" : "#fff");
          starPath(g, x, y, r * 0.3 * (0.8 + 0.3 * beat), Math.PI / 2 + t * (gold ? 2 : 0.7));
          paint(g, gold ? "#ffd23b" : "#fff", 0.8);
          if (name === suggest && !this.calm) {
            const wave = (t * 0.8) % 1;
            g.globalAlpha = 1 - wave;
            circle(g, x, y, r * (0.9 + wave * 0.9));
            paint(g, null, 1, gold ? "#ffd23b" : "#fff");
            g.globalAlpha = 1;
          }
        } else {
          // the place where it belongs: not yet
          g.setLineDash([2.2, 3.4]);
          circle(g, x, y, r * 0.8);
          paint(g, null, 1.1, "rgba(28, 35, 64, 0.4)");
          g.setLineDash([]);
        }
      }
      // left alone, a hand shows where to tap
      if (this.hints && phase === "bench" && suggest && run.idle > IMPATIENT.hint) {
        const k = (t * 1.1) % 1,
          [x, y] = SPOT[suggest];
        g.save();
        g.translate(x + 7 + 5 * (1 - Math.sin(Math.PI * k)), y - 7 - 5 * (1 - Math.sin(Math.PI * k)));
        g.rotate(0.6);
        g.scale(1.25, 1.25);
        hand(g);
        g.restore();
      }
    }
    this.drawBits("bench");
    g.restore();
  }
  /** The front end glued on at a spot of the standing bike. */
  frontAt(g, to, { spin, wobble, from }) {
    g.save();
    g.translate(from[0] + to.at[0], from[1] + to.at[1]);
    g.rotate(to.turn + wobble);
    frontEnd(g, { spin, length: to.lift ? 26 : 32 });
    g.restore();
  }
  /** How much glue there is, without a word: a star where it is just enough, toys where it is far too much. */
  gauge(B, glue) {
    const g = this.g,
      long = Math.min(96, B.right - B.left - 16),
      x0 = 50 - long / 2,
      y = B.gauge,
      at = (amount) => x0 + (long * amount) / GLUE.max;
    box(g, x0 - 2, y - 3.6, long + 4, 7.2, 3.6);
    paint(g, "#fff", 1.2);
    box(g, at(GLUE.perfect[0]), y - 3, at(GLUE.perfect[1]) - at(GLUE.perfect[0]), 6, 0.6);
    paint(g, "#4fd06a", 0);
    g.save();
    box(g, x0 - 1.2, y - 2.8, long + 2.4, 5.6, 2.8);
    g.clip();
    box(g, x0 - 8, y - 2.8, at(glue) - x0 + 8, 5.6, 2.8);
    paint(g, "#ffd23b", 0.8);
    g.restore();
    const perfect = glue >= GLUE.perfect[0] && glue <= GLUE.perfect[1];
    starPath(g, (at(GLUE.perfect[0]) + at(GLUE.perfect[1])) / 2, y + 9.4, perfect ? 5.2 + 0.8 * Math.sin(this.t * 14) : 4.2);
    paint(g, perfect ? "#ffd23b" : "#fff", 0.9);
    for (let i = 1; i <= GLUE.toysMax; i++) {
      const x = at(GLUE.toyFrom + i * GLUE.toyStep) - 1.4;
      g.save();
      g.translate(x, y + 5.4);
      g.scale(0.62, 0.62);
      g.globalAlpha = glueToys(glue) >= i ? 1 : 0.45;
      toy(g, i - 1);
      g.restore();
    }
  }
  /** A few tools on the pegboard. */
  tools(B) {
    const g = this.g,
      high = Math.min(B.top - 34, 104);
    g.save();
    g.translate(B.left + 13, high);
    g.rotate(0.2);
    box(g, -1.8, -22, 3.6, 24, 1.6); // a spanner
    paint(g, "#b9c2ca", 0.9);
    circle(g, 0, 4, 4.6);
    paint(g, "#b9c2ca", 0.9);
    box(g, -1.6, 3.4, 3.2, 6, 0.4);
    paint(g, "#f1e0bb", 0);
    g.restore();
    g.save();
    g.translate(B.right - 13, high);
    g.rotate(-0.15);
    box(g, -0.9, -22, 1.8, 16, 0.6); // a screwdriver
    paint(g, "#b9c2ca", 0.8);
    box(g, -2.6, -7, 5.2, 13, 2.2);
    paint(g, "#ff5a4d", 0.9);
    g.restore();
    circle(g, B.right - 34, high + 8, 6.4); // a roll of tape
    paint(g, "#3d7bff", 0.9);
    circle(g, B.right - 34, high + 8, 2.8);
    paint(g, "#f1e0bb", 0.8);
    // and a drawing of what it should look like, by Leo
    g.save();
    g.translate(B.left + 36, high + 4);
    g.rotate(-0.06);
    box(g, -11, -8, 22, 17, 0.8);
    paint(g, "#fff", 0.8);
    circle(g, -5, -3, 3.2);
    paint(g, null, 1, "#3d7bff");
    circle(g, 5.4, -3, 3.2);
    paint(g, null, 1, "#3d7bff");
    g.beginPath();
    g.moveTo(-5, -3);
    g.lineTo(-1, 3.4);
    g.lineTo(4, 2.6);
    g.lineTo(5.4, -3);
    paint(g, null, 1, "#ff5a4d");
    circle(g, 0, 9, 1.3);
    paint(g, "#ff5a4d", 0.6);
    g.restore();
  }

  /* -- the playroom -- */

  drawRoom(run, dt, ahead) {
    const g = this.g,
      { w, h } = this.view,
      ride = run.ride,
      C = ride.course,
      build = ride.build,
      fast = build === "moto" && run.phase === "ride" ? clamp((ride.speed - C.speed) / (C.turbo - C.speed), 0, 1) : 0,
      R = ((this.lean += (fast - this.lean) * Math.min(1, dt * 3)), this.room(build)),
      sc = R.sc,
      t = this.t,
      live = run.phase === "ride",
      x = ride.x + (live ? ride.speed * ahead : 0),
      y = Math.max(0, ride.y + (live && !ride.grounded ? ride.vy * ahead : 0)),
      cam = x,
      seen = [cam - R.ox / sc - 34, cam + (w - R.ox) / sc + 34];
    if (live) {
      this.spin -= (ride.speed * dt) / (14 * K) * (build === "moto" ? 1 : 0.35);
      this.whirl += dt * (hold(this, ride) ? 34 : 20);
    } else if (run.phase === "cheer" || run.phase === "done") this.spin -= dt * 14;

    // the wall
    const wallpaper = g.createLinearGradient(0, 0, 0, R.wall);
    wallpaper.addColorStop(0, "#bfe5dd");
    wallpaper.addColorStop(1, "#d8f0e6");
    g.fillStyle = wallpaper;
    g.fillRect(0, 0, w, R.wall);
    g.save();
    g.translate(R.ox - cam * 0.8 * sc, R.wall);
    g.scale(sc, -sc);
    const u0 = cam * 0.8 - R.ox / sc,
      u1 = u0 + w / sc,
      tall = R.wall / sc;
    g.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = Math.floor(u0 / 16); i * 16 < u1 + 4; i++)
      for (let j = 0; j * 14 + 12 < tall; j++) {
        starPath(g, i * 16 + (j % 2 ? 8 : 0), j * 14 + 12, 1.5);
        g.fill();
      }
    for (let i = Math.floor((u0 - 70) / 130); i * 130 < u1 + 10; i++) this.decor(i, i * 130 + 34);
    // a string of flags
    const hung = Math.min(tall - 5, 86);
    g.beginPath();
    for (let u = Math.floor(u0 / 8) * 8 - 8; u < u1 + 8; u += 2) g.lineTo(u, hung - 3 * Math.sin((Math.PI * (((u % 64) + 64) % 64)) / 64));
    paint(g, null, 0.5);
    for (let u = Math.floor(u0 / 8) * 8 - 8; u < u1 + 8; u += 8) {
      const top = (v) => hung - 3 * Math.sin((Math.PI * (((v % 64) + 64) % 64)) / 64);
      poly(g, [[u + 0.6, top(u + 0.6)], [u + 7.4, top(u + 7.4)], [u + 4, top(u + 4) - 7.5]]); // prettier-ignore
      paint(g, BLOCKS[(((u / 8) % 6) + 6) % 6], 0.5);
    }
    // skirting board
    g.fillStyle = "#fff";
    g.fillRect(u0 - 2, 0, u1 - u0 + 4, 4.6);
    g.fillStyle = INK;
    g.fillRect(u0 - 2, 4.4, u1 - u0 + 4, 0.45);
    g.restore();

    // the wooden floor
    g.fillStyle = "#d9a366";
    g.fillRect(0, R.wall, w, h - R.wall);
    for (let top = R.wall, tallRow = 3.1 * sc, row = 0; top < h; top += tallRow, tallRow *= 1.24, row++) {
      const p = Math.min(1.5, 0.8 + (0.2 * (top + tallRow / 2 - R.wall)) / (R.floor - R.wall));
      g.fillStyle = row % 2 ? "#dcaa6e" : "#d39b5c";
      g.fillRect(0, top, w, tallRow + 1);
      g.fillStyle = "rgba(110, 62, 22, 0.35)";
      g.fillRect(0, top, w, Math.max(1, sc * 0.2));
      const long = 52,
        first = Math.floor((cam - R.ox / (sc * p)) / long) * long + ((row * 19) % long) - long;
      for (let u = first; R.ox + (u - cam) * sc * p < w; u += long) g.fillRect(R.ox + (u - cam) * sc * p, top, Math.max(1, sc * 0.22), tallRow);
    }
    const shade = g.createLinearGradient(0, R.wall, 0, R.wall + 5 * sc);
    shade.addColorStop(0, "rgba(90, 50, 10, 0.28)");
    shade.addColorStop(1, "rgba(90, 50, 10, 0)");
    g.fillStyle = shade;
    g.fillRect(0, R.wall, w, 5 * sc);

    // things that lie about, against the wall
    g.save();
    g.translate(R.ox - cam * 0.86 * sc, R.wall + 1.6 * sc);
    g.scale(sc, -sc);
    const v0 = cam * 0.86 - R.ox / sc;
    for (let i = Math.floor((v0 - 40) / 96); i * 96 < v0 + w / sc + 10; i++) this.clutter(i, i * 96 + 60, build);
    g.restore();
    g.fillStyle = "rgba(216, 240, 230, 0.4)";
    g.fillRect(0, R.wall - 12 * sc, w, 13.7 * sc);

    // the room itself, where the bike is
    g.save();
    g.translate(R.ox - cam * sc, R.floor);
    g.scale(sc, -sc);
    const shadow = (sx, half) => {
      oval(g, sx, -0.5, half, 1.3);
      paint(g, "rgba(90, 50, 10, 0.2)", 0);
    };
    if (build === "heli") {
      // the ceiling, and the lamps that hang from it
      g.fillStyle = "#f7f3ea";
      g.fillRect(seen[0], 100, seen[1] - seen[0], 60);
      g.fillStyle = INK;
      g.fillRect(seen[0], 100, seen[1] - seen[0], 0.5);
      for (const [i, tower] of C.towers.entries()) if (tower.x < seen[1] && tower.x + tower.w > seen[0]) this.tower(tower.x, 2, Math.round(tower.h / 6), 7, 6, i * 5, this.swing[`tower${tower.x}`]);
      for (const lamp of C.lamps) {
        if (lamp.x > seen[1] || lamp.x + lamp.w < seen[0]) continue;
        const since = t - (this.swing[`lamp${lamp.x}`] ?? -9),
          sway = since < 2.4 ? 0.3 * Math.sin(since * 9) * (1 - since / 2.4) : 0,
          low = 100 - lamp.drop;
        const light = g.createRadialGradient(lamp.x + 8, low, 1, lamp.x + 8, low, 22);
        light.addColorStop(0, "rgba(255, 240, 170, 0.6)");
        light.addColorStop(1, "rgba(255, 240, 170, 0)");
        circle(g, lamp.x + 8, low, 22);
        paint(g, light, 0);
        g.save();
        g.translate(lamp.x + 8, 100);
        g.rotate(sway);
        stroke(g, 0, 0, 0, -lamp.drop + 10, 0.6);
        circle(g, 0, -lamp.drop + 1.6, 2.6);
        paint(g, "#fff3a0", 0.5);
        poly(g, [[-3, -lamp.drop + 11], [3, -lamp.drop + 11], [8, -lamp.drop + 1], [-8, -lamp.drop + 1]]); // prettier-ignore
        paint(g, "#ff5a4d", 0.6);
        g.restore();
      }
    } else if (build === "pogo") {
      for (const pad of C.pads) {
        if (pad.x > seen[1] || pad.x + pad.w < seen[0]) continue;
        const since = ride.t - (pad.squashed ?? -9),
          squash = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) : 0,
          mid = pad.x + pad.w / 2;
        shadow(mid, pad.w * 0.56);
        g.save();
        g.translate(mid, 0);
        if (pad.kind === "duck") {
          g.scale(1.1, 1.1);
          duck(g, squash * 0.8);
        } else if (pad.kind === "roller") {
          g.scale(1 + squash * 0.12, 1 - squash * 0.3);
          box(g, -6, 0, 12, 8, 3.4);
          paint(g, "#4aa3f0", 0.6);
          oval(g, 3.4, 4, 2.2, 3.5);
          paint(g, "#2f86d6", 0.5);
          oval(g, 3.4, 4, 0.8, 1.3);
          paint(g, INK, 0);
          g.fillStyle = "rgba(255,255,255,0.5)";
          for (let i = 0; i < 4; i++) g.fillRect(-4.4 + i * 1.8, 5.8, 0.9, 0.9);
        } else if (pad.kind === "drum") {
          g.scale(1, 1 - squash * 0.22);
          box(g, -8, 0, 16, 7, 1);
          paint(g, "#ff5a4d", 0.6);
          g.beginPath();
          for (let i = 0; i <= 8; i++) g.lineTo(-8 + i * 2, i % 2 ? 5.6 : 1.4);
          paint(g, null, 0.5, "#fff");
          box(g, -8.6, 6, 17.2, 1.8, 0.9);
          paint(g, "#fff3d6", 0.5);
          box(g, -8.6, -0.2, 17.2, 1.4, 0.7);
          paint(g, "#ffd23b", 0.5);
        } else {
          // the toy chest
          box(g, -pad.w / 2, 0, pad.w, pad.h, 1.4);
          paint(g, "#c9874a", 0.7);
          g.fillStyle = "rgba(110, 62, 22, 0.35)";
          for (let i = 1; i < 4; i++) g.fillRect(-pad.w / 2 + 0.6, (pad.h * 0.72 * i) / 4, pad.w - 1.2, 0.4);
          box(g, -pad.w / 2 - 0.8, pad.h * 0.72, pad.w + 1.6, pad.h * 0.28, 1.6);
          paint(g, "#e0a35f", 0.7);
          box(g, -2.2, pad.h * 0.6, 4.4, 5.4, 0.8);
          paint(g, "#ffd23b", 0.5);
          starPath(g, -7.5, pad.h * 0.34, 3.6);
          paint(g, "#ff5a4d", 0.5);
          starPath(g, 7.5, pad.h * 0.34, 3.6);
          paint(g, "#3d7bff", 0.5);
        }
        g.restore();
      }
    } else {
      for (const ramp of C.ramps) {
        if (ramp.x > seen[1] || ramp.x + ramp.w < seen[0]) continue;
        poly(g, [[ramp.x, 0], [ramp.x + ramp.w, 0], [ramp.x + ramp.w, ramp.h]]); // prettier-ignore
        paint(g, "#ff9a3d", 0.6);
        for (let i = 0; i < 3; i++) stroke(g, ramp.x + 5 + i * 3.4, 1, ramp.x + 7.4 + i * 3.4, 2.6 + i * 1.5, 0.7, "#fff");
      }
      for (const [i, tower] of C.towers.entries()) {
        if (tower.x > seen[1] || tower.x + tower.w < seen[0]) continue;
        const rows = tower.smashed ? tower.from : tower.rows;
        shadow(tower.x + tower.w / 2, tower.w * 0.6);
        this.tower(tower.x, tower.cols, rows, C.block, C.block, i * 7);
        if (!tower.smashed)
          for (let d = 0; d < tower.ducks; d++) {
            g.save();
            g.translate(tower.x + 4 + d * 8, tower.h);
            g.scale(0.8, 0.8);
            duck(g, 0.1 * Math.sin(t * 5 + d));
            g.restore();
          }
      }
    }
    // the gate at the end, for whoever gets that far
    const gate = !ride.early && C.length < seen[1] + 20,
      arch = build === "pogo" ? 100 : build === "moto" ? 66 : 78;
    if (gate) this.gate(C.length, arch, false);

    // stars, golden stars, balloons
    for (const s of C.stars) {
      if (s.taken || s.x < seen[0] || s.x > seen[1]) continue;
      const bob = this.calm ? 0 : 0.7 * Math.sin(t * 3 + s.x * 0.37);
      if (s.kind === "balloon") {
        stroke(g, s.x, s.y + bob - 4, s.x + 0.6, s.y + bob - 11, 0.35);
        oval(g, s.x, s.y + bob, 3.5, 4.3);
        paint(g, BLOCKS[Math.floor(hash(s.x) * 6)], 0.5);
        oval(g, s.x - 1.1, s.y + bob + 1.5, 0.8, 1.2, 0.5);
        paint(g, "rgba(255,255,255,0.8)", 0);
      } else if (s.kind === "gold") {
        circle(g, s.x, s.y + bob, 7.4 + 0.8 * Math.sin(t * 6));
        paint(g, "rgba(255, 210, 59, 0.35)", 0);
        starPath(g, s.x, s.y + bob, 5, Math.PI / 2 + 0.2 * Math.sin(t * 2.4));
        paint(g, "#ffb600", 0.6);
        starPath(g, s.x, s.y + bob, 2.4, Math.PI / 2 + 0.2 * Math.sin(t * 2.4));
        paint(g, "#fff3a0", 0);
      } else {
        starPath(g, s.x, s.y + bob, 3.2, Math.PI / 2 + 0.18 * Math.sin(t * 2.4 + s.x));
        paint(g, "#ffd23b", 0.5);
      }
    }

    // the bike, and what sticks to it
    const sitting = this.fallen,
      eye = [0.85, clamp(ride.vy / 70, -0.8, 0.8)],
      blink = t > this.blinkAt,
      wobble = ride.wobbling && live ? 0.16 * Math.sin(t * 34) : 0;
    if (ride.toys && !sitting) {
      let from = [x - 13, y + (build === "pogo" ? 16 : 14)];
      for (let i = 0; i < ride.toys; i++) {
        const at = ride.toyAt(i);
        g.beginPath();
        g.moveTo(from[0], from[1]);
        g.quadraticCurveTo((from[0] + at[0]) / 2, Math.min(from[1], at[1]) - 3, at[0], at[1]);
        paint(g, null, 1.1);
        paint(g, null, 0.55, PAINT.glue);
        from = at;
      }
      for (let i = ride.toys - 1; i >= 0; i--) {
        const at = ride.toyAt(i);
        g.save();
        g.translate(at[0], at[1]);
        g.rotate(0.3 * Math.sin(t * 7 + i * 2));
        g.scale(0.72, 0.72);
        g.translate(0, -4);
        toy(g, i);
        g.restore();
      }
    }
    if (sitting) {
      // after the boing: the wheel bounces off, the bike sits on the floor and laughs
      const L = this.loose;
      sitting.vy -= 150 * dt;
      sitting.y += sitting.vy * dt;
      sitting.x += sitting.vx * dt;
      if (sitting.y <= 0) {
        if (sitting.vy < -30) this.burst("room", sitting.x, 1, 5, { kind: "puff", color: "#f3e3c8", speed: 14, up: 6, pull: 0, size: 2, life: 0.45 });
        sitting.y = 0;
        sitting.vy = sitting.vy < -30 ? -sitting.vy * 0.3 : 0;
        sitting.vx *= 0.9 ** (dt * 60);
      }
      L.vy -= 150 * dt;
      L.x += L.vx * dt;
      L.y += L.vy * dt;
      L.turn += L.twirl * dt;
      if (L.y < 4.2 && L.vy < 0) {
        L.y = 4.2;
        L.vy *= -0.62;
        this.spawn("room", { kind: "ring", x: L.x, y: 1, size: 3, grow: 1.5, color: "#fff", life: 0.25 });
      }
      shadow(sitting.x, 13);
      g.save();
      g.translate(sitting.x, sitting.y);
      g.scale(K, K);
      bike(g, { build: "bench", spin: this.spin, eye: [0.4, 0.5], blink: Math.sin(t * 16) > 0, t, tilt: -0.14 + 0.03 * Math.sin(t * 22) });
      g.restore();
      g.save();
      g.translate(L.x, L.y);
      g.rotate(L.turn);
      g.scale(K, K);
      g.translate(0, 16);
      frontEnd(g, { spin: L.turn * 2 });
      g.restore();
    } else {
      const air = !ride.grounded,
        cheer = run.phase === "cheer" || run.phase === "done";
      let tilt = 0,
        length = 26,
        squash = 0;
      if (build === "heli") tilt = -0.07 + clamp(ride.vy / 330, -0.13, 0.16);
      else if (build === "pogo") {
        tilt = 0.14 + clamp(ride.vy / 900, -0.1, 0.12);
        length = air ? 26 + clamp(ride.vy / 30, -3, 4) : 26 - 9 * ride.crouch;
        squash = air ? clamp(-ride.vy / 240, -0.5, 0.3) : ride.crouch;
      } else {
        const ramp = C.ramps.find((r) => x >= r.x - 6 && x < r.x + r.w);
        tilt = cheer ? 0.42 + 0.06 * Math.sin(t * 9) : air ? clamp(ride.vy / 210, -0.4, 0.5) : ramp ? 0.42 * clamp((x - ramp.x + 6) / 12, 0, 1) : ride.turbo ? 0.07 + 0.02 * Math.sin(t * 30) : 0;
      }
      this.tilt += (tilt - this.tilt) * Math.min(1, dt * 14);
      shadow(x, clamp(13 - y * 0.08, 5, 13));
      g.save();
      g.translate(x, y);
      g.scale(K, K);
      bike(g, { build, spin: this.spin, rotor: this.whirl, eye, blink, t, tilt: this.tilt, length, squash, sway: wobble, flame: build === "moto" && (ride.turbo || cheer) ? 1 : 0 });
      g.restore();
      if (build === "moto" && live) {
        // the tank: how much turbo is left
        box(g, x - 11, y + 27, 20, 3.4, 1.7);
        paint(g, "#fff", 0.6);
        if (ride.tank > 0.02) {
          box(g, x - 10.4, y + 27.6, 18.8 * ride.tank, 2.2, 1.1);
          paint(g, ride.turbo ? "#ff8a2b" : "#ffd23b", 0);
        }
      }
    }
    this.drawBits("room");
    if (gate) this.gate(C.length, arch, true);
    if (this.lean > 0.05 && !this.calm) {
      // turbo: the air rushes past
      g.strokeStyle = "#fff";
      g.lineWidth = 0.5;
      for (let i = 0; i < 9; i++) {
        const far = hash(i * 17 + 3),
          lx = seen[1] - ((t * (150 + far * 120) + far * 400) % (seen[1] - seen[0])),
          ly = 6 + hash(i * 5 + 1) * (R.high - 20);
        g.globalAlpha = this.lean * 0.7;
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lx + 9 + far * 14, ly);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.restore();

    if (this.hints && live && !this.pressed && ride.t > 0.5 && ride.t < 9) this.showHow(build, R);
    if (live && this.hold) this.pressed = true;
  }
  /** A tower of building blocks. */
  tower(x, cols, rows, bw, bh, seed, bumped) {
    const g = this.g,
      since = this.t - (bumped ?? -9),
      lean = since < 1.2 ? 0.05 * Math.sin(since * 16) * (1 - since / 1.2) : 0;
    g.save();
    g.translate(x + (cols * bw) / 2, 0);
    g.rotate(lean);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const bx = (c - cols / 2) * bw + (hash(seed * 11 + r * 5) - 0.5) * 0.9;
        box(g, bx, r * bh, bw, bh, bw * 0.13);
        paint(g, BLOCKS[Math.floor(hash(seed + c * 7 + r * 13) * 6)], 0.45);
        g.fillStyle = "rgba(255,255,255,0.35)";
        g.fillRect(bx + bw * 0.14, r * bh + bh * 0.62, bw * 0.5, bh * 0.2);
      }
    g.restore();
  }
  /** The gate: two posts and a checker ribbon. The near post is drawn after the bike. */
  gate(x, high, near) {
    const g = this.g;
    if (near) {
      box(g, x + 5, 0, 3.4, high, 1);
      paint(g, "#ff5a4d", 0.6);
      return;
    }
    box(g, x - 8, 2.4, 3, high - 1, 1);
    paint(g, "#d94a40", 0.6);
    poly(g, [[x - 6.5, high + 3], [x + 6.7, high + 1], [x + 6.7, high - 7], [x - 6.5, high - 5]]); // prettier-ignore
    paint(g, "#fff", 0.6);
    g.save();
    g.beginPath();
    g.rect(x - 6.5, high - 8, 13.2, 12);
    g.clip();
    g.fillStyle = "#16171d";
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(x - 6.5 + i * 2.2, high - 7 + j * 2.2 + (5.5 - i) * 0.33, 2.2, 2.2);
    g.restore();
    starPath(g, x, high + 8, 5);
    paint(g, "#ffd23b", 0.6);
  }
  /** Something on the wall: a window, a picture, a shelf. */
  decor(i, u) {
    const g = this.g,
      kind = Math.floor(hash(i * 3 + 1) * 4);
    if (kind === 0 || kind === 3) {
      // a window
      box(g, u, 34, 44, 38, 1.5);
      paint(g, "#9fd8ff", 0.8);
      circle(g, u + 33, 62, 4.6);
      paint(g, "#ffe680", 0);
      oval(g, u + 14, 55, 8, 3);
      paint(g, "#fff", 0);
      oval(g, u + 19, 57.4, 6, 2.6);
      paint(g, "#fff", 0);
      g.fillStyle = "#fff";
      g.fillRect(u + 21, 34, 2, 38);
      g.fillRect(u, 52, 44, 2);
      box(g, u - 1.4, 32.4, 46.8, 41.2, 2);
      paint(g, null, 2.4, "#fff");
      box(g, u - 2.6, 31.2, 49.2, 43.6, 2.6);
      paint(g, null, 0.6);
      for (const side of [0, 1]) {
        const cx = u - 4 + side * 52;
        poly(g, [[cx - 5, 77], [cx + 5, 77], [cx + 3.4, 40], [cx + 6, 30], [cx - 6, 30], [cx - 3.4, 40]]); // prettier-ignore
        paint(g, side ? "#ffb7a8" : "#ffb7a8", 0.6);
      }
    } else if (kind === 1) {
      // two pictures somebody small has drawn
      box(g, u + 2, 42, 22, 18, 0.8);
      paint(g, "#fff", 0.7);
      circle(g, u + 18, 55, 2.6);
      paint(g, "#ffd23b", 0);
      poly(g, [[u + 5, 44], [u + 11, 52], [u + 16, 44]]); // prettier-ignore
      paint(g, "#4fd06a", 0);
      box(g, u + 30, 50, 16, 20, 0.8);
      paint(g, "#fff", 0.7);
      poly(g, [[u + 38, 66], [u + 41.5, 58], [u + 41.5, 54], [u + 34.5, 54], [u + 34.5, 58]]); // prettier-ignore
      paint(g, "#3d7bff", 0);
    } else {
      // a shelf with books and a bear
      for (const [j, wide] of [3, 2.4, 3.6, 2.8, 3.2].entries()) {
        const bx = u + 3 + [0, 3.4, 6.2, 10.2, 13.4][j];
        box(g, bx, 50.4, wide, 9 + hash(i + j) * 4, 0.4);
        paint(g, BLOCKS[(j * 2 + i + 60) % 6], 0.5);
      }
      g.save();
      g.translate(u + 30, 50.4);
      toy(g, 3);
      g.restore();
      g.save();
      g.translate(u + 41, 50.4);
      toy(g, 2);
      g.restore();
      box(g, u, 48, 48, 2.4, 0.8);
      paint(g, "#e0a35f", 0.6);
    }
  }
  /** Something on the floor against the wall: dumbbells, the foam roller, blocks, a duck. */
  clutter(i, u, build) {
    const g = this.g,
      kinds = build === "pogo" ? [0, 2, 0, 2] : build === "moto" ? [0, 1, 3, 1] : [0, 1, 3, 0],
      kind = kinds[((i % 4) + 4) % 4];
    if (kind === 0) {
      // dumbbells
      for (const dx of [0, 15]) {
        box(g, u + dx + 2, 2.2, 9, 1.6, 0.6);
        paint(g, "#aeb8c1", 0.5);
        for (const side of [0, 9.6]) {
          box(g, u + dx + side - 0.4, 0, 3.6, 6, 1.2);
          paint(g, dx ? "#3d7bff" : "#ff5a4d", 0.5);
        }
      }
    } else if (kind === 1) {
      // the foam roller
      box(g, u, 0, 30, 9, 4.2);
      paint(g, "#4aa3f0", 0.6);
      oval(g, u + 26.4, 4.5, 2.6, 4);
      paint(g, "#2f86d6", 0.5);
      oval(g, u + 26.4, 4.5, 1, 1.6);
      paint(g, INK, 0);
    } else if (kind === 2) {
      this.tower(u, 3, 1, 5.5, 5, i * 3);
      this.tower(u + 3, 2, 2, 5.5, 5, i * 3 + 1);
      this.tower(u + 22, 1, 1, 5.5, 5, i * 3 + 2);
    } else {
      g.save();
      g.translate(u + 6, 0);
      duck(g);
      g.translate(13, 0);
      g.scale(0.7, 0.7);
      duck(g);
      g.translate(18, 0);
      g.scale(1.6, 1.6);
      toy(g, 2);
      g.restore();
    }
  }
  /** Before the first press of a ride: a finger, and what holding does. No words. */
  showHow(build, R) {
    const g = this.g,
      { w, h } = this.view,
      k = (this.t * 0.85) % 1,
      down = k < 0.55,
      unit = clamp(Math.min(w, h) / 110, 3, 5.4),
      cx = w / 2,
      cy = w > h ? h - 13 * unit : Math.min(h - 16 * unit, R.floor + (h - R.floor) * 0.6);
    g.save();
    g.translate(cx, cy);
    g.scale(unit, -unit);
    g.globalAlpha = 0.94;
    circle(g, -9, 0, 7.4);
    paint(g, down ? "#ffd23b" : "#fff", 1.2);
    if (down) {
      circle(g, -9, 0, 7.4 + (k / 0.55) * 4);
      paint(g, null, 0.7, "#fff");
    }
    g.save();
    g.translate(-9, down ? -1 : -5);
    g.scale(0.82, 0.82);
    hand(g);
    g.restore();
    // what it does
    g.translate(9, 0);
    if (build === "heli") {
      const up = down ? 1 : -1;
      poly(g, [[0, 7 * up], [5.4, 0.6 * up], [2, 0.6 * up], [2, -6.4 * up], [-2, -6.4 * up], [-2, 0.6 * up], [-5.4, 0.6 * up]]); // prettier-ignore
      paint(g, down ? "#ffd23b" : "#fff", 1.2);
    } else if (build === "pogo") {
      const high = down ? 5 : 11;
      g.beginPath();
      for (let i = 0; i <= 6; i++) g.lineTo(i % 2 ? 3.6 : -3.6, -7 + (high * i) / 6);
      paint(g, null, 2.8);
      paint(g, null, 1.4, down ? "#ffd23b" : "#fff");
      if (!down) {
        poly(g, [[0, 12.6], [3.4, 8.4], [-3.4, 8.4]]); // prettier-ignore
        paint(g, "#fff", 1);
      }
    } else {
      const len = down ? 13 : 4;
      g.beginPath();
      g.moveTo(5, 4.4);
      g.quadraticCurveTo(5 - len * 0.5, 6, 5 - len, 0);
      g.quadraticCurveTo(5 - len * 0.5, -6, 5, -4.4);
      g.closePath();
      paint(g, down ? "#ff8a2b" : "#fff", 1.2);
    }
    g.restore();
  }

  /** A small picture of one of the bikes, for the cards: `build` is "bench", "heli", "pogo" or "moto". */
  picture(canvas, build) {
    const g = canvas.getContext("2d"),
      { width, height } = canvas,
      high = build === "pogo" ? 112 : build === "heli" ? 90 : 74,
      s = Math.min(width / 112, height / (high + 6));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    g.translate(width / 2 + (build === "bench" ? 4 : 0) * s, height - 3 * s - (height - (high + 6) * s) / 2);
    g.scale(s, -s);
    g.lineJoin = g.lineCap = "round";
    bike(g, { build, spin: 0.4, rotor: 0.7, eye: [0.8, 0.2], t: 0.3, tilt: build === "pogo" ? 0.14 : 0, flame: build === "moto" ? 0.9 : 0 });
    if (build === "bench") {
      box(g, 6, 0, 10, 9.4, 1.2);
      paint(g, BLOCKS[0], 0.9);
    }
  }
}

const hold = (renderer, ride) => renderer.hold || ride.vy > 6;

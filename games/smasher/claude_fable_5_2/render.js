// Project Smasher — Claude Fable 5.2 edition. The picture.
//
// The game began as a plan drawn with a ballpoint pen on a sheet of paper, and
// that is where it is played: on the paper. The floor and the wall behind are
// the sheet, and everything written on it (the outline of the wall to build,
// its measurements, the metres along the floor, the path a throw will take)
// is drawn the way the plan was, in blue pen. On the paper stands what is
// real: the toys, which are photos of the real ones raised into a relief, and
// the blocks, lit and shadowed as the materials they are made of.
//
// For a shot with the light-speed sling the hall goes dark, as it would for
// a camera that takes a hundred million pictures a second: what is seen then
// is what glows by itself. That is drawn here too: the toy white-hot and
// squeezed, the light it sends ahead, the fire it leaves in the air, blocks
// that glow, and the fireball.
//
// Drawn with three.js (lib/three.bundle.js). Nothing here decides anything:
// the rules and the physics are in sim.js, and this file shows what they say.
import * as THREE from "./lib/three.bundle.js?v=1";
import { BLOCK, SLING, MATERIALS, toyOf } from "./sim.js?v=7";
import { TANK } from "./tank.js?v=2";
import { TankModel } from "./tankmodel.js?v=2";

/** The pen. */
export const INK = "#2440b3";
const PAPER = "#e8e8e3";
/** The hall with the lights out, and its paper then. */
const NIGHT = new THREE.Color("#0b1030"), NIGHT_PAPER = new THREE.Color("#1a2150");
const SHEET = 0xe3e4e0;
/** The sheet behind the blocks stands this far behind their middle, in metres. */
const BACK = -0.62;
/** How far the sling's two prongs stand apart, to the front and to the back. */
const PRONG = 0.46;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * How each material is drawn, beyond its three pictures: whether it is a
 * metal, how much of the room it mirrors, how much one block differs from the
 * next, and what comes off it when it is hit: dust of its own colour, or
 * sparks.
 */
const LOOKS = {
  styrofoam: { metal: 0, room: 0.6, bump: 1.3, vary: 0.03, warm: -0.012, dust: [0.97, 0.98, 0.99], crumbs: true },
  wood: { metal: 0, room: 0.35, bump: 1.0, vary: 0.13, warm: 0.05, dust: [0.74, 0.58, 0.38] },
  concrete: { metal: 0, room: 0.3, bump: 1.2, vary: 0.09, warm: 0.012, dust: [0.63, 0.63, 0.61] },
  steel: { metal: 1, room: 1.0, gloss: 0.45, bump: 0.45, vary: 0.05, warm: 0.0, dust: [0.5, 0.52, 0.55], sparks: [1.0, 0.72, 0.28] },
  gold: { metal: 1, room: 1.0, gloss: 0.4, bump: 0.38, vary: 0.03, warm: 0.02, dust: [0.8, 0.62, 0.25], sparks: [1.0, 0.86, 0.45] },
};

/** A small seedable generator, so that a wall looks the same every time it is laid. */
function dice(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ the pen */

/**
 * Draws on a canvas the way a hand does with a ballpoint: lines that are not
 * quite straight, drawn once, a little heavier where the pen slows down.
 * Everything is given in metres; `scale` is pixels per metre and `flip` the
 * canvas height, so that y points up as it does on the stage.
 */
function pen(ctx, scale, height, seed = 7) {
  const rnd = dice(seed);
  const X = (x) => x * scale, Y = (y) => height - y * scale;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const self = {
    line(x1, y1, x2, y2, { width = 0.014, dash = 0 } = {}) {
      const ax = X(x1), ay = Y(y1), bx = X(x2), by = Y(y2);
      const length = Math.hypot(bx - ax, by - ay);
      if (dash) {
        // a dashed line is many short strokes, none of them exactly as long as the last
        const step = dash * scale;
        const n = Math.max(1, Math.round(length / (step * 1.7)));
        for (let i = 0; i < n; i++) {
          const from = (i + 0.08 * rnd()) / n, to = (i + 0.56 + 0.1 * rnd()) / n;
          self.line(x1 + (x2 - x1) * from, y1 + (y2 - y1) * from, x1 + (x2 - x1) * Math.min(1, to), y1 + (y2 - y1) * Math.min(1, to), { width });
        }
        return;
      }
      const parts = Math.max(1, Math.round(length / 26));
      const nx = -(by - ay) / (length || 1), ny = (bx - ax) / (length || 1);
      const wobble = Math.min(1.6, 0.012 * scale);
      ctx.lineWidth = Math.max(1.2, width * scale * (0.9 + 0.2 * rnd()));
      ctx.globalAlpha = 0.86 + 0.1 * rnd();
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let i = 1; i <= parts; i++) {
        const t = i / parts, off = i === parts ? 0 : (rnd() - 0.5) * 2 * wobble;
        ctx.lineTo(ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
    /** A measurement: a line with a short stroke across each end. */
    span(x1, y1, x2, y2, tick, options) {
      self.line(x1, y1, x2, y2, options);
      const length = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = (-(y2 - y1) / length) * tick, ny = ((x2 - x1) / length) * tick;
      self.line(x1 - nx, y1 - ny, x1 + nx, y1 + ny, options);
      self.line(x2 - nx, y2 - ny, x2 + nx, y2 + ny, options);
    },
    text(words, x, y, { size = 0.16, align = "center", weight = 600, turn = 0 } = {}) {
      ctx.save();
      ctx.translate(X(x), Y(y));
      ctx.rotate(-turn + (rnd() - 0.5) * 0.02);
      ctx.font = `${weight} ${Math.round(size * scale)}px "Shantell Sans", "Comic Sans MS", cursive`;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.92;
      ctx.fillText(words, 0, 0);
      ctx.restore();
    },
  };
  return self;
}

/** A canvas as a picture on the stage. */
function sheetOf(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  return texture;
}

/* ---------------------------------------------------------------- the stage */

export class Stage {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ reduced?: boolean, light?: boolean }} options  `reduced`: the visitor asked for less movement
   *   (no shake); `light`: draw with fewer pixels and a smaller shadow, for a phone.
   */
  constructor(canvas, { reduced = false, light = false } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.lightweight = light;
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" }));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(PAPER);
    // What the blocks mirror and are lit by from all round: a bright room with the paper under it,
    // a large lamp to the upper left where the light comes from, and a few dark things for a metal to show.
    scene.environmentIntensity = 0.62;
    this.#surroundings();
    // A phone takes the picture's memory away when the page lies in the background for long. three.js
    // puts back what it drew from; what was drawn into, the surroundings, has to be made again.
    canvas.addEventListener("webglcontextrestored", () => this.#surroundings());

    this.camera = new THREE.PerspectiveCamera(24, 1, 0.5, 400);
    this.turn = 0.25; // the camera stands to the left of what it shows, by this angle,
    this.lift = 0.21; // and above it: so a block shows its top and its side, not only its face
    this.view = { cx: 4, cy: 2, s: 60 };
    this.goal = { ...this.view };
    this.insets = { top: 0, right: 0, bottom: 0, left: 0 };
    this.shake = 0;
    this.clock = 0;
    this.tempo = 1; // how fast time runs for what the stage moves by itself (dust, the sling's bands): the page slows it with the throw

    this.sky = new THREE.HemisphereLight(0xffffff, 0xcfd5e6, 0.42);
    scene.add(this.sky);
    this.dark = 0; // how dark the hall is: see night()
    const sun = (this.sun = new THREE.DirectionalLight(0xfffbf4, 3.0));
    sun.castShadow = true;
    const size = light ? 1536 : 2048;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.012;
    sun.shadow.radius = 2.2;
    scene.add(sun, sun.target);

    this.#paper();
    this.#sling();
    this.#dust();
    this.#path();
    this.#glow();

    this.loader = new THREE.TextureLoader();
    this.pictures = new Map(); // material id → its three textures
    this.figures = new Map(); // toy id → its mesh
    this.blocks = null;
    this.toy = null;
    this.capacity = 0;
    this.resize();
  }

  /**
   * What the blocks mirror and are lit by from all round: the room, and for steel and gold a studio. A
   * metal shows nothing of itself, only what is around it, and on white paper under an even light that
   * is white and nothing else: see #studio.
   */
  #surroundings() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const before = [this.scene.environment, this.studio];
    this.scene.environment = pmrem.fromScene(this.#room(), 0.03).texture;
    this.studio = pmrem.fromScene(this.#studio(), 0.012).texture;
    pmrem.dispose();
    for (const texture of before) texture?.dispose();
    if (this.blockMaterial?.envMap) {
      this.blockMaterial.envMap = this.studio;
      this.blockMaterial.needsUpdate = true;
    }
  }

  /** The room around the stage, as the blocks see it. It is never seen itself. */
  #room() {
    const room = new THREE.Scene();
    // paper below, a pale wall at eye level, a bright ceiling
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(60, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: "varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec3 vWay;
          void main() {
            float up = normalize(vWay).y;
            // the paper, bright, up to where it ends; a darker band of far wall above it; then the room getting lighter to the ceiling
            vec3 colour = mix(vec3(0.96, 0.96, 0.95), vec3(0.3, 0.32, 0.38), smoothstep(-0.03, 0.03, up));
            colour = mix(colour, vec3(1.0, 1.02, 1.08), smoothstep(0.1, 0.7, up));
            gl_FragColor = vec4(colour, 1.0);
          }`,
      }),
    );
    room.add(shell);
    const lamp = (width, height, brightness, from, tint = [1, 1, 1]) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint[0] * brightness, tint[1] * brightness, tint[2] * brightness), side: THREE.DoubleSide }));
      mesh.position.set(...from);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    lamp(26, 18, 7, [-24, 30, 26], [1, 0.985, 0.96]); // where the light comes from
    lamp(22, 30, 1.6, [34, 8, 22]); // a paler one opposite
    lamp(40, 40, 2.2, [0, 44, 0]); // the ceiling
    // dark uprights before and beside the stage: without something dark to mirror, a metal looks like plastic
    for (const [x, z, w] of [[-14, 36, 5], [9, 38, 3], [30, 30, 6], [-36, 10, 7]]) lamp(w, 70, 0.04, [x, 0, z]);
    return room;
  }

  /**
   * What steel and gold mirror: the paper under them and behind them, a dark room above, and lamps as a
   * photographer sets them up for metal: long strips, so that a line of light lies across a wall of
   * blocks and runs over a block that turns, and dark boards, so that there is something for the
   * bright to stand against. Like the room, it is never seen itself.
   */
  #studio() {
    const studio = new THREE.Scene();
    studio.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(60, 64, 32),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: "varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `varying vec3 vWay;
            // 1 on a line at a height (an angle above the horizon), fading to nothing half a width to either side
            float strip(float up, float at, float reach) { return 1.0 - smoothstep(reach * 0.35, reach, abs(up - at)); }
            void main() {
              vec3 way = normalize(vWay);
              float up = asin(clamp(way.y, -1.0, 1.0));
              float front = way.z; // 1 towards whoever looks at the stage, -1 behind it
              float around = atan(way.x, way.z);
              // under the horizon the paper, as a metal sees it: dim towards its far edge, bright only straight below
              float paper = 0.11 + 0.5 * (1.0 - smoothstep(-0.8, -0.3, up));
              // above it a dark room that gets lighter to its ceiling
              float room = mix(0.04, 0.7, smoothstep(0.55, 1.25, up));
              float light = up < 0.0 ? paper : room;
              // behind the stage the sheet stands up, white, as high as it goes: the tops of the blocks show it
              light = mix(light, 0.6, smoothstep(0.15, 0.6, -front) * (1.0 - smoothstep(0.4, 0.62, up)) * step(0.0, up));
              // Strips of light in front of the stage, low, where the faces of a wall look: a narrow one that
              // lays a bright line across them, and a broad soft one under it.
              float ahead = smoothstep(-0.1, 0.5, front);
              light += 2.0 * strip(up, -0.15, 0.045) * ahead;
              light += 0.5 * strip(up, -0.31, 0.15) * ahead;
              // a high one for whatever turns, and one behind for the tops
              light += 5.0 * strip(up, 0.55, 0.09) * smoothstep(-0.5, 0.2, front);
              light += 1.2 * strip(up, 0.24, 0.05) * smoothstep(0.2, 0.7, -front);
              // dark boards to the left and right of whoever looks: what a turning block passes on its way to the light
              float board = max(strip(around, 1.05, 0.2), strip(around, -1.25, 0.26)) * (1.0 - smoothstep(0.55, 0.75, abs(up)));
              light *= mix(1.0, 0.12, board);
              // where the light comes from, upper left in front
              light += 16.0 * smoothstep(0.955, 0.99, dot(way, normalize(vec3(-0.42, 0.72, 0.55))));
              gl_FragColor = vec4(vec3(1.0, 0.99, 0.975) * light, 1.0);
            }`,
        }),
      ),
    );
    return studio;
  }

  /* ------------------------------------------------------------ the paper */

  #paper() {
    // A faint grain, so that the sheet is paper and not a flat colour.
    const grain = document.createElement("canvas");
    grain.width = grain.height = 256;
    const g = grain.getContext("2d");
    const pixels = g.createImageData(256, 256);
    const rnd = dice(11);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = 246 + Math.round((rnd() + rnd() - 1) * 6);
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
      pixels.data[i + 3] = 255;
    }
    g.putImageData(pixels, 0, 0);
    const fibre = sheetOf(grain);
    fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping;
    fibre.repeat.set(260, 30);
    // Not the white of a new sheet: sketching paper, a shade darker, so that what is white on it (styrofoam, a highlight) still shows.
    const paper = (this.paper = new THREE.MeshStandardMaterial({ color: SHEET, map: fibre, roughness: 0.96, metalness: 0, envMapIntensity: 0.5 }));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 80), paper);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(150, 0, 40 + BACK);
    floor.receiveShadow = true;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(700, 90), paper);
    wall.position.set(150, 45, BACK);
    wall.receiveShadow = true;
    this.scene.add(floor, wall);

    // The metres along the foot of the sheet, counted from the sling: a stroke for each, a longer one and a number every five.
    const perMetre = 180, span = 16, high = 0.56;
    this.ruler = new THREE.Group();
    for (let part = 0; part < 8; part++) {
      const from = -8 + part * span;
      const canvas = document.createElement("canvas");
      canvas.width = span * perMetre;
      canvas.height = Math.round(high * perMetre);
      const draw = pen(canvas.getContext("2d"), perMetre, canvas.height, 31 + part);
      draw.line(0, 0.012, span, 0.012, { width: 0.012 });
      for (let m = 0; m <= span; m++) {
        const metres = from + m, five = metres % 5 === 0;
        if (m === 0 && part > 0) continue; // the stroke where two parts meet is drawn once
        draw.line(m, 0.012, m, five ? 0.17 : 0.085, { width: five ? 0.014 : 0.011 });
        if (five && m > 0 && m < span) draw.text(metres === 0 ? "0" : `${metres} m`, m, 0.36, { size: 0.25 });
      }
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(span, high), new THREE.MeshBasicMaterial({ map: sheetOf(canvas), transparent: true, depthWrite: false, toneMapped: false }));
      strip.position.set(from + span / 2, high / 2, BACK + 0.004);
      strip.renderOrder = 1;
      this.ruler.add(strip);
    }
    this.scene.add(this.ruler);

    // The plan of the wall, drawn where it will stand.
    this.planCanvas = document.createElement("canvas");
    this.plan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    this.plan.renderOrder = 2;
    this.plan.visible = false;
    this.scene.add(this.plan);
  }

  /**
   * Draws the wall that is going to be built as the plan had it: its outline in dashes, its width
   * above it and its height beside it, and what it will be made of.
   * @param {{ width: number, height: number }} wall
   * @param {number} x  where its left foot stands
   * @param {{ title: string, width: string, height: string }} words
   */
  showPlan(wall, x, words) {
    const W = wall.width, H = wall.height;
    const u = clamp(Math.max(H, W * 0.6), 0.5, 3.2); // how large the writing is: it grows with the wall, within reason
    const stroke = clamp(0.012 * u, 0.008, 0.03), dash = clamp(0.09 * u, 0.05, 0.22), size = 0.16 * u + 0.03;
    // What it is stands in the middle over the wall. Where that is wider than the wall it is written in
    // two lines, broken at the space nearest its middle; a small wall is still narrower than its name,
    // by about `over` on either side.
    const letter = size * 1.12 * 0.6; // about how wide a letter of it is written
    let lines = [words.title ?? ""];
    if (lines[0].length * letter > W + 0.3 * u && lines[0].includes(" ")) {
      const all = lines[0];
      let cut = -1;
      for (let i = all.indexOf(" "); i >= 0; i = all.indexOf(" ", i + 1)) if (cut < 0 || Math.abs(i - all.length / 2) < Math.abs(cut - all.length / 2)) cut = i;
      lines = [all.slice(0, cut), all.slice(cut + 1)];
    }
    const over = Math.max(0, (Math.max(...lines.map((line) => line.length)) * letter - W) / 2);
    // Its height is written on the side it will be hit from, along the line that measures it, as on a
    // drawing: so nothing has to be shown beyond the wall, the picture can be that much closer, and
    // the number is out of the way of a toy that comes flying.
    const pad = 0.2 * u, beside = pad + size * 1.5;
    const left = Math.max(beside + 0.1 * u, over + 0.15 * u), right = Math.max(0.2 * u, over + 0.15 * u), top = 1.05 * u + 0.25 + (lines.length - 1) * size * 1.4;
    this.planReach = { left: Math.max(beside, over), right: Math.max(0.2 * u, over) }; // how far the drawing goes beyond the wall on either side, for whoever aims the camera
    const wide = left + W + right, high = H + top;
    const scale = Math.min(300, 2048 / wide, 2048 / high);
    const canvas = this.planCanvas;
    canvas.width = Math.ceil(wide * scale);
    canvas.height = Math.ceil(high * scale);
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(left * scale, 0);
    const draw = pen(ctx, scale, canvas.height, 5);
    draw.line(0, 0, 0, H, { width: stroke, dash });
    draw.line(0, H, W, H, { width: stroke, dash });
    draw.line(W, H, W, 0, { width: stroke, dash });
    // its width, above it
    draw.span(0, H + pad, W, H + pad, 0.05 * u, { width: stroke });
    draw.text(words.width, W / 2, H + pad + size * 0.8, { size });
    // its height, beside it
    draw.span(-pad, 0, -pad, H, 0.05 * u, { width: stroke });
    draw.text(words.height, -pad - size * 0.8, H / 2, { size, turn: Math.PI / 2 });
    // and what it is, above that
    lines.forEach((line, i) => draw.text(line, W / 2, H + pad + size * 2.25 + (lines.length - 1 - i) * size * 1.4, { size: size * 1.12, weight: 700 }));
    ctx.restore();
    const material = this.plan.material;
    material.map?.dispose();
    material.map = sheetOf(canvas);
    material.needsUpdate = true;
    this.plan.scale.set(wide, high, 1);
    this.plan.position.set(x - left + wide / 2, high / 2, BACK + 0.006);
    this.plan.visible = true;
  }

  /* ------------------------------------------------------------ the sling */

  #sling() {
    const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.62, metalness: 0 });
    const rubber = (this.rubber = new THREE.MeshStandardMaterial({ color: 0xc23a2c, roughness: 0.55, metalness: 0 }));
    const leather = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.8, metalness: 0 });
    this.slingWood = wood;
    const group = new THREE.Group();
    const post = (from, to, radius) => {
      const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, a.distanceTo(b), 14), wood);
      mesh.position.copy(a).lerp(b, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    };
    const fork = SLING.y - 0.9, tip = SLING.y + 0.07;
    post([SLING.x, 0, 0], [SLING.x, fork, 0], 0.12);
    post([SLING.x, fork - 0.06, 0], [SLING.x, tip, PRONG], 0.085);
    post([SLING.x, fork - 0.06, 0], [SLING.x, tip, -PRONG], 0.085);
    const foot = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.95, 0.13, 1.25, 2, 0.04), wood);
    foot.position.set(SLING.x, 0.065, 0);
    foot.castShadow = foot.receiveShadow = true;
    group.add(foot);
    for (const z of [PRONG, -PRONG]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), wood);
      knob.position.set(SLING.x, tip + 0.03, z);
      knob.castShadow = true;
      group.add(knob);
      // where a band is tied on
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.11, 16), rubber);
      tie.position.set(SLING.x, tip - 0.07, z * 0.965);
      tie.rotation.x = Math.sign(z) * 0.44;
      group.add(tie);
    }
    // Two bands from the prongs to the pouch. Each is a strip one metre long, stretched and turned every frame.
    this.bands = [PRONG, -PRONG].map((z) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1, 0.07, 0.018), rubber);
      band.geometry.translate(0.5, 0, 0);
      band.castShadow = true;
      band.userData.from = new THREE.Vector3(SLING.x, tip - 0.07, z * 0.96);
      group.add(band);
      return band;
    });
    this.pouch = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.035, 0.26, 0.36, 2, 0.015), leather);
    this.pouch.castShadow = true;
    group.add(this.pouch);
    this.scene.add(group);
    this.slingGroup = group;
    this.slingAt = { x: SLING.x, y: SLING.y, angle: 0 };
    this.swing = null; // after a throw the pouch swings out and back
    this.strung = 1; // how thick the bands are: the sling is strung to suit the toy that lies in it
  }

  /**
   * Where the pouch is: behind the toy, on the line of the throw. `x`, `y` is the toy's middle, `angle` the
   * elevation of the throw, `back` how far behind the middle the pouch sits.
   */
  placeSling(x, y, angle, back = 0.3) {
    this.slingAt = { x: x - Math.cos(angle) * back, y: y - Math.sin(angle) * back, angle };
    this.swing = null;
  }
  /** Strings the sling for light speed or for the speeds of this world: bands of blue light, or of red rubber. */
  chargeSling(on) {
    this.rubber.color.set(on ? 0x3f7bff : 0xc23a2c);
    this.rubber.emissive.set(on ? 0x2452e6 : 0x000000);
    this.rubber.emissiveIntensity = 1;
  }
  /** How much the bands of light shine: 0 as they were strung, 1 pulled all the way. */
  glowSling(level) {
    this.rubber.emissiveIntensity = 1 + 6 * clamp(level, 0, 1);
  }
  /** Where the fork's two tips are, and where the pouch is: for whoever draws lightning between them. */
  get slingPoints() {
    const at = this.pouch.position;
    return { tips: this.bands.map((band) => [band.userData.from.x, band.userData.from.y]), pouch: [at.x, at.y] };
  }
  /** The toy has left: the pouch snaps past the fork and swings out. */
  snapSling(angle) {
    this.swing = { angle, age: 0 };
  }

  #drawSling(dt) {
    let { x, y, angle } = this.slingAt;
    if (this.swing) {
      const s = this.swing;
      s.age += dt;
      const out = 0.55 * Math.exp(-s.age * 3.2) * Math.cos(s.age * 21) + 0.12;
      x = SLING.x + Math.cos(s.angle) * out;
      y = SLING.y + Math.sin(s.angle) * out - 0.35 * (1 - Math.exp(-s.age * 2.2));
      angle = s.angle;
    }
    this.pouch.position.set(x, y, 0);
    this.pouch.rotation.set(0, 0, angle);
    const to = new THREE.Vector3();
    for (const band of this.bands) {
      const from = band.userData.from;
      to.set(x, y, Math.sign(from.z) * 0.16);
      const length = from.distanceTo(to);
      band.position.copy(from);
      band.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), to.clone().sub(from).normalize());
      // a band that is pulled long gets thin
      const thin = clamp(1.15 / Math.sqrt(Math.max(0.6, length)), 0.5, 1.4);
      band.scale.set(length, thin * this.strung, thin * this.strung);
    }
  }

  /* --------------------------------------------------------------- the toy */

  /** Shows this toy: loads its picture and its relief the first time, and builds the solid figure from them. */
  async showToy(id) {
    const kind = toyOf(id);
    if (kind.weapons) {
      // the tank robot is no photo on a relief, and it is not in the sling: it stands in its place
      if (this.toy) this.scene.remove(this.toy);
      this.toy = null;
      this.toyKind = kind;
      this.showTank(true);
      return;
    }
    let figure = this.figures.get(kind.id);
    if (!figure) {
      const [picture, relief] = await Promise.all([this.loader.loadAsync(kind.image), this.loader.loadAsync(kind.relief)]);
      picture.colorSpace = THREE.SRGBColorSpace;
      picture.anisotropy = 4;
      figure = this.#figure(kind, picture, relief.image);
      relief.dispose();
      this.figures.set(kind.id, figure);
    }
    if (this.wanted && this.wanted !== kind.id) return; // another toy was asked for while this one loaded
    this.showTank(false);
    if (this.toy) this.scene.remove(this.toy);
    figure.visible = this.toy?.visible ?? true;
    this.toy = figure;
    this.toyKind = kind;
    this.strung = clamp((kind.mass / 40) ** 0.22, 1, 3); // a heavier toy, more bands
    this.scene.add(figure);
  }
  /** Says which toy is wanted, so that a slow one arriving late does not replace it. */
  want(id) {
    this.wanted = id;
  }

  /**
   * A toy as a solid thing: its photo laid over a surface that is raised where the toy was nearer to the
   * camera. Only the part of the surface the toy covers is kept.
   */
  #figure(kind, picture, relief) {
    const [w, h] = kind.size;
    const across = Math.max(36, Math.round((150 * w) / Math.max(w, h))), down = Math.max(36, Math.round((150 * h) / Math.max(w, h)));
    // The relief and the picture's transparency, read at the corners of the grid.
    const canvas = document.createElement("canvas");
    canvas.width = across + 1;
    canvas.height = down + 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(relief, 0, 0, canvas.width, canvas.height);
    const height = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(picture.image, 0, 0, canvas.width, canvas.height);
    const cover = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const at = (i, j) => j * (across + 1) + i;
    const position = new Float32Array((across + 1) * (down + 1) * 3), uv = new Float32Array((across + 1) * (down + 1) * 2);
    for (let j = 0; j <= down; j++)
      for (let i = 0; i <= across; i++) {
        const k = at(i, j);
        position[k * 3] = (i / across - 0.5) * w + kind.middle[0];
        position[k * 3 + 1] = (0.5 - j / down) * h + kind.middle[1];
        position[k * 3 + 2] = (height[k * 4] / 255 - 0.3) * kind.deep;
        uv[k * 2] = i / across;
        uv[k * 2 + 1] = 1 - j / down;
      }
    const index = [];
    for (let j = 0; j < down; j++)
      for (let i = 0; i < across; i++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
        if (Math.max(cover[a * 4 + 3], cover[b * 4 + 3], cover[c * 4 + 3], cover[d * 4 + 3]) < 12) continue;
        index.push(a, c, b, b, c, d);
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    // A photo already carries the light it was taken in. So the figure shows mostly the photo as it is, and
    // the stage's light only models it: enough for it to turn like a solid and to stand in a shadow.
    const material = new THREE.MeshStandardMaterial({
      map: picture,
      color: 0xbdbdbd,
      emissive: 0xffffff,
      emissiveMap: picture,
      emissiveIntensity: 0.3,
      roughness: 0.5,
      metalness: 0,
      envMapIntensity: 0.4,
      alphaTest: 0.5,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: picture, alphaTest: 0.5, side: THREE.DoubleSide });
    // The figure lies along the way it flies, so that it can be squeezed along that way (placeToy); in it the toy is turned to how it lies.
    const figure = new THREE.Group(), lying = new THREE.Group();
    lying.add(mesh);
    figure.add(lying);
    return figure;
  }

  /**
   * Puts the toy where it is: its middle, the angle it lies at, and how far it leans out of the sheet
   * (drawing only). Near the speed of light a thing is shorter along its way than it is at rest:
   * `squeeze` is the part of its length that is left, `along` the direction of its flight.
   */
  placeToy(x, y, angle, lean = 0, squeeze = 1, along = 0) {
    if (!this.toy) return;
    const lying = this.toy.children[0];
    this.toy.position.set(x, y, 0);
    this.toy.rotation.set(0, 0, squeeze < 1 ? along : angle);
    this.toy.scale.set(squeeze, 1, 1);
    lying.rotation.set(0, 0, squeeze < 1 ? angle - along : 0);
    lying.children[0].rotation.set(0, lean, 0);
  }
  /** Shows the toy or not: after a shot with the light-speed sling there is none. */
  hideToy(hidden) {
    if (this.toy) this.toy.visible = !hidden;
  }
  /** How hot the toy glows, 0 to 1. Its picture is its own light then, as much brighter as it is hotter. */
  glowToy(heat) {
    const material = this.toy?.children[0].children[0].material;
    if (material) material.emissiveIntensity = 0.3 + 3.2 * clamp(heat, 0, 1);
  }

  /* ------------------------------------------------------------ the blocks */

  /** Loads a material's three pictures (once) and gives them to the blocks. */
  async showMaterial(id) {
    const kind = MATERIALS.find((m) => m.id === id) ?? MATERIALS[1];
    let pictures = this.pictures.get(kind.id);
    if (!pictures) {
      const [map, normalMap, roughnessMap] = await Promise.all(["", "-n", "-r"].map((part) => this.loader.loadAsync(`art/${kind.id}${part}.webp`)));
      for (const texture of [map, normalMap, roughnessMap]) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
      }
      map.colorSpace = THREE.SRGBColorSpace;
      pictures = { map, normalMap, roughnessMap };
      this.pictures.set(kind.id, pictures);
    }
    if (this.wantedMaterial && this.wantedMaterial !== kind.id) return;
    const look = LOOKS[kind.id];
    this.look_ = look;
    this.materialKind = kind;
    const material = this.#blockMaterial();
    Object.assign(material, pictures);
    material.metalness = look.metal;
    material.envMap = look.metal ? this.studio : null; // a metal mirrors the studio, everything else is lit by the room
    material.envMapIntensity = look.room;
    material.roughness = look.gloss ?? 1;
    material.normalScale.setScalar(look.bump);
    material.needsUpdate = true;
    if (this.blocks) this.#dress();
  }
  wantMaterial(id) {
    this.wantedMaterial = id;
  }

  #blockMaterial() {
    if (this.blockMaterial) return this.blockMaterial;
    const material = (this.blockMaterial = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }));
    // Every block shows another part of its material's picture: a block-sized cut-out, moved by `aPatch`.
    // And a block can glow: `aHeat` is how hot it is, from 0 (not at all) through red to white at 1.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vHeat;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += mix(vec3(1.0, 0.2, 0.02), vec3(1.0, 0.94, 0.82), smoothstep(0.3, 1.0, vHeat)) * vHeat * vHeat * 5.0;");
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 aPatch;\nattribute float aHeat;\nvarying float vHeat;")
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
  vHeat = aHeat;
#ifdef USE_MAP
  vMapUv += aPatch;
#endif
#ifdef USE_NORMALMAP
  vNormalMapUv += aPatch;
#endif
#ifdef USE_ROUGHNESSMAP
  vRoughnessMapUv += aPatch;
#endif`,
        );
    };
    material.customProgramCacheKey = () => "smasher-block";
    return material;
  }

  /**
   * Gets as many blocks ready as the wall has. Each gets what makes it this block and no other: the part of
   * the material's picture it shows, a shade of its own, and how far it stands forward or back of its neighbours.
   */
  layWall(count) {
    // A block's edges are rounded, as real ones are. In a wall of thousands a block is a few pixels, and a plain
    // box of a ninth of the triangles draws the same picture.
    const fine = count <= 2000;
    if (!this.blocks || count > this.capacity || fine !== this.fineBlocks) {
      if (this.blocks) {
        this.scene.remove(this.blocks);
        this.blocks.geometry.dispose();
      }
      this.capacity = Math.max(count, 64);
      this.fineBlocks = fine;
      const geometry = fine ? new THREE.RoundedBoxGeometry(BLOCK, BLOCK, BLOCK, 1, BLOCK * 0.055) : new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK);
      // Each of its six sides shows another half of the picture, so no two sides of a block look alike.
      const uv = geometry.attributes.uv, perSide = uv.count / 6;
      const SIDES = [[0.5, 0.0], [0.0, 0.5], [0.25, 0.5], [0.75, 0.25], [0.0, 0.0], [0.5, 0.5]];
      for (let i = 0; i < uv.count; i++) {
        const side = SIDES[Math.floor(i / perSide)];
        uv.setXY(i, uv.getX(i) * 0.5 + side[0], uv.getY(i) * 0.5 + side[1]);
      }
      geometry.setAttribute("aPatch", new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 2), 2));
      geometry.setAttribute("aHeat", new THREE.InstancedBufferAttribute(new Float32Array(this.capacity), 1).setUsage(THREE.DynamicDrawUsage));
      const blocks = (this.blocks = new THREE.InstancedMesh(geometry, this.#blockMaterial(), this.capacity));
      blocks.castShadow = blocks.receiveShadow = true;
      blocks.frustumCulled = false;
      blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.depth = new Float32Array(this.capacity);
      this.scene.add(blocks);
    }
    this.count = count;
    this.blocks.count = 0;
    const rnd = dice(20261210);
    const patch = this.blocks.geometry.attributes.aPatch;
    for (let i = 0; i < count; i++) {
      patch.setXY(i, rnd(), rnd());
      this.depth[i] = (rnd() - 0.5) * 0.028;
    }
    patch.needsUpdate = true;
    this.heatBlocks(null);
    this.#dress();
  }
  /** How hot every block is, 0 to 1, as one number per block; null for a wall that is cold. */
  heatBlocks(heat) {
    const glow = this.blocks?.geometry.attributes.aHeat;
    if (!glow) return;
    if (heat) glow.array.set(heat.subarray(0, Math.min(heat.length, glow.array.length)));
    else if (this.hot) glow.array.fill(0);
    else return;
    this.hot = !!heat;
    glow.needsUpdate = true;
  }

  /** Gives every block its shade: none is quite the colour of the next. */
  #dress() {
    const look = this.look_ ?? LOOKS.wood;
    const rnd = dice(977);
    const colour = new THREE.Color();
    for (let i = 0; i < this.count; i++) {
      const light = 1 - look.vary + 2 * look.vary * rnd(), warm = (rnd() - 0.5) * 2 * look.warm;
      colour.setRGB(light * (1 + warm), light, light * (1 - warm));
      this.blocks.setColorAt(i, colour);
    }
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;
  }

  /**
   * The wall while it is being built. `spots` are the blocks' places (x, y per block, from the wall's left
   * foot), `x` where that foot stands, `laid` how many are there so far and `ages` how long each has been
   * there, in seconds: a new block pops up small, overshoots and drops into its place.
   */
  showBuilding(spots, x, laid, ages) {
    const m = this.blocks.instanceMatrix.array;
    for (let i = this.settled ?? 0; i < laid; i++) {
      const t = clamp(ages[i] / 0.24, 0, 1);
      // out a little too far, and back
      const pop = t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
      const drop = (1 - t) ** 2 * BLOCK * 0.9;
      const k = i * 16;
      m[k] = m[k + 5] = m[k + 10] = pop;
      m[k + 1] = m[k + 2] = m[k + 4] = m[k + 6] = m[k + 8] = m[k + 9] = m[k + 3] = m[k + 7] = m[k + 11] = 0;
      m[k + 12] = x + spots[i * 2];
      m[k + 13] = spots[i * 2 + 1] + drop;
      m[k + 14] = this.depth[i];
      m[k + 15] = 1;
      if (t >= 1 && i === (this.settled ?? 0)) this.settled = i + 1;
    }
    this.blocks.count = laid;
    this.blocks.instanceMatrix.needsUpdate = true;
  }
  /** Starts a wall over: nothing is laid yet. */
  clearWall() {
    this.settled = 0;
    if (this.blocks) this.blocks.count = 0;
  }

  /**
   * The blocks where the physics has them: `place` and `before` hold x, y and angle per block for this step
   * and the last, `t` says how far between the two the picture is.
   */
  showBlocks(place, before, t) {
    const m = this.blocks.instanceMatrix.array, n = this.count;
    for (let i = 0; i < n; i++) {
      const p = i * 3, k = i * 16;
      const x = before[p] + (place[p] - before[p]) * t, y = before[p + 1] + (place[p + 1] - before[p + 1]) * t;
      let turn = place[p + 2] - before[p + 2];
      if (turn > Math.PI) turn -= 2 * Math.PI;
      else if (turn < -Math.PI) turn += 2 * Math.PI;
      const a = before[p + 2] + turn * t, c = Math.cos(a), s = Math.sin(a);
      m[k] = c;
      m[k + 1] = s;
      m[k + 4] = -s;
      m[k + 5] = c;
      m[k + 10] = 1;
      m[k + 2] = m[k + 3] = m[k + 6] = m[k + 7] = m[k + 8] = m[k + 9] = m[k + 11] = 0;
      m[k + 12] = x;
      m[k + 13] = y;
      m[k + 14] = this.depth[i];
      m[k + 15] = 1;
    }
    this.blocks.count = n;
    this.blocks.instanceMatrix.needsUpdate = true;
  }

  /* -------------------------------------------------------- dust and sparks */

  #dust() {
    const MOST = 700;
    const make = (blending) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MOST * 3), 3));
      geometry.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(MOST * 3), 3));
      geometry.setAttribute("aLook", new THREE.BufferAttribute(new Float32Array(MOST * 2), 2)); // size in metres, opacity
      const material = new THREE.ShaderMaterial({
        uniforms: { uPixels: { value: 1 } },
        vertexShader: `attribute vec3 aColor; attribute vec2 aLook; uniform float uPixels; varying vec3 vColor; varying float vAlpha;
          void main() { vec4 eye = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * eye; gl_PointSize = aLook.x * uPixels / -eye.z; vColor = aColor; vAlpha = aLook.y; }`,
        fragmentShader: `varying vec3 vColor; varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = (1.0 - smoothstep(0.12, 0.5, d)) * vAlpha;
            if (a < 0.004) discard;
            gl_FragColor = vec4(vColor, a);
            #include <colorspace_fragment>
          }`,
        transparent: true,
        depthWrite: false,
        blending,
      });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      points.renderOrder = 5;
      this.scene.add(points);
      return points;
    };
    this.puffs = { points: make(THREE.NormalBlending), live: [], most: MOST };
    this.sparks = { points: make(THREE.AdditiveBlending), live: [], most: MOST };
  }

  /**
   * Something was hit at (x, y). `strength` is 0 to 1. Dust of the material's colour rises, crumbs come off
   * styrofoam, and metal throws sparks.
   */
  burst(x, y, strength = 0.5, toward = 0) {
    const look = this.look_ ?? LOOKS.wood;
    const rnd = Math.random;
    const dust = Math.round(3 + strength * 9);
    for (let i = 0; i < dust && this.puffs.live.length < this.puffs.most; i++) {
      const angle = rnd() * Math.PI * 2, speed = (0.3 + rnd() * 1.4) * (0.5 + strength);
      this.puffs.live.push({
        x: x + (rnd() - 0.5) * 0.2, y: y + (rnd() - 0.5) * 0.2, z: (rnd() - 0.5) * 0.3,
        vx: Math.cos(angle) * speed + toward * 0.6, vy: Math.abs(Math.sin(angle)) * speed * 0.8 + 0.2, vz: (rnd() - 0.3) * 0.8,
        size: 0.16 + rnd() * 0.3 * (0.6 + strength), grow: 0.5 + rnd() * 0.6, life: 0, span: 0.7 + rnd() * 0.9, alpha: look.sparks ? 0.14 : 0.3, colour: look.dust, pull: -0.2, drag: 2.2,
      });
    }
    if (look.crumbs)
      for (let i = 0; i < dust && this.puffs.live.length < this.puffs.most; i++) {
        const angle = rnd() * Math.PI * 2, speed = 1 + rnd() * 4 * (0.4 + strength);
        this.puffs.live.push({
          x, y, z: (rnd() - 0.5) * 0.2, vx: Math.cos(angle) * speed + toward * 1.5, vy: Math.sin(angle) * speed + 1.5, vz: (rnd() - 0.3) * 2,
          size: 0.025 + rnd() * 0.035, grow: 0, life: 0, span: 1.2 + rnd() * 1.2, alpha: 0.95, colour: [1, 1, 1], pull: 3.5, drag: 1.6, floor: true,
        });
      }
    if (look.sparks) {
      const count = Math.round(4 + strength * 22);
      for (let i = 0; i < count && this.sparks.live.length < this.sparks.most; i++) {
        const angle = rnd() * Math.PI * 2, speed = 2 + rnd() * 9 * (0.4 + strength);
        this.sparks.live.push({
          x, y, z: (rnd() - 0.5) * 0.2, vx: Math.cos(angle) * speed + toward * 2, vy: Math.sin(angle) * speed + 1, vz: (rnd() - 0.4) * 3,
          size: 0.03 + rnd() * 0.035, grow: -0.02, life: 0, span: 0.25 + rnd() * 0.55, alpha: 1, colour: look.sparks, pull: 9.81, drag: 0.6, floor: true,
        });
      }
    }
  }

  /**
   * Sparks of light from (x, y): `count` of them, sent off at up to `speed` metres a second within `spread` radians
   * of the direction `toward`. They are as large as `size` metres, last about `span` seconds, and fall as `pull` has it.
   */
  spray(x, y, count, { speed = 6, toward = 0, spread = Math.PI, colour = [0.62, 0.8, 1], size = 0.04, span = 0.6, pull = 2.5, drag = 1.2, within = 0.05, floor = false } = {}) {
    const rnd = Math.random, live = this.sparks.live;
    for (let i = 0; i < count && live.length < this.sparks.most; i++) {
      const angle = toward + (rnd() - 0.5) * 2 * spread, v = speed * (0.25 + 0.75 * rnd());
      live.push({
        x: x + (rnd() - 0.5) * within, y: y + (rnd() - 0.5) * within, z: (rnd() - 0.5) * 0.3,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, vz: (rnd() - 0.5) * v * 0.3,
        size: size * (0.6 + 0.8 * rnd()), grow: -size * 0.3, life: 0, span: span * (0.5 + rnd()), alpha: 1, colour, pull, drag, floor,
      });
    }
  }

  #drawDust(dt) {
    for (const set of [this.puffs, this.sparks]) {
      const position = set.points.geometry.attributes.position, colour = set.points.geometry.attributes.aColor, look = set.points.geometry.attributes.aLook;
      let n = 0;
      for (const p of set.live) {
        p.life += dt;
        if (p.life >= p.span) continue;
        const slow = Math.exp(-p.drag * dt);
        p.vx *= slow;
        p.vy = p.vy * slow - p.pull * dt;
        p.vz *= slow;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.floor && p.y < 0.02) {
          p.y = 0.02;
          p.vy = Math.abs(p.vy) * 0.3;
          p.vx *= 0.6;
        }
        const age = p.life / p.span;
        position.setXYZ(n, p.x, Math.max(p.y, 0.02), p.z);
        colour.setXYZ(n, p.colour[0], p.colour[1], p.colour[2]);
        look.setXY(n, Math.max(0.005, p.size + p.grow * p.life), p.alpha * (1 - age) ** 1.4 * Math.min(1, p.life * 30));
        set.live[n++] = p;
      }
      set.live.length = n;
      set.points.geometry.setDrawRange(0, n);
      position.needsUpdate = colour.needsUpdate = look.needsUpdate = true;
    }
  }

  /* ------------------------------------------------------- the tank robot */

  /**
   * The tank robot takes the sling's place, or gives it back. It is built the first time it is asked for,
   * with what its weapons show: the rod and the flash of its cannon, the two beams of its sound lasers,
   * and what a block turns into when a beam has taken it apart.
   */
  showTank(on) {
    if (on && !this.tank) this.#arm();
    this.armed = on;
    this.slingGroup.visible = !on;
    if (!this.tank) return;
    this.tank.group.visible = on;
    if (!on) {
      this.glint.intensity = this.glint.userData.power = 0;
      this.shell.visible = this.flash.visible = false;
      for (const beam of this.beams) beam.visible = false;
      this.chimes.live.length = 0;
    }
  }
  #arm() {
    const scene = this.scene;
    this.tank = new TankModel(THREE);
    this.tank.group.position.set(TANK.x, 0, 0);
    scene.add(this.tank.group);
    this.tankRolls = 0;

    // The rod its cannon fires: dark, thin and long, with its nose where it is said to be, and behind it the red of its
    // tracer. In the wall its nose glows.
    const shell = (this.shell = new THREE.Group());
    const dart = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.924, 10).rotateZ(-Math.PI / 2).translate(-0.462, 0, 0), new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.4, metalness: 0.6, emissive: 0xff5a1e, emissiveIntensity: 0 }));
    dart.castShadow = true;
    const tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tank.glowMap, color: 0xffb060, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    tip.renderOrder = 6;
    shell.userData.dart = dart;
    shell.userData.tip = tip;
    const streak = document.createElement("canvas");
    streak.width = 128;
    streak.height = 16;
    const ink = streak.getContext("2d"), fade = ink.createLinearGradient(0, 0, 128, 0);
    fade.addColorStop(0, "rgba(255,60,30,0)");
    fade.addColorStop(0.75, "rgba(255,90,40,0.75)");
    fade.addColorStop(1, "rgba(255,230,180,1)");
    ink.fillStyle = fade;
    ink.fillRect(0, 4, 128, 8);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1).translate(-0.5, 0, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(streak), transparent: true, depthWrite: false, toneMapped: false }));
    tail.renderOrder = 4;
    shell.add(dart, tail, tip);
    shell.visible = false;
    shell.userData.tail = tail;
    scene.add(shell);

    // The flash at the muzzle, and the one where the rod meets the wall: a star of fire, for a few pictures.
    const star = document.createElement("canvas");
    star.width = star.height = 128;
    const pen = star.getContext("2d"), rnd = dice(57);
    const glow = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(255,255,235,1)");
    glow.addColorStop(0.22, "rgba(255,226,120,0.95)");
    glow.addColorStop(0.55, "rgba(255,140,40,0.55)");
    glow.addColorStop(1, "rgba(255,90,20,0)");
    pen.fillStyle = glow;
    pen.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, r = i % 2 ? 26 + rnd() * 16 : 44 + rnd() * 20;
      pen.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    pen.fill();
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(star), transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    this.flash.visible = false;
    this.flash.renderOrder = 7;
    this.flashAge = 1;
    scene.add(this.flash);

    // The two beams: light that carries sound. Each is a band from a hand to where it cuts. Its bright middle
    // swings from side to side as a wave that runs towards the cut, the other beam's the other way, so that the
    // two are plaited where they meet; round the middle is its colour, and round that a haze that lies still.
    this.beams = [new THREE.Color(0.2, 0.5, 1), new THREE.Color(1, 0.2, 0.78)].map((colour, which) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3).setUsage(THREE.DynamicDrawUsage));
      geometry.setAttribute("aAt", new THREE.BufferAttribute(new Float32Array(8), 2).setUsage(THREE.DynamicDrawUsage)); // metres along it, and -1 to 1 across
      geometry.setIndex([0, 1, 2, 2, 1, 3]);
      const beam = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uColour: { value: colour }, uBright: { value: 1 }, uSide: { value: which ? -1 : 1 }, uWave: { value: 1 } },
          vertexShader: `attribute vec2 aAt; varying vec2 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `uniform float uTime; uniform vec3 uColour; uniform float uBright; uniform float uSide; uniform float uWave; varying vec2 vAt;
            void main() {
              float run = vAt.x * uWave - uTime * 24.0;
              float swing = uSide * (0.3 * sin(run) + 0.1 * sin(run * 2.63 + 1.3)) * smoothstep(0.0, 0.6, vAt.x); // (it leaves the hand straight)
              float across = vAt.y - swing;
              float core = exp(-across * across * 70.0);
              float sheath = exp(-across * across * 9.0) * (0.8 + 0.2 * sin(run * 2.0));
              float haze = exp(-vAt.y * vAt.y * 3.2) * 0.3;
              float edge = 1.0 - smoothstep(0.78, 1.0, abs(vAt.y));
              float a = (core * 1.4 + sheath * 0.85 + haze) * uBright * edge;
              gl_FragColor = vec4(mix(uColour, vec3(1.0), core * 0.9), a);
              #include <colorspace_fragment>
            }`,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      );
      beam.visible = false;
      beam.frustumCulled = false;
      beam.renderOrder = 8;
      scene.add(beam);
      return beam;
    });

    // What flashes and what cuts lights the things round it: one lamp, put where that is. It is in the hall from now on,
    // dark or not, so that nothing has to be made anew the moment it first shines.
    this.glint = new THREE.PointLight(0xffffff, 0, 16, 1.7);
    this.glint.userData = { power: 0, fades: 0 };
    scene.add(this.glint);

    // What a block becomes when a beam has taken it apart: grains that scatter in waves, a ring of sound that widens,
    // and a note or two that rise. All of them are points, drawn as a square, a circle, or a note from a small picture.
    const MOST = 900, notes = document.createElement("canvas");
    notes.width = 128;
    notes.height = 64;
    const quill = notes.getContext("2d");
    quill.fillStyle = quill.strokeStyle = "#fff";
    quill.lineWidth = 5;
    const head = (x, y) => {
      quill.beginPath();
      quill.ellipse(x, y, 9, 6.5, -0.45, 0, Math.PI * 2);
      quill.fill();
    };
    // a single note with its flag, and two that share a beam
    head(26, 48);
    quill.beginPath();
    quill.moveTo(33, 46);
    quill.lineTo(33, 12);
    quill.quadraticCurveTo(48, 18, 46, 34);
    quill.stroke();
    head(82, 50);
    head(112, 44);
    quill.beginPath();
    quill.moveTo(89, 48);
    quill.lineTo(89, 16);
    quill.lineTo(119, 10);
    quill.lineTo(119, 42);
    quill.stroke();
    quill.lineWidth = 8;
    quill.beginPath();
    quill.moveTo(89, 18);
    quill.lineTo(119, 12);
    quill.stroke();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MOST * 3), 3));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(MOST * 3), 3));
    geometry.setAttribute("aLook", new THREE.BufferAttribute(new Float32Array(MOST * 3), 3)); // size in metres, opacity, and what it is: 0 a grain, 1 a ring, 2 and 3 notes
    const points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { uPixels: { value: 1 }, uNotes: { value: new THREE.CanvasTexture(notes) } },
        vertexShader: `attribute vec3 aColor; attribute vec3 aLook; uniform float uPixels; varying vec3 vColor; varying vec2 vLook;
          void main() { vec4 eye = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * eye; gl_PointSize = aLook.x * uPixels / -eye.z; vColor = aColor; vLook = aLook.yz; }`,
        fragmentShader: `uniform sampler2D uNotes; varying vec3 vColor; varying vec2 vLook;
          void main() {
            vec2 at = gl_PointCoord - 0.5;
            float a;
            if (vLook.y < 0.5) a = 1.0 - smoothstep(0.28, 0.5, max(abs(at.x), abs(at.y)));
            else if (vLook.y < 1.5) a = 1.0 - smoothstep(0.015, 0.06, abs(length(at) - 0.43));
            else a = texture2D(uNotes, vec2((gl_PointCoord.x + vLook.y - 2.0) * 0.5, 1.0 - gl_PointCoord.y)).a;
            a *= vLook.x;
            if (a < 0.004) discard;
            gl_FragColor = vec4(vColor, a);
            #include <colorspace_fragment>
          }`,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = 9;
    scene.add(points);
    this.chimes = { points, live: [], most: MOST };
  }
  /** How the tank robot stands and what it shows: see TankModel.pose. `drive` is how far it still has to roll to its place, in metres, and `rolls` how fast its tracks run. */
  poseTank(pose, drive = 0, rolls = 0) {
    if (!this.tank) return;
    this.tank.group.position.x = TANK.x - drive;
    this.tankRolls = rolls;
    this.tank.pose({ ...pose, lit: { ...pose.lit, dark: this.dark ?? 0 } });
  }
  /** Where its muzzle is and where its two hands are, in metres: [x, y, z] each. */
  get tankPoints() {
    return { muzzle: this.tank.muzzle(), hands: this.tank.hands() };
  }
  /**
   * The rod on its way: where its nose is and which way it points; or none (x null). `tail` is how long the red of its
   * tracer trails, in metres, and `hot` (0 to 1) how much its nose glows.
   */
  showShell(x, y, angle, tail = 1.5, hot = 0) {
    const shell = this.shell;
    if (!shell) return;
    shell.visible = x !== null;
    if (!shell.visible) return;
    shell.position.set(x, y, 0);
    shell.rotation.z = angle;
    // never shorter than a finger is wide on the page, nor thinner than a few pixels
    const long = Math.max(1, 16 / this.view.s / 0.924), thick = Math.max(1, 3.4 / this.view.s / 0.027);
    shell.userData.dart.scale.set(long, thick, thick);
    shell.userData.dart.material.emissiveIntensity = 2.2 * hot;
    shell.userData.tail.scale.set(Math.max(0.01, tail), thick * 0.5, 1);
    shell.userData.tip.material.opacity = hot;
    shell.userData.tip.scale.setScalar(Math.max(0.5, 26 / this.view.s) * (0.6 + 0.6 * hot));
  }
  /** A flash of fire at (x, y): `size` metres across. The cannon's, and the rod's when it meets the wall. */
  flashAt(x, y, size) {
    if (!this.flash) return;
    this.flash.position.set(x, y, 0.3);
    this.flash.rotation.z = Math.random() * Math.PI;
    this.flash.userData.size = size;
    this.flashAge = 0;
  }
  /**
   * The two beams. Each of `beams` is { from: [x, y, z], to: [x, y, z], bright } or null for one that is off;
   * `wide` is how wide they are, in metres.
   */
  showBeams(beams, wide = 0.7) {
    if (!this.beams) return;
    this.beams.forEach((mesh, which) => {
      const beam = beams?.[which];
      mesh.visible = !!beam && beam.bright > 0.01;
      if (!mesh.visible) return;
      const [ax, ay, az] = beam.from, [bx, by, bz] = beam.to, dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy) || 1e-6;
      const half = Math.max(wide / 2, 7 / this.view.s), nx = (-dy / long) * half, ny = (dx / long) * half;
      const p = mesh.geometry.attributes.position, at = mesh.geometry.attributes.aAt;
      p.setXYZ(0, ax + nx, ay + ny, az);
      p.setXYZ(1, ax - nx, ay - ny, az);
      p.setXYZ(2, bx + nx, by + ny, bz);
      p.setXYZ(3, bx - nx, by - ny, bz);
      at.setXY(0, 0, 1);
      at.setXY(1, 0, -1);
      at.setXY(2, long, 1);
      at.setXY(3, long, -1);
      p.needsUpdate = at.needsUpdate = true;
      mesh.material.uniforms.uBright.value = beam.bright;
      mesh.material.uniforms.uWave.value = 2.6 / half; // a wave is some beam's widths long, however wide the beam is drawn
      mesh.material.uniforms.uTime.value = this.clock;
    });
  }
  /** The colour of the dust of what the wall is made of, as [r, g, b]. */
  get dustColour() {
    return (this.look_ ?? LOOKS.wood).dust;
  }
  /** How much of what blocks turned into is still in the air: how many grains, rings and notes. */
  get singing() {
    return this.chimes?.live.length ?? 0;
  }
  /** Takes all of that out of the air at once. */
  hush() {
    if (this.chimes) this.chimes.live.length = 0;
  }
  /**
   * Light on what is round (x, y): `colour` as [r, g, b], `power` how strong. With `fades` it dies away by itself at
   * that rate a second (a flash); without, it is as it was last set (the lasers set it with every picture).
   */
  lightAt(x, y, colour, power, fades = 0) {
    const lamp = this.glint;
    if (!lamp) return;
    lamp.position.set(x, y, 1.1);
    lamp.color.setRGB(colour[0], colour[1], colour[2]);
    lamp.userData.power = power;
    lamp.userData.fades = fades;
    lamp.intensity = power;
  }
  /** A wave of sound that all can see: a ring round (x, y) that begins `size` metres across and widens fast. `colour` as [r, g, b]. */
  boom(x, y, colour, size = 1) {
    const set = this.chimes;
    if (!set || set.live.length >= set.most) return;
    set.live.push({ kind: 1, x, y, z: 0.14, vx: 0, vy: 0, size, grow: 13 + 5 * Math.random(), life: 0, span: 0.55, alpha: 1, colour, wave: 0, swing: 0, phase: 0, pull: 0, drag: 0 });
  }
  /**
   * A block has become sound at (x, y). `colour` is the beam's that did it, `stuff` the block's own, as [r, g, b];
   * `much` (0 to 1) is how much of it is shown: where blocks go by the dozen, each gets less.
   */
  sing(x, y, colour, stuff, much = 1) {
    const set = this.chimes;
    if (!set) return;
    const rnd = Math.random, room = set.most - set.live.length, dot = Math.max(0.06, 4.6 / this.view.s);
    const grains = Math.min(room, Math.round(3 + 11 * much));
    for (let i = 0; i < grains; i++) {
      const way = rnd() * Math.PI * 2, speed = 0.8 + 3.2 * rnd(), mixed = rnd() < 0.5;
      set.live.push({
        kind: 0, x: x + (rnd() - 0.5) * BLOCK, y: y + (rnd() - 0.5) * BLOCK, z: (rnd() - 0.5) * BLOCK,
        vx: Math.cos(way) * speed, vy: Math.sin(way) * speed + 0.6, size: dot * (0.7 + 0.9 * rnd()), grow: -dot * 0.4, life: 0, span: 0.6 + 0.8 * rnd(), alpha: 1,
        colour: mixed ? stuff : colour, wave: 9 + 9 * rnd(), swing: 0.35 + 0.5 * rnd(), phase: rnd() * 6.3, pull: -0.3, drag: 1.6,
      });
    }
    if (room > grains + 2 && rnd() < 0.25 + 0.75 * much) set.live.push({ kind: 1, x, y, z: 0.12, vx: 0, vy: 0, size: BLOCK * 1.1, grow: 4.2 + 2.6 * rnd(), life: 0, span: 0.45 + 0.22 * rnd(), alpha: 1, colour, wave: 0, swing: 0, phase: 0, pull: 0, drag: 0 });
    if (room > grains + 3 && rnd() < 0.12 + 0.5 * much)
      set.live.push({
        kind: rnd() < 0.5 ? 2 : 3, x, y, z: 0.16, vx: (rnd() - 0.5) * 0.8, vy: 0.9 + 0.9 * rnd(), size: Math.max(0.24, 21 / this.view.s) * (0.8 + 0.5 * rnd()), grow: 0.05, life: 0, span: 1.2 + 0.9 * rnd(), alpha: 1,
        colour: [0.6 + 0.4 * colour[0], 0.6 + 0.4 * colour[1], 0.6 + 0.4 * colour[2]], wave: 3 + 2 * rnd(), swing: 0.25, phase: rnd() * 6.3, pull: -0.25, drag: 0.5,
      });
  }
  #drawTank(dt) {
    this.tank.update(dt * this.tempo, this.tankRolls);
    const lamp = this.glint;
    if (lamp.userData.fades) lamp.intensity = lamp.userData.power *= Math.exp(-lamp.userData.fades * dt);
    // the flash is over in a tenth of a second
    this.flashAge += dt;
    const age = this.flashAge / 0.11;
    this.flash.visible = age < 1;
    if (age < 1) {
      this.flash.scale.setScalar(this.flash.userData.size * (0.55 + 0.75 * age));
      this.flash.material.opacity = 1 - age * age;
    }
    // the grains swing from side to side as they go: they are sound on its way
    const set = this.chimes, step = dt * Math.max(this.tempo, 0.35);
    const position = set.points.geometry.attributes.position, colour = set.points.geometry.attributes.aColor, look = set.points.geometry.attributes.aLook;
    let n = 0;
    for (const p of set.live) {
      p.life += step;
      if (p.life >= p.span) continue;
      const slow = Math.exp(-p.drag * step);
      p.vx *= slow;
      p.vy = p.vy * slow - p.pull * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      const speed = Math.hypot(p.vx, p.vy) || 1, swing = p.swing * Math.sin(p.phase + p.life * p.wave) * BLOCK;
      const age = p.life / p.span;
      position.setXYZ(n, p.x + (-p.vy / speed) * swing, Math.max(0.02, p.y + (p.vx / speed) * swing), p.z);
      colour.setXYZ(n, p.colour[0], p.colour[1], p.colour[2]);
      look.setXYZ(n, Math.max(0.005, p.size + p.grow * p.life), p.alpha * (1 - age) ** (p.kind === 1 ? 1.2 : 1.5) * Math.min(1, p.life * 25), p.kind);
      set.live[n++] = p;
    }
    set.live.length = n;
    set.points.geometry.setDrawRange(0, n);
    position.needsUpdate = colour.needsUpdate = look.needsUpdate = true;
  }

  /* ------------------------------------------- what glows in a light-speed shot */

  #glow() {
    const scene = this.scene;
    const lit = (extra) => ({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, ...extra });
    // Fire: discs, each a fireball seen from the side. Its rim is the front it pushes before it; inside it is hot, and whiter the hotter.
    const MOST = (this.fireMost = 420);
    const disc = new THREE.PlaneGeometry(2, 2);
    disc.setAttribute("aGlow", new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage)); // how bright, how hot, how much of a rim
    const fire = (this.fire = new THREE.InstancedMesh(
      disc,
      new THREE.ShaderMaterial(
        lit({
          vertexShader: `attribute vec3 aGlow; varying vec2 vAt; varying vec3 vGlow;
            void main() { vAt = position.xy; vGlow = aGlow; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vAt; varying vec3 vGlow;
            void main() {
              float d = length(vAt);
              if (d > 1.0) discard;
              float rim = smoothstep(0.78, 0.95, d) * (1.0 - smoothstep(0.95, 1.0, d)) * vGlow.z;
              float core = 1.0 - d * d;
              vec3 colour = mix(vec3(1.0, 0.34, 0.07), vec3(0.6, 0.77, 1.0), vGlow.y);
              gl_FragColor = vec4(colour * (0.3 + 0.4 * core + 0.9 * rim) + vec3(core * core * core) * (0.25 + 0.55 * vGlow.y), vGlow.x);
              #include <colorspace_fragment>
            }`,
        }),
      ),
      MOST,
    ));
    fire.count = 0;
    fire.frustumCulled = false;
    fire.renderOrder = 7;
    // The light of the moment the sling let go: a thin ring that grows at the speed of light, and is as thin however large it has grown.
    const ring = (this.ring = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial(
        lit({
          uniforms: { uGlow: { value: 0 }, uThin: { value: 0.01 } },
          vertexShader: `varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vAt; uniform float uGlow; uniform float uThin;
            void main() {
              float off = abs(length(vAt) - (1.0 - uThin)) / uThin;
              if (off > 1.0) discard;
              gl_FragColor = vec4(1.0, 0.95, 0.8, (1.0 - off * off) * uGlow);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    ));
    ring.visible = false;
    ring.renderOrder = 6;
    // A second one, for the light of the moment the toy arrived.
    const ring2 = new THREE.Mesh(ring.geometry, ring.material.clone());
    ring2.visible = false;
    ring2.renderOrder = 6;
    this.rings = [ring, ring2];
    // What a fast toy leaves in the air behind it: a streak from the sling to where it is, brightest at its head.
    const streak = new THREE.PlaneGeometry(1, 1);
    streak.translate(0.5, 0, 0);
    const trail = (this.trail = new THREE.Mesh(
      streak,
      new THREE.ShaderMaterial(
        lit({
          uniforms: { uGlow: { value: 0 }, uHot: { value: 0 } },
          vertexShader: `varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vAt; uniform float uGlow; uniform float uHot;
            void main() {
              float across = 1.0 - abs(vAt.y - 0.5) * 2.0;
              float a = across * mix(0.55, 1.0, smoothstep(0.6, 1.0, vAt.x)) * smoothstep(0.0, 0.02, vAt.x);
              vec3 colour = mix(vec3(1.0, 0.42, 0.1), vec3(0.66, 0.8, 1.0), uHot) + vec3(across * across * 0.8);
              gl_FragColor = vec4(colour, a * uGlow);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    ));
    trail.visible = false;
    trail.renderOrder = 6;
    // And the toy's own shine.
    const halo = (this.halo = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial(
        lit({
          uniforms: { uGlow: { value: 0 }, uHot: { value: 0 } },
          vertexShader: `varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vAt; uniform float uGlow; uniform float uHot;
            void main() {
              float d = length(vAt);
              if (d > 1.0) discard;
              float a = pow(1.0 - d, 2.2);
              gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.16), vec3(0.76, 0.86, 1.0), uHot) + vec3(a * 0.5), a * uGlow);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    ));
    halo.visible = false;
    halo.renderOrder = 8;
    // Lightning: kinked lines of light, each a strip of a few straight pieces. They are drawn anew every few pictures,
    // each time with other kinks, and that is what makes them flicker.
    const BOLTS = (this.boltMost = 40), LINKS = (this.boltLinks = 8), pieces = BOLTS * LINKS;
    const kinked = new THREE.BufferGeometry();
    kinked.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pieces * 12), 3).setUsage(THREE.DynamicDrawUsage));
    kinked.setAttribute("aLine", new THREE.BufferAttribute(new Float32Array(pieces * 8), 2).setUsage(THREE.DynamicDrawUsage)); // across it (-1 to 1), and how bright
    const corners = new Uint16Array(pieces * 6);
    for (let q = 0; q < pieces; q++) corners.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3], q * 6);
    kinked.setIndex(new THREE.BufferAttribute(corners, 1));
    const bolts = (this.bolts = new THREE.Mesh(
      kinked,
      new THREE.ShaderMaterial(
        lit({
          side: THREE.DoubleSide,
          vertexShader: `attribute vec2 aLine; varying vec2 vLine; void main() { vLine = aLine; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vLine;
            void main() {
              float a = 1.0 - abs(vLine.x);
              gl_FragColor = vec4(mix(vec3(0.3, 0.52, 1.0), vec3(1.0), a * a), a * vLine.y);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    ));
    bolts.visible = false;
    bolts.frustumCulled = false;
    bolts.renderOrder = 9;
    scene.add(fire, ring, ring2, trail, halo, bolts);
    this.#burn();
  }

  /**
   * What a light-speed shot leaves on the paper: a burn on the sheet behind, round where it arrived, and one on the
   * floor under it. Both are the same blot, drawn once: black in the middle, brown and ragged towards its edge.
   */
  #burn() {
    const size = 384, half = size / 2, canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d"), random = dice(41);
    const blot = (x, y, r, dark, stops) => {
      const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
      for (const [at, colour, part] of stops) fill.addColorStop(at, `rgba(${colour}, ${dark * part})`);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const soot = [[0, "86, 54, 28", 1], [0.6, "96, 62, 32", 0.6], [1, "120, 84, 44", 0]], char = [[0, "8, 6, 6", 1], [0.55, "20, 13, 10", 0.9], [1, "52, 32, 18", 0]];
    // what the heat browned, ragged at its edge: many small blots round a large one
    blot(half, half, size * 0.4, 0.5, soot);
    for (let i = 0; i < 90; i++) {
      const angle = random() * Math.PI * 2, far = size * (0.2 + 0.2 * random());
      blot(half + Math.cos(angle) * far, half + Math.sin(angle) * far, size * (0.03 + 0.07 * random()), 0.34, soot);
    }
    // rays of soot, thrown outwards
    ctx.lineCap = "round";
    for (let i = 0; i < 44; i++) {
      const angle = random() * Math.PI * 2, from = size * (0.1 + 0.1 * random()), to = size * (0.3 + 0.18 * random());
      ctx.strokeStyle = `rgba(30, 19, 12, ${0.1 + 0.16 * random()})`;
      ctx.lineWidth = 1.5 + 5 * random();
      ctx.beginPath();
      ctx.moveTo(half + Math.cos(angle) * from, half + Math.sin(angle) * from);
      ctx.lineTo(half + Math.cos(angle) * to, half + Math.sin(angle) * to);
      ctx.stroke();
    }
    // and what it charred, in the middle
    blot(half, half, size * 0.27, 0.96, char);
    for (let i = 0; i < 26; i++) {
      const angle = random() * Math.PI * 2, far = size * (0.1 + 0.12 * random());
      blot(half + Math.cos(angle) * far, half + Math.sin(angle) * far, size * (0.04 + 0.06 * random()), 0.7, char);
    }
    const map = sheetOf(canvas);
    const make = (geometry, picture) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
      mesh.visible = false;
      mesh.renderOrder = 1;
      this.scene.add(mesh);
      return mesh;
    };
    // On the floor it is the lower half of the blot, lying from the sheet's foot towards whoever looks.
    const lying = new THREE.PlaneGeometry(2, 1), lower = map.clone();
    lying.translate(0, -0.5, 0);
    lower.repeat.set(1, 0.5);
    lower.needsUpdate = true;
    this.burnt = { sheet: make(new THREE.PlaneGeometry(2, 2), map), floor: make(lying, lower) };
    this.burnt.floor.rotation.x = -Math.PI / 2;
  }
  /** Burns the paper round (x, y): `reach` metres to every side, and as dark as `amount` (0 to 1, 0 takes the burn away). */
  scorch(x, y, reach, amount) {
    const { sheet, floor } = this.burnt;
    sheet.visible = floor.visible = amount > 0.004;
    if (!sheet.visible) return;
    // on the sheet behind it stands round where the fire was; on the floor it lies under that, a little less far than it is wide
    sheet.position.set(x, y, BACK + 0.003);
    sheet.scale.set(reach, reach, 1);
    floor.position.set(x, 0.004, BACK + 0.01);
    floor.scale.set(reach, Math.max(0.3, Math.min(reach - Math.min(y, reach), 5)), 1);
    sheet.material.opacity = amount;
    floor.material.opacity = amount;
  }

  /**
   * Lightning. Each of `lines` is [x0, y0, x1, y1, how wide in metres, how bright, how far it strays (as a part of its
   * length)]. A line may fork: a shorter, fainter one leaves it on the way. Every call draws all of them anew.
   */
  showBolts(lines) {
    const mesh = this.bolts, most = this.boltMost, L = this.boltLinks;
    mesh.visible = lines.length > 0;
    if (!mesh.visible) return;
    const position = mesh.geometry.attributes.position, line = mesh.geometry.attributes.aLine, p = position.array, a = line.array;
    const least = 1.7 / this.view.s, rnd = Math.random; // no thinner than a pixel and a half
    const todo = lines.slice(0, most);
    let v = 0;
    for (let b = 0; b < todo.length; b++) {
      const [x0, y0, x1, y1, width, bright, stray = 0.16] = todo[b];
      const dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy) || 1e-6, nx = -dy / length, ny = dx / length;
      const half = Math.max(width, least) / 2, fork = todo.length < most && length > 0.3 && rnd() < 0.45 ? 2 + Math.floor(rnd() * (L - 3)) : 0;
      let ax = x0, ay = y0;
      for (let k = 1; k <= L; k++) {
        const u = k / L, aside = k === L ? 0 : (rnd() - 0.5) * 2 * stray * length * (0.35 + 0.65 * Math.sin(Math.PI * u));
        const bx = x0 + dx * u + nx * aside, by = y0 + dy * u + ny * aside;
        const ga = bright * (1 - 0.4 * (u - 1 / L)), gb = bright * (1 - 0.4 * u), i = v * 3, j = v * 2;
        p[i] = ax + nx * half; p[i + 1] = ay + ny * half; p[i + 2] = 0.34;
        p[i + 3] = ax - nx * half; p[i + 4] = ay - ny * half; p[i + 5] = 0.34;
        p[i + 6] = bx + nx * half; p[i + 7] = by + ny * half; p[i + 8] = 0.34;
        p[i + 9] = bx - nx * half; p[i + 10] = by - ny * half; p[i + 11] = 0.34;
        a[j] = 1; a[j + 1] = ga; a[j + 2] = -1; a[j + 3] = ga; a[j + 4] = 1; a[j + 5] = gb; a[j + 6] = -1; a[j + 7] = gb;
        v += 4;
        if (k === fork) {
          const turn = Math.atan2(dy, dx) + (rnd() < 0.5 ? -1 : 1) * (0.35 + 0.5 * rnd()), far = length * (1 - u) * (0.4 + 0.4 * rnd());
          todo.push([bx, by, bx + Math.cos(turn) * far, by + Math.sin(turn) * far, width * 0.7, bright * 0.6, stray]);
        }
        ax = bx;
        ay = by;
      }
    }
    mesh.geometry.setDrawRange(0, (v / 4) * 6);
    position.needsUpdate = line.needsUpdate = true;
  }

  /**
   * How dark the hall is, from 0 (the lamps are on) to 1: the paper turns the blue of a night sky, the lamps go
   * down to a glimmer, and what is drawn on the sheet fades. What glows shows on that as it never would on white.
   */
  night(amount) {
    const d = clamp(amount, 0, 1);
    if (d === this.dark) return;
    this.dark = d;
    this.scene.background.set(PAPER).lerp(NIGHT, d);
    this.paper.color.set(SHEET).lerp(NIGHT_PAPER, d);
    this.sky.intensity = lerp(0.42, 0.12, d);
    this.sun.intensity = lerp(3.0, 0.32, d);
    this.scene.environmentIntensity = lerp(0.62, 0.1, d);
    for (const strip of this.ruler.children) strip.material.opacity = 1 - 0.65 * d;
    this.plan.material.opacity = 1 - 0.65 * d;
  }
  /**
   * The fireballs: `discs` holds x, y, the radius in metres, how bright (0 to 1), how hot (0: red, 1: blue-white) and how
   * much of a rim it has (1 for one that stands alone, less for one of a row that has grown together) for each of `count`.
   */
  showFire(discs, count) {
    const fire = this.fire, n = Math.min(count, this.fireMost), m = fire.instanceMatrix.array, glow = fire.geometry.attributes.aGlow;
    for (let i = 0; i < n; i++) {
      const k = i * 16, d = i * 6, r = discs[d + 2];
      m.fill(0, k, k + 16);
      m[k] = m[k + 5] = r;
      m[k + 10] = m[k + 15] = 1;
      m[k + 12] = discs[d];
      m[k + 13] = discs[d + 1];
      m[k + 14] = 0.32;
      glow.setXYZ(i, discs[d + 3], discs[d + 4], discs[d + 5]);
    }
    fire.count = n;
    fire.instanceMatrix.needsUpdate = glow.needsUpdate = true;
  }
  /** A ring of light round (x, y): its radius in metres, and how bright (0 hides it). There are two: `which` is 0 or 1. */
  showRing(x, y, radius, bright, which = 0) {
    const ring = this.rings[which];
    ring.visible = bright > 0.004 && radius > 0;
    if (!ring.visible) return;
    ring.position.set(x, y, 0.3);
    ring.scale.setScalar(radius);
    ring.material.uniforms.uGlow.value = bright;
    ring.material.uniforms.uThin.value = clamp(Math.max(2.2 / this.view.s, 0.03) / radius, 1e-5, 0.5); // a couple of pixels wide
  }
  /** The streak a toy leaves in the air, from one place to another: how wide in metres, how bright, how hot. */
  showTrail(x0, y0, x1, y1, width, bright, hot) {
    const trail = this.trail, length = Math.hypot(x1 - x0, y1 - y0);
    trail.visible = bright > 0.004 && length > 0.01;
    if (!trail.visible) return;
    trail.position.set(x0, y0, 0.31);
    trail.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    trail.scale.set(length, width, 1);
    trail.material.uniforms.uGlow.value = bright;
    trail.material.uniforms.uHot.value = hot;
  }
  /** The toy's shine round (x, y): how far it reaches in metres, how bright, how hot. */
  showHalo(x, y, reach, bright, hot) {
    const halo = this.halo;
    halo.visible = bright > 0.004;
    if (!halo.visible) return;
    halo.position.set(x, y, 0.33);
    halo.scale.setScalar(reach);
    halo.material.uniforms.uGlow.value = bright;
    halo.material.uniforms.uHot.value = hot;
  }
  /** Nothing glows any more. */
  clearGlow() {
    this.fire.count = 0;
    this.rings[0].visible = this.rings[1].visible = this.trail.visible = this.halo.visible = this.bolts.visible = false;
    this.glowToy(0);
    this.heatBlocks(null);
  }

  /* ------------------------------------------------------- the throw's path */

  #path() {
    const DASHES = 40;
    const dash = new THREE.PlaneGeometry(1, 1);
    this.path = new THREE.InstancedMesh(dash, new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), DASHES);
    this.path.count = 0;
    this.path.frustumCulled = false;
    this.path.renderOrder = 4;
    this.scene.add(this.path);
  }
  /** Draws where a throw would go, in pen strokes that get shorter the further ahead they are. `points` are [x, y]; null rubs it out. */
  showPath(points) {
    if (!points || points.length < 2) {
      this.path.count = 0;
      return;
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1);
    const thick = clamp(3.2 / this.view.s, 0.018, 0.6); // a pen stroke about three pixels wide, whatever the zoom
    let n = 0;
    for (let i = 1; i < points.length - 1 && n < this.path.instanceMatrix.count; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const far = i / points.length;
      at.set((ax + bx) / 2, (ay + by) / 2, 0.02);
      q.setFromAxisAngle(axis, Math.atan2(by - ay, bx - ax));
      size.set(Math.hypot(bx - ax, by - ay) * (0.62 - 0.3 * far), thick * (1 - 0.45 * far), 1);
      this.path.setMatrixAt(n++, m.compose(at, q, size));
    }
    this.path.count = n;
    this.path.instanceMatrix.needsUpdate = true;
  }

  /* ------------------------------------------------------------ the camera */

  /** Fits the picture to the canvas's size on the page. */
  resize() {
    const box = this.canvas.getBoundingClientRect();
    const width = Math.max(2, Math.round(box.width)), height = Math.max(2, Math.round(box.height));
    const density = Math.min(window.devicePixelRatio || 1, this.lightweight ? 1.75 : 2);
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
  /** How much of each edge of the picture is covered by something else, in pixels. What matters is shown beside it. */
  setInsets(insets) {
    Object.assign(this.insets, insets);
  }
  /**
   * Looks at a part of the stage: the rectangle from (x0, y0) to (x1, y1), as large as fits beside what
   * covers the picture. `snap` goes there at once, without travelling. `closest` is the most pixels a metre may get.
   */
  look({ x0, x1, y0, y1 }, { snap = false, closest = 380 } = {}) {
    const { top, right, bottom, left } = this.insets;
    const wide = Math.max(60, this.width - left - right), high = Math.max(60, this.height - top - bottom);
    const s = Math.min(closest, wide / Math.max(0.1, x1 - x0), high / Math.max(0.1, y1 - y0));
    // Where the picture is taller than what it shows (a phone held upright), the floor lies lower than
    // the middle: what flies needs the room above, and nothing happens under the floor.
    const spare = Math.max(0, high / s - (y1 - y0));
    this.goal = { s, cx: (x0 + x1) / 2 - (left - right) / 2 / s, cy: (y0 + y1) / 2 + (top - bottom) / 2 / s + spare * 0.17 };
    if (snap) this.view = { ...this.goal };
  }
  /** Lets the picture tremble: `amount` in metres. */
  jolt(amount) {
    if (!this.reduced) this.shake = Math.min(0.35, Math.max(this.shake, amount));
  }

  #aim(dt, pace) {
    const k = 1 - Math.exp(-dt * pace);
    const v = this.view, g = this.goal;
    v.cx += (g.cx - v.cx) * k;
    v.cy += (g.cy - v.cy) * k;
    v.s *= Math.exp(Math.log(g.s / v.s) * k); // zooming is a matter of ratios
    this.shake *= Math.exp(-dt * 7);
    const sx = this.shake * Math.sin(this.clock * 61), sy = this.shake * Math.cos(this.clock * 53);
    const camera = this.camera;
    // The camera looks straight at the sheet, so that what is level stays level and what is upright stays
    // upright; but it stands to the left of what it shows and above it, and its picture is taken from the
    // side of its view (as a view camera's is, with the lens shifted). So every block shows its top and
    // its near side as well as its face.
    const distance = this.height / v.s / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const aside = distance * Math.tan(this.turn), above = distance * Math.tan(this.lift);
    camera.position.set(v.cx + sx - aside, v.cy + sy + above, distance);
    camera.rotation.set(0, 0, 0);
    camera.setViewOffset(this.width, this.height, aside * v.s, above * v.s, this.width, this.height);
    camera.near = Math.max(0.3, distance * 0.3);
    camera.far = distance * 2.5 + 120;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // The light comes from the upper left and from the front, so shadows fall to the right, onto the floor and the sheet behind.
    // Its shadow covers what the camera sees and a little more.
    const halfWide = this.width / v.s / 2 + 2.5, halfHigh = this.height / v.s / 2 + 2.5;
    const sun = this.sun, reach = Math.max(halfWide, halfHigh);
    sun.target.position.set(v.cx, Math.max(0, v.cy), 0);
    sun.position.set(v.cx - 0.42 * 60, Math.max(0, v.cy) + 0.72 * 60, 0.55 * 60);
    const shade = sun.shadow.camera;
    shade.left = -reach;
    shade.right = reach;
    shade.top = reach;
    shade.bottom = -reach;
    shade.near = 5;
    shade.far = 140;
    shade.updateProjectionMatrix();
    const pixels = (this.height * this.renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    for (const set of [this.puffs, this.sparks]) set.points.material.uniforms.uPixels.value = pixels;
    if (this.chimes) this.chimes.points.material.uniforms.uPixels.value = pixels;
  }

  /** The point of the blocks' plane under a place on the page (from clientX, clientY). */
  toWorld(clientX, clientY) {
    const box = this.canvas.getBoundingClientRect();
    const ray = new THREE.Vector3(((clientX - box.left) / box.width) * 2 - 1, -(((clientY - box.top) / box.height) * 2 - 1), 0.5).unproject(this.camera).sub(this.camera.position);
    const t = -this.camera.position.z / ray.z;
    return { x: this.camera.position.x + ray.x * t, y: this.camera.position.y + ray.y * t };
  }
  /** Where a point of the stage is on the page, in pixels from the canvas's top left. */
  toScreen(x, y, z = 0) {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height };
  }
  /** How many pixels a metre is, where the picture is now. */
  get scale() {
    return this.view.s;
  }

  /** Draws one picture. `pace` is how quickly the camera follows what it was told to look at. */
  frame(dt, pace = 3.2) {
    this.clock += dt;
    this.#aim(dt, pace);
    this.#drawSling(dt * this.tempo);
    this.#drawDust(dt * this.tempo);
    if (this.armed) this.#drawTank(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

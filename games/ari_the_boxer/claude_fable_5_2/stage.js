// Ari the Boxer — the picture.
//
// A boxing ring his size, at night: blue canvas, three ropes, a red corner and
// a blue one, lamps overhead and a hall that is dark but for the lights of
// whoever is watching. Ari stands in it with his back to us, which is how the
// camera always sees him, a little from above, as someone grown-up would who
// stands behind him. In front of him a lift holds up whatever he is boxing,
// tipped towards him so that it can be seen.
//
// Drawn with three.js (lib/three.bundle.js). Nothing here decides anything:
// the rules are in sim.js, and this file shows what the game tells it to.
import * as THREE from "./lib/three.bundle.js?v=1";
import { TAU, BRIGHTEST, clamp, lerp, smooth, dice, painted, grain, glow, Spring } from "./make.js?v=2";
import { Ari } from "./ari.js?v=2";
import { Fx, Cloud } from "./fx.js?v=2";
import { Energy, TINT } from "./energy.js?v=1";
import { scrap } from "./toykit.js?v=2";

export { THREE };

// What any surface gives off is cut off at BRIGHTEST (see make.js), and what is not a number at all is black.
THREE.ShaderChunk.opaque_fragment += `
gl_FragColor.rgb = min( vec3( ${BRIGHTEST.toFixed(1)} ), mix( vec3( 0.0 ), gl_FragColor.rgb, greaterThanEqual( gl_FragColor.rgb, vec3( 0.0 ) ) ) );
`;

/** Where things are, in metres. Ari stands at the origin and faces -z. */
export const PLACE = {
  /** The middle of the lift that holds the toy. */
  lift: [0, 0, -0.92],
  /** Half the ring, from its middle to the ropes. */
  ring: 1.75,
  /** The middle of the ring. */
  centre: [0, 0, -0.55],
};

const NIGHT = 0x060818;
/** The colour of what a blow lights up. */
const WARM = 0xffc27a;
const CANVAS_BLUE = "#1c47a6";

/* ------------------------------------------------------------------ the ring */

/** The canvas of the ring: blue cloth, a pale ring and a star printed in its middle, worn where feet have been. */
function canvasPicture() {
  return painted(THREE, 1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = CANVAS_BLUE;
    ctx.fillRect(0, 0, w, h);
    const rnd = dice(77);
    // the weave, and the scuffs of many rounds
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * w, y = rnd() * h, l = 6 + rnd() * 40;
      ctx.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.012 + rnd() * 0.03})` : `rgba(8,16,48,${0.02 + rnd() * 0.05})`;
      ctx.lineWidth = 0.6 + rnd() * 1.6;
      ctx.beginPath();
      const a = rnd() * TAU;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = "rgba(236,242,255,0.34)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.335, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.305, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = "rgba(236,242,255,0.09)";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 0.115 : 0.29) * w, a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.restore();
    // darker towards the ropes, where the lamps do not reach
    const edge = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.74);
    edge.addColorStop(0, "rgba(4,8,30,0)");
    edge.addColorStop(1, "rgba(4,8,30,0.6)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    grain(ctx, w, h, 5, 3);
  });
}

/** A rope's twist, to lay along it. */
function ropePicture(colour) {
  return painted(THREE, 64, 16, (ctx, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 3;
    for (let x = -h; x < w + h; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.stroke();
    }
  }, { repeat: [40, 1] });
}

/** What mirrors in anything shiny: a dark hall with a bank of lamps overhead, red light from one corner and blue from the other. */
function hall() {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x05060d);
  const lamp = (colour, power, w, h, x, y, z, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(...look);
    room.add(m);
  };
  lamp(0xfff2dd, 7, 4.5, 3.2, 0, 4.4, 0.2, [0, 0, 0]);
  lamp(0xfff2dd, 6, 1.6, 3, 3.2, 2.8, 2.4, [0, 0.5, 0]);
  lamp(0xfff2dd, 5, 1.6, 3, -3.2, 2.8, 2.4, [0, 0.5, 0]);
  lamp(0xffffff, 3.5, 5, 1.2, 0, 1.8, 4.6, [0, 0.6, 0]);
  lamp(0xff3a4a, 6, 3, 2.4, -4, 1.6, -3.4, [0, 0.6, 0]);
  lamp(0x3a7bff, 6, 3, 2.4, 4, 1.6, -3.4, [0, 0.6, 0]);
  lamp(0xdde6ff, 2.5, 5, 1.4, 0, 2.6, -5, [0, 0.6, 0]);
  // the canvas, which whatever is shiny shows on its underside
  lamp(0x1c47a6, 1.1, 9, 9, 0, -0.6, 0, [0, 1, 0]);
  return room;
}

export class Stage {
  /**
   * @param canvas where to draw
   * @param quality 2 draws everything, 1 leaves out the glow of what is bright, 0 the shadows as well
   */
  constructor(canvas, { quality = 2 } = {}) {
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" }));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = quality > 0;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.quality = quality;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(NIGHT);
    scene.fog = new THREE.FogExp2(NIGHT, 0.07);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(hall(), 0.035).texture;
    scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.08, 60);
    this.view = { width: 1, height: 1, density: 1 };
    this.clock = 0;
    /** What the camera adds to where it stands: a jolt that dies away, and a push in. */
    this.jolt = new Spring(0, 320, 13);
    this.push = new Spring(0, 70, 9);
    this.shake = 0;
    /** Where on the screen the picture sits: moved by parts of the screen's width and height, and how large (1 fills it). */
    this.sit = { x: new Spring(0, 26, 9), y: new Spring(0, 26, 9), size: new Spring(1, 26, 9) };
    this.rnd = dice(4711);
    /** Less of everything that jolts and flashes, for whoever asked their device for less motion. */
    this.calm = false;
    /** What the game wants to hear about: a punch that lands, a part that comes off or hits the floor, a toy that arrives, blows up or takes off. */
    this.on = {};
    this.pending = [];
    this.power = false;

    this.#lights();
    this.#ring();
    this.#crowd();
    this.#lift();
    this.fx = new Fx(THREE, scene);
    this.fx.floor = { cx: PLACE.centre[0], cz: PLACE.centre[2], half: PLACE.ring + 0.3 };
    /** The strength a fist gathers while it is held back, where it can be seen; and which fist that is. */
    this.energy = new Energy(THREE, scene, this.fx);
    this.held = 0;

    this.ari = new Ari(THREE);
    scene.add(this.ari.group);
    /** What stands on the lift. */
    this.toy = null;
    this.v = new THREE.Vector3();
    this.d = new THREE.Vector3();
    this.#post();
  }

  /* -------------------------------------------------------------- building */

  #lights() {
    const scene = this.scene;
    scene.add(new THREE.HemisphereLight(0x7f93ff, 0x1a1230, 0.2));
    // the lamps over the ring: the one behind us lights everything we see, and it is the one that throws shadows
    const key = (this.key = new THREE.SpotLight(0xfff0dc, 36, 14, 0.62, 0.55, 1.6));
    key.position.set(1.35, 3.9, 2.5);
    key.target.position.set(0, 0.35, -0.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1.5;
    key.shadow.camera.far = 9;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.012;
    scene.add(key, key.target);
    const fill = new THREE.SpotLight(0xcfdcff, 6, 14, 0.75, 0.8, 1.6);
    fill.position.set(-2.3, 3.2, 1.9);
    fill.target.position.set(0, 0.4, -0.5);
    scene.add(fill, fill.target);
    // from the two far corners, towards us: the red corner and the blue one, which draw an edge of light round him
    const red = (this.red = new THREE.SpotLight(0xff3344, 46, 12, 0.6, 0.7, 1.4));
    red.position.set(-2.6, 2.3, -2.9);
    red.target.position.set(0, 0.7, 0);
    const blue = (this.blue = new THREE.SpotLight(0x2f7dff, 46, 12, 0.6, 0.7, 1.4));
    blue.position.set(2.6, 2.3, -2.9);
    blue.target.position.set(0, 0.7, 0);
    scene.add(red, red.target, blue, blue.target);
    // what a blow lights up for a moment (and a fist that is held back, while it is), and what a fire flickers on
    const flash = (this.flash = new THREE.PointLight(WARM, 0, 4.5, 1.8));
    flash.position.set(0, 0.7, -0.6);
    const fire = (this.fire = new THREE.PointLight(0xff7a22, 0, 3.2, 1.8));
    scene.add(flash, fire);
    // a fire's own glow, which is seen where its light is not: soft, and never still
    this.ember = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(THREE, { size: 128, stops: [[0, 0.9], [0.25, 0.42], [0.6, 0.1], [1, 0]] }), color: 0xff8a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.ember.renderOrder = 5;
    this.ember.visible = false;
    scene.add(this.ember);

    // the beams of the lamps, in the dust of the hall
    const beam = painted(THREE, 8, 128, (ctx, w, h) => {
      const fill = ctx.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, "rgba(255,255,255,0.9)");
      fill.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, h);
    });
    this.beams = [];
    for (const [colour, x, z, strength] of [[0xff5566, -2.6, -2.9, 0.085], [0x4f8dff, 2.6, -2.9, 0.085], [0xfff0dc, 0, -3.6, 0.05]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.2, 28, 1, true), new THREE.MeshBasicMaterial({ color: colour, map: beam, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      cone.geometry.translate(0, -2.6, 0);
      cone.position.set(x, 4.6, z);
      cone.lookAt(0, 0.2, -0.6);
      cone.rotateX(-Math.PI / 2);
      cone.renderOrder = 2;
      scene.add(cone);
      this.beams.push({ cone, strength });
    }
  }

  #ring() {
    const scene = this.scene, R = PLACE.ring, [cx, , cz] = PLACE.centre;
    const ring = (this.ring = new THREE.Group());
    ring.position.set(cx, 0, cz);
    scene.add(ring);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 + 0.7, R * 2 + 0.7), new THREE.MeshStandardMaterial({ map: canvasPicture(), color: 0xc9c9d2, roughness: 0.88, metalness: 0 }));
    mat.rotation.x = -Math.PI / 2;
    mat.receiveShadow = true;
    ring.add(mat);
    // what the ring stands on, and the floor of the hall around it
    const apron = new THREE.Mesh(new THREE.BoxGeometry(R * 2 + 0.7, 0.5, R * 2 + 0.7), new THREE.MeshStandardMaterial({ color: 0x0d1430, roughness: 0.9 }));
    apron.position.y = -0.251;
    ring.add(apron);
    const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x05060f, roughness: 1 }));
    hallFloor.rotation.x = -Math.PI / 2;
    hallFloor.position.y = -0.5;
    ring.add(hallFloor);

    // four posts with padded corners: red and blue at the far end, white ones behind us
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.35, metalness: 0.9, envMapIntensity: 3 });
    const pads = { red: 0xd8232f, blue: 0x1f5fe0, white: 0xe9ecf2 };
    const corners = [[-R, -R, "red"], [R, -R, "blue"], [-R, R, "white"], [R, R, "white"]];
    for (const [x, z, colour] of corners) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.02, 16), steel);
      post.position.set(x, 0.51, z);
      post.castShadow = true;
      ring.add(post);
      const pad = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.19, 0.64, 0.19, 4, 0.05), new THREE.MeshStandardMaterial({ color: pads[colour], roughness: 0.55 }));
      pad.position.set(x - Math.sign(x) * 0.075, 0.58, z - Math.sign(z) * 0.075);
      pad.rotation.y = Math.PI / 4;
      pad.castShadow = true;
      ring.add(pad);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), steel);
      cap.position.set(x, 1.03, z);
      ring.add(cap);
    }
    // three ropes a side, each hanging a little, tied to each other half-way
    const ropes = [[0.86, "#d8232f"], [0.6, "#eef1f6"], [0.34, "#1f5fe0"]];
    for (const [height, colour] of ropes) {
      const material = new THREE.MeshStandardMaterial({ map: ropePicture(colour), roughness: 0.7 });
      for (let side = 0; side < 4; side++) {
        const a = corners[[0, 1, 3, 2][side]], b = corners[[1, 3, 2, 0][side]];
        const points = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          points.push(new THREE.Vector3(lerp(a[0], b[0], t), height - 0.03 * Math.sin(t * Math.PI), lerp(a[1], b[1], t)));
        }
        const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.017, 8), material);
        rope.castShadow = true;
        ring.add(rope);
      }
    }
    const tie = new THREE.MeshStandardMaterial({ color: 0xe9ecf2, roughness: 0.8 });
    for (let side = 0; side < 4; side++)
      for (const t of [0.33, 0.67]) {
        const a = corners[[0, 1, 3, 2][side]], b = corners[[1, 3, 2, 0][side]];
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.012), tie);
        strap.position.set(lerp(a[0], b[0], t), 0.59, lerp(a[1], b[1], t));
        strap.rotation.y = side % 2 ? Math.PI / 2 : 0;
        ring.add(strap);
      }
  }

  /** Whoever is watching: lights in the dark, in rows that rise towards the back, out of focus. Now and then a camera flashes. */
  #crowd() {
    const rnd = dice(2024), count = 300;
    const crowd = (this.crowd = new Cloud(THREE, count + 60, glow(THREE, { size: 64, stops: [[0, 0.9], [0.55, 0.6], [0.8, 0.14], [1, 0]] }), true));
    crowd.points.renderOrder = 1;
    crowd.material.fog = false;
    this.seats = [];
    const tints = [[1, 0.8, 0.55], [0.6, 0.75, 1], [1, 0.92, 0.85], [1, 0.45, 0.55], [0.55, 0.65, 1], [1, 0.7, 0.3]];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(rnd() * 8), around = (rnd() - 0.5) * 2.9 - Math.PI / 2, far = 4.6 + row * 0.9 + rnd() * 0.5;
      const x = Math.cos(around) * far * 1.2, y = 0.35 + row * 0.5 + rnd() * 0.3, z = Math.sin(around) * far + PLACE.centre[2];
      const tint = tints[Math.floor(rnd() * tints.length)], bright = 0.12 + rnd() ** 2 * 0.75, size = 0.16 + rnd() * 0.3;
      const colour = [tint[0] * bright, tint[1] * bright, tint[2] * bright, 0.85];
      crowd.add(x, y, z, 0, 0, 0, 1e9, size, size, colour, colour);
      this.seats.push([x, y, z]);
    }
    crowd.update(0);
    crowd.next = count; // the places after these are for the flashes of cameras
    this.flashAt = count;
    this.scene.add(crowd.points);
    /** How excited they are, from 0 to 1: it shows in how many cameras flash. */
    this.cheer = 0;
  }

  /** The lift: a round foot, a piston, and a plate that tips whatever stands on it towards Ari. */
  #lift() {
    const group = (this.lift = new THREE.Group());
    group.position.fromArray(PLACE.lift);
    this.scene.add(group);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d27, roughness: 0.5, metalness: 0.7 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xc8d0dc, roughness: 0.18, metalness: 1, envMapIntensity: 3.5 });
    const stripes = painted(THREE, 256, 32, (ctx, w, h) => {
      ctx.fillStyle = "#f2c315";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#15161c";
      for (let x = -h; x < w + h; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + 16, h);
        ctx.lineTo(x + 16 + h, 0);
        ctx.lineTo(x + h, 0);
        ctx.fill();
      }
    }, { repeat: [3, 1] });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.09, 40), [new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6, metalness: 0.2 }), dark, dark]);
    foot.position.y = 0.045;
    foot.castShadow = foot.receiveShadow = true;
    group.add(foot);
    this.piston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 20), chrome);
    this.piston.castShadow = true;
    group.add(this.piston);
    const sleeve = (this.sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 20), dark));
    sleeve.castShadow = true;
    group.add(sleeve);
    // the plate, and under it the joint it tips on
    this.plate = new THREE.Group();
    group.add(this.plate);
    const top = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.92, 0.035, 1.04, 3, 0.015), dark);
    top.castShadow = top.receiveShadow = true;
    this.plate.add(top);
    const rubber = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.84, 0.012, 0.96, 2, 0.005), new THREE.MeshStandardMaterial({ color: 0x2a2d38, roughness: 0.95 }));
    rubber.position.y = 0.02;
    rubber.receiveShadow = true;
    this.plate.add(rubber);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.03), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 }));
    rim.position.set(0, -0.004, 0.52);
    this.plate.add(rim);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), chrome);
    joint.position.y = -0.07;
    this.plate.add(joint);
    // what is left on the plate when something has blown up on it
    this.burn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: glow(THREE, { stops: [[0, 0.95], [0.4, 0.7], [1, 0]] }), color: 0x050505, transparent: true, opacity: 0, depthWrite: false }));
    this.burn.rotation.x = -Math.PI / 2;
    this.burn.position.y = 0.028;
    this.burn.renderOrder = 3;
    this.plate.add(this.burn);
    /** Where the toy stands: on the plate. */
    this.seat = new THREE.Group();
    this.seat.position.y = 0.026;
    this.plate.add(this.seat);
    this.liftHeight = new Spring(0.3, 60, 12);
    this.liftTilt = new Spring(0, 60, 12);
    this.#setLift(0);
  }

  #setLift(dt) {
    const h = this.liftHeight.step(dt), tilt = this.liftTilt.step(dt);
    this.plate.position.y = h;
    this.plate.rotation.x = tilt;
    this.piston.scale.y = Math.max(0.05, h - 0.05);
    this.piston.position.y = (h - 0.05) / 2 + 0.03;
    const tall = clamp(h - 0.14, 0.01, 0.16);
    this.sleeve.scale.y = tall / 0.16;
    this.sleeve.position.y = 0.09 + tall / 2;
  }

  /** What is bright glows: the picture is drawn into a buffer first, and the glow added from there. Left out where the device cannot. */
  #post() {
    this.composer = null;
    this.energy.plain(true);
    if (this.quality < 2) return;
    try {
      const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      const composer = new THREE.EffectComposer(this.renderer, target);
      composer.addPass(new THREE.RenderPass(this.scene, this.camera));
      this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.45, 2.6);
      composer.addPass(this.bloom);
      composer.addPass(new THREE.OutputPass());
      this.composer = composer;
      this.energy.plain(false);
    } catch {
      this.composer = null;
    }
  }

  /** Draws less, for a device that cannot keep up: first without the glow, then without shadows. */
  simpler() {
    if (this.quality <= 0) return false;
    this.quality--;
    if (this.quality < 2) (this.composer = null), this.energy.plain(true);
    if (this.quality < 1) {
      this.renderer.shadowMap.enabled = false;
      this.key.castShadow = false;
      this.scene.traverse((o) => o.material && (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)));
    }
    return true;
  }

  /* ------------------------------------------------------------- the lift */

  /** Puts a toy on the lift (or takes it off, with nothing), and sets the lift for it. */
  place(toy) {
    if (this.toy) {
      this.seat.remove(this.toy.group);
      scrap(this.toy.group);
    }
    this.toy = toy;
    this.launch = null;
    if (!toy) return;
    toy.group.position.set(0, 0, toy.stand.forward ?? 0);
    this.seat.add(toy.group);
    this.raise(toy.stand.height, toy.stand.tilt);
  }

  /** How high the lift holds its plate, in metres, and how far it tips it towards Ari, in radians. */
  raise(height, tilt = 0) {
    this.liftHeight.target = height;
    this.liftTilt.target = tilt;
  }

  /** A new toy arrives: it drops onto the plate from above. What lay about from the last one is swept away. */
  enter(toy) {
    this.fx.sweep();
    this.pending.length = 0; // a fist on its way to what stood here has nothing to land on
    if (this.energy.flying) this.energy.spent();
    this.place(toy);
    this.burnFade = true;
    toy.falling = { y: 2.6, v: -1 };
    toy.group.position.y = toy.falling.y;
  }

  /* ----------------------------------------------------------- the boxing */

  /**
   * A fist is held back for a power punch and has gathered this much strength (0 to 1): it glows with it. Said
   * again with every picture while it is held.
   */
  hold(side, gathered) {
    this.held = side < 0 ? -1 : 1;
    this.ari.hold(this.held, gathered);
    this.energy.hold(gathered);
  }

  /** The fist that was held back is lowered again, without a punch. */
  lower() {
    if (!this.energy.holding) return;
    this.ari.lower();
    this.energy.spent();
  }

  /**
   * Ari throws a punch at the toy: `side` is -1 for his left fist, 1 for his
   * right. It lands a moment later, and the toy shows it. `power` is 1 for a
   * punch like any other. With `air` he boxes the air in front of the toy
   * (the bell has not rung). `wound` is how much strength the fist had
   * gathered while it was held back (0 for a plain punch). `then` is called
   * when the punch has landed.
   */
  strike(side, power = 1, { air = false, then = null, wound = 0 } = {}) {
    const toy = this.toy, point = new THREE.Vector3(), there = !air && toy && !toy.gone && !toy.falling;
    if (there) toy.aim(side, point);
    else point.set(side * 0.17, 0.62 + this.rnd() * 0.06, -0.3); // nothing to hit: he boxes the air
    if (wound) {
      // what the fist has gathered goes with it
      this.held = side < 0 ? -1 : 1;
      this.energy.hold(wound);
      this.energy.let();
    }
    const wait = this.ari.punch(side, point, power, wound);
    this.pending.push({ side, power, point, wait, toy: there ? toy : null, then, wound });
  }

  #land(punch) {
    const toy = punch.toy, fx = this.fx, p = punch.point, w = punch.wound ?? 0, gold = [TINT.rim[0] * 1.15, TINT.rim[1] * 1.15, TINT.rim[2] * 1.15];
    if (w) this.energy.spent();
    if (!toy || toy !== this.toy || toy.gone || toy.falling) {
      // nothing there: what the fist had gathered goes off in the air
      if (w) {
        fx.ring(p, 0.08, 0.5 + 0.5 * w, 0.24, gold, false);
        fx.sparks(p, [0, 0.4, -1], Math.round(6 + 14 * w), 1 + 0.5 * w, gold, TINT.out);
        this.rattle(0.1 + 0.15 * w);
        this.on.whiff?.({ side: punch.side, wound: w });
      }
      return punch.then?.();
    }
    const wrist = this.ari.arms[punch.side < 0 ? 0 : 1].wrist, dir = this.d.copy(p).sub(wrist).normalize();
    if (!(dir.lengthSq() > 0.5)) dir.set(0, 0, -1);
    toy.hit(p, dir, punch.power * (1 + 1.5 * w), punch.side);
    const strong = punch.power > 1.2, back = [-dir.x * 0.6, 0.7, -dir.z * 0.6];
    fx.pow(p, (strong ? 0.52 : 0.34) + 0.18 * w, strong ? [1, 0.62, 0.22] : [1, 0.92, 0.6]);
    if (toy.sound === "rubber") fx.flakes(p, 0xf3f1ea, Math.round(2 + 8 * w), 0.8 + 0.5 * w);
    else {
      fx.sparks(p, back, Math.round(4 + toy.stage * 2 + (strong ? 8 : 0) + 14 * w), 0.8 + 0.25 * punch.power + 0.6 * w);
      fx.flakes(p, toy.colours[Math.floor(this.rnd() * toy.colours.length)], Math.round(2 + (strong ? 3 : 0) + 12 * w), 1 + 0.5 * w);
    }
    if (strong) fx.ring(p, 0.1, 0.9, 0.22, [1, 0.6, 0.2], false);
    if (w) {
      // a power punch: what the fist had gathered goes off where it lands
      fx.sparks(p, back, Math.round(8 + 22 * w), 1.2 + 0.9 * w, gold, TINT.out);
      fx.ring(p, 0.1, 0.5 + 0.5 * w, 0.24, [gold[0] * 0.7, gold[1] * 0.7, gold[2] * 0.7], false);
      if (w > 0.45) fx.ring(this.v.set(p.x, 0.02, p.z + 0.25), 0.3, 1.3 + 1.1 * w, 0.42, [gold[0] * 0.4, gold[1] * 0.4, gold[2] * 0.4], true);
      this.cheer = Math.max(this.cheer, 0.2 + 0.5 * w);
    }
    this.flash.color.set(w ? 0xffe2a0 : WARM);
    this.flash.position.copy(p).addScaledVector(dir, -0.15);
    this.flash.intensity = this.calm ? 2.5 : 4.2 * punch.power + 3.5 * w;
    this.rattle(0.13 * punch.power + 0.5 * w);
    this.push.kick(0.5 + 2.4 * w);
    this.on.land?.({ sound: toy.sound, side: punch.side, power: punch.power, stage: toy.stage, strong, wound: w });
    punch.then?.();
  }

  /** The toy has got worse: `stage` is how many of the six times that has happened. Parts come off. */
  worsen(stage) {
    const toy = this.toy;
    if (!toy || toy.gone) return;
    toy.worsen(stage, (part) => this.#shed(part, null));
    toy.batter(stage);
    toy.lamps = toy.lamps.filter((lamp) => lamp.parent);
    const where = toy.body.localToWorld(this.v.set(...toy.vents[0]));
    for (let i = 0; i < 5; i++) this.fx.smoke(where, stage / 6, 1.2);
    this.cheer = Math.max(this.cheer, 0.35 + stage * 0.08);
    this.rattle(0.3);
  }

  /** A part leaves the toy: glass bursts into splinters, everything else flies off and lands in the ring. */
  #shed(part, from) {
    const o = part.object, fx = this.fx, r = this.rnd;
    o.updateWorldMatrix(true, false);
    const p = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    if (part.sound === "glass") {
      const tint = o.material?.color ?? o.children?.[0]?.material?.color;
      fx.glass(p, from ? 12 : 22, tint ? [0.5 + tint.r * 0.5, 0.5 + tint.g * 0.5, 0.5 + tint.b * 0.5] : undefined);
      o.removeFromParent();
    } else {
      let vx, vy, vz;
      if (from) {
        // blown away from where it went off
        const away = this.d.copy(p).sub(from);
        away.y = Math.abs(away.y) * 0.6 + 0.25;
        away.normalize();
        const speed = (1.3 + r() * 2.1) / Math.sqrt(part.heavy);
        (vx = away.x * speed + (r() - 0.5) * 0.8), (vy = away.y * speed + 2.2 + r() * 2.4), (vz = away.z * speed * 0.7 + (r() - 0.3) * 0.9);
      } else {
        // knocked off: up, and to the side it was on, away from Ari
        const local = this.seat.worldToLocal(this.d.copy(p));
        (vx = Math.sign(local.x || r() - 0.5) * (0.7 + r() * 1.3) + (r() - 0.5) * 0.6), (vy = 2 + r() * 1.8), (vz = -(0.2 + r() * 1.2));
      }
      const spin = 5 + r() * 9;
      fx.fling(o, [vx, vy, vz], [(r() - 0.5) * spin, (r() - 0.5) * spin, (r() - 0.5) * spin], part.heavy, (hard, piece) => this.on.clatter?.(part.sound, hard, piece.heavy));
      if (!from) fx.sparks(p, [0, 1, 0], 7, 0.8);
    }
    this.on.shed?.(part.sound, part.heavy, !!from);
  }

  /** The toy is done for: it blows up, or (the astronaut) takes off. */
  knockOut() {
    const toy = this.toy;
    if (!toy || toy.gone) return;
    toy.gone = true;
    this.pending.length = 0;
    if (this.energy.flying) this.energy.spent();
    this.cheer = 1;
    if (toy.ending === "launch") {
      this.launch = { toy, age: 0, speed: 0, fired: false };
      this.on.launch?.();
      return;
    }
    const centre = toy.frame.localToWorld(new THREE.Vector3(0, 0.2, 0));
    toy.burst((part) => this.#shed(part, centre));
    this.seat.remove(toy.group);
    scrap(toy.group);
    this.fx.explode(centre, 1, toy.colours);
    this.#boom(centre, 1);
  }

  #boom(centre, size) {
    this.flash.color.set(WARM);
    this.flash.position.copy(centre);
    this.flash.intensity = this.calm ? 20 : 44 * size;
    this.rattle(this.calm ? 0.4 : 1.15 * size);
    this.push.kick(-3.5 * size);
    this.ari.flinch(size);
    this.burn.material.opacity = 0.9;
    this.burnFade = false;
    this.on.boom?.(size);
  }

  /** The glow of a fire at a place, from 0 to 1 (and with nothing, it dies away). */
  #glow(where, strength, dt) {
    const ember = this.ember, m = ember.material;
    if (where) {
      this.burningNow = true;
      ember.position.copy(where).y += 0.1;
      ember.visible = true;
    }
    const goal = where ? strength * (0.75 + 0.25 * this.rnd()) : 0;
    m.opacity += (goal - m.opacity) * Math.min(1, dt * (where ? 18 : 6));
    if (!where && m.opacity < 0.01) ember.visible = false;
    const size = 0.55 + 0.5 * m.opacity;
    ember.scale.set(size, size * 1.15, 1);
  }

  /** Gloves of fire, or his bare fists again. */
  setPower(on) {
    this.power = on;
    this.ari.setGloves(on);
  }

  /* --------------------------------------------------------------- looking */

  /** The picture is `width` by `height` CSS pixels. */
  resize(width, height, density = 1) {
    this.view = { width, height, density };
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setPixelRatio(density);
      this.composer.setSize(width, height);
    }
    this.camera.aspect = width / height;
    this.#frame(0);
  }

  /**
   * Where on the screen the picture sits, when something written covers part
   * of it: `x` and `y` move it by that part of the screen's width and height
   * (up and to the right are positive), `size` makes it smaller. It glides
   * there, or jumps with `now`.
   */
  sitAt(x, y, size, now = false) {
    const sit = this.sit;
    sit.x.target = x;
    sit.y.target = y;
    sit.size.target = size;
    if (now) for (const s of [sit.x, sit.y, sit.size]) (s.value = s.target), (s.speed = 0);
  }

  /** Where the camera stands: behind him and above, as someone would who looks down at him; a little to the side where the screen is wide. */
  #frame(dt) {
    if (this.free) return; // someone else is holding the camera (lab.html)
    const aspect = this.camera.aspect, tall = smooth(1.25, 0.62, aspect);
    this.jolt.step(dt);
    const push = this.push.step(dt), still = this.calm ? 0.3 : 1;
    this.shake = Math.max(0, this.shake - dt * 3.4);
    const s = this.shake * this.shake * still, t = this.clock;
    const sx = (Math.sin(t * 61) + Math.sin(t * 37.3)) * 0.011 * s, sy = (Math.sin(t * 53) + Math.sin(t * 29.7)) * 0.011 * s;
    const drift = Math.sin(t * 0.31) * 0.025 * still;
    this.camera.fov = lerp(43, 50, tall) - push * 0.9;
    this.camera.position.set(lerp(0.5, 0.27, tall) + drift + sx, lerp(1.66, 1.8, tall) + sy + this.jolt.value * 0.012 * still, lerp(1.34, 1.25, tall) - push * 0.035);
    this.camera.lookAt(lerp(0.14, 0.02, tall) + sx * 0.5, lerp(0.66, 0.64, tall) + sy * 0.5, -0.5);
    // the picture, smaller and moved aside where something is written over part of the screen
    const { width, height } = this.view, size = this.sit.size.step(dt), x = this.sit.x.step(dt), y = this.sit.y.step(dt);
    if (Math.abs(size - 1) > 0.002 || Math.abs(x) > 0.001 || Math.abs(y) > 0.001) this.camera.setViewOffset(width, height, (width - width / size) / 2 - (x * width) / size, (height - height / size) / 2 + (y * height) / size, width / size, height / size);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** A jolt of the picture: 0.15 is a punch, 1 is something blowing up. */
  rattle(strength) {
    this.shake = Math.min(1.5, Math.max(this.shake, strength));
    this.jolt.kick(-strength * 5);
  }

  /** Moves everything on by `dt` seconds. */
  update(dt) {
    this.clock += dt;
    const fx = this.fx, toy = this.toy, r = this.rnd;
    this.ari.update(dt);
    this.#setLift(dt);

    // ---- punches on their way
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const punch = this.pending[i];
      punch.wait -= dt;
      if (punch.wait > 0) continue;
      this.pending.splice(i, 1);
      this.#land(punch);
    }

    if (toy && !toy.gone) {
      if (toy.falling) {
        // it arrives from above, and the plate takes it with a thud
        const f = toy.falling;
        f.v -= 16 * dt;
        f.y += f.v * dt;
        if (f.y <= 0) {
          toy.falling = null;
          toy.group.position.y = 0;
          toy.hop.kick(2.4);
          toy.squash.kick(13);
          toy.pitch.kick(4);
          this.rattle(0.42);
          const p = toy.group.getWorldPosition(this.v);
          for (let i = 0; i < 9; i++) fx.smoke(this.d.set(p.x + (r() - 0.5) * 0.7, p.y + 0.02, p.z + (r() - 0.5) * 0.9), 0, 0.8);
          fx.ring(p, 0.3, 1.9, 0.35, [0.7, 0.8, 1], true);
          this.on.thud?.(toy);
        } else toy.group.position.y = f.y;
      }
      toy.update(dt);
      // ---- what a hurt toy gives off: smoke from the third time it got worse, flames from the fifth
      if (toy.stage >= 3 && toy.vents.length) {
        const rate = [0, 0, 0, 5, 9, 12, 16][toy.stage];
        this.smoking = (this.smoking ?? 0) + rate * dt;
        while (this.smoking > 1) {
          this.smoking--;
          const vent = toy.vents[Math.floor(r() * toy.vents.length)];
          fx.smoke(toy.body.localToWorld(this.v.set(...vent)), (toy.stage - 2) / 4, 0.9);
        }
        if (toy.stage >= 5 && toy.sound !== "rubber") {
          this.burning = (this.burning ?? 0) + (toy.stage >= 6 ? 34 : 22) * dt;
          const where = toy.body.localToWorld(this.v.set(...toy.vents[0]));
          while (this.burning > 1) {
            this.burning--;
            fx.flame(where, toy.stage >= 6 ? 1.25 : 0.9);
          }
          // its light comes from the flames, a hand above where they start, not from inside the bodywork
          this.fire.position.copy(where).y += 0.13;
          this.fire.intensity = 3 + r() * 3;
          this.#glow(where, toy.stage >= 6 ? 1 : 0.72, dt);
        }
      }
      // lamps that are still on flicker once it burns
      if (toy.stage >= 5) for (const lamp of toy.lamps) if (lamp.material) lamp.material.emissiveIntensity = Math.sin(this.clock * 31) > 0 ? 2.4 : 0.15;
    }
    if (!toy || toy.gone || toy.stage < 5) this.fire.intensity = Math.max(0, this.fire.intensity - dt * 30);
    if (!this.burningNow) this.#glow(null, 0, dt);
    this.burningNow = false;

    // ---- the astronaut takes off
    if (this.launch) {
      const launch = this.launch, him = launch.toy;
      launch.age += dt;
      if (!launch.fired) him.update(dt);
      const nozzles = launch.fired ? [] : him.nozzles.map((n) => him.body.localToWorld(new THREE.Vector3(...n)));
      if (launch.age < 0.45) {
        him.shiver = 1;
        for (const n of nozzles) fx.smoke(n, 0, 0.7);
      } else if (!launch.fired) {
        launch.speed += 16 * dt;
        him.group.position.y += launch.speed * dt;
        him.group.rotation.y += dt * 7;
        for (const n of nozzles) {
          fx.flame(n, 1.5);
          fx.flame(n, 1.1);
          if (r() < 0.6) fx.smoke(n, 0.2, 1.1);
        }
        this.fire.position.copy(nozzles[0]);
        this.fire.intensity = 14;
        if (him.group.position.y > 1.05) {
          launch.fired = true;
          const centre = him.frame.localToWorld(new THREE.Vector3(0, 0.4, 0));
          him.burst((part) => this.#shed(part, centre));
          this.seat.remove(him.group);
          scrap(him.group);
          fx.firework(centre, [0xff4136, 0xffd23a, 0x3aa0ff, 0xffffff], 1.1);
          this.#boom(centre, 0.85);
          launch.more = [[0.22, -0.45, 0.2], [0.42, 0.5, 0.05], [0.6, 0.05, 0.4]];
          launch.centre = centre;
        }
      } else {
        // and two or three more rockets after him
        launch.since = (launch.since ?? 0) + dt;
        while (launch.more.length && launch.since >= launch.more[0][0]) {
          const [, dx, dy] = launch.more.shift();
          fx.firework(this.v.copy(launch.centre).add(this.d.set(dx, dy, -0.2)), [[0x7ee02a, 0xffffff], [0xff3f9a, 0xffd23a], [0x3aa0ff, 0xffffff]][launch.more.length % 3], 0.75);
          this.flash.color.set(WARM);
          this.flash.intensity = this.calm ? 10 : 40;
          this.on.crackle?.();
        }
        if (!launch.more.length) this.launch = null;
      }
    }

    // ---- fists on fire
    if (this.power) {
      this.blazing = (this.blazing ?? 0) + 34 * dt;
      while (this.blazing > 1) {
        this.blazing--;
        fx.flame(this.ari.knuckles(r() < 0.5 ? -1 : 1), 0.5);
      }
    }

    // ---- the crowd: the more excited, the more cameras flash
    this.cheer = Math.max(0, this.cheer - dt * 0.55);
    const flashes = (this.calm ? 2 : 22) * this.cheer * this.cheer * dt + 0.05 * dt;
    this.flashing = (this.flashing ?? 0) + flashes;
    while (this.flashing > 1) {
      this.flashing--;
      const seat = this.seats[Math.floor(r() * this.seats.length)];
      if (this.crowd.next < this.flashAt) this.crowd.next = this.flashAt;
      this.crowd.add(seat[0], seat[1], seat[2], 0, 0, 0, 0.09 + r() * 0.08, 0.5, 0.9, [7, 7, 8, 1], [2, 2, 3, 0]);
    }
    this.crowd.update(dt);
    this.crowd.material.uniforms.uScale.value = (this.view.height * this.view.density) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));

    if (this.burnFade) this.burn.material.opacity = Math.max(0, this.burn.material.opacity - dt * 1.6);
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * (this.flash.intensity > 20 ? 260 : 120));
    // ---- a fist that is held back: its light, and what it lights
    const energy = this.energy, fist = this.ari.knuckles(this.held || 1);
    if (energy.update(dt, fist, this.v.copy(this.ari.hips.position).setY(this.ari.hips.position.y + 0.17), this.camera, this.calm)) {
      // it is full: a ring goes out from it
      fx.ring(fist, 0.08, 0.4, 0.26, [TINT.rim[0] * 0.8, TINT.rim[1] * 0.8, TINT.rim[2] * 0.8], false);
      fx.sparks(fist, [0, 0.6, 0.4], 10, 0.8, [TINT.rim[0] * 1.1, TINT.rim[1] * 1.1, TINT.rim[2] * 1.1], TINT.out);
      this.on.full?.(this.held);
    }
    const lit = (this.calm ? 0.45 : 0.7) * energy.shown * (0.85 + 0.15 * Math.sin(this.clock * 43));
    if ((energy.holding || energy.flying) && lit > this.flash.intensity) {
      this.flash.color.set(0xffd470);
      // from a little outside and above the fist, so that it lights him and the toy and does not sit on his hood
      this.flash.position.set(fist.x + this.held * 0.14, fist.y + 0.1, fist.z - 0.02);
      this.flash.intensity = lit;
    }
    fx.update(dt, this.camera, this.view.height * this.view.density);
    this.#frame(dt);
  }

  render() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}

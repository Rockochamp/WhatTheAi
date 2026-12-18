// Ari the Boxer — the five toys he boxes.
//
// They are the family's own, from the photos the game was built from: a
// berry-red racer with an 8 on its nose, a red off-roader, a purple hot rod
// with its engine through the bonnet, a monster truck on pink tyres with a
// mouth full of teeth, and a white astronaut who waves. Each is built here as
// its kind and its colours; the names, the stripes and the faces are the
// game's own, and nothing their makers printed on them is on them.
//
// What a toy is made of, and what happens to it when it is hit, is in
// toykit.js. This file is the five of them: their shapes, what they are
// painted with, which of their parts come off and when.
import { TAU, clamp, lerp, smooth, bump, dice, along, painted, grain, loft, ball, squircle } from "./make.js?v=2";
import { Toy, materials, pod, livery, wheel, solid } from "./toykit.js?v=2";

/** Paints something on a livery at its true size: `draw` works in centimetres, with up being the toy's back, as someone standing in front of it sees it. */
function mark(ctx, on, u, v, draw) {
  ctx.save();
  ctx.translate(on.x(u), on.y(v));
  ctx.scale(-on.w(0.01, v), -on.h(0.01));
  draw(ctx);
  ctx.restore();
}

/** A box with rounded edges, placed. */
function box(THREE, material, [w, h, d], [x, y, z], radius = 0.012, turn = null) {
  const mesh = new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), material);
  mesh.position.set(x, y, z);
  if (turn) mesh.rotation.set(...turn);
  return mesh;
}

/** A flat shape with thickness, standing in the toy's long direction: `outline` is [[z, y], ...]. */
function fin(THREE, material, outline, thick, x = 0) {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.3, bevelSize: thick * 0.3, bevelSegments: 2 });
  geometry.translate(0, 0, -thick / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.y = -Math.PI / 2; // the shape's x becomes the toy's z
  mesh.position.x = x;
  return mesh;
}

/** A rod, lying along x, y or z. */
function rod(THREE, material, radius, length, [x, y, z], axis = "y", segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), material);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

/** A pipe through a few places. */
function pipe(THREE, material, points, radius, segments = 20) {
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 10), material);
}

/** A round thing: a ball squeezed to `rx`, `ry`, `rz`. */
function orb(THREE, material, [rx, ry, rz], [x, y, z], detail = 20) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)), material);
  mesh.scale.set(rx, ry, rz);
  mesh.position.set(x, y, z);
  return mesh;
}

/** A pane of tinted glass as a picture, cracked as much as `amount` says (0 is whole, 1 is about to fall out). */
function crackedGlass(THREE, tint, amount, seed) {
  return painted(THREE, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.62;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    cracks(ctx, 0, 0, w, h, amount, seed);
  });
}

/** Cracks across a pane, drawn into a part of a picture: a few places where it was struck, lines running out from each, and rings between them. */
function cracks(ctx, x, y, w, h, amount, seed) {
  const rnd = dice(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.lineCap = "round";
  const strikes = 1 + Math.round(amount * 3);
  for (let k = 0; k < strikes; k++) {
    const cx = x + (0.2 + 0.6 * rnd()) * w, cy = y + (0.2 + 0.6 * rnd()) * h, rays = 6 + Math.round(amount * 8), reach = (0.35 + amount * 0.6) * Math.max(w, h);
    const ends = [];
    for (let i = 0; i < rays; i++) {
      let a = (i / rays) * TAU + rnd() * 0.5, px = cx, py = cy;
      ctx.strokeStyle = `rgba(255,255,255,${0.55 + rnd() * 0.4})`;
      ctx.lineWidth = 0.7 + rnd() * 1.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let step = 0; step < 5; step++) {
        a += (rnd() - 0.5) * 0.5;
        px += Math.cos(a) * reach * 0.2;
        py += Math.sin(a) * reach * 0.2;
        ctx.lineTo(px, py);
        if (step === 1 || step === 3) ends.push([px, py]);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i + 2 < ends.length; i += 2) {
      ctx.beginPath();
      ctx.moveTo(...ends[i]);
      ctx.lineTo(...ends[i + 2]);
      ctx.stroke();
    }
    const star = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach * 0.14);
    star.addColorStop(0, "rgba(255,255,255,0.85)");
    star.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = star;
    ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
  }
  ctx.restore();
}

/** A window painted on a livery: dark glass with the sky in it. `x`, `y`, `w`, `h` in the picture. */
function window_(ctx, x, y, w, h, tint = [22, 28, 40], radius = 6) {
  const fill = ctx.createLinearGradient(x, y, x + w, y + h);
  fill.addColorStop(0, `rgb(${tint[0] + 70},${tint[1] + 80},${tint[2] + 90})`);
  fill.addColorStop(0.45, `rgb(${tint[0]},${tint[1]},${tint[2]})`);
  fill.addColorStop(1, `rgb(${tint[0] + 24},${tint[1] + 28},${tint[2] + 34})`);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = "rgba(8,8,12,0.85)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/* ------------------------------------------------------------------ racer */

/** Number 8: a low endurance racer in berry red, with a glass bubble, a fin down its back and a wing. */
function racer(THREE, kit) {
  const toy = new Toy(THREE, "racer", { sound: "metal", seed: 8 });
  const BERRY = "#a9105c", YELLOW = "#f4bd35", MINT = "#7fe3c8";
  const black = kit.plastic(0x15161b, 0.5), chrome = kit.chrome();

  // ---- the floor it is all bolted to, with a splitter in front
  const floor = box(THREE, black, [0.5, 0.03, 0.98], [0, 0.058, 0], 0.012);
  const splitter = box(THREE, black, [0.58, 0.016, 0.12], [0, 0.046, 0.49], 0.007);
  toy.body.add(floor, splitter);

  // ---- the body in the middle: a nose, a cockpit, an engine cover
  const hull = pod(THREE, {
    length: 1.0,
    around: 36,
    along: 44,
    half: along([[0, 0.02], [0.03, 0.1], [0.2, 0.125], [0.5, 0.135], [0.7, 0.118], [0.9, 0.09], [0.985, 0.064], [1, 0]]),
    top: along([[0, 0.1], [0.04, 0.15], [0.25, 0.185], [0.42, 0.236], [0.55, 0.236], [0.68, 0.172], [0.85, 0.132], [0.97, 0.108], [1, 0.085]]),
    bottom: along([[0, 0.1], [0.03, 0.06], [0.97, 0.06], [1, 0.085]]),
    square: 3.2,
    lean: 0.22,
  });
  const hullPaint = livery(THREE, hull, BERRY, (ctx, on) => {
    // two stripes that run from the fin to the nose and open into a V there
    for (const [colour, wide, gap] of [[YELLOW, 0.012, 0.046], [MINT, 0.02, 0.022]]) {
      ctx.strokeStyle = colour;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        ctx.lineWidth = on.w(wide, 0.8);
        ctx.beginPath();
        for (let v = 0.62; v <= 0.985; v += 0.01) {
          const open = gap + 0.06 * smooth(0.99, 0.72, v);
          ctx.lineTo(on.x(0.25) + side * on.w(open, v), on.y(v));
        }
        ctx.stroke();
      }
    }
    // the number
    mark(ctx, on, 0.25, 0.835, (c) => {
      c.fillStyle = "#15161b";
      c.beginPath();
      c.arc(0, 0, 5.6, 0, TAU);
      c.fill();
      c.fillStyle = YELLOW;
      c.beginPath();
      c.arc(0, 0, 4.9, 0, TAU);
      c.fill();
      c.fillStyle = "#15161b";
      c.font = "900 8px 'Arial Black', Arial, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("8", 0, 0.5);
    });
    // what is under the glass is dark
    ctx.fillStyle = "#0d0e13";
    ctx.beginPath();
    ctx.ellipse(on.x(0.25), on.y(0.56), on.w(0.1, 0.56), on.h(0.12), 0, 0, TAU);
    ctx.fill();
    // louvres over the engine
    ctx.fillStyle = "rgba(10,10,14,0.75)";
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) ctx.fillRect(on.x(0.25) + side * on.w(0.055, 0.3) - on.w(0.022, 0.3), on.y(0.34 - i * 0.03), on.w(0.044, 0.3), on.h(0.012));
    // where one panel ends and the next begins
    ctx.strokeStyle = "rgba(40,4,20,0.7)";
    ctx.lineWidth = 2;
    for (const v of [0.4, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(0, on.y(v));
      ctx.lineTo(on.width, on.y(v));
      ctx.stroke();
    }
  }, { seed: 81 });
  const body = new THREE.Mesh(hull, kit.paint(0, { map: hullPaint }));
  toy.body.add(body);
  toy.panel(body, { give: 0.075 });

  // ---- the bubble he would sit under
  const bubble = pod(THREE, {
    length: 0.34,
    z: 0.085,
    around: 24,
    along: 18,
    half: along([[0, 0], [0.12, 0.085], [0.5, 0.108], [0.85, 0.09], [1, 0]]),
    top: along([[0, 0.22], [0.2, 0.268], [0.5, 0.272], [0.8, 0.23], [1, 0.165]]),
    bottom: along([[0, 0.22], [0.1, 0.19], [0.9, 0.16], [1, 0.165]]),
    square: 2.5,
    lean: 0.3,
  });
  const glass = new THREE.Mesh(bubble, kit.glass(0x58d6bd));
  toy.body.add(glass);
  toy.glass = [glass];

  // ---- four mudguards, each over a wheel, and a low pod down each side between them
  for (const side of [-1, 1]) {
    const front = pod(THREE, {
      length: 0.37, x: side * 0.215, z: 0.3, around: 20, along: 22,
      half: along([[0, 0], [0.08, 0.062], [0.5, 0.072], [0.9, 0.066], [1, 0]]),
      top: along([[0, 0.09], [0.12, 0.165], [0.42, 0.203], [0.72, 0.19], [0.95, 0.125], [1, 0.1]]),
      bottom: along([[0, 0.09], [0.08, 0.078], [0.2, 0.172], [0.78, 0.168], [0.92, 0.078], [1, 0.1]]),
      square: 3, lean: 0.25,
    });
    const frontPaint = livery(THREE, front, BERRY, (ctx, on) => {
      ctx.fillStyle = YELLOW;
      ctx.fillRect(on.x(0.25) - on.w(0.012, 0.5), on.y(0.9), on.w(0.024, 0.5), on.y(0.3) - on.y(0.9));
      ctx.fillStyle = MINT;
      ctx.fillRect(on.x(0.25) + on.w(0.022, 0.5), on.y(0.9), on.w(0.012, 0.5), on.y(0.3) - on.y(0.9));
    }, { size: 256, seed: 82 + side });
    const frontMesh = new THREE.Mesh(front, kit.paint(0, { map: frontPaint }));
    toy.body.add(frontMesh);
    toy.panel(frontMesh, { give: 0.1 });
    const rear = pod(THREE, {
      length: 0.43, x: side * 0.215, z: -0.285, around: 20, along: 22,
      half: along([[0, 0], [0.08, 0.066], [0.5, 0.076], [0.92, 0.07], [1, 0]]),
      top: along([[0, 0.1], [0.1, 0.18], [0.45, 0.218], [0.8, 0.2], [0.96, 0.13], [1, 0.11]]),
      bottom: along([[0, 0.1], [0.08, 0.08], [0.2, 0.186], [0.76, 0.184], [0.9, 0.08], [1, 0.11]]),
      square: 3, lean: 0.25,
    });
    const rearMesh = new THREE.Mesh(rear, kit.paint(BERRY));
    toy.body.add(rearMesh);
    toy.panel(rearMesh, { give: 0.05, chips: false });
    const sidepod = pod(THREE, {
      length: 0.34, x: side * 0.2, z: 0.01, around: 16, along: 12,
      half: 0.062, top: along([[0, 0.1], [0.1, 0.132], [0.9, 0.128], [1, 0.1]]), bottom: along([[0, 0.1], [0.06, 0.062], [0.94, 0.062], [1, 0.1]]), square: 3.4,
    });
    toy.body.add(new THREE.Mesh(sidepod, kit.paint(BERRY)));
    // a lamp in the front of each mudguard, and a red one behind
    const lamp = box(THREE, kit.lamp(0xfff6dc, 2.2), [0.05, 0.03, 0.02], [side * 0.215, 0.118, 0.476], 0.008, [0.5, 0, 0]);
    toy.body.add(lamp);
    toy.lamps.push(lamp);
    toy.part(lamp, 2, { sound: "glass", heavy: 0.3 });
    toy.body.add(box(THREE, kit.lamp(0xff2a2a, 1.4), [0.07, 0.02, 0.012], [side * 0.215, 0.13, -0.497], 0.005));
    // mirrors on stalks
    const mirror = box(THREE, kit.paint(BERRY), [0.035, 0.02, 0.022], [side * 0.15, 0.225, 0.17], 0.007);
    toy.body.add(mirror);
    toy.part(mirror, 1, { heavy: 0.2 });
  }

  // ---- the fin down its back, and the wing
  const shark = fin(THREE, kit.paint(BERRY), [[-0.47, 0.15], [-0.43, 0.3], [-0.33, 0.325], [-0.04, 0.236], [-0.04, 0.2], [-0.47, 0.12]], 0.012);
  toy.body.add(shark);
  toy.part(shark, 5, { heavy: 0.6 });
  const wing = new THREE.Group();
  wing.add(box(THREE, black, [0.54, 0.012, 0.1], [0, 0.285, -0.475], 0.005, [0.12, 0, 0]));
  for (const side of [-1, 1]) wing.add(box(THREE, kit.paint(BERRY), [0.012, 0.14, 0.14], [side * 0.27, 0.235, -0.47], 0.005));
  toy.body.add(wing);
  toy.part(wing, 3, { heavy: 0.8 });
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 14), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.04, 0.1, -0.5);
    toy.body.add(pipe);
  }
  toy.part(splitter, 2, { sound: "plastic", heavy: 0.6 });
  toy.part(glass, 4, { sound: "glass", heavy: 0.5 });
  toy.part(body, 7);

  // ---- wheels: black, with a yellow ring
  const corners = [[1, 0.305, 0.085], [-1, 0.305, 0.085], [1, -0.295, 0.092], [-1, -0.295, 0.092]];
  corners.forEach(([side, z, r], i) => {
    const w = wheel(THREE, kit, { radius: r, width: 0.085, rim: "ring" });
    w.scale.x = side;
    w.position.set(side * 0.218, r, z);
    toy.frame.add(w);
    toy.part(w, [4, 5, 6, 7][i], { sound: "rubber", heavy: 1.2, sag: { roll: side * (z > 0 ? -0.07 : -0.05), pitch: z > 0 ? 0.045 : -0.03, drop: 0.012 } });
  });

  // ---- where a punch lands: the fronts of its two mudguards, and beside its nose
  for (const side of [-1, 1]) {
    toy.zone(side * 0.215, 0.165, 0.435);
    toy.zone(side * 0.2, 0.125, 0.47);
    toy.zone(side * 0.13, 0.11, 0.49);
  }
  toy.vents.push([0, 0.2, -0.2], [0.1, 0.17, -0.3]);
  toy.colours = [0xa9105c, 0xa9105c, 0x15161b, 0xf4bd35, 0x7fe3c8];
  /** How the lift holds it: how high its plate is, how far tipped towards Ari, and how far forward on the plate it stands. */
  toy.stand = { height: 0.66, tilt: 0.3, forward: 0 };
  toy.onStage = (stage) => {
    if (stage === 1 || stage === 2 || stage === 3) {
      glass.material.map = crackedGlass(THREE, "#58d6bd", stage / 3, 80 + stage);
      glass.material.opacity = 1;
      glass.material.color.set(0xffffff);
      glass.material.needsUpdate = true;
    }
  };
  return toy;
}

/* -------------------------------------------------------------- off-roader */

/** The red off-roader: square and tall, with roof rails, a silver bumper and a scoop on its bonnet. */
function offroader(THREE, kit) {
  const toy = new Toy(THREE, "offroader", { sound: "metal", seed: 4 });
  const RED = "#c2161d";
  const black = kit.plastic(0x15161b, 0.55), silver = kit.steel(), chrome = kit.chrome(), red = kit.paint(RED);

  const lower = pod(THREE, {
    length: 0.98, around: 40, along: 44,
    half: along([[0, 0], [0.025, 0.21], [0.08, 0.246], [0.5, 0.252], [0.92, 0.246], [0.975, 0.212], [1, 0]]),
    top: along([[0, 0.2], [0.03, 0.3], [0.12, 0.32], [0.62, 0.32], [0.7, 0.298], [0.95, 0.288], [1, 0.2]]),
    bottom: along([[0, 0.2], [0.04, 0.105], [0.96, 0.105], [1, 0.2]]),
    square: 4.6, lean: 0.05,
  });
  const lowerPaint = livery(THREE, lower, RED, (ctx, on) => {
    ctx.strokeStyle = "rgba(60,4,6,0.8)";
    ctx.lineWidth = 2.2;
    // the bonnet's edge, and the doors: lines across each side
    for (const v of [0.71]) {
      ctx.beginPath();
      ctx.moveTo(on.x(0.13), on.y(v));
      ctx.lineTo(on.x(0.37), on.y(v));
      ctx.stroke();
    }
    for (const u of [0.135, 0.365]) {
      ctx.beginPath();
      ctx.moveTo(on.x(u), on.y(0.71));
      ctx.lineTo(on.x(u), on.y(0.965));
      ctx.stroke();
    }
    for (const [from, to] of [[-0.12, 0.12], [0.38, 0.62]])
      for (const v of [0.2, 0.42, 0.64]) {
        ctx.beginPath();
        ctx.moveTo(on.x(from), on.y(v));
        ctx.lineTo(on.x(to), on.y(v));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(on.x(from + 1), on.y(v));
        ctx.lineTo(on.x(to + 1), on.y(v));
        ctx.stroke();
      }
    // door handles
    ctx.fillStyle = "#16171c";
    for (const u of [0.06, 0.44]) for (const v of [0.4, 0.62]) ctx.fillRect(on.x(u) - 5, on.y(v) + 8, 10, on.h(0.045));
    // a dark sill along the bottom of each side
    ctx.fillStyle = "#18191f";
    ctx.fillRect(on.x(0.865), 0, on.x(0.045), on.height);
    ctx.fillRect(on.x(0.59), 0, on.x(0.045), on.height);
  }, { seed: 41 });
  const body = new THREE.Mesh(lower, kit.paint(0, { map: lowerPaint }));
  toy.body.add(body);
  toy.panel(body, { give: 0.08 });

  // ---- the cabin: its windows are painted on, so that they can crack
  const WINDOWS = [];
  const cabin = pod(THREE, {
    length: 0.6, z: -0.1, around: 40, along: 30,
    half: along([[0, 0], [0.04, 0.2], [0.5, 0.212], [0.84, 0.205], [1, 0.16]]),
    top: along([[0, 0.318], [0.05, 0.485], [0.2, 0.503], [0.72, 0.503], [0.8, 0.486], [1, 0.33]]),
    bottom: along([[0, 0.318], [0.04, 0.3], [0.96, 0.3], [1, 0.3]]),
    square: 4.2, lean: 0.13,
  });
  const cabinPaint = livery(THREE, cabin, RED, (ctx, on) => {
    const pane = (u0, u1, v0, v1, r) => {
      const box = [on.x(u0), on.y(v1), on.x(u1) - on.x(u0), on.y(v0) - on.y(v1)];
      WINDOWS.push(box);
      window_(ctx, ...box, undefined, r);
    };
    pane(0.15, 0.35, 0.81, 0.985, 8); // the windscreen
    pane(0.165, 0.335, 0.012, 0.045, 3); // the back window
    for (const [u0, u1] of [[0.012, 0.112], [0.388, 0.488]]) for (const [v0, v1] of [[0.09, 0.27], [0.3, 0.52], [0.55, 0.78]]) pane(u0, u1, v0, v1, 5);
    window_(ctx, on.x(0.2), on.y(0.62), on.x(0.1), on.y(0.44) - on.y(0.62), [16, 18, 24], 6); // the sunroof
  }, { seed: 42 });
  const top = new THREE.Mesh(cabin, kit.paint(0, { map: cabinPaint, flake: 0.5 }));
  toy.body.add(top);
  toy.panel(top, { give: 0.05 });

  // ---- what is bolted on
  const scoop = box(THREE, red, [0.14, 0.03, 0.17], [0, 0.302, 0.335], 0.012);
  const grille = new THREE.Group();
  grille.add(box(THREE, black, [0.27, 0.075, 0.02], [0, 0.238, 0.488], 0.008));
  for (let i = 0; i < 3; i++) grille.add(box(THREE, chrome, [0.25, 0.008, 0.01], [0, 0.216 + i * 0.022, 0.5], 0.003));
  const bumper = new THREE.Group();
  bumper.add(box(THREE, silver, [0.5, 0.085, 0.07], [0, 0.148, 0.492], 0.02));
  bumper.add(box(THREE, silver, [0.3, 0.05, 0.05], [0, 0.098, 0.5], 0.014, [0.5, 0, 0]));
  const backBumper = box(THREE, silver, [0.5, 0.07, 0.05], [0, 0.15, -0.495], 0.018);
  toy.body.add(scoop, grille, bumper, backBumper);
  const rails = new THREE.Group();
  for (const side of [-1, 1]) {
    rails.add(rod(THREE, silver, 0.011, 0.42, [side * 0.165, 0.527, -0.1], "z", 10));
    for (const z of [-0.28, -0.1, 0.08]) rails.add(rod(THREE, silver, 0.008, 0.028, [side * 0.165, 0.513, z], "y", 8));
  }
  const aerial = rod(THREE, black, 0.004, 0.13, [0.16, 0.56, 0.07], "y", 6);
  toy.body.add(rails, aerial);
  for (const side of [-1, 1]) {
    const lamp = box(THREE, kit.lamp(0xfff3d6, 2.0), [0.092, 0.052, 0.022], [side * 0.186, 0.25, 0.484], 0.012);
    const fog = orb(THREE, chrome, [0.022, 0.022, 0.014], [side * 0.2, 0.15, 0.527]);
    const mirror = box(THREE, red, [0.05, 0.035, 0.025], [side * 0.262, 0.332, 0.17], 0.01);
    const step = box(THREE, black, [0.035, 0.02, 0.4], [side * 0.255, 0.108, 0], 0.008);
    const tail = box(THREE, kit.lamp(0xff2a2a, 1.2), [0.045, 0.085, 0.012], [side * 0.185, 0.26, -0.478], 0.006);
    toy.body.add(lamp, fog, mirror, step, tail);
    toy.lamps.push(lamp);
    toy.part(lamp, side > 0 ? 2 : 4, { sound: "glass", heavy: 0.3 });
    toy.part(fog, side > 0 ? 3 : 2, { heavy: 0.2 });
    toy.part(mirror, side > 0 ? 5 : 1, { heavy: 0.2 });
    toy.part(step, 6, { sound: "plastic", heavy: 0.5 });
    // a black arch over each wheel
    for (const z of [0.3, -0.3]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.022, 8, 20, Math.PI), black);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * 0.236, 0.108, z);
      toy.body.add(arch);
    }
  }
  toy.part(aerial, 1, { heavy: 0.1 });
  toy.part(scoop, 3, { heavy: 0.5 });
  toy.part(bumper, 3, { heavy: 1 });
  toy.part(grille, 5, { sound: "plastic", heavy: 0.5 });
  toy.part(rails, 4, { heavy: 0.6 });
  toy.part(top, 7, { with: [top] });
  toy.part(body, 7);

  const corners = [[1, 0.3], [-1, 0.3], [-1, -0.3], [1, -0.3]];
  corners.forEach(([side, z], i) => {
    const w = wheel(THREE, kit, { radius: 0.107, width: 0.1, rim: "spokes", spokes: 6 });
    w.scale.x = side;
    w.position.set(side * 0.21, 0.107, z);
    toy.frame.add(w);
    toy.part(w, [4, 5, 6, 7][i], { sound: "rubber", heavy: 1.4, sag: { roll: side * (z > 0 ? -0.09 : -0.06), pitch: z > 0 ? 0.06 : -0.04, drop: 0.016 } });
  });

  for (const side of [-1, 1]) {
    toy.zone(side * 0.186, 0.25, 0.5);
    toy.zone(side * 0.2, 0.155, 0.53);
    toy.zone(side * 0.15, 0.3, 0.47);
  }
  toy.vents.push([0, 0.31, 0.33], [0.1, 0.3, 0.38]);
  toy.colours = [0xc2161d, 0xc2161d, 0x8a919c, 0x15161b, 0xdfe6ee];
  toy.stand = { height: 0.5, tilt: 0.2, forward: 0 };
  toy.onStage = (stage) => {
    // the windows crack, pane by pane, and at last fall out
    const ctx = cabinPaint.image.getContext("2d");
    WINDOWS.forEach(([x, y, w, h], i) => {
      if (stage >= 5) {
        ctx.fillStyle = "#08090c";
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      } else if ((i + stage) % 2 === 0 || stage >= 3) cracks(ctx, x, y, w, h, stage / 5, 40 + i * 7 + stage);
    });
    cabinPaint.needsUpdate = true;
  };
  return toy;
}

/* ----------------------------------------------------------------- hot rod */

/** The purple hot rod: long bonnet, small roof, fat back tyres, and a chrome engine that would not fit under the bonnet. */
function hotrod(THREE, kit) {
  const toy = new Toy(THREE, "hotrod", { sound: "metal", seed: 21 });
  const PURPLE = "#5a27a6", LIME = [150, 215, 40];
  const black = kit.plastic(0x15161b, 0.55), chrome = kit.chrome(), redPlastic = kit.plastic(0xdd2a1e, 0.4), purple = kit.paint(PURPLE);

  const WINDOWS = [];
  const lower = pod(THREE, {
    length: 1.0, around: 40, along: 46,
    half: along([[0, 0], [0.03, 0.2], [0.15, 0.236], [0.4, 0.226], [0.62, 0.2], [0.9, 0.172], [0.975, 0.145], [1, 0]]),
    top: along([[0, 0.19], [0.03, 0.27], [0.2, 0.288], [0.42, 0.272], [0.5, 0.252], [0.95, 0.205], [1, 0.15]]),
    bottom: along([[0, 0.19], [0.04, 0.115], [0.6, 0.09], [0.96, 0.08], [1, 0.15]]),
    square: 3.4, lean: 0.12,
  });
  const lowerPaint = livery(THREE, lower, PURPLE, (ctx, on) => {
    // flames down each side, from the front wheels back
    for (const [mid, way] of [[0, 1], [0.5, -1]]) {
      for (const [colour, reach, wide] of [["#ff7a18", 1, 1], ["#ffd23a", 0.72, 0.62]]) {
        ctx.fillStyle = colour;
        for (let tongue = 0; tongue < 4; tongue++) {
          const u = mid + way * (-0.07 + tongue * 0.035), length = (0.34 - tongue * 0.05 + (tongue % 2) * 0.07) * reach;
          for (const wrap of [0, 1, -1]) {
            ctx.beginPath();
            ctx.moveTo(on.x(u + wrap) - on.w(0.02 * wide, 0.8), on.y(0.9));
            ctx.quadraticCurveTo(on.x(u + wrap) - on.w(0.03 * wide, 0.7), on.y(0.9 - length * 0.5), on.x(u + wrap) + on.w(0.012, 0.6), on.y(0.9 - length));
            ctx.quadraticCurveTo(on.x(u + wrap) + on.w(0.008, 0.7), on.y(0.9 - length * 0.5), on.x(u + wrap) + on.w(0.022 * wide, 0.8), on.y(0.9));
            ctx.fill();
          }
        }
      }
    }
    // the hole in the bonnet the engine stands in
    ctx.fillStyle = "#0b0b0f";
    ctx.beginPath();
    ctx.roundRect(on.x(0.25) - on.w(0.07, 0.75), on.y(0.86), on.w(0.14, 0.75), on.y(0.64) - on.y(0.86), 10);
    ctx.fill();
    // two fine lines over the boot
    ctx.strokeStyle = "rgba(255,210,58,0.85)";
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(on.x(0.25) + side * on.w(0.03, 0.2), on.y(0.05));
      ctx.lineTo(on.x(0.25) + side * on.w(0.03, 0.2), on.y(0.3));
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(20,6,40,0.8)";
    ctx.lineWidth = 2.2;
    for (const [from, to] of [[-0.11, 0.11], [0.39, 0.61]])
      for (const v of [0.3, 0.52]) {
        for (const wrap of [0, 1]) {
          ctx.beginPath();
          ctx.moveTo(on.x(from + wrap), on.y(v));
          ctx.lineTo(on.x(to + wrap), on.y(v));
          ctx.stroke();
        }
      }
  }, { seed: 22 });
  const body = new THREE.Mesh(lower, kit.paint(0, { map: lowerPaint, flake: 0.7 }));
  toy.body.add(body);
  toy.panel(body, { give: 0.08 });

  const cabin = pod(THREE, {
    length: 0.4, z: -0.13, around: 36, along: 24,
    half: along([[0, 0], [0.06, 0.17], [0.5, 0.186], [0.85, 0.176], [1, 0.12]]),
    top: along([[0, 0.265], [0.1, 0.378], [0.3, 0.392], [0.65, 0.39], [0.78, 0.37], [1, 0.262]]),
    bottom: along([[0, 0.265], [0.05, 0.25], [1, 0.24]]),
    square: 3.6, lean: 0.2,
  });
  const cabinPaint = livery(THREE, cabin, PURPLE, (ctx, on) => {
    const pane = (u0, u1, v0, v1, r) => {
      const box = [on.x(u0), on.y(v1), on.x(u1) - on.x(u0), on.y(v0) - on.y(v1)];
      WINDOWS.push(box);
      window_(ctx, ...box, LIME, r);
    };
    pane(0.15, 0.35, 0.74, 0.975, 8);
    pane(0.17, 0.33, 0.02, 0.1, 4);
    for (const [u0, u1] of [[0.015, 0.105], [0.395, 0.485]]) pane(u0, u1, 0.16, 0.7, 6);
  }, { seed: 23 });
  const top = new THREE.Mesh(cabin, kit.paint(0, { map: cabinPaint, flake: 0.7 }));
  toy.body.add(top);
  toy.panel(top, { give: 0.045 });

  // ---- the engine: a block, a blower on it, a scoop on that, and four pipes out of each side
  const block = box(THREE, chrome, [0.15, 0.075, 0.21], [0, 0.262, 0.245], 0.012);
  const blower = new THREE.Group();
  blower.add(box(THREE, chrome, [0.118, 0.07, 0.16], [0, 0.33, 0.245], 0.016));
  for (let i = 0; i < 5; i++) blower.add(box(THREE, kit.steel(), [0.124, 0.05, 0.008], [0, 0.33, 0.185 + i * 0.03], 0.003));
  const belt = rod(THREE, black, 0.04, 0.02, [0, 0.3, 0.36], "z", 20);
  blower.add(belt, rod(THREE, chrome, 0.022, 0.03, [0, 0.3, 0.365], "z", 14));
  const scoop = new THREE.Group();
  scoop.add(box(THREE, chrome, [0.13, 0.055, 0.12], [0, 0.39, 0.255], 0.02));
  scoop.add(box(THREE, kit.dark(), [0.1, 0.034, 0.02], [0, 0.392, 0.31], 0.008));
  for (const x of [-0.03, 0, 0.03]) scoop.add(box(THREE, kit.gold(), [0.022, 0.03, 0.006], [x, 0.392, 0.318], 0.002));
  toy.body.add(block, blower, scoop);
  for (const side of [-1, 1]) {
    const pipes = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const z = 0.17 + i * 0.048;
      pipes.add(pipe(THREE, chrome, [[side * 0.07, 0.255, z], [side * 0.14, 0.26, z - 0.01], [side * 0.2, 0.225, z - 0.05], [side * 0.235, 0.16, z - 0.1]], 0.014));
    }
    toy.body.add(pipes);
    toy.part(pipes, side > 0 ? 1 : 4, { heavy: 0.6 });
    const lamp = orb(THREE, kit.lamp(0xfff3d6, 2.0), [0.036, 0.036, 0.02], [side * 0.112, 0.168, 0.487]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.007, 8, 20), chrome);
    ring.position.set(side * 0.112, 0.168, 0.487);
    toy.body.add(lamp, ring);
    toy.lamps.push(lamp);
    toy.part(lamp, side > 0 ? 2 : 3, { sound: "glass", heavy: 0.3, with: [ring] });
    toy.part(ring, side > 0 ? 2 : 3, { heavy: 0.2 });
    toy.body.add(box(THREE, kit.lamp(0xff2a2a, 1.2), [0.07, 0.03, 0.012], [side * 0.12, 0.235, -0.484], 0.008));
    toy.body.add(rod(THREE, chrome, 0.02, 0.07, [side * 0.1, 0.12, -0.5], "z", 12));
  }
  // an oval grille of chrome bars, and the red chassis that shows in front
  const grille = new THREE.Group();
  grille.add(orb(THREE, kit.dark(), [0.058, 0.04, 0.012], [0, 0.165, 0.496]));
  for (let i = -3; i <= 3; i++) grille.add(rod(THREE, chrome, 0.004, 0.07 * Math.sqrt(1 - (i / 3.6) ** 2), [i * 0.014, 0.165, 0.506], "y", 6));
  const bumper = new THREE.Group();
  bumper.add(box(THREE, redPlastic, [0.4, 0.036, 0.045], [0, 0.088, 0.512], 0.014));
  bumper.add(box(THREE, redPlastic, [0.2, 0.03, 0.08], [0, 0.07, 0.47], 0.01));
  for (const side of [-1, 1]) bumper.add(box(THREE, redPlastic, [0.03, 0.05, 0.03], [side * 0.15, 0.1, 0.525], 0.01));
  toy.body.add(grille, bumper);
  toy.part(bumper, 2, { sound: "plastic", heavy: 0.8 });
  toy.part(scoop, 3, { heavy: 0.7 });
  toy.part(grille, 5, { heavy: 0.4 });
  toy.part(blower, 5, { heavy: 0.9 });
  toy.part(block, 7);
  toy.part(top, 7);
  toy.part(body, 7);

  const corners = [[1, 0.33, 0.084, 0.075], [-1, 0.33, 0.084, 0.075], [-1, -0.3, 0.118, 0.125], [1, -0.3, 0.118, 0.125]];
  corners.forEach(([side, z, r, wide], i) => {
    const w = wheel(THREE, kit, { radius: r, width: wide, rim: "spokes", spokes: 5, bright: kit.gold(), hub: kit.dark() });
    w.scale.x = side;
    w.position.set(side * (z > 0 ? 0.2 : 0.212), r, z);
    toy.frame.add(w);
    toy.part(w, [4, 6, 6, 7][i], { sound: "rubber", heavy: z > 0 ? 1 : 1.6, sag: { roll: side * (z > 0 ? -0.08 : -0.06), pitch: z > 0 ? 0.05 : -0.05, drop: 0.014 } });
  });

  for (const side of [-1, 1]) {
    toy.zone(side * 0.112, 0.17, 0.505);
    toy.zone(side * 0.17, 0.1, 0.52);
    toy.zone(side * 0.14, 0.215, 0.46);
  }
  toy.vents.push([0, 0.36, 0.25], [0.04, 0.3, 0.3]);
  toy.colours = [0x5a27a6, 0x5a27a6, 0xdfe6ee, 0xdd2a1e, 0xff7a18];
  toy.stand = { height: 0.64, tilt: 0.28, forward: 0 };
  toy.onStage = (stage) => {
    const ctx = cabinPaint.image.getContext("2d");
    WINDOWS.forEach(([x, y, w, h], i) => {
      if (stage >= 5) {
        ctx.fillStyle = "#08090c";
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      } else if (stage >= 2 || i === 0) cracks(ctx, x, y, w, h, stage / 5, 60 + i * 7 + stage);
    });
    cabinPaint.needsUpdate = true;
  };
  return toy;
}

/* ----------------------------------------------------------- monster truck */

/** The monster truck: a pick-up with a mouth full of teeth and angry eyes, high up on a green frame and four pink tyres. */
function monster(THREE, kit) {
  const toy = new Toy(THREE, "monster", { sound: "plastic", seed: 66 });
  const TEAL = "#0fa6b8", ORANGE = "#ff7a1a";
  const green = kit.plastic(0x7ee02a, 0.4), blue = kit.plastic(0x2a7fe8, 0.4), white = new THREE.MeshStandardMaterial({ color: 0xfffdf4, roughness: 0.3, emissive: 0xfff6dc, emissiveIntensity: 0.22 }), orange = kit.plastic(0xff7a1a, 0.4), black = kit.plastic(0x15161b, 0.55), chrome = kit.chrome();

  // ---- the frame: two rails, the axles under them, and a spring at each corner (these stay; the body rocks on them)
  const chassis = new THREE.Group();
  for (const side of [-1, 1]) {
    chassis.add(rod(THREE, green, 0.022, 0.6, [side * 0.1, 0.33, 0], "z", 10));
    for (const z of [0.27, -0.27]) {
      chassis.add(pipe(THREE, green, [[side * 0.1, 0.33, z * 0.4], [side * 0.16, 0.27, z * 0.8], [side * 0.2, 0.21, z]], 0.016, 10));
      const spring = new THREE.Group();
      spring.add(rod(THREE, kit.gold(), 0.014, 0.2, [0, 0, 0], "y", 8));
      for (let i = 0; i < 6; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 14), green);
        coil.rotation.x = Math.PI / 2 + 0.25;
        coil.position.y = -0.075 + i * 0.03;
        spring.add(coil);
      }
      spring.position.set(side * 0.17, 0.3, z * 0.93);
      spring.rotation.z = side * -0.35;
      chassis.add(spring);
    }
  }
  for (const z of [0.27, -0.27]) {
    chassis.add(rod(THREE, blue, 0.03, 0.56, [0, 0.2, z], "x", 12));
    chassis.add(orb(THREE, blue, [0.07, 0.065, 0.065], [0, 0.2, z]));
    chassis.add(rod(THREE, green, 0.018, 0.2, [0, 0.33, z * 0.8], "x", 8));
  }
  toy.frame.add(chassis);
  toy.part(chassis, 7, { sound: "plastic" });

  // ---- the body
  const shell = pod(THREE, {
    length: 0.86, around: 40, along: 40,
    half: along([[0, 0], [0.04, 0.2], [0.2, 0.228], [0.8, 0.228], [0.95, 0.205], [1, 0]]),
    top: along([[0, 0.48], [0.04, 0.565], [0.42, 0.585], [0.56, 0.602], [0.9, 0.588], [0.97, 0.552], [1, 0.47]]),
    bottom: along([[0, 0.48], [0.05, 0.4], [0.9, 0.385], [0.97, 0.4], [1, 0.47]]),
    square: 3.8, lean: 0.06,
  });
  const shellPaint = livery(THREE, shell, TEAL, (ctx, on) => {
    // an orange back with a zigzag edge, like the plates of something with scales
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.moveTo(on.x(0.25) - on.w(0.09, 0.5), on.y(0));
    for (let i = 0; i <= 14; i++) ctx.lineTo(on.x(0.25) - on.w(i % 2 ? 0.075 : 0.115, 0.5), on.y(i / 14));
    for (let i = 14; i >= 0; i--) ctx.lineTo(on.x(0.25) + on.w(i % 2 ? 0.075 : 0.115, 0.5), on.y(i / 14));
    ctx.fill();
    // scales down each side
    ctx.strokeStyle = "rgba(4,60,70,0.55)";
    ctx.lineWidth = 2.2;
    for (const mid of [0, 0.5, 1])
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(on.x(mid) + (row - 1) * on.w(0.05, 0.5), on.y(0.08 + (i + (row % 2) * 0.5) * 0.095), on.h(0.045), 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
    // two nostrils on the bonnet
    ctx.fillStyle = "#06343b";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(on.x(0.25) + side * on.w(0.045, 0.92), on.y(0.93), on.w(0.018, 0.92), on.h(0.022), 0, 0, TAU);
      ctx.fill();
    }
  }, { seed: 67 });
  const body = new THREE.Mesh(shell, kit.paint(0, { map: shellPaint, flake: 0.25, gloss: 0.34 }));
  toy.body.add(body);
  toy.panel(body, { give: 0.08 });

  const WINDOWS = [];
  const cabin = pod(THREE, {
    length: 0.32, z: -0.02, around: 32, along: 20,
    half: along([[0, 0], [0.06, 0.175], [0.5, 0.19], [0.86, 0.18], [1, 0.12]]),
    top: along([[0, 0.58], [0.08, 0.735], [0.3, 0.75], [0.7, 0.745], [0.82, 0.72], [1, 0.59]]),
    bottom: along([[0, 0.58], [0.05, 0.565], [1, 0.565]]),
    square: 3.8, lean: 0.16,
  });
  const cabinPaint = livery(THREE, cabin, TEAL, (ctx, on) => {
    const pane = (u0, u1, v0, v1, r) => {
      const box = [on.x(u0), on.y(v1), on.x(u1) - on.x(u0), on.y(v0) - on.y(v1)];
      WINDOWS.push(box);
      window_(ctx, ...box, [50, 26, 70], r);
    };
    pane(0.15, 0.35, 0.76, 0.975, 8);
    for (const [u0, u1] of [[0.015, 0.108], [0.392, 0.485]]) pane(u0, u1, 0.14, 0.72, 6);
    ctx.fillStyle = ORANGE;
    ctx.fillRect(on.x(0.25) - on.w(0.07, 0.5), on.y(0.72), on.w(0.14, 0.5), on.y(0.06) - on.y(0.72));
  }, { seed: 68 });
  const top = new THREE.Mesh(cabin, kit.paint(0, { map: cabinPaint, flake: 0.25, gloss: 0.34 }));
  toy.body.add(top);
  toy.panel(top, { give: 0.05 });

  // ---- its face: two angry eyes, and a mouth full of teeth
  const mouth = box(THREE, kit.dark(), [0.36, 0.1, 0.03], [0, 0.445, 0.418], 0.012);
  toy.body.add(mouth);
  const tooth = (x, y, down, size = 1) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.021 * size, 0.062 * size, 4), white);
    t.position.set(x, y, 0.437);
    t.rotation.set(down ? Math.PI : 0, Math.PI / 4, 0);
    toy.body.add(t);
    return t;
  };
  const teeth = [];
  for (let i = 0; i < 7; i++) teeth.push(tooth(-0.15 + i * 0.05, 0.468, true, i === 1 || i === 5 ? 1.35 : 1));
  for (let i = 0; i < 6; i++) teeth.push(tooth(-0.125 + i * 0.05, 0.42, false, 0.85));
  teeth.forEach((t, i) => toy.part(t, 1 + (i * 5) % 6, { sound: "plastic", heavy: 0.15 }));
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.add(orb(THREE, kit.lamp(0xffe23a, 2.2), [0.05, 0.032, 0.016], [side * 0.13, 0.545, 0.418]));
    eye.add(orb(THREE, kit.dark(), [0.014, 0.026, 0.008], [side * 0.118, 0.542, 0.434]));
    const brow = box(THREE, orange, [0.12, 0.022, 0.03], [side * 0.13, 0.578, 0.425], 0.008, [0, 0, side * -0.38]);
    toy.body.add(eye, brow);
    toy.lamps.push(eye.children[0]);
    toy.part(eye, side > 0 ? 3 : 5, { sound: "glass", heavy: 0.3 });
    toy.part(brow, side > 0 ? 2 : 4, { sound: "plastic", heavy: 0.2 });
    // a pipe up behind the cab on each side
    const stack = rod(THREE, chrome, 0.022, 0.24, [side * 0.2, 0.66, -0.2], "y", 12);
    toy.body.add(stack);
    toy.part(stack, side > 0 ? 3 : 6, { heavy: 0.5 });
  }
  // a row of plates down its back
  const plates = [];
  for (let i = 0; i < 5; i++) {
    const z = 0.12 - i * 0.115, tall = [0.07, 0.1, 0.085, 0.07, 0.055][i], base = i < 2 ? 0.745 : 0.585;
    const plate = fin(THREE, orange, [[z - 0.05, base - 0.01], [z + 0.012, base + tall], [z + 0.05, base - 0.01]], 0.016);
    toy.body.add(plate);
    plates.push(plate);
    toy.part(plate, [2, 4, 1, 5, 3][i], { sound: "plastic", heavy: 0.3 });
  }
  const bar = new THREE.Group();
  bar.add(rod(THREE, chrome, 0.016, 0.44, [0, 0.39, 0.445], "x", 10));
  for (const side of [-1, 1]) bar.add(rod(THREE, chrome, 0.014, 0.09, [side * 0.16, 0.4, 0.42], "z", 8));
  toy.body.add(bar);
  toy.part(bar, 4, { heavy: 0.7 });
  toy.part(mouth, 7, { sound: "plastic" });
  toy.part(top, 6, { sound: "plastic" });
  toy.part(body, 7, { sound: "plastic" });

  // ---- four pink tyres with bars across them, on blue hubs
  const corners = [[1, 0.27], [-1, 0.27], [-1, -0.27], [1, -0.27]];
  corners.forEach(([side, z], i) => {
    const w = wheel(THREE, kit, { radius: 0.2, width: 0.2, tyre: 0xff3f9a, rim: "dish", bright: blue, hub: blue, lugs: 13 });
    w.scale.x = side;
    w.position.set(side * 0.33, 0.2, z);
    toy.frame.add(w);
    toy.part(w, [4, 5, 6, 7][i], { sound: "rubber", heavy: 2.2, sag: { roll: side * (z > 0 ? -0.1 : -0.07), pitch: z > 0 ? 0.07 : -0.05, drop: 0.02 } });
  });

  for (const side of [-1, 1]) {
    toy.zone(side * 0.13, 0.55, 0.44);
    toy.zone(side * 0.14, 0.45, 0.45);
    toy.zone(side * 0.3, 0.3, 0.45);
  }
  toy.vents.push([0, 0.6, 0.3], [0.08, 0.6, 0.25]);
  toy.colours = [0x0fa6b8, 0x0fa6b8, 0xff3f9a, 0x7ee02a, 0xff7a1a, 0x2a7fe8];
  toy.stand = { height: 0.26, tilt: 0.1, forward: 0.03 };
  toy.onStage = (stage) => {
    const ctx = cabinPaint.image.getContext("2d");
    WINDOWS.forEach(([x, y, w, h], i) => {
      if (stage >= 5) {
        ctx.fillStyle = "#08090c";
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      } else if (stage >= 2 || i === 0) cracks(ctx, x, y, w, h, stage / 5, 90 + i * 7 + stage);
    });
    cabinPaint.needsUpdate = true;
  };
  return toy;
}

/* --------------------------------------------------------------- astronaut */

/** The astronaut: white, round and rubbery, one hand in the air, a red visor nothing can be seen behind. */
function astronaut(THREE, kit) {
  const toy = new Toy(THREE, "astronaut", { sound: "rubber", seed: 99 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf3f1ea, roughness: 0.62, metalness: 0, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff) });
  const grey = kit.plastic(0x9aa4b4, 0.5), dark = kit.dark();
  // he is rubber: he wobbles more, and longer, than anything made of metal
  toy.squash.stiffness = 190;
  toy.squash.damping = 6;
  toy.roll.stiffness = 70;
  toy.roll.damping = 4.5;
  toy.pitch.stiffness = 80;
  toy.pitch.damping = 5;

  // ---- boots, legs and the belt (these stay put on the plate; the rest of him sways)
  for (const side of [-1, 1]) {
    const boot = new THREE.Group();
    boot.add(box(THREE, white, [0.135, 0.095, 0.185], [side * 0.088, 0.062, 0.02], 0.04));
    boot.add(box(THREE, grey, [0.14, 0.026, 0.19], [side * 0.088, 0.015, 0.02], 0.012));
    toy.frame.add(boot);
    toy.part(boot, side > 0 ? 7 : 6, { sound: "rubber", heavy: 0.8, sag: side > 0 ? null : { roll: 0.12, drop: 0.02 } });
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.13, 8, 16), white);
    leg.position.set(side * 0.088, 0.2, 0);
    toy.body.add(leg);
    toy.body.add(orb(THREE, white, [0.076, 0.03, 0.076], [side * 0.088, 0.125, 0])); // the roll of the suit over the boot
  }
  // ---- the suit
  const suit = ball(THREE, 36, 26, (x, y, z) => [0.165 * Math.sign(x) * Math.abs(x) ** 0.8, 0.165 * y, 0.13 * Math.sign(z) * Math.abs(z) ** 0.85]);
  const chest = new THREE.Mesh(suit, white);
  chest.position.set(0, 0.44, 0);
  toy.body.add(chest);
  toy.panel(chest, { give: 0.05, chips: false });
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 10, 36), white);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.8, 1);
  belt.position.set(0, 0.325, 0);
  toy.body.add(belt);
  // what he wears on his chest: straps, a pocket, a pack with three buttons
  const pack = new THREE.Group();
  pack.add(box(THREE, white, [0.12, 0.085, 0.04], [0, 0.43, 0.125], 0.016));
  [0xff4136, 0xffd23a, 0x3aa0ff].forEach((colour, i) => pack.add(rod(THREE, kit.lamp(colour, 0.9), 0.011, 0.014, [-0.03 + i * 0.03, 0.418, 0.148], "z", 10)));
  pack.add(box(THREE, dark, [0.07, 0.022, 0.006], [0, 0.452, 0.146], 0.003));
  toy.body.add(pack);
  for (const side of [-1, 1]) {
    const strap = box(THREE, grey, [0.022, 0.17, 0.014], [side * 0.062, 0.515, 0.1], 0.006, [-0.42, 0, side * -0.28]);
    toy.body.add(strap);
  }
  const tank = new THREE.Group();
  tank.add(box(THREE, white, [0.23, 0.26, 0.1], [0, 0.46, -0.16], 0.04));
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.04, 0.06, 14), grey);
    nozzle.position.set(side * 0.06, 0.31, -0.165);
    tank.add(nozzle);
  }
  toy.body.add(tank);
  toy.nozzles = [[-0.06, 0.28, -0.165], [0.06, 0.28, -0.165]];

  // ---- arms: one hangs, one waves
  const arm = (side, up) => {
    const group = new THREE.Group(), shoulder = [side * 0.17, 0.53, 0];
    group.position.set(...shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.09, 8, 14), white);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.08, 8, 14), white);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.014, 8, 20), grey);
    const hand = new THREE.Group();
    hand.add(orb(THREE, white, [0.052, 0.056, 0.04], [0, 0, 0]));
    hand.add(orb(THREE, white, [0.02, 0.03, 0.022], [side * -0.045, -0.012, 0.012]));
    const elbow = new THREE.Group();
    if (up) {
      upper.position.set(side * 0.05, 0.05, 0);
      upper.rotation.z = side * -0.8;
      elbow.position.set(side * 0.1, 0.1, 0);
      lower.position.set(0, 0.07, 0);
      cuff.position.set(0, 0.125, 0);
      cuff.rotation.x = Math.PI / 2;
      hand.position.set(0, 0.185, 0);
    } else {
      upper.position.set(side * 0.03, -0.06, 0);
      upper.rotation.z = side * 0.35;
      elbow.position.set(side * 0.055, -0.125, 0.01);
      lower.position.set(side * 0.006, -0.06, 0.012);
      lower.rotation.x = -0.2;
      cuff.position.set(side * 0.008, -0.115, 0.022);
      cuff.rotation.x = Math.PI / 2 - 0.2;
      hand.position.set(side * 0.01, -0.165, 0.032);
    }
    elbow.add(lower, cuff, hand);
    group.add(upper, elbow, orb(THREE, grey, [0.058, 0.058, 0.058], [0, 0, 0]));
    toy.body.add(group);
    return { group, elbow };
  };
  const hanging = arm(1, false), waving = arm(-1, true);
  toy.part(hanging.group, 3, { sound: "rubber", heavy: 0.6 });
  toy.part(waving.group, 5, { sound: "rubber", heavy: 0.6 });

  // ---- the helmet, on a neck that gives
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  toy.body.add(head);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 10, 32), grey);
  collar.rotation.x = Math.PI / 2;
  toy.body.add(collar);
  collar.position.set(0, 0.595, 0);
  const shell = ball(THREE, 40, 30, (x, y, z) => [0.172 * x, 0.168 * y, 0.168 * z]);
  const helmet = new THREE.Mesh(shell, white);
  helmet.position.y = 0.125;
  head.add(helmet);
  toy.panel(helmet, { give: 0.04, chips: false });
  const visorGlass = new THREE.MeshPhysicalMaterial({ color: 0xd2122e, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.4, emissive: 0x5a0010, emissiveIntensity: 0.6 });
  const visor = new THREE.Mesh(ball(THREE, 32, 22, (x, y, z) => [0.132 * x, 0.12 * y, 0.075 * z]), visorGlass);
  visor.position.set(0, 0.118, 0.108);
  head.add(visor);
  // behind the visor it is dark, and two small lights look out
  const inside = orb(THREE, new THREE.MeshBasicMaterial({ color: 0x0a0b10 }), [0.122, 0.11, 0.05], [0, 0.118, 0.105]);
  inside.visible = false;
  head.add(inside);
  const eyes = new THREE.Group();
  for (const side of [-1, 1]) eyes.add(orb(THREE, kit.lamp(0x9fe8ff, 3), [0.014, 0.02, 0.008], [side * 0.042, 0.125, 0.152]));
  eyes.visible = false;
  head.add(eyes);
  const aerial = new THREE.Group();
  aerial.add(rod(THREE, grey, 0.006, 0.11, [0.1, 0.3, -0.02], "y", 6), orb(THREE, kit.lamp(0xff4136, 1.6), [0.016, 0.016, 0.016], [0.1, 0.36, -0.02]));
  aerial.rotation.z = -0.3;
  head.add(aerial);
  toy.part(aerial, 1, { sound: "plastic", heavy: 0.15 });
  toy.part(pack, 2, { sound: "plastic", heavy: 0.4 });
  toy.part(visor, 4, { sound: "glass", heavy: 0.4 });
  toy.part(tank, 7, { sound: "plastic" });
  toy.part(head, 7, { sound: "rubber", heavy: 1.2 });
  toy.part(chest, 7, { sound: "rubber" });

  for (const side of [-1, 1]) {
    toy.zone(side * 0.1, 0.42, 0.125);
    toy.zone(side * 0.11, 0.52, 0.11);
    toy.zone(side * 0.1, 0.68, 0.16);
  }
  toy.vents.push([0, 0.5, -0.2]);
  toy.colours = [0xf3f1ea, 0xf3f1ea, 0x9aa4b4, 0xd2122e, 0xffd23a];
  toy.stand = { height: 0.18, tilt: 0, forward: 0.36 };
  /** He does not blow up where he stands: his pack fires, and he leaves. */
  toy.ending = "launch";
  toy.onStage = (stage) => {
    if (stage >= 1 && stage <= 3) {
      visorGlass.map = crackedGlass(THREE, "#d2122e", stage / 3, 100 + stage);
      visorGlass.map.colorSpace = THREE.SRGBColorSpace;
      visorGlass.color.set(0xffffff);
      visorGlass.needsUpdate = true;
    }
    if (stage >= 4) inside.visible = eyes.visible = true;
  };
  // he waves, and his head nods on its neck when he is hit
  const nod = toy.squash;
  const update = toy.update.bind(toy);
  toy.update = (dt) => {
    update(dt);
    waving.elbow.rotation.z = Math.sin(toy.clock * 5.2) * 0.42;
    head.rotation.set(toy.pitch.value * 0.03, toy.yaw.value * 0.02, toy.roll.value * 0.05 + nod.value * 0.01);
    eyes.scale.y = Math.sin(toy.clock * 0.9) > 0.985 ? 0.1 : 1;
  };
  return toy;
}

/* ------------------------------------------------------------ all of them */

const MAKERS = { racer, offroader, hotrod, monster, astronaut };
/** The five, in the order he meets them. */
export const TOY_IDS = Object.keys(MAKERS);

/** Builds a toy by its name. `kit` is what toys are made of (materials(THREE)); one kit serves all. */
export function makeToy(THREE, kit, id) {
  const toy = MAKERS[id](THREE, kit);
  solid(toy.group);
  return toy;
}
export { materials };

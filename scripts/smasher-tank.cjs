#!/usr/bin/env node
// Draws the picture of Project Smasher's tank robot for the row of toys.
//
// The other toys of the game are photos of real toys (scripts/smasher-toys.py). The tank robot is a model built
// in the game itself (games/smasher/claude_fable_5_2/tankmodel.js), so its picture is taken of that model: as a
// tank, from the side the game shows it from, on nothing, cut to what it covers, 640 pixels wide.
//
//   node scripts/smasher-tank.cjs            writes games/smasher/claude_fable_5_2/art/tank.webp
//   node scripts/smasher-tank.cjs robot.webp "form=1"      another pose, to another file, to look at
//
// It prints the picture's size: sim.js names it (TOYS, the tank's `pixels`).
//
// Needs Playwright with Chromium. Without a graphics card it draws in software.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const GAME = "/games/smasher/claude_fable_5_2/";
const PAGE = `<!doctype html><meta charset="utf-8"><title>tank</title><canvas id="c" width="1920" height="1280"></canvas>
<script type="module">
import * as THREE from "${GAME}lib/three.bundle.js";
import { TankModel } from "${GAME}tankmodel.js";
const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
// the light of the game's hall: a sky all round, and a sun from the upper left
scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd5e6, 1.3));
const sun = new THREE.DirectionalLight(0xfffbf4, 3);
sun.position.set(-8.4, 14.4, 11);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 60 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.012;
scene.add(sun, sun.target);
const model = new TankModel(THREE);
scene.add(model.group);
const form = num("form", 0);
const pose = { form, gun: num("gun", 0.14), aim: null, recoil: 0, rock: 0, lit: { muzzle: 0.7 * (1 - form), nose: 0.9, eyes: form, hands: [0.6 * form, 0.6 * form], feet: 0.8 } };
for (let i = 0; i < 6; i++) model.pose(pose);
// (the glow round its lamps is light added to what lies behind it, and here nothing does: the lamps themselves stay lit)
model.group.traverse((thing) => {
  if (thing.isSprite) thing.visible = false;
});
const camera = new THREE.PerspectiveCamera(20, canvas.width / canvas.height, 0.1, 200);
const yaw = (num("yaw", 24) * Math.PI) / 180, pitch = (num("pitch", 13) * Math.PI) / 180, far = 17 + 6 * form, at = new THREE.Vector3(0.2, 0.85 + 1.5 * form, 0);
camera.position.set(at.x - Math.sin(yaw) * Math.cos(pitch) * far, at.y + Math.sin(pitch) * far, at.z + Math.cos(yaw) * Math.cos(pitch) * far);
camera.lookAt(at);
renderer.render(scene, camera);
// cut to what it covers, with a little air, and make it 640 wide
const whole = document.createElement("canvas");
whole.width = canvas.width;
whole.height = canvas.height;
const pen = whole.getContext("2d", { willReadFrequently: true });
pen.drawImage(canvas, 0, 0);
const data = pen.getImageData(0, 0, whole.width, whole.height).data;
let x0 = whole.width, x1 = 0, y0 = whole.height, y1 = 0;
for (let y = 0; y < whole.height; y++)
  for (let x = 0; x < whole.width; x++)
    if (data[(y * whole.width + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
const air = 6, w = x1 - x0 + 1 + 2 * air, h = y1 - y0 + 1 + 2 * air, wide = 640, high = Math.round((wide * h) / w);
const small = document.createElement("canvas");
small.width = wide;
small.height = high;
const brush = small.getContext("2d");
brush.imageSmoothingQuality = "high";
brush.drawImage(whole, x0 - air, y0 - air, w, h, 0, 0, wide, high);
window.__picture = { size: [wide, high], webp: small.toDataURL("image/webp", 0.9), covered: x1 > x0 };
</script>`;

(async () => {
  const [out = path.join(ROOT, GAME, "art/tank.webp"), query = ""] = process.argv.slice(2);
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://x").pathname);
    if (name === "/") {
      response.writeHead(200, { "content-type": "text/html" });
      return response.end(PAGE);
    }
    const file = path.join(ROOT, name);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404);
      return response.end();
    }
    response.writeHead(200, { "content-type": "text/javascript" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  let failed = "";
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => (failed ||= String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/?${query}`);
    await page.waitForFunction(() => window.__picture, null, { timeout: 120000 });
    const picture = await page.evaluate(() => window.__picture);
    if (!picture.covered || !picture.webp.startsWith("data:image/webp")) failed ||= "nothing was drawn, or this browser writes no WebP";
    else {
      fs.writeFileSync(out, Buffer.from(picture.webp.split(",")[1], "base64"));
      console.log(`${path.relative(ROOT, path.resolve(out))}: ${picture.size[0]} x ${picture.size[1]} pixels, ${fs.statSync(out).size} bytes`);
    }
  } catch (e) {
    failed ||= String(e);
  } finally {
    await browser.close();
    server.close();
  }
  if (failed) {
    console.error(failed);
    process.exit(1);
  }
})();

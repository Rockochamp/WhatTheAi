#!/usr/bin/env node
// Builds the two libraries the game ships with, so that it loads nothing from
// another site:
//
//   three.bundle.js               three.js (MIT) and one of its add-ons, for drawing
//   physics.bundle.js             Rapier 2D (Apache-2.0), the rigid-body engine
//   rapier2d-simd-<version>.wasm  Rapier's WebAssembly, as files of their own:
//   rapier2d-<version>.wasm       the fast build and the one for older browsers
//
// Rapier's "compat" packages carry their WebAssembly inside the script as
// base64, which makes the script a third larger than it has to be and keeps a
// browser from compiling it while it arrives. Here the WebAssembly is taken
// out into files, and the script fetches one from beside itself (or reads it
// from disk under Node, where the tests run the same physics).
//
//   npm install && npm run build:lib      (in this edition's folder)
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const modules = path.join(root, "node_modules");
const version = (name) => JSON.parse(readFileSync(path.join(modules, name, "package.json"), "utf8")).version;

/* ------------------------------------------------------------------ three */
await build({
  entryPoints: [path.join(here, "three.entry.mjs")],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "linked",
  outfile: path.join(here, "three.bundle.js"),
});
copyFileSync(path.join(modules, "three", "LICENSE"), path.join(here, "THREE-LICENSE.txt"));

/* ----------------------------------------------------------------- rapier */
// Rapier comes in two builds of the same code: one for every browser, and one
// that uses WebAssembly's SIMD instructions and gets through a collapsing wall
// about twice as fast. Their scripts differ only in the names a minifier gave
// things; what differs is the WebAssembly. So the game ships one script and
// both WebAssembly files, and the script takes the fast one where the browser
// can run it (every browser since 2023).
const rapier = version("@dimforge/rapier2d-compat");
if (version("@dimforge/rapier2d-simd-compat") !== rapier) throw new Error("the two builds of Rapier are not the same version");
// The one place where the script unpacks its WebAssembly: <base64 helper>.toByteArray("…").buffer
const embedded = /[A-Za-z_$][\w$]*\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/g;
function unpack(name) {
  const source = readFileSync(path.join(modules, name, "dist/rapier.mjs"), "utf8");
  const found = [...source.matchAll(embedded)];
  if (found.length !== 1) throw new Error(`${name}: expected it to unpack its WebAssembly in one place, found ${found.length}`);
  const wasm = Buffer.from(found[0][1], "base64");
  if (wasm.readUInt32LE(0) !== 0x6d736100) throw new Error(`${name}: what was taken out is not WebAssembly`);
  return { source, wasm };
}
const plain = unpack("@dimforge/rapier2d-compat");
const fast = unpack("@dimforge/rapier2d-simd-compat");
// One script for both only works while both ask for, and offer, exactly the same things.
const face = (wasm) => {
  const module = new WebAssembly.Module(wasm);
  return JSON.stringify([WebAssembly.Module.imports(module), WebAssembly.Module.exports(module)].map((list) => list.map((item) => `${item.module ?? ""}.${item.name}:${item.kind}`).sort()));
};
if (face(plain.wasm) !== face(fast.wasm)) throw new Error("the two builds of Rapier no longer fit the same script");
const names = { plain: `rapier2d-${rapier}.wasm`, fast: `rapier2d-simd-${rapier}.wasm` };
writeFileSync(path.join(here, names.plain), plain.wasm);
writeFileSync(path.join(here, names.fast), fast.wasm);
// The smallest module that uses a SIMD instruction: a browser that accepts it can run the fast build.
const SIMD_PROBE = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11];
const source =
  plain.source.replace(embedded, "(yield __wasmBesideThisFile())") +
  `
/** Where Rapier's WebAssembly comes from: one of the two files beside this script. A browser is given its address and compiles it as it arrives; Node reads it. */
async function __wasmBesideThisFile() {
  const simd = WebAssembly.validate(new Uint8Array(${JSON.stringify(SIMD_PROBE)}));
  const url = new URL(simd ? "./${names.fast}" : "./${names.plain}", import.meta.url);
  if (url.protocol === "file:") return (await import("node:fs/promises")).readFile(url);
  return url;
}
`;
const banner = `/* Rapier 2D ${rapier} (https://rapier.rs), © Dimforge, Apache-2.0: see RAPIER-LICENSE.txt. Its WebAssembly is beside this file: ${names.fast} for browsers with SIMD, ${names.plain} for the others. */`;
await build({
  stdin: { contents: source, resolveDir: here, loader: "js" },
  bundle: true,
  minify: false, // the package is minified as it comes
  format: "esm",
  target: "es2020",
  platform: "neutral",
  external: ["node:fs/promises"],
  banner: { js: banner },
  outfile: path.join(here, "physics.bundle.js"),
});
copyFileSync(path.join(modules, "@dimforge/rapier2d-compat/LICENSE"), path.join(here, "RAPIER-LICENSE.txt"));

const size = (file) => `${(readFileSync(path.join(here, file)).length / 1024).toFixed(0)} KB`;
console.log(`three ${version("three")}: three.bundle.js ${size("three.bundle.js")}`);
const sum = (wasm) => createHash("sha256").update(wasm).digest("hex").slice(0, 16);
console.log(`rapier2d ${rapier}: physics.bundle.js ${size("physics.bundle.js")}, ${names.fast} ${size(names.fast)} (sha256 ${sum(fast.wasm)}…), ${names.plain} ${size(names.plain)} (sha256 ${sum(plain.wasm)}…)`);

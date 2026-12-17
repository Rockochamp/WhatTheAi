#!/usr/bin/env node
// Builds the one library the game ships with, so that it loads nothing from
// another site:
//
//   three.bundle.js   three.js (MIT) and the add-ons the game uses: rounded
//                     boxes, merged meshes, and the passes that make what is
//                     bright glow
//
//   npm install && npm run build:lib      (in this edition's folder)
import { build } from "esbuild";
import { readFileSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const modules = path.join(path.resolve(here, ".."), "node_modules");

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

const version = JSON.parse(readFileSync(path.join(modules, "three", "package.json"), "utf8")).version;
console.log(`three ${version}: three.bundle.js ${(readFileSync(path.join(here, "three.bundle.js")).length / 1024).toFixed(0)} KB`);

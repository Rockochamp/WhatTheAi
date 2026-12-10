#!/usr/bin/env node
// Draws the pictures the site has as an app on a phone's Home Screen.
//
// A phone asks for the icon in its own sizes and cuts it to its own shape, so
// the 48 pixels of images/favicon.ico are not enough. Here the same wizard is
// drawn from his vector original (images/app/wizard.svg) on the site's paper:
//
//   images/app/touch-180.png     what an iPhone or iPad puts on the Home Screen
//   images/app/icon-192.png      what Android and a computer show for the app
//   images/app/icon-512.png      the same, large (the screen an app opens with)
//   images/app/maskable-512.png  for Android, which cuts icons to a circle or a
//                                squircle: the wizard keeps clear of the edge
//
//   node scripts/app-icons.cjs
//
// The pages name these files (scripts/build-guides.py, APP) and so does
// /app.webmanifest. Draw them again only when the wizard or the paper changes.
//
// The wizard is the "man mage" of Twemoji (twitter/twemoji 14.0.2,
// assets/svg/1f9d9-200d-2642-fe0f.svg), © Twitter, Inc and other contributors,
// licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
//
// Needs Playwright with Chromium (`npm install playwright`, or the one a
// Claude Code cloud session already has). Nothing is fetched from the network.
const { chromium } = require("playwright");
const { mkdirSync, readFileSync } = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "images/app");
/** The page's colour in its light look (css/site.css, --page). */
const PAPER = "#eef0f7";
const WIZARD = readFileSync(path.join(OUT, "wizard.svg"), "utf8");

// `part` is how much of the picture's side the wizard takes. He stands on its lower edge, as a
// portrait does. Where a phone cuts the picture round he is smaller, so that his hat and his staff
// stay inside the circle; what the circle takes is the corners of his robe.
const PICTURES = [
  { file: "touch-180.png", size: 180, part: 0.84 },
  { file: "icon-192.png", size: 192, part: 0.84 },
  { file: "icon-512.png", size: 512, part: 0.84 },
  { file: "maskable-512.png", size: 512, part: 0.7 },
];

const sheet = ({ size, part }) => `<!doctype html><meta charset="utf-8"><style>
  html, body { margin: 0; width: ${size}px; height: ${size}px; background: ${PAPER}; overflow: hidden; }
  body { display: grid; place-items: end center; }
  svg { display: block; width: ${Math.round(size * part)}px; height: ${Math.round(size * part)}px; }
</style>${WIZARD}`;

(async () => {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const picture of PICTURES) {
    const page = await browser.newPage({ viewport: { width: picture.size, height: picture.size }, deviceScaleFactor: 1 });
    await page.setContent(sheet(picture));
    await page.screenshot({ path: path.join(OUT, picture.file) });
    await page.close();
    console.log(`${picture.file}: ${picture.size}×${picture.size}`);
  }
  await browser.close();
})();

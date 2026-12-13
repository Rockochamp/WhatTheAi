#!/usr/bin/env node
// Measures what a light-speed shot of Project Smasher sounds like, for whoever cannot listen to it.
//
// The sounds are made in the browser (games/smasher/claude_fable_5_2/lightsound.js). This script renders a whole
// shot at the full pull without a loudspeaker, faster than it plays, through the same chain the page plays into
// (js/fable/kit.js: two gains of 0.9 and a compressor), and prints how loud each part of it is: all of it, and what
// of it lies in the range a phone's loudspeaker gives (250 Hz to 8 kHz). It ends with an error if anything would be
// cut off at full scale, if the moment before the toy arrives is not silent, or if the hit is not a good deal
// louder than the flight that led up to it.
//
//   node scripts/smasher-sounds.cjs             the numbers
//   node scripts/smasher-sounds.cjs shot.wav    and the shot as a sound file, to listen to
//
// What it cannot say is whether the sounds are any good: that takes ears.
//
// Needs Playwright with Chromium.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const RATE = 48000;
// The shot, in seconds: two of pulling, then the launch, the flight as the page shows it, the film standing still,
// the hit, and the picture going white.
const PULL = 2.1, FLIGHT = 4.2, HOLD = 0.42, WHITE = 0.9, LENGTH = 15;
const PARTS = [
  ["the sling is pulled", 0.05, PULL],
  ["the launch", PULL, PULL + 0.4],
  ["the flight, first half", PULL + 0.4, PULL + FLIGHT / 2],
  ["the flight, last second", PULL + FLIGHT - 1, PULL + FLIGHT],
  ["the moment before", PULL + FLIGHT + 0.06, PULL + FLIGHT + HOLD],
  ["the hit, first 0.3 s", PULL + FLIGHT + HOLD, PULL + FLIGHT + HOLD + 0.3],
  ["the hit, to 1.5 s", PULL + FLIGHT + HOLD + 0.3, PULL + FLIGHT + HOLD + 1.5],
  ["the white, ears ringing", PULL + FLIGHT + HOLD + WHITE + 0.4, PULL + FLIGHT + HOLD + WHITE + 2],
  ["what is left", PULL + FLIGHT + HOLD + 4, LENGTH],
];

(async () => {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://x").pathname);
    if (name === "/") {
      response.writeHead(200, { "content-type": "text/html" });
      return response.end("<!doctype html><title>sounds</title>");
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
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const heard = await page.evaluate(
      async ({ RATE, PULL, FLIGHT, HOLD, WHITE, LENGTH, PARTS }) => {
        const { LightSound } = await import("/games/smasher/claude_fable_5_2/lightsound.js");
        const ctx = new OfflineAudioContext(2, RATE * LENGTH, RATE);
        // what the page plays into (js/fable/kit.js)
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.18;
        const master = ctx.createGain(), fx = ctx.createGain();
        master.gain.value = fx.gain.value = 0.9;
        fx.connect(master).connect(limiter).connect(ctx.destination);
        const noise = ctx.createBuffer(1, RATE, RATE), grains = noise.getChannelData(0);
        for (let i = 0; i < RATE; i++) grains[i] = Math.random() * 2 - 1;
        const light = new LightSound(ctx, fx, noise);
        // the cues, each given at its moment as the page gives them
        const at = (t, cue) => void ctx.suspend(t).then(() => (cue(), ctx.resume()));
        for (let i = 0; i <= 120; i++) at(0.05 + i / 60, () => light.charge(Math.min(1, i / 100)));
        at(PULL, () => (light.launch(1), light.flight(FLIGHT, 1)));
        at(PULL + FLIGHT, () => light.hush());
        at(PULL + FLIGHT + HOLD, () => light.hit(1));
        at(PULL + FLIGHT + HOLD + WHITE, () => light.white(2.2));
        const shot = await ctx.startRendering();
        // the same through a filter that lets through what a phone's loudspeaker gives
        const narrow = new OfflineAudioContext(2, RATE * LENGTH, RATE), source = narrow.createBufferSource();
        source.buffer = shot;
        let last = source;
        for (const [type, frequency] of [["highpass", 250], ["highpass", 250], ["lowpass", 8000], ["lowpass", 8000]]) {
          const filter = narrow.createBiquadFilter();
          filter.type = type;
          filter.frequency.value = frequency;
          last = last.connect(filter);
        }
        last.connect(narrow.destination);
        source.start();
        const phone = await narrow.startRendering();
        const level = (buffer, from, to) => {
          let sum = 0, n = 0;
          for (let c = 0; c < 2; c++) {
            const data = buffer.getChannelData(c);
            for (let i = Math.floor(from * RATE); i < Math.min(data.length, Math.floor(to * RATE)); i++, n++) sum += data[i] * data[i];
          }
          return 10 * Math.log10(sum / Math.max(1, n) + 1e-12);
        };
        let peak = 0, full = 0;
        for (let c = 0; c < 2; c++)
          for (const v of shot.getChannelData(c)) {
            peak = Math.max(peak, Math.abs(v));
            if (Math.abs(v) >= 0.999) full++;
          }
        const samples = new Int16Array(shot.length * 2);
        for (let c = 0; c < 2; c++) shot.getChannelData(c).forEach((v, i) => (samples[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767));
        let text = "";
        const bytes = new Uint8Array(samples.buffer);
        for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { peak, full, parts: PARTS.map(([name, from, to]) => ({ name, from, to, all: level(shot, from, to), phone: level(phone, from, to) })), wav: btoa(text), cues: light.said };
      },
      { RATE, PULL, FLIGHT, HOLD, WHITE, LENGTH, PARTS },
    );

    console.log("A light-speed shot at the full pull, as the page plays it. Levels in dB below full scale (RMS).\n");
    console.log("  seconds        part                          all    250 Hz-8 kHz");
    for (const part of heard.parts) console.log(`  ${part.from.toFixed(2).padStart(5)}-${part.to.toFixed(2).padStart(5)}    ${part.name.padEnd(26)} ${part.all.toFixed(1).padStart(7)}    ${part.phone.toFixed(1).padStart(7)}`);
    console.log(`\n  highest sample: ${(20 * Math.log10(heard.peak)).toFixed(1)} dB (${heard.peak.toFixed(3)}); samples at full scale: ${heard.full}`);
    console.log(`  cues: ${heard.cues.map(([cue, at]) => `${cue} ${at}`).join(", ")}`);
    const of = (name) => heard.parts.find((part) => part.name === name);
    const wrong = [];
    if (heard.full || heard.peak > 0.97) wrong.push("it would be cut off at full scale");
    if (of("the moment before").all > -70) wrong.push("the moment before the toy arrives is not silent");
    if (of("the hit, first 0.3 s").phone < of("the flight, last second").phone + 6) wrong.push("the hit is not much louder than the flight before it, in the range a phone gives");
    if (of("the hit, first 0.3 s").phone < -24) wrong.push("the hit is faint in the range a phone gives");
    if (process.argv[2]) {
      const data = Buffer.from(heard.wav, "base64"), head = Buffer.alloc(44);
      head.write("RIFF", 0);
      head.writeUInt32LE(36 + data.length, 4);
      head.write("WAVEfmt ", 8);
      head.writeUInt32LE(16, 16);
      head.writeUInt16LE(1, 20);
      head.writeUInt16LE(2, 22);
      head.writeUInt32LE(RATE, 24);
      head.writeUInt32LE(RATE * 4, 28);
      head.writeUInt16LE(4, 32);
      head.writeUInt16LE(16, 34);
      head.write("data", 36);
      head.writeUInt32LE(data.length, 40);
      fs.writeFileSync(process.argv[2], Buffer.concat([head, data]));
      console.log(`  written: ${process.argv[2]}`);
    }
    if (wrong.length) {
      console.error("\nNot as it should be: " + wrong.join("; ") + ".");
      process.exitCode = 1;
    } else console.log("\nNothing is cut off, the moment before the toy arrives is silent, and the hit is the loudest thing by far.");
  } finally {
    await browser.close();
    server.close();
  }
})();

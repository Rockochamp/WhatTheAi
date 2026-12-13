#!/usr/bin/env node
// Measures what Project Smasher's tank robot sounds like, for whoever cannot listen to it.
//
// The sounds are made in the browser (games/smasher/claude_fable_5_2/tanksound.js). This script plays a round of
// them without a loudspeaker, faster than they sound: the tank drives up, fires, its shell goes off, it folds up
// into the robot, the two lasers hum and then cut a wall of wood, a few blocks of every material turn into
// their notes, and it folds down again. All of it goes through the same chain the page plays into
// (js/fable/kit.js: two gains of 0.9 and a compressor). It prints how loud each part is: all of it, and what of it
// lies in the range a phone's loudspeaker gives (250 Hz to 8 kHz). It ends with an error if anything would be cut
// off at full scale, if the cannon is not the loudest thing, if the lasers at work are no louder than the lasers
// idling, if any material's note is too faint for a phone, or if anything goes on sounding after the end.
//
//   node scripts/smasher-tank-sounds.cjs             the numbers
//   node scripts/smasher-tank-sounds.cjs tank.wav    and the round as a sound file, to listen to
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
const STUFF = ["styrofoam", "wood", "concrete", "steel", "gold"];
// The round, in seconds.
const DRIVE = 0.2, FIRE = 2, BURST = 2.8, UP = 4.5, TURN = 1.8, HUM = 7.2, CUT = 8.4, OFF = 10.4, NOTES = 11, DOWN = 13.6, LENGTH = 17.5;
const PARTS = [
  ["the tank drives up", DRIVE + 0.1, DRIVE + 1.1],
  ["the cannon, first 0.3 s", FIRE, FIRE + 0.3],
  ["the shell goes off, first 0.3 s", BURST, BURST + 0.3],
  ["the shell goes off, to 1.5 s", BURST + 0.3, BURST + 1.5],
  ["it folds up", UP, UP + TURN * 0.9],
  ["the robot comes on", UP + TURN * 0.93, UP + TURN * 0.93 + 0.5],
  ["the lasers hum", HUM + 0.3, CUT],
  ["the lasers cut wood", CUT + 0.2, OFF],
  ...STUFF.map((stuff, i) => [`five notes of ${stuff}`, NOTES + i * 0.5, NOTES + i * 0.5 + 0.5]),
  ["it folds down", DOWN, DOWN + TURN],
  ["the tank's motor turns over", DOWN + TURN, DOWN + TURN + 0.6],
  ["what is left", LENGTH - 0.8, LENGTH],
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
      async ({ RATE, STUFF, DRIVE, FIRE, BURST, UP, TURN, HUM, CUT, OFF, NOTES, DOWN, LENGTH, PARTS }) => {
        const game = "/games/smasher/claude_fable_5_2/";
        const { TankSound } = await import(game + "tanksound.js");
        const { noteOf } = await import(game + "tank.js");
        const { materialOf } = await import(game + "sim.js");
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
        const tank = new TankSound(ctx, fx, noise);
        // the cues, each given at its moment as the page gives them: those that last, with every picture
        const at = (t, cue) => void ctx.suspend(t).then(() => (cue(), ctx.resume()));
        for (let i = 0; i <= 72; i++) at(DRIVE + i / 60, () => tank.roll(i < 72 ? Math.max(0.25, 1 - i / 60) : 0));
        at(FIRE, () => (tank.fire(), tank.whizz(0.12, 0.03)));
        at(BURST, () => tank.burst(1));
        at(UP, () => tank.turn(true, TURN));
        for (let t = HUM; t < OFF; t += 1 / 60) at(t, () => tank.beam(1, t >= CUT ? 1 : 0));
        // a wall of wood, cut from its foot to its top and down again: a dozen blocks a second are heard
        // (a moment off the pictures' own times: no two cues can be given in the same instant here)
        for (let i = 0, t = CUT + 0.057; t < OFF - 0.1; i++, t += 1 / 12) at(t, () => tank.note(noteOf(materialOf("wood"), 3 * Math.abs(Math.sin(i / 5)), 3), "wood", Math.sin(i) * 0.5));
        at(OFF, () => tank.beam(0));
        STUFF.forEach((stuff, k) => {
          for (let i = 0; i < 5; i++) at(NOTES + k * 0.5 + i * 0.08, () => tank.note(noteOf(materialOf(stuff), 0.6 * i, 3), stuff, 0));
        });
        at(DOWN, () => tank.turn(false, TURN));
        const round = await ctx.startRendering();
        // the same through a filter that lets through what a phone's loudspeaker gives
        const narrow = new OfflineAudioContext(2, RATE * LENGTH, RATE), source = narrow.createBufferSource();
        source.buffer = round;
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
        let peak = 0, peakAt = 0, full = 0;
        for (let c = 0; c < 2; c++)
          round.getChannelData(c).forEach((v, i) => {
            if (Math.abs(v) > peak) [peak, peakAt] = [Math.abs(v), i / RATE];
            if (Math.abs(v) >= 0.999) full++;
          });
        const samples = new Int16Array(round.length * 2);
        for (let c = 0; c < 2; c++) round.getChannelData(c).forEach((v, i) => (samples[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767));
        let text = "";
        const bytes = new Uint8Array(samples.buffer);
        for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { peak, peakAt, full, parts: PARTS.map(([name, from, to]) => ({ name, from, to, all: level(round, from, to), phone: level(phone, from, to) })), wav: btoa(text), cues: tank.said };
      },
      { RATE, STUFF, DRIVE, FIRE, BURST, UP, TURN, HUM, CUT, OFF, NOTES, DOWN, LENGTH, PARTS },
    );

    console.log("A round with the tank robot, as the page plays it. Levels in dB below full scale (RMS).\n");
    console.log("  seconds        part                               all    250 Hz-8 kHz");
    for (const part of heard.parts) console.log(`  ${part.from.toFixed(2).padStart(5)}-${part.to.toFixed(2).padStart(5)}    ${part.name.padEnd(31)} ${part.all.toFixed(1).padStart(7)}    ${part.phone.toFixed(1).padStart(7)}`);
    console.log(`\n  highest sample: ${(20 * Math.log10(heard.peak)).toFixed(1)} dB (${heard.peak.toFixed(3)}) at ${heard.peakAt.toFixed(3)} s; samples at full scale: ${heard.full}`);
    console.log(`  cues: ${heard.cues.map(([cue, at]) => `${cue} ${at}`).join(", ")}`);
    const of = (name) => heard.parts.find((part) => part.name === name);
    const wrong = [];
    const cannon = of("the cannon, first 0.3 s"), burst = of("the shell goes off, first 0.3 s"), hum = of("the lasers hum"), cut = of("the lasers cut wood");
    if (heard.full || heard.peak > 0.97) wrong.push("it would be cut off at full scale");
    for (const part of [cannon, burst]) if (part.phone < -20) wrong.push(`${part.name}: faint in the range a phone gives`);
    for (const part of heard.parts) if (part !== cannon && part !== burst && part.phone > Math.max(cannon.phone, burst.phone) - 1) wrong.push(`${part.name} is as loud as the cannon`);
    if (hum.phone > cannon.phone - 8) wrong.push("the lasers' hum is nearly as loud as the cannon");
    if (hum.phone < -40) wrong.push("the lasers' hum is too faint for a phone");
    if (cut.phone < hum.phone + 2) wrong.push("the lasers at work are no louder than the lasers idling");
    for (const stuff of STUFF) if (of(`five notes of ${stuff}`).phone < -36) wrong.push(`the notes of ${stuff} are too faint for a phone`);
    for (const name of ["it folds up", "it folds down", "the tank drives up"]) if (of(name).phone < -38) wrong.push(`${name}: too faint for a phone`);
    if (of("what is left").all > -70) wrong.push("something goes on sounding after the end");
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
    } else console.log("\nNothing is cut off, the cannon and its shell are the loudest things, the lasers are heard and louder at work, and every material's notes come through on a phone.");
  } finally {
    await browser.close();
    server.close();
  }
})();

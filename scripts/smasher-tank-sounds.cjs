#!/usr/bin/env node
// Measures what Project Smasher's tank robot sounds like, for whoever cannot listen to it.
//
// The sounds are made in the browser (games/smasher/claude_fable_5_2/tanksound.js, and for the megaton's blow
// lightsound.js). This script plays a round of them without a loudspeaker, faster than they sound: the tank drives
// up and fires; its rod bores into the wall, block after block; everything is cut off; the charge goes off and its
// fireball swells; all is white, and the thunder rolls on. Then the tank folds up into the robot, the two lasers
// come on and cut a wall of wood, a few blocks of every material turn into their notes, and it folds down again.
// All of it goes through the same chain the page plays into (js/fable/kit.js: two gains of 0.9 and a compressor).
// It prints how loud each part is: all of it, and what of it lies in the range a phone's loudspeaker gives (250 Hz
// to 8 kHz). It ends with an error if anything would be cut off at full scale, if the megaton is not the loudest
// thing, if the silence before it is no silence, if the boring or the swelling does not grow, if the lasers at work
// are no louder than the lasers idling, if any material's note is too faint for a phone, or if anything goes on
// sounding after the end.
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
const DRIVE = 0.2, FIRE = 2, BORE = 2.15, BORES = 2.2, HUSH = BORE + BORES, SWELL = HUSH + 0.85, SWELLS = 3.9, BLOW = SWELL + 3.4, THUNDER = 7.5;
const UP = 17.5, TURN = 1.8, HUM = UP + 2.7, CUT = HUM + 1.2, OFF = CUT + 2, NOTES = OFF + 0.8, DOWN = NOTES + 2.6, LENGTH = DOWN + 3.9;
const PARTS = [
  ["the tank drives up", DRIVE + 0.1, DRIVE + 1.1],
  ["the cannon, first 0.15 s", FIRE, FIRE + 0.15],
  ["the cannon, first 0.5 s", FIRE, FIRE + 0.5],
  ["the rod bores, first half", BORE + 0.1, BORE + BORES / 2],
  ["the rod bores, second half", BORE + BORES / 2, HUSH],
  ["the silence before", HUSH + 0.15, SWELL - 0.02],
  ["the fireball swells, first third", SWELL + 0.3, SWELL + (BLOW - SWELL) / 3],
  ["the fireball swells, last third", BLOW - (BLOW - SWELL) / 3, BLOW],
  ["the megaton, first 0.15 s", BLOW + 0.05, BLOW + 0.2],
  ["the megaton, first 0.5 s", BLOW + 0.05, BLOW + 0.55],
  ["the megaton, to 2 s", BLOW + 0.55, BLOW + 2],
  ["its thunder, 2 to 4 s", BLOW + 2, BLOW + 4],
  ["its thunder, 4 to 7 s", BLOW + 4, BLOW + 7],
  ["it folds up", UP, UP + TURN * 0.9],
  ["the robot comes on", UP + TURN * 0.93, UP + TURN * 0.93 + 0.5],
  ["the lasers come on", HUM, HUM + 0.3],
  ["the lasers idle", HUM + 0.3, CUT],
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
      async ({ RATE, STUFF, DRIVE, FIRE, BORE, BORES, HUSH, SWELL, SWELLS, BLOW, THUNDER, UP, TURN, HUM, CUT, OFF, NOTES, DOWN, LENGTH, PARTS }) => {
        const game = "/games/smasher/claude_fable_5_2/";
        const { TankSound } = await import(game + "tanksound.js");
        const { LightSound } = await import(game + "lightsound.js");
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
        const tank = new TankSound(ctx, fx, noise), light = new LightSound(ctx, fx, noise);
        // the cues, each given at its moment as the page gives them: those that last, with every picture. (The
        // rendering can be halted once for every 128 samples of it: cues that fall into the same are given together.)
        const due = new Map();
        const at = (t, cue) => {
          const slot = Math.ceil((t * RATE) / 128);
          if (!due.has(slot)) due.set(slot, []);
          due.get(slot).push(cue);
        };
        const schedule = () => {
          for (const [slot, cues] of due)
            ctx.suspend((slot * 128) / RATE).then(() => {
              for (const cue of cues) cue();
              ctx.resume();
            });
        };
        for (let i = 0; i <= 72; i++) at(DRIVE + i / 60, () => tank.roll(i < 72 ? Math.max(0.25, 1 - i / 60) : 0));
        at(FIRE, () => (tank.fire(), tank.whizz(0.12, 0.03)));
        // the rod in the wall: eleven blocks give way to it, as in a wall of 300; then the page cuts everything off
        at(BORE, () => tank.bore(BORES));
        for (let i = 0; i < 11; i++) at(BORE + 0.013 + (i * BORES) / 11, () => tank.crack(1, i / 11 - 0.5));
        at(HUSH, () => (tank.hush(), light.hush()));
        // the charge goes off; and as the fireball fills the picture, the blow, the ears that ring, the thunder
        at(SWELL, () => tank.swell(SWELLS));
        at(BLOW, () => (tank.rumble(THUNDER, 0.12), light.hit(1, 0.05), light.white(2.4, 0.55)));
        at(UP, () => tank.turn(true, TURN));
        for (let t = HUM; t < OFF; t += 1 / 60) at(t, () => tank.beam(1, t >= CUT ? 1 : 0));
        // a wall of wood, cut from its foot to its top and down again: a dozen blocks a second are heard
        for (let i = 0, t = CUT + 0.057; t < OFF - 0.1; i++, t += 1 / 12) at(t, () => tank.note(noteOf(materialOf("wood"), 3 * Math.abs(Math.sin(i / 5)), 3), "wood", Math.sin(i) * 0.5));
        at(OFF, () => tank.beam(0));
        STUFF.forEach((stuff, k) => {
          for (let i = 0; i < 5; i++) at(NOTES + k * 0.5 + i * 0.08, () => tank.note(noteOf(materialOf(stuff), 0.6 * i, 3), stuff, 0));
        });
        at(DOWN, () => tank.turn(false, TURN));
        schedule();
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
        return { peak, peakAt, full, parts: PARTS.map(([name, from, to]) => ({ name, from, to, all: level(round, from, to), phone: level(phone, from, to) })), wav: btoa(text), cues: [...tank.said, ...light.said].sort((a, b) => a[1] - b[1]) };
      },
      { RATE, STUFF, DRIVE, FIRE, BORE, BORES, HUSH, SWELL, SWELLS, BLOW, THUNDER, UP, TURN, HUM, CUT, OFF, NOTES, DOWN, LENGTH, PARTS },
    );

    console.log("A round with the tank robot, as the page plays it. Levels in dB below full scale (RMS).\n");
    console.log("  seconds        part                               all    250 Hz-8 kHz");
    for (const part of heard.parts) console.log(`  ${part.from.toFixed(2).padStart(5)}-${part.to.toFixed(2).padStart(5)}    ${part.name.padEnd(31)} ${part.all.toFixed(1).padStart(7)}    ${part.phone.toFixed(1).padStart(7)}`);
    console.log(`\n  highest sample: ${(20 * Math.log10(heard.peak)).toFixed(1)} dB (${heard.peak.toFixed(3)}) at ${heard.peakAt.toFixed(3)} s; samples at full scale: ${heard.full}`);
    console.log(`  cues: ${heard.cues.map(([cue, at]) => `${cue} ${at}`).join(", ")}`);
    const of = (name) => heard.parts.find((part) => part.name === name);
    const wrong = [];
    const cannon = of("the cannon, first 0.15 s"), megaton = of("the megaton, first 0.5 s"), idle = of("the lasers idle"), cut = of("the lasers cut wood");
    if (heard.full || heard.peak > 0.97) wrong.push("it would be cut off at full scale");
    if (megaton.phone < -17) wrong.push("the megaton is faint in the range a phone gives");
    if (cannon.phone < -20) wrong.push("the cannon is faint in the range a phone gives");
    const first = of("the megaton, first 0.15 s");
    if (first.phone < cannon.phone + 0.5) wrong.push("the megaton begins no louder than the cannon");
    for (const part of heard.parts) if (part !== megaton && part !== first && part !== cannon && part.phone > megaton.phone - 0.5) wrong.push(`${part.name} is as loud as the megaton`);
    if (of("the rod bores, second half").phone < of("the rod bores, first half").phone + 1) wrong.push("the boring does not grow louder");
    if (of("the rod bores, first half").phone < -30) wrong.push("the boring is too faint for a phone");
    if (of("the silence before").all > -45) wrong.push("the silence before the megaton is no silence");
    if (of("the fireball swells, last third").phone < of("the fireball swells, first third").phone + 6) wrong.push("the fireball's roar does not swell");
    if (of("its thunder, 2 to 4 s").phone < -32) wrong.push("the megaton's thunder is gone too soon");
    if (of("its thunder, 4 to 7 s").phone > of("its thunder, 2 to 4 s").phone) wrong.push("the megaton's thunder does not die away");
    if (idle.phone > megaton.phone - 6) wrong.push("the lasers idling are nearly as loud as the megaton");
    if (idle.phone < -34) wrong.push("the lasers idling are too faint for a phone");
    if (cut.phone < idle.phone + 3) wrong.push("the lasers at work are no louder than the lasers idling");
    if (cut.phone < -22) wrong.push("the lasers at work are faint in the range a phone gives");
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
    } else console.log("\nNothing is cut off; the megaton is the loudest thing, after a silence, a boring and a swelling that grow; the lasers are heard and louder at work; and every material's notes come through on a phone.");
  } finally {
    await browser.close();
    server.close();
  }
})();

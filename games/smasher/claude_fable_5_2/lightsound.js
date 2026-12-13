// Project Smasher — what a light-speed shot sounds like.
//
// A throw at the speeds of this world gets by with a twang, a knock and a boom (game.js). This one is in another
// league, and it has to sound like one. So it is told in the order a film tells it:
//
//   charge   the sling hums while it is pulled, higher and more restless the further, and it crackles
//   launch   a crack, a thump, and something that is away before it can be heard, with its echoes
//   flight   the slow motion: a low drone, a heart that beats faster the nearer the wall is, the ticking of a
//            counter for radiation, and a rush that climbs until the toy arrives
//   hush     the moment before it arrives: nothing at all
//   hit      the crack, a horn that falls, thunder that rolls on, what flies off, and what crackles as it cools
//   white    the picture is all white: the sounds turn dull, and the ears ring
//
// Nobody can hear any of this in a vacuum, and no microphone would live to record it: these are the sounds of a
// film, made so that what the numbers say can be felt. All of them are made on the spot from tones and noise, as
// every sound of this game is. They play into the game's own sound output, so its switch silences them too.
//
// A phone's loudspeaker gives next to nothing below 200 Hz. So whatever is low here has something higher with it:
// a tone with overtones, a knock in the noise, a horn that is driven until it rasps.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const OPEN = 18000; // the filter all of it passes, when it lets everything through
const WET = 0.42; // how much of the hall is heard

/** When the heart is heard in a flight that is shown for so many seconds: slowly at first, faster the nearer the wall. */
export function beats(seconds) {
  const times = [];
  for (let t = 0.35; t < seconds - 0.3; t += 0.95 - 0.62 * (t / seconds) ** 1.2) times.push(t);
  return times;
}

/** The hall that the loud things ring in: noise that dies away, and loses its height as it does. */
function hallOf(ctx, seconds) {
  const rate = ctx.sampleRate, n = Math.floor(seconds * rate), buffer = ctx.createBuffer(2, n, rate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, open = 0.5 * (1 - u) ** 2 + 0.04; // how much of the height gets through: less and less
      low += open * (Math.random() * 2 - 1 - low);
      data[i] = low * Math.exp(-5.5 * u) * Math.min(1, i / (0.004 * rate));
    }
  }
  return buffer;
}

/**
 * Ticks, as a counter for radiation makes them: about `first` a second at the beginning and `last` at the end
 * (`bend` says how late the change comes), each a few thousandths of a second of ringing.
 */
function ticksOf(ctx, seconds, first, last, bend = 2) {
  const rate = ctx.sampleRate, n = Math.ceil(seconds * rate), buffer = ctx.createBuffer(1, n, rate), data = buffer.getChannelData(0);
  for (let t = 0.04; ; ) {
    t += -Math.log(1 - Math.random() * 0.999) / Math.max(0.2, first + (last - first) * (t / seconds) ** bend);
    if (t >= seconds) break;
    const from = Math.floor(t * rate), loud = 0.35 + 0.65 * Math.random(), turn = (2 * Math.PI * (1700 + 2800 * Math.random())) / rate;
    for (let i = 0; i < 110 && from + i < n; i++) data[from + i] += loud * Math.exp(-i / 16) * Math.sin(turn * i);
  }
  return buffer;
}

export class LightSound {
  /**
   * @param {BaseAudioContext} ctx
   * @param {AudioNode} out  what it plays into
   * @param {AudioBuffer} noise  a second of white noise
   */
  constructor(ctx, out, noise) {
    this.ctx = ctx;
    this.out = out;
    this.noise = noise;
    // Everything passes one filter, which can turn it dull, and part of it goes through the hall first.
    const dull = (this.dull = ctx.createBiquadFilter());
    dull.type = "lowpass";
    dull.frequency.value = OPEN;
    dull.Q.value = 0.6;
    this.bus = ctx.createGain();
    this.send = ctx.createGain();
    const hall = ctx.createConvolver();
    hall.buffer = hallOf(ctx, 3.2);
    this.wet = ctx.createGain();
    this.wet.gain.value = WET;
    this.bus.connect(dull);
    this.send.connect(hall).connect(this.wet).connect(dull);
    dull.connect(out);
    // what makes a tone rasp: the harder it is driven, the more of it is cut off
    this.rasp = new Float32Array(1025);
    for (let i = 0; i < this.rasp.length; i++) this.rasp[i] = Math.tanh(2.6 * (i / 512 - 1));
    this.groups = new Map();
    this.hum = null;
    this.said = []; // which cues were given, and when: for whoever checks that the film gives them in order
    this.real = typeof OfflineAudioContext === "undefined" || !(ctx instanceof OfflineAudioContext);
  }

  /* ------------------------------------------------------------ the parts */

  /** Sounds that can be ended together. What plays into the group goes to the output, and `hall` of it into the hall. */
  #group(name, hall = 0) {
    this.#end(name);
    const ctx = this.ctx, gain = ctx.createGain();
    gain.connect(this.bus);
    let send = null;
    if (hall) {
      send = ctx.createGain();
      send.gain.value = hall;
      gain.connect(send).connect(this.send);
    }
    const group = { gain, send, sources: [] };
    this.groups.set(name, group);
    return group;
  }
  /** Ends a group: it is silent `fade` seconds after `at` (seconds from now). */
  #end(name, fade = 0.03, at = 0) {
    const group = this.groups.get(name);
    if (!group) return;
    this.groups.delete(name);
    const t = this.ctx.currentTime + at;
    group.gain.gain.cancelScheduledValues(t);
    group.gain.gain.setTargetAtTime(0, t, fade / 4);
    for (const source of group.sources) {
      try {
        source.stop(t + fade + 0.02);
      } catch {
        /* it had stopped by itself */
      }
    }
    if (this.real)
      setTimeout(() => {
        group.gain.disconnect();
        group.send?.disconnect();
      }, (at + fade + 0.3) * 1000);
  }
  #pan(node, into, pan) {
    if (!pan || !this.ctx.createStereoPanner) return node.connect(into);
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    node.connect(panner).connect(into);
  }
  /** A tone that goes from one pitch to another and dies away. `into` is a group, or a group's sources with another way in. */
  #tone(into, at, { type = "sine", freq, to = null, dur, gain, attack = 0.006, pan = 0 }) {
    const ctx = this.ctx, osc = ctx.createOscillator(), level = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(18, to), at + dur);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + attack);
    level.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(level);
    this.#pan(level, into.gain, pan);
    osc.start(at);
    osc.stop(at + dur + 0.05);
    into.sources.push(osc);
    return osc;
  }
  /** Noise through a filter that may move, dying away. */
  #burst(into, at, { dur, gain, type = "bandpass", freq, to = null, q = 0.8, attack = 0.003, pan = 0 }) {
    const ctx = this.ctx, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, at);
    if (to) filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + dur);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + attack);
    level.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    source.connect(filter).connect(level);
    this.#pan(level, into.gain, pan);
    source.start(at, Math.random() * 0.9);
    source.stop(at + dur + 0.05);
    into.sources.push(source);
    return source;
  }
  /** Noise that keeps on, for a filter and a level that are set by whoever asked for it. */
  #hiss(into, at, type, q) {
    const ctx = this.ctx, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(into.gain);
    source.start(at, Math.random() * 0.9);
    into.sources.push(source);
    return { source, filter, level };
  }

  #note(cue, at = 0) {
    this.said.push([cue, Math.round((this.ctx.currentTime + at) * 1000) / 1000]);
    if (this.said.length > 40) this.said.shift();
  }

  /* ------------------------------------------------------------- the cues */

  /**
   * The sling is being pulled: call this with every picture. `level` is how far, from 0 (let off: the hum dies) to 1.
   * Held still for a while, the hum steps back, so that nobody who is thinking has to listen to it.
   */
  charge(level) {
    const ctx = this.ctx, now = ctx.currentTime;
    level = clamp(level, 0, 1);
    let hum = this.hum;
    if (!hum) {
      if (level <= 0) return;
      this.#note("charge");
      const group = this.#group("charge", 0.12);
      group.gain.gain.value = 0;
      const tone = ctx.createBiquadFilter(), throb = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain();
      tone.type = "lowpass";
      tone.Q.value = 5;
      throb.gain.value = 0.72;
      depth.gain.value = 0.28;
      beat.connect(depth).connect(throb.gain);
      beat.start();
      // two saws that are not quite in tune, and a square an octave under them
      const voices = [-9, 9, 0].map((cents, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 2 ? "square" : "sawtooth";
        osc.detune.value = cents;
        osc.connect(tone);
        osc.start();
        return osc;
      });
      tone.connect(throb).connect(group.gain);
      // and over them a whine that climbs
      const whine = ctx.createOscillator(), thin = ctx.createGain();
      thin.gain.value = 0;
      whine.connect(thin).connect(group.gain);
      whine.start();
      group.sources.push(beat, whine, ...voices);
      hum = this.hum = { group, tone, beat, voices, whine, thin, level: -1, moved: now };
    }
    if (Math.abs(level - hum.level) > 0.004) hum.moved = now;
    hum.level = level;
    const ease = 0.06, pitch = 52 * 2 ** (1.5 * level);
    hum.voices[0].frequency.setTargetAtTime(pitch, now, ease);
    hum.voices[1].frequency.setTargetAtTime(pitch, now, ease);
    hum.voices[2].frequency.setTargetAtTime(pitch / 2, now, ease);
    hum.tone.frequency.setTargetAtTime(260 + 2600 * level ** 1.5, now, ease);
    hum.beat.frequency.setTargetAtTime(5 + 27 * level, now, ease);
    hum.whine.frequency.setTargetAtTime(620 * 2 ** (2.4 * level), now, ease);
    hum.thin.gain.setTargetAtTime(0.026 * level * level, now, ease);
    const rest = now - hum.moved > 2.5 ? 0.4 : 1;
    hum.group.gain.gain.setTargetAtTime(level > 0 ? (0.03 + 0.075 * level) * rest : 0, now, level > 0 ? (rest < 1 ? 0.5 : ease) : 0.04);
    if (level > 0.1 && Math.random() < (0.04 + 0.26 * level) * rest) this.#burst(hum.group, now, { dur: 0.012 + 0.02 * Math.random(), gain: 0.05 + 0.16 * level * Math.random(), freq: 2400 + 5200 * Math.random(), q: 1.6, pan: Math.random() * 2 - 1 });
    if (level <= 0) {
      this.hum = null;
      this.#end("charge", 0.16);
    }
  }

  /** The sling lets go. `size` is 0 to 1. `at` is in seconds from now, here and below. */
  launch(size = 1, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    this.#note("launch", at);
    // what hummed goes up and is gone
    const hum = this.hum;
    if (hum) {
      this.hum = null;
      for (const voice of hum.voices) voice.frequency.setTargetAtTime(voice.frequency.value * 5, t, 0.05);
      hum.tone.frequency.setTargetAtTime(6000, t, 0.04);
      this.#end("charge", 0.14, at);
    }
    const group = this.#group("launch", 0.4);
    // the crack
    this.#burst(group, t, { dur: 0.05, gain: 0.42, type: "highpass", freq: 2400 });
    this.#burst(group, t, { dur: 0.2, gain: 0.5, freq: 1100, to: 380, q: 0.7 });
    // the thump
    this.#tone(group, t, { type: "triangle", freq: 190, to: 56, dur: 0.36, gain: 0.32 + 0.1 * size });
    // and what is away before it can be heard: up and out, with the echoes it leaves
    const echo = ctx.createGain(), wait = ctx.createDelay(0.5), back = ctx.createGain(), damp = ctx.createBiquadFilter();
    wait.delayTime.value = 0.125;
    back.gain.value = 0.6;
    damp.type = "lowpass";
    damp.frequency.value = 3200;
    echo.connect(group.gain);
    echo.connect(wait).connect(damp).connect(back).connect(wait);
    back.connect(group.gain);
    const away = { gain: echo, sources: group.sources };
    this.#tone(away, t + 0.012, { type: "sawtooth", freq: 280, to: 7600, dur: 0.19, gain: 0.2 });
    this.#tone(away, t + 0.012, { type: "square", freq: 560, to: 9800, dur: 0.14, gain: 0.07 });
  }

  /**
   * The slow motion of the flight, shown for `seconds`: it swells until then, and stays as it is until hush() or
   * hit() ends it. `hot` (0 to 1) is how much the counter ticks.
   */
  flight(seconds, hot = 0.5, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, end = t + seconds;
    this.#note("flight", at);
    const group = this.#group("flight", 0.16);
    // a low drone: a fifth that beats slowly
    const drone = ctx.createGain(), dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.setValueAtTime(300, t);
    dark.frequency.exponentialRampToValueAtTime(900, end);
    drone.gain.setValueAtTime(0.0001, t);
    drone.gain.exponentialRampToValueAtTime(0.07, t + 0.8);
    drone.gain.linearRampToValueAtTime(0.15, end);
    for (const [type, freq, part] of [["sawtooth", 55, 0.5], ["sawtooth", 55.6, 0.42], ["sawtooth", 82.4, 0.34], ["sawtooth", 110.3, 0.2], ["sine", 41.2, 0.3]]) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      level.gain.value = part;
      osc.connect(level).connect(dark);
      osc.start(t);
      group.sources.push(osc);
    }
    dark.connect(drone).connect(group.gain);
    // the air burns: a hiss, high up, that grows
    const air = this.#hiss(group, t, "bandpass", 1.1);
    air.filter.frequency.value = 6800;
    air.level.gain.setValueAtTime(0.003, t);
    air.level.gain.exponentialRampToValueAtTime(0.05, end);
    // the rush that climbs: noise through a filter that opens, and a tone that rises with it
    const rush = this.#hiss(group, t, "bandpass", 2.2);
    rush.filter.frequency.setValueAtTime(260, t);
    rush.filter.frequency.exponentialRampToValueAtTime(4800, end);
    rush.level.gain.setValueAtTime(0.004, t);
    rush.level.gain.exponentialRampToValueAtTime(0.04, t + seconds * 0.6);
    rush.level.gain.exponentialRampToValueAtTime(0.19, end);
    const climb = ctx.createGain(), bright = ctx.createBiquadFilter();
    bright.type = "lowpass";
    bright.frequency.setValueAtTime(700, t);
    bright.frequency.exponentialRampToValueAtTime(3600, end);
    climb.gain.setValueAtTime(0.0008, t);
    climb.gain.exponentialRampToValueAtTime(0.01, t + seconds * 0.55);
    climb.gain.exponentialRampToValueAtTime(0.06, end);
    for (const cents of [-11, 11]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.detune.value = cents;
      osc.frequency.setValueAtTime(98, t);
      osc.frequency.exponentialRampToValueAtTime(784, end);
      osc.connect(bright);
      osc.start(t);
      group.sources.push(osc);
    }
    bright.connect(climb).connect(group.gain);
    const lasting = [...group.sources]; // what goes on until it is ended, unlike the beats and the ticks
    // the heart: two beats each time, louder as it goes
    for (const beat of beats(seconds)) {
      const loud = 0.6 + 0.4 * (beat / seconds);
      this.#tone(group, t + beat, { type: "triangle", freq: 150, to: 62, dur: 0.15, gain: 0.26 * loud });
      this.#burst(group, t + beat, { dur: 0.07, gain: 0.16 * loud, freq: 360, q: 0.9 });
      this.#tone(group, t + beat + 0.16, { type: "triangle", freq: 124, to: 56, dur: 0.13, gain: 0.17 * loud });
      this.#burst(group, t + beat + 0.16, { dur: 0.06, gain: 0.09 * loud, freq: 300, q: 0.9 });
    }
    // and the counter
    const counter = ctx.createBufferSource(), sharp = ctx.createBiquadFilter(), level = ctx.createGain();
    counter.buffer = ticksOf(ctx, seconds, 2 + 4 * hot, 14 + 70 * hot);
    sharp.type = "highpass";
    sharp.frequency.value = 1200;
    level.gain.value = 0.16;
    counter.connect(sharp).connect(level).connect(group.gain);
    counter.start(t);
    group.sources.push(counter);
    // nothing of it outlasts the flight by long, whatever becomes of the film
    for (const source of lasting) source.stop(end + 4);
  }

  /** The moment before the toy arrives: whatever sounded is cut off, and the hall with it. */
  hush(at = 0) {
    const t = this.ctx.currentTime + at;
    this.#note("hush", at);
    this.hum = null;
    for (const name of ["charge", "launch", "flight"]) this.#end(name, 0.03, at);
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(0, t, 0.008);
  }

  /** The toy arrives. `size` is 0 to 1: how large a thing it is, by the energy it brought. */
  hit(size = 1, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, long = 2.2 + 2.6 * size, rnd = Math.random;
    this.#note("hit", at);
    for (const name of ["charge", "launch", "flight"]) this.#end(name, 0.02, at);
    this.hum = null;
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setValueAtTime(WET, t);
    const group = this.#group("hit", 0.5);
    group.gain.gain.value = 0.9 + 0.45 * size;
    // the crack: all heights at once, the high ones over first
    this.#burst(group, t, { dur: 0.06, gain: 0.5, type: "highpass", freq: 3000 });
    this.#burst(group, t, { dur: 0.3, gain: 0.62, freq: 1500, to: 520, q: 0.6 });
    this.#burst(group, t, { dur: 1.1, gain: 0.55, freq: 640, to: 210, q: 0.5 });
    this.#burst(group, t + 0.01, { dur: 0.55, gain: 0.2, freq: 2600, to: 1500, q: 0.9 });
    // The horn: saws a fifth apart, driven until they rasp, through a filter that closes. With them the drop: a
    // low tone that falls and rolls on. Both are driven together, so that a small loudspeaker, which cannot give
    // the low tone, still gives what the rasp makes of it.
    const drive = ctx.createWaveShaper(), close = ctx.createBiquadFilter(), horn = ctx.createGain(), before = ctx.createGain();
    drive.curve = this.rasp;
    drive.oversample = "2x";
    close.type = "lowpass";
    close.Q.value = 1.3;
    close.frequency.setValueAtTime(3400, t);
    close.frequency.exponentialRampToValueAtTime(240, t + long * 0.85);
    before.gain.setValueAtTime(0.0001, t);
    before.gain.exponentialRampToValueAtTime(0.6, t + 0.025);
    before.gain.exponentialRampToValueAtTime(0.03, t + long);
    horn.gain.value = 0.3 + 0.1 * size;
    for (const [type, freq, part, fall] of [["sawtooth", 110, 0.5, 0.84], ["sawtooth", 110.9, 0.5, 0.84], ["sawtooth", 165.2, 0.4, 0.84], ["sawtooth", 220.7, 0.24, 0.84], ["sawtooth", 55.2, 0.3, 0.84], ["sine", 104, 0.34, 0.27]]) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * fall, t + long * 0.7);
      level.gain.value = part;
      osc.connect(level).connect(before);
      osc.start(t);
      osc.stop(t + long + 0.1);
      group.sources.push(osc);
    }
    before.connect(drive).connect(close).connect(horn).connect(group.gain);
    // thunder that rolls on: noise that swells and sinks
    const roll = this.#hiss(group, t, "bandpass", 0.45), wave = ctx.createOscillator(), depth = ctx.createGain(), swell = ctx.createGain();
    roll.filter.frequency.setValueAtTime(900, t);
    roll.filter.frequency.exponentialRampToValueAtTime(260, t + long);
    roll.level.gain.setValueAtTime(0.0001, t);
    roll.level.gain.exponentialRampToValueAtTime(0.42, t + 0.06);
    roll.level.gain.exponentialRampToValueAtTime(0.0001, t + long + 1.2);
    swell.gain.value = 0.68;
    wave.frequency.value = 6.3;
    depth.gain.value = 0.32;
    wave.connect(depth).connect(swell.gain);
    roll.level.disconnect();
    roll.level.connect(swell).connect(group.gain);
    wave.start(t);
    wave.stop(t + long + 1.3);
    roll.source.stop(t + long + 1.3);
    group.sources.push(wave);
    // what flies off comes down, to both sides
    for (let i = 0; i < 14; i++) {
      const u = rnd();
      this.#burst(group, t + 0.14 + 1.9 * u * u, { dur: 0.05 + 0.08 * rnd(), gain: 0.24 * (1 - 0.6 * u), freq: 300 + 1300 * rnd(), q: 1.2, pan: rnd() * 2 - 1 });
    }
    // what was matter rings: a few high tones that belong to no chord
    for (const freq of [1975, 3229, 4699, 6083]) this.#tone(group, t + 0.02, { freq, to: freq * 0.98, dur: 1 + 1.2 * size, gain: 0.014, attack: 0.02, pan: rnd() * 2 - 1 });
    // and it crackles as it cools
    const embers = ctx.createBufferSource(), sharp = ctx.createBiquadFilter(), level = ctx.createGain();
    embers.buffer = ticksOf(ctx, long + 1.5, 46, 1, 0.45);
    sharp.type = "highpass";
    sharp.frequency.value = 900;
    level.gain.setValueAtTime(0.15, t);
    level.gain.linearRampToValueAtTime(0.05, t + long + 1.5);
    embers.connect(sharp).connect(level).connect(group.gain);
    embers.start(t + 0.08);
    group.sources.push(embers);
  }

  /** The picture is white for about `seconds`: what sounds turns dull, as in ears that have had too much, and they ring. */
  white(seconds = 2, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, f = this.dull.frequency;
    this.#note("white", at);
    f.cancelScheduledValues(t);
    f.setValueAtTime(OPEN, t);
    f.exponentialRampToValueAtTime(360, t + 0.3);
    f.setValueAtTime(360, t + seconds * 0.55);
    f.exponentialRampToValueAtTime(OPEN, t + seconds + 1);
    // the ringing does not pass the filter: it is in the ears
    this.#end("ring");
    const group = { gain: ctx.createGain(), send: null, sources: [] };
    group.gain.connect(this.out);
    this.groups.set("ring", group);
    group.gain.gain.setValueAtTime(0.0001, t);
    group.gain.gain.exponentialRampToValueAtTime(1, t + 0.3);
    group.gain.gain.setValueAtTime(1, t + seconds * 0.5);
    group.gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.8);
    for (const [freq, gain] of [[3951, 0.02], [3978, 0.014]]) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.frequency.value = freq;
      level.gain.value = gain;
      osc.connect(level).connect(group.gain);
      osc.start(t);
      osc.stop(t + seconds + 0.9);
      group.sources.push(osc);
    }
  }

  /** All of it stops, now. */
  stop() {
    const t = this.ctx.currentTime;
    if (this.groups.size) this.#note("stop");
    this.hum = null;
    for (const name of [...this.groups.keys()]) this.#end(name, 0.04);
    this.dull.frequency.cancelScheduledValues(t);
    this.dull.frequency.setTargetAtTime(OPEN, t, 0.02);
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(WET, t, 0.05);
  }
}

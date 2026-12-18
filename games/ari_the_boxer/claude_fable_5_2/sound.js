// Ari the Boxer — what it sounds like.
//
// Every sound is made on the spot from tones and noise: the swish of a fist,
// what it lands on (sheet metal, plastic, rubber), parts that come off and
// clatter over the canvas, glass, the ring bell, a toy that arrives, smokes,
// burns and blows up, the people watching, and the music.
//
// The music is the game's own: a fight tune in a minor key over a driving
// beat, written here note by note, a slower version of it for the start
// screen, and a short fanfare for the end. It goes up a semitone and gets a
// little faster with every toy.
//
// Weighted towards what a phone's small loudspeaker can give, which is next
// to nothing below 200 Hz: every thump has something above that to be heard
// by.
import { Sound, Sequencer, midi } from "../../../js/fable/kit.js?v=2";

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

/* ------------------------------------------------------------------- music */

// The tunes, as steps of a sixteenth note: 0 is a rest, other numbers are notes counted in semitones from the
// key's own (0 would be the key note, so that one is written 100 + 0: a note is 100 + semitones).
const N = (semitones) => 100 + semitones;
const _ = 0;

/** Four bars of the fight tune: E minor, C, D, and back by way of B. One row a bar, sixteen steps each. */
const FIGHT = {
  chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]],
  bass: [
    [N(0), _, N(0), N(0), _, N(0), N(12), _, N(0), _, N(0), N(0), _, N(3), N(5), _],
    [N(0), _, N(0), N(0), _, N(0), N(12), _, N(0), _, N(0), N(7), _, N(5), N(3), _],
    [N(-4), _, N(-4), N(-4), _, N(-4), N(8), _, N(-4), _, N(-4), N(-4), _, N(0), N(3), _],
    [N(-2), _, N(-2), N(-2), _, N(-2), N(10), _, N(-2), _, N(-5), N(-5), _, N(-5), N(-1), _],
  ],
  lead: [
    [N(7), _, _, N(12), _, _, N(15), _, N(14), _, N(12), _, N(10), _, N(12), _],
    [N(7), _, _, _, N(10), _, N(7), _, N(3), _, N(5), _, N(7), _, _, _],
    [N(8), _, _, N(12), _, _, N(15), _, N(17), _, N(15), _, N(12), _, N(15), _],
    [N(14), _, _, N(10), _, _, N(14), _, N(17), _, N(19), _, N(23), _, _, _],
  ],
  // the answer, every second time round: higher, and it ends on the key note
  lead2: [
    [N(19), _, _, N(15), _, _, N(12), _, N(15), _, N(19), _, N(22), _, N(19), _],
    [N(17), _, N(15), _, N(12), _, _, _, N(10), _, N(12), _, N(15), _, _, _],
    [N(20), _, _, N(15), _, _, N(12), _, N(15), _, N(20), _, N(24), _, N(20), _],
    [N(22), _, N(19), _, N(17), _, N(14), _, N(11), _, N(14), _, N(12), _, _, _],
  ],
};

/** The same tune for the start screen, at a walk: long notes over chords. */
const TITLE = {
  chords: [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]],
  lead: [
    [N(7), _, _, _, _, _, N(12), _, N(15), _, _, _, N(14), _, N(12), _],
    [N(12), _, _, _, _, _, N(8), _, N(12), _, _, _, _, _, _, _],
    [N(10), _, _, _, _, _, N(14), _, N(19), _, _, _, N(17), _, N(14), _],
    [N(14), _, _, _, N(17), _, _, _, N(19), _, _, _, _, _, _, _],
  ],
};

/** The fanfare when all five are done for: up the key's own chord, and a long last note. */
const FANFARE = [[0, 0.14], [4, 0.14], [7, 0.14], [12, 0.3], [7, 0.14], [12, 0.14], [16, 0.75]];

/**
 * The band. It keeps time by the sound's own clock, and writes its notes down a little before they are due. The
 * kit's sequencer is asked for them by a timer alone and looks an eighth of a second ahead; a device that is busy
 * drawing runs its timers late, and the music would stumble. So this one is also asked by every frame of the
 * picture (Sounds.tick), and looks further ahead.
 */
class Band extends Sequencer {
  pump() {
    const s = this.sound;
    if (!this.timer || !s.ready) return;
    if (this.next < s.now - 0.2) this.next = s.now + 0.05;
    while (this.next < s.now + 0.3) {
      this.onStep(this.step, this.next);
      this.step++;
      this.next += this.stepLength;
    }
  }
}

export class Sounds {
  constructor() {
    const sound = (this.sound = new Sound());
    sound.musicVolume = 0.8;
    this.tune = null; // "title" or "fight"
    this.level = 1; // how much of the band plays: 0 drums and bass, 1 the tune as well, 2 everything
    this.key = 52; // E
    this.bars = 0;
    this.seq = new Band(sound, 152, (step, time) => this.#step(step, time));
    this.murmur = null;
  }

  /** From a tap or a key: a browser plays nothing before that. */
  unlock() {
    const ctx = this.sound.unlock();
    if (ctx && !this.echo) this.#rig(ctx);
    return ctx;
  }
  get ready() {
    return this.sound.ready;
  }
  setMuted(muted) {
    this.sound.setMuted(muted);
    if (muted) this.seq.stop();
    else if (this.tune && this.sound.ctx) this.seq.start();
  }
  /** Called with every frame of the picture: the band writes down what is due soon. */
  tick() {
    this.seq.pump();
  }

  /** What the big sounds go through as well: an echo off the walls of the hall. */
  #rig(ctx) {
    const s = this.sound;
    // The kit's limiter is a compressor, and something that blows up still gets past it. What does is rounded off
    // here, instead of being cut off flat by the loudspeaker: nothing below two thirds of full is touched.
    const half = ctx.createGain(), soft = (this.out = ctx.createWaveShaper()), curve = new Float32Array(2049);
    half.gain.value = 0.5; // the curve is read between -1 and 1, and what arrives may be twice that
    for (let i = 0; i < curve.length; i++) {
      const x = ((i / (curve.length - 1)) * 2 - 1) * 2, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= 0.66 ? a : 0.66 + 0.28 * Math.tanh((a - 0.66) / 0.28));
    }
    soft.curve = curve;
    soft.oversample = "4x";
    s.limiter.disconnect();
    s.limiter.connect(half).connect(soft).connect(ctx.destination);
    const delay = ctx.createDelay(0.6), back = ctx.createGain(), damp = ctx.createBiquadFilter(), into = (this.echo = ctx.createGain()), out = ctx.createGain();
    delay.delayTime.value = 0.19;
    back.gain.value = 0.36;
    damp.type = "lowpass";
    damp.frequency.value = 2400;
    out.gain.value = 0.5;
    into.connect(s.fx); // what goes in is heard at once, and again off the walls
    into.connect(delay);
    delay.connect(damp).connect(back).connect(delay);
    damp.connect(out).connect(s.master);
    // the hall itself: people, a long way off, all the time
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), level = (this.murmur = ctx.createGain());
    src.buffer = s.noiseBuffer;
    src.loop = true;
    band.type = "bandpass";
    band.frequency.value = 520;
    band.Q.value = 0.5;
    level.gain.value = 0;
    src.connect(band).connect(level).connect(s.master);
    src.start();
  }

  /** How loud the hall is when nothing is happening: 0 on the start screen, about 1 during a bout. */
  hall(amount) {
    if (this.murmur) this.murmur.gain.setTargetAtTime(0.04 * amount, this.sound.now, 0.4);
  }

  /* ---------------------------------------------------------------- music */

  /** Which tune plays: "title", "fight" or nothing (null). */
  play(tune, { key = 52, bpm = null, level = 1 } = {}) {
    this.key = key;
    this.level = level;
    if (this.tune !== tune) {
      this.tune = tune;
      this.seq.stop();
      this.seq.step = 0;
    }
    this.seq.bpm = bpm ?? (tune === "title" ? 96 : 152);
    if (tune && this.sound.ctx && !this.sound.muted) this.seq.start();
    if (!tune) this.seq.stop();
  }

  #step(step, time) {
    const s = this.sound, bus = s.music, tune = this.tune === "title" ? TITLE : FIGHT;
    const bar = Math.floor(step / 16) % 4, i = step % 16, round = Math.floor(step / 64), key = this.key, len = this.seq.stepLength;
    const note = (n, octave = 0) => midi(key + (n - 100) + 12 * octave);
    if (this.tune === "title") {
      // a slow march: a drum on one and three, chords held, the tune on a soft horn
      if (i === 0 || i === 8) this.#kick(time, 0.42);
      if (i === 4 || i === 12) s.noise({ dur: 0.09, gain: 0.07, freq: 2200, q: 0.7, at: time, bus });
      if (i === 0) for (const n of tune.chords[bar]) this.#pad(midi(key + n), len * 15, time, 0.06);
      if (i % 4 === 0) this.#bass(midi(key + tune.chords[bar][0] - 12), len * 3.2, time, 0.28);
      const n = tune.lead[bar][i];
      if (n) this.#horn(note(n, 1), len * (tune.lead[bar][i + 1] ? 1.6 : 3.4), time, 0.15);
      return;
    }
    // ---- the fight tune
    const full = this.level >= 2;
    if (i % 4 === 0) this.#kick(time, 0.5);
    if (full && (i === 6 || i === 14)) this.#kick(time, 0.32);
    if (i === 4 || i === 12) this.#snare(time, 0.26);
    if (i % 2 === 0) s.noise({ dur: i % 4 === 2 ? 0.07 : 0.03, gain: i % 4 === 2 ? 0.05 : 0.032, freq: 8500, q: 0.6, type: "highpass", at: time, bus });
    if (full && i % 2 === 1) s.noise({ dur: 0.02, gain: 0.022, freq: 9500, q: 0.6, type: "highpass", at: time, bus });
    if (i === 0 && bar === 0) s.noise({ dur: 0.7, gain: 0.05, freq: 6000, to: 3000, q: 0.4, type: "highpass", at: time, bus });
    const b = tune.bass[bar][i];
    if (b) this.#bass(note(b, -1), len * 0.9, time, 0.3);
    if (this.level >= 1) {
      const n = (round % 2 ? tune.lead2 : tune.lead)[bar][i];
      if (n) this.#lead(note(n, 1), len * 1.7, time, 0.1);
    }
    if (full) {
      // everything he has: the chord, up and down, on every step
      const chord = tune.chords[bar], up = [0, 1, 2, 1][i % 4];
      s.tone({ freq: midi(key + chord[up] + 12 + (i % 8 >= 4 ? 12 : 0)), dur: len * 0.8, type: "triangle", gain: 0.055, at: time, bus, pan: i % 2 ? 0.4 : -0.4 });
    } else if (i === 0 || i === 6 || i === 10) for (const n of tune.chords[bar]) s.tone({ freq: midi(key + n), dur: len * 1.6, type: "sawtooth", gain: 0.024, at: time, bus });
  }

  #kick(at, gain) {
    const s = this.sound, bus = s.music;
    s.tone({ freq: 160, to: 44, dur: 0.16, type: "sine", gain, attack: 0.002, at, bus });
    s.tone({ freq: 320, to: 120, dur: 0.05, type: "triangle", gain: gain * 0.35, attack: 0.001, at, bus });
  }
  #snare(at, gain) {
    const s = this.sound, bus = s.music;
    s.noise({ dur: 0.13, gain, freq: 1900, q: 0.5, at, bus });
    s.tone({ freq: 210, to: 150, dur: 0.07, type: "triangle", gain: gain * 0.5, attack: 0.001, at, bus });
  }
  #bass(freq, dur, at, gain) {
    const s = this.sound, bus = s.music;
    s.tone({ freq, dur, type: "sawtooth", gain: gain * 0.5, at, bus, attack: 0.004 });
    s.tone({ freq: freq * 2, dur: dur * 0.8, type: "square", gain: gain * 0.2, at, bus, attack: 0.004 });
  }
  #lead(freq, dur, at, gain) {
    const s = this.sound, bus = s.music;
    s.tone({ freq, dur, type: "square", gain, at, bus, attack: 0.008 });
    s.tone({ freq, dur, type: "sawtooth", gain: gain * 0.5, at, bus, detune: 9, attack: 0.008 });
    s.tone({ freq: freq * 2, dur: dur * 0.5, type: "triangle", gain: gain * 0.3, at, bus });
  }
  #horn(freq, dur, at, gain) {
    const s = this.sound, bus = s.music;
    s.tone({ freq, dur, type: "sawtooth", gain: gain * 0.6, at, bus, attack: 0.03 });
    s.tone({ freq, dur, type: "triangle", gain, at, bus, attack: 0.03, detune: -6 });
  }
  #pad(freq, dur, at, gain) {
    const s = this.sound, bus = s.music;
    s.tone({ freq, dur, type: "triangle", gain, at, bus, attack: 0.12 });
    s.tone({ freq: freq * 2.003, dur, type: "sine", gain: gain * 0.5, at, bus, attack: 0.2 });
  }

  /** The fanfare. */
  fanfare(key = 52) {
    const s = this.sound;
    let at = s.now + 0.05;
    for (const [n, dur] of FANFARE) {
      for (const [octave, gain] of [[1, 0.26], [0, 0.17]]) {
        s.tone({ freq: midi(key + n + 12 * octave), dur: dur * 1.15, type: "sawtooth", gain: gain * 0.6, at, bus: s.music, attack: 0.012 });
        s.tone({ freq: midi(key + n + 12 * octave), dur: dur * 1.15, type: "square", gain: gain * 0.5, at, bus: s.music, attack: 0.012, detune: 7 });
      }
      this.#kick(at, 0.45);
      at += dur;
    }
    s.noise({ dur: 1.2, gain: 0.12, freq: 6000, to: 2500, q: 0.4, type: "highpass", at: at - 0.75, bus: s.music });
  }

  /* --------------------------------------------------------------- boxing */

  /** A fist through the air. `wound` is how much strength it had gathered while it was held back (0 to 1). */
  swish(side = 0, strong = false, wound = 0) {
    const s = this.sound;
    if (!wound) return s.noise({ dur: strong ? 0.13 : 0.085, gain: strong ? 0.16 : 0.1, freq: rand(700, 1000), to: rand(2600, 3600), q: 1.1, attack: 0.012 });
    // all of him behind it: more air, from lower down, and the fist itself is heard coming
    s.noise({ dur: 0.14 + 0.1 * wound, gain: 0.16 + 0.16 * wound, freq: rand(380, 520), to: rand(2400, 3200), q: 0.9, attack: 0.02 });
    s.tone({ freq: 620 + 380 * wound, to: 150, dur: 0.12 + 0.06 * wound, type: "sine", gain: 0.05 + 0.07 * wound, pan: side * 0.3 });
  }

  /**
   * A fist is held back and gathers strength: a hum that climbs, the air around it, and a flutter that gets
   * faster. It lasts until `unwind`; `windTo` says how much the fist has gathered (0 to 1).
   */
  wind() {
    const s = this.sound, ctx = s.ctx;
    this.unwind();
    if (!s.ready) return;
    const t = ctx.currentTime, out = ctx.createGain(), flutter = ctx.createGain();
    const hum = ctx.createOscillator(), fifth = ctx.createOscillator(), low = ctx.createBiquadFilter(), air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), thin = ctx.createGain(), wob = ctx.createOscillator(), depth = ctx.createGain();
    out.gain.value = 0.0001;
    hum.type = "sawtooth";
    fifth.type = "square";
    low.type = "lowpass";
    low.Q.value = 4;
    air.buffer = s.noiseBuffer;
    air.loop = true;
    band.type = "bandpass";
    band.Q.value = 2.4;
    thin.gain.value = 0.7;
    // the flutter: the whole of it louder and softer, many times a second
    flutter.gain.value = 0.7;
    depth.gain.value = 0.3;
    wob.connect(depth).connect(flutter.gain);
    hum.connect(low);
    fifth.connect(low);
    low.connect(out);
    air.connect(band).connect(thin).connect(out);
    out.connect(flutter).connect(s.fx);
    const sources = [hum, fifth, air, wob], nodes = [...sources, low, band, thin, depth, out, flutter];
    this.winding = { out, hum, fifth, low, band, wob, sources, nodes, at: -1 };
    this.windTo(0, true);
    for (const source of sources) source.start(t);
  }
  windTo(gathered, now = false) {
    const w = this.winding, t = this.sound.now;
    if (!w || (!now && Math.abs(gathered - w.at) < 0.012)) return;
    w.at = gathered;
    const set = (param, value) => (now ? param.setValueAtTime(value, t) : param.setTargetAtTime(value, t, 0.03));
    const climb = 2 ** (gathered * 1.5); // an octave and a half, from an A two below the middle one
    set(w.hum.frequency, 110 * climb);
    set(w.fifth.frequency, 165.4 * climb);
    set(w.low.frequency, 520 + 2700 * gathered * gathered);
    set(w.band.frequency, 900 + 4300 * gathered);
    set(w.wob.frequency, 13 + 24 * gathered);
    w.out.gain.setTargetAtTime(0.05 + 0.17 * gathered, t, now ? 0.05 : 0.03);
  }
  unwind() {
    const w = this.winding;
    if (!w) return;
    this.winding = null;
    const t = this.sound.now;
    w.out.gain.cancelScheduledValues(t);
    w.out.gain.setTargetAtTime(0.0001, t, 0.02);
    for (const source of w.sources) source.stop(t + 0.15);
    w.sources[0].onended = () => w.nodes.forEach((node) => node.disconnect());
  }

  /** The fist that is held back is full: it rings. */
  full() {
    const s = this.sound;
    s.tone({ freq: midi(88), dur: 0.16, type: "triangle", gain: 0.11 });
    s.tone({ freq: midi(95), dur: 0.2, type: "triangle", gain: 0.11, at: s.now + 0.05 });
    s.tone({ freq: midi(100), dur: 0.32, type: "sine", gain: 0.08, at: s.now + 0.1 });
    s.noise({ dur: 0.12, gain: 0.13, freq: 6500, q: 3 });
    s.tone({ freq: 95, to: 190, dur: 0.18, type: "sawtooth", gain: 0.1 });
  }

  /** A power punch that lands on nothing: what the fist had gathered goes off in the air. */
  whiff(wound = 1) {
    const s = this.sound;
    s.noise({ dur: 0.16 + 0.12 * wound, gain: 0.14 + 0.12 * wound, freq: 3200, to: 700, q: 0.7 });
    s.tone({ freq: 210, to: 70, dur: 0.16, type: "sine", gain: 0.2 * wound, attack: 0.004 });
    for (let i = 0; i < 3 + 3 * wound; i++) s.noise({ dur: 0.018, gain: 0.08, freq: rand(4200, 9000), q: 4, at: s.now + rand(0.01, 0.2) });
  }

  /**
   * A punch lands. What it lands on decides the sound: "metal" (a car's
   * bodywork), "plastic" (the monster truck) or "rubber" (the astronaut).
   * The more battered the toy (`stage`, 0 to 6), the looser it sounds. A
   * plain punch is a plain sound: a thump, the knock of a fist, and what the
   * toy is made of. `wound` is how much strength a power punch had gathered
   * (0 to 1), and everything that makes that one heavy comes on top.
   */
  hit({ sound: kind, side = 0, stage = 0, strong = false, combo = 0, wound = 0 }) {
    const s = this.sound, pan = side * 0.3, loose = stage / 6, lift = 1 + Math.min(combo, 30) * 0.004;
    // the knock of the fist itself, which is what a small loudspeaker gives of a thump
    s.tone({ freq: rand(300, 340), to: 150, dur: 0.055, type: "triangle", gain: 0.17, attack: 0.002, pan });
    s.noise({ dur: 0.014, gain: 0.13, freq: 3000, q: 0.4, type: "highpass" });
    if (kind === "rubber") {
      s.tone({ freq: rand(190, 220), to: 90, dur: 0.13, type: "sine", gain: 0.46, attack: 0.002, pan });
      s.tone({ freq: rand(430, 500) * lift, to: 250, dur: 0.16, type: "triangle", gain: 0.2, attack: 0.004, pan });
      s.tone({ freq: 280, to: 560, dur: 0.09, type: "sine", gain: 0.1, at: s.now + 0.05, pan });
      s.noise({ dur: 0.05, gain: 0.14, freq: 900, q: 0.7, pan });
    } else if (kind === "plastic") {
      s.tone({ freq: rand(230, 260), to: 110, dur: 0.08, type: "sine", gain: 0.46, attack: 0.002, pan });
      s.tone({ freq: rand(640, 760) * lift, to: 330, dur: 0.07, type: "triangle", gain: 0.24, attack: 0.002, pan });
      s.noise({ dur: 0.045, gain: 0.22, freq: 2600, q: 0.6, pan });
      if (loose > 0.4) s.noise({ dur: 0.07, gain: 0.1 * loose, freq: 4200, q: 2, at: s.now + 0.03 });
    } else {
      // sheet metal: a thump, a crunch, and the panel ringing after it
      s.tone({ freq: rand(150, 175), to: 70, dur: 0.1, type: "sine", gain: 0.5, attack: 0.002, pan });
      s.noise({ dur: 0.06, gain: 0.24, freq: 1500, to: 500, q: 0.6, type: "lowpass", pan });
      const ring = rand(480, 560) * (1 - loose * 0.25) * lift;
      s.tone({ freq: ring, dur: 0.16, type: "square", gain: 0.05, pan });
      s.tone({ freq: ring * 1.52, dur: 0.12, type: "triangle", gain: 0.06, pan });
      s.tone({ freq: ring * 2.63, dur: 0.07, type: "sine", gain: 0.05, pan });
      if (loose > 0.3) s.noise({ dur: 0.09, gain: 0.12 * loose, freq: rand(3000, 5200), q: 3, at: s.now + 0.025 }); // something in it is loose
    }
    if (strong) {
      // a fist on fire: a boom under it and a crackle over it
      s.tone({ freq: 110, to: 42, dur: 0.24, type: "sine", gain: 0.36, attack: 0.002 });
      s.tone({ freq: 240, to: 90, dur: 0.14, type: "sawtooth", gain: 0.12, attack: 0.002 });
      s.noise({ dur: 0.16, gain: 0.16, freq: 3800, to: 900, q: 0.5 });
    }
    if (!wound) return;
    // ---- a power punch: the weight of it. A boom that falls a long way, the same an octave up for a loudspeaker
    // that cannot give the first, a crack on top, and the hall answering.
    const w = wound;
    s.tone({ freq: 150, to: 34, dur: 0.3 + 0.4 * w, type: "sine", gain: 0.42 + 0.4 * w, attack: 0.002, pan });
    s.tone({ freq: 310, to: 62, dur: 0.18 + 0.18 * w, type: "sawtooth", gain: 0.12 + 0.16 * w, attack: 0.002, pan });
    s.tone({ freq: 220, to: 105, dur: 0.12 + 0.1 * w, type: "square", gain: 0.05 + 0.08 * w, attack: 0.002 });
    s.noise({ dur: 0.035, gain: 0.28 + 0.3 * w, freq: 2400, q: 0.3, type: "highpass" });
    s.noise({ dur: 0.22 + 0.25 * w, gain: 0.18 + 0.2 * w, freq: 2200, to: 260, q: 0.5, type: "lowpass", bus: this.echo });
    // what the fist had gathered goes off: sharp cracks after it, more the fuller it was
    for (let i = 0; i < Math.round(3 + 6 * w); i++) s.noise({ dur: 0.018, gain: 0.07 + 0.06 * w, freq: rand(4200, 9000), q: 4, at: s.now + rand(0.02, 0.12 + 0.2 * w) });
    if (w >= 1) {
      // a full one: thunder off the walls, and a note that falls away
      s.noise({ dur: 0.9, gain: 0.26, freq: 1100, to: 110, q: 0.4, type: "lowpass", bus: this.echo, attack: 0.01 });
      s.tone({ freq: 880, to: 150, dur: 0.22, type: "triangle", gain: 0.1 });
    }
    if (w >= 0.4) {
      // the music makes room for it
      s.music?.gain.setTargetAtTime(s.musicVolume * 0.5, s.now, 0.008);
      s.music?.gain.setTargetAtTime(s.musicVolume, s.now + 0.12 + 0.2 * w, 0.12);
    }
  }

  /** A combination has got longer: a note that climbs with it, every ten punches. */
  combo(count) {
    const s = this.sound, step = Math.min(8, Math.floor(count / 10));
    s.tone({ freq: midi(76 + [0, 2, 4, 7, 9, 12, 14, 16, 19][step]), dur: 0.16, type: "triangle", gain: 0.1 });
    s.tone({ freq: midi(88 + [0, 2, 4, 7, 9, 12, 14, 16, 19][step]), dur: 0.1, type: "sine", gain: 0.06, at: s.now + 0.04 });
  }

  /** His fists catch fire. */
  fire() {
    const s = this.sound;
    [0, 4, 7, 12, 16].forEach((n, i) => s.tone({ freq: midi(64 + n), dur: 0.14, type: "square", gain: 0.07, at: s.now + i * 0.045 }));
    s.noise({ dur: 0.5, gain: 0.22, freq: 300, to: 4200, q: 0.8, attack: 0.2, bus: this.echo });
    s.tone({ freq: 70, to: 150, dur: 0.4, type: "sawtooth", gain: 0.12, attack: 0.1 });
  }

  /** And go out again. */
  cool() {
    const s = this.sound;
    s.noise({ dur: 0.35, gain: 0.1, freq: 3600, to: 500, q: 0.8 });
    s.tone({ freq: midi(71), to: midi(64), dur: 0.2, type: "triangle", gain: 0.06 });
  }

  /* ------------------------------------------------------- the toy's parts */

  /** A toy has got worse (the n-th time of six): a groan of metal, deeper each time; then fire catching, then an alarm. */
  worse(stage, kind = "metal") {
    const s = this.sound;
    if (kind === "rubber") {
      s.tone({ freq: 520, to: 180, dur: 0.3, type: "sine", gain: 0.2 });
      s.tone({ freq: 180, to: 420, dur: 0.18, type: "triangle", gain: 0.12, at: s.now + 0.22 });
    } else {
      s.tone({ freq: 150 - stage * 9, to: 70, dur: 0.32, type: "sawtooth", gain: 0.13, attack: 0.03 });
      s.noise({ dur: 0.22, gain: 0.2, freq: 900, to: 260, q: 1.6 });
    }
    if (stage === 3) s.noise({ dur: 0.7, gain: 0.1, freq: 2400, to: 5200, q: 0.9, attack: 0.25 }); // the first hiss of smoke
    if (stage === 5 && kind !== "rubber") {
      // it catches fire
      s.noise({ dur: 0.5, gain: 0.26, freq: 180, to: 1300, q: 0.6, type: "lowpass", attack: 0.16, bus: this.echo });
      s.tone({ freq: 60, to: 120, dur: 0.35, type: "sawtooth", gain: 0.14, attack: 0.1 });
    }
    if (stage === 6) {
      // and somewhere in it something still thinks it can call for help
      const [hi, lo] = kind === "rubber" ? [1760, 1175] : [1480, 1110];
      for (let i = 0; i < 6; i++) s.tone({ freq: i % 2 ? lo : hi, dur: 0.09, type: "square", gain: 0.055, at: s.now + 0.1 + i * 0.12 });
    }
  }

  /** A part comes off: `kind` is what it is made of, `heavy` about how much of it there is (a mirror 0.2, a wheel 1.5). */
  shed(kind, heavy = 1, blown = false) {
    const s = this.sound, gain = blown ? 0.5 : 1;
    if (kind === "glass") {
      s.noise({ dur: 0.2, gain: 0.3 * gain, freq: 5200, q: 0.5, type: "highpass" });
      for (let i = 0; i < 7; i++) s.tone({ freq: rand(2400, 6400), dur: rand(0.05, 0.14), type: "sine", gain: 0.05 * gain, at: s.now + rand(0, 0.26), pan: rand(-0.6, 0.6) });
    } else if (kind === "rubber") {
      s.tone({ freq: 380, to: 1300, dur: 0.07, type: "sine", gain: 0.3 * gain });
      s.tone({ freq: 200, to: 110, dur: 0.16, type: "triangle", gain: 0.22 * gain, at: s.now + 0.03 });
    } else if (kind === "plastic") {
      s.noise({ dur: 0.05, gain: 0.3 * gain, freq: 3200, q: 0.8 });
      s.tone({ freq: rand(800, 1100), to: 300, dur: 0.09, type: "triangle", gain: 0.2 * gain });
    } else {
      const ring = rand(900, 1500) / Math.sqrt(heavy);
      s.noise({ dur: 0.05, gain: 0.3 * gain, freq: 2600, q: 0.6 });
      s.tone({ freq: ring, dur: 0.28, type: "triangle", gain: 0.11 * gain });
      s.tone({ freq: ring * 1.71, dur: 0.2, type: "sine", gain: 0.09 * gain });
      s.tone({ freq: ring * 2.9, dur: 0.12, type: "sine", gain: 0.06 * gain });
    }
  }

  /** A part that came off hits the canvas: `hard` from 0 to 1. */
  clatter(kind, hard = 0.5, heavy = 1) {
    const s = this.sound, gain = 0.25 + 0.75 * hard;
    if (kind === "rubber") {
      s.tone({ freq: 150 / Math.sqrt(heavy), to: 70, dur: 0.14, type: "sine", gain: 0.4 * gain, attack: 0.003 });
      s.tone({ freq: 330 / Math.sqrt(heavy), to: 160, dur: 0.08, type: "triangle", gain: 0.14 * gain });
    } else if (kind === "plastic") {
      s.noise({ dur: 0.04, gain: 0.16 * gain, freq: 2400, q: 1 });
      s.tone({ freq: rand(500, 900), to: 300, dur: 0.05, type: "triangle", gain: 0.1 * gain });
    } else {
      const ring = rand(700, 1300) / Math.sqrt(heavy);
      s.noise({ dur: 0.04, gain: 0.16 * gain, freq: 3000, q: 0.8 });
      s.tone({ freq: ring, dur: 0.14, type: "triangle", gain: 0.08 * gain });
      s.tone({ freq: ring * 2.2, dur: 0.08, type: "sine", gain: 0.05 * gain });
    }
  }

  /** A toy is on its way down to the lift: the whistle of something falling. */
  drop() {
    const s = this.sound;
    s.tone({ freq: 1500, to: 520, dur: 0.5, type: "sine", gain: 0.07, attack: 0.05 });
    s.tone({ freq: 1512, to: 528, dur: 0.5, type: "triangle", gain: 0.03, attack: 0.05 });
  }

  /** A toy lands on the lift. */
  thud(kind = "metal") {
    const s = this.sound;
    s.tone({ freq: 120, to: 42, dur: 0.26, type: "sine", gain: 0.7, attack: 0.002 });
    s.tone({ freq: 260, to: 90, dur: 0.14, type: "triangle", gain: 0.3, attack: 0.002 });
    s.noise({ dur: 0.2, gain: 0.3, freq: 700, to: 180, q: 0.5, type: "lowpass", bus: this.echo });
    if (kind === "rubber") s.tone({ freq: 300, to: 520, dur: 0.14, type: "sine", gain: 0.14, at: s.now + 0.08 });
    else for (let i = 0; i < 3; i++) s.tone({ freq: rand(600, 1500), dur: 0.1, type: "triangle", gain: 0.05, at: s.now + 0.04 + i * 0.05 });
  }

  /** It blows up: a crack, a boom that goes down and down, a roar, and the hall answering. */
  boom(size = 1) {
    const s = this.sound, echo = this.echo;
    s.noise({ dur: 0.04, gain: 0.6, freq: 2600, q: 0.3, type: "highpass" });
    s.tone({ freq: 150, to: 26, dur: 1.0, type: "sine", gain: 0.8 * size, attack: 0.003 });
    s.tone({ freq: 300, to: 60, dur: 0.5, type: "sawtooth", gain: 0.22 * size, attack: 0.003 });
    s.tone({ freq: 96, to: 34, dur: 0.6, type: "square", gain: 0.14 * size, attack: 0.003 });
    s.noise({ dur: 1.3, gain: 0.5 * size, freq: 3200, to: 110, q: 0.4, type: "lowpass", bus: echo });
    s.noise({ dur: 0.55, gain: 0.26 * size, freq: 700, to: 300, q: 0.7, bus: echo });
    // what was the toy comes down again
    for (let i = 0; i < 9; i++) s.tone({ freq: rand(500, 2400), dur: rand(0.04, 0.12), type: "triangle", gain: 0.05, at: s.now + rand(0.25, 1.3), pan: rand(-0.7, 0.7) });
    // the music ducks under it
    s.music?.gain.setTargetAtTime(s.musicVolume * 0.4, s.now, 0.01);
    s.music?.gain.setTargetAtTime(s.musicVolume, s.now + 0.6, 0.3);
  }

  /** The astronaut's pack fires and he goes up. */
  launch() {
    const s = this.sound;
    s.noise({ dur: 1.5, gain: 0.5, freq: 260, to: 2600, q: 0.6, attack: 0.5, bus: this.echo });
    s.tone({ freq: 90, to: 520, dur: 1.4, type: "sawtooth", gain: 0.16, attack: 0.4 });
    s.tone({ freq: 400, to: 1800, dur: 1.2, type: "sine", gain: 0.07, attack: 0.5, at: s.now + 0.3 });
  }

  /** A rocket bursts overhead. */
  crackle() {
    const s = this.sound;
    s.noise({ dur: 0.06, gain: 0.5, freq: 1800, q: 0.4, type: "highpass" });
    s.tone({ freq: 190, to: 60, dur: 0.3, type: "sine", gain: 0.5, attack: 0.002 });
    s.noise({ dur: 0.5, gain: 0.26, freq: 2400, to: 500, q: 0.5, bus: this.echo });
    for (let i = 0; i < 16; i++) s.noise({ dur: 0.02, gain: 0.1, freq: rand(4000, 9000), q: 4, at: s.now + rand(0.12, 0.8), pan: rand(-0.8, 0.8) });
  }

  /* ------------------------------------------------------------- the hall */

  /** The ring bell: once to begin a round, three times when a toy is done for. */
  bell(times = 1) {
    const s = this.sound;
    for (let k = 0; k < times; k++) {
      const at = s.now + k * 0.17;
      s.noise({ dur: 0.02, gain: 0.2, freq: 3200, q: 0.6, at });
      for (const [ratio, gain, dur] of [[1, 0.22, 1.3], [2.01, 0.12, 0.9], [2.76, 0.1, 0.7], [3.52, 0.07, 0.5], [5.4, 0.05, 0.3]]) s.tone({ freq: 660 * ratio, dur: dur * (k === times - 1 ? 1 : 0.5), type: "sine", gain, at, attack: 0.002 });
    }
  }

  /** The people watching: a cheer, from a murmur of approval (0.3) to the roof coming off (1), for `long` seconds. */
  cheer(amount = 1, long = 1.2 + amount * 1.6) {
    const s = this.sound, ctx = s.ctx;
    if (!s.ready) return;
    const t = ctx.currentTime;
    for (const [freq, q, gain] of [[620, 0.9, 0.42], [1250, 1.1, 0.34], [2300, 1.4, 0.2]]) {
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), wob = ctx.createOscillator(), depth = ctx.createGain();
      src.buffer = s.noiseBuffer;
      src.loop = true;
      band.type = "bandpass";
      band.frequency.value = freq;
      band.Q.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * amount, t + 0.22);
      g.gain.setValueAtTime(gain * amount, t + 0.22 + long * 0.4);
      g.gain.exponentialRampToValueAtTime(gain * amount * 0.03, t + long);
      g.gain.linearRampToValueAtTime(0, t + long + 0.04);
      // many voices are never steady
      wob.frequency.value = rand(3, 7);
      depth.gain.value = freq * 0.14;
      wob.connect(depth).connect(band.frequency);
      src.connect(band).connect(g).connect(s.fx);
      src.start(t, Math.random());
      wob.start(t);
      src.stop(t + long + 0.05);
      wob.stop(t + long + 0.05);
      src.onended = () => (src.disconnect(), band.disconnect(), g.disconnect(), wob.disconnect(), depth.disconnect());
    }
    // and someone always whistles
    if (amount > 0.6) for (let i = 0; i < 2; i++) s.tone({ freq: rand(2100, 2500), to: rand(2800, 3300), dur: 0.3, type: "sine", gain: 0.05, at: s.now + rand(0.2, 0.9), pan: rand(-0.8, 0.8), attack: 0.05 });
  }

  /** "Round 2": two beats of a drum and a chord of horns. */
  round(key = 52) {
    const s = this.sound;
    for (const [at, gain] of [[0, 0.6], [0.2, 0.75]]) {
      s.tone({ freq: 120, to: 60, dur: 0.24, type: "sine", gain, at: s.now + at, attack: 0.003 });
      s.noise({ dur: 0.1, gain: 0.12, freq: 500, q: 0.6, at: s.now + at });
    }
    for (const n of [0, 7, 12, 16]) {
      s.tone({ freq: midi(key + n), dur: 0.55, type: "sawtooth", gain: 0.05, at: s.now + 0.2, attack: 0.02, bus: this.echo });
      s.tone({ freq: midi(key + n), dur: 0.55, type: "square", gain: 0.03, at: s.now + 0.2, attack: 0.02, detune: 8 });
    }
  }

  /** A toy is done for: the bell, the crowd, and three notes going up. */
  knockout(key = 52) {
    const s = this.sound;
    this.bell(3);
    this.cheer(1);
    [0, 7, 12].forEach((n, i) => s.tone({ freq: midi(key + 12 + n), dur: 0.2, type: "square", gain: 0.09, at: s.now + 0.35 + i * 0.1, bus: this.echo }));
  }

  /** Points being counted up: a tick that climbs. `part` from 0 to 1. */
  tally(part) {
    this.sound.tone({ freq: 700 + part * 900, dur: 0.04, type: "square", gain: 0.035 });
  }

  /** A button. */
  press() {
    const s = this.sound;
    s.tone({ freq: 520, to: 780, dur: 0.07, type: "triangle", gain: 0.12 });
  }
}

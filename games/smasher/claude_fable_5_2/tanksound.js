// Project Smasher — what the tank robot sounds like.
//
//   roll     it drives to its place: a motor, and the clatter of its tracks
//   turn     it folds up into a robot, or down into a tank: motors that whine, a ratchet, parts that
//            lock with a clank, and at the end the robot coming on (or the tank's motor)
//   fire     the cannon: a crack, a thump, the breech
//   whizz    the shell on its way, in the slow motion it is shown in
//   burst    its charge going off in the wall
//   beam     the two sound lasers: a hum that wobbles as the waves on the beams do, and bites
//            while it cuts
//   note     a block that has become sound: its own note, in the voice of what it was made of
//            (wood knocks, concrete clacks, steel and gold ring, styrofoam squeaks)
//
// All of it is made on the spot from tones and noise, as every sound of this game is, and it plays
// into the game's own sound output, so its switch silences this too. As with the light-speed sling
// (lightsound.js): a phone's loudspeaker gives next to nothing below 200 Hz, so whatever is low here
// has something higher with it.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** The hall: noise that dies away. A short one: this is a hall of paper. */
function hallOf(ctx, seconds) {
  const rate = ctx.sampleRate, n = Math.floor(seconds * rate), buffer = ctx.createBuffer(2, n, rate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      low += (0.5 * (1 - u) ** 2 + 0.05) * (Math.random() * 2 - 1 - low);
      data[i] = low * Math.exp(-6 * u) * Math.min(1, i / (0.003 * rate));
    }
  }
  return buffer;
}

export class TankSound {
  /**
   * @param {BaseAudioContext} ctx
   * @param {AudioNode} out  what it plays into
   * @param {AudioBuffer} noise  a second of white noise
   */
  constructor(ctx, out, noise) {
    this.ctx = ctx;
    this.noise = noise;
    this.bus = ctx.createGain();
    this.send = ctx.createGain();
    const hall = ctx.createConvolver(), wet = ctx.createGain();
    hall.buffer = hallOf(ctx, 1.8);
    wet.gain.value = 0.36;
    this.bus.connect(out);
    this.send.connect(hall).connect(wet).connect(out);
    this.rasp = new Float32Array(1025);
    for (let i = 0; i < this.rasp.length; i++) this.rasp[i] = Math.tanh(2.4 * (i / 512 - 1));
    this.groups = new Map();
    this.hum = null; // the lasers, while they are on
    this.motor = null; // the tank, while it drives
    this.ringing = []; // when each note that sounds will be over: no more than a dozen at once
    this.said = []; // which cues were given, and when: for whoever checks
    this.real = typeof OfflineAudioContext === "undefined" || !(ctx instanceof OfflineAudioContext);
  }

  /* ------------------------------------------------------------ the parts */

  #note(cue, at = 0) {
    this.said.push([cue, Math.round((this.ctx.currentTime + at) * 1000) / 1000]);
    if (this.said.length > 60) this.said.shift();
  }
  /** Sounds that can be ended together: what plays into the group goes to the output, and `hall` of it into the hall. */
  #group(name, hall = 0) {
    this.#end(name);
    const ctx = this.ctx, gain = ctx.createGain();
    gain.connect(this.bus);
    if (hall) {
      const send = ctx.createGain();
      send.gain.value = hall;
      gain.connect(send).connect(this.send);
    }
    const group = { gain, sources: [] };
    this.groups.set(name, group);
    return group;
  }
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
    if (this.real) setTimeout(() => group.gain.disconnect(), (at + fade + 0.3) * 1000);
  }
  #pan(node, into, pan) {
    if (!pan || !this.ctx.createStereoPanner) return node.connect(into);
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    node.connect(panner).connect(into);
  }
  /** A tone that goes from one pitch to another and dies away. */
  #tone(into, at, { type = "sine", freq, to = null, dur, gain, attack = 0.005, pan = 0 }) {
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
  }
  /** Noise through a filter that may move, dying away: at once, or after it has stood for `hold` seconds. */
  #burst(into, at, { dur, gain, type = "bandpass", freq, to = null, q = 0.8, attack = 0.003, hold = 0, pan = 0 }) {
    const ctx = this.ctx, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, at);
    if (to) filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + dur);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + attack);
    if (hold) level.gain.setValueAtTime(Math.max(0.0002, gain), at + attack + hold);
    level.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    source.connect(filter).connect(level);
    this.#pan(level, into.gain, pan);
    source.start(at, Math.random() * 0.9);
    source.stop(at + dur + 0.05);
    into.sources.push(source);
  }
  /** Metal meeting metal: tones that belong to no chord, the high ones over first, and the knock itself. */
  #clank(into, at, pitch, gain, dur = 0.3, pan = 0) {
    for (const [times, part, lasts] of [[1, 1, 1], [2.27, 0.6, 0.7], [3.58, 0.42, 0.5], [5.55, 0.25, 0.32]]) this.#tone(into, at, { type: "sine", freq: pitch * times, to: pitch * times * 0.985, dur: dur * lasts, gain: gain * part, attack: 0.002, pan });
    this.#burst(into, at, { dur: 0.03, gain: gain * 1.4, freq: pitch * 2.4, q: 0.7, pan });
  }
  /** A motor that turns something: a saw's whine that rises or falls, through a narrow filter, with a ratchet clicking under it. */
  #servo(into, at, dur, from, to, gain) {
    const ctx = this.ctx, osc = ctx.createOscillator(), thin = ctx.createBiquadFilter(), level = ctx.createGain(), wow = ctx.createOscillator(), depth = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + dur * 0.8);
    osc.frequency.exponentialRampToValueAtTime(to * 0.82, at + dur);
    wow.frequency.value = 31;
    depth.gain.value = from * 0.03;
    wow.connect(depth).connect(osc.frequency);
    thin.type = "bandpass";
    thin.Q.value = 2.2;
    thin.frequency.setValueAtTime(from * 3, at);
    thin.frequency.exponentialRampToValueAtTime(to * 3, at + dur);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(gain, at + 0.04);
    level.gain.setValueAtTime(gain, at + dur - 0.07);
    level.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(thin).connect(level).connect(into.gain);
    for (const node of [osc, wow]) {
      node.start(at);
      node.stop(at + dur + 0.05);
      into.sources.push(node);
    }
    // the ratchet: quick at first, slower as the part comes to its place
    for (let t = 0.03; t < dur - 0.02; t += 0.03 + 0.035 * (t / dur) ** 2) this.#burst(into, at + t, { dur: 0.012, gain: gain * 0.55, freq: 2300 + 900 * Math.random(), q: 2 });
  }

  /* ------------------------------------------------------------- the cues */

  /** The tank drives: call this with every picture while it does. `level` is how fast, 0 (it stands: the motor dies) to 1. */
  roll(level) {
    const ctx = this.ctx, now = ctx.currentTime;
    level = clamp(level, 0, 1);
    let motor = this.motor;
    if (!motor) {
      if (level <= 0) return;
      this.#note("roll");
      const group = this.#group("roll", 0.1);
      group.gain.gain.value = 0;
      // a motor: two saws a fifth apart through a filter, chopped as cylinders fire
      const chop = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain(), dark = ctx.createBiquadFilter();
      beat.type = "square";
      depth.gain.value = 0.45;
      chop.gain.value = 0.55;
      beat.connect(depth).connect(chop.gain);
      dark.type = "lowpass";
      dark.frequency.value = 900;
      const voices = [1, 1.5, 2.02].map((times) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.connect(dark);
        osc.start();
        return { osc, times };
      });
      dark.connect(chop).connect(group.gain);
      beat.start();
      group.sources.push(beat, ...voices.map((v) => v.osc));
      motor = this.motor = { group, beat, voices, clatter: 0 };
    }
    const pitch = 62 + 44 * level;
    for (const { osc, times } of motor.voices) osc.frequency.setTargetAtTime(pitch * times, now, 0.08);
    motor.beat.frequency.setTargetAtTime(13 + 16 * level, now, 0.08);
    motor.group.gain.gain.setTargetAtTime(level > 0 ? 0.05 + 0.07 * level : 0, now, 0.07);
    // the tracks: links that come down on the floor, the more the faster it goes
    if (level > 0.05 && now >= motor.clatter) {
      motor.clatter = now + 0.05 + 0.07 * (1 - level) + 0.03 * Math.random();
      this.#burst(motor.group, now, { dur: 0.02, gain: 0.5 + 0.5 * level, freq: 1500 + 1400 * Math.random(), q: 1.4, pan: Math.random() - 0.5 });
      this.#tone(motor.group, now, { type: "triangle", freq: 420 + 240 * Math.random(), to: 300, dur: 0.035, gain: 0.5 });
    }
    if (level <= 0) {
      this.motor = null;
      this.#end("roll", 0.35);
    }
  }

  /** It folds up into the robot (`up`) or down into the tank, in `seconds`. `at` is in seconds from now, here and below. */
  turn(up, seconds = 1.8, at = 0) {
    const t = this.ctx.currentTime + at, T = seconds;
    this.#note(up ? "turn up" : "turn down", at);
    const group = this.#group("turn", 0.3);
    // something lets go
    this.#tone(group, t, { type: "triangle", freq: 380, to: 150, dur: 0.12, gain: 0.5 });
    this.#burst(group, t, { dur: 0.03, gain: 0.5, type: "highpass", freq: 2400 });
    if (up) {
      // the shell swings up; then the arms and the head come out; each part locks
      this.#servo(group, t + 0.04 * T, 0.54 * T, 170, 520, 0.3);
      this.#clank(group, t + 0.6 * T, 430, 0.34, 0.32, -0.2);
      this.#servo(group, t + 0.5 * T, 0.38 * T, 380, 900, 0.2);
      this.#tone(group, t + 0.64 * T, { type: "sine", freq: 520, to: 1700, dur: 0.16 * T * 0.6, gain: 0.16 });
      this.#clank(group, t + 0.88 * T, 620, 0.3, 0.26, 0.2);
      // and the robot is on: three notes upwards, held for a moment, bright
      const on = t + 0.93 * T;
      for (const [i, pitch] of [392, 523.3, 784].entries()) {
        this.#tone(group, on + i * 0.07, { type: "sawtooth", freq: pitch, dur: 0.6 - i * 0.07, gain: 0.2, attack: 0.012, pan: (i - 1) * 0.4 });
        this.#tone(group, on + i * 0.07, { type: "sine", freq: pitch * 2, dur: 0.5 - i * 0.07, gain: 0.14, attack: 0.012 });
      }
    } else {
      // the other way round: head and arms in, the shell comes down and shuts, and the motor turns over
      this.#servo(group, t + 0.08 * T, 0.38 * T, 900, 380, 0.2);
      this.#tone(group, t + 0.18 * T, { type: "sine", freq: 1500, to: 480, dur: 0.16 * T * 0.6, gain: 0.14 });
      this.#clank(group, t + 0.44 * T, 620, 0.28, 0.22, 0.2);
      this.#servo(group, t + 0.42 * T, 0.5 * T, 520, 170, 0.3);
      this.#clank(group, t + 0.94 * T, 330, 0.4, 0.36, -0.1);
      this.#burst(group, t + 0.94 * T, { dur: 0.2, gain: 0.45, freq: 900, to: 320, q: 0.6 });
      const rev = t + 0.99 * T;
      for (const times of [2, 3, 4.04, 6.02]) this.#tone(group, rev, { type: "sawtooth", freq: 78 * times, to: 120 * times, dur: 0.6, gain: 0.16, attack: 0.03 });
      this.#burst(group, rev, { dur: 0.55, gain: 0.3, freq: 500, to: 1100, q: 0.7 });
    }
  }

  /** The cannon fires. */
  fire(at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    this.#note("fire", at);
    const group = this.#group("fire", 0.45);
    // the crack, and the thump of all that gas; the thump is driven until it rasps, so that a small loudspeaker gives it too
    // (the crack comes at once; the roar a few thousandths of a second later, when the page's limiter has it in hand)
    this.#burst(group, t, { dur: 0.06, gain: 0.32, type: "highpass", freq: 2600, attack: 0.001 });
    this.#burst(group, t, { dur: 0.5, gain: 0.6, freq: 2300, to: 850, q: 0.7, attack: 0.016, hold: 0.07 });
    this.#burst(group, t, { dur: 0.65, gain: 0.6, freq: 1200, to: 430, q: 0.6, attack: 0.016, hold: 0.09 });
    this.#burst(group, t, { dur: 0.6, gain: 0.2, freq: 520, to: 190, q: 0.5, attack: 0.009 });
    const drive = ctx.createWaveShaper(), thump = { gain: ctx.createGain(), sources: group.sources };
    drive.curve = this.rasp;
    thump.gain.gain.value = 1.6;
    thump.gain.connect(drive).connect(group.gain);
    this.#tone(thump, t, { type: "triangle", freq: 210, to: 55, dur: 0.34, gain: 0.16, attack: 0.009 });
    this.#tone(thump, t, { type: "sine", freq: 104, to: 38, dur: 0.5, gain: 0.08, attack: 0.009 });
    // it comes back from the hall's far wall
    this.#burst(group, t + 0.19, { dur: 0.3, gain: 0.2, freq: 900, to: 380, q: 0.6, pan: 0.5 });
    // the breech, and the empty case on the floor
    this.#clank(group, t + 0.09, 540, 0.16, 0.2);
    this.#clank(group, t + 0.52, 1180, 0.1, 0.28, -0.3);
    this.#clank(group, t + 0.66, 1330, 0.06, 0.2, -0.4);
  }

  /** The shell on its way, as long as it is shown: something that tears past. */
  whizz(seconds = 0.3, at = 0) {
    const t = this.ctx.currentTime + at, dur = clamp(seconds, 0.08, 1.2);
    this.#note("whizz", at);
    const group = this.#group("whizz", 0.1);
    this.#burst(group, t, { dur, gain: 0.16, freq: 900, to: 3000, q: 1.6, attack: dur * 0.5 });
    this.#tone(group, t, { type: "sawtooth", freq: 1500, to: 620, dur, gain: 0.035, attack: dur * 0.4 });
  }

  /** The shell's charge goes off in the wall. `size` is 0 to 1: how much of it there is to hear (a second one soon after the first is less). */
  burst(size = 1, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, long = 1.2 + 1.2 * size, rnd = Math.random;
    this.#note("burst", at);
    this.#end("whizz", 0.02, at);
    const group = this.#group("burst", 0.5);
    group.gain.gain.value = 0.56 + 0.22 * size;
    this.#burst(group, t, { dur: 0.06, gain: 0.4, type: "highpass", freq: 3000, attack: 0.001 });
    this.#burst(group, t, { dur: 0.7, gain: 0.64, freq: 2600, to: 900, q: 0.7, attack: 0.016, hold: 0.1 });
    this.#burst(group, t, { dur: 0.9, gain: 0.6, freq: 1400, to: 480, q: 0.6, attack: 0.016, hold: 0.13 });
    this.#burst(group, t, { dur: long * 0.7, gain: 0.4, freq: 760, to: 260, q: 0.5, attack: 0.009 });
    this.#burst(group, t + 0.03, { dur: long, gain: 0.16, freq: 420, to: 200, q: 0.5, attack: 0.06 });
    const drive = ctx.createWaveShaper(), thump = { gain: ctx.createGain(), sources: group.sources };
    drive.curve = this.rasp;
    thump.gain.gain.value = 1.5;
    thump.gain.connect(drive).connect(group.gain);
    this.#tone(thump, t, { type: "triangle", freq: 170, to: 46, dur: 0.5, gain: 0.15, attack: 0.009 });
    this.#tone(thump, t + 0.02, { type: "sine", freq: 92, to: 30, dur: long * 0.8, gain: 0.07 });
    // what it threw comes down, to both sides
    for (let i = 0; i < 12; i++) {
      const u = rnd();
      this.#burst(group, t + 0.12 + 1.5 * u * u, { dur: 0.05 + 0.07 * rnd(), gain: 0.3 * (1 - 0.6 * u), freq: 500 + 1700 * rnd(), q: 1.2, pan: rnd() * 2 - 1 });
    }
  }

  /**
   * The two sound lasers: call this with every picture while the robot stands. `level` is 0 (off) to 1 (both
   * on); `cutting` is 0 to 1, how hard they are at work on a block.
   */
  beam(level, cutting = 0) {
    const ctx = this.ctx, now = ctx.currentTime;
    level = clamp(level, 0, 1);
    let hum = this.hum;
    if (!hum) {
      if (level <= 0) return;
      this.#note("beam");
      const group = this.#group("beam", 0.18);
      group.gain.gain.value = 0;
      // Two saws that are not quite in tune and a square under them, through a narrow filter that a slow wave moves
      // up and down: the wobble of the waves on the beams. Over it two high tones that beat, and a hiss for the cut.
      const mouth = ctx.createBiquadFilter(), wave = ctx.createOscillator(), sweep = ctx.createGain();
      mouth.type = "bandpass";
      mouth.Q.value = 5;
      mouth.frequency.value = 900;
      sweep.gain.value = 520;
      wave.connect(sweep).connect(mouth.frequency);
      wave.start();
      const voices = [[110, "sawtooth", 1], [110.8, "sawtooth", 1], [55, "square", 0.6], [220.9, "sawtooth", 0.5]].map(([freq, type, part]) => {
        const osc = ctx.createOscillator(), level = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        level.gain.value = part;
        osc.connect(level).connect(mouth);
        osc.start();
        return osc;
      });
      const body = ctx.createGain();
      body.gain.value = 1;
      mouth.connect(body).connect(group.gain);
      const high = ctx.createGain();
      high.gain.value = 0.11;
      const shine = [1320, 1331].map((freq) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = freq;
        osc.connect(high);
        osc.start();
        return osc;
      });
      high.connect(group.gain);
      const hiss = ctx.createBufferSource(), sharp = ctx.createBiquadFilter(), bite = ctx.createGain();
      hiss.buffer = this.noise;
      hiss.loop = true;
      sharp.type = "bandpass";
      sharp.frequency.value = 3600;
      sharp.Q.value = 1.4;
      bite.gain.value = 0;
      hiss.connect(sharp).connect(bite).connect(group.gain);
      hiss.start();
      group.sources.push(wave, hiss, ...voices, ...shine);
      hum = this.hum = { group, wave, sweep, bite, shine };
      // they come on with a chirp upwards
      this.#tone(group, now, { type: "sawtooth", freq: 260, to: 1500, dur: 0.16, gain: 0.5 });
    }
    hum.wave.frequency.setTargetAtTime(6.5 + 8 * cutting, now, 0.08);
    hum.sweep.gain.setTargetAtTime(420 + 260 * cutting, now, 0.08);
    hum.bite.gain.setTargetAtTime(0.5 * cutting, now, 0.05);
    for (const [i, osc] of hum.shine.entries()) osc.frequency.setTargetAtTime((i ? 1331 : 1320) * (1 + 0.12 * cutting), now, 0.1);
    hum.group.gain.gain.setTargetAtTime(level > 0 ? (0.22 + 0.08 * cutting) * level : 0, now, level > 0 ? 0.05 : 0.03);
    if (level <= 0) {
      // and go off with one downwards
      this.hum = null;
      this.#note("beam off");
      const group = this.#group("beam off", 0.15);
      this.#tone(group, now, { type: "sawtooth", freq: 1100, to: 180, dur: 0.2, gain: 0.12 });
      this.#end("beam", 0.12);
    }
  }

  /**
   * A block has become sound: its note, at `pitch` hertz, in the voice of what it was made of. `pan` is where it
   * was, from -1 at the left to 1. No more than a dozen ring at once: where blocks go faster than that, some go unheard.
   */
  note(pitch, material, pan = 0, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    this.ringing = this.ringing.filter((until) => until > t);
    if (this.ringing.length >= 12) return false;
    let group = this.groups.get("notes");
    if (!group) {
      group = this.#group("notes", 0.3);
      group.gain.gain.value = 0.72;
    }
    if (group.sources.length > 400) group.sources.splice(0, 200); // those are long over
    let lasts = 0.3;
    if (material === "wood") {
      // a bar of wood struck: the note, short, and the knock
      this.#tone(group, t, { type: "sine", freq: pitch, dur: 0.26, gain: 0.21, attack: 0.003, pan });
      this.#tone(group, t, { type: "sine", freq: pitch * 4, dur: 0.07, gain: 0.07, attack: 0.002, pan });
      this.#burst(group, t, { dur: 0.018, gain: 0.12, freq: 2100, q: 1, pan });
    } else if (material === "concrete") {
      // stone: more knock than note
      this.#tone(group, t, { type: "triangle", freq: pitch, to: pitch * 0.93, dur: 0.13, gain: 0.32, attack: 0.002, pan });
      this.#burst(group, t, { dur: 0.045, gain: 0.32, freq: pitch * 2.6, q: 1.1, pan });
      lasts = 0.16;
    } else if (material === "steel") {
      // a steel bar: it rings on, with overtones that belong to no chord
      for (const [times, part, long] of [[1, 1, 0.9], [2.76, 0.5, 0.5], [5.4, 0.25, 0.25]]) this.#tone(group, t, { type: "sine", freq: pitch * times, dur: long, gain: 0.105 * part, attack: 0.002, pan });
      lasts = 0.6;
    } else if (material === "gold") {
      // gold: soft and long, a chime
      this.#tone(group, t, { type: "sine", freq: pitch, dur: 1.1, gain: 0.095, attack: 0.008, pan });
      this.#tone(group, t, { type: "sine", freq: pitch * 2, dur: 0.8, gain: 0.042, attack: 0.008, pan });
      this.#tone(group, t, { type: "sine", freq: pitch * 3.01, dur: 0.5, gain: 0.024, attack: 0.006, pan });
      lasts = 0.7;
    } else {
      // styrofoam: its own note is very low, so it is heard by the squeak three octaves over it
      this.#tone(group, t, { type: "square", freq: pitch * 8, to: pitch * 11, dur: 0.07, gain: 0.17, attack: 0.004, pan });
      this.#tone(group, t, { type: "triangle", freq: pitch * 4, dur: 0.1, gain: 0.24, attack: 0.004, pan });
      this.#burst(group, t, { dur: 0.03, gain: 0.17, freq: 4200, q: 1.5, pan });
      lasts = 0.1;
    }
    this.ringing.push(t + lasts);
    return true;
  }

  /** All of it stops, now. */
  stop() {
    if (this.groups.size) this.#note("stop");
    this.hum = this.motor = null;
    this.ringing.length = 0;
    for (const name of [...this.groups.keys()]) this.#end(name, 0.04);
  }
}

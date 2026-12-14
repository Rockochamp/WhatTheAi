// Project Smasher — what the tank robot sounds like.
//
//   roll     it drives to its place: a motor, and the clatter of its tracks
//   turn     it folds up into a robot, or down into a tank: motors that whine, a ratchet, parts that
//            lock with a clank, and at the end the robot coming on (or the tank's motor)
//   fire     the cannon: a crack, a roar that rolls on, the breech
//   whizz    the rod on its way, in the slow motion it is shown in
//   bore     the rod in the wall: a grind that climbs for as long as it bores, and with crack() every
//            block that gives way to it
//   hush     the moment before its charge goes off: all of that is cut off, and one faint, high note
//            is left, the trap that held the antimatter coming open
//   swell    the charge has gone off, and a fireball grows in slow motion: a crack, and a roar that
//            swells and climbs until all is white
//   rumble   and then: thunder that rolls on under the result. (The blow itself, as the picture
//            turns white, is the light-speed sling's arrival, lightsound.js: the page plays that
//            with this.)
//   beam     the two sound lasers: a growl that wobbles as the waves on the beams do, a scream over
//            it, and a roar while they are at work
//   note     a block that has become sound: its own note, in the voice of what it was made of
//            (wood knocks, concrete clacks, steel and gold ring, styrofoam squeaks)
//
// All of it is made on the spot from tones and noise, as every sound of this game is, and it plays
// into the game's own sound output, so its switch silences this too. As with the light-speed sling
// (lightsound.js): a phone's loudspeaker gives next to nothing below 200 Hz, so whatever is low here
// has something higher with it.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** How much of the hall is heard. */
const WET = 0.36;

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
    const hall = ctx.createConvolver(), wet = (this.wet = ctx.createGain());
    hall.buffer = hallOf(ctx, 1.8);
    wet.gain.value = WET;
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
  /** Noise that keeps on, through a filter: for whoever sets its pitch and its level. Returns { filter, level, source }, with the level at nothing. */
  #hiss(into, at, type, freq, q) {
    const ctx = this.ctx, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(into.gain);
    source.start(at, Math.random() * 0.9);
    into.sources.push(source);
    return { filter, level, source };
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
    // it comes back from the hall's far wall, and rolls on
    this.#burst(group, t + 0.19, { dur: 0.3, gain: 0.2, freq: 900, to: 380, q: 0.6, pan: 0.5 });
    this.#burst(group, t + 0.08, { dur: 1.3, gain: 0.2, freq: 760, to: 240, q: 0.5, attack: 0.05, hold: 0.1 });
    // the breech, and the empty case on the floor
    this.#clank(group, t + 0.09, 540, 0.16, 0.2);
    this.#clank(group, t + 0.52, 1180, 0.1, 0.28, -0.3);
    this.#clank(group, t + 0.66, 1330, 0.06, 0.2, -0.4);
  }

  /** The rod on its way, as long as it is shown: something that tears past. */
  whizz(seconds = 0.3, at = 0) {
    const t = this.ctx.currentTime + at, dur = clamp(seconds, 0.08, 1.2);
    this.#note("whizz", at);
    const group = this.#group("whizz", 0.1);
    this.#burst(group, t, { dur, gain: 0.16, freq: 900, to: 3000, q: 1.6, attack: dur * 0.5 });
    this.#tone(group, t, { type: "sawtooth", freq: 1500, to: 620, dur, gain: 0.035, attack: dur * 0.4 });
  }

  /**
   * The rod is in the wall and bores, shown for about `seconds`: a grind that climbs, and the scream of metal on what
   * it goes through. It keeps on until hush() cuts it off.
   */
  bore(seconds = 1.4, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, T = clamp(seconds, 0.4, 4);
    this.#note("bore", at);
    this.#end("whizz", 0.02, at);
    const group = this.#group("bore", 0.25);
    group.gain.gain.value = 0.42;
    // the grind: two saws a fifth apart that climb, chopped as teeth bite, through a mouth that opens as they climb
    const mouth = ctx.createBiquadFilter(), chop = ctx.createGain(), teeth = ctx.createOscillator(), depth = ctx.createGain(), level = ctx.createGain();
    mouth.type = "bandpass";
    mouth.Q.value = 1.1;
    mouth.frequency.setValueAtTime(650, t);
    mouth.frequency.exponentialRampToValueAtTime(2700, t + T);
    teeth.type = "square";
    teeth.frequency.setValueAtTime(34, t);
    teeth.frequency.exponentialRampToValueAtTime(96, t + T);
    depth.gain.value = 0.5;
    chop.gain.value = 0.5;
    teeth.connect(depth).connect(chop.gain);
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(0.3, t + 0.07);
    level.gain.exponentialRampToValueAtTime(0.85, t + T);
    for (const times of [1, 1.503, 2.01]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(130 * times, t);
      osc.frequency.exponentialRampToValueAtTime(640 * times, t + T);
      osc.connect(mouth);
      osc.start(t);
      group.sources.push(osc);
    }
    mouth.connect(chop).connect(level).connect(group.gain);
    teeth.start(t);
    group.sources.push(teeth);
    // the scream: noise through a narrow filter that climbs with it
    const scream = this.#hiss(group, t, "bandpass", 1700, 7);
    scream.filter.frequency.setValueAtTime(1700, t);
    scream.filter.frequency.exponentialRampToValueAtTime(5200, t + T);
    scream.level.gain.setValueAtTime(0.0001, t);
    scream.level.gain.exponentialRampToValueAtTime(0.2, t + 0.1);
    scream.level.gain.exponentialRampToValueAtTime(1, t + T);
  }
  /** A block gives way to the rod: it bursts. `strength` is 0 to 1, `pan` where it was, from -1 at the left to 1. */
  crack(strength = 1, pan = 0, at = 0) {
    const t = this.ctx.currentTime + at;
    let group = this.groups.get("cracks");
    if (!group) group = this.#group("cracks", 0.3);
    if (group.sources.length > 300) group.sources.splice(0, 150); // those are long over
    this.#burst(group, t, { dur: 0.07, gain: 0.5 * strength, freq: 900 + 1700 * Math.random(), q: 0.9, attack: 0.002, pan });
    this.#tone(group, t, { type: "triangle", freq: 260 + 120 * Math.random(), to: 95, dur: 0.08, gain: 0.4 * strength, attack: 0.002, pan });
  }
  /**
   * The moment before the charge goes off: whatever the cannon and the rod sounded like is cut off, and the hall with
   * it. One note is left, faint and very high: the trap that held the antimatter comes open.
   */
  hush(at = 0) {
    const t = this.ctx.currentTime + at;
    this.#note("hush", at);
    for (const name of ["bore", "cracks", "whizz", "fire"]) this.#end(name, 0.03, at);
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(0, t, 0.008);
    const group = this.#group("hush", 0);
    this.#tone(group, t + 0.12, { type: "sine", freq: 3520, to: 3560, dur: 0.5, gain: 0.02, attack: 0.05 });
    this.#tone(group, t + 0.12, { type: "sine", freq: 5274, dur: 0.4, gain: 0.008, attack: 0.05 });
  }
  /**
   * The charge has gone off. What is shown of it is a fireball that grows, slowed millions of times, for about
   * `seconds`: a crack as of lightning close by, and then a roar that swells and climbs, shaken faster and faster. It
   * keeps on until rumble() takes over, when all is white.
   */
  swell(seconds = 3.5, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, T = clamp(seconds, 0.6, 8);
    this.#note("swell", at);
    this.#end("hush", 0.02, at);
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(WET, t, 0.02);
    const group = this.#group("swell", 0.35);
    group.gain.gain.value = 1.6;
    // the crack
    this.#burst(group, t, { dur: 0.05, gain: 0.45, type: "highpass", freq: 3200, attack: 0.001 });
    this.#burst(group, t, { dur: 0.24, gain: 0.5, freq: 2400, to: 900, q: 0.7, attack: 0.004 });
    this.#tone(group, t, { type: "sawtooth", freq: 2900, to: 240, dur: 0.16, gain: 0.1, attack: 0.002 });
    // the roar: noise through two mouths that open, louder and louder
    for (const [from, to, gain, q] of [[260, 1500, 0.5, 0.6], [700, 3400, 0.3, 0.8]]) {
      const roar = this.#hiss(group, t, "bandpass", from, q);
      roar.filter.frequency.setValueAtTime(from, t);
      roar.filter.frequency.exponentialRampToValueAtTime(to, t + T);
      roar.level.gain.setValueAtTime(0.1 * gain, t + 0.05);
      roar.level.gain.exponentialRampToValueAtTime(gain, t + T);
    }
    // and under it tones that climb, driven until they rasp, and shaken faster and faster
    const drive = ctx.createWaveShaper(), before = ctx.createGain(), shake = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain(), level = ctx.createGain();
    drive.curve = this.rasp;
    before.gain.setValueAtTime(0.09, t);
    before.gain.exponentialRampToValueAtTime(0.9, t + T);
    wave.frequency.setValueAtTime(7, t);
    wave.frequency.exponentialRampToValueAtTime(38, t + T);
    depth.gain.value = 0.35;
    shake.gain.value = 0.65;
    wave.connect(depth).connect(shake.gain);
    level.gain.value = 0.3;
    for (const [times, part] of [[1, 0.5], [1.498, 0.4], [2.005, 0.34], [3.01, 0.2]]) {
      const osc = ctx.createOscillator(), share = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(55 * times, t);
      osc.frequency.exponentialRampToValueAtTime(147 * times, t + T);
      share.gain.value = part;
      osc.connect(share).connect(before);
      osc.start(t);
      group.sources.push(osc);
    }
    before.connect(drive).connect(shake).connect(level).connect(group.gain);
    wave.start(t);
    group.sources.push(wave);
  }
  /**
   * All is white: the megaton's thunder, that rolls on for `seconds` under what is shown after it, in swells, sinking,
   * with crackles in it that grow fewer. The roar of the growing fireball ends at once, whenever the thunder begins:
   * the blow itself is the page's to play, and it is to stand alone.
   */
  rumble(seconds = 6, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at, T = clamp(seconds, 2, 12), rnd = Math.random;
    this.#note("rumble", at);
    this.#end("swell", 0.03);
    this.#end("hush", 0.02);
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(WET, t, 0.02);
    const group = this.#group("rumble", 0.4);
    group.gain.gain.value = 0.76;
    // the blow, in the heights a small loudspeaker gives: what the light-speed sling's arrival has of it is mostly low
    this.#burst(group, t, { dur: 1.6, gain: 0.52, freq: 1500, to: 480, q: 0.5, attack: 0.02, hold: 0.4 });
    this.#burst(group, t, { dur: 1, gain: 0.3, freq: 3000, to: 1100, q: 0.7, attack: 0.02, hold: 0.2 });
    // the thunder: noise through a filter that sinks, swelling and ebbing
    const swell = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain();
    wave.frequency.value = 1.6;
    depth.gain.value = 0.3;
    swell.gain.value = 0.7;
    wave.connect(depth).connect(swell.gain);
    wave.start(t);
    wave.stop(t + T + 0.1);
    swell.connect(group.gain);
    const thunder = { gain: swell, sources: group.sources };
    group.sources.push(wave);
    for (const [from, to, gain, q] of [[1500, 420, 0.42, 0.5], [620, 240, 0.3, 0.6], [2600, 900, 0.2, 0.7]]) {
      const roll = this.#hiss(thunder, t, "bandpass", from, q);
      roll.filter.frequency.setValueAtTime(from, t);
      roll.filter.frequency.exponentialRampToValueAtTime(to, t + T);
      roll.level.gain.setValueAtTime(0.0001, t);
      roll.level.gain.exponentialRampToValueAtTime(gain, t + 1);
      roll.level.gain.setValueAtTime(gain, t + 1.5);
      roll.level.gain.exponentialRampToValueAtTime(0.14 * gain, t + 0.8 * T);
      roll.level.gain.exponentialRampToValueAtTime(0.0001, t + T);
      roll.source.stop(t + T + 0.1);
    }
    // what is low in it, driven until it rasps, so that a small loudspeaker gives it too
    const drive = ctx.createWaveShaper(), low = { gain: ctx.createGain(), sources: group.sources };
    drive.curve = this.rasp;
    low.gain.gain.value = 1.4;
    low.gain.connect(drive).connect(group.gain);
    for (let k = 0; k < 4; k++) this.#tone(low, t + 0.2 + k * (T / 5), { type: "triangle", freq: 150 - 14 * k, to: 44, dur: T / 3.2, gain: 0.2 / (1 + 0.5 * k), attack: 0.12 });
    // and the crackle of what is still coming down
    for (let i = 0; i < 26; i++) {
      const u = rnd();
      this.#burst(group, t + 0.3 + 0.8 * T * u * u, { dur: 0.04 + 0.08 * rnd(), gain: 0.22 * (1 - 0.7 * u), freq: 500 + 2200 * rnd(), q: 1.2, pan: rnd() * 2 - 1 });
    }
  }

  /**
   * The two sound lasers: call this with every picture while the robot stands. `level` is 0 (off) to 1 (both
   * on); `cutting` is 0 to 1, how much of the wall they are turning into sound just now.
   */
  beam(level, cutting = 0) {
    const ctx = this.ctx, now = ctx.currentTime;
    level = clamp(level, 0, 1);
    cutting = clamp(cutting, 0, 1);
    let hum = this.hum;
    if (!hum) {
      if (level <= 0) return;
      this.#note("beam");
      const group = this.#group("beam", 0.24);
      group.gain.gain.value = 0;
      // They come on with a crack and a sweep upward.
      const strike = this.#group("beam on", 0.3);
      this.#burst(strike, now, { dur: 0.06, gain: 0.5, type: "highpass", freq: 2800, attack: 0.001 });
      this.#tone(strike, now, { type: "sawtooth", freq: 170, to: 2600, dur: 0.16, gain: 0.34, attack: 0.012 });
      this.#tone(strike, now, { type: "square", freq: 340, to: 120, dur: 0.22, gain: 0.2, attack: 0.012 });
      // The growl: saws that are not quite in tune, a fifth over them and a square under them, driven until they rasp,
      // through a mouth that a slow wave opens and shuts: the wobble of the waves on the beams.
      const drive = ctx.createWaveShaper(), mouth = ctx.createBiquadFilter(), wave = ctx.createOscillator(), sweep = ctx.createGain(), body = ctx.createGain();
      drive.curve = this.rasp;
      mouth.type = "bandpass";
      mouth.Q.value = 2.6;
      mouth.frequency.value = 1000;
      sweep.gain.value = 520;
      wave.connect(sweep).connect(mouth.frequency);
      wave.start();
      const voices = [[98, "sawtooth", 0.5], [98.9, "sawtooth", 0.5], [147.4, "sawtooth", 0.36], [49, "square", 0.34], [196.7, "sawtooth", 0.24]].map(([freq, type, part]) => {
        const osc = ctx.createOscillator(), part_ = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        part_.gain.value = part;
        osc.connect(part_).connect(drive);
        osc.start();
        return osc;
      });
      body.gain.value = 1;
      drive.connect(mouth).connect(body).connect(group.gain);
      // The scream over it: high saws that beat against each other, louder and higher while the beams are at work.
      const high = ctx.createGain(), thin = ctx.createBiquadFilter();
      thin.type = "bandpass";
      thin.frequency.value = 1900;
      thin.Q.value = 0.9;
      high.gain.value = 0.12;
      const shine = [1244.5, 1253, 1866.8].map((freq) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = freq;
        osc.connect(thin);
        osc.start();
        return osc;
      });
      thin.connect(high).connect(group.gain);
      // And the roar of what they take apart: noise, shaken forty times a second.
      const roar = this.#hiss(group, now, "bandpass", 2300, 0.8), shake = ctx.createOscillator(), shaken = ctx.createGain(), bite = ctx.createGain();
      shake.frequency.value = 41;
      shaken.gain.value = 0.45;
      roar.level.gain.value = 0.55;
      shake.connect(shaken).connect(roar.level.gain);
      shake.start();
      // (the roar's own level is set with every picture: it goes by way of `bite`)
      roar.level.disconnect();
      bite.gain.value = 0;
      roar.level.connect(bite).connect(group.gain);
      group.sources.push(wave, shake, ...voices, ...shine);
      hum = this.hum = { group, wave, sweep, mouth, bite, high, shine, roar: roar.filter };
    }
    hum.wave.frequency.setTargetAtTime(6.5 + 11 * cutting, now, 0.08);
    hum.sweep.gain.setTargetAtTime(480 + 380 * cutting, now, 0.08);
    hum.mouth.frequency.setTargetAtTime(1000 + 500 * cutting, now, 0.1);
    hum.bite.gain.setTargetAtTime(0.8 * cutting, now, 0.04);
    hum.roar.frequency.setTargetAtTime(2000 + 1400 * cutting, now, 0.1);
    hum.high.gain.setTargetAtTime(0.12 + 0.16 * cutting, now, 0.06);
    for (const [i, osc] of hum.shine.entries()) osc.frequency.setTargetAtTime([1244.5, 1253, 1866.8][i] * (1 + 0.26 * cutting), now, 0.08);
    hum.group.gain.gain.setTargetAtTime(level > 0 ? (0.4 + 0.03 * cutting) * level : 0, now, level > 0 ? 0.04 : 0.03);
    if (level <= 0) {
      // and go off with a sweep downward
      this.hum = null;
      this.#note("beam off");
      const group = this.#group("beam off", 0.2);
      this.#tone(group, now, { type: "sawtooth", freq: 1300, to: 150, dur: 0.24, gain: 0.2 });
      this.#burst(group, now, { dur: 0.2, gain: 0.16, freq: 2400, to: 500, q: 1 });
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
    this.wet.gain.cancelScheduledValues(this.ctx.currentTime);
    this.wet.gain.setTargetAtTime(WET, this.ctx.currentTime, 0.05);
  }
}

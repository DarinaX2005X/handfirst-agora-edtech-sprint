/**
 * The sound of the street, made while it plays: no recordings, nothing to load. Everything stays quiet enough
 * that a voice stands above it. The game can be played without any of it.
 */

type Place = { x: number; z: number };

/** What happens once, and is heard by everybody. */
export type Noise = "falls" | "sinks" | "crash" | "rush" | "looks" | "charges" | "shock";

/** One noise for everything that hisses, rustles or rumbles. */
function noise(context: BaseAudioContext, seconds: number) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  // A small generator of its own, so that the street sounds the same every time.
  let seed = 1234567;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 1073741823.5 - 1) * 0.7;
  }
  // The end flows into the beginning, or the loop would tick.
  const fade = Math.floor(context.sampleRate * 0.05);
  for (let i = 0; i < fade; i++) data[i] = data[i] * (i / fade) + data[data.length - fade + i] * (1 - i / fade);
  return buffer;
}

type Engine = { low: OscillatorNode; high: OscillatorNode; tone: BiquadFilterNode; level: GainNode; side: StereoPannerNode };

export type Moment = {
  /** Where the ears are, and what lies to their right. */
  ears: Place;
  right: Place;
  rain: number;
  /** 0 the street as it is, 1 only the own heart. */
  narrow: number;
  rides: readonly { x: number; z: number; speed: number; dir: 1 | -1 }[];
  siren: Place | null;
  grill: Place | null;
  /** On its rails, with the number of times its bell has rung. */
  tram: { x: number; z: number; speed: number; bells: number } | null;
  /** Birds high over the roofs, as on a summer morning. */
  birds: boolean;
  /** Somebody speaks: then the street steps back, and comes again when they have finished. */
  speech: boolean;
};

const VOICES = 4;

export class StreetSound {
  /** Everything goes through here: it gets dull when the world narrows. */
  private readonly wall: BiquadFilterNode;
  readonly volume: GainNode;
  private readonly rain: GainNode;
  private readonly drops: GainNode;
  private readonly sizzle: GainNode;
  private readonly sizzleSide: StereoPannerNode;
  private readonly siren: { level: GainNode; side: StereoPannerNode; tone: OscillatorNode };
  private readonly engines: Engine[] = [];
  private readonly hiss: AudioBuffer;
  private readonly tram: { rumble: GainNode; rail: GainNode; side: StereoPannerNode };
  private rung = 0;
  private bird = 2;
  private beat = 0;

  constructor(readonly context: BaseAudioContext) {
    const c = context;
    this.hiss = noise(c, 3);
    const guard = c.createDynamicsCompressor();
    guard.threshold.value = -16;
    guard.ratio.value = 8;
    guard.connect(c.destination);
    this.volume = c.createGain();
    this.volume.gain.value = 0;
    this.volume.connect(guard);
    this.wall = c.createBiquadFilter();
    this.wall.type = "lowpass";
    this.wall.frequency.value = 16000;
    this.wall.connect(this.volume);

    // The city far away: a rumble, and above it the air between the houses.
    this.loop(0.13, ["lowpass", 170, 0.5], ["highpass", 38, 0.5]);
    this.loop(0.012, ["bandpass", 620, 0.6]);
    this.rain = this.loop(0, ["highpass", 1100, 0.3], ["lowpass", 7800, 0.3]);
    this.drops = this.loop(0, ["bandpass", 420, 0.7]);
    this.sizzleSide = c.createStereoPanner();
    this.sizzleSide.connect(this.wall);
    this.sizzle = this.loop(0, ["bandpass", 5200, 0.9], null, this.sizzleSide);

    const tramSide = c.createStereoPanner();
    tramSide.connect(this.wall);
    this.tram = { rumble: this.loop(0, ["bandpass", 130, 0.6], ["lowpass", 420, 0.4], tramSide), rail: this.loop(0, ["bandpass", 2700, 6], null, tramSide), side: tramSide };

    // One tone that climbs and falls again, as the ambulances here do.
    const tone = c.createOscillator(), swing = c.createOscillator(), depth = c.createGain(), soft = c.createBiquadFilter();
    tone.type = "triangle";
    tone.frequency.value = 940;
    swing.type = "sine";
    swing.frequency.value = 0.42;
    depth.gain.value = 330;
    swing.connect(depth).connect(tone.frequency);
    soft.type = "lowpass";
    soft.frequency.value = 2300;
    const level = c.createGain(), side = c.createStereoPanner();
    level.gain.value = 0;
    tone.connect(soft).connect(level).connect(side).connect(this.wall);
    tone.start();
    swing.start();
    this.siren = { level, side, tone };

    for (let i = 0; i < VOICES; i++) {
      const low = c.createOscillator(), high = c.createOscillator();
      const filter = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner(), quiet = c.createGain();
      low.type = "sawtooth";
      high.type = "square";
      low.frequency.value = 58 + i * 5;
      high.frequency.value = 117 + i * 10;
      quiet.gain.value = 0.22;
      filter.type = "lowpass";
      filter.frequency.value = 380;
      filter.Q.value = 0.8;
      gain.gain.value = 0;
      low.connect(filter);
      high.connect(quiet).connect(filter);
      filter.connect(gain).connect(pan).connect(this.wall);
      low.start();
      high.start();
      this.engines.push({ low, high, tone: filter, level: gain, side: pan });
    }
  }

  private loop(level: number, first: [BiquadFilterType, number, number], second: [BiquadFilterType, number, number] | null = null, to: AudioNode = this.wall) {
    const c = this.context;
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = this.hiss;
    source.loop = true;
    gain.gain.value = level;
    let last: AudioNode = source;
    for (const f of [first, second])
      if (f) {
        const filter = c.createBiquadFilter();
        [filter.type, filter.frequency.value, filter.Q.value] = f;
        last.connect(filter);
        last = filter;
      }
    last.connect(gain).connect(to);
    source.start(0, Math.random() * 2);
    return gain;
  }

  /** How far and on which side something is. */
  private where(ears: Place, right: Place, at: Place) {
    const x = at.x - ears.x, z = at.z - ears.z, far = Math.hypot(x, z);
    return { far, side: far < 0.01 ? 0 : ((x * right.x + z * right.z) / far) * Math.min(1, far / 2.5) * 0.85 };
  }

  update(m: Moment, dt: number) {
    const now = this.context.currentTime;
    const to = (p: AudioParam, v: number, soft = 0.08) => p.setTargetAtTime(v, now, soft);
    to(this.volume.gain, m.speech ? 0.3 : 0.8, m.speech ? 0.09 : 0.6);
    to(this.wall.frequency, 16000 * Math.pow(0.028, Math.min(1, m.narrow)), 0.12);
    to(this.rain.gain, m.rain * 0.05, 0.4);
    to(this.drops.gain, m.rain * 0.03, 0.4);

    if (m.grill) {
      const g = this.where(m.ears, m.right, m.grill);
      to(this.sizzle.gain, 0.05 / (1 + g.far * g.far * 0.5));
      to(this.sizzleSide.pan, g.side);
    } else to(this.sizzle.gain, 0);

    const near = [...m.rides].map((r) => ({ r, w: this.where(m.ears, m.right, r) })).sort((a, b) => a.w.far - b.w.far);
    this.engines.forEach((e, i) => {
      const n = near[i];
      if (!n || n.w.far > 34) {
        to(e.level.gain, 0);
        return;
      }
      // Whoever comes sounds a little higher, whoever leaves a little lower.
      const toward = ((m.ears.x - n.r.x) * n.r.dir) / Math.max(1, n.w.far);
      const turns = 52 + n.r.speed * 5.5;
      const bend = 1 + toward * n.r.speed * 0.0029;
      to(e.low.frequency, turns * bend, 0.06);
      to(e.high.frequency, turns * 2.01 * bend, 0.06);
      to(e.tone.frequency, 260 + n.r.speed * 45 + 900 / (1 + n.w.far));
      to(e.level.gain, 0.2 / (1 + n.w.far * 0.55 + n.w.far * n.w.far * 0.03));
      to(e.side.pan, n.w.side);
    });

    if (m.tram) {
      const t = this.where(m.ears, m.right, m.tram), runs = Math.min(1, m.tram.speed / 6), near = 1 / (1 + t.far * 0.16 + t.far * t.far * 0.006);
      to(this.tram.rumble.gain, 0.5 * runs * near, 0.15);
      to(this.tram.rail.gain, 0.05 * runs * runs * near, 0.15);
      to(this.tram.side.pan, t.side);
      if (m.tram.bells > this.rung) this.bell(0.055 * near, t.side);
      this.rung = m.tram.bells;
    } else {
      to(this.tram.rumble.gain, 0);
      to(this.tram.rail.gain, 0);
    }
    if (m.birds && m.narrow < 0.3) {
      this.bird -= dt;
      if (this.bird <= 0) {
        this.bird = 2.5 + Math.random() * 6;
        this.cry(Math.random() * 1.6 - 0.8);
      }
    }

    if (m.siren) {
      const s = this.where(m.ears, m.right, m.siren);
      to(this.siren.level.gain, 0.085 / (1 + s.far * 0.09), 0.3);
      to(this.siren.side.pan, s.side);
    } else to(this.siren.level.gain, 0, 0.5);

    // The own heart, when nothing else is left.
    if (m.narrow > 0.35) {
      this.beat -= dt;
      if (this.beat <= 0) {
        this.beat = 0.58;
        this.thump(56, 0.3 * m.narrow, 0.13, 0);
        this.thump(47, 0.2 * m.narrow, 0.15, 0.17);
      }
    } else this.beat = 0;
  }

  /** The tram rings twice before it sets off: a small bell, struck with the foot. */
  private bell(loud: number, side: number) {
    const c = this.context, pan = c.createStereoPanner();
    pan.pan.value = side;
    pan.connect(this.wall);
    for (const later of [0, 0.34])
      for (const [hertz, share, seconds] of [[1180, 1, 1.1], [2390, 0.55, 0.7], [3260, 0.3, 0.45], [4470, 0.16, 0.25]]) {
        const at = c.currentTime + later, tone = c.createOscillator(), gain = c.createGain();
        tone.frequency.value = hertz;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud * share), at + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
        tone.connect(gain).connect(pan);
        tone.start(at);
        tone.stop(at + seconds + 0.02);
      }
  }

  /** Swifts cry in a few thin falling whistles, far above. */
  private cry(side: number) {
    const c = this.context, pan = c.createStereoPanner(), n = 2 + Math.floor(Math.random() * 3);
    pan.pan.value = side;
    pan.connect(this.wall);
    for (let i = 0; i < n; i++) {
      const at = c.currentTime + i * (0.21 + Math.random() * 0.08), long = 0.13 + Math.random() * 0.1;
      const tone = c.createOscillator(), gain = c.createGain(), top = 5600 + Math.random() * 900;
      tone.frequency.setValueAtTime(top, at);
      tone.frequency.exponentialRampToValueAtTime(top * 0.8, at + long);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.0045, at + long * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
      tone.connect(gain).connect(pan);
      tone.start(at);
      tone.stop(at + long + 0.02);
    }
  }

  /** A soft low blow. It does not go through the wall: one feels it in the own body. */
  private thump(hertz: number, loud: number, seconds: number, later: number) {
    const c = this.context, at = c.currentTime + later;
    const tone = c.createOscillator(), gain = c.createGain();
    tone.frequency.setValueAtTime(hertz * 1.7, at);
    tone.frequency.exponentialRampToValueAtTime(hertz, at + seconds * 0.5);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    tone.connect(gain).connect(this.volume);
    tone.start(at);
    tone.stop(at + seconds + 0.02);
  }

  private burst(type: BiquadFilterType, from: number, to: number, loud: number, seconds: number, later = 0, q = 1) {
    const c = this.context, at = c.currentTime + later;
    const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    source.buffer = this.hiss;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(this.wall);
    source.start(at, Math.random() * 2);
    source.stop(at + seconds + 0.02);
  }

  private tone(type: OscillatorType, from: number, to: number, loud: number, seconds: number, later = 0) {
    const c = this.context, at = c.currentTime + later;
    const tone = c.createOscillator(), gain = c.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.linearRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.01);
    gain.gain.setValueAtTime(loud, at + Math.max(0.011, seconds - 0.03));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    tone.connect(gain).connect(this.volume);
    tone.start(at);
    tone.stop(at + seconds + 0.02);
  }

  play(what: Noise) {
    if (what === "falls" || what === "sinks") this.fall(what === "falls");
    else if (what === "crash") this.crash();
    else if (what === "rush") this.rush();
    else if (what === "looks") this.beep(9);
    else if (what === "charges") this.charge();
    else this.shock();
  }

  /** Somebody falls: the knees first or the whole body. */
  private fall(heavy: boolean) {
    this.thump(heavy ? 52 : 70, heavy ? 0.5 : 0.24, heavy ? 0.26 : 0.16, 0);
    this.burst("lowpass", heavy ? 900 : 700, 180, heavy ? 0.2 : 0.09, 0.2);
  }
  /** Tyres on a wet road, then metal on stone. */
  private crash() {
    this.burst("bandpass", 1900, 900, 0.16, 0.75, 0, 5);
    this.burst("highpass", 2600, 1500, 0.09, 0.9, 0.05);
    for (const [hertz, later] of [[640, 0.3], [1130, 0.34], [870, 0.62], [1490, 0.66], [520, 1.02]] as const) this.burst("bandpass", hertz * 1.1, hertz, 0.34, 0.22, later, 14);
    this.thump(60, 0.5, 0.3, 0.32);
  }
  /** Something rushes past, much too close. */
  private rush() {
    this.burst("bandpass", 500, 1500, 0.22, 0.45, 0, 1.2);
    this.burst("bandpass", 1300, 380, 0.24, 0.7, 0.4, 1.2);
  }
  /** The defibrillator: it looks, it loads, it gives its shock. */
  private beep(times: number) {
    for (let i = 0; i < times; i++) this.tone("sine", 960, 960, 0.05, 0.11, i * 0.42);
  }
  private charge() {
    this.tone("triangle", 420, 1500, 0.03, 1.6);
    for (let i = 0; i < 4; i++) this.tone("sine", 1250, 1250, 0.045, 0.09, 1.7 + i * 0.2);
  }
  private shock() {
    this.thump(44, 0.7, 0.34, 0);
    this.burst("lowpass", 2400, 200, 0.24, 0.12);
  }

  /** The street falls silent within a moment. */
  hush() {
    this.volume.gain.setTargetAtTime(0, this.context.currentTime, 0.12);
  }
}

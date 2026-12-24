import { noise, type NoiseColour } from './synth';

/**
 * What the street's sounds are made of (`streetOnce.ts`, `streetLoops.ts`, `streetAmbience.ts`): notes, puffs of noise,
 * bells and a toy's voice. A recipe asks a `Kit` for them in seconds from its own start; the kit keeps every source it
 * starts, so that whoever plays the sound can stop it half way.
 */

/** A number, or one that changes: [seconds from the start of the note, value], each above nothing. */
export type Points = number | readonly (readonly [number, number])[];

/** Points in one breath: seconds, value, seconds, value. */
export function line(...at: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < at.length; i += 2) out.push([at[i]!, at[i + 1]!]);
  return out;
}

export interface Note {
  f: Points;
  type?: OscillatorType;
  /** Harmonics of its own in place of `type` (`waveOf`). */
  wave?: PeriodicWave;
  gain: number;
  /** Seconds to its loudest, there, and dying away. */
  a?: number;
  hold?: number;
  d: number;
  /** Nothing above this (Hz). */
  lp?: Points;
  /** A wobble in its note: times a second, and how far (a share of the note). */
  vib?: readonly [number, number];
}

export interface Puff {
  colour?: NoiseColour;
  filter?: BiquadFilterType;
  f: Points;
  q?: number;
  gain: number;
  a?: number;
  hold?: number;
  d: number;
}

/** The two loudest bands of each vowel (Hz), for a small toy's mouth. */
const VOWELS = {
  a: [820, 1250],
  e: [520, 1900],
  i: [340, 2250],
  o: [520, 900],
  u: [360, 760],
  w: [300, 620],
} as const;
export type Vowel = keyof typeof VOWELS;

export interface Song {
  /** Its note. */
  f: Points;
  /** Its mouth: a vowel, or one after another at their seconds. */
  say: Vowel | readonly (readonly [number, Vowel])[];
  gain: number;
  a?: number;
  hold?: number;
  d: number;
  /** Bigger mouths are lower: 1 is a toy person's, 0.6 a bear's. */
  mouth?: number;
  /** A growl or a bleat: times a second, and how deep (0 to 1). */
  rough?: readonly [number, number];
  vib?: readonly [number, number];
  /** Breath in it (0 to 1). */
  breath?: number;
  /** Syllables: when each starts, how long it lasts and how loud it is (0 to 1), in place of one long note. */
  beats?: readonly (readonly [number, number, number])[];
}

const waves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();

/** A wave with these harmonics (the first is the note itself), made once for each context. */
export function waveOf(ctx: BaseAudioContext, harmonics: readonly number[]): PeriodicWave {
  let m = waves.get(ctx);
  if (!m) waves.set(ctx, (m = new Map()));
  const key = harmonics.join();
  let w = m.get(key);
  if (!w) {
    const real = new Float32Array(harmonics.length + 1);
    const imag = new Float32Array(harmonics.length + 1);
    // (Turned against one another, or they would all peak at once: a buzz rather than a hum.)
    harmonics.forEach((h, i) => {
      const turn = i * i * 0.9;
      real[i + 1] = h * Math.sin(turn);
      imag[i + 1] = h * Math.cos(turn);
    });
    m.set(key, (w = ctx.createPeriodicWave(real, imag)));
  }
  return w;
}

/** Worked out a hundred odd times a second rather than for every sample: no ear hears it, and a phone is spared. */
export function lazy(p: AudioParam): AudioParam {
  try {
    p.automationRate = 'k-rate';
  } catch {
    /* (Some browsers won't have it on this one.) */
  }
  return p;
}

export class Kit {
  readonly sources: AudioScheduledSourceNode[] = [];
  /** When the last of it is over (the context's clock). */
  end: number;
  /** A bigger thing's sound is slower as well as lower. */
  private readonly slow: number;

  constructor(
    readonly ctx: BaseAudioContext,
    readonly out: AudioNode,
    readonly t0: number,
    /** Dice, 0 to 1. */
    readonly r: () => number,
    readonly pitch = 1,
    /** How hard, how fast, how full: 0 to 1. */
    readonly how = 0,
    /** How many times this one was played before: left foot, right foot. */
    readonly nth = 0,
  ) {
    this.end = t0;
    this.slow = Math.pow(pitch, -0.6);
  }

  /** About `x`: up to a share more or less. */
  about(x: number, share = 0.08): number {
    return x * (1 + share * (2 * this.r() - 1));
  }

  /** One of these. */
  one<T>(list: readonly T[]): T {
    return list[Math.min(list.length - 1, Math.floor(this.r() * list.length))]!;
  }

  private at(s: number): number {
    return this.t0 + Math.max(0, s) * this.slow;
  }

  private ride(p: AudioParam, at: number, v: Points, times = 1): void {
    if (typeof v === 'number') {
      p.setValueAtTime(v * times, this.at(at));
      return;
    }
    v.forEach(([s, x], i) => {
      if (i) p.exponentialRampToValueAtTime(x * times, this.at(at + s));
      else p.setValueAtTime(x * times, this.at(at + s));
    });
  }

  /** Up to `peak` and away again. */
  private envelope(p: AudioParam, at: number, peak: number, a: number, hold: number, d: number): number {
    p.setValueAtTime(0, this.at(at));
    p.linearRampToValueAtTime(peak, this.at(at + a));
    if (hold) p.setValueAtTime(peak, this.at(at + a + hold));
    const over = at + a + hold + d;
    p.exponentialRampToValueAtTime(Math.max(1e-5, peak * 0.001), this.at(over));
    return over;
  }

  private run(s: AudioScheduledSourceNode, at: number, over: number, from?: number): void {
    const end = this.at(over) + 0.01;
    if (from === undefined) s.start(this.at(at));
    else (s as AudioBufferSourceNode).start(this.at(at), from);
    s.stop(end);
    this.sources.push(s);
    this.end = Math.max(this.end, end);
  }

  private filter(type: BiquadFilterType, at: number, f: Points, q: number): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.Q.value = q;
    this.ride(lazy(b.frequency), at, f, this.pitch);
    return b;
  }

  private wobble(p: AudioParam, at: number, over: number, rate: number, depth: number): void {
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    lfo.connect(g).connect(p);
    this.run(lfo, at, over);
  }

  /** A note `at` seconds in. */
  tone(at: number, o: Note): void {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    if (o.wave) osc.setPeriodicWave(o.wave);
    else osc.type = o.type ?? 'sine';
    this.ride(osc.frequency, at, o.f, this.pitch);
    const g = ctx.createGain();
    const over = this.envelope(g.gain, at, o.gain, o.a ?? 0.003, o.hold ?? 0, o.d);
    if (o.vib) {
      const f = typeof o.f === 'number' ? o.f : o.f[0]![1];
      this.wobble(osc.frequency, at, over, o.vib[0], f * this.pitch * o.vib[1]);
    }
    let last: AudioNode = osc;
    if (o.lp) last = osc.connect(this.filter('lowpass', at, o.lp, 0.6));
    last.connect(g).connect(this.out);
    this.run(osc, at, over);
  }

  /** A puff of noise. */
  puff(at: number, o: Puff): void {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx, o.colour ?? 'white');
    src.loop = true;
    const g = ctx.createGain();
    const over = this.envelope(g.gain, at, o.gain, o.a ?? 0.002, o.hold ?? 0, o.d);
    src
      .connect(this.filter(o.filter ?? 'bandpass', at, o.f, o.q ?? 1))
      .connect(g)
      .connect(this.out);
    // (From anywhere in the noise: no two puffs are the same.)
    this.run(src, at, over, this.r() * 1.9);
  }

  /** Something struck: its note and what rings over it, each dying away sooner than the last. */
  bell(
    at: number,
    f: number,
    gain: number,
    d: number,
    over: readonly (readonly [number, number])[] = BRASS,
  ): void {
    this.tone(at, { f, gain, d });
    for (const [times, share] of over)
      this.tone(at, { f: f * times, gain: gain * share, d: d / Math.pow(times, 0.75) });
  }

  /** A toy's voice: a buzz through two bands, which is all a vowel is. */
  sing(at: number, o: Song): void {
    const { ctx } = this;
    const mouth = o.mouth ?? 1;
    const g = ctx.createGain();
    let over: number;
    if (o.beats) {
      over = at;
      g.gain.setValueAtTime(0, this.at(at));
      for (const [s, long, loud] of o.beats) {
        const peak = Math.max(1e-4, o.gain * loud);
        g.gain.setValueAtTime(0, this.at(at + s));
        g.gain.linearRampToValueAtTime(peak, this.at(at + s + long * 0.25));
        g.gain.setValueAtTime(peak, this.at(at + s + long * 0.55));
        g.gain.linearRampToValueAtTime(0, this.at(at + s + long));
        over = Math.max(over, at + s + long);
      }
    } else over = this.envelope(g.gain, at, o.gain, o.a ?? 0.03, o.hold ?? 0, o.d);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    this.ride(osc.frequency, at, o.f, this.pitch);
    if (o.vib) {
      const f = typeof o.f === 'number' ? o.f : o.f[0]![1];
      this.wobble(osc.frequency, at, over, o.vib[0], f * this.pitch * o.vib[1]);
    }
    let from: AudioNode = osc;
    if (o.breath) {
      const both = ctx.createGain();
      osc.connect(both);
      const src = ctx.createBufferSource();
      src.buffer = noise(ctx, 'pink');
      src.loop = true;
      const air = ctx.createGain();
      air.gain.value = o.breath * 1.6;
      src.connect(air).connect(both);
      this.run(src, at, over, this.r() * 1.9);
      from = both;
    }
    if (o.rough) {
      const growl = ctx.createGain();
      growl.gain.value = 1 - o.rough[1] / 2;
      this.wobble(growl.gain, at, over, o.rough[0], o.rough[1] / 2);
      from = from.connect(growl);
    }
    const says = typeof o.say === 'string' ? ([[0, o.say]] as const) : o.say;
    for (const band of [0, 1] as const) {
      const f = this.filter(
        'bandpass',
        at,
        says.map(([s, v]) => [s, VOWELS[v][band] * mouth] as const),
        band ? 7 : 4.5,
      );
      const share = ctx.createGain();
      share.gain.value = band ? 0.5 : 1;
      from.connect(f).connect(share).connect(g);
    }
    g.connect(this.out);
    this.run(osc, at, over);
  }

  /** People talking a little way off, without words: `n` syllables that wander up and down about `f`. */
  babble(
    at: number,
    o: { f: number; n: number; gain: number; mouth?: number; quick?: number; ask?: boolean },
  ): void {
    const quick = o.quick ?? 1;
    const beats: [number, number, number][] = [];
    const say: [number, Vowel][] = [];
    const f: [number, number][] = [];
    let s = 0;
    for (let i = 0; i < o.n; i++) {
      const long = this.about(0.15, 0.4) / quick;
      beats.push([s, long, 0.55 + 0.45 * this.r()]);
      say.push([s, this.one(['a', 'e', 'i', 'o', 'u', 'o', 'a'] as const)]);
      // (A tale falls to its end; a question goes up.)
      const fall = i === o.n - 1 ? (o.ask ? 1.35 : 0.82) : 1.08 - (0.16 * i) / o.n;
      f.push([s, o.f * this.about(fall, 0.09)]);
      s += long * this.about(1.18, 0.14);
    }
    this.sing(at, { f, say, beats, gain: o.gain, d: 0, mouth: o.mouth ?? 1.05, breath: 0.12 });
  }
}

/** What rings over a small brass bell's note, as (times the note, share of its loudness). */
export const BRASS = [
  [2.01, 0.42],
  [2.76, 0.28],
  [4.1, 0.12],
] as const;
/** A music box's or a glockenspiel's bar. */
export const BAR = [
  [2.76, 0.3],
  [5.4, 0.1],
] as const;
/** A wooden block or a xylophone's. */
export const WOOD = [[3.93, 0.22]] as const;

/** A note by its name's distance from the A above middle C, in semitones. */
export const semis = (n: number, from = 440): number => from * Math.pow(2, n / 12);

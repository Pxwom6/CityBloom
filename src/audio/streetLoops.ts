import { BAR, Kit, lazy, semis, waveOf, line } from './streetKit';
import { noise, type NoiseColour } from './synth';

/** What a sound that goes on is given to play with. */
export interface LoopKit {
  ctx: BaseAudioContext;
  out: AudioNode;
  r: () => number;
}

/** One that is going on. All of it glides: `set` may be called as often as you like. */
export interface Running {
  /** `n` and `load` as `streetSounds.ts` was told them; `pitch` over all. */
  set(n: number, load: number, pitch: number): void;
  /** Whatever is made a piece at a time (a tune, a chain's clack) is made as far as `until` (the context's clock). */
  tick?(until: number): void;
  readonly sources: AudioScheduledSourceNode[];
}

export interface LoopSound {
  start(k: LoopKit): Running;
  near: number;
  /** What `n` is if nobody says. */
  n0: number;
  /** Nothing to hear at all when `n` is nothing: it gives its place to another. */
  silentAt0?: boolean;
  /** Out in the street: hardly heard indoors. */
  outside?: boolean;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** How soon a loop follows what it is told (s): shorter than an ear minds, longer than a frame. */
const GLIDE = 0.07;

/** The parts of a loop: every source it starts is kept, and every number of it glides. */
class Desk {
  readonly sources: AudioScheduledSourceNode[] = [];
  constructor(readonly k: LoopKit) {}

  osc(shape: OscillatorType | PeriodicWave, f: number): OscillatorNode {
    const o = this.k.ctx.createOscillator();
    if (typeof shape === 'string') o.type = shape as OscillatorType;
    else o.setPeriodicWave(shape);
    o.frequency.value = f;
    o.start();
    this.sources.push(o);
    return o;
  }

  noise(colour: NoiseColour, speed = 1): AudioBufferSourceNode {
    const s = this.k.ctx.createBufferSource();
    s.buffer = noise(this.k.ctx, colour);
    s.loop = true;
    s.playbackRate.value = speed;
    s.start(0, this.k.r() * 1.9);
    this.sources.push(s);
    return s;
  }

  filter(type: BiquadFilterType, f: number, q: number, gain = 0): BiquadFilterNode {
    const b = this.k.ctx.createBiquadFilter();
    b.type = type;
    lazy(b.frequency).value = f;
    b.Q.value = q;
    if (gain) b.gain.value = gain;
    return b;
  }

  gain(v: number): GainNode {
    const g = this.k.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  to(p: AudioParam, v: number, soon = GLIDE): void {
    p.setTargetAtTime(v, this.k.ctx.currentTime, soon);
  }
}

/** A motor, in numbers. */
export interface Motor {
  /** Its firing note standing still and flat out (Hz). */
  idle: number;
  red: number;
  /** How fast each gear goes (m/s); one gear: it just climbs (electric). */
  gears: readonly number[];
  /** Harmonics: a phone hears the third and up. */
  wave: readonly number[];
  /** How much of a lower, rounder note is under it, and how far below (a share of the note). */
  under: readonly [share: number, times: number];
  /** The putt-putt of it standing still (0 to 1), and how quick (times a second). */
  putt: readonly [number, number];
  /** Nothing above this standing still, and with the pedal down (Hz). */
  dark: number;
  bright: number;
  /** A thin note over it (a bus's turbo, a tram's current): how loud, and how many times the note. */
  whine?: readonly [number, number];
  /** What its wheels or its wake add with speed: loudness, band (Hz), its width. */
  wash: readonly [number, number, number];
  /** Rail joints: metres from one to the next. */
  joints?: number;
}

const MOTORS = {
  engineCar: {
    idle: 52,
    red: 148,
    gears: [7, 15, 25, 40],
    wave: [0.5, 1, 0.7, 0.8, 0.35, 0.42, 0.2, 0.25, 0.1, 0.12],
    under: [0.35, 0.5],
    putt: [0.4, 11],
    dark: 620,
    bright: 1700,
    wash: [0.16, 900, 0.7],
  },
  engineTaxi: {
    idle: 46,
    red: 132,
    gears: [6, 13, 23, 40],
    wave: [0.4, 0.9, 1, 0.5, 0.7, 0.3, 0.4, 0.15, 0.22, 0.1],
    under: [0.4, 0.5],
    putt: [0.55, 9.5],
    dark: 700,
    bright: 1650,
    wash: [0.16, 850, 0.7],
  },
  engineVan: {
    idle: 42,
    red: 118,
    gears: [6, 12, 21, 36],
    wave: [0.5, 0.8, 1, 0.8, 0.5, 0.55, 0.3, 0.3, 0.16, 0.14],
    under: [0.5, 0.5],
    putt: [0.5, 9],
    dark: 600,
    bright: 1400,
    wash: [0.18, 760, 0.7],
  },
  engineBus: {
    idle: 36,
    red: 92,
    gears: [4, 9, 16, 28],
    wave: [0.4, 0.7, 0.9, 1, 0.75, 0.6, 0.5, 0.4, 0.28, 0.24, 0.16, 0.12],
    under: [0.45, 0.5],
    putt: [0.45, 7.5],
    dark: 560,
    bright: 1250,
    whine: [0.035, 9.02],
    wash: [0.2, 620, 0.6],
  },
  engineFire: {
    idle: 38,
    red: 104,
    gears: [5, 11, 20, 34],
    wave: [0.4, 0.8, 1, 0.9, 0.8, 0.5, 0.5, 0.4, 0.3, 0.2, 0.16, 0.1],
    under: [0.5, 0.5],
    putt: [0.45, 8],
    dark: 640,
    bright: 1500,
    whine: [0.045, 8.03],
    wash: [0.2, 680, 0.6],
  },
  engineTram: {
    idle: 98,
    red: 420,
    gears: [22],
    wave: [1, 0.3, 0.4, 0.1, 0.16],
    under: [0.25, 0.5],
    putt: [0, 5],
    dark: 900,
    bright: 1500,
    whine: [0.05, 2.99],
    wash: [0.3, 520, 0.8],
    joints: 9,
  },
  engineBoat: {
    idle: 44,
    red: 112,
    gears: [14],
    wave: [0.6, 1, 0.8, 0.7, 0.5, 0.4, 0.3, 0.2, 0.14],
    under: [0.6, 0.5],
    putt: [0.8, 6.5],
    dark: 560,
    bright: 1150,
    wash: [0.5, 1050, 0.45],
  },
  engineScooter: {
    idle: 78,
    red: 232,
    gears: [5, 11, 20],
    wave: [0.7, 1, 0.6, 0.7, 0.3, 0.25, 0.12, 0.1],
    under: [0.2, 0.5],
    putt: [0.6, 13],
    dark: 900,
    bright: 2100,
    wash: [0.08, 1200, 0.7],
  },
} satisfies Record<string, Motor>;

/** Where a motor's revs are (0 to 1) at a speed, in the gear it is in: up at the top of one, down a little below it. */
export class Gearbox {
  gear = 0;
  constructor(private readonly tops: readonly number[]) {}

  rev(v: number): number {
    const { tops } = this;
    while (this.gear < tops.length - 1 && v > tops[this.gear]!) this.gear++;
    while (this.gear > 0 && v < tops[this.gear - 1]! * 0.82) this.gear--;
    const top = tops[this.gear]!;
    // A new gear picks up where a real one would: well down, never back to a standstill.
    const from = this.gear ? tops[this.gear - 1]! * 0.45 : 0;
    return clamp((v - from) / (top - from));
  }
}

/**
 * The pedal as an engine feels it: it comes round to it in about a quarter of a second, whether it is told thirty times a
 * second or a hundred and twenty. (A car that slows for a bend by itself does it in steps, and would flutter.)
 */
export class Foot {
  push = 0;
  private at = -Infinity;

  to(load: number, now: number): number {
    this.push += (clamp(load) - this.push) * (1 - Math.exp((this.at - now) / 0.25));
    this.at = now;
    return this.push;
  }
}

function motor(m: Motor): (k: LoopKit) => Running {
  return (k) => {
    const d = new Desk(k);
    const { ctx } = k;
    const box = new Gearbox(m.gears);
    const main = d.osc(waveOf(ctx, m.wave), m.idle);
    const low = d.osc('triangle', m.idle * m.under[1]);
    const lowShare = d.gain(m.under[0]);
    const soft = d.filter('lowpass', m.dark, 0.7);
    // A warm band in the middle, where every speaker can play it.
    const warm = d.filter('peaking', 520, 0.8, 5);
    const putt = d.gain(1);
    const loud = d.gain(0);
    main.connect(soft);
    low.connect(lowShare).connect(soft);
    soft.connect(warm).connect(putt).connect(loud).connect(k.out);
    const beat = d.osc('sine', m.putt[1]);
    const depth = d.gain(0);
    beat.connect(depth).connect(putt.gain);
    let whine: { o: OscillatorNode; g: GainNode } | null = null;
    if (m.whine) {
      whine = { o: d.osc('sine', m.idle * m.whine[1]), g: d.gain(0) };
      whine.o.connect(whine.g).connect(k.out);
    }
    const tyres = d.noise('pink');
    const band = d.filter('bandpass', m.wash[1], m.wash[2]);
    const wash = d.gain(0);
    tyres.connect(band).connect(wash).connect(k.out);

    const foot = new Foot();
    let fast = 0;
    let gone = 0;
    let at = ctx.currentTime;
    const top = m.gears.at(-1)!;
    return {
      sources: d.sources,
      set(n, load, pitch) {
        fast = Math.abs(n);
        const push = foot.to(load, ctx.currentTime);
        const rev = box.rev(fast);
        const f = (m.idle + (m.red - m.idle) * Math.pow(rev, 0.85) * (0.9 + 0.1 * push) + 5 * push) * pitch;
        d.to(main.frequency, f, 0.05);
        d.to(low.frequency, f * m.under[1], 0.05);
        d.to(beat.frequency, m.putt[1] * (1 + rev * 1.4) * pitch);
        // (It putters standing still; with the pedal down it is one note.)
        d.to(depth.gain, m.putt[0] * 0.5 * (1 - 0.8 * Math.max(rev, push)));
        d.to(
          soft.frequency,
          (m.dark + (m.bright - m.dark) * clamp(0.6 * push + 0.4 * rev)) * Math.sqrt(pitch),
        );
        d.to(loud.gain, 0.42 + 0.34 * push + 0.2 * rev);
        const share = clamp(fast / top);
        if (whine) {
          d.to(whine.o.frequency, f * m.whine![1]);
          d.to(whine.g.gain, m.whine![0] * rev * (0.5 + 0.5 * push));
        }
        d.to(band.frequency, m.wash[1] * (0.7 + 0.6 * share));
        d.to(wash.gain, m.wash[0] * Math.pow(share, 1.2) * 4);
      },
      tick: m.joints
        ? (until) => {
            // Over a joint: the front wheels, and the back ones after them.
            while (at < until) {
              at += 0.05;
              gone += fast * 0.05;
              if (gone < m.joints!) continue;
              gone -= m.joints!;
              for (const late of [0, clamp(2.2 / fast, 0.05, 0.3)]) {
                const c = new Kit(ctx, k.out, Math.max(ctx.currentTime, at + late), k.r);
                c.tone(0, {
                  f: line(0, 330, 0.05, 210),
                  gain: 0.4,
                  d: 0.06,
                });
                c.puff(0, { f: 1200, q: 1.2, gain: 0.3, d: 0.025 });
                d.sources.push(...c.sources);
              }
              trimmed(d.sources);
            }
          }
        : undefined,
    };
  };
}

/** Sources that were made for a moment and are long over needn't be remembered. */
function trimmed(list: AudioScheduledSourceNode[]): void {
  if (list.length > 220) list.splice(20, list.length - 160);
}

/** Noise through a band, that opens with `n`. */
function rush(o: {
  colour: NoiseColour;
  band: (n: number) => number;
  q: number;
  loud: (n: number) => number;
  /** A second, deeper or brighter one under it. */
  and?: { colour: NoiseColour; band: (n: number) => number; q: number; loud: (n: number) => number };
  hum?: { f: (n: number) => number; loud: (n: number) => number; lp: number };
}): (k: LoopKit) => Running {
  return (k) => {
    const d = new Desk(k);
    const layers = [o, ...(o.and ? [o.and] : [])].map((l) => {
      const f = d.filter('bandpass', l.band(0), l.q);
      const g = d.gain(0);
      d.noise(l.colour).connect(f).connect(g).connect(k.out);
      return { l, f, g };
    });
    let hum: { osc: OscillatorNode; g: GainNode } | null = null;
    if (o.hum) {
      hum = { osc: d.osc('sawtooth', o.hum.f(0)), g: d.gain(0) };
      hum.osc
        .connect(d.filter('lowpass', o.hum.lp, 0.7))
        .connect(hum.g)
        .connect(k.out);
    }
    return {
      sources: d.sources,
      set(n, _load, pitch) {
        const v = Math.abs(n);
        for (const { l, f, g } of layers) {
          d.to(f.frequency, l.band(v) * pitch);
          d.to(g.gain, l.loud(v));
        }
        if (hum) {
          d.to(hum.osc.frequency, o.hum!.f(v) * pitch);
          d.to(hum.g.gain, o.hum!.loud(v));
        }
      },
    };
  };
}

/**
 * The carousel's waltz: the game's own, sixteen bars of three in F. A tune's note is semitones over the F below middle
 * C's octave, and how many quarters it lasts; `null` is a breath. Under each bar are a bass note and a chord.
 */
const WALTZ: readonly {
  bass: number;
  chord: readonly number[];
  tune: readonly (readonly [number | null, number])[];
}[] = [
  {
    bass: -12,
    chord: [4, 7],
    tune: [
      [16, 1],
      [12, 0.5],
      [16, 0.5],
      [19, 1],
    ],
  },
  {
    bass: -17,
    chord: [4, 7],
    tune: [
      [21, 1.5],
      [19, 0.5],
      [16, 1],
    ],
  },
  {
    bass: -10,
    chord: [5, 9],
    tune: [
      [14, 1],
      [17, 0.5],
      [14, 0.5],
      [9, 1],
    ],
  },
  {
    bass: -5,
    chord: [5, 11],
    tune: [
      [11, 2],
      [null, 1],
    ],
  },
  {
    bass: -17,
    chord: [5, 11],
    tune: [
      [14, 1],
      [11, 0.5],
      [14, 0.5],
      [17, 1],
    ],
  },
  {
    bass: -5,
    chord: [5, 11],
    tune: [
      [19, 1.5],
      [17, 0.5],
      [14, 1],
    ],
  },
  {
    bass: -12,
    chord: [4, 7],
    tune: [
      [12, 0.5],
      [16, 0.5],
      [14, 1],
      [11, 1],
    ],
  },
  {
    bass: -17,
    chord: [4, 7],
    tune: [
      [12, 2],
      [null, 1],
    ],
  },
  {
    bass: -7,
    chord: [5, 9],
    tune: [
      [21, 1],
      [17, 1],
      [21, 0.5],
      [24, 0.5],
    ],
  },
  {
    bass: -12,
    chord: [4, 7],
    tune: [
      [19, 1.5],
      [16, 0.5],
      [12, 1],
    ],
  },
  {
    bass: -10,
    chord: [6, 9],
    tune: [
      [18, 1],
      [14, 0.5],
      [18, 0.5],
      [21, 1],
    ],
  },
  {
    bass: -5,
    chord: [5, 11],
    tune: [
      [19, 2],
      [23, 1],
    ],
  },
  {
    bass: -12,
    chord: [4, 7],
    tune: [
      [24, 0.5],
      [23, 0.5],
      [21, 0.5],
      [19, 0.5],
      [16, 1],
    ],
  },
  {
    bass: -7,
    chord: [5, 9],
    tune: [
      [17, 1],
      [21, 1],
      [17, 1],
    ],
  },
  {
    bass: -5,
    chord: [5, 11],
    tune: [
      [16, 0.5],
      [14, 0.5],
      [11, 1],
      [14, 1],
    ],
  },
  {
    bass: -12,
    chord: [4, 7],
    tune: [
      [12, 2],
      [null, 1],
    ],
  },
];
const F3 = semis(-16);
/** Seconds a quarter lasts at full turn. */
const QUARTER = 0.36;

function carousel(k: LoopKit): Running {
  const { ctx } = k;
  const sources: AudioScheduledSourceNode[] = [];
  let turn = 1;
  let over = 1;
  let bar = 0;
  let next = 0;
  return {
    sources,
    set(n, _load, pitch) {
      turn = clamp(n, 0, 1.3);
      over = pitch;
    },
    tick(until) {
      if (turn < 0.06) {
        next = 0;
        return;
      }
      if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
      while (next < until) {
        const b = WALTZ[bar % WALTZ.length]!;
        // (Winding down, it goes flat as it goes slow.)
        const beat = QUARTER / Math.max(0.25, turn);
        const flat = over * Math.pow(Math.min(1, turn), 0.35);
        const c = new Kit(ctx, k.out, next, k.r);
        const note = (n: number) => F3 * Math.pow(2, n / 12) * flat;
        const pipe = (at: number, n: number, long: number, g: number) => {
          const shape = { a: 0.022, hold: Math.max(0, long * beat - 0.09), d: 0.08 };
          c.tone(at * beat, { ...shape, type: 'triangle', f: note(n), gain: g });
          c.tone(at * beat, { ...shape, f: note(n) * 2.003, gain: g * 0.4 });
        };
        pipe(0, b.bass + 12, 0.8, 0.3);
        for (const q of [1, 2]) for (const n of b.chord) pipe(q, n + 12, 0.42, 0.11);
        let at = 0;
        for (const [n, long] of b.tune) {
          if (n !== null) {
            pipe(at, n + 12, long, 0.24);
            // A little bell on the first of each bar.
            if (!at && bar % 2 === 0) c.bell(0, note(n + 24), 0.07, 0.3, BAR);
          }
          at += long;
        }
        sources.push(...c.sources);
        trimmed(sources);
        bar++;
        next += beat * 3;
      }
    },
  };
}

const engine = (name: keyof typeof MOTORS): LoopSound => ({
  start: motor(MOTORS[name] as Motor),
  near: 14,
  n0: 0,
});

export const LOOPS = {
  engineCar: engine('engineCar'),
  engineTaxi: engine('engineTaxi'),
  engineVan: engine('engineVan'),
  engineBus: engine('engineBus'),
  engineFire: engine('engineFire'),
  engineTram: engine('engineTram'),
  engineBoat: engine('engineBoat'),
  engineScooter: engine('engineScooter'),
  /** Somebody else's car going by: its tyres on the road, and a hum. */
  passing: {
    start: rush({
      ...{
        colour: 'pink',
        band: (n) => 620 + 26 * n,
        q: 0.6,
        loud: (n) => 0.9 * Math.pow(clamp(n / 16, 0, 1.5), 1.1),
      },
      hum: { f: (n) => 62 + 3.4 * n, loud: (n) => 0.09 * clamp(n / 6), lp: 700 },
    }),
    near: 7,
    n0: 0,
    silentAt0: true,
    outside: true,
  },
  skid: {
    start: (k) => {
      const d = new Desk(k);
      const g = d.gain(0);
      // Rubber on a polished floor: a soft note that can't keep still, in a breath of noise.
      const o = d.osc('triangle', 720);
      const wob = d.osc('sine', 23);
      const far = d.gain(26);
      wob.connect(far).connect(o.frequency);
      const slow = d.osc('sine', 3.1);
      const drift = d.gain(40);
      slow.connect(drift).connect(o.frequency);
      const note = d.gain(0.3);
      o.connect(d.filter('lowpass', 1500, 0.7))
        .connect(note)
        .connect(g);
      const f = d.filter('bandpass', 1250, 1.1);
      d.noise('pink').connect(f).connect(g);
      g.connect(k.out);
      return {
        sources: d.sources,
        set(n, _load, pitch) {
          const v = clamp(n);
          d.to(o.frequency, (640 + 190 * v) * pitch);
          d.to(f.frequency, (1000 + 500 * v) * pitch);
          d.to(g.gain, Math.pow(v, 0.8), 0.05);
        },
      };
    },
    near: 14,
    n0: 0,
    silentAt0: true,
  },
  /** Up and down like a yawn, never a wail. */
  siren: {
    start: (k) => {
      const d = new Desk(k);
      const g = d.gain(1);
      const soft = d.filter('lowpass', 1500, 0.6);
      const a = d.osc('triangle', 640);
      const b = d.osc('sine', 1284);
      const over = d.gain(0.22);
      const swing = d.osc('sine', 0.42);
      const far = d.gain(125);
      const far2 = d.gain(250);
      swing.connect(far).connect(a.frequency);
      swing.connect(far2).connect(b.frequency);
      a.connect(soft);
      b.connect(over).connect(soft);
      soft.connect(g).connect(k.out);
      return {
        sources: d.sources,
        set(n, _load, pitch) {
          d.to(swing.frequency, 0.36 + 0.75 * clamp(n));
          d.to(a.frequency, 640 * pitch);
          d.to(b.frequency, 1284 * pitch);
          d.to(far.gain, 125 * pitch);
          d.to(far2.gain, 250 * pitch);
        },
      };
    },
    near: 24,
    n0: 0,
    outside: true,
  },
  hose: {
    start: rush({
      ...{
        colour: 'white',
        band: (n) => 1000 + 700 * n,
        q: 0.5,
        loud: (n) => 0.55 * Math.pow(clamp(n), 0.7),
      },
      and: { colour: 'pink', band: (n) => 420 + 260 * n, q: 0.9, loud: (n) => 0.8 * Math.pow(clamp(n), 0.8) },
    }),
    near: 12,
    n0: 1,
    silentAt0: true,
  },
  coasterClimb: {
    start: (k) => {
      const d = new Desk(k);
      const { ctx } = k;
      const hum = d.osc('sawtooth', 70);
      const g = d.gain(0);
      hum
        .connect(d.filter('bandpass', 420, 0.8))
        .connect(g)
        .connect(k.out);
      let v = 0;
      let over = 1;
      let next = 0;
      let nth = 0;
      return {
        sources: d.sources,
        set(n, _load, pitch) {
          v = Math.abs(n);
          over = pitch;
          d.to(hum.frequency, (62 + 9 * v) * pitch);
          d.to(g.gain, 0.09 * clamp(v / 1.5));
        },
        tick(until) {
          if (v < 0.1) {
            next = 0;
            return;
          }
          if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
          while (next < until) {
            // Clack, clack: a pawl drops behind each link.
            const c = new Kit(ctx, k.out, next, k.r, over);
            const f = (nth++ % 2 ? 760 : 700) * c.about(1, 0.02);
            c.bell(0, f, 0.4, 0.07, [[2.76, 0.3]]);
            c.tone(0, {
              f: line(0, 300, 0.04, 200),
              gain: 0.5,
              d: 0.05,
            });
            c.puff(0, { f: 1700, q: 1.4, gain: 0.35, d: 0.02 });
            d.sources.push(...c.sources);
            trimmed(d.sources);
            next += clamp(0.55 / v, 0.075, 0.9);
          }
        },
      };
    },
    near: 20,
    n0: 2,
    silentAt0: true,
  },
  coasterRush: {
    start: rush({
      ...{
        colour: 'pink',
        band: (n) => 380 + 42 * n,
        q: 0.55,
        loud: (n) => 1.1 * Math.pow(clamp(n / 22, 0, 1.4), 1.3),
      },
      and: {
        colour: 'white',
        band: (n) => 1000 + 55 * n,
        q: 0.8,
        loud: (n) => 0.22 * Math.pow(clamp(n / 22, 0, 1.4), 1.8),
      },
      hum: { f: (n) => 88 + 7 * n, loud: (n) => 0.24 * clamp(n / 10), lp: 780 },
    }),
    near: 22,
    n0: 0,
    silentAt0: true,
  },
  carousel: { start: carousel, near: 24, n0: 1, silentAt0: true },
} satisfies Record<string, LoopSound>;

export type LoopName = keyof typeof LOOPS;
export type EngineName = keyof typeof MOTORS;

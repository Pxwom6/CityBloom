import { AROUND, type AroundName } from './streetAmbience';
import { Kit } from './streetKit';
import { TRIM } from './streetLevels';
import { LOOPS, type LoopName } from './streetLoops';
import { ONCE, type OnceName } from './streetOnce';
import { MOST, StreetSounds, type Bus } from './streetSounds';

/**
 * Every one of the street's sounds rendered and measured without a loudspeaker, for the tests and
 * `scripts/dev/streetaudio.mjs`. Nobody who made them can hear them: these numbers are their ears.
 */
export interface StreetCheck {
  kind: 'once' | 'loop' | 'around' | 'all';
  name: string;
  seconds: number;
  /** The highest it goes (1 clips). */
  peak: number;
  /** Its loudest fifth of a second as an ear weighs it (dB, 0 is full scale). */
  loud: number;
  /** The same through a phone's little speaker, which plays next to nothing below 350 Hz. */
  phone: number;
  /** The share of it in what grates, 2.5 to 6 kHz, and above that. */
  sharp: number;
  /** The biggest step from one sample to the next in its first and last hundredth of a second: a click. */
  click: number;
  finite: boolean;
  /** How long it took to make, as a share of how long it lasts. */
  cost: number;
}

export const CHECK_RATE = 44_100;

type Coefficients = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];

function through(x: Float32Array, [b0, b1, b2, a1, a2]: Coefficients): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i]! + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x[i]!;
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}

function pass(high: boolean, f: number, q: number): Coefficients {
  const w = (2 * Math.PI * f) / CHECK_RATE;
  const c = Math.cos(w);
  const a = Math.sin(w) / (2 * q);
  const b = high ? (1 + c) / 2 : (1 - c) / 2;
  return [b / (1 + a), (high ? -2 * b : 2 * b) / (1 + a), b / (1 + a), (-2 * c) / (1 + a), (1 - a) / (1 + a)];
}

/** How an ear weighs it (ITU-R BS.1770): a little more of the top, less of the very bottom. */
function weighed(x: Float32Array): Float32Array {
  const A = Math.pow(10, 3.99984385397 / 40);
  const w = (2 * Math.PI * 1681.9744509555319) / CHECK_RATE;
  const al = Math.sin(w) / (2 * 0.7071752369554193);
  const c = Math.cos(w);
  const r = 2 * Math.sqrt(A) * al;
  const a0 = A + 1 - (A - 1) * c + r;
  const shelf: Coefficients = [
    (A * (A + 1 + (A - 1) * c + r)) / a0,
    (-2 * A * (A - 1 + (A + 1) * c)) / a0,
    (A * (A + 1 + (A - 1) * c - r)) / a0,
    (2 * (A - 1 - (A + 1) * c)) / a0,
    (A + 1 - (A - 1) * c - r) / a0,
  ];
  return through(through(x, shelf), pass(true, 38.13547087613982, 0.5003270373253953));
}

const energy = (x: Float32Array): number => x.reduce((s, v) => s + v * v, 0);
const dB = (power: number): number => 10 * Math.log10(Math.max(power, 1e-12));

function loudest(x: Float32Array): number {
  const long = Math.round(CHECK_RATE * 0.2);
  const hop = Math.round(CHECK_RATE * 0.02);
  let best = 0;
  for (let i = 0; i === 0 || i + long <= x.length; i += hop) {
    let s = 0;
    for (let j = i; j < Math.min(x.length, i + long); j++) s += x[j]! * x[j]!;
    best = Math.max(best, s / long);
  }
  return dB(best);
}

export function measureStreet(
  kind: StreetCheck['kind'],
  name: string,
  buf: AudioBuffer,
  cost: number,
): StreetCheck {
  const l = buf.getChannelData(0);
  const r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l;
  const x = l.map((v, i) => (v + r[i]!) / 2);
  let peak = 0;
  let finite = true;
  for (const ch of [l, r])
    for (const v of ch) {
      if (!Number.isFinite(v)) finite = false;
      peak = Math.max(peak, Math.abs(v));
    }
  let last = x.length - 1;
  while (last > 0 && Math.abs(x[last]!) < 1e-6) last--;
  let first = 0;
  while (first < last && Math.abs(x[first]!) < 1e-6) first++;
  let click = 0;
  // (A sound that starts sharp is meant to; one whose very first sample is already loud isn't. The end is a tail.)
  click = Math.max(Math.abs(x[first] ?? 0), Math.abs(x[last] ?? 0) * (kind === 'once' ? 1 : 0));
  const all = energy(x) || 1e-12;
  const sharp = energy(through(through(x, pass(true, 2500, 0.54)), pass(true, 2500, 1.31)));
  const small = through(through(x, pass(true, 350, 0.54)), pass(true, 350, 1.31));
  return {
    ...{ kind, name, seconds: buf.duration, peak, finite, cost, click },
    ...{ loud: loudest(weighed(x)), phone: loudest(weighed(small)), sharp: sharp / all },
  };
}

/** Dice that fall the same every time. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

const context = (seconds: number) => new OfflineAudioContext(2, Math.ceil(CHECK_RATE * seconds), CHECK_RATE);

export interface Rendered {
  buffer: AudioBuffer;
  /** Seconds it took. */
  took: number;
}

const decibels = (d: number): number => Math.pow(10, d / 20);

export async function renderOnce(name: OnceName, how = 0.5, seed = 1, nth = 0): Promise<Rendered> {
  // (Made once to know how long it is, and again to hear it.)
  const probe = context(0.01);
  const k0 = new Kit(probe, probe.destination, 0, dice(seed), 1, how, nth);
  ONCE[name].make(k0);
  const ctx = context(k0.end + 0.05);
  const out = ctx.createGain();
  out.gain.value = decibels(TRIM[name]);
  out.connect(ctx.destination);
  ONCE[name].make(new Kit(ctx, out, 0.005, dice(seed), 1, how, nth));
  const t = performance.now();
  const buffer = await ctx.startRendering();
  return { buffer, took: (performance.now() - t) / 1000 };
}

export interface StreetRun {
  sounds: StreetSounds;
  /** The most there were at once. */
  most: { voices: number; beds: number };
  /** What a look round took of the page's own time (ms), on the whole and at worst. */
  page: { mean: number; worst: number };
}

/** A while in the street as it is played, `each` told the time some twenty times a second. */
export async function renderStreet(
  seconds: number,
  each: (sounds: StreetSounds, t: number) => void,
  seed = 1,
): Promise<Rendered & StreetRun> {
  const ctx = context(seconds);
  const bus: Bus = { ctx: ctx as unknown as AudioContext, out: ctx.destination, amb: ctx.destination };
  const sounds = new StreetSounds(() => bus, dice(seed));
  const most = { voices: 0, beds: 0 };
  const page = { mean: 0, worst: 0 };
  const steps = seconds / 0.05;
  const step = (t: number) => {
    const t0 = performance.now();
    each(sounds, t);
    sounds.tick();
    const ms = performance.now() - t0;
    page.mean += ms / steps;
    // (The first makes the noise everything is cut from, which the game has long had by then.)
    if (t > 0.2) page.worst = Math.max(page.worst, ms);
    const { voices, beds } = sounds.now;
    most.voices = Math.max(most.voices, voices);
    most.beds = Math.max(most.beds, beds);
  };
  step(0);
  for (let t = 0.05; t < seconds - 0.05; t += 0.05)
    void ctx.suspend(t).then(() => {
      step(ctx.currentTime);
      return ctx.resume();
    });
  const t0 = performance.now();
  const buffer = await ctx.startRendering();
  return { buffer, took: (performance.now() - t0) / 1000, sounds, most, page };
}

/** What each loop is put through to be measured: how far along (0 to 1) says what it follows. */
const RIDES: Record<LoopName, (k: number) => { n: number; load?: number }> = (() => {
  // Standing, away and up through the gears, off the pedal and down again.
  const drive = (top: number) => (k: number) => ({
    n: k < 0.12 ? 0 : k < 0.7 ? top * Math.pow((k - 0.12) / 0.58, 0.8) : top * (1 - (k - 0.7) / 0.32),
    load: k >= 0.12 && k < 0.7 ? 1 : 0,
  });
  const swell = (top: number) => (k: number) => ({ n: top * Math.sin(Math.PI * k) });
  return {
    engineCar: drive(28),
    engineTaxi: drive(26),
    engineVan: drive(24),
    engineBus: drive(18),
    engineFire: drive(24),
    engineTram: drive(18),
    engineBoat: drive(13),
    engineScooter: drive(17),
    passing: swell(16),
    skid: swell(1),
    siren: () => ({ n: 0.4 }),
    hose: (k) => ({ n: k < 0.85 ? 1 : 0 }),
    coasterClimb: () => ({ n: 2 }),
    coasterRush: swell(24),
    carousel: (k) => ({ n: k < 0.8 ? 1 : 1 - (k - 0.8) * 4.5 }),
  };
})();

export const loopSeconds = (name: LoopName): number =>
  name === 'carousel' ? 22 : name.startsWith('engine') ? 9 : 5;

export function renderLoop(name: LoopName): ReturnType<typeof renderStreet> {
  const long = loopSeconds(name);
  let l: ReturnType<StreetSounds['loop']> | null = null;
  return renderStreet(long, (s, t) => {
    l ??= s.loop(name);
    l.set(RIDES[name](t / long));
  });
}

export const renderAround = (name: AroundName, seconds = 14, amount = 1): ReturnType<typeof renderStreet> =>
  renderStreet(seconds, (s, t) => t || s.ambience(name, amount));

/**
 * The busiest street there could be: driving flat out through a storm by the water, traffic all round, an engine on
 * a call, every horn, feet, coins and all, and a building site.
 */
export function renderBusiest(seconds = 20): ReturnType<typeof renderStreet> {
  const names = Object.keys(ONCE) as OnceName[];
  const roll = dice(5);
  const cars: { l: ReturnType<StreetSounds['loop']>; at: { x: number; z: number }; v: number }[] = [];
  let car: ReturnType<StreetSounds['loop']> | null = null;
  return renderStreet(seconds, (s, t) => {
    if (!car) {
      car = s.loop('engineFire');
      s.loop('siren');
      for (const kind of [
        'chatter',
        'birds',
        'crickets',
        'wind',
        'water',
        'rain',
        'fountain',
        'works',
      ] as const)
        s.ambience(kind, 1);
      for (let i = 0; i < 12; i++) {
        const at = { x: roll() * 40 - 20, z: roll() * 12 - 6 };
        cars.push({ l: s.loop(i % 4 ? 'passing' : 'engineBus', { at }), at, v: 8 + roll() * 8 });
      }
    }
    car.set({ n: 14 + 12 * Math.sin(t), load: 1 });
    for (const c of cars) {
      c.at.x = ((c.at.x + c.v * 0.05 + 30) % 60) - 30;
      c.l.set({ at: c.at, n: c.v });
    }
    for (let i = 0; i < 3; i++)
      s.play(names[Math.floor(roll() * names.length)]!, {
        ...{ how: roll(), at: { x: roll() * 30 - 15, z: roll() * 30 - 15 } },
      });
  });
}

/** Every sound, and the busiest street of all. */
export async function checkStreetSounds(): Promise<StreetCheck[]> {
  const list: StreetCheck[] = [];
  for (const name of Object.keys(ONCE) as OnceName[]) {
    const { buffer, took } = await renderOnce(name);
    list.push(measureStreet('once', name, buffer, took / buffer.duration));
  }
  for (const name of Object.keys(LOOPS) as LoopName[]) {
    const { buffer, took } = await renderLoop(name);
    list.push(measureStreet('loop', name, buffer, took / buffer.duration));
  }
  for (const name of Object.keys(AROUND) as AroundName[]) {
    const { buffer, took } = await renderAround(name);
    list.push(measureStreet('around', name, buffer, took / buffer.duration));
  }
  const all = await renderBusiest();
  if (all.most.voices > MOST.voices || all.most.beds > MOST.beds)
    throw new Error(`${all.most.voices} voices and ${all.most.beds} beds at once`);
  list.push(measureStreet('all', 'busiest', all.buffer, all.took / all.buffer.duration));
  return list;
}

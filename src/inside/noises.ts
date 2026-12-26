import { burst, tone, type BurstOpts, type ToneOpts } from '../audio/synth';
import type { RoomSound } from './sounds';

/**
 * What a room's toys sound like, all of it synthesised, as the game's own effects are. `v` (0 to 1) varies one a
 * little from the next; `k` is how much higher it is (a row of toys that plays a tune).
 */
export type Noise = (ctx: BaseAudioContext, out: AudioNode, t: number, v: number, k: number) => number;

/** A note, or some of them, each `gap` s after the last: frequencies in Hz. */
type Play = { ctx: BaseAudioContext; out: AudioNode; t: number; v: number; k: number };
const note = (p: Play, at: number, f: number, o: Partial<ToneOpts> = {}) =>
  tone(p.ctx, p.out, p.t + at, {
    f0: f * p.k,
    f1: (o.f1 ?? f) * p.k,
    gain: o.gain ?? 0.12,
    dur: o.dur ?? 0.25,
    type: o.type ?? 'sine',
    ...(o.attack ? { attack: o.attack } : {}),
    ...(o.lp ? { lp: o.lp } : {}),
  });
const hiss = (p: Play, at: number, o: BurstOpts) => burst(p.ctx, p.out, p.t + at, o);
const all = (...ends: number[]) => Math.max(...ends);
const make =
  (f: (p: Play) => number): Noise =>
  (ctx, out, t, v, k) =>
    f({ ctx, out, t, v, k });
/** Struck metal or glass: a note and the thin ones over it. */
const struck = (p: Play, at: number, f: number, gain: number, dur: number) =>
  all(
    note(p, at, f, { gain, dur }),
    note(p, at, f * 2.76, { gain: gain * 0.45, dur: dur * 0.6 }),
    note(p, at, f * 5.4, { gain: gain * 0.2, dur: dur * 0.35 }),
  );
const C = 523.25;
const st = (n: number) => C * 2 ** (n / 12);

export const NOISES: Record<RoomSound, Noise> = {
  tap: make((p) => note(p, 0, 700 + p.v * 200, { f1: 420, dur: 0.05, gain: 0.12, type: 'triangle' })),
  click: make((p) =>
    all(
      hiss(p, 0, { f0: 3200, q: 2, gain: 0.1, dur: 0.025 }),
      note(p, 0.01, 1300, { f1: 900, dur: 0.04, gain: 0.07 }),
    ),
  ),
  clunk: make((p) =>
    all(
      note(p, 0, 190, { f1: 90, dur: 0.14, gain: 0.35 }),
      hiss(p, 0, { f0: 900, q: 1.2, gain: 0.12, dur: 0.06 }),
      note(p, 0.13, 260, { f1: 180, dur: 0.07, gain: 0.12 }),
    ),
  ),
  thump: make((p) =>
    all(
      note(p, 0, 130 + p.v * 20, { f1: 55, dur: 0.2, gain: 0.45 }),
      hiss(p, 0, { colour: 'brown', filter: 'lowpass', f0: 500, gain: 0.2, dur: 0.1 }),
    ),
  ),
  creak: make((p) =>
    all(
      ...[0, 0.13, 0.22, 0.29].map((at, i) =>
        note(p, at, 240 + i * 60 + p.v * 30, {
          f1: 300 + i * 75,
          dur: 0.11,
          gain: 0.06,
          type: 'sawtooth',
          lp: 1400,
        }),
      ),
    ),
  ),
  squeak: make((p) =>
    all(
      note(p, 0, 1500 + p.v * 300, { f1: 2300, dur: 0.07, gain: 0.09 }),
      note(p, 0.12, 1700, { f1: 2500, dur: 0.06, gain: 0.08 }),
    ),
  ),
  swish: make((p) => hiss(p, 0, { f0: 900, f1: 3200, q: 0.8, gain: 0.16, attack: 0.09, dur: 0.24 })),
  scratch: make((p) =>
    all(...[0, 0.1, 0.19].map((at) => hiss(p, at, { f0: 3600, q: 1.5, gain: 0.1, dur: 0.06 }))),
  ),
  type: make((p) =>
    all(
      ...[0, 0.09, 0.2, 0.27, 0.4].map((at, i) =>
        hiss(p, at, { f0: 2200 + i * 260, q: 3, gain: 0.13, dur: 0.03 }),
      ),
      struck(p, 0.58, 2100, 0.09, 0.5),
    ),
  ),
  match: make((p) =>
    all(
      hiss(p, 0, { f0: 2600, f1: 5200, q: 0.9, gain: 0.14, attack: 0.05, dur: 0.18 }),
      hiss(p, 0.2, {
        colour: 'pink',
        filter: 'lowpass',
        f0: 1600,
        f1: 500,
        gain: 0.12,
        attack: 0.05,
        dur: 0.5,
      }),
    ),
  ),
  slide: make((p) =>
    all(
      note(p, 0, 900, { f1: 260, dur: 0.75, gain: 0.12 }),
      hiss(p, 0, { f0: 2600, f1: 700, q: 0.8, gain: 0.08, dur: 0.75 }),
      note(p, 0.8, 120, { f1: 60, dur: 0.18, gain: 0.35 }),
    ),
  ),
  pop: make((p) => note(p, 0, 380 + p.v * 120, { f1: 1100, dur: 0.07, gain: 0.2 })),
  boing: make((p) =>
    all(
      ...[0, 0.11, 0.21, 0.3].map((at, i) =>
        note(p, at, 210 + i * 25, { f1: 420 - i * 40, dur: 0.13, gain: 0.2 - i * 0.045, type: 'triangle' }),
      ),
    ),
  ),
  meow: make((p) =>
    all(
      note(p, 0, 560 + p.v * 80, { f1: 880, dur: 0.18, gain: 0.1, attack: 0.05, type: 'sawtooth', lp: 1900 }),
      note(p, 0.17, 880, { f1: 500, dur: 0.32, gain: 0.1, attack: 0.03, type: 'sawtooth', lp: 1500 }),
    ),
  ),
  woof: make((p) =>
    all(
      ...[0, 0.24].map((at) =>
        all(
          note(p, at, 330 + p.v * 50, { f1: 150, dur: 0.12, gain: 0.2, type: 'sawtooth', lp: 1000 }),
          hiss(p, at, { colour: 'pink', f0: 700, q: 0.8, gain: 0.14, dur: 0.08 }),
        ),
      ),
    ),
  ),
  tweet: make((p) =>
    all(
      ...[0, 0.12, 0.2, 0.34].map((at, i) =>
        note(p, at, 2600 + ((i * 7) % 3) * 420, { f1: 3400 + p.v * 300, dur: 0.07, gain: 0.07 }),
      ),
    ),
  ),
  quack: make((p) =>
    all(
      ...[0, 0.2].map((at) =>
        note(p, at, 520 + p.v * 60, { f1: 340, dur: 0.12, gain: 0.15, type: 'sawtooth', lp: 1300 }),
      ),
    ),
  ),
  cluck: make((p) =>
    all(
      ...[0, 0.13, 0.25].map((at) =>
        note(p, at, 640, { f1: 420, dur: 0.05, gain: 0.12, type: 'square', lp: 1500 }),
      ),
      note(p, 0.4, 560, { f1: 1050, dur: 0.24, gain: 0.12, type: 'square', lp: 1600 }),
    ),
  ),
  moo: make((p) =>
    note(p, 0, 175 + p.v * 20, { f1: 125, dur: 0.9, attack: 0.14, gain: 0.2, type: 'sawtooth', lp: 620 }),
  ),
  honk: make((p) =>
    all(
      ...[0, 0.26].map((at) =>
        all(
          note(p, at, 390, { dur: 0.17, gain: 0.1, type: 'sawtooth', lp: 1500 }),
          note(p, at, 492, { dur: 0.17, gain: 0.08, type: 'sawtooth', lp: 1500 }),
        ),
      ),
    ),
  ),
  splash: make((p) =>
    all(
      hiss(p, 0, { f0: 1100, f1: 500, q: 0.6, gain: 0.26, dur: 0.35 }),
      ...[0.2, 0.31, 0.45].map((at, i) =>
        note(p, at, 500 + i * 160, { f1: 1100 + i * 100, dur: 0.06, gain: 0.08 }),
      ),
    ),
  ),
  water: make((p) => hiss(p, 0, { colour: 'pink', f0: 1500, q: 0.5, gain: 0.16, attack: 0.08, dur: 1.1 })),
  glug: make((p) =>
    all(
      ...[0, 0.16, 0.33, 0.52].map((at, i) =>
        note(p, at, 230 + i * 45, { f1: 480 + i * 50, dur: 0.1, gain: 0.17 }),
      ),
    ),
  ),
  sizzle: make((p) => hiss(p, 0, { filter: 'highpass', f0: 4200, gain: 0.07, attack: 0.05, dur: 0.95 })),
  steam: make((p) =>
    hiss(p, 0, { filter: 'highpass', f0: 2600, f1: 5200, gain: 0.12, attack: 0.05, dur: 0.75 }),
  ),
  bubbles: make((p) =>
    all(
      ...[0, 0.09, 0.15, 0.27, 0.36, 0.5].map((at, i) =>
        note(p, at, 420 + ((i * 5) % 4) * 130, { f1: 900 + ((i * 3) % 4) * 120, dur: 0.05, gain: 0.1 }),
      ),
    ),
  ),
  fridge: make((p) =>
    all(
      note(p, 0, 150, { f1: 90, dur: 0.12, gain: 0.3 }),
      note(p, 0.05, 118, { dur: 0.8, attack: 0.1, gain: 0.09, type: 'triangle' }),
    ),
  ),
  fire: make((p) =>
    all(
      hiss(p, 0, { colour: 'brown', filter: 'lowpass', f0: 700, gain: 0.24, attack: 0.12, dur: 0.9 }),
      ...[0.1, 0.27, 0.42, 0.7].map((at) => hiss(p, at, { f0: 2900, q: 3, gain: 0.11, dur: 0.02 })),
    ),
  ),
  ring: make((p) => struck(p, 0, 1760, 0.13, 0.8)),
  bell: make((p) => all(struck(p, 0, 740, 0.2, 1.5), struck(p, 0.42, 740, 0.15, 1.5))),
  chime: make((p) => struck(p, 0, C, 0.17, 0.75)),
  cuckoo: make((p) =>
    all(
      note(p, 0, 740, { dur: 0.22, gain: 0.15, type: 'triangle' }),
      note(p, 0.3, 587, { dur: 0.34, gain: 0.15, type: 'triangle' }),
    ),
  ),
  musicbox: make((p) =>
    all(...[12, 16, 19, 24, 19, 16, 21, 24].map((n, i) => struck(p, i * 0.16, st(n), 0.07, 0.55))),
  ),
  jukebox: make((p) =>
    all(
      ...[0, 4, 7, 9, 10, 9, 7, 4].map((n, i) =>
        note(p, i * 0.16, st(n - 24), { dur: 0.15, gain: 0.2, type: 'triangle' }),
      ),
      ...[2, 6].map((i) => hiss(p, i * 0.16, { f0: 2400, q: 0.8, gain: 0.12, dur: 0.08 })),
      ...[12, 16, 19, 16].map((n, i) =>
        note(p, 0.08 + i * 0.32, st(n - 12), { dur: 0.16, gain: 0.07, type: 'square', lp: 2400 }),
      ),
    ),
  ),
  disco: make((p) =>
    all(
      ...[0, 1, 2, 3].map((i) => note(p, i * 0.25, 120, { f1: 48, dur: 0.14, gain: 0.35 })),
      ...[0, 1, 2, 3].map((i) =>
        hiss(p, i * 0.25 + 0.125, { filter: 'highpass', f0: 7000, gain: 0.05, dur: 0.05 }),
      ),
      ...[0, 3, 7, 10].map((n, i) =>
        note(p, i * 0.25 + 0.06, st(n), { dur: 0.12, gain: 0.06, type: 'sawtooth', lp: 2600 }),
      ),
    ),
  ),
  piano: make((p) =>
    all(
      note(p, 0, C, { dur: 0.95, gain: 0.18, type: 'triangle', lp: 3200 }),
      note(p, 0, C * 2, { dur: 0.45, gain: 0.05 }),
      note(p, 0, C * 3, { dur: 0.2, gain: 0.025 }),
      hiss(p, 0, { f0: 1800, q: 1, gain: 0.035, dur: 0.02 }),
    ),
  ),
  drum: make((p) =>
    all(
      note(p, 0, 160, { f1: 60, dur: 0.18, gain: 0.45 }),
      hiss(p, 0.18, { f0: 1900, q: 0.6, gain: 0.2, dur: 0.12 }),
      note(p, 0.36, 160, { f1: 60, dur: 0.14, gain: 0.35 }),
      hiss(p, 0.45, { filter: 'highpass', f0: 5600, gain: 0.12, dur: 0.6 }),
    ),
  ),
  brass: make((p) =>
    all(
      ...[0, 4, 7].map((n) =>
        note(p, 0, st(n - 12), { dur: 0.5, attack: 0.05, gain: 0.07, type: 'sawtooth', lp: 1800 }),
      ),
    ),
  ),
  cheer: make((p) =>
    all(
      hiss(p, 0, { colour: 'pink', f0: 1100, q: 0.5, gain: 0.2, attack: 0.25, dur: 0.9 }),
      ...[0.15, 0.3, 0.42].map((at, i) => note(p, at, 760 + i * 160, { f1: 1200, dur: 0.2, gain: 0.04 })),
    ),
  ),
  crash: make((p) =>
    all(
      hiss(p, 0, { f0: 2600, q: 0.6, gain: 0.26, dur: 0.16 }),
      note(p, 0, 150, { f1: 60, dur: 0.2, gain: 0.3 }),
      ...[0.1, 0.19, 0.31, 0.47].map((at, i) => struck(p, at, 1500 + ((i * 5) % 7) * 210, 0.06, 0.22)),
      hiss(p, 0.62, { f0: 3400, q: 1.5, gain: 0.05, dur: 0.05 }),
    ),
  ),
  tick: make((p) =>
    all(
      hiss(p, 0, { f0: 2800, q: 4, gain: 0.14, dur: 0.02 }),
      note(p, 0, 1900, { f1: 1500, dur: 0.025, gain: 0.06 }),
      hiss(p, 0.5, { f0: 2100, q: 4, gain: 0.14, dur: 0.02 }),
      note(p, 0.5, 1400, { f1: 1100, dur: 0.025, gain: 0.06 }),
    ),
  ),
  oink: make((p) =>
    all(
      ...[0, 0.17].map((at, i) =>
        all(
          note(p, at, 210 + i * 40, { f1: 330 + i * 60, dur: 0.12, gain: 0.13, type: 'sawtooth', lp: 1100 }),
          hiss(p, at, { f0: 620, q: 1.6, gain: 0.12, dur: 0.11 }),
        ),
      ),
    ),
  ),
  baa: make((p) =>
    all(
      ...[0, 0.08, 0.16, 0.24, 0.32, 0.4].map((at, i) =>
        note(p, at, 392 - i * 6 + p.v * 20, {
          f1: 372 - i * 7,
          dur: 0.1,
          attack: 0.02,
          gain: 0.1 - i * 0.008,
          type: 'sawtooth',
          lp: 1700,
        }),
      ),
    ),
  ),
  neigh: make((p) =>
    all(
      ...[0, 0.09, 0.18, 0.27, 0.36, 0.45, 0.54].map((at, i) =>
        note(p, at, 900 - i * 75, { f1: 760 - i * 70, dur: 0.1, gain: 0.08, type: 'sawtooth', lp: 2200 }),
      ),
      hiss(p, 0.7, { f0: 700, q: 0.8, gain: 0.12, attack: 0.03, dur: 0.18 }),
    ),
  ),
  snore: make((p) =>
    all(
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        hiss(p, i * 0.075, { colour: 'brown', f0: 380 + i * 22, q: 2, gain: 0.3, dur: 0.07 }),
      ),
      hiss(p, 0.75, { f0: 1500, f1: 700, q: 1, gain: 0.08, attack: 0.12, dur: 0.4 }),
      note(p, 0.78, 880, { f1: 620, dur: 0.32, attack: 0.08, gain: 0.03 }),
    ),
  ),
  giggle: make((p) =>
    all(
      ...[0, 0.12, 0.23, 0.33, 0.44].map((at, i) =>
        note(p, at, 760 - (i % 2) * 90 + p.v * 60, {
          f1: 620 - (i % 2) * 60,
          dur: 0.08,
          gain: 0.09,
          type: 'triangle',
        }),
      ),
    ),
  ),
  // (A whoopee cushion. It is always the chair.)
  parp: make((p) =>
    all(
      ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
        note(p, i * 0.055, 128 - i * 5 + (i % 2) * 14, {
          f1: 112 - i * 4,
          dur: 0.06,
          gain: 0.17 - i * 0.015,
          type: 'sawtooth',
          lp: 620,
        }),
      ),
    ),
  ),
  gong: make((p) =>
    all(
      note(p, 0, 98, { dur: 2.2, gain: 0.3 }),
      note(p, 0.02, 147.5, { dur: 1.8, attack: 0.08, gain: 0.12 }),
      note(p, 0.04, 263, { dur: 1.3, attack: 0.14, gain: 0.06 }),
    ),
  ),
  till: make((p) =>
    all(
      hiss(p, 0, { f0: 2600, q: 2, gain: 0.12, dur: 0.03 }),
      struck(p, 0.07, 1980, 0.13, 0.6),
      note(p, 0.12, 140, { f1: 80, dur: 0.12, gain: 0.25 }),
    ),
  ),
  beep: make((p) => note(p, 0, 1240, { dur: 0.09, gain: 0.09, type: 'square', lp: 3000 })),
  arcade: make((p) =>
    all(
      ...[0, 7, 12, 19, 24].map((n, i) =>
        note(p, i * 0.07, st(n - 12), { dur: 0.07, gain: 0.08, type: 'square', lp: 3400 }),
      ),
    ),
  ),
  claw: make((p) =>
    all(
      note(p, 0, 180, { f1: 260, dur: 0.6, gain: 0.08, type: 'sawtooth', lp: 900 }),
      note(p, 0.68, 520, { f1: 140, dur: 0.22, gain: 0.12, type: 'triangle' }),
      note(p, 1.0, 330, { f1: 210, dur: 0.3, gain: 0.1, type: 'triangle' }),
    ),
  ),
  pinball: make((p) =>
    all(
      hiss(p, 0, { f0: 1500, q: 1, gain: 0.16, dur: 0.05 }),
      ...[0.12, 0.2, 0.31, 0.38, 0.5].map((at, i) => struck(p, at, 1180 + ((i * 3) % 4) * 190, 0.07, 0.25)),
    ),
  ),
  whee: make((p) =>
    all(
      note(p, 0, 480, { f1: 1250, dur: 0.38, attack: 0.05, gain: 0.12 }),
      note(p, 0.4, 1250, { f1: 620, dur: 0.4, gain: 0.1 }),
    ),
  ),
  whirr: make((p) =>
    all(
      note(p, 0, 160, { f1: 420, dur: 0.5, attack: 0.1, gain: 0.08, type: 'sawtooth', lp: 1200 }),
      note(p, 0.5, 420, { f1: 200, dur: 0.4, gain: 0.07, type: 'sawtooth', lp: 1200 }),
    ),
  ),
  hum: make((p) =>
    all(
      note(p, 0, 110, { dur: 1, attack: 0.2, gain: 0.14, type: 'triangle' }),
      note(p, 0, 165, { dur: 1, attack: 0.25, gain: 0.06, type: 'triangle' }),
    ),
  ),
  belt: make((p) =>
    all(
      ...[0, 0.14, 0.28, 0.42].map((at) =>
        all(
          hiss(p, at, { f0: 700, q: 2, gain: 0.12, dur: 0.05 }),
          note(p, at, 150, { f1: 120, dur: 0.07, gain: 0.12 }),
        ),
      ),
    ),
  ),
  buzz: make((p) => note(p, 0, 120, { dur: 0.32, gain: 0.1, type: 'sawtooth', lp: 1000 })),
  alarm: make((p) => all(...[0, 0.15, 0.3, 0.45].map((at) => struck(p, at, 1500, 0.08, 0.13)))),
  siren: make((p) =>
    all(
      note(p, 0, 560, { f1: 840, dur: 0.4, attack: 0.04, gain: 0.09, type: 'triangle' }),
      note(p, 0.42, 840, { f1: 560, dur: 0.4, attack: 0.02, gain: 0.09, type: 'triangle' }),
      note(p, 0.86, 560, { f1: 840, dur: 0.35, attack: 0.02, gain: 0.07, type: 'triangle' }),
    ),
  ),
  toot: make((p) =>
    all(
      note(p, 0, 587, { dur: 0.32, attack: 0.03, gain: 0.08, type: 'triangle' }),
      note(p, 0, 740, { dur: 0.32, attack: 0.03, gain: 0.07, type: 'triangle' }),
      hiss(p, 0, { f0: 2400, q: 0.7, gain: 0.05, dur: 0.3 }),
    ),
  ),
  horn: make((p) => note(p, 0, 116, { dur: 0.9, attack: 0.08, gain: 0.2, type: 'sawtooth', lp: 560 })),
  roar: make((p) =>
    all(
      hiss(p, 0, {
        colour: 'brown',
        filter: 'lowpass',
        f0: 420,
        f1: 1500,
        gain: 0.4,
        attack: 0.18,
        dur: 0.7,
      }),
      note(p, 0, 70, { f1: 110, dur: 0.8, attack: 0.12, gain: 0.14, type: 'sawtooth', lp: 420 }),
    ),
  ),
  zap: make((p) =>
    all(
      note(p, 0, 1900, { f1: 180, dur: 0.2, gain: 0.1, type: 'sawtooth', lp: 3600 }),
      hiss(p, 0, { f0: 5200, f1: 1600, q: 1, gain: 0.08, dur: 0.14 }),
    ),
  ),
};

/** The dance tune, two beats a second: the bass and what is over it, by half beats of its four (semitones; null: rest). */
const BASS = [0, 0, 12, 0, 7, 7, 10, 5];
const OVER = [null, 12, 15, 19, null, 17, 15, 10];
/** One beat of it (0 to 3): each is played by itself, so that every phone in a room can keep time. */
export const tuneBeat = (beat: number): Noise =>
  make((p) =>
    all(
      note(p, 0, 125, { f1: 46, dur: 0.16, gain: 0.32 }),
      hiss(p, 0.25, { filter: 'highpass', f0: 7000, gain: 0.045, dur: 0.06 }),
      ...(beat % 2 ? [hiss(p, 0, { f0: 1900, q: 0.7, gain: 0.1, dur: 0.1 })] : []),
      ...[0, 1].flatMap((half) => {
        const [low, high] = [BASS[beat * 2 + half]!, OVER[beat * 2 + half]!];
        const at = half * 0.25;
        return [
          note(p, at, st(low - 24), { dur: 0.19, gain: 0.13, type: 'triangle', lp: 900 }),
          ...(high === null
            ? []
            : [note(p, at, st(high), { dur: 0.13, gain: 0.05, type: 'square', lp: 2600 })]),
        ];
      }),
    ),
  );

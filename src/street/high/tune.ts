import { hash2 } from '../../sim/rng';

/**
 * What the dog plays (docs/plans/high-street.md): a polka of thirty-two beats, round and round, by the clock everybody in
 * a room is in touch with, so that it is at the same bar on every phone. How well it plays goes by who listens.
 */
export const BEAT = 0.42;
export const BEATS = 32;

/** Its melody in half beats: steps of a major scale from the C over the middle one, or nothing. */
const _ = null;
// prettier-ignore
const MELODY: readonly (number | null)[] = [
  4, 5, 4, 2,  0, _, 2, _,  4, 5, 4, 2,  1, _, _, _,
  1, 2, 3, 1,  4, _, 4, _,  3, 2, 1, -1, 0, _, _, _,
  7, 7, 6, 5,  4, _, 2, _,  5, 5, 4, 3,  2, _, _, _,
  4, 5, 4, 2,  0, _, 2, _,  1, 4, 3, 1,  0, _, 0, _,
];
/** The chord of each bar of four half beats' pair: its root, a step of the same scale. */
const CHORDS = [0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 3, 0, 0, 0, 4, 0] as const;
const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** The pitch (Hz) of a step of the scale, `octave` up or down. */
export function hz(step: number, octave = 0): number {
  const o = Math.floor(step / 7);
  const semis = SCALE[((step % 7) + 7) % 7]! + 12 * (o + octave);
  return 261.63 * Math.pow(2, semis / 12);
}

export interface Played {
  /** Seconds after the beat, the pitch (Hz), how long, and how loud (0 to 1). */
  at: number;
  f: number;
  long: number;
  gain: number;
}

/**
 * What sounds on beat `n` (counted since the clock's zero): the melody's two halves, and under them the bass on the odd
 * beats and a chord on the even ones. `sour`: the share of its notes that go wrong, the same ones for everybody.
 */
export function beatOf(n: number, sour: number): Played[] {
  const b = ((n % BEATS) + BEATS) % BEATS;
  const out: Played[] = [];
  for (const half of [0, 1]) {
    const step = MELODY[b * 2 + half]!;
    if (step === null) continue;
    // (A wrong one is right beside the right one.)
    const wrong = hash2(n, half, 91) < sour;
    const f = hz(step, 1) * (wrong ? Math.pow(2, (hash2(n, half, 92) < 0.5 ? -1 : 1) / 12) : 1);
    const held = MELODY[b * 2 + half + 1] === null ? 1.6 : 0.8;
    out.push({ at: half * BEAT * 0.5, f, long: BEAT * 0.5 * held, gain: 1 });
  }
  const root = CHORDS[b >> 1]!;
  if (b % 2 === 0) out.push({ at: 0, f: hz(root, -1), long: BEAT * 0.55, gain: 0.9 });
  else for (const third of [0, 2, 4]) out.push({ at: 0, f: hz(root + third), long: BEAT * 0.28, gain: 0.32 });
  return out;
}

/** How much of it goes wrong with so many listening. */
export const sourness = (listeners: number): number => Math.max(0, 0.34 - listeners * 0.03);

/** How far off the nearest beat of a kind it is just now (s): `odd` the ones between, for the triangle. */
export function offBeat(now: number, odd: boolean): number {
  const t = now / BEAT - (odd ? 1 : 0);
  const near = Math.round(t / 2) * 2;
  return (t - near) * BEAT;
}
/** How long until the next beat of that kind (s). */
export function nextBeat(now: number, odd: boolean): number {
  const t = now / BEAT - (odd ? 1 : 0);
  return (Math.floor(t / 2) * 2 + 2 - t) * BEAT;
}

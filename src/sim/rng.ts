/**
 * Seeded, deterministic random numbers (sfc32). The state is four uint32s so it can be saved
 * and restored exactly. Never use Math.random inside src/sim.
 */
export type RngState = [number, number, number, number];

/** Hash a string into four 32-bit seeds (cyrb128). */
export function seedFromString(str: string): RngState {
  const sealed = str.charCodeAt(6) === 61 || str.charCodeAt(8) === 61 ? SEALED.exec(str) : null;
  let [h1, h2, h3, h4] = sealed
    ? absorb(unhex(sealed[sealed[1] === 'terrain' ? 2 : 3]!), str, sealed[0].length)
    : absorb(START, str, 0);
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

const START: RngState = [1779033703, 3144134277, 1013904242, 2773480762];

/** The hash's first half: a string's characters from `from` on, taken in one at a time. */
function absorb([h1, h2, h3, h4]: RngState, str: string, from: number): RngState {
  for (let i = from; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/**
 * A map's seed with its words taken out (maps shared with a code, docs/plans/map-codes.md). The land
 * generator only ever hashes a seed, always after `terrain:` or `noise:` and mostly before more text, so
 * what the hash has come to after those two gives the same land to the bit and doesn't say what was typed.
 * `=` and 64 hex digits; the map editor's own field takes 24 characters, so nobody types one by chance.
 */
export function sealSeed(seed: string): string {
  if (isSealed(seed)) return seed;
  return `=${hex(absorb(START, `terrain:${seed}`, 0))}${hex(absorb(START, `noise:${seed}`, 0))}`;
}
export const isSealed = (seed: string): boolean => /^=[0-9a-f]{64}$/.test(seed);

const SEALED = /^(terrain|noise):=([0-9a-f]{32})([0-9a-f]{32})/;
const hex = (s: RngState): string => s.map((v) => v.toString(16).padStart(8, '0')).join('');
const unhex = (s: string): RngState => [0, 8, 16, 24].map((i) => parseInt(s.slice(i, i + 8), 16)) as RngState;

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(state: RngState) {
    [this.a, this.b, this.c, this.d] = state;
  }

  static fromSeed(seed: string): Rng {
    const rng = new Rng(seedFromString(seed));
    for (let i = 0; i < 12; i++) rng.nextU32(); // warm up
    return rng;
  }

  getState(): RngState {
    return [this.a >>> 0, this.b >>> 0, this.c >>> 0, this.d >>> 0];
  }

  setState(s: RngState): void {
    [this.a, this.b, this.c, this.d] = s;
  }

  nextU32(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Uniform float in [0, 1). */
  next(): number {
    return this.nextU32() / 4294967296;
  }

  /** Integer in [0, n). */
  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    return items[this.int(items.length)]!;
  }

  /** Fisher–Yates shuffle in place. */
  shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const tmp = items[i]!;
      items[i] = items[j]!;
      items[j] = tmp;
    }
    return items;
  }
}

/** Stateless integer hash → [0, 1). Used for placement jitter that must not consume RNG state. */
export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

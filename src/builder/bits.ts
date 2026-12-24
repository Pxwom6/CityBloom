/**
 * A few numbers in as few letters as they need: an adaptive binary range coder (as LZMA's), whole numbers only, so
 * every browser writes and reads the same. What has come before in a context makes the same again cheap.
 */

interface Chance {
  /** Of a nought, out of 65,536. */
  p: number;
  /** How often it has been asked. */
  n: number;
}
const LEAST = 512;
class Chances {
  private at = new Map<string, Chance>();
  of(ctx: string): Chance {
    let c = this.at.get(ctx);
    if (!c) this.at.set(ctx, (c = { p: 32768, n: 0 }));
    return c;
  }
  learn(c: Chance, bit: boolean): void {
    // The first answers count for much, later ones for less.
    c.n = Math.min(c.n + 1, 22);
    const to = bit ? LEAST : 65536 - LEAST;
    c.p += Math.trunc((to - c.p) / (c.n + 1));
  }
}

const TOP = 2 ** 24;
const FULL = 2 ** 32;

/** What writer and reader have in common: `bit` both writes and reads, so one description of a building does both. */
export abstract class Bits {
  protected readonly chances = new Chances();
  /** Writes `v`; or reads, and gives what was written (`v` is then nothing). */
  abstract bit(ctx: string, v?: boolean): boolean;

  /** A whole number from 0, small ones the cheapest. */
  num(ctx: string, v = 0): number {
    const n = v + 1;
    let len = 0;
    const most = 24;
    while (this.bit(`${ctx}<${len}`, 2 ** (len + 1) <= n))
      if (++len > most) throw new Error('no such number');
    let out = 1;
    for (let k = len - 1; k >= 0; k--) {
      const c = len - k <= 2 ? `${ctx}|${len}|${out}` : `${ctx}|${len}-${k}`;
      out = out * 2 + (this.bit(c, Math.floor(n / 2 ** k) % 2 === 1) ? 1 : 0);
    }
    return out - 1;
  }
  /** One that may be below nought. */
  int(ctx: string, v = 0): number {
    if (this.bit(`${ctx}=`, v === 0)) return 0;
    const less = this.bit(`${ctx}-`, v < 0);
    const n = this.num(ctx, Math.abs(v) - 1) + 1;
    return less ? -n : n;
  }
  /** Exactly so many bits. */
  fixed(ctx: string, bits: number, v = 0): number {
    let out = 0;
    for (let k = bits - 1; k >= 0; k--)
      out = out * 2 + (this.bit(`${ctx}:${k}`, Math.floor(v / 2 ** k) % 2 === 1) ? 1 : 0);
    return out;
  }
}

export class Writer extends Bits {
  private low = 0;
  private range = FULL - 1;
  private cache = 0;
  private held = 0;
  private started = false;
  private out: number[] = [];

  bit(ctx: string, v = false): boolean {
    const c = this.chances.of(ctx);
    const bound = Math.floor(this.range / 65536) * c.p;
    if (v) {
      this.low += bound;
      this.range -= bound;
    } else this.range = bound;
    this.chances.learn(c, v);
    while (this.range < TOP) {
      this.range *= 256;
      this.shift();
    }
    return v;
  }
  private shift(): void {
    if (this.low < 0xff000000 || this.low >= FULL) {
      const carry = this.low >= FULL ? 1 : 0;
      if (this.started) this.out.push((this.cache + carry) & 255);
      this.started = true;
      for (; this.held > 0; this.held--) this.out.push((255 + carry) & 255);
      this.cache = Math.floor(this.low / TOP) & 255;
    } else this.held++;
    this.low = (this.low % TOP) * 256;
  }
  bytes(): Uint8Array {
    // Of all the numbers that say the same, the one with the most noughts at its end, and those left off.
    for (let k = 32; k >= 0; k--) {
      const v = Math.ceil(this.low / 2 ** k) * 2 ** k;
      if (v < this.low + this.range) {
        this.low = v;
        break;
      }
    }
    for (let i = 0; i < 5; i++) this.shift();
    let n = this.out.length;
    while (n > 0 && this.out[n - 1] === 0) n--;
    return Uint8Array.from(this.out.slice(0, n));
  }
}

export class Reader extends Bits {
  private range = FULL - 1;
  private code = 0;
  private at = 0;
  constructor(private readonly from: Uint8Array) {
    super();
    for (let i = 0; i < 4; i++) this.code = this.code * 256 + this.next();
  }
  /** (Past the end there are only noughts: they were left off.) */
  private next(): number {
    if (this.at > this.from.length + 64) throw new Error('it goes on for ever');
    return this.from[this.at++] ?? 0;
  }
  bit(ctx: string): boolean {
    const c = this.chances.of(ctx);
    const bound = Math.floor(this.range / 65536) * c.p;
    const v = this.code >= bound;
    if (v) {
      this.code -= bound;
      this.range -= bound;
    } else this.range = bound;
    this.chances.learn(c, v);
    while (this.range < TOP) {
      this.range *= 256;
      this.code = this.code * 256 + this.next();
    }
    return v;
  }
}

// ---- bytes as letters and digits

const LETTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
/** How many letters so many bytes take: eight go into eleven. */
const TAKES = [0, 2, 3, 5, 6, 7, 9, 10, 11] as const;

export function toLetters(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8) {
    const part = bytes.subarray(i, i + 8);
    let v = 0n;
    for (const b of part) v = v * 256n + BigInt(b);
    let t = '';
    for (let k = 0; k < TAKES[part.length]!; k++) {
      t = LETTERS[Number(v % 62n)]! + t;
      v /= 62n;
    }
    s += t;
  }
  return s;
}

/** Null when they aren't what any bytes were written as. */
export function fromLetters(s: string): Uint8Array | null {
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 11) {
    const part = s.slice(i, i + 11);
    const n = (TAKES as readonly number[]).indexOf(part.length);
    if (n < 0) return null;
    let v = 0n;
    for (const c of part) {
      const k = LETTERS.indexOf(c);
      if (k < 0) return null;
      v = v * 62n + BigInt(k);
    }
    if (v >= 256n ** BigInt(n)) return null;
    for (let k = n - 1; k >= 0; k--) out.push(Number((v >> BigInt(8 * k)) & 255n));
  }
  return Uint8Array.from(out);
}
export const lettersFor = (bytes: number): number => Math.floor(bytes / 8) * 11 + TAKES[bytes % 8]!;

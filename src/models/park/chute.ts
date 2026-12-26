import { cos, hypot, sin } from '../maths';
import type { V3 } from '../kit/geometry';

/**
 * The helter-skelter's chute (docs/plans/theme-park.md, "The helter-skelter"): where it goes, for the tower on the map
 * (`shelves/parkFair.ts`), for the race down it and for whoever draws either. It is broad enough for two mats side by side,
 * begins level at the top with room for four rows of two, goes three times round the tower and ends before its front, at a
 * heap of cushions. In the ride's own metres (its front at -z), and pure.
 */

const TURN = Math.PI * 2;
export const SKELTER = {
  /** How high the start is; the tower is so wide at its foot, and at that height (m). */
  ...{ h: 9.5, foot: 2.7, neck: 1.8 },
  /** Three times round; so broad; so high at its end, where it is level again for a bit (m). */
  ...{ rounds: 3, wide: 2.1, end: 0.6, out: 1.5 },
  /** The level part at the top (radians), and how much higher its outer edge is than its inner one (a share of its breadth). */
  ...{ level: 1.45, bank: 0.13 },
} as const;
const PHI = TURN * SKELTER.rounds;
/** The middle of the inner of its two lines is so far from the tower, and the other so much further out (m). */
export const LINES = { in: 0.46, apart: 1.14 } as const;

/** The heap of cushions at its end: its middle, and how far across it is (m). */
export const HEAP = { x: 3.6, z: -3.7, r: 1.7 } as const;
/** Every cushion of it: where (m from its middle, and up), how large, which way round, and how plump. */
export const CUSHIONS: readonly (readonly [
  x: number,
  y: number,
  z: number,
  r: number,
  turn: number,
  tip: number,
])[] = [
  ...Array.from({ length: 9 }, (_, i) => ring(i, 9, 1.22, 0.2, 0.62)),
  ...Array.from({ length: 6 }, (_, i) => ring(i + 0.5, 6, 0.72, 0.42, 0.6)),
  [0.05, 0.62, -0.05, 0.66, 0.4, 0.04],
];
function ring(i: number, n: number, r: number, y: number, w: number) {
  const a = (i / n) * TURN;
  return [cos(a) * r, y + (i % 2) * 0.05, sin(a) * r, w, a, (i % 3) * 0.03] as const;
}
/** The door at its foot, in the side of the tower, and the one at the top that leads out to the mats: radians about it. */
export const GATES = { foot: -TURN / 4, top: 0.62 } as const;

/** A spot on it: where, which way it goes there (radians from +x towards +z), how steeply down, and how far it leans in. */
export interface ChuteSpot {
  at: V3;
  way: number;
  down: number;
  roll: number;
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp = (u: number) => Math.min(1, Math.max(0, u));

/** The chute of a tower so high (the city's own is `SKELTER.h`). */
export class Chute {
  readonly top: number;
  /** All of it from the line where they set off to its very end (m). */
  readonly long: number;
  private readonly round: number;
  private readonly s: Float64Array;

  constructor(readonly h: number = SKELTER.h) {
    this.top = h + 0.12;
    const n = 1440;
    this.s = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) {
      const [a, b] = [this.mid(((i - 1) / n) * PHI), this.mid((i / n) * PHI)];
      this.s[i] = this.s[i - 1]! + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    }
    this.round = this.s[n]!;
    this.long = this.round + SKELTER.out;
  }

  /** How wide the tower is so far up (its radius). */
  wall(y: number): number {
    return SKELTER.foot + (SKELTER.neck - SKELTER.foot) * Math.min(1, y / this.h);
  }
  /** How high the chute is so far round (radians from the start, on the way down). */
  high(phi: number): number {
    // (It sets off gently, and is level again where it ends.)
    const u = clamp(phi / PHI);
    const b = 0.035;
    const f = u < b ? (u * u) / (2 * b) : u > 1 - b ? 1 - b - ((1 - u) * (1 - u)) / (2 * b) : u - b / 2;
    return this.top - ((this.top - SKELTER.end) * f) / (1 - b);
  }
  private mid(phi: number): V3 {
    return this.rim(phi, LINES.in + LINES.apart / 2, 0, 0);
  }
  /** How much it leans in there (m up for every one out). */
  private bank(phi: number): number {
    return SKELTER.bank * smooth(clamp((PHI - phi) / 0.9));
  }

  /**
   * A spot in it, `phi` radians on from the start, `off` metres out from the tower and `up` over its floor; past the end of
   * the winding part, `on` metres further straight ahead.
   */
  rim(phi: number, off: number, up: number, on: number): V3 {
    const y = this.high(phi);
    const r = this.wall(y) + off;
    const a = PHI - phi;
    return [-sin(a) * r + on, y + this.bank(phi) * off + up, -cos(a) * r];
  }
  /** So many metres from the start: how far round that is, and how far past the winding part. */
  along(s: number): { phi: number; on: number } {
    if (s <= 0) return { phi: s / (this.wall(this.top) + LINES.in + LINES.apart / 2), on: 0 };
    if (s >= this.round) return { phi: PHI, on: s - this.round };
    let [a, b] = [0, this.s.length - 1];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (this.s[m]! <= s) a = m;
      else b = m;
    }
    const u = (s - this.s[a]!) / (this.s[b]! - this.s[a]!);
    return { phi: ((a + u) * PHI) / (this.s.length - 1), on: 0 };
  }
  /** So many metres from the start, on the inner line (0), the outer one (1) or between them. */
  at(s: number, line: number): ChuteSpot {
    const { phi, on } = this.along(s);
    const off = LINES.in + LINES.apart * line;
    const d = 0.01;
    const [p, q] = [this.high(phi - d), this.high(phi + d)];
    const r = this.wall(this.high(phi)) + off;
    return {
      at: this.rim(phi, off, 0, on),
      way: phi - PHI,
      down: on ? 0 : (p - q) / (2 * d * r),
      roll: this.bank(phi),
    };
  }
}

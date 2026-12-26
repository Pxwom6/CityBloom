import { cos, rad, sin, smoothed, type Tris, type V3 } from '../models/kit/rounded';
import type { Part, PartOptions, Where } from '../inside/maker';

/**
 * Gathers what somebody wears: coloured parts, each made in a place of its own. As a room's maker does it
 * (`src/inside/maker.ts`), without the toys, lamps and seats, so that the street needn't bring the rooms to be dressed.
 */

export type { Part, PartOptions };

/** Rotation (three columns) and shift. */
type Mat = readonly number[];
const ONE: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

function times(a: Mat, b: Mat): Mat {
  const out = new Array<number>(12);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 3; r++)
      out[c * 3 + r] =
        a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]! + (c === 3 ? a[9 + r]! : 0);
  return out;
}

export class Sewing {
  readonly parts: Part[] = [];
  private m: Mat = ONE;
  private flipped = false;

  /** What is made inside is moved to a place, within the place around it. */
  at(w: Where, make: () => void): void {
    const before = [this.m, this.flipped] as const;
    const [x, y, z] = w.at ?? [0, 0, 0];
    const [c, s] = [cos(rad(w.deg ?? 0)), sin(rad(w.deg ?? 0))];
    let m: Mat = [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z];
    if (w.lean) {
      const [cl, sl] = [cos(rad(w.lean)), sin(rad(w.lean))];
      m = times(m, [1, 0, 0, 0, cl, sl, 0, -sl, cl, 0, 0, 0]);
    }
    if (w.tip) {
      const [ct, st] = [cos(rad(w.tip)), sin(rad(w.tip))];
      m = times(m, [ct, st, 0, -st, ct, 0, 0, 0, 1, 0, 0, 0]);
    }
    const k = w.scale ?? 1;
    if (k !== 1 || w.flip) m = times(m, [w.flip ? -k : k, 0, 0, 0, k, 0, 0, 0, k, 0, 0, 0]);
    this.m = times(this.m, m);
    if (w.flip) this.flipped = !this.flipped;
    make();
    [this.m, this.flipped] = before;
  }

  private spot(p: V3): V3 {
    const m = this.m;
    return [0, 1, 2].map(
      (r) => m[r]! * p[0] + m[3 + r]! * p[1] + m[6 + r]! * p[2] + m[9 + r]!,
    ) as unknown as V3;
  }

  /** One coloured part: `make` fills in its triangles in the space it is made in. */
  part(c: string, make: (t: Tris) => void, o: PartOptions = {}): void {
    const t: Tris = [];
    make(t);
    if (!t.length) return;
    const out: Tris = new Array<number>(t.length);
    for (let i = 0; i < t.length; i += 9)
      for (let k = 0; k < 3; k++) {
        // (Seen in a mirror, its corners go round the other way.)
        const from = i + (this.flipped && k ? 3 - k : k) * 3;
        const q = this.spot([t[from]!, t[from + 1]!, t[from + 2]!]);
        for (let a = 0; a < 3; a++) out[i + k * 3 + a] = Math.round(q[a]! * 1e4) / 1e4;
      }
    const crease = o.crease ?? 52;
    this.parts.push({
      ...{ c, t: out, n: smoothed(out, crease ? cos(rad(crease)) : 2) },
      ...{ gloss: o.gloss ?? 0.15, glow: o.glow ?? 0, clear: o.clear ?? false },
      ...{ casts: o.casts ?? !(o.glow || o.clear), mover: 0, of: -1, toy: -1 },
    });
  }
}

/** A colour (`#rrggbb`, with `+` or `-` after it for lighter or darker) as red, green and blue, 0 to 255: as rooms read it. */
export function shaded(c: string): [number, number, number] {
  const n = parseInt(c.slice(1, 7), 16);
  const by = [...c.slice(7)].reduce((sum, mark) => sum + (mark === '+' ? 1 : -1), 0);
  const mix = (v: number) =>
    Math.round(by > 0 ? v + (255 - v) * Math.min(0.75, by * 0.22) : v * Math.max(0.3, 1 + by * 0.17));
  return [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)];
}

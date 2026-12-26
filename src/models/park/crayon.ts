import { cos, sin } from '../maths';
import { linear, type Colour } from '../kit/colours';
import { lathe, type P2, type Tris, type V3 } from '../kit/geometry';
import type { Coloured } from './train';

/**
 * Toys drawn straight in their colours, for things that are only ever seen close up (docs/plans/theme-park.md, "The
 * haunted house"): no roles, no plainer version for afar. What is a lamp shines by itself.
 */
export class Crayon {
  private readonly parts = new Map<string, { c: Colour; lamp: boolean; t: Tris }>();

  part(c: Colour, make: (t: Tris) => void, lamp = false): this {
    const key = `${c}${lamp ? '*' : ''}`;
    let p = this.parts.get(key);
    if (!p) this.parts.set(key, (p = { c, lamp, t: [] }));
    make(p.t);
    return this;
  }
  lamp(c: Colour, make: (t: Tris) => void): this {
    return this.part(c, make, true);
  }

  /** Something of several colours, made about the middle and then turned, sized and put there. */
  put(at: V3, how: Parameters<typeof set>[3], draw: (c: Crayon) => void): this {
    const own = new Crayon();
    draw(own);
    for (const { c, lamp, t } of own.parts.values())
      this.part(c, (out) => set(out, (q) => t.forEach((v) => q.push(v)), at, how), lamp);
    return this;
  }

  done(): Coloured {
    const list = [...this.parts.values()].sort((a, b) => Number(a.lamp) - Number(b.lamp));
    const at: number[] = [];
    const colour: number[] = [];
    let lamps = -1;
    for (const { c, lamp, t } of list) {
      if (lamp && lamps < 0) lamps = at.length / 3;
      const rgb = linear(c);
      for (let i = 0; i < t.length; i += 3) {
        at.push(t[i]!, t[i + 1]!, t[i + 2]!);
        colour.push(...rgb);
      }
    }
    return {
      at: Float32Array.from(at),
      colour: Float32Array.from(colour),
      lamps: lamps < 0 ? at.length / 3 : lamps,
    };
  }
}

/** A ball that is round, `tall` if it is an egg. */
export function orb(t: Tris, [x, y, z]: V3, r: number, tall = r, n = 14): void {
  const rows = Math.max(5, Math.round(n * 0.6));
  const line = Array.from({ length: rows }, (_, i): P2 => {
    const q = (i / (rows - 1) - 0.5) * Math.PI;
    return [i % (rows - 1) ? cos(q) * r : 0, y + sin(q) * tall];
  });
  lathe(t, line, n, x, z);
}

/** Made about the middle, and then turned (radians, the right-hand way about each axle, x first), sized and put there. */
export function set(
  t: Tris,
  make: (t: Tris) => void,
  at: V3,
  { x = 0, y = 0, z = 0, k = 1 }: { x?: number; y?: number; z?: number; k?: number | V3 } = {},
): void {
  const own: Tris = [];
  make(own);
  const [kx, ky, kz] = typeof k === 'number' ? [k, k, k] : k;
  const [cx, sx, cy, sy, cz, sz] = [cos(x), sin(x), cos(y), sin(y), cos(z), sin(z)];
  for (let i = 0; i < own.length; i += 3) {
    const [a, b, c] = [own[i]! * kx, own[i + 1]! * ky, own[i + 2]! * kz];
    const [b1, c1] = [b * cx - c * sx, b * sx + c * cx];
    const [a2, c2] = [a * cy + c1 * sy, -a * sy + c1 * cy];
    t.push(a2 * cz - b1 * sz + at[0], a2 * sz + b1 * cz + at[1], c2 + at[2]);
  }
}

import { atan2 } from '../models/maths';
import { cosSin, type P2 } from './shapes';

/**
 * The outline of a room and its walls. Walls are numbered as you come in at the front door: 0 is the wall the
 * street is behind, 1 the one on your right, 2 the one before you, 3 on your left; a round room has more of them,
 * going round the same way. Pure arithmetic, used by what is drawn, what is walked on and what is checked.
 */

export type Shape = 'square' | 'round' | 'eight' | 'cut';
export const SHAPES: readonly Shape[] = ['square', 'round', 'eight', 'cut'];

/** A wall as seen from inside. */
export interface Wall {
  /** Its ends on the floor, `a` to the right of somebody looking at it. */
  a: P2;
  b: P2;
  /** Its middle, its length, and the way into the room. */
  mid: P2;
  l: number;
  n: P2;
  /** Degrees a piece hung on it is turned by. */
  deg: number;
}

/** The inner outline, corner by corner, beginning at the front's left end (as you come in). */
export function outline(shape: Shape, w: number, d: number): P2[] {
  const [x, z] = [w / 2, d / 2];
  if (shape === 'square')
    return [
      [x, -z],
      [-x, -z],
      [-x, z],
      [x, z],
    ];
  if (shape === 'cut') {
    // A rectangle with its two far corners taken off: a bay.
    const k = Math.min(w, d) * 0.24;
    return [
      [x, -z],
      [-x, -z],
      [-x, z - k],
      [-x + k, z],
      [x - k, z],
      [x, z - k],
    ];
  }
  const n = shape === 'eight' ? 8 : 14;
  // Flats to the axes, the first one the front.
  const r = 1 / cosSin(2 / n)[0];
  return Array.from({ length: n }, (_, i) => {
    const [c, s] = cosSin(3 + ((0.5 - i) * 4) / n);
    return [round(c * r * x), round(s * r * z)] as P2;
  });
}

const round = (v: number) => Math.round(v * 1000) / 1000;

export function wallsOf(shape: Shape, w: number, d: number): Wall[] {
  const p = outline(shape, w, d);
  return p.map((a0, i) => {
    const b0 = p[(i + 1) % p.length]!;
    const [dx, dz] = [b0[0] - a0[0], b0[1] - a0[1]];
    const l = Math.sqrt(dx * dx + dz * dz);
    const n: P2 = [dz / l, -dx / l];
    return {
      a: a0,
      b: b0,
      mid: [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2],
      l,
      n,
      deg: (atan2(-n[0], -n[1]) * 180) / Math.PI,
    };
  });
}

/** Where `along` (metres to the right of a wall's middle, seen from inside) and `out` (into the room) is. */
export function onWall(w: Wall, along: number, out = 0): P2 {
  const [rx, rz] = [(w.a[0] - w.b[0]) / w.l, (w.a[1] - w.b[1]) / w.l];
  return [w.mid[0] + rx * along + w.n[0] * out, w.mid[1] + rz * along + w.n[1] * out];
}

/** Is a spot inside the outline, at least `by` from every wall? */
export function insidePlan(walls: readonly Wall[], x: number, z: number, by = 0): boolean {
  return walls.every((w) => (x - w.mid[0]) * w.n[0] + (z - w.mid[1]) * w.n[1] >= by);
}

/** The part of a polygon inside a convex outline. */
export function clipTo(walls: readonly Wall[], poly: readonly P2[]): P2[] {
  let out = [...poly];
  for (const w of walls) {
    const side = (p: P2) => (p[0] - w.mid[0]) * w.n[0] + (p[1] - w.mid[1]) * w.n[1];
    const next: P2[] = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i]!;
      const b = out[(i + 1) % out.length]!;
      const [sa, sb] = [side(a), side(b)];
      if (sa >= -1e-9) next.push(a);
      if ((sa > 1e-9 && sb < -1e-9) || (sa < -1e-9 && sb > 1e-9)) {
        const t = sa / (sa - sb);
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    out = next;
    if (out.length < 3) return [];
  }
  return out;
}

export type Side = 'front' | 'right' | 'back' | 'left';
const LOOKS: Record<Side, P2> = { front: [0, 1], right: [1, 0], back: [0, -1], left: [-1, 0] };

/** A wall by its number, or by its name: the one that faces that way. */
export function wallAt(walls: readonly Wall[], which: number | Side): number {
  if (typeof which === 'number') return ((Math.round(which) % walls.length) + walls.length) % walls.length;
  const [x, z] = LOOKS[which];
  let [best, at] = [-Infinity, 0];
  walls.forEach((w, i) => {
    const k = w.n[0] * x + w.n[1] * z;
    if (k > best + 1e-6) [best, at] = [k, i];
  });
  return at;
}

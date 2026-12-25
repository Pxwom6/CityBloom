// Tries what a building is dressed up with against the building itself: does each thing touch what it hangs on, or
// stand on the ground; does none of it stick into a wall or leave its lot? By another way of looking than the one that
// finds the places (`src/render/dress/hooks.ts`), so that neither has only itself to agree with. Used by
// tests/dress.test.ts and scripts/dev/dresscheck.ts.
import type { DressId } from '../../src/data/dress';
import { TRI_NEAR, type BakedModel } from '../../src/models/baked';
import { useOf } from '../../src/render/assets/handmade';
import { trimmed, type Standing } from '../../src/render/dress/sets';

/** A building's near faces as nine numbers each, `x` and `z` moved and mirrored as a copy of it stands. */
export function shell(m: BakedModel, mirror: boolean): Float64Array {
  const some: number[] = [];
  for (let t = 0; t < m.triRole.length; t++) if (m.triFlags[t]! & TRI_NEAR && !m.triTurn?.[t]) some.push(t);
  const out = new Float64Array(9 * some.length);
  some.forEach((t, i) => {
    // (Mirrored, two corners change places, so that it still looks outwards.)
    const order = mirror ? [0, 2, 1] : [0, 1, 2];
    order.forEach((k, c) => {
      const v = m.index[t * 3 + k]! * 3;
      out[i * 9 + c * 3] = m.positions[v]! * (mirror ? -1 : 1);
      out[i * 9 + c * 3 + 1] = m.positions[v + 1]!;
      out[i * 9 + c * 3 + 2] = m.positions[v + 2]!;
    });
  });
  return out;
}

/** How many times a building goes round a point: 1 or more inside it, 0 outside. */
export function round(s: Float64Array, x: number, y: number, z: number): number {
  let sum = 0;
  for (let i = 0; i < s.length; i += 9) {
    // (Spelled out, and no `hypot`: this is most of what the test of every design does.)
    const ax = s[i]! - x;
    const ay = s[i + 1]! - y;
    const az = s[i + 2]! - z;
    const bx = s[i + 3]! - x;
    const by = s[i + 4]! - y;
    const bz = s[i + 5]! - z;
    const cx = s[i + 6]! - x;
    const cy = s[i + 7]! - y;
    const cz = s[i + 8]! - z;
    const a = Math.sqrt(ax * ax + ay * ay + az * az);
    const b = Math.sqrt(bx * bx + by * by + bz * bz);
    const c = Math.sqrt(cx * cx + cy * cy + cz * cz);
    const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    const div =
      a * b * c +
      (ax * bx + ay * by + az * bz) * c +
      (bx * cx + by * cy + bz * cz) * a +
      (cx * ax + cy * ay + cz * az) * b;
    sum += Math.atan2(det, div);
  }
  return sum / (2 * Math.PI);
}

/** How far a point is from the nearest face, as far as `most` matters. */
function away(s: Float64Array, x: number, y: number, z: number, most: number): number {
  let best = most * most;
  const p = [x, y, z];
  for (let i = 0; i < s.length; i += 9) {
    let far = 0;
    for (let c = 0; c < 3; c++) {
      const u = s[i + c]!;
      const v = s[i + 3 + c]!;
      const w = s[i + 6 + c]!;
      const d = Math.max(0, Math.min(u, v, w) - p[c]!, p[c]! - Math.max(u, v, w));
      far += d * d;
    }
    if (far >= best) continue;
    best = Math.min(best, toFace(s, i, x, y, z));
  }
  return Math.sqrt(best);
}
function toFace(s: Float64Array, i: number, x: number, y: number, z: number): number {
  const at = (k: number) => [s[i + k * 3]!, s[i + k * 3 + 1]!, s[i + k * 3 + 2]!];
  const [a, b, c] = [at(0), at(1), at(2)] as [number[], number[], number[]];
  const sub = (p: number[], q: number[]) => [p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!];
  const dot = (p: number[], q: number[]) => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  const p = [x, y, z];
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const [d00, d01, d11, d20, d21] = [dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac)];
  const den = d00 * d11 - d01 * d01;
  if (Math.abs(den) > 1e-12) {
    const v = (d11 * d20 - d01 * d21) / den;
    const w = (d00 * d21 - d01 * d20) / den;
    if (v >= 0 && w >= 0 && v + w <= 1) {
      const q = [
        a[0]! + ab[0]! * v + ac[0]! * w,
        a[1]! + ab[1]! * v + ac[1]! * w,
        a[2]! + ab[2]! * v + ac[2]! * w,
      ];
      return dot(sub(p, q), sub(p, q));
    }
  }
  let best = Infinity;
  for (const [u, v] of [
    [a, b],
    [b, c],
    [c, a],
  ] as const) {
    const e = sub(v, u);
    const t = Math.max(0, Math.min(1, dot(sub(p, u), e) / (dot(e, e) || 1)));
    const q = [u[0]! + e[0]! * t, u[1]! + e[1]! * t, u[2]! + e[2]! * t];
    best = Math.min(best, dot(sub(p, q), sub(p, q)));
  }
  return best;
}

export const alone = (mirror: boolean): Standing[] => [
  { x: 0, z: 0, mirror, joinPos: false, joinNeg: false },
];
/** Things that stand on the ground; all others hang. */
const STANDS = new Set(['snowman', 'fir tree', 'pumpkin', 'bale', 'parasol', 'pool', 'tub']);

/** How far a thing's corners may lie in a wall (m): no deeper than a nail. */
const NAIL = 0.07;
/** … how far off the nearest wall or ground it may be, … */
const TOUCHES = 0.1;
/** … and how far it may lean over the edge of its lot: at the front that is the pavement. */
const LEANS = { side: 0.25, front: 0.9 };

export interface Fault {
  what: string;
  why: string;
  at: number[];
}

/** What is wrong with one design dressed in one set; and how many things were tried. */
export function tried(
  m: BakedModel,
  set: DressId,
  look: number,
  mirror: boolean,
): { faults: Fault[]; things: number } {
  const s = shell(m, mirror);
  const { near } = trimmed(m, alone(mirror), useOf(m.def), set, look);
  const { pos } = near.build();
  const faults: Fault[] = [];
  for (const { what, from, to } of near.things) {
    const corners = new Map<string, number[]>();
    for (let i = from * 9; i < to * 9; i += 3) {
      const c = [pos[i]!, pos[i + 1]!, pos[i + 2]!];
      corners.set(c.map((v) => v.toFixed(3)).join(), c);
    }
    const all = [...corners.values()];
    const foot = all.reduce((a, b) => (b[1]! < a[1]! ? b : a));
    // (The bare lot's ground is 4 cm up.)
    const off = STANDS.has(what)
      ? Math.min(Math.abs(foot[1]! - 0.04), away(s, foot[0]!, foot[1]!, foot[2]!, 0.3))
      : Math.min(...all.map((c) => away(s, c[0]!, c[1]!, c[2]!, 0.3)));
    if (off > TOUCHES) faults.push({ what, why: `floats ${off.toFixed(2)} m off`, at: foot });
    for (const c of all) {
      // (Near a wall it is no fault on either side of it, and that is soon told.)
      if (away(s, c[0]!, c[1]!, c[2]!, NAIL + 0.01) <= NAIL) continue;
      if (round(s, c[0]!, c[1]!, c[2]!) < 0.5) continue;
      const deep = away(s, c[0]!, c[1]!, c[2]!, 1);
      faults.push({ what, why: `is ${deep.toFixed(2)} m inside`, at: c });
      break;
    }
    const gone = all.find(
      (c) =>
        Math.abs(c[0]!) > m.w / 2 + LEANS.side ||
        c[2]! > m.d / 2 + LEANS.side ||
        c[2]! < -m.d / 2 - LEANS.front,
    );
    if (gone) faults.push({ what, why: 'leaves its lot', at: gone });
  }
  return { faults, things: near.things.length };
}

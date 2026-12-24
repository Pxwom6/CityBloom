import { TRI_NEAR, type BakedModel } from '../src/models/baked';
import type { Recipe } from '../src/models/kit/recipe';
import { buildRecipe } from '../src/models/kit/recipe';
import { ROLES } from '../src/models/roles';

/**
 * Faces that flicker: two of different colours in one plane, looking the same way, both to be seen. Which of them a
 * pixel shows is chance, and changes as the camera moves, so a lawn is speckled with the roof it was laid on.
 * Found by geometry alone, close up, for tests/flicker.test.ts.
 */
export interface Flicker {
  /** The two colours (their roles). */
  pair: string;
  /** How much of it there is, in square metres. */
  area: number;
  /** Where the first of it is, and the way it looks. */
  at: V3;
  n: V3;
}

type V2 = readonly [number, number];
type V3 = readonly [number, number, number];
interface Tri {
  v: readonly [V3, V3, V3];
  n: V3;
  d: number;
  role: number;
  turn: number;
}

/** Planes this near to one another are one, to the depth a screen can tell apart. */
const SAME = 0.0015;
/** A thing this near in front hides both. */
const COVER = 1.2;
/** The edges of paths and lawns, a hand high at the foot of everything, are left out. */
const FOOT = 0.3;

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const area = (p: readonly V2[]) =>
  p.reduce((s, a, i) => {
    const b = p[(i + 1) % p.length]!;
    return s + a[0] * b[1] - a[1] * b[0];
  }, 0) / 2;

/** What two flat shapes, both the same way round, have in common. */
function common(shape: readonly V2[], by: readonly V2[]): V2[] {
  let out = [...shape];
  for (let i = 0; i < by.length && out.length; i++) {
    const [a, b] = [by[i]!, by[(i + 1) % by.length]!];
    const side = (p: V2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const was = out;
    out = [];
    was.forEach((p, k) => {
      const q = was[(k + 1) % was.length]!;
      const [sp, sq] = [side(p), side(q)];
      if (sp >= 0) out.push(p);
      if (sp >= 0 === sq >= 0) return;
      const t = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    });
  }
  return out;
}

function trianglesOf(m: BakedModel): Tri[] {
  const out: Tri[] = [];
  const corner = (i: number): V3 => [m.positions[i * 3]!, m.positions[i * 3 + 1]!, m.positions[i * 3 + 2]!];
  m.triRole.forEach((role, t) => {
    if (!(m.triFlags[t]! & TRI_NEAR)) return;
    const v = [0, 1, 2].map((k) => corner(m.index[t * 3 + k]!)) as [V3, V3, V3];
    const c = cross(minus(v[1], v[0]), minus(v[2], v[0]));
    if (Math.hypot(...c) < 1e-6) return;
    const n = unit(c);
    out.push({ v, n, d: dot(n, v[0]), role, turn: m.triTurn?.[t] ?? 0 });
  });
  return out;
}

export function flickers(m: BakedModel): Flicker[] {
  const all = trianglesOf(m);
  const colour = (t: Tri) => String(m.colors[t.role] ?? t.role);
  const hidden = (from: V3, n: V3) =>
    all.some((t) => {
      const on = dot(t.n, n);
      if (Math.abs(on) < 1e-4) return false;
      const far = (t.d - dot(t.n, from)) / on;
      if (far < 0.004 || far > COVER) return false;
      const p: V3 = [from[0] + n[0] * far, from[1] + n[1] * far, from[2] + n[2] * far];
      return t.v.every((a, i) => dot(cross(minus(t.v[(i + 1) % 3]!, a), minus(p, a)), t.n) >= 0);
    });

  const byWay = new Map<string, Tri[]>();
  for (const t of all) {
    const key = t.n.map((c) => Math.round(c * 50)).join();
    if (!byWay.has(key)) byWay.set(key, []);
    byWay.get(key)!.push(t);
  }
  const found = new Map<string, Flicker>();
  for (const list of byWay.values()) {
    list.sort((a, b) => a.d - b.d);
    list.forEach((a, i) => {
      // (What looks down is seen by nobody.)
      if (a.n[1] < -0.5) return;
      const x = unit(cross(Math.abs(a.n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], a.n));
      const y = cross(a.n, x);
      const flat = (t: Tri) => {
        const p = t.v.map((q): V2 => [dot(q, x), dot(q, y)]);
        return area(p) < 0 ? p.reverse() : p;
      };
      for (let j = i + 1; j < list.length && list[j]!.d - a.d < SAME; j++) {
        const b = list[j]!;
        if (a.turn !== b.turn || colour(a) === colour(b)) continue;
        const both = common(flat(a), flat(b));
        const size = both.length > 2 ? area(both) : 0;
        if (size < 0.004) continue;
        const [u, w] = [0, 1].map((k) => both.reduce((s, p) => s + p[k]!, 0) / both.length) as [
          number,
          number,
        ];
        const on = [0, 1, 2].map((k) => x[k]! * u + y[k]! * w) as unknown as V3;
        // (Two that lean a little otherwise may be as far from the middle of the lot, and apart here.)
        const up = (b.d - dot(b.n, on)) / dot(b.n, a.n);
        if (Math.abs(up - a.d) > SAME) continue;
        const at = [0, 1, 2].map((k) => on[k]! + a.n[k]! * up) as unknown as V3;
        if (at[1] < FOOT && a.n[1] < 0.5) continue;
        if (hidden(at, a.n)) continue;
        const pair = [ROLES[a.role], ROLES[b.role]].sort().join(' and ');
        const f = found.get(pair) ?? { pair, area: 0, at, n: a.n };
        f.area += size;
        found.set(pair, f);
      }
    });
  }
  return [...found.values()];
}

/** How far something may stand in front of a door before it is a porch, and a door out from its wall. */
const PORCH = 1.5;
const OUT = 0.6;

/** A design's doors that nobody could use: behind a wall or a window or inside one, or with nothing at all behind them. */
export function lostDoors(r: Recipe): string[] {
  const faces: { v: readonly [V3, V3, V3]; n: V3; name: string; part: number }[] = [];
  buildRecipe(r).forEach(({ name, tris: t }, part) => {
    for (let i = 0; i < t.length && name !== 'tree_spot'; i += 9) {
      const v = [0, 3, 6].map((k): V3 => [t[i + k]!, t[i + k + 1]!, t[i + k + 2]!]) as [V3, V3, V3];
      const c = cross(minus(v[1], v[0]), minus(v[2], v[0]));
      if (Math.hypot(...c) > 1e-6) faces.push({ v, n: unit(c), name, part });
    }
  });
  /** Whether there is such a thing from a place, that way, this near. */
  const met = (from: V3, way: V3, far: number, but: number, what = /./): boolean =>
    faces.some((f) => {
      const on = dot(f.n, way);
      if (f.part === but || Math.abs(on) < 0.2 || !what.test(f.name)) return false;
      const s = dot(f.n, minus(f.v[0], from)) / on;
      if (s < 0.002 || s > far) return false;
      const p: V3 = [from[0] + way[0] * s, from[1] + way[1] * s, from[2] + way[2] * s];
      return f.v.every((a, i) => dot(cross(minus(f.v[(i + 1) % 3]!, a), minus(p, a)), f.n) >= 0);
    });
  const wall = /^(wall|kiln|window_glass|window_band)/;
  const lost: string[] = [];
  // (The kit leaves out what lies wholly inside a wall.)
  const doors = (q: Recipe) => buildRecipe(q).filter((p) => p.name.endsWith('door')).length;
  for (const u of r.pieces) {
    const alone = doors({ ...r, pieces: [u] });
    if (alone && doors({ ...r, pieces: [...r.pieces.filter((x) => x !== u), u] }) < alone)
      lost.push(`${r.id}: the door of ${u.p} at ${u.at.join()} is inside a wall`);
  }
  const parts = new Set(faces.filter((f) => f.name === 'door').map((f) => f.part));
  for (const part of parts) {
    const own = faces.filter((f) => f.part === part && Math.abs(f.n[1]) < 0.7);
    const size = (f: (typeof own)[number]) =>
      Math.hypot(...cross(minus(f.v[1], f.v[0]), minus(f.v[2], f.v[0]))) / 2;
    const front = own.sort((a, b) => size(b) - size(a))[0];
    if (!front || size(front) < 0.4) continue;
    const spots = own
      .filter((f) => dot(f.n, front.n) > 0.98)
      .flatMap((f) =>
        [
          [0.33, 0.33],
          [0.6, 0.2],
          [0.2, 0.6],
        ].map(([a, b]): V3 => {
          const [p, q, s] = f.v;
          const at = (k: 0 | 1 | 2) => p[k] + (q[k] - p[k]) * a! + (s[k] - p[k]) * b!;
          return [at(0), at(1), at(2)];
        }),
      );
    const back: V3 = [-front.n[0], -front.n[1], -front.n[2]];
    const shut = spots.filter((p) => met(p, front.n, PORCH, part, wall));
    const loose = spots.filter((p) => !met(p, back, OUT, part));
    const where = `${r.id}: the door at ${spots[0]!.map((c) => c.toFixed(1)).join()}`;
    if (shut.length > spots.length / 2) lost.push(`${where} is walled up`);
    else if (loose.length > spots.length / 2) lost.push(`${where} stands in the air`);
  }
  return lost;
}

/** Further than this from anything, a thing hangs in the air. */
const NEAR = 0.13;
/** Smaller than this, it is a spark, a flame over its wick or a line on the ground. */
const TINY = 0.7;

/** What of a design stands on nothing: joined, through whatever it touches, to nothing on the ground. */
export function hangs(r: Recipe): { name: string; at: V3 }[] {
  const things: { name: string; lo: number[]; hi: number[] }[] = [];
  for (const { name, tris: t } of buildRecipe(r)) {
    if (name === 'tree_spot') continue;
    // A part holds several things: triangles that share a corner are of one.
    const of = Array.from({ length: t.length / 9 }, (_, i) => i);
    const root = (i: number): number => (of[i] === i ? i : (of[i] = root(of[i]!)));
    const corner = new Map<string, number>();
    of.forEach((_, i) => {
      for (let k = 0; k < 9; k += 3) {
        const key = [0, 1, 2].map((c) => Math.round(t[i * 9 + k + c]! * 50)).join();
        const met = corner.get(key);
        if (met === undefined) corner.set(key, i);
        else of[root(i)] = root(met);
      }
    });
    const boxes = new Map<number, (typeof things)[number]>();
    of.forEach((_, i) => {
      const id = root(i);
      if (!boxes.has(id)) boxes.set(id, { name, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
      const b = boxes.get(id)!;
      for (let k = 0; k < 9; k++) {
        b.lo[k % 3] = Math.min(b.lo[k % 3]!, t[i * 9 + k]!);
        b.hi[k % 3] = Math.max(b.hi[k % 3]!, t[i * 9 + k]!);
      }
    });
    things.push(...boxes.values());
  }
  const held = new Set(things.filter((b) => b.lo[1]! < 0.15));
  for (const a of held)
    for (const b of things)
      if (!held.has(b) && [0, 1, 2].every((k) => a.lo[k]! - NEAR <= b.hi[k]! && b.lo[k]! - NEAR <= a.hi[k]!))
        held.add(b);
  return things
    .filter((b) => !held.has(b) && Math.max(...b.hi.map((h, k) => h - b.lo[k]!)) > TINY)
    .map(({ name, lo, hi }) => ({ name, at: lo.map((l, k) => (l + hi[k]!) / 2) as unknown as V3 }));
}

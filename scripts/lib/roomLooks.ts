import type { Part } from '../../src/inside/maker';
import { soles } from '../../src/inside/hand';
import { Goings, moves, type Mat } from '../../src/inside/motion';
import type { Built } from '../../src/inside/recipe';

/** What can be told of a room's shapes and toys without drawing them: is anything inside out, and what does a tap change? */

/**
 * Shapes wound inside out: the game draws only the outsides of things, so these are holes you see through. A part's
 * triangles are taken apart into the pieces that hang together; one that is closed all round and holds less than
 * nothing has its outside inside. Answers how many triangles of each part are wrong.
 */
export function insideOut(parts: readonly Part[]): Map<Part, number> {
  const out = new Map<Part, number>();
  for (const p of parts) {
    if (p.of < 0) continue;
    const { t } = p;
    const n = t.length / 9;
    // Every corner by where it is.
    const at = new Map<string, number>();
    const corner = new Int32Array(n * 3);
    for (let i = 0; i < n * 3; i++) {
      const key = `${Math.round(t[i * 3]! * 2000)},${Math.round(t[i * 3 + 1]! * 2000)},${Math.round(t[i * 3 + 2]! * 2000)}`;
      let c = at.get(key);
      if (c === undefined) at.set(key, (c = at.size));
      corner[i] = c;
    }
    const of = Int32Array.from({ length: at.size }, (_, i) => i);
    const root = (a: number): number => {
      while (of[a] !== a) a = of[a] = of[of[a]!]!;
      return a;
    };
    for (let i = 0; i < n; i++) for (const k of [1, 2]) of[root(corner[i * 3 + k]!)] = root(corner[i * 3]!);
    const lumps = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const r = root(corner[i * 3]!);
      const l = lumps.get(r);
      if (l) l.push(i);
      else lumps.set(r, [i]);
    }
    for (const l of lumps.values()) {
      if (l.length < 4) continue;
      // Closed: each edge is gone along once each way (or, wound badly, twice the same way).
      const edges = new Map<string, number>();
      let [volume, area] = [0, 0];
      const o = [0, 1, 2].map((a) => t[l[0]! * 9 + a]!);
      for (const i of l) {
        const q = [0, 1, 2].map((k) => [0, 1, 2].map((a) => t[i * 9 + k * 3 + a]! - o[a]!));
        const [a, b, c] = q as [number[], number[], number[]];
        const x = b[1]! * c[2]! - b[2]! * c[1]!;
        const y = b[2]! * c[0]! - b[0]! * c[2]!;
        const z = b[0]! * c[1]! - b[1]! * c[0]!;
        volume += (a[0]! * x + a[1]! * y + a[2]! * z) / 6;
        const [u, w] = [b.map((v, r) => v - a[r]!), c.map((v, r) => v - a[r]!)];
        area +=
          Math.hypot(
            u[1]! * w[2]! - u[2]! * w[1]!,
            u[2]! * w[0]! - u[0]! * w[2]!,
            u[0]! * w[1]! - u[1]! * w[0]!,
          ) / 2;
        for (const k of [0, 1, 2]) {
          const [e, f] = [corner[i * 3 + k]!, corner[i * 3 + ((k + 1) % 3)]!];
          if (e !== f)
            edges.set(
              `${Math.min(e, f)},${Math.max(e, f)}`,
              (edges.get(`${Math.min(e, f)},${Math.max(e, f)}`) ?? 0) + 1,
            );
        }
      }
      const open = [...edges.values()].filter((v) => v % 2).length / edges.size;
      if (open < 0.02 && volume < -1e-7 && volume < -area * 0.002 && !sheet(t, corner, l, -volume / area))
        out.set(p, (out.get(p) ?? 0) + l.length);
    }
  }
  return out;
}

/** A leaf, a page, a cape: one sheet made twice, to be seen from both sides, so that it holds nothing. */
function sheet(t: readonly number[], corner: Int32Array, l: readonly number[], thick: number): boolean {
  const normal = (i: number) => {
    const at = (k: number, a: number) => t[i * 9 + k * 3 + a]!;
    const [u, w] = [0, 1, 2].reduce<[number[], number[]]>(
      (s, a) => [
        [...s[0], at(1, a) - at(0, a)],
        [...s[1], at(2, a) - at(0, a)],
      ],
      [[], []],
    );
    return [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
  };
  const first = normal(l[0]!);
  const sides = [new Set<number>(), new Set<number>()];
  for (const i of l) {
    const n = normal(i);
    const side = sides[n[0]! * first[0]! + n[1]! * first[1]! + n[2]! * first[2]! > 0 ? 0 : 1]!;
    for (const k of [0, 1, 2]) side.add(corner[i * 3 + k]!);
  }
  // (One that is much bent may have a corner or two on one side only.)
  const both =
    [...sides[0]!].filter((c) => sides[1]!.has(c)).length / Math.max(sides[0]!.size, sides[1]!.size);
  return both === 1 || (both > 0.6 && thick < 0.004);
}

/** The most a tap on a toy changes: how far anything of it goes or how much of it comes and goes (m), and what lights. */
export function change(b: Built, toy: number): { moved: number; lit: number } {
  const start = () => {
    const go = new Goings(b.toys, b.cues);
    go.step(1 / 30, true);
    return go;
  };
  const [still, tapped] = [start(), start()];
  tapped.press(toy);
  const now = { hour: 15, folds: b.walls.map(() => 0), h: b.h, calm: false };
  const spots = b.parts.map((p) => {
    const [lo, hi] = [
      [Infinity, Infinity, Infinity],
      [-Infinity, -Infinity, -Infinity],
    ];
    for (let i = 0; i < p.t.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3]!, p.t[i]!);
      hi[i % 3] = Math.max(hi[i % 3]!, p.t[i]!);
    }
    return [lo, hi, [lo[0]!, hi[1]!, lo[2]!], [hi[0]!, lo[1]!, hi[2]!]];
  });
  let [moved, lit] = [0, 0];
  const turn = (m: Mat, p: readonly number[]) =>
    [0, 1, 2].map((r) => m[r]! * p[0]! + m[3 + r]! * p[1]! + m[6 + r]! * p[2]! + m[9 + r]!);
  const secs = Math.min(8, b.toys[toy]!.kind === 'once' ? b.toys[toy]!.secs : 4);
  // (Steps that no shiver of a tenth or a fifth of a second falls in with.)
  for (let time = 0; time < secs; time += 0.053) {
    for (const go of [still, tapped]) go.step(0.053);
    const at = [still, tapped].map((go) => {
      const out: { m: Mat; k: number }[] = [];
      moves(b.movers, go, now, (i, m, q) => (out[i] = { m, k: q * (1 - go.hush(b.movers[i]!.toy)) }));
      return out;
    });
    b.parts.forEach((p, i) => {
      const [u, v] = [at[0]![p.mover]!, at[1]![p.mover]!];
      if (p.glow) lit = Math.max(lit, Math.abs(u.k - v.k) * p.glow);
      if (u.m === v.m) return;
      for (const q of spots[i]!) {
        const [c, d] = [turn(u.m, q), turn(v.m, q)];
        moved = Math.max(moved, Math.hypot(c[0]! - d[0]!, c[1]! - d[1]!, c[2]! - d[2]!));
      }
    });
    b.lamps.forEach((l) => {
      const f = (go: Goings) => (go.far(l.toy, l.cue)?.k ?? 1) * (1 - go.hush(l.toy)) * l.power;
      lit = Math.max(lit, Math.abs(f(still) - f(tapped)));
    });
  }
  return { moved, lit };
}

/** How the game looks into a room when it is opened, however it is turned: down so steeply (radians), from so far (m). */
const LOOK = { tilt: 0.62, far: 17, y: 0.7 };

/**
 * The mats of what takes two that can't be seen from where the room is looked at when it opens, for something stands
 * before them: each toy's number, how much of its mat is hidden (0 to 1), and the piece that hides most of it.
 */
export function hiddenMats(b: Built): { toy: number; hidden: number; by: number }[] {
  const mats = b.toys.flatMap((t, i) => (t.pair && t.tread ? [i] : []));
  if (!mats.length) return [];
  // (What isn't there until it is wanted hides nothing, and nor do the mats and what they work.)
  const comes = (i: number): boolean => {
    for (let k = i; k >= 0; k = b.movers[k]!.on) {
      const { m } = b.movers[k]!;
      if (m.k === 'show' || (m.k === 'flicker' && m.by === 0)) return true;
    }
    return false;
  };
  const parts = b.parts.filter((p) => p.of >= 0 && !p.clear && !mats.includes(p.toy) && !comes(p.mover));
  const flat = Math.cos(LOOK.tilt) * LOOK.far;
  const eye = [-Math.sin(b.yaw) * flat, LOOK.y + Math.sin(LOOK.tilt) * LOOK.far, -Math.cos(b.yaw) * flat];
  /** The piece between a spot and the eye, or none. */
  const before = (q: readonly number[]): number | null => {
    const [dx, dy, dz] = [eye[0]! - q[0]!, eye[1]! - q[1]!, eye[2]! - q[2]!];
    for (const { t, of } of parts)
      for (let j = 0; j < t.length; j += 9) {
        const [ax, ay, az] = [t[j]!, t[j + 1]!, t[j + 2]!];
        const [ux, uy, uz] = [t[j + 3]! - ax, t[j + 4]! - ay, t[j + 5]! - az];
        const [wx, wy, wz] = [t[j + 6]! - ax, t[j + 7]! - ay, t[j + 8]! - az];
        const [px, py, pz] = [dy * wz - dz * wy, dz * wx - dx * wz, dx * wy - dy * wx];
        const det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const [sx, sy, sz] = [q[0]! - ax, q[1]! - ay, q[2]! - az];
        const k = (sx * px + sy * py + sz * pz) / det;
        if (k < 0 || k > 1) continue;
        const [rx, ry, rz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
        const l = (dx * rx + dy * ry + dz * rz) / det;
        if (l < 0 || k + l > 1) continue;
        const far = (wx * rx + wy * ry + wz * rz) / det;
        if (far > 0.0005 && far < 1) return of;
      }
    return null;
  };
  return mats.map((toy) => {
    const { min, max } = soles(b.toys[toy]!)[0]!;
    const [x, y, z, r] = [
      (min[0] + max[0]) / 2,
      max[1] + 0.02,
      (min[2] + max[2]) / 2,
      (max[0] - min[0]) * 0.35,
    ];
    // Its middle, and eight spots round it.
    const by = new Map<number, number>();
    let hidden = 0;
    for (let i = -1; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const of = before(i < 0 ? [x, y, z] : [x + Math.cos(a) * r, y, z + Math.sin(a) * r]);
      if (of === null) continue;
      hidden += 1 / 9;
      by.set(of, (by.get(of) ?? 0) + 1);
    }
    return { toy, hidden, by: [...by].sort((p, q) => q[1] - p[1])[0]?.[0] ?? -1 };
  });
}

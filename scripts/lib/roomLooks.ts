import type { Part } from '../../src/inside/maker';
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

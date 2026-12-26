import type { Turn } from '../models/baked';
import type { ModelData } from '../render/assets/builder';
import { Solid } from './solid';

/** Nobody walks under what comes lower than this as it goes round (m). */
const HEAD = 2.2;
/** Round in so many steps, for the ground a turning part sweeps. */
const ROUND = 12;
/** Corners nearer together than this count as one (m). */
const FINE = 0.3;

type P2 = [x: number, z: number];

/** The gate's turnstiles go round for whoever comes: so far to each side of its middle nothing stops them (m). */
const TURNSTILES = 4.2;

const made = new WeakMap<ModelData, Solid>();

/**
 * A ride or stall of the theme park to somebody on foot: what stands of it as it is drawn, and round what turns a wall
 * about all the ground that it sweeps. (A teacup's own sides would stand still where it isn't, and let people through
 * where it is.)
 */
export function rideSolid(m: ModelData, gate = false): Solid {
  let s = made.get(m);
  if (!s) {
    const pos = m.turns?.length && m.turning ? withSwept(m, m.turns, m.turning) : m.pos;
    made.set(m, (s = new Solid(gate ? letIn(pos) : pos)));
  }
  return s;
}

/** The gate without its turnstiles: its floor, its towers and what hangs over it. */
function letIn(pos: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 0; i < pos.length; i += 9) {
    const at = (k: number) => pos[i + k]!;
    const inWay =
      [0, 3, 6].every((k) => Math.abs(at(k)) < TURNSTILES) && Math.max(at(1), at(4), at(7)) > 0.35;
    if (!inWay) for (let k = 0; k < 9; k++) out.push(at(k));
  }
  return out;
}

function withSwept({ pos }: ModelData, turns: readonly Turn[], turning: Uint16Array): number[] {
  const out: number[] = [];
  /** By what turns them: the corners it carries. */
  const carried = new Map<number, number[][]>();
  const had = new Set<number>();
  for (let t = 0; t * 9 < pos.length; t++) {
    const by = turning[t]!;
    if (!by) {
      for (let k = 0; k < 9; k++) out.push(pos[t * 9 + k]!);
      continue;
    }
    for (let k = 0; k < 9; k += 3) {
      const p = [pos[t * 9 + k]!, pos[t * 9 + k + 1]!, pos[t * 9 + k + 2]!];
      const key = p.reduce((sum, v) => sum * 2048 + Math.round(v / FINE) + 1024, by);
      if (had.has(key)) continue;
      had.add(key);
      const list = carried.get(by);
      if (list) list.push(p);
      else carried.set(by, [p]);
    }
  }
  /** By what carries the rest: the ground below it, and its lowest. */
  const swept = new Map<number, { low: number; at: P2[] }>();
  for (const [by, points] of carried) sweep(points, by, turns, swept);
  for (const { low, at } of swept.values()) wall(out, hull(at), low);
  return out;
}

/** Does it go round on an upright axle, as does whatever carries it? Then nothing on it ever changes its height. */
function upright(by: number, turns: readonly Turn[]): boolean {
  const t = turns[by - 1];
  if (!t) return true;
  return Math.abs(t.axis[1]) > 0.9999 && (!t.on || t.on === by || upright(t.on, turns));
}

/**
 * Of what goes round upright only the outline sweeps ground that nothing else on it does: a dozen corners where a
 * teacup has hundreds, each to be taken round its saucer and the floor.
 */
function outline(points: number[][]): number[][] {
  const at = points.filter((p) => p[1]! <= HEAD);
  const low = at.reduce((y, p) => Math.min(y, p[1]!), Infinity);
  const line = hull(at.map((p) => [p[0]!, p[2]!]));
  return line.length ? line.map(([x, z]) => [x, low, z]) : at;
}

function sweep(
  points: number[][],
  by: number,
  turns: readonly Turn[],
  swept: Map<number, { low: number; at: P2[] }>,
): void {
  const t = turns[by - 1];
  if (!t) return;
  const most = t.swing === undefined ? Math.PI : Math.min(Math.PI, t.swing);
  const round: number[][] = [];
  for (const p of upright(by, turns) ? outline(points) : points)
    for (let k = 0; k <= ROUND; k++) round.push(about(p, t, -most + (2 * most * k) / ROUND));
  if (t.on && t.on !== by) return sweep(round, t.on, turns, swept);
  const s = swept.get(by) ?? { low: Infinity, at: [] };
  for (const q of round) {
    if (q[1]! > HEAD) continue;
    s.low = Math.min(s.low, q[1]!);
    s.at.push([q[0]!, q[2]!]);
  }
  if (s.at.length) swept.set(by, s);
}

function about(p: readonly number[], t: Turn, a: number): number[] {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [x, y, z] = t.axis;
  const [u, v, w] = [p[0]! - t.at[0], p[1]! - t.at[1], p[2]! - t.at[2]];
  const d = (x * u + y * v + z * w) * (1 - c);
  return [
    u * c + (y * w - z * v) * s + x * d + t.at[0],
    v * c + (z * u - x * w) * s + y * d + t.at[1],
    w * c + (x * v - y * u) * s + z * d + t.at[2],
  ];
}

/** The line round all of these, as a string pulled tight. */
function hull(at: P2[]): P2[] {
  const p = [...at].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]): P2[] => {
    const out: P2[] = [];
    for (const q of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2]!, out[out.length - 1]!];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0.001) break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return p.length < 3 ? [] : [...half(p), ...half(p.reverse())];
}

function wall(out: number[], line: P2[], low: number): void {
  const [y0, y1] = [Math.min(low, 0), HEAD];
  line.forEach(([ax, az], k) => {
    const [bx, bz] = line[(k + 1) % line.length]!;
    out.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
  });
}

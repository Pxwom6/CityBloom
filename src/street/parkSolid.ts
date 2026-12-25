import type { Turn } from '../models/baked';
import type { ModelData } from '../render/assets/builder';
import { Around } from './body';
import { SolidPlace, type Standing } from './place';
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
  /** By what carries the rest: the ground below it, and its lowest. */
  const swept = new Map<number, { low: number; at: P2[] }>();
  const had = new Set<string>();
  for (let t = 0; t * 9 < pos.length; t++) {
    const by = turning[t]!;
    if (!by) {
      for (let k = 0; k < 9; k++) out.push(pos[t * 9 + k]!);
      continue;
    }
    for (let k = 0; k < 9; k += 3) {
      const p = [pos[t * 9 + k]!, pos[t * 9 + k + 1]!, pos[t * 9 + k + 2]!];
      const key = `${by}:${p.map((v) => Math.round(v / FINE)).join()}`;
      if (had.has(key)) continue;
      had.add(key);
      sweep(p, by, turns, swept);
    }
  }
  for (const { low, at } of swept.values()) wall(out, hull(at), low);
  return out;
}

function sweep(
  p: number[],
  by: number,
  turns: readonly Turn[],
  swept: Map<number, { low: number; at: P2[] }>,
): void {
  const t = turns[by - 1];
  if (!t) return;
  const most = t.swing === undefined ? Math.PI : Math.min(Math.PI, t.swing);
  for (let k = 0; k <= ROUND; k++) {
    const q = about(p, t, -most + (2 * most * k) / ROUND);
    if (t.on && t.on !== by) {
      sweep(q, t.on, turns, swept);
      continue;
    }
    if (q[1]! > HEAD) continue;
    const s = swept.get(by) ?? { low: Infinity, at: [] };
    s.low = Math.min(s.low, q[1]!);
    s.at.push([q[0]!, q[2]!]);
    swept.set(by, s);
  }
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

/** Looked out of a ride in so many directions, and as far as it reaches. */
const WAYS = 24;
/** A coaster goes all round half the park, which shuts nobody in: only its station might, so far (m). */
const COASTER = { from: 32, far: 8 };
/** Half as wide as a gap must be (m). */
const BODY = 0.25;

const look = (s: Standing): number => {
  const all = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) + 1;
  return all > COASTER.from ? COASTER.far : all;
};

/** Does this one thing shut somebody in at (x, z), whichever way they would walk? */
export function shutsIn(s: Standing, x: number, y: number, z: number, far = look(s)): boolean {
  if (!s.reaches(x, z, 0)) return false;
  const around = new Around().gather(new SolidPlace([s]), x, z, far, y + 0.55, y + 1.3);
  // (Room for a body, not for a hair: exactly through the corner of two walls no wall is met.)
  const shut = (dx: number, dz: number) =>
    [-1, 0, 1].some((side) => {
      const [ox, oz] = [((-dz * side) / far) * BODY, ((dx * side) / far) * BODY];
      return around.between(x + ox, z + oz, x + dx + ox, z + dz + oz);
    });
  return ways(far, (dx, dz) => (shut(dx, dz) ? null : true)) === null;
}

/** The nearest place out of it, for whoever it was built over; null: they aren't shut in, or there is none. */
export function wayOut(s: Standing, x: number, y: number, z: number): { x: number; z: number } | null {
  if (!shutsIn(s, x, y, z)) return null;
  const place = new SolidPlace([s]);
  const near = new Around();
  // (Clear of its walls too, or they are set down on the wrong side of one.)
  const free = (x: number, z: number) =>
    near.gather(place, x, z, 1, y + 0.55, y + 1.3).clearance(x, z, 1) > BODY * 2 && !shutsIn(s, x, y, z);
  for (let r = 1; r < look(s); r += 0.75) {
    const at = ways(r, (dx, dz) => (free(x + dx, z + dz) ? { x: x + dx, z: z + dz } : null));
    if (at) return at;
  }
  return null;
}

/** The same for a pen of the zoo that went up round them: beside it, and in none of the others. */
export function outOfPen(
  s: Standing,
  pens: readonly Standing[],
  x: number,
  y: number,
  z: number,
): { x: number; z: number } | null {
  const far = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) + 1;
  if (!shutsIn(s, x, y, z, far)) return null;
  const free = (x: number, z: number) => !pens.some((p) => p.reaches(x, z, BODY * 2));
  for (let r = 1; r < far * 2; r += 0.75) {
    const at = ways(r, (dx, dz) => (free(x + dx, z + dz) ? { x: x + dx, z: z + dz } : null));
    if (at) return at;
  }
  return null;
}

function ways<T>(r: number, each: (dx: number, dz: number) => T | null): T | null {
  for (let k = 0; k < WAYS; k++) {
    const a = (k / WAYS) * Math.PI * 2;
    const found = each(Math.cos(a) * r, Math.sin(a) * r);
    if (found !== null) return found;
  }
  return null;
}

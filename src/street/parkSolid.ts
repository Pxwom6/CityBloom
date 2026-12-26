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

type P3 = readonly [x: number, y: number, z: number];

function withSwept({ pos }: ModelData, turns: readonly Turn[], turning: Uint16Array): number[] {
  const out: number[] = [];
  /** What each turn carries: the corners of its parts, and then where whatever it carries has got to. */
  const on = new Map<number, P3[]>();
  const put = (by: number, p: P3) => {
    const list = on.get(by);
    if (list) list.push(p);
    else on.set(by, [p]);
  };
  const had = new Set<number>();
  const cell = (v: number) => Math.round(v / FINE) + 1024;
  for (let t = 0; t * 9 < pos.length; t++) {
    const by = turning[t]!;
    if (!by) {
      for (let k = 0; k < 9; k++) out.push(pos[t * 9 + k]!);
      continue;
    }
    for (let i = t * 9; i < t * 9 + 9; i += 3) {
      const p: P3 = [pos[i]!, pos[i + 1]!, pos[i + 2]!];
      const key = ((by * 2048 + cell(p[0])) * 2048 + cell(p[1])) * 2048 + cell(p[2]);
      if (had.has(key)) continue;
      had.add(key);
      put(by, p);
    }
  }
  // A cup before the plate it stands on: what turns goes round once, and its carrier takes that round with it.
  const chain = (by: number): number[] => {
    const t = turns[by - 1];
    return !t ? [] : t.on && t.on !== by ? [by, ...chain(t.on)] : [by];
  };
  const all = [...new Set([...on.keys()].flatMap(chain))].sort((a, b) => chain(b).length - chain(a).length);
  for (const by of all) {
    const t = turns[by - 1]!;
    // (All upright: nothing changes its height, so the line round it says it all.)
    const upright = chain(by).every((k) => Math.abs(turns[k - 1]!.axis[1]) > 0.999);
    const carried = upright ? rim(on.get(by) ?? []) : (on.get(by) ?? []);
    const most = t.swing === undefined ? Math.PI : Math.min(Math.PI, t.swing);
    const gone: P3[] = [];
    for (let k = 0; k <= ROUND; k++) {
      const go = about(t, -most + (2 * most * k) / ROUND);
      for (const p of carried) gone.push(go(p));
    }
    if (t.on && t.on !== by) for (const p of gone) put(t.on, p);
    else {
      const low = gone.filter((p) => p[1] <= HEAD);
      if (low.length) wall(out, hull(low.map((p) => [p[0], p[2]])), Math.min(...low.map((p) => p[1])));
    }
  }
  return out;
}

/** Those of them that aren't over everybody's head, but for whatever lies within the line round the rest. */
function rim(of: readonly P3[]): P3[] {
  const under = of.filter((p) => p[1] <= HEAD);
  const low = under.reduce((y, p) => Math.min(y, p[1]), HEAD);
  const line = hull(under.map((p) => [p[0], p[2]]));
  return line.length ? line.map(([x, z]) => [x, low, z]) : under;
}

/** Where a turn takes a point as it goes so far round. */
function about(t: Turn, a: number): (p: P3) => P3 {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [x, y, z] = t.axis;
  const [ax, ay, az] = t.at;
  return (p) => {
    const [u, v, w] = [p[0] - ax, p[1] - ay, p[2] - az];
    const d = (x * u + y * v + z * w) * (1 - c);
    return [
      u * c + (y * w - z * v) * s + x * d + ax,
      v * c + (z * u - x * w) * s + y * d + ay,
      w * c + (x * v - y * u) * s + z * d + az,
    ];
  };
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

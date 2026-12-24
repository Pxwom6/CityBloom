import { TRI_NEAR, UNIT_WINDOW, type BakedModel } from '../../models/baked';
import { hypot } from '../../models/maths';
import { ROLE_INDEX, type Role } from '../../models/roles';

/**
 * Where a building can be dressed up (docs/plans/dress-up.md): the edges of its roofs, its doors, the sills of its
 * windows, the ground beside its door and in its yard. All of it is read off the building as it is drawn close up,
 * so any building made from the kit has its places, a player's own ones too, and nobody has to write them down.
 *
 * Every place is tried before it is given: there is something to hang on, room for what hangs there, and it stays
 * on the building's own lot. Coordinates are the design's own: metres, the front at −z.
 */
export interface Hooks {
  /** Edges a string can hang along, the best first. */
  lines: Line[];
  doors: Door[];
  /** Feet of windows, with room for a box under each. */
  sills: Sill[];
  /** Ground with nothing on it, the best for showing something first. */
  yard: Spot[];
}

export interface Line {
  /** `eave`: the outer edge of a roof, a gable, a cornice or an awning. `ridge`: where two slopes meet. */
  kind: 'eave' | 'ridge';
  /** Its corners (x, y, z each), and for each stretch between two the level way out from the building (x, z). */
  at: number[];
  out: number[];
  length: number;
  /** An eave's: how far something may hang down in front of the wall, every `DROP_STEP` from its start (m). */
  drop: number[];
}
export const DROP_STEP = 0.25;

export interface Door {
  /** The middle of its foot, in the plane of its leaf; and the way out. */
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
  /**
   * How far whatever is on the leaf stands out at the height of one's eyes: what is hung there hangs in front of
   * that. Null where something else stands in the way of it.
   */
  proud: number | null;
  /** Points over it a garland can be fixed at, from one side to the other (x, y, z each); none if there is no room. */
  over: number[];
  /** The ground beside it, where something may stand: left and right as one looks at it. */
  beside: (Spot | null)[];
}

export interface Sill {
  /** The middle of the glass's foot, and the way out. */
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
  /** How far round it is clear. */
  r: number;
  /** It is a lawn (or the bare lot, which is one behind a home); otherwise paving. */
  lawn: boolean;
}

/** Strings hang no lower than this, and are no shorter (m). */
const LINE_LOW = 2.1;
const LINE_SHORT = 1.8;
/** … a design has no use for more of them than this together. */
const LINE_MOST = 80;
/** The furthest down anything hangs (m). */
const DROP_MOST = 1.6;
/** Room a string wants in front of its edge. */
const HANGS = 0.16;
/** Whatever is put up stays this far inside its own lot at the sides and the back; it may lean over the pavement. */
const INSIDE = 0.02;
const PAVEMENT = 0.45;

/** Something on a door further out than this is no place for a wreath (m). */
const PROUD = 0.14;
/** The flowers and leaves of a garland over a door. */
const ARCH = 7;

const NOT_AN_EDGE = new Set(
  (['glass', 'shop_glass', 'grass', 'paving', 'asphalt', 'water', 'hedge'] as Role[]).map((r) =>
    ROLE_INDEX.get(r)!,
  ),
);
const DOOR = ROLE_INDEX.get('door')!;
const GRASS = ROLE_INDEX.get('grass')!;
const PAVED = new Set((['paving', 'asphalt'] as Role[]).map((r) => ROLE_INDEX.get(r)!));

/** A building's near triangles, and what stands over any point of its ground plan. */
class Solid {
  /** Corners (9 numbers) and the way each faces (3), triangle by triangle. */
  readonly p: Float64Array;
  readonly n: Float64Array;
  readonly role: Uint8Array;
  readonly unit: Uint16Array;
  /** Its corners as the model numbers them, for finding what shares an edge. */
  readonly corner: Uint32Array;
  readonly count: number;
  /** Each face's bounds: x, y and z, the least and the most of each. */
  private readonly box: Float64Array;
  /** Which faces lie over or stand on each square of the ground plan: those one can meet going up, and all of them. */
  private readonly lying: Grid;
  private readonly all: Grid;
  /** The last few upright lines asked about: finding out how far down it is clear asks about the same ones over and over. */
  private readonly lines: { x: number; z: number; hits: number[] }[] = [];
  private turn = 0;

  constructor(m: BakedModel) {
    const some: number[] = [];
    // (What turns is somewhere else a moment later.)
    for (let t = 0; t < m.triRole.length; t++)
      if (m.triFlags[t]! & TRI_NEAR && !m.triTurn?.[t] && !m.triGroup[t]) some.push(t);
    const n = (this.count = some.length);
    this.p = new Float64Array(9 * n);
    this.n = new Float64Array(3 * n);
    this.role = new Uint8Array(n);
    this.unit = new Uint16Array(n);
    this.corner = new Uint32Array(3 * n);
    this.box = new Float64Array(6 * n);
    const { p, box } = this;
    some.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        const v = m.index[t * 3 + k]!;
        this.corner[i * 3 + k] = v;
        for (let c = 0; c < 3; c++) p[i * 9 + k * 3 + c] = m.positions[v * 3 + c]!;
      }
      this.role[i] = m.triRole[t]!;
      this.unit[i] = m.triUnit[t]!;
      const a = i * 9;
      const [ux, uy, uz] = [p[a + 3]! - p[a]!, p[a + 4]! - p[a + 1]!, p[a + 5]! - p[a + 2]!];
      const [vx, vy, vz] = [p[a + 6]! - p[a]!, p[a + 7]! - p[a + 1]!, p[a + 8]! - p[a + 2]!];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = hypot(nx, ny, nz) || 1;
      this.n.set([nx / l, ny / l, nz / l], i * 3);
      for (let c = 0; c < 3; c++) {
        box[i * 6 + c * 2] = Math.min(p[a + c]!, p[a + 3 + c]!, p[a + 6 + c]!);
        box[i * 6 + c * 2 + 1] = Math.max(p[a + c]!, p[a + 3 + c]!, p[a + 6 + c]!);
      }
    });
    // (An upright face stands over nothing.)
    this.lying = new Grid(box, 0.5, (t) => Math.abs(this.n[t * 3 + 1]!) >= 0.02);
    this.all = new Grid(box, 1, () => true);
  }

  /** The faces an upright line through (x, z) meets: how high, 1 where it looks up, and which, in threes. */
  private line(x: number, z: number): number[] {
    for (const l of this.lines) if (l.x === x && l.z === z) return l.hits;
    const hits: number[] = [];
    const { p, n } = this;
    for (const t of this.lying.at(x, z)) {
      const a = t * 9;
      const ax = p[a]!;
      const az = p[a + 2]!;
      const bx = p[a + 3]!;
      const bz = p[a + 5]!;
      const cx = p[a + 6]!;
      const cz = p[a + 8]!;
      const e0 = (bx - ax) * (z - az) - (bz - az) * (x - ax);
      const e1 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx);
      const e2 = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
      // (On an edge two triangles share, one of them has it.)
      const inside = e0 >= 0 && e1 >= 0 && e2 > 0 ? true : e0 < 0 && e1 < 0 && e2 <= 0;
      if (!inside) continue;
      const i = t * 3;
      const up = n[i + 1]!;
      hits.push(p[a + 1]! - (n[i]! * (x - ax) + n[i + 2]! * (z - az)) / up, up > 0 ? 1 : 0, t);
    }
    this.lines[this.turn] = { x, z, hits };
    this.turn = (this.turn + 1) % 8;
    return hits;
  }

  /** Every face an upright line through (x, z) meets: how high, and whether it looks up. */
  over(x: number, z: number, each: (y: number, up: boolean, t: number) => void): void {
    const hits = this.line(x, z);
    for (let i = 0; i < hits.length; i += 3) each(hits[i]!, hits[i + 1] === 1, hits[i + 2]!);
  }

  /** Is a point inside the building? (Going up from it, one leaves more of it than one enters.) */
  has(x: number, y: number, z: number): boolean {
    let deep = 0;
    // (A hair off the round numbers the kit's pieces are placed on, so no line runs down a seam.)
    this.over(x + 0.0031, z + 0.0017, (at, up) => {
      if (at > y) deep += up ? 1 : -1;
    });
    return deep > 0;
  }

  /** The highest thing one could stand on at (x, z), no higher than `top`; and what it is. */
  floor(x: number, z: number, top: number): { y: number; role: number } | null {
    let found: { y: number; role: number } | null = null;
    this.over(x + 0.0031, z + 0.0017, (y, up, t) => {
      if (up && y <= top && (!found || y > found.y)) found = { y, role: this.role[t]! };
    });
    return found;
  }

  /** Is there anything between two heights over a point? */
  clear(x: number, z: number, from: number, to: number): boolean {
    let ok = true;
    this.over(x + 0.0031, z + 0.0017, (y) => {
      if (y > from && y < to) ok = false;
    });
    return ok && !this.has(x, from, z);
  }

  /** Is there nothing over a point but the sky? */
  sky(x: number, z: number, y: number): boolean {
    let open = true;
    this.over(x + 0.0031, z + 0.0017, (at) => {
      if (at > y) open = false;
    });
    return open;
  }

  /** How far away on the ground plan the nearest face is that reaches between two heights, up to `most`. */
  apart(x: number, z: number, y0: number, y1: number, most: number): number {
    const { p, box } = this;
    let best = most;
    this.all.within(x - most, x + most, z - most, z + most, (t) => {
      const b = t * 6;
      if (box[b + 2]! > y1 || box[b + 3]! < y0) return;
      if (box[b]! > x + best || box[b + 1]! < x - best) return;
      if (box[b + 4]! > z + best || box[b + 5]! < z - best) return;
      const a = t * 9;
      for (let k = 0; k < 9; k += 3) {
        const i = a + k;
        const j = a + ((k + 3) % 9);
        const ex = p[j]! - p[i]!;
        const ez = p[j + 2]! - p[i + 2]!;
        const f = ((x - p[i]!) * ex + (z - p[i + 2]!) * ez) / (ex * ex + ez * ez || 1);
        const g = Math.min(1, Math.max(0, f));
        best = Math.min(best, hypot(p[i]! + ex * g - x, p[i + 2]! + ez * g - z));
      }
    });
    return best;
  }

  /**
   * The first upright face one meets coming in from the street towards a point: how far out from the point it is
   * (`from` to `to`, m), or null if there is none.
   */
  front(x: number, y: number, z: number, nx: number, nz: number, from: number, to: number): number | null {
    const { p, n, box } = this;
    let best: number | null = null;
    const look = (t: number) => {
      const i3 = t * 3;
      const facing = n[i3]! * nx + n[i3 + 2]! * nz;
      if (facing < 0.6) return;
      if (box[t * 6 + 2]! > y || box[t * 6 + 3]! < y) return;
      const a = t * 9;
      const behind = (x - p[a]!) * n[i3]! + (y - p[a + 1]!) * n[i3 + 1]! + (z - p[a + 2]!) * n[i3 + 2]!;
      const o = -behind / facing;
      if (o < from || o > to || (best !== null && o <= best)) return;
      for (let k = 0; k < 9; k += 3) {
        const i = a + k;
        const j = a + ((k + 3) % 9);
        const eu = (p[j]! - p[i]!) * nz - (p[j + 2]! - p[i + 2]!) * nx;
        const ev = p[j + 1]! - p[i + 1]!;
        const u = (x - p[i]!) * nz - (z - p[i + 2]!) * nx;
        const v = y - p[i + 1]!;
        if (!(eu * v - ev * u >= -0.004 * hypot(eu, ev))) return;
      }
      best = o;
    };
    // (A little to every side: a face counts to a few millimetres past its edge.)
    const [x0, x1, z0, z1] = [x + nx * from, x + nx * to, z + nz * from, z + nz * to];
    this.all.within(
      Math.min(x0, x1) - 0.05,
      Math.max(x0, x1) + 0.05,
      Math.min(z0, z1) - 0.05,
      Math.max(z0, z1) + 0.05,
      look,
    );
    return best;
  }
}

/** Faces by the squares of the ground plan they lie over, so that a look at one place goes over those near it alone. */
class Grid {
  private readonly cells: number[][] = [];
  private readonly x0: number;
  private readonly z0: number;
  private readonly wide: number;
  private readonly deep: number;
  /** When each face was last gone over, so that one in several squares is gone over once. */
  private readonly seen: Uint32Array;
  private look = 0;

  constructor(
    box: Float64Array,
    private readonly size: number,
    wanted: (t: number) => boolean,
  ) {
    const count = box.length / 6;
    this.seen = new Uint32Array(count);
    let [x0, x1, z0, z1] = [0, 0, 0, 0];
    for (let b = 0; b < box.length; b += 6) {
      x0 = Math.min(x0, box[b]!);
      x1 = Math.max(x1, box[b + 1]!);
      z0 = Math.min(z0, box[b + 4]!);
      z1 = Math.max(z1, box[b + 5]!);
    }
    [this.x0, this.z0] = [x0, z0];
    this.wide = Math.floor((x1 - x0) / size) + 1;
    this.deep = Math.floor((z1 - z0) / size) + 1;
    for (let i = this.wide * this.deep; i > 0; i--) this.cells.push([]);
    for (let t = 0; t < count; t++) {
      if (!wanted(t)) continue;
      const b = t * 6;
      const [i0, i1] = [Math.floor((box[b]! - x0) / size), Math.floor((box[b + 1]! - x0) / size)];
      const [j0, j1] = [Math.floor((box[b + 4]! - z0) / size), Math.floor((box[b + 5]! - z0) / size)];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.cells[j * this.wide + i]!.push(t);
    }
  }

  /** The faces over the square a point is in. */
  at(x: number, z: number): readonly number[] {
    const i = Math.floor((x - this.x0) / this.size);
    const j = Math.floor((z - this.z0) / this.size);
    return i < 0 || j < 0 || i >= this.wide || j >= this.deep ? [] : this.cells[j * this.wide + i]!;
  }

  /** Each face over any square of a rectangle, once. */
  within(x0: number, x1: number, z0: number, z1: number, each: (t: number) => void): void {
    const { seen, size, wide } = this;
    const look = ++this.look;
    const i0 = Math.max(0, Math.floor((x0 - this.x0) / size));
    const i1 = Math.min(wide - 1, Math.floor((x1 - this.x0) / size));
    const j0 = Math.max(0, Math.floor((z0 - this.z0) / size));
    const j1 = Math.min(this.deep - 1, Math.floor((z1 - this.z0) / size));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        for (const t of this.cells[j * wide + i]!)
          if (seen[t] !== look) {
            seen[t] = look;
            each(t);
          }
  }
}

const found = new WeakMap<BakedModel['positions'], Hooks>();

/** A design's places, worked out the first time they are asked for. (By its corners, as `topOf` does.) */
export function hooksOf(m: BakedModel): Hooks {
  let h = found.get(m.positions);
  if (!h) {
    const s = new Solid(m);
    const doors = doorsOf(s, m);
    h = { lines: linesOf(s, m), doors, sills: sillsOf(s, m), yard: yardOf(s, m, doors) };
    found.set(m.positions, h);
  }
  return h;
}

/** Does a point keep to the lot (less `by`)? */
const onLot = (m: BakedModel, x: number, z: number, by = 0): boolean =>
  Math.abs(x) <= m.w / 2 - INSIDE - by && z <= m.d / 2 - INSIDE - by && z >= -m.d / 2 - PAVEMENT + by;

// ---- edges

interface Edge {
  /** Ends (corner numbers), its kind and its way out. */
  a: number;
  b: number;
  kind: 'eave' | 'ridge';
  ox: number;
  oz: number;
}

function linesOf(s: Solid, m: BakedModel): Line[] {
  const { p, n, corner, role } = s;
  const at = (v: number): [number, number, number] => [
    m.positions[v * 3]!,
    m.positions[v * 3 + 1]!,
    m.positions[v * 3 + 2]!,
  ];
  // Faces by the edges they go round, in the way they go round them.
  const sides = new Map<number, number[]>();
  const N = m.positions.length / 3;
  for (let t = 0; t < s.count; t++) {
    if (NOT_AN_EDGE.has(role[t]!)) continue;
    for (let k = 0; k < 3; k++) {
      const key = corner[t * 3 + k]! * N + corner[t * 3 + ((k + 1) % 3)]!;
      const list = sides.get(key);
      if (list) list.push(t);
      else sides.set(key, [t]);
    }
  }
  const edges: Edge[] = [];
  for (const [key, mine] of sides) {
    const a = Math.floor(key / N);
    const b = key % N;
    const others = sides.get(b * N + a);
    if (!others || a > b) continue;
    const [A, B] = [at(a), at(b)];
    if (Math.min(A[1], B[1]) < LINE_LOW) continue;
    let made = false;
    for (const t of mine) {
      for (const u of others) {
        if (made) break;
        const [t3, u3] = [t * 3, u * 3];
        const dot = n[t3]! * n[u3]! + n[t3 + 1]! * n[u3 + 1]! + n[t3 + 2]! * n[u3 + 2]!;
        if (dot > 0.92) continue;
        // It sticks out: the one's far corner lies behind the other's face.
        let far = 0;
        for (let k = 0; k < 3; k++) if (corner[u3 + k] !== a && corner[u3 + k] !== b) far = k;
        const f = u * 9 + far * 3;
        const behind =
          (p[f]! - A[0]) * n[t3]! + (p[f + 1]! - A[1]) * n[t3 + 1]! + (p[f + 2]! - A[2]) * n[t3 + 2]!;
        if (behind > -1e-4) continue;
        const [up, side] = n[t3 + 1]! >= n[u3 + 1]! ? [t3, u3] : [u3, t3];
        if (n[up + 1]! < 0.2) continue;
        const level = Math.abs(A[1] - B[1]) < 0.1 * hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
        if (n[side + 1]! > 0.2) {
          // Two slopes, back to back: a ridge.
          if (!level || n[up]! * n[side]! + n[up + 2]! * n[side + 2]! > -0.04) continue;
          edges.push({ a, b, kind: 'ridge', ox: 0, oz: 0 });
        } else {
          let ox = n[side]!;
          let oz = n[side + 2]!;
          // (A roof with a knife's edge: its underside looks straight down, so the slope says which way is out.)
          if (hypot(ox, oz) < 0.3) [ox, oz] = [n[up]!, n[up + 2]!];
          const l = hypot(ox, oz);
          if (l < 0.1) continue;
          edges.push({ a, b, kind: 'eave', ox: ox / l, oz: oz / l });
        }
        made = true;
      }
      if (made) break;
    }
  }
  return chosen(s, m, chained(edges, at));
}

/** Does something stand in front of an eave, a sign or a wider crown? Then nobody would see what hangs there. */
function hidden(s: Solid, l: Line): boolean {
  for (let k = 0; k * 2 < l.out.length; k++) {
    const [ax, ay, az, bx, by, bz] = l.at.slice(k * 3, k * 3 + 6) as Six;
    const [ox, oz] = [l.out[k * 2]!, l.out[k * 2 + 1]!];
    const n = Math.ceil(hypot(bx - ax, by - ay, bz - az) / 1.5);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const at = [ax + (bx - ax) * f, ay + (by - ay) * f - 0.12, az + (bz - az) * f] as const;
      if (l.kind === 'ridge') {
        if (s.apart(at[0], at[2], at[1] + 0.16, at[1] + 0.4, 0.2) < 0.15) return true;
      } else if (s.front(...at, ox, oz, 0.02, 2.5) !== null) return true;
    }
  }
  return false;
}

/** How far down it is clear in front of an eave, step by step. */
function dropsOf(s: Solid, l: Line): number[] {
  const out: number[] = [];
  for (let k = 0, from = 0; k * 2 < l.out.length; k++) {
    const [ax, ay, az, bx, by, bz] = l.at.slice(k * 3, k * 3 + 6) as Six;
    const [ox, oz] = [l.out[k * 2]!, l.out[k * 2 + 1]!];
    const d = hypot(bx - ax, by - ay, bz - az);
    for (; out.length * DROP_STEP <= from + d + 1e-9;) {
      const f = d ? Math.min(0.98, Math.max(0.02, (out.length * DROP_STEP - from) / d)) : 0.5;
      const [x, y, z] = [ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f];
      let down = 0;
      while (
        down < DROP_MOST &&
        y - down > 0.5 &&
        !s.has(x + ox * 0.045, y - down - 0.1, z + oz * 0.045) &&
        !s.has(x + ox * 0.22, y - down - 0.1, z + oz * 0.22) &&
        // (A sign's plate is no thicker than this.)
        !s.has(x + ox * 0.32, y - down - 0.1, z + oz * 0.32) &&
        !s.has(x + ox * 0.42, y - down - 0.1, z + oz * 0.42)
      )
        down += 0.1;
      // (Clear of whatever is below, by a little.)
      out.push(down < DROP_MOST ? Math.max(0, down - 0.12) : down);
    }
    from += d;
  }
  return out;
}
type Six = [number, number, number, number, number, number];

/** Edges that meet end to end and look the same way, as one line. */
function chained(edges: Edge[], at: (v: number) => [number, number, number]): Line[] {
  const ends = new Map<number, Edge[]>();
  for (const e of edges)
    for (const v of [e.a, e.b]) {
      const list = ends.get(v);
      if (list) list.push(e);
      else ends.set(v, [e]);
    }
  const used = new Set<Edge>();
  const out: Line[] = [];
  const next = (e: Edge, v: number): Edge | null => {
    let best: Edge | null = null;
    let most = 0.7;
    for (const o of ends.get(v)!) {
      if (used.has(o) || o.kind !== e.kind) continue;
      const like = e.kind === 'ridge' ? 1 : o.ox * e.ox + o.oz * e.oz;
      if (like > most) [best, most] = [o, like];
    }
    return best;
  };
  for (const e of edges) {
    if (used.has(e)) continue;
    used.add(e);
    const verts = [e.a, e.b];
    const ways: Edge[] = [e];
    for (const back of [false, true])
      for (;;) {
        const v = back ? verts[0]! : verts.at(-1)!;
        const o = next(back ? ways[0]! : ways.at(-1)!, v);
        if (!o) break;
        used.add(o);
        const w = o.a === v ? o.b : o.a;
        if (back) {
          verts.unshift(w);
          ways.unshift(o);
        } else {
          verts.push(w);
          ways.push(o);
        }
      }
    out.push({
      kind: e.kind,
      at: verts.flatMap(at),
      out: ways.flatMap((o) => [o.ox, o.oz]),
      length: verts.reduce((d, v, i) => {
        if (!i) return 0;
        const [a, b] = [at(verts[i - 1]!), at(v)];
        return d + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      }, 0),
      drop: [],
    });
  }
  return out;
}

/** The stretches of a line with room for what hangs on them, on the building's own lot. */
function freeOf(s: Solid, m: BakedModel, l: Line): Line[] {
  const STEP = 0.3;
  const out: Line[] = [];
  let run: Line | null = null;
  const put = (x: number, y: number, z: number, k: number) => {
    if (!run) run = { kind: l.kind, at: [x, y, z], out: [], length: 0, drop: [] };
    else {
      const n = run.at.length;
      const d = hypot(x - run.at[n - 3]!, y - run.at[n - 2]!, z - run.at[n - 1]!);
      if (d < 1e-6) return;
      run.length += d;
      // (Straight on along the same edge: no corner there.)
      const [px, pz] = [run.out.at(-2), run.out.at(-1)];
      run.at.push(x, y, z);
      run.out.push(l.out[k * 2]!, l.out[k * 2 + 1]!);
      if (n >= 6 && px === l.out[k * 2] && pz === l.out[k * 2 + 1] && straight(run.at, n / 3 - 1)) {
        run.at.splice(n - 3, 3);
        run.out.splice(-2, 2);
      }
    }
  };
  const end = () => {
    if (run && run.length >= LINE_SHORT) out.push(run);
    run = null;
  };
  for (let k = 0; k * 2 < l.out.length; k++) {
    const [ax, ay, az, bx, by, bz] = l.at.slice(k * 3, k * 3 + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const [ox, oz] = [l.out[k * 2]!, l.out[k * 2 + 1]!];
    const steps = Math.max(1, Math.ceil(hypot(bx - ax, by - ay, bz - az) / STEP));
    let was = false;
    for (let i = 0; i <= steps; i++) {
      // (Not at the very corner, where the next stretch's own face is as near.)
      const f = i / steps;
      const g = Math.min(1 - 0.1 / steps, Math.max(0.1 / steps, f));
      const [x, y, z] = [ax + (bx - ax) * g, ay + (by - ay) * g, az + (bz - az) * g];
      const ok =
        l.kind === 'ridge'
          ? !s.has(x, y + 0.06, z) && !s.has(x, y + 0.24, z) && onLot(m, x, z, 0.1)
          : onLot(m, x + ox * HANGS, z + oz * HANGS) &&
            !s.has(x + ox * HANGS, y + 0.02, z + oz * HANGS) &&
            !s.has(x + ox * HANGS, y - 0.3, z + oz * HANGS) &&
            !s.has(x + ox * 0.05, y + 0.06, z + oz * 0.05) &&
            !s.has(x + ox * 0.05, y - 0.06, z + oz * 0.05);
      if (ok) {
        if (i > 0 && !was) end();
        put(ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f, k);
      } else end();
      was = ok;
    }
  }
  end();
  return out;
}

/** Does corner `i` of a line lie on the straight between its neighbours? */
function straight(at: number[], i: number): boolean {
  const [a, b, c] = [i - 1, i, i + 1].map((k) => at.slice(k * 3, k * 3 + 3)) as [
    number[],
    number[],
    number[],
  ];
  const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const v = [c[0]! - b[0]!, c[1]! - b[1]!, c[2]! - b[2]!];
  const dot = u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
  return dot > 0.9999 * hypot(u[0]!, u[1]!, u[2]!) * hypot(v[0]!, v[1]!, v[2]!);
}

const middle = (l: Line): [number, number, number] => {
  const n = l.at.length / 3;
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    x += l.at[i * 3]!;
    y += l.at[i * 3 + 1]!;
    z += l.at[i * 3 + 2]!;
  }
  return [x / n, y / n, z / n];
};

interface Rated {
  l: Line;
  x: number;
  y: number;
  z: number;
  ox: number;
  oz: number;
  by: number;
}
/** How much a line is worth hanging something on: what shows from the street and from above. */
function rated(l: Line, m: BakedModel): Rated {
  const [x, y, z] = middle(l);
  let [ox, oz, in_] = [0, 0, 0];
  for (let k = 0; k < l.out.length; k += 2) {
    ox += l.out[k]!;
    oz += l.out[k + 1]!;
    // (Stretch by stretch: a ring looks every way at once.)
    const i = (k / 2) * 3;
    const [mx, mz] = [(l.at[i]! + l.at[i + 3]!) / 2, (l.at[i + 2]! + l.at[i + 5]!) / 2];
    if (l.out[k]! * mx + l.out[k + 1]! * mz < -0.3) in_++;
  }
  const o = hypot(ox, oz) || 1;
  [ox, oz] = [ox / o, oz / o];
  // An edge that looks inwards (the inner side of a parapet) is a string nobody sees.
  const inwards = l.kind === 'eave' && in_ * 4 > l.out.length;
  const front = l.kind === 'ridge' ? 1.1 : oz < -0.5 ? 1.5 : oz > 0.5 ? 0.55 : 0.9;
  const high = 1 + 0.4 * Math.min(1, y / m.h);
  return { l, x, y, z, ox, oz, by: inwards ? 0 : Math.min(l.length, 14) * front * high };
}
// (Ties by place, so every engine has them in one order.)
const better = (a: Rated, b: Rated): number => b.by - a.by || a.y - b.y || a.x - b.x || a.z - b.z;

/** Does a line run beside another that is there already, a string beside a string? */
function twice(r: Rated, o: Rated): boolean {
  if (o.l.kind !== r.l.kind) return false;
  if (r.l.kind === 'eave' && o.ox * r.ox + o.oz * r.oz < 0.7) return false;
  if (Math.abs(o.y - r.y) > 2) return false;
  const [dx, dz] = [r.x - o.x, r.z - o.z];
  // How far one stands in front of the other, and whether they run side by side.
  const deep = Math.abs(dx * o.ox + dz * o.oz);
  const along = Math.abs(-dx * o.oz + dz * o.ox);
  return deep < 1.3 && along < (o.l.length + r.l.length) / 2 - 0.4;
}

/** A line less so much at both its ends: a ridge often runs on into the wall of a taller part. Is any of it left? */
function shorter(l: Line, by: number): boolean {
  if (l.length < 2 * by + LINE_SHORT) return false;
  for (const back of [false, true]) {
    const n = l.at.length;
    const [e, i] = back ? [n - 3, n - 6] : [0, 3];
    const [dx, dy, dz] = [0, 1, 2].map((c) => l.at[i + c]! - l.at[e + c]!) as [number, number, number];
    const d = hypot(dx, dy, dz);
    if (d < 2 * by) return false;
    [dx, dy, dz].forEach((v, c) => (l.at[e + c]! += (v * by) / d));
  }
  l.length -= 2 * by;
  return true;
}

/** How much larger things are on a building seen from further off, by how high they hang. */
export const larger = (y: number): number => 1 + Math.min(1.2, Math.max(0, y - 8) / 40);
/** The least room under an eave for something to hang there (m), on a house. */
const ROOM = 0.25;

/**
 * The best lines of all, the best first, each only where there is room, and no more than a building has a use for:
 * finding out whether there is room takes the time.
 */
function chosen(s: Solid, m: BakedModel, all: Line[]): Line[] {
  const out: Rated[] = [];
  let long = 0;
  // How far the roofs reach the way a ridge runs: a string on a small piece of one (between two seams, say) looks lost.
  const reach = [0, 2].map((c) => {
    const at = all.flatMap((l) => l.at.filter((_, i) => i % 3 === c));
    return Math.max(...at) - Math.min(...at);
  });
  const wide = ({ at }: Line): number => {
    const [dx, dz] = [Math.abs(at.at(-3)! - at[0]!), Math.abs(at.at(-1)! - at[2]!)];
    return (dx * reach[0]! + dz * reach[1]!) / (dx + dz || 1);
  };
  const waiting = all
    .map((l) => rated(l, m))
    .filter((r) => r.by > 0 && r.l.length >= LINE_SHORT)
    .sort(better);
  for (const w of waiting) {
    if (long > LINE_MOST) break;
    for (const l of freeOf(s, m, w.l)) {
      const r = rated(l, m);
      if (r.by <= 0 || out.some((o) => twice(r, o)) || hidden(s, l)) continue;
      if (l.kind === 'eave') {
        l.drop = dropsOf(s, l);
        // (A cord with nothing on it is no string of lights.)
        const need = ROOM * larger(r.y);
        if (l.drop.filter((d) => d < need).length * 2 > l.drop.length) continue;
      } else if (!shorter(l, 0.45) || l.length < 0.4 * wide(l)) continue;
      out.push(r);
      long += l.length;
    }
  }
  return out.sort(better).map((r) => r.l);
}

// ---- doors, sills and the ground

interface Flat {
  /** Across, up and out: its bounds in the plane it lies in. */
  a0: number;
  a1: number;
  y0: number;
  y1: number;
  /** The plane of its largest face. */
  o: number;
  size: number;
  nx: number;
  nz: number;
}

/** Upright faces as patches of wall: those that look one way and touch (or as good as) are one. */
function patches(s: Solid, faces: readonly number[], gap: number, deep: number): Flat[] {
  const out: Flat[] = [];
  const { p, n } = s;
  for (const t of faces) {
    if (Math.abs(n[t * 3 + 1]!) > 0.2) continue;
    const l = hypot(n[t * 3]!, n[t * 3 + 2]!);
    const [nx, nz] = [n[t * 3]! / l, n[t * 3 + 2]! / l];
    const f: Flat = {
      ...{ a0: Infinity, a1: -Infinity, y0: Infinity, y1: -Infinity, o: 0, size: 0 },
      nx,
      nz,
    };
    for (let k = 0; k < 3; k++) {
      const i = t * 9 + k * 3;
      const a = -p[i]! * nz + p[i + 2]! * nx;
      f.a0 = Math.min(f.a0, a);
      f.a1 = Math.max(f.a1, a);
      f.y0 = Math.min(f.y0, p[i + 1]!);
      f.y1 = Math.max(f.y1, p[i + 1]!);
      f.o += (p[i]! * nx + p[i + 2]! * nz) / 3;
    }
    f.size = (f.a1 - f.a0) * (f.y1 - f.y0);
    out.push(f);
  }
  // Joined until nothing more touches.
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length; i++)
      for (let j = out.length - 1; j > i; j--) {
        const [f, g] = [out[i]!, out[j]!];
        if (f.nx * g.nx + f.nz * g.nz < 0.98 || Math.abs(f.o - g.o) > deep) continue;
        if (g.a0 > f.a1 + gap || g.a1 < f.a0 - gap || g.y0 > f.y1 + gap || g.y1 < f.y0 - gap) continue;
        f.a0 = Math.min(f.a0, g.a0);
        f.a1 = Math.max(f.a1, g.a1);
        f.y0 = Math.min(f.y0, g.y0);
        f.y1 = Math.max(f.y1, g.y1);
        if (g.size > f.size) [f.o, f.size] = [g.o, g.size];
        out.splice(j, 1);
        again = true;
      }
  }
  return out;
}

/** A point `a` across and `o` out of a patch, on the ground plan. */
const ofFlat = (f: Pick<Flat, 'nx' | 'nz'>, a: number, o: number): [number, number] => [
  -a * f.nz + o * f.nx,
  a * f.nx + o * f.nz,
];

/** How clear the ground is round a point on it, up to `most` (m); 0: something stands there. */
function room(s: Solid, m: BakedModel, x: number, z: number, y: number, tall: number, most: number): number {
  if (!onLot(m, x, z, 0.15) || !s.clear(x, z, y + 0.12, y + tall)) return 0;
  // (Walls are upright: nothing stands over a point beside one.)
  most = Math.min(most, s.apart(x, z, y + 0.12, y + tall, most + 0.1) - 0.05);
  let r = 0;
  for (let next = 0.2; next <= most + 1e-9; next += 0.2) {
    const k = Math.max(8, Math.round(next * 10));
    for (let i = 0; i < k; i++) {
      const [px, pz] = [
        x + next * CIRCLE[Math.round((i * 32) / k) % 32]![0],
        z + next * CIRCLE[Math.round((i * 32) / k) % 32]![1],
      ];
      const f = s.floor(px, pz, y + 0.4);
      if (!onLot(m, px, pz) || (f && Math.abs(f.y - y) > 0.12) || !s.clear(px, pz, y + 0.12, y + tall))
        return r;
    }
    r = next;
  }
  return r;
}
/** Points of a circle, from square roots alone, so every engine has the same. */
const CIRCLE: [number, number][] = (() => {
  let list: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  while (list.length < 32)
    list = list.flatMap((a, i): [number, number][] => {
      const b = list[(i + 1) % list.length]!;
      const [x, z] = [a[0] + b[0], a[1] + b[1]];
      const l = Math.sqrt(x * x + z * z);
      return [a, [x / l, z / l]];
    });
  return list;
})();

function doorsOf(s: Solid, m: BakedModel): Door[] {
  const out: Door[] = [];
  const faces: number[] = [];
  for (let t = 0; t < s.count; t++) if (s.role[t] === DOOR) faces.push(t);
  for (const f of patches(s, faces, 0.3, 0.3)) {
    const [w, h] = [f.a1 - f.a0, f.y1 - f.y0];
    if (w < 0.6 || w > 7 || h < 1.5 || h > 6.5 || f.y0 > 3) continue;
    const a = (f.a0 + f.a1) / 2;
    const [x, z] = ofFlat(f, a, f.o);
    // One can walk up to it.
    const [px, pz] = ofFlat(f, a, f.o + 0.7);
    if (s.has(px, f.y0 + 1, pz) || !onLot(m, px, pz)) continue;
    // Whatever is on it (a knocker, a panel), as far as it stands out where a wreath would hang.
    let proud: number | null = 0;
    for (const u of [-0.24, 0, 0.24])
      for (const v of [0.55, 0.66, 0.78]) {
        const [qx, qz] = ofFlat(f, a + u * Math.min(w, 1.1), f.o);
        const o = s.front(qx, f.y0 + h * v, qz, f.nx, f.nz, -0.1, 0.5);
        if (o === null || o > PROUD) proud = null;
        else if (proud !== null) proud = Math.max(proud, o);
      }
    const beside = [-1, 1].map((side): Spot | null => {
      let best: Spot | null = null;
      for (const across of [0.45, 0.65, 0.9])
        for (const away of [0.45, 0.7, 1]) {
          const [bx, bz] = ofFlat(f, a + side * (w / 2 + across), f.o + away);
          const ground = s.floor(bx, bz, f.y0 + 0.3);
          const y = ground?.y ?? 0.04;
          if (f.y0 - y > 1.4) continue;
          const r = room(s, m, bx, bz, y, 1.6, 0.6);
          if (r >= 0.4 && (!best || r > best.r)) best = { x: bx, y, z: bz, r, lawn: ground?.role === GRASS };
        }
      return best;
    });
    // An arch over it, each of its points on the wall or the frame, wherever that is.
    const over: number[] = [];
    for (let i = 0; i < ARCH; i++) {
      const u = (2 * (i + 0.5)) / ARCH - 1;
      const v = f.y1 + 0.16 + 0.26 * (1 - u * u);
      const [qx, qz] = ofFlat(f, a + (u * (w + 0.5)) / 2, f.o);
      const outs = [0.12, 0.02, -0.1, -0.2].map((d) => s.front(qx, v + d, qz, f.nx, f.nz, -0.4, 0.6) ?? -1);
      const o = Math.max(...outs);
      // (Nothing overhead, and the wall behind its upper half.)
      if (o > 0.45 || o < -0.4 || Math.min(outs[0]!, outs[1]!) < o - 0.07) continue;
      over.push(qx + f.nx * (o + 0.02), v, qz + f.nz * (o + 0.02));
    }
    if (over.length < 3 * (ARCH - 2)) over.length = 0;
    out.push({ x, y: f.y0, z, nx: f.nx, nz: f.nz, w, h, proud, over, beside });
  }
  // The front door first: the one nearest the street, and the ones that look at it.
  return out.sort((p, q) => p.nz - q.nz || p.z - q.z || p.x - q.x);
}

function sillsOf(s: Solid, m: BakedModel): Sill[] {
  const out: Sill[] = [];
  const units = new Map<number, number[]>();
  for (let t = 0; t < s.count; t++) {
    const u = s.unit[t]!;
    if (!u || m.units[u - 1] !== UNIT_WINDOW) continue;
    const list = units.get(u);
    if (list) list.push(t);
    else units.set(u, [t]);
  }
  for (const faces of units.values())
    for (const f of patches(s, faces, 0.6, 0.2)) {
      const [w, h] = [f.a1 - f.a0, f.y1 - f.y0];
      if (w < 0.7 || w > 3.2 || h < 0.7 || f.y0 < 0.7 || f.y0 > 30) continue;
      const a = (f.a0 + f.a1) / 2;
      const has = (u: number, o: number, y: number) => {
        const [x, z] = ofFlat(f, a + u, f.o + o);
        return s.has(x, y, z);
      };
      // A wall behind the box, and nothing where the box and its flowers go.
      const half = w / 2 + 0.05;
      if (![-half, 0, half].every((u) => has(u, -0.12, f.y0 - 0.35))) continue;
      if (
        [-half, 0, half].some((u) =>
          [0.3, 0.42].some((o) => has(u, o, f.y0 - 0.4) || has(u, o, f.y0 - 0.1) || has(u, o, f.y0 + 0.2)),
        )
      )
        continue;
      // The box hangs on the wall under the glass, a little further out than that, where the wall is even.
      const walls = [-1, -0.5, 0, 0.5, 1].flatMap((e) =>
        [0.08, 0.38].map((down) => {
          const [qx, qz] = ofFlat(f, a + e * half, f.o);
          return s.front(qx, f.y0 - down, qz, f.nx, f.nz, -0.12, 2.5) ?? -1;
        }),
      );
      const wall = Math.max(...walls);
      if (wall > 0.17 || wall < -0.12 || wall - Math.min(...walls) > 0.09) continue;
      // (Nor a wall right beside it.)
      const beside = [-half, half].some((u) => {
        const [qx, qz] = ofFlat(f, a + u, f.o + wall + 0.25);
        return s.apart(qx, qz, f.y0 - 0.4, f.y0 + 0.2, 0.2) < 0.12;
      });
      if (beside) continue;
      const [x, z] = ofFlat(f, a, f.o + wall);
      const [px, pz] = ofFlat(f, a, f.o + 0.45);
      if (!onLot(m, px, pz)) continue;
      out.push({ x, y: f.y0, z, nx: f.nx, nz: f.nz, w });
    }
  // Those on the street first, and the lowest.
  return out.sort((p, q) => p.nz - q.nz || p.y - q.y || p.x - q.x || p.z - q.z);
}

function yardOf(s: Solid, m: BakedModel, doors: Door[]): Spot[] {
  const some: (Spot & { by: number })[] = [];
  const STEP = 0.5;
  for (let x = -m.w / 2 + 0.9; x <= m.w / 2 - 0.9 + 1e-9; x += STEP)
    for (let z = -m.d / 2 + 0.9; z <= m.d / 2 - 0.9 + 1e-9; z += STEP) {
      const f = s.floor(x, z, 0.5);
      if (!s.sky(x, z, (f?.y ?? 0) + 0.1)) continue;
      const lawn = !f || f.role === GRASS;
      if (!lawn && !PAVED.has(f.role)) continue;
      const y = f?.y ?? 0.04;
      // (Clear of walls, first: that is quickly known.)
      const r = s.apart(x, z, y + 0.12, y + SHOWN, ROOMY + 0.05) - 0.05;
      const near = (m.d / 2 - z) / m.d;
      if (r >= 0.6) some.push({ x, y, z, r, lawn, by: r + 1.2 * near + (lawn ? 1 : 0) });
    }
  some.sort((p, q) => q.by - p.by || p.z - q.z || p.x - q.x);
  const kept: Spot[] = [];
  for (const { x, y, z, lawn } of some) {
    if (kept.length >= 4) break;
    if (kept.some((k) => hypot(k.x - x, k.z - z) <= 2.4)) continue;
    let tree = false;
    for (let i = 0; i < m.trees.length; i += 3)
      if (hypot(x - m.trees[i]!, z - m.trees[i + 2]!) < 1.7) tree = true;
    if (tree) continue;
    const r = room(s, m, x, z, y, SHOWN, ROOMY);
    if (r < 0.6) continue;
    // Clear of the way to a door.
    const way = doors.some(
      (d) =>
        Math.abs(-(x - d.x) * d.nz + (z - d.z) * d.nx) < d.w / 2 + 0.4 + 0.5 * r &&
        (x - d.x) * d.nx + (z - d.z) * d.nz > 0 &&
        (x - d.x) * d.nx + (z - d.z) * d.nz < 3,
    );
    if (!way) kept.push({ x, y, z, r, lawn });
  }
  return kept;
}
/** What stands in a yard is no taller than this, and wants no more room round it than this (m). */
const SHOWN = 2.4;
const ROOMY = 1.6;

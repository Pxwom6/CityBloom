/**
 * The shape of something near the ground, worked out from the triangles it is drawn with: what may be stood on
 * (its faces that look up) and what stops a body (the steep ones, as lines on the ground with a foot and a head).
 * Once per design, road or room, and asked by place; nothing here knows of a city.
 */

/** A wall as a body meets it: a line on the ground from (ax, az) to (bx, bz), from height y0 to y1. */
export interface Wall {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  y0: number;
  y1: number;
}

/** Something round that stands in the way (a tree, a lamp post, a person). */
export interface Post {
  x: number;
  z: number;
  r: number;
  y0: number;
  y1: number;
}

/** What a face may lean (its normal's upward share): more is a floor, less a wall. */
const FLOOR = 0.62;
/** Straight up and down, as good as. */
const PLUMB = 0.12;
/** Metres to a cell of the grid things are looked up in. */
const CELL = 2;
/** Nothing above this counts (m over the zero of the thing), as nobody gets up there or looks from there. */
export const SOLID_TOP = 6;

export interface SolidOptions {
  /** Nothing higher than this counts (m). */
  top?: number;
}

export class Solid {
  /** Its walls, seven numbers short of nothing: ax, az, bx, bz, y0, y1 each. */
  readonly walls: Float32Array;
  /** Its floors, three corners each. */
  readonly floors: Float32Array;
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  private readonly nx: number;
  private readonly nz: number;
  /** By cell: where its walls and floors start in the lists. */
  private readonly wallAt: Uint32Array;
  private readonly wallList: Uint32Array;
  private readonly floorAt: Uint32Array;
  private readonly floorList: Uint32Array;
  /** Which question a wall was last given to (a long one lies in many cells). */
  private readonly asked: Uint32Array;
  private ask = 0;

  constructor(pos: ArrayLike<number>, o: SolidOptions = {}) {
    const top = o.top ?? SOLID_TOP;
    const floors: number[] = [];
    const lines = new Map<string, number[]>();
    for (let i = 0; i + 8 < pos.length; i += 9) sort(pos, i, top, floors, lines);
    const walls: number[] = [];
    for (const line of lines.values()) for (const v of line) walls.push(v);
    this.walls = Float32Array.from(walls);
    this.floors = Float32Array.from(floors);
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    const seen = (x: number, z: number) => {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    };
    for (let i = 0; i < walls.length; i += 6) {
      seen(walls[i]!, walls[i + 1]!);
      seen(walls[i + 2]!, walls[i + 3]!);
    }
    for (let i = 0; i < floors.length; i += 3) seen(floors[i]!, floors[i + 2]!);
    if (x0 > x1) x0 = z0 = x1 = z1 = 0;
    this.x0 = x0;
    this.z0 = z0;
    this.x1 = x1;
    this.z1 = z1;
    this.nx = Math.max(1, Math.ceil((x1 - x0) / CELL));
    this.nz = Math.max(1, Math.ceil((z1 - z0) / CELL));
    [this.wallAt, this.wallList] = this.grid(this.walls.length / 6, (k) => {
      const w = this.walls;
      const i = k * 6;
      return [
        Math.min(w[i]!, w[i + 2]!),
        Math.min(w[i + 1]!, w[i + 3]!),
        Math.max(w[i]!, w[i + 2]!),
        Math.max(w[i + 1]!, w[i + 3]!),
      ];
    });
    [this.floorAt, this.floorList] = this.grid(this.floors.length / 9, (k) => {
      const f = this.floors;
      const i = k * 9;
      return [
        Math.min(f[i]!, f[i + 3]!, f[i + 6]!),
        Math.min(f[i + 2]!, f[i + 5]!, f[i + 8]!),
        Math.max(f[i]!, f[i + 3]!, f[i + 6]!),
        Math.max(f[i + 2]!, f[i + 5]!, f[i + 8]!),
      ];
    });
    this.asked = new Uint32Array(this.walls.length / 6);
  }

  private column(x: number): number {
    return Math.max(0, Math.min(this.nx - 1, Math.floor((x - this.x0) / CELL)));
  }

  private line(z: number): number {
    return Math.max(0, Math.min(this.nz - 1, Math.floor((z - this.z0) / CELL)));
  }

  /** Which of `n` things lie in which cell: counted first, then put down. */
  private grid(n: number, box: (k: number) => [number, number, number, number]): [Uint32Array, Uint32Array] {
    const at = new Uint32Array(this.nx * this.nz + 1);
    const each = (put: (cell: number, k: number) => void) => {
      for (let k = 0; k < n; k++) {
        const [ax, az, bx, bz] = box(k);
        for (let j = this.line(az); j <= this.line(bz); j++)
          for (let i = this.column(ax); i <= this.column(bx); i++) put(j * this.nx + i, k);
      }
    };
    each((c) => at[c + 1]!++);
    for (let c = 0; c < at.length - 1; c++) at[c + 1]! += at[c]!;
    const list = new Uint32Array(at[at.length - 1]!);
    const next = at.slice();
    each((c, k) => (list[next[c]!++] = k));
    return [at, list];
  }

  /** The highest floor at (x, z) that is no higher than `up`; -Infinity where there is none. */
  floor(x: number, z: number, up: number): number {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return -Infinity;
    const c = this.line(z) * this.nx + this.column(x);
    const f = this.floors;
    let best = -Infinity;
    for (let n = this.floorAt[c]!; n < this.floorAt[c + 1]!; n++) {
      const i = this.floorList[n]! * 9;
      const y = heightIn(f, i, x, z);
      if (y <= up && y > best) best = y;
    }
    return best;
  }

  /** Every wall that comes into a box on the ground and stands between two heights: its place in `walls`. */
  within(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    lo: number,
    hi: number,
    each: (i: number) => void,
  ): void {
    if (bx < this.x0 || ax > this.x1 || bz < this.z0 || az > this.z1) return;
    const w = this.walls;
    const ask = ++this.ask;
    const i0 = this.column(ax);
    const i1 = this.column(bx);
    const j1 = this.line(bz);
    for (let j = this.line(az); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const c = j * this.nx + i;
        for (let n = this.wallAt[c]!; n < this.wallAt[c + 1]!; n++) {
          const k = this.wallList[n]!;
          if (this.asked[k] === ask) continue;
          this.asked[k] = ask;
          const o = k * 6;
          if (w[o + 5]! <= lo || w[o + 4]! >= hi) continue;
          if (Math.max(w[o]!, w[o + 2]!) < ax || Math.min(w[o]!, w[o + 2]!) > bx) continue;
          if (Math.max(w[o + 1]!, w[o + 3]!) < az || Math.min(w[o + 1]!, w[o + 3]!) > bz) continue;
          each(o);
        }
      }
  }
}

/** A triangle's height at (x, z), or NaN outside it. */
function heightIn(f: ArrayLike<number>, i: number, x: number, z: number): number {
  const ax = f[i]!;
  const az = f[i + 2]!;
  const ux = f[i + 3]! - ax;
  const uz = f[i + 5]! - az;
  const vx = f[i + 6]! - ax;
  const vz = f[i + 8]! - az;
  const det = ux * vz - vx * uz;
  if (Math.abs(det) < 1e-9) return NaN;
  const px = x - ax;
  const pz = z - az;
  const s = (px * vz - vx * pz) / det;
  const t = (ux * pz - px * uz) / det;
  // (A hair past the edge still counts: two triangles that meet leave no crack to fall through.)
  if (s < -1e-3 || t < -1e-3 || s + t > 1.001) return NaN;
  return f[i + 1]! + s * (f[i + 4]! - f[i + 1]!) + t * (f[i + 7]! - f[i + 1]!);
}

/** Is a triangle a floor, a wall, or neither (a ceiling, or out of reach)? It goes where it belongs. */
function sort(
  p: ArrayLike<number>,
  i: number,
  top: number,
  floors: number[],
  lines: Map<string, number[]>,
): void {
  const [ax, ay, az] = [p[i]!, p[i + 1]!, p[i + 2]!];
  const [bx, by, bz] = [p[i + 3]!, p[i + 4]!, p[i + 5]!];
  const [cx, cy, cz] = [p[i + 6]!, p[i + 7]!, p[i + 8]!];
  const lo = Math.min(ay, by, cy);
  if (lo >= top) return;
  const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
  const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
  const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const long = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (long < 1e-7) return;
  const up = ny / long;
  if (up > FLOOR) {
    floors.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    return;
  }
  // (A ceiling, the underside of a balcony: nothing walks into it but by its edges, which are walls.)
  if (up < -FLOOR) return;
  const hi = Math.max(ay, by, cy);
  if (Math.abs(up) <= PLUMB) {
    line(lines, ax, az, bx, bz, cx, cz, lo, hi);
    return;
  }
  // One that leans is met where it is at each height: cut level every half metre.
  for (let y = Math.max(lo, -1) + 0.02; y < Math.min(hi, top); y += 0.5) {
    const cut: number[] = [];
    const edge = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      if (y0 > y === y1 > y) return;
      const t = (y - y0) / (y1 - y0);
      cut.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    };
    edge(ax, ay, az, bx, by, bz);
    edge(bx, by, bz, cx, cy, cz);
    edge(cx, cy, cz, ax, ay, az);
    if (cut.length >= 4)
      line(lines, cut[0]!, cut[1]!, cut[2]!, cut[3]!, cut[0]!, cut[1]!, y, Math.min(hi, y + 0.5));
  }
}

const near = (v: number) => Math.round(v * 50);

/** The longest line on the ground between three points, put with others along the same one (a quad's two halves). */
function line(
  lines: Map<string, number[]>,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  y0: number,
  y1: number,
): void {
  const ab = (ax - bx) ** 2 + (az - bz) ** 2;
  const bc = (bx - cx) ** 2 + (bz - cz) ** 2;
  const ca = (cx - ax) ** 2 + (cz - az) ** 2;
  let [px, pz, qx, qz] = [ax, az, bx, bz];
  if (bc >= ab && bc >= ca) [px, pz, qx, qz] = [bx, bz, cx, cz];
  else if (ca >= ab) [px, pz, qx, qz] = [cx, cz, ax, az];
  if ((px - qx) ** 2 + (pz - qz) ** 2 < 4e-4) return;
  if (px > qx || (px === qx && pz > qz)) [px, pz, qx, qz] = [qx, qz, px, pz];
  const key = `${near(px)},${near(pz)},${near(qx)},${near(qz)}`;
  const had = lines.get(key);
  if (!had) {
    lines.set(key, [px, pz, qx, qz, y0, y1]);
    return;
  }
  // The same line at another height: one wall where they meet, two where there is a way between.
  for (let k = 0; k < had.length; k += 6)
    if (y0 <= had[k + 5]! + 0.05 && y1 >= had[k + 4]! - 0.05) {
      had[k + 4] = Math.min(had[k + 4]!, y0);
      had[k + 5] = Math.max(had[k + 5]!, y1);
      return;
    }
  had.push(px, pz, qx, qz, y0, y1);
}

import { BufferAttribute, BufferGeometry, type Color } from 'three';

/** Growable non-indexed triangle buffer: every corner's place, and one normal and one colour a triangle. */
export class GeoBuffer {
  pos: Float32Array;
  private nrm: Float32Array;
  private col: Float32Array;
  n = 0; // vertices

  constructor(capacity = 1024) {
    this.pos = new Float32Array(capacity * 3);
    this.nrm = new Float32Array(capacity);
    this.col = new Float32Array(capacity);
  }

  private ensure(extra: number): void {
    const need = (this.n + extra) * 3;
    if (need <= this.pos.length) return;
    const cap = Math.max(need, this.pos.length * 2);
    const grow = (a: Float32Array, to: number) => {
      const b = new Float32Array(to);
      b.set(a);
      return b;
    };
    this.pos = grow(this.pos, cap);
    this.nrm = grow(this.nrm, Math.ceil(cap / 3));
    this.col = grow(this.col, Math.ceil(cap / 3));
  }

  tri(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    c: Color,
  ): void {
    this.ensure(3);
    // Normal = (b − a) × (c − a); flip to face up so winding never matters for draped surfaces.
    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const p = this.pos;
    const o = this.n * 3;
    p[o] = ax;
    p[o + 1] = ay;
    p[o + 2] = az;
    p[o + 3] = bx;
    p[o + 4] = by;
    p[o + 5] = bz;
    p[o + 6] = cx;
    p[o + 7] = cy;
    p[o + 8] = cz;
    const t = this.n;
    this.nrm[t] = nx;
    this.nrm[t + 1] = ny;
    this.nrm[t + 2] = nz;
    this.col[t] = c.r;
    this.col[t + 1] = c.g;
    this.col[t + 2] = c.b;
    this.n += 3;
  }

  /** Quad a-b-c-d (in order around the edge); for horizontal-ish surfaces the normal is forced upward. */
  quad(a: number[], b: number[], c: number[], d: number[], col: Color, up = true): void {
    const start = this.n;
    this.tri(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!, col);
    this.tri(a[0]!, a[1]!, a[2]!, c[0]!, c[1]!, c[2]!, d[0]!, d[1]!, d[2]!, col);
    if (up) this.faceUp(start);
  }

  /** Make triangles from `start` face upward (flip normals whose y is negative). */
  faceUp(start: number): void {
    for (let v = start; v < this.n; v += 3) {
      if (this.nrm[v + 1]! < 0) {
        for (let k = v; k < v + 3; k++) this.nrm[k] = -this.nrm[k]!;
        // Swap two vertices so front faces point up too.
        for (let k = 0; k < 3; k++) {
          const i1 = (v + 1) * 3 + k;
          const i2 = (v + 2) * 3 + k;
          const t = this.pos[i1]!;
          this.pos[i1] = this.pos[i2]!;
          this.pos[i2] = t;
        }
      }
    }
  }

  /** What was drawn, in arrays no longer than it is. */
  trimmed(): GeoChunk {
    return {
      pos: this.pos.slice(0, this.n * 3),
      nrm: this.nrm.slice(0, this.n),
      col: this.col.slice(0, this.n),
    };
  }
}

/**
 * A piece of a mesh, kept to merge again with its neighbours when one of them changes. A triangle's normal and
 * colour are the same at its three corners and are kept once: every road and zone of a city is kept like this for
 * as long as it is open, and with everything three times over that was 54 MB in a city of 100,000.
 */
export interface GeoChunk {
  /** Three corners a triangle, x, y and z. */
  pos: Float32Array;
  /** A triangle's normal, and its colour. */
  nrm: Float32Array;
  col: Float32Array;
  /** The road or junction it belongs to (M22: snow per road); −1 when absent. */
  tag?: number;
}

/** Writes each triangle's three values at all three of its corners, from corner `at` on. */
function spread(to: Float32Array, from: Float32Array, at: number): void {
  let o = at * 3;
  for (let t = 0; t < from.length; t += 3) {
    const x = from[t]!;
    const y = from[t + 1]!;
    const z = from[t + 2]!;
    for (const end = o + 9; o < end; o += 3) {
      to[o] = x;
      to[o + 1] = y;
      to[o + 2] = z;
    }
  }
}

export function mergeChunks(parts: GeoChunk[]): BufferGeometry {
  let n = 0;
  for (const p of parts) n += p.pos.length;
  const pos = new Float32Array(n);
  const nrm = new Float32Array(n);
  const col = new Float32Array(n);
  const tag = parts.some((p) => p.tag !== undefined) ? new Float32Array(n / 3) : null;
  let v = 0;
  for (const p of parts) {
    pos.set(p.pos, v * 3);
    spread(nrm, p.nrm, v);
    spread(col, p.col, v);
    const end = v + p.pos.length / 3;
    tag?.fill(p.tag ?? -1, v, end);
    v = end;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nrm, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  if (tag) g.setAttribute('aTag', new BufferAttribute(tag, 1));
  g.computeBoundingSphere();
  return g;
}

import { BufferAttribute, BufferGeometry, Color, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';

/**
 * Chunky toy shapes for few triangles (`garage.ts`): blocks, slices and turned pieces whose edges look round because
 * the light runs over a narrow bevel, not because there are many of them (a block is 44 triangles where three.js's
 * rounded box takes 108). Every piece is closed, so nothing can be seen through from any side. The same recipe makes a
 * plainer shape for further off: no bevels, and none of what is drawn in `near`.
 */

export type P3 = readonly [number, number, number];
/** A corner of a slice's outline: x, y, and how round it is (m). */
export type Corner = readonly [number, number, number?];

/** What of a vehicle shines, and when (`garageLook.ts`): each piece of it carries one of these. */
export const LAMP = {
  none: 0,
  front: 1,
  back: 2,
  blueA: 3,
  blueB: 4,
  sign: 5,
  inside: 6,
  window: 7,
  ceiling: 8,
} as const;
export type Lamp = (typeof LAMP)[keyof typeof LAMP];
/** What moves on a vehicle seen as one piece: its wheels, those in front, a wind-up key, a propeller, two oars. */
export const TURN = { none: 0, wheel: 1, steered: 2, key: 3, left: 4, right: 5, who: 6 } as const;
export type Turn = (typeof TURN)[keyof typeof TURN];

const BITS = [1, 2, 4] as const;
const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const N = new Vector3();

type Plane = readonly [number, number, number, number];

/** Where three planes (normal, distance) meet. */
function meet(a: Plane, b: Plane, c: Plane, out: Vector3): Vector3 {
  const bc = X.set(b[0], b[1], b[2])
    .cross(Y.set(c[0], c[1], c[2]))
    .clone();
  const ca = X.set(c[0], c[1], c[2])
    .cross(Y.set(a[0], a[1], a[2]))
    .clone();
  const ab = X.set(a[0], a[1], a[2])
    .cross(Y.set(b[0], b[1], b[2]))
    .clone();
  const det = a[0] * bc.x + a[1] * bc.y + a[2] * bc.z;
  return out
    .copy(bc.multiplyScalar(a[3]))
    .add(ca.multiplyScalar(b[3]))
    .add(ab.multiplyScalar(c[3]))
    .divideScalar(det);
}

type Spot = { x: number; y: number };

/**
 * An outline (anticlockwise) drawn in by `by`. A side too short for it is gone, and its neighbours meet instead: drawn
 * in side by side they would cross. `on`: which of the new points each of the old ones has become.
 */
export function drawnIn(ring: readonly Spot[], by: number): { points: Spot[]; on: number[] } {
  // (Hard corners are there twice, once for each side's light.)
  const spots: Spot[] = [];
  const spot = ring.map((p) => {
    const last = spots.at(-1);
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-6) spots.push(p);
    return spots.length - 1;
  });
  const n = spots.length;
  const sides = spots.map((p, i) => {
    const q = spots[(i + 1) % n]!;
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const [x, y] = [(q.x - p.x) / l, (q.y - p.y) / l];
    // (Its line, moved in: x, y with x·ox + y·oy = d.)
    return { x, y, ox: y, oy: -x, d: p.x * y - p.y * x - by, at: i };
  });
  type Side = (typeof sides)[number];
  const meet = (a: Side, b: Side): Spot => {
    const p = spots[b.at]!;
    const across = a.x * b.y - a.y * b.x;
    if ((a.at + 1) % n === b.at || Math.abs(across) < 1e-3) {
      const k = Math.max(0.35, 1 + a.ox * b.ox + a.oy * b.oy);
      return { x: p.x - ((a.ox + b.ox) / k) * by, y: p.y - ((a.oy + b.oy) / k) * by };
    }
    return { x: (a.d * b.oy - b.d * a.oy) / across, y: (a.ox * b.d - b.ox * a.d) / across };
  };
  let left = sides;
  let points: Spot[] = [];
  for (;;) {
    points = left.map((b, i) => meet(left.at(i - 1)!, b));
    if (!by || left.length <= 3) break;
    // The one that is most turned round goes first.
    let [worst, short] = [-1, 1e-4];
    left.forEach((b, i) => {
      const [p, q] = [points[i]!, points[(i + 1) % left.length]!];
      const long = (q.x - p.x) * b.x + (q.y - p.y) * b.y;
      if (long < short) [worst, short] = [i, long];
    });
    if (worst < 0) break;
    left = left.filter((_, i) => i !== worst);
  }
  // A spot is where the last side left before it meets the first one after it.
  const at = spots.map((_, i) => {
    const k = left.findIndex((b) => b.at >= i);
    return k < 0 ? 0 : k;
  });
  return { points, on: spot.map((i) => at[i]!) };
}

/** Does an outline cross itself, or as good as touch, or has it turned inside out? */
function pinched(points: readonly Spot[]): boolean {
  const n = points.length;
  if (
    points.reduce((sum, a, i) => sum + a.x * points[(i + 1) % n]!.y - a.y * points[(i + 1) % n]!.x, 0) < 0.002
  )
    return true;
  const off = (p: Spot, a: Spot, b: Spot) => {
    const [x, y] = [b.x - a.x, b.y - a.y];
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
    return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t);
  };
  const side = (a: Spot, b: Spot, p: Spot) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [points[i]!, points[(i + 1) % n]!];
    for (let k = i + 2; k < n; k++) {
      if (!i && k === n - 1) continue;
      const [c, d] = [points[k]!, points[(k + 1) % n]!];
      if (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) return true;
      if (Math.min(off(a, c, d), off(b, c, d), off(c, a, b), off(d, a, b)) < 0.004) return true;
    }
  }
  return false;
}

/** An outline cut into triangles that use every point of it, those on a straight side too: nothing opens along it. */
export function tiles(points: readonly Spot[]): [number, number, number][] {
  const faces = ShapeUtils.triangulateShape(
    points.map((p) => new Vector2(p.x, p.y)),
    [],
  ) as [number, number, number][];
  const used = new Set(faces.flat());
  points.forEach((p, i) => {
    if (used.has(i)) return;
    for (const [f, face] of faces.entries()) {
      const k = [0, 1, 2].findIndex((e) => {
        const [a, b] = [points[face[e]!]!, points[face[(e + 1) % 3]!]!];
        const [x, y] = [b.x - a.x, b.y - a.y];
        const l = Math.hypot(x, y) || 1;
        const along = ((p.x - a.x) * x + (p.y - a.y) * y) / l;
        return along > 0 && along < l && Math.abs((p.x - a.x) * y - (p.y - a.y) * x) / l < 1e-5;
      });
      if (k < 0) continue;
      const [a, b, c] = [face[k]!, face[(k + 1) % 3]!, face[(k + 2) % 3]!];
      faces.splice(f, 1, [a, i, c], [i, b, c]);
      used.add(i);
      break;
    }
  });
  return faces;
}

export class Chunk {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly col: number[] = [];
  readonly lamp: number[] = [];
  readonly turn: number[] = [];
  readonly idx: number[] = [];
  private readonly m = new Matrix4();
  private readonly tint = new Color();
  private lit: Lamp = LAMP.none;
  private moves: readonly [number, number, number, Turn] = [0, 0, 0, TURN.none];

  /**
   * `fine`: seen from close by, bevels and small things and all. `own`: the player sits in it, so it has seats and a
   * steering wheel.
   */
  constructor(
    readonly fine = true,
    readonly own = fine,
  ) {}

  get triangles(): number {
    return this.idx.length / 3;
  }

  // How the pieces that follow are put ---------------------------------------------------------------

  /** Pieces made in a frame of their own: moved, turned (about x, y, z, in that order) and made bigger. */
  at(move: P3, make: (b: this) => void, turn: P3 = [0, 0, 0], size: number | P3 = 1): this {
    const was = this.m.clone();
    const s = typeof size === 'number' ? ([size, size, size] as const) : size;
    const r = new Matrix4()
      .makeRotationZ(turn[2])
      .multiply(new Matrix4().makeRotationY(turn[1]))
      .multiply(new Matrix4().makeRotationX(turn[0]));
    this.m.multiply(r.setPosition(...move)).multiply(new Matrix4().makeScale(...s));
    make(this);
    this.m.copy(was);
    return this;
  }

  /** Only seen from close by. */
  near(make: (b: this) => void): this {
    if (this.fine) make(this);
    return this;
  }

  /** Only for whoever sits in it. */
  inside(make: (b: this) => void): this {
    if (this.own) make(this);
    return this;
  }

  lights(kind: Lamp, make: (b: this) => void): this {
    const was = this.lit;
    this.lit = kind;
    make(this);
    this.lit = was;
    return this;
  }

  /** Pieces that turn about `hub` when the vehicle is drawn in one (`TURN`). */
  turns(kind: Turn, hub: P3, make: (b: this) => void): this {
    const was = this.moves;
    this.moves = [...hub, kind];
    make(this);
    this.moves = was;
    return this;
  }

  // Corners and triangles ----------------------------------------------------------------------------

  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    const i = this.pos.length / 3;
    X.set(x, y, z).applyMatrix4(this.m);
    this.pos.push(X.x, X.y, X.z);
    // (Turned by the inverse transposed: a squashed ball's light is still right.)
    const e = this.m.elements;
    const [a, b, c] = [
      e[0]! ** 2 + e[1]! ** 2 + e[2]! ** 2,
      e[4]! ** 2 + e[5]! ** 2 + e[6]! ** 2,
      e[8]! ** 2 + e[9]! ** 2 + e[10]! ** 2,
    ];
    N.set(nx / a, ny / b, nz / c).transformDirection(this.m);
    this.nrm.push(N.x, N.y, N.z);
    this.col.push(this.tint.r, this.tint.g, this.tint.b);
    this.lamp.push(this.lit);
    this.turn.push(...this.moves);
    return i;
  }

  /** A triangle, its corners in whichever order shows its outside: the side their normals are on. */
  private tri(a: number, b: number, c: number): void {
    const { pos: p, nrm: n } = this;
    X.set(p[b * 3]! - p[a * 3]!, p[b * 3 + 1]! - p[a * 3 + 1]!, p[b * 3 + 2]! - p[a * 3 + 2]!);
    Y.set(p[c * 3]! - p[a * 3]!, p[c * 3 + 1]! - p[a * 3 + 1]!, p[c * 3 + 2]! - p[a * 3 + 2]!);
    X.cross(Y);
    if (X.lengthSq() < 1e-16) return;
    Z.set(0, 0, 0);
    for (const i of [a, b, c]) Z.add(N.set(n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!));
    if (X.dot(Z) >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  private quad(a: number, b: number, c: number, d: number): void {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  // Pieces -------------------------------------------------------------------------------------------

  /**
   * A solid with six sides from its eight corners (x, y, z from low to high in that order: corner 1 is the one at the
   * front, 2 the one on top, 4 the one on the right), its edges as round as `r`.
   */
  hexa(corners: readonly P3[], color: Color | string, r = 0.06): this {
    this.tint.set(color);
    const c = corners.map((p) => new Vector3(...p));
    const mid = c.reduce((s, p) => s.add(p), new Vector3()).divideScalar(8);
    // (planes[axis][side])
    const planes = BITS.map((bit, axis) =>
      [0, bit].map((side): Plane => {
        const [u, v] = [BITS[(axis + 1) % 3]!, BITS[(axis + 2) % 3]!];
        const at = [side, side | u, side | u | v, side | v].map((i) => c[i]!);
        const n = new Vector3()
          .subVectors(at[2]!, at[0]!)
          .cross(new Vector3().subVectors(at[3]!, at[1]!))
          .normalize();
        const on = at.reduce((s, p) => s.add(p), new Vector3()).divideScalar(4);
        if (n.dot(new Vector3().subVectors(on, mid)) < 0) n.negate();
        return [n.x, n.y, n.z, n.dot(on)];
      }),
    );
    const thin = Math.min(
      ...BITS.map((bit) =>
        Math.min(
          ...[0, 1, 2, 3].map((k) => {
            const i = [...Array(8).keys()].filter((j) => !(j & bit))[k]!;
            return c[i]!.distanceTo(c[i | bit]!);
          }),
        ),
      ),
    );
    // (Too fine a bevel is only triangles: sooner so on one of many than on the player's own.)
    const soft = Math.min(r, thin * 0.42);
    const round = this.fine && soft > (this.own ? 0.024 : 0.05) ? soft : 0;
    const v: number[][] = [];
    const p = new Vector3();
    for (let i = 0; i < 8; i++)
      v.push(
        BITS.map((_, axis) => {
          const sides = BITS.map((bit, a): Plane => {
            const f = planes[a]![i & bit ? 1 : 0]!;
            return a === axis ? f : [f[0], f[1], f[2], f[3] - round];
          });
          meet(sides[0]!, sides[1]!, sides[2]!, p);
          const f = sides[axis]!;
          return this.put(p.x, p.y, p.z, f[0], f[1], f[2]);
        }),
      );
    BITS.forEach((_, axis) => {
      const [u, w] = [BITS[(axis + 1) % 3]!, BITS[(axis + 2) % 3]!];
      for (const s of [0, BITS[axis]!])
        this.quad(v[s]![axis]!, v[s | u]![axis]!, v[s | u | w]![axis]!, v[s | w]![axis]!);
    });
    if (!round) return this;
    BITS.forEach((bit, along) => {
      const [f, g] = [(along + 1) % 3, (along + 2) % 3];
      for (let i = 0; i < 8; i++)
        if (!(i & bit)) this.quad(v[i]![f]!, v[i | bit]![f]!, v[i | bit]![g]!, v[i]![g]!);
    });
    for (const [a, b, d] of v) this.tri(a!, b!, d!);
    return this;
  }

  /**
   * A block from one corner to the other. `taper`: its top drawn in at the back, at the front and on each side (m);
   * `r`: how round.
   */
  block(
    a: P3,
    b: P3,
    color: Color | string,
    r = 0.06,
    taper: readonly [number, number, number] = [0, 0, 0],
  ): this {
    const [back, front, side] = taper;
    return this.hexa(
      [...Array(8).keys()].map((i): P3 => {
        const up = i & 2;
        const z = i & 4 ? b[2] - (up ? side : 0) : a[2] + (up ? side : 0);
        return [i & 1 ? b[0] - (up ? front : 0) : a[0] + (up ? back : 0), up ? b[1] : a[1], z];
      }),
      color,
      r,
    );
  }

  /** A flat little block without round edges: 12 triangles. */
  slab(a: P3, b: P3, color: Color | string): this {
    return this.block(a, b, color, 0);
  }

  /** A thin one on a side of it (`s`: 1 right, -1 left), `out` proud of a face `z` metres out and `into` it. */
  plate(
    s: number,
    z: number,
    into: number,
    out: number,
    a: readonly [number, number],
    b: readonly [number, number],
    color: Color | string,
  ): this {
    const [n, f] = s > 0 ? [z - into, z + out] : [-z - out, -z + into];
    return this.slab([a[0], a[1], n], [b[0], b[1], f], color);
  }

  /**
   * A slice as thick as `half` to both sides of the middle, its outline seen from the right (x, y). `narrow` draws its
   * sides in towards the top: metres for each metre up from `from`.
   */
  slice(
    outline: readonly Corner[],
    half: number,
    color: Color | string,
    r = 0.08,
    narrow: { from: number; by: number } = { from: 0, by: 0 },
    z = 0,
  ): this {
    this.tint.set(color);
    // (A corner that isn't one is only triangles, unless the sides start to lean in there.)
    outline = outline.filter((o, i) => {
      const [a, b] = [outline.at(i - 1)!, outline[(i + 1) % outline.length]!];
      const bend = (o[0] - a[0]) * (b[1] - o[1]) - (o[1] - a[1]) * (b[0] - o[0]);
      const leans = narrow.by && Math.min(a[1], b[1]) < narrow.from && Math.max(a[1], b[1]) > narrow.from;
      return Math.abs(bend) > 1e-6 || leans;
    });
    const n = outline.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [outline[i]!, outline[(i + 1) % n]!];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area > 0 ? outline : [...outline].reverse();
    // Each corner is one point, or two with the light of the straights they end.
    const ring: { x: number; y: number; nx: number; ny: number }[] = [];
    const side = (i: number) => {
      const [a, b] = [pts[(i + n) % n]!, pts[(i + 1) % n]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return { x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l, l };
    };
    for (let i = 0; i < n; i++) {
      const [px, py, round = 0.09] = pts[i]!;
      const [u, v] = [side((i - 1 + n) % n), side(i)];
      const bend = u.x * v.x + u.y * v.y;
      if (bend > 0.93 || !round || !this.fine) {
        const soft = bend > 0.6;
        const [x, y] = [u.y + v.y, -(u.x + v.x)];
        const l = Math.hypot(x, y) || 1;
        if (soft) ring.push({ x: px, y: py, nx: x / l, ny: y / l });
        else {
          ring.push({ x: px, y: py, nx: u.y, ny: -u.x });
          ring.push({ x: px, y: py, nx: v.y, ny: -v.x });
        }
        continue;
      }
      const k = Math.min(round, u.l * 0.45, v.l * 0.45);
      ring.push({ x: px - u.x * k, y: py - u.y * k, nx: u.y, ny: -u.x });
      ring.push({ x: px + v.x * k, y: py + v.y * k, nx: v.y, ny: -v.x });
    }
    const m = ring.length;
    let bevel = this.fine ? r : 0;
    // The caps' own outline, drawn in by the bevel; `on` says which of its points each of the ring's is. (Where it is
    // a thin one, only by as much as there is.)
    let { points: inner, on } = drawnIn(ring, bevel);
    for (let k = 0; bevel && k < 8 && pinched(inner); k++)
      ({ points: inner, on } = drawnIn(ring, (bevel *= 0.75)));
    const wide = (y: number) => half - Math.max(0, y - narrow.from) * narrow.by;
    const faces = tiles(inner);
    const rims: number[][] = [];
    for (const s of [1, -1]) {
      const cap = inner.map((p) => this.put(p.x, p.y, z + s * wide(p.y), 0, narrow.by, s));
      for (const [a, b, c] of faces) this.tri(cap[a]!, cap[b]!, cap[c]!);
      const rim = ring.map((p) => this.put(p.x, p.y, z + s * (wide(p.y) - bevel), p.nx, p.ny, 0));
      if (bevel)
        for (let i = 0; i < m; i++) {
          const j = (i + 1) % m;
          this.quad(cap[on[i]!]!, cap[on[j]!]!, rim[j]!, rim[i]!);
        }
      rims.push(rim);
    }
    const [p, q] = rims as [number[], number[]];
    for (let i = 0; i < m; i++) this.quad(p[i]!, p[(i + 1) % m]!, q[(i + 1) % m]!, q[i]!);
    return this;
  }

  /**
   * A piece turned on a lathe about the z axis (`at` puts it elsewhere): its outline as [how far out, how far along],
   * from one end of the axis to the other, or `loop`: a ring that never touches it.
   */
  lathe(
    outline: readonly (readonly [number, number])[],
    sides: number,
    color: Color | string,
    loop = false,
  ): this {
    this.tint.set(color);
    const n = this.fine ? sides : Math.max(5, Math.ceil(sides * 0.6));
    const long = loop ? outline.length : outline.length - 1;
    const slope = (k: number): readonly [number, number] => {
      const [a, b] = [outline[k % outline.length]!, outline[(k + 1) % outline.length]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    };
    // (Its light runs on over a gentle bend and breaks at a sharp one.)
    const light = (k: number, end: 0 | 1): readonly [number, number] => {
      const own = slope(k);
      const next = end ? k + 1 : k - 1;
      if (!loop && (next < 0 || next >= long)) return own;
      const o = slope((next + long) % long);
      if (own[0] * o[0] + own[1] * o[1] < 0.55) return own;
      const l = Math.hypot(own[0] + o[0], own[1] + o[1]);
      return [(own[0] + o[0]) / l, (own[1] + o[1]) / l];
    };
    for (let k = 0; k < long; k++) {
      const [a, b] = [outline[k]!, outline[(k + 1) % outline.length]!];
      const [la, lb] = [light(k, 0), light(k, 1)];
      const ring = (p: readonly [number, number], l: readonly [number, number]) =>
        [...Array(n).keys()].map((i) => {
          const t = (i / n) * Math.PI * 2;
          const [c, s] = [Math.cos(t), Math.sin(t)];
          return this.put(c * p[0], s * p[0], p[1], c * l[0] || 1e-9, s * l[0], l[1]);
        });
      const tip = (p: readonly [number, number], l: readonly [number, number]) =>
        this.put(0, 0, p[1], 0, 0, Math.sign(l[1]) || 1);
      if (a[0] < 1e-6) {
        const t = tip(a, la);
        const r = ring(b, lb);
        for (let i = 0; i < n; i++) this.tri(t, r[i]!, r[(i + 1) % n]!);
      } else if (b[0] < 1e-6) {
        const r = ring(a, la);
        const t = tip(b, lb);
        for (let i = 0; i < n; i++) this.tri(t, r[i]!, r[(i + 1) % n]!);
      } else {
        const [r, q] = [ring(a, la), ring(b, lb)];
        for (let i = 0; i < n; i++) this.quad(r[i]!, r[(i + 1) % n]!, q[(i + 1) % n]!, q[i]!);
      }
    }
    return this;
  }

  /** A ball, or an egg: how far it reaches each way from its middle. */
  ball(at: P3, r: number | P3, color: Color | string, sides = 9, rings = 6): this {
    const n = this.fine ? rings : Math.max(3, Math.ceil(rings * 0.6));
    const size = typeof r === 'number' ? ([r, r, r] as const) : r;
    return this.at(
      at,
      (b) =>
        b.lathe(
          [...Array(n + 1).keys()].map((k) => {
            const t = (k / n) * Math.PI;
            return [k && k < n ? Math.sin(t) : 0, -Math.cos(t)] as const;
          }),
          sides,
          color,
        ),
      [Math.PI / 2, 0, 0],
      [size[0], size[2], size[1]],
    );
  }

  /** A rod from one place to another. */
  rod(a: P3, b: P3, r: number, color: Color | string, sides = 6, tip = r): this {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const l = d.length();
    const yaw = Math.atan2(d.x, d.z);
    const pitch = -Math.asin(Math.max(-1, Math.min(1, d.y / l)));
    const was = this.m.clone();
    this.m
      .multiply(new Matrix4().makeRotationY(yaw).setPosition(...a))
      .multiply(new Matrix4().makeRotationX(pitch));
    this.lathe(
      [
        [0, 0],
        [r, 0],
        [tip, l],
        [0, l],
      ],
      sides,
      color,
    );
    this.m.copy(was);
    return this;
  }

  /**
   * A skin over ribs of as many points each, a colour to every strip between two points of a rib: a boat's hull,
   * inside and out. Its ends are closed.
   */
  loft(ribs: readonly (readonly P3[])[], colours: readonly (Color | string)[]): this {
    const n = ribs[0]!.length;
    const face = (k: number, i: number) => {
      const j = (i + 1) % n;
      const [a, b, c, d] = [ribs[k]![i]!, ribs[k + 1]![i]!, ribs[k + 1]![j]!, ribs[k]![j]!];
      return new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])
        .cross(new Vector3(d[0] - b[0], d[1] - b[1], d[2] - b[2]))
        .normalize();
    };
    // (Which way round the ribs go decides which side is out.)
    const flat = (k: number) => ribs[k]!.map((p) => new Vector2(p[2], p[1]));
    const wide = Math.floor(ribs.length / 2);
    const way = ShapeUtils.area(flat(wide)) > 0 ? 1 : -1;
    const spans = ribs.length - 1;
    for (let i = 0; i < n; i++) {
      this.tint.set(colours[i % colours.length]!);
      const lights = [...Array(spans).keys()].map((k) =>
        face(k, i).multiplyScalar(way * Math.sign(ribs[1]![0]![0] - ribs[0]![0]![0])),
      );
      const rows = ribs.map((rib, k) => {
        const l = new Vector3();
        if (k > 0) l.add(lights[k - 1]!);
        if (k < spans) l.add(lights[k]!);
        l.normalize();
        return [i, (i + 1) % n].map((q) => this.put(...rib[q]!, l.x, l.y, l.z));
      });
      for (let k = 0; k < spans; k++)
        this.quad(rows[k]![0]!, rows[k + 1]![0]!, rows[k + 1]![1]!, rows[k]![1]!);
    }
    this.tint.set(colours[0]!);
    const ahead = Math.sign(ribs[spans]![0]![0] - ribs[0]![0]![0]);
    for (const [k, s] of [
      [0, -ahead],
      [spans, ahead],
    ] as const) {
      const cap = ribs[k]!.map((p) => this.put(...p, s, 0, 0));
      for (const [a, b, c] of ShapeUtils.triangulateShape(flat(k), []))
        this.tri(cap[a!]!, cap[b!]!, cap[c!]!);
    }
    return this;
  }

  /** Another's pieces as well. */
  with(o: Chunk): this {
    const from = this.pos.length / 3;
    for (const k of ['pos', 'nrm', 'col', 'lamp', 'turn'] as const) for (const v of o[k]) this[k].push(v);
    for (const i of o.idx) this.idx.push(i + from);
    return this;
  }

  /** `whole`: with what turns on it, for a vehicle drawn in one piece. */
  build(whole = false): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, from: number[], size: number) =>
      g.setAttribute(name, new BufferAttribute(Float32Array.from(from), size));
    set('position', this.pos, 3);
    set('normal', this.nrm, 3);
    set('color', this.col, 3);
    if (this.lamp.some((v) => v)) set('aLamp', this.lamp, 1);
    if (whole) set('aTurn', this.turn, 4);
    g.setIndex(new BufferAttribute(Uint16Array.from(this.idx), 1));
    g.computeBoundingSphere();
    return g;
  }
}

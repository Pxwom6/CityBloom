import { BufferAttribute, BufferGeometry } from 'three';
import type { GroundHole } from '../../client/drawnGround';
import type { FindId } from '../../data/dig';
import { cellsOf, floorAt, type Cell } from './pit';

/** A place of a lot: its middle, how high it stands, and how it is turned about the y axis. */
export interface Seat {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** From a lot's own metres to the city's, and back. */
export const toCity = (at: Seat, u: number, v: number): { x: number; z: number } => {
  const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)];
  return { x: at.x + u * c + v * s, z: at.z - u * s + v * c };
};
export const toLot = (at: Seat, x: number, z: number): { x: number; z: number } => {
  const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)];
  const [dx, dz] = [x - at.x, z - at.z];
  return { x: dx * c - dz * s, z: dx * s + dz * c };
};

type Corner = readonly [number, number];
const boxOf = (corners: readonly Corner[]) => ({
  minX: Math.min(...corners.map((p) => p[0])),
  maxX: Math.max(...corners.map((p) => p[0])),
  minZ: Math.min(...corners.map((p) => p[1])),
  maxZ: Math.max(...corners.map((p) => p[1])),
});

/** The hole a pit makes in the lawn: whatever is laid on the ground there lies on the pit's floor (`DrawnGround`). */
export class Hole implements GroundHole {
  /** Its rectangles' corners in the city, each in a round. */
  readonly quads: readonly (readonly Corner[])[];
  readonly box: { minX: number; maxX: number; minZ: number; maxZ: number };

  constructor(
    readonly at: Seat,
    readonly state: number,
    readonly find?: FindId,
  ) {
    const corner = (u: number, v: number): Corner => {
      const p = toCity(at, u, v);
      return [p.x, p.z];
    };
    this.quads = cellsOf(state, find).map((c: Cell) => [
      corner(c.x0, c.z0),
      corner(c.x1, c.z0),
      corner(c.x1, c.z1),
      corner(c.x0, c.z1),
    ]);
    this.box = boxOf(this.quads.flat());
  }

  under(x: number, z: number): number | null {
    const { box } = this;
    if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) return null;
    const p = toLot(this.at, x, z);
    const y = floorAt(this.state, p.x, p.z, this.find);
    return y === null ? null : this.at.y + y - 0.03;
  }
}

/** Numbers a corner of the lawn is made of: place, colour, the way it looks. */
const N = 9;
type Vertex = number[];

/**
 * The lawn with holes cut in it: every triangle that reaches into one is cut along its edges and what lies inside left
 * out. The rest stays as it was, to the bit; a chunk no hole reaches is given back untouched.
 */
export function cutLawn(geo: BufferGeometry, holes: readonly Hole[]): BufferGeometry {
  const index = geo.getIndex()!;
  const names = ['position', 'color', 'normal'] as const;
  const from = names.map((n) => geo.getAttribute(n) as BufferAttribute);
  const [pos] = from as [BufferAttribute, ...BufferAttribute[]];
  const near = holes.filter(({ box }) => {
    geo.computeBoundingBox();
    const b = geo.boundingBox!;
    return b.min.x < box.maxX && b.max.x > box.minX && b.min.z < box.maxZ && b.max.z > box.minZ;
  });
  if (!near.length) return geo;
  const kept: number[] = [];
  const more: Vertex[] = [];
  const count = pos.count;
  const read = (i: number): Vertex => from.flatMap((a) => [a.getX(i), a.getY(i), a.getZ(i)]);
  for (let t = 0; t < index.count; t += 3) {
    const ids = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    const box = boxOf(ids.map((i) => [pos.getX(i), pos.getZ(i)]));
    const quads = near
      .filter(
        (h) =>
          h.box.minX < box.maxX && h.box.maxX > box.minX && h.box.minZ < box.maxZ && h.box.maxZ > box.minZ,
      )
      .flatMap((h) => h.quads);
    let pieces: Vertex[][] = [ids.map(read)];
    let cut = false;
    for (const quad of quads) {
      const next: Vertex[][] = [];
      for (const piece of pieces) {
        const outside = without(piece, quad);
        if (outside) cut = true;
        next.push(...(outside ?? [piece]));
      }
      pieces = next;
    }
    if (!cut) {
      kept.push(...ids);
      continue;
    }
    for (const piece of pieces)
      for (let k = 1; k + 1 < piece.length; k++)
        for (const v of [piece[0]!, piece[k]!, piece[k + 1]!]) {
          kept.push(count + more.length);
          more.push(v);
        }
  }
  const out = new BufferGeometry();
  names.forEach((name, a) => {
    const array = new Float32Array((count + more.length) * 3);
    array.set(from[a]!.array as Float32Array);
    more.forEach((v, k) => array.set(v.slice(a * 3, a * 3 + 3), (count + k) * 3));
    out.setAttribute(name, new BufferAttribute(array, 3));
  });
  out.setIndex(kept);
  out.computeBoundingSphere();
  out.computeBoundingBox();
  geo.dispose();
  return out;
}

/** A flat piece without what lies in a four-cornered hole: what is left of it, or null where they don't touch. */
function without(piece: Vertex[], quad: readonly Corner[]): Vertex[][] | null {
  const turn = area(quad) > 0 ? 1 : -1;
  const out: Vertex[][] = [];
  let rest = piece;
  for (let k = 0; k < 4; k++) {
    const [a, b] = [quad[k]!, quad[(k + 1) % 4]!];
    // (Above nought: on the hole's own side of this edge.)
    const side = (v: Vertex) => turn * ((b[0] - a[0]) * (v[2]! - a[1]) - (b[1] - a[1]) * (v[0]! - a[0]));
    const [beyond, within] = split(rest, side);
    if (beyond.length > 2) out.push(beyond);
    if (within.length < 3) return null;
    rest = within;
  }
  return out;
}

const area = (q: readonly Corner[]): number =>
  q.reduce((sum, p, k) => {
    const n = q[(k + 1) % q.length]!;
    return sum + p[0] * n[1] - n[0] * p[1];
  }, 0);

/** A piece in two along a line: what lies beyond it (below nought) and what doesn't. */
function split(piece: Vertex[], side: (v: Vertex) => number): [Vertex[], Vertex[]] {
  const [beyond, within]: [Vertex[], Vertex[]] = [[], []];
  const TOUCH = 1e-5;
  piece.forEach((v, k) => {
    const w = piece[(k + 1) % piece.length]!;
    const [a, b] = [side(v), side(w)];
    if (a <= TOUCH) beyond.push(v);
    if (a >= -TOUCH) within.push(v);
    if ((a > TOUCH && b < -TOUCH) || (a < -TOUCH && b > TOUCH)) {
      const t = a / (a - b);
      const mid = Array.from({ length: N }, (_, i) => v[i]! + (w[i]! - v[i]!) * t);
      beyond.push(mid);
      within.push(mid);
    }
  });
  // (A piece that only touches the line lies on one side of it.)
  if (!piece.some((v) => side(v) < -TOUCH)) beyond.length = 0;
  if (!piece.some((v) => side(v) > TOUCH)) within.length = 0;
  return [beyond, within];
}

import { hypot } from './maths';
import type { GlbFile, GlbPart } from './glb';
import { GROUND_FLOOR, GROUND_ROLES, type Role } from './roles';

/** What the check and the conversion both ask of a model's parts: their boxes, their ground, which way their faces look. */

/** Lower case, trimmed, without the numeric suffixes exporters add to repeated names. */
export function normaliseName(s: string | undefined): string {
  return (s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s.:_-]*\d+$/, '')
    .replace(/\s+/g, '_');
}

export interface Box3 {
  min: [number, number, number];
  max: [number, number, number];
}

export function emptyBox(): Box3 {
  return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
}

export function growBox(b: Box3, tris: Float32Array): Box3 {
  for (let i = 0; i < tris.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const v = tris[i + k]!;
      if (v < b.min[k]!) b.min[k] = v;
      if (v > b.max[k]!) b.max[k] = v;
    }
  return b;
}

export function boxOf(parts: GlbPart[]): Box3 {
  const b = emptyBox();
  for (const p of parts) growBox(b, p.tris);
  return b;
}

/** Does a part lie flat on the ground (a lawn, a path, a car park, a pond)? */
export function onGround(p: GlbPart, b: Box3 = growBox(emptyBox(), p.tris)): boolean {
  return GROUND_ROLES.includes(p.material as Role) && b.max[1] < 0.35 && b.max[1] - b.min[1] < 0.3;
}

/**
 * Ground lying deeper than this (m) is in a pit the model digs (a war building's dry dock or
 * basement ramp, which the lot base leaves open), not ground laid a little low.
 */
export const PIT = 0.05;

/**
 * How far a model's own ground must be lifted to lie clear of the game's lot base: the top of its
 * lowest ground part up to `GROUND_FLOOR` (0 when it is there already). Ground in a pit (the water
 * in a dry dock) stays where it is.
 */
export function groundLift(parts: GlbPart[]): number {
  let lowest = Infinity;
  for (const p of parts) {
    const b = growBox(emptyBox(), p.tris);
    if (onGround(p, b) && b.max[1] >= -PIT) lowest = Math.min(lowest, b.max[1]);
  }
  return lowest < GROUND_FLOOR - 0.001 ? GROUND_FLOOR - lowest : 0;
}

/** A table of whole numbers by whole-number keys, thrown away after a part: far cheaper than one of strings. */
function table(entries: number): Int32Array {
  let size = 16;
  while (size < entries * 2) size *= 2;
  return new Int32Array(size).fill(-1);
}

/** The edges of a part's faces: corners that meet to the millimetre are one corner. */
interface Edges {
  /** How many faces run along each edge, and the first two of them. */
  count: Int32Array;
  first: Int32Array;
  second: Int32Array;
  edges: number;
  /** The edge from each corner of each face to the next (three a face), and whether it runs the edge's own way. */
  edge: Int32Array;
  way: Uint8Array;
}

function edgesOf(tris: Float32Array): Edges {
  const n = tris.length / 3;
  // Millimetres, a hair below zero kept apart from zero, as `toFixed(3)` writes them.
  const mm = new Int32Array(tris.length);
  for (let i = 0; i < tris.length; i++) {
    const v = tris[i]!;
    mm[i] = v < 0 ? -Math.floor(-v * 1000 + 0.5) - 1 : Math.floor(v * 1000 + 0.5);
  }
  const corner = new Int32Array(n);
  const at = table(n);
  const mask = at.length - 1;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [mm[i * 3]!, mm[i * 3 + 1]!, mm[i * 3 + 2]!];
    let h = Math.imul(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791), 0x9e3779b1);
    h = (h ^ (h >>> 15)) & mask;
    for (;;) {
      const o = at[h]!;
      if (o < 0) {
        at[h] = i;
        corner[i] = i;
        break;
      }
      if (mm[o * 3] === x && mm[o * 3 + 1] === y && mm[o * 3 + 2] === z) {
        corner[i] = o;
        break;
      }
      h = (h + 1) & mask;
    }
  }
  const out: Edges = {
    count: new Int32Array(n),
    first: new Int32Array(n),
    second: new Int32Array(n),
    edges: 0,
    edge: new Int32Array(n),
    way: new Uint8Array(n),
  };
  const lo = new Int32Array(n);
  const hi = new Int32Array(n);
  at.fill(-1);
  for (let i = 0; i < n; i++) {
    const face = (i / 3) | 0;
    const a = corner[i]!;
    const b = corner[i % 3 === 2 ? i - 2 : i + 1]!;
    const [p, q] = a < b ? [a, b] : [b, a];
    let h = Math.imul(Math.imul(p, 73856093) ^ Math.imul(q, 19349663), 0x9e3779b1);
    h = (h ^ (h >>> 15)) & mask;
    let e: number;
    for (;;) {
      e = at[h]!;
      if (e < 0) {
        e = at[h] = out.edges++;
        lo[e] = p;
        hi[e] = q;
        break;
      }
      if (lo[e] === p && hi[e] === q) break;
      h = (h + 1) & mask;
    }
    const k = out.count[e]!++;
    if (k === 0) out.first[e] = face;
    else if (k === 1) out.second[e] = face;
    out.edge[i] = e;
    out.way[i] = a < b ? 1 : 0;
  }
  return out;
}

/** The way face `t` runs edge `e`. */
function wayOf(m: Edges, t: number, e: number): boolean {
  for (let k = t * 3; k < t * 3 + 3; k++) if (m.edge[k] === e) return m.way[k] === 1;
  return false;
}

/** The faces marked turned round (a copy), or the triangles as they were when none is. */
function turnedRound(
  tris: Float32Array,
  turn: (t: number) => boolean,
): { tris: Float32Array; turned: number } {
  let out: Float32Array | null = null;
  let turned = 0;
  for (let t = 0; t < tris.length / 9; t++) {
    if (!turn(t)) continue;
    turned++;
    out ??= new Float32Array(tris);
    for (let k = 0; k < 3; k++) {
      out[t * 9 + 3 + k] = tris[t * 9 + 6 + k]!;
      out[t * 9 + 6 + k] = tris[t * 9 + 3 + k]!;
    }
  }
  return { tris: out ?? tris, turned };
}

/**
 * A closed part's faces turned to agree with their neighbours and look out. A modelling tool can
 * wind the inside of a ring the wrong way (a parapet round an L-shaped roof, made as one outline
 * with a hole), and the game draws one side of a triangle, so those faces vanish and the far side
 * of the ring shows as a thin rim with the roof behind it. Each piece is walked from one face,
 * every neighbour turned to run their shared edge the other way, then the piece turned whole if
 * it encloses less than nothing. Returns the triangles (a copy when any turned), how many turned, and
 * whether the part is a closed surface at all: one that isn't, or whose faces agree already, is left as it is.
 */
export function orientFaces(tris: Float32Array): { tris: Float32Array; turned: number; closed: boolean } {
  const n = tris.length / 9;
  const m = edgesOf(tris);
  // Only a closed surface (every edge in two faces) has an inside and an outside.
  for (let e = 0; e < m.edges; e++) if (m.count[e] !== 2) return { tris, turned: 0, closed: false };
  let disagree = false;
  for (let e = 0; e < m.edges && !disagree; e++)
    disagree = wayOf(m, m.first[e]!, e) === wayOf(m, m.second[e]!, e);
  if (!disagree) return { tris, turned: 0, closed: m.edges > 0 };
  const flip = new Int8Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (flip[s]! >= 0) continue;
    const piece: number[] = [];
    flip[s] = 0;
    const queue = [s];
    while (queue.length) {
      const t = queue.pop()!;
      piece.push(t);
      for (let k = t * 3; k < t * 3 + 3; k++) {
        const e = m.edge[k]!;
        const fwd = m.way[k] === 1;
        const o = m.first[e] !== t ? m.first[e]! : m.second[e]!;
        if (o === t || flip[o]! >= 0) continue;
        // Turned or not, the neighbour runs the edge the other way from this face.
        flip[o] = wayOf(m, o, e) === (fwd !== (flip[t] === 1)) ? 1 : 0;
        queue.push(o);
      }
    }
    // Six times the volume it encloses, as wound: negative when it is inside out.
    let vol = 0;
    for (const t of piece) {
      const i = t * 9;
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(tris.subarray(i, i + 9));
      const det =
        ax! * (by! * cz! - bz! * cy!) - ay! * (bx! * cz! - bz! * cx!) + az! * (bx! * cy! - by! * cx!);
      vol += flip[t] === 1 ? -det : det;
    }
    if (vol < 0) for (const t of piece) flip[t] = flip[t] === 1 ? 0 : 1;
  }
  return { ...turnedRound(tris, (t) => flip[t] === 1), closed: true };
}

/**
 * An open part's faces turned to agree with their neighbours (war models, phase 5): `orientFaces`
 * leaves a part that isn't a closed surface alone, but a tyre stack open at the bottom with one side
 * wound the other way still shows a hole where that side should be. Each piece joined by edges two
 * faces share is walked as `orientFaces` walks a closed one; where its faces disagree, the side with
 * less area is turned round (one face of a drum, a rim's sliver). Pieces that agree are left alone.
 */
export function orientOpen(tris: Float32Array): { tris: Float32Array; turned: number } {
  const n = tris.length / 9;
  const m = edgesOf(tris);
  const area = (t: number) => {
    const i = t * 9;
    const ux = tris[i + 3]! - tris[i]!;
    const uy = tris[i + 4]! - tris[i + 1]!;
    const uz = tris[i + 5]! - tris[i + 2]!;
    const vx = tris[i + 6]! - tris[i]!;
    const vy = tris[i + 7]! - tris[i + 1]!;
    const vz = tris[i + 8]! - tris[i + 2]!;
    return hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  };
  const flip = new Int8Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (flip[s]! >= 0) continue;
    const piece: number[] = [];
    flip[s] = 0;
    const queue = [s];
    while (queue.length) {
      const t = queue.pop()!;
      piece.push(t);
      for (let k = t * 3; k < t * 3 + 3; k++) {
        const e = m.edge[k]!;
        const fwd = m.way[k] === 1;
        // Only through an edge two faces share: three or more meet where pieces cross.
        if (m.count[e] !== 2) continue;
        const o = m.first[e] === t ? m.second[e]! : m.first[e]!;
        if (flip[o]! >= 0) continue;
        flip[o] = wayOf(m, o, e) === (fwd !== (flip[t] === 1)) ? 1 : 0;
        queue.push(o);
      }
    }
    let one = 0;
    let other = 0;
    for (const t of piece) {
      if (flip[t] === 1) one += area(t);
      else other += area(t);
    }
    // The faces walked from the first agree with it: keep whichever side has more area.
    if (one > other) for (const t of piece) flip[t] = flip[t] === 1 ? 0 : 1;
  }
  // Slivers (a panel's edge pinched to nothing) show either way.
  return turnedRound(tris, (t) => flip[t] === 1 && area(t) >= 1e-3);
}

/** Is this part (or a group above it) called `name`? */
export function under(p: GlbPart, name: string): boolean {
  return p.name === name || p.path.includes(name);
}

/** The groups named `name`: each as the parts at or below one node of that name. */
export function groupsNamed(file: GlbFile, name: string): GlbPart[][] {
  const byNode = new Map<number, GlbPart[]>();
  for (const p of file.parts) {
    // The outermost node of that name above the part (or the part's own node).
    let found = -1;
    for (let n = p.node; n >= 0; n = file.nodes[n]!.parent) if (file.nodes[n]!.name === name) found = n;
    if (found < 0) continue;
    let list = byNode.get(found);
    if (!list) byNode.set(found, (list = []));
    list.push(p);
  }
  return [...byNode.values()];
}

import { BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, type InstancedMesh } from 'three';

/** Convert to non-indexed and paint every vertex one colour. */
export function painted(geo: BufferGeometry, color: Color | string): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = typeof color === 'string' ? new Color(color) : color;
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  return g;
}

/** Merge non-indexed geometries that share position/normal/color (and optionally other) attributes. */
export function mergeGeometries(list: BufferGeometry[]): BufferGeometry {
  const names = Object.keys(list[0]!.attributes);
  let count = 0;
  for (const g of list) count += g.getAttribute('position').count;
  const out = new BufferGeometry();
  for (const name of names) {
    const size = list[0]!.getAttribute(name).itemSize;
    const arr = new Float32Array(count * size);
    let off = 0;
    for (const g of list) {
      const a = g.getAttribute(name);
      arr.set(a.array as Float32Array, off);
      off += a.count * size;
    }
    out.setAttribute(name, new BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/**
 * Flag the numbers from `from` up to `to` of an attribute for upload, with whatever of it is still waiting to
 * go (a mesh out of sight for a few frames sends nothing).
 */
export function sendRange(a: BufferAttribute, from: number, to: number): void {
  if (to <= from) return;
  const waiting = a.updateRanges[0];
  if (waiting) {
    const end = Math.max(waiting.start + waiting.count, to);
    waiting.start = Math.min(waiting.start, from);
    waiting.count = end - waiting.start;
  } else a.addUpdateRange(from, to - from);
  a.needsUpdate = true;
}

/**
 * An attribute written afresh every frame. Places are sent as they are written, since whoever moves is
 * somewhere else each time; colours only where they came out different, which is hardly ever: on a phone the
 * sending is most of what a small crowd costs.
 */
export class Sent {
  private from = Infinity;
  private to = 0;
  private readonly a: Float32Array;
  constructor(readonly attribute: BufferAttribute) {
    this.a = attribute.array as Float32Array;
  }
  /** Matrix `i`: something at a place, turned `yaw` about the upright, its nose lifted by `pitch` and leaning by `roll`. */
  place(
    i: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch = 0,
    roll = 0,
    long = 1,
    tall = long,
    wide = long,
  ): void {
    const { a } = this;
    const k = i * 16;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = pitch ? Math.cos(pitch) : 1;
    const sp = pitch ? Math.sin(pitch) : 0;
    const cr = roll ? Math.cos(roll) : 1;
    const sr = roll ? Math.sin(roll) : 0;
    a[k] = cy * cp * long;
    a[k + 1] = sp * long;
    a[k + 2] = -sy * cp * long;
    a[k + 4] = (sy * sr - cy * sp * cr) * tall;
    a[k + 5] = cp * cr * tall;
    a[k + 6] = (cy * sr + sy * sp * cr) * tall;
    a[k + 8] = (sy * cr + cy * sp * sr) * wide;
    a[k + 9] = -cp * sr * wide;
    a[k + 10] = (cy * cr - sy * sp * sr) * wide;
    a[k + 12] = x;
    a[k + 13] = y;
    a[k + 14] = z;
    this.wrote(k, k + 15);
  }
  /** A colour, from number `k` on. */
  colour(k: number, c: Color): void {
    const { a } = this;
    const r = Math.fround(c.r);
    const g = Math.fround(c.g);
    const b = Math.fround(c.b);
    if (a[k] === r && a[k + 1] === g && a[k + 2] === b) return;
    a[k] = r;
    a[k + 1] = g;
    a[k + 2] = b;
    this.wrote(k, k + 3);
  }
  private wrote(from: number, to: number): void {
    if (from < this.from) this.from = from;
    if (to > this.to) this.to = to;
  }
  send(): void {
    sendRange(this.attribute, this.from, this.to);
    this.from = Infinity;
    this.to = 0;
  }
}

/**
 * Flag an instanced mesh's matrices (and colours) for upload, but only the instances in use.
 * three.js re-sends the whole buffer otherwise: for a 512-car mesh that is 32 KB every frame,
 * per mesh, even with nothing on screen, and the uploads were most of a frame's work in a big
 * city (phase 3 baseline).
 */
export function uploadInstances(mesh: InstancedMesh): void {
  const n = mesh.count;
  if (n <= 0) return;
  const m = mesh.instanceMatrix;
  m.clearUpdateRanges();
  m.addUpdateRange(0, n * 16);
  m.needsUpdate = true;
  const c = mesh.instanceColor;
  if (c) {
    c.clearUpdateRanges();
    c.addUpdateRange(0, n * 3);
    c.needsUpdate = true;
  }
}

/**
 * Its colours (one for each of them, white until told) are there from the start, not with the first `setColorAt`. A mesh
 * that throws a shadow and gets them later, in a frame that draws no shadows (a phone draws those every other frame), is
 * tied up without them by three.js for good: everybody near by in the street went about in black.
 */
export function withColours(mesh: InstancedMesh): InstancedMesh {
  const n = mesh.instanceMatrix.count;
  mesh.instanceColor ??= new InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  return mesh;
}

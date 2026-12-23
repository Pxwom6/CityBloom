import { BufferAttribute, BufferGeometry, Color, type InstancedMesh } from 'three';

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
 * The numbers of an attribute written afresh every frame, of which only those that came out different are sent
 * to the graphics card: the shirts of a crowd hardly ever change, nor does anything while the city is paused,
 * and on a phone the sending is most of what a small crowd costs.
 */
export class Sent {
  private from = Infinity;
  private to = 0;
  private readonly a: Float32Array;
  constructor(readonly attribute: BufferAttribute) {
    this.a = attribute.array as Float32Array;
  }
  /** Number `k`, as a 32-bit one. */
  put(k: number, v: number): void {
    const f = Math.fround(v);
    if (this.a[k] === f) return;
    this.a[k] = f;
    if (k < this.from) this.from = k;
    if (k >= this.to) this.to = k + 1;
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
    const k = i * 16;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = pitch ? Math.cos(pitch) : 1;
    const sp = pitch ? Math.sin(pitch) : 0;
    const cr = roll ? Math.cos(roll) : 1;
    const sr = roll ? Math.sin(roll) : 0;
    this.put(k, cy * cp * long);
    this.put(k + 1, sp * long);
    this.put(k + 2, -sy * cp * long);
    this.put(k + 4, (sy * sr - cy * sp * cr) * tall);
    this.put(k + 5, cp * cr * tall);
    this.put(k + 6, (cy * sr + sy * sp * cr) * tall);
    this.put(k + 8, (sy * cr + cy * sp * sr) * wide);
    this.put(k + 9, -cp * sr * wide);
    this.put(k + 10, (cy * cr - sy * sp * sr) * wide);
    this.put(k + 12, x);
    this.put(k + 13, y);
    this.put(k + 14, z);
  }
  colour(k: number, c: Color): void {
    this.put(k, c.r);
    this.put(k + 1, c.g);
    this.put(k + 2, c.b);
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

/** The hose and the flames: where water goes when somebody looks somewhere. Sums only (metres). */
export interface P3 {
  x: number;
  y: number;
  z: number;
}

/** A cheeky little flame on a building's front: 1 is all of it, 0 is out. */
export interface Flame extends P3 {
  heat: number;
  /** Which way the wall it sits on faces. */
  nx: number;
  nz: number;
}

/** Near enough to where one looks for the water to find it (radians, at arm's length more than far away). */
const HELP = 0.12;

/**
 * Where the water lands, looking along (dx, dy, dz) (its length 1) from `eye`: at a flame, if one is all but looked
 * at, or as far off as the flames are. Which flame that is, or -1.
 */
export function aim(
  eye: P3,
  d: P3,
  flames: readonly Flame[],
  reach: number,
): { x: number; y: number; z: number; hit: number } {
  let hit = -1;
  let least = Infinity;
  let deep = 0;
  let n = 0;
  flames.forEach((f, k) => {
    const v = { x: f.x - eye.x, y: f.y - eye.y, z: f.z - eye.z };
    const along = v.x * d.x + v.y * d.y + v.z * d.z;
    if (along <= 0.5) return;
    deep += along;
    n++;
    if (f.heat <= 0) return;
    const off = Math.hypot(v.x - d.x * along, v.y - d.y * along, v.z - d.z * along);
    const help = 0.75 + along * HELP;
    if (off < help && off < least) [hit, least] = [k, off];
  });
  if (hit >= 0) return { x: flames[hit]!.x, y: flames[hit]!.y, z: flames[hit]!.z, hit };
  const far = Math.min(reach, n ? deep / n : 12);
  return { x: eye.x + d.x * far, y: Math.max(eye.y - 3, eye.y + d.y * far), z: eye.z + d.z * far, hit };
}

/** The water's way from the nozzle to where it lands: up and over, `k` from 0 to 1 along it. */
export function arc(from: P3, to: P3, k: number, out: P3): P3 {
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  const lift = Math.min(2.4, far * 0.13) * 4 * k * (1 - k);
  out.x = from.x + (to.x - from.x) * k;
  out.y = from.y + (to.y - from.y) * k + lift;
  out.z = from.z + (to.z - from.z) * k;
  return out;
}

/**
 * Where a ray from `o` along `d` first meets any of the triangles (x, y, z of three corners each, one after another),
 * and which way that one faces. Null: it goes past them all.
 */
export function meet(
  tris: ArrayLike<number>,
  o: P3,
  d: P3,
  most: number,
): { t: number; nx: number; ny: number; nz: number } | null {
  let best = most;
  let hit = -1;
  for (let k = 0; k + 8 < tris.length; k += 9) {
    const [ax, ay, az] = [tris[k]!, tris[k + 1]!, tris[k + 2]!];
    const [e1x, e1y, e1z] = [tris[k + 3]! - ax, tris[k + 4]! - ay, tris[k + 5]! - az];
    const [e2x, e2y, e2z] = [tris[k + 6]! - ax, tris[k + 7]! - ay, tris[k + 8]! - az];
    const px = d.y * e2z - d.z * e2y;
    const py = d.z * e2x - d.x * e2z;
    const pz = d.x * e2y - d.y * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-9) continue;
    const [tx, ty, tz] = [o.x - ax, o.y - ay, o.z - az];
    const u = (tx * px + ty * py + tz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y;
    const qy = tz * e1x - tx * e1z;
    const qz = tx * e1y - ty * e1x;
    const v = (d.x * qx + d.y * qy + d.z * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (t > 0.05 && t < best) [best, hit] = [t, k];
  }
  if (hit < 0) return null;
  const at = (i: number) => tris[hit + i]!;
  const [ux, uy, uz] = [at(3) - at(0), at(4) - at(1), at(5) - at(2)];
  const [vx, vy, vz] = [at(6) - at(0), at(7) - at(1), at(8) - at(2)];
  let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const n = Math.hypot(nx, ny, nz) || 1;
  // (Towards whoever looks, however the triangle is wound.)
  const s = (nx * d.x + ny * d.y + nz * d.z > 0 ? -1 : 1) / n;
  [nx, ny, nz] = [nx * s, ny * s, nz * s];
  return { t: best, nx, ny, nz };
}

/**
 * Up to `most` places on a building's front for flames to sit, seen from the road at `eye`: its triangles are in its
 * own metres, `into` and `out` go there and back.
 */
export function perches(
  tris: ArrayLike<number>,
  eye: P3,
  middle: { x: number; z: number },
  into: (x: number, z: number) => { x: number; z: number },
  out: (x: number, z: number) => { x: number; z: number },
  y0: number,
  most: number,
  roll: () => number,
): Flame[] {
  const o0 = into(eye.x, eye.z);
  const o = { x: o0.x, y: eye.y - y0, z: o0.z };
  const m = into(middle.x, middle.z);
  const ahead = Math.atan2(m.z - o.z, m.x - o.x);
  const found: Flame[] = [];
  // Rays in a fan, up and across: each that meets a wall within reach is a place.
  const tries: { a: number; up: number }[] = [];
  for (const up of [0.05, 0.16, 0.28, 0.4, 0.53, 0.66])
    for (let k = -6; k <= 6; k++) tries.push({ a: k * 0.13, up });
  for (let k = tries.length - 1; k > 0; k--) {
    const j = Math.floor(roll() * (k + 1));
    [tries[k], tries[j]] = [tries[j]!, tries[k]!];
  }
  for (const { a, up } of tries) {
    if (found.length >= most) break;
    const c = Math.cos(up);
    const d = { x: Math.cos(ahead + a) * c, y: Math.sin(up), z: Math.sin(ahead + a) * c };
    const hit = meet(tris, o, d, 24);
    if (!hit || hit.t < 2.5) continue;
    const y = o.y + d.y * hit.t;
    if (y < 1.2 || y > 9.5) continue;
    const p = out(o.x + d.x * hit.t, o.z + d.z * hit.t);
    if (found.some((f) => Math.hypot(f.x - p.x, f.y - (y + y0), f.z - p.z) < 1.7)) continue;
    const tip = out(o.x + d.x * hit.t + hit.nx, o.z + d.z * hit.t + hit.nz);
    found.push({ x: p.x, y: y + y0, z: p.z, nx: tip.x - p.x, nz: tip.z - p.z, heat: 1 });
  }
  return found;
}

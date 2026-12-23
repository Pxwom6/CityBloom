import type { ModelData } from './assets/builder';

/**
 * Roughly the solid part of a building's model, as one box in its own space (m): what stands in the way
 * of what is behind it. A model's full height is its chimney's or its mast's and its lot has a yard,
 * so a box that high over the whole lot hides far more than the building does.
 */
export interface Bulk {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

/** The highest fifth of a building's roofs counts as its top: chimneys, tanks and masts are less. */
const ROOF_SHARE = 0.2;
/** What faces up lower than this (m) is the lot, not a roof. */
const LOT = 1.5;

const known = new WeakMap<ModelData, Bulk>();

export function modelBulk(model: ModelData): Bulk {
  let b = known.get(model);
  if (!b) known.set(model, (b = measure(model.sky ?? model.far ?? model)));
  return b;
}

function measure(m: ModelData): Bulk {
  const { pos: p, nrm } = m;
  const roofs: { y: number; area: number }[] = [];
  let total = 0;
  for (let i = 0; i + 8 < p.length; i += 9) {
    if (nrm[i + 1]! < 0.4) continue;
    const y = Math.max(p[i + 1]!, p[i + 4]!, p[i + 7]!);
    if (y < LOT) continue;
    const area =
      Math.abs(
        (p[i + 3]! - p[i]!) * (p[i + 8]! - p[i + 2]!) - (p[i + 6]! - p[i]!) * (p[i + 5]! - p[i + 2]!),
      ) / 2;
    roofs.push({ y, area });
    total += area;
  }
  roofs.sort((a, b) => b.y - a.y);
  let top = 0;
  let sum = 0;
  for (const r of roofs) {
    sum += r.area;
    top = r.y;
    if (sum >= total * ROOF_SHARE) break;
  }
  const out: Bulk = { x0: 0, x1: 0, z0: 0, z1: 0, top };
  if (top <= 0) return out;
  out.x0 = out.z0 = Infinity;
  out.x1 = out.z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1]!;
    if (y < top * 0.6 || y > top + 0.01) continue;
    out.x0 = Math.min(out.x0, p[i]!);
    out.x1 = Math.max(out.x1, p[i]!);
    out.z0 = Math.min(out.z0, p[i + 2]!);
    out.z1 = Math.max(out.z1, p[i + 2]!);
  }
  return out;
}

/** Is a point of the world inside a building's bulk, the building standing at `at` turned by `yaw`? */
export function insideBulk(
  b: Bulk,
  at: { x: number; y: number; z: number },
  yaw: number,
  x: number,
  y: number,
  z: number,
): boolean {
  if (y > at.y + b.top) return false;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const lx = (x - at.x) * c - (z - at.z) * s;
  const lz = (x - at.x) * s + (z - at.z) * c;
  return lx >= b.x0 && lx <= b.x1 && lz >= b.z0 && lz <= b.z1;
}

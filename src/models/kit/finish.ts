import { hypot } from '../maths';
import type { Tris } from './geometry';
import type { KitPart, Maker } from './piece';

/**
 * The last touch to what is made of the kit's pieces, or in their manner. By itself, away from the pieces: a coaster's
 * train is finished on the page, for whoever sits in it or sees a friend go by, and has no use for all of the kit.
 */

/** Parts to the millimetre, less the triangles nobody can ever see. */
export const finish = (m: Maker): KitPart[] => unseen(m.parts.map((p) => ({ ...p, tris: p.tris.map(tidy) })));

/** To the millimetre, as the game keeps a model, so every engine makes the same one. */
const tidy = (v: number) => {
  const r = Math.round(v * 1000) / 1000;
  return r === 0 ? 0 : r;
};

interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export function bounds(tris: Tris): Bounds {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (let i = 0; i < tris.length; i += 3) {
    b.x0 = Math.min(b.x0, tris[i]!);
    b.x1 = Math.max(b.x1, tris[i]!);
    b.y0 = Math.min(b.y0, tris[i + 1]!);
    b.y1 = Math.max(b.y1, tris[i + 1]!);
    b.z0 = Math.min(b.z0, tris[i + 2]!);
    b.z1 = Math.max(b.z1, tris[i + 2]!);
  }
  return b;
}

/** Is it a plain box, all six sides there and square to the lot? */
const isBox = (tris: Tris, b: Bounds): boolean => {
  if (tris.length !== 108) return false;
  for (let i = 0; i < tris.length; i += 3) {
    if (tris[i] !== b.x0 && tris[i] !== b.x1) return false;
    if (tris[i + 1] !== b.y0 && tris[i + 1] !== b.y1) return false;
    if (tris[i + 2] !== b.z0 && tris[i + 2] !== b.z1) return false;
  }
  return b.x1 - b.x0 > 0.3 && b.y1 - b.y0 > 0.3 && b.z1 - b.z0 > 0.3;
};

/**
 * Leaves out the triangles nobody sees: those lying on the ground face down, and those inside a wall block
 * (the foot of a gable, the back of a porch's beam). The blocks themselves are kept whole.
 */
function unseen(parts: KitPart[]): KitPart[] {
  const all = parts.map((p) => bounds(p.tris));
  // (Not a stand-in for a piece seen from far off: it isn't there in the other versions.)
  const blocks = parts.flatMap((p, i) =>
    p.on === undefined && !p.turn && isBox(p.tris, all[i]!) ? [{ i, b: all[i]! }] : [],
  );
  const out: KitPart[] = [];
  parts.forEach((p, i) => {
    // (What turns shows every side of itself in time, and hides nothing for long.)
    if (p.turn || blocks.some((b) => b.i === i)) return void out.push(p);
    const near = blocks.filter(
      ({ b }) =>
        b.x0 < all[i]!.x1 + 0.1 &&
        b.x1 > all[i]!.x0 - 0.1 &&
        b.y0 < all[i]!.y1 + 0.1 &&
        b.y1 > all[i]!.y0 - 0.1 &&
        b.z0 < all[i]!.z1 + 0.1 &&
        b.z1 > all[i]!.z0 - 0.1,
    );
    const kept: Tris = [];
    const t = p.tris;
    for (let k = 0; k < t.length; k += 9) {
      // (What lies well below the ground, a dry dock's floor or a ramp, is seen from above.)
      const lies = [1, 4, 7].every((c) => t[k + c]! < 0.02 && t[k + c]! > -0.25);
      if (lies) continue;
      // The space just in front of the face, at each corner.
      const ux = t[k + 3]! - t[k]!;
      const uy = t[k + 4]! - t[k + 1]!;
      const uz = t[k + 5]! - t[k + 2]!;
      const vx = t[k + 6]! - t[k]!;
      const vy = t[k + 7]! - t[k + 1]!;
      const vz = t[k + 8]! - t[k + 2]!;
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = hypot(n[0]!, n[1]!, n[2]!);
      if (l < 1e-7) continue;
      const hidden = near.some(({ b }) =>
        [0, 3, 6].every((c) => {
          const x = t[k + c]! + (n[0]! / l) * 0.02;
          const y = t[k + c + 1]! + (n[1]! / l) * 0.02;
          const z = t[k + c + 2]! + (n[2]! / l) * 0.02;
          const e = 1e-3;
          return x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e;
        }),
      );
      if (!hidden) for (let c = 0; c < 9; c++) kept.push(t[k + c]!);
    }
    if (kept.length) out.push({ ...p, tris: kept });
  });
  return out;
}

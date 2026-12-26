import { readSettings, SNAP, type Recipe, type Setting, type Use } from '../models/kit/recipe';
import {
  along,
  boxesMeet,
  boxOf,
  drop,
  facesOf,
  facing,
  hitUse,
  inTris,
  onWall,
  pieceOf,
  planeAt,
  settingsOf,
  type Box,
  type Top,
  type Wall,
} from './shapes';

/**
 * The building as it stands: what is the plot's own ground, which piece holds up which, and what is free. Worked
 * out from where the pieces are, so nothing about it is kept in the recipe, and any building can be read.
 */

/** A wall or a top, and whose it is. */
export interface OnWall extends Wall {
  i: number;
}
export interface OnTop extends Top {
  i: number;
}

/** How far things may stand past the plot's edge: a window's frame on a wall at the edge, no more (m). */
export const PAST = { hung: 0.25, stood: 0.05 };
/** The plot's own ground lies this high (m): the foot of what stands on it is in it. */
export const GROUND = 0.12;

/** The plot's own ground: a patch over all of it. It isn't picked up, moved or built on: it is the plot. */
export function isBase(u: Use, r: Pick<Recipe, 'w' | 'd'>): boolean {
  if (u.p !== 'ground') return false;
  const o = settingsOf(u);
  return (o.w as number) >= r.w - 0.01 && (o.d as number) >= r.d - 0.01 && u.at[1] < 0.05 && !u.row && !u.up;
}

export const baseOf = (r: Recipe): number => r.pieces.findIndex((u) => isBase(u, r));

/** Every wall of the building that can be hung on, outer faces and inner alike. */
export function wallsOf(uses: readonly Use[]): OnWall[] {
  return uses.flatMap((u, i) => facesOf(u).walls.map((w) => ({ ...w, i })));
}
export function topsOf(uses: readonly Use[]): OnTop[] {
  return uses.flatMap((u, i) => facesOf(u).tops.map((t) => ({ ...t, i })));
}

/** A place on a wall, in the building's space. */
export function pointOn(
  w: Pick<Wall, 'turn' | 'c'> & { lean?: number },
  u: number,
  y: number,
): [number, number, number] {
  const [nx, nz] = facing(w.turn);
  const [ax, az] = along(w.turn);
  const c = planeAt(w, y);
  return [nx * c + ax * u, y, nz * c + az * u];
}

const hangs = (u: Use) => pieceOf(u).sits === 'wall';

/** Is this spot of a wall open to the air: not behind another wall, nor inside one? */
export function open(uses: readonly Use[], w: OnWall, u: number, y: number, skip?: (i: number) => boolean) {
  const [nx, nz] = facing(w.turn);
  const [x, , z] = pointOn(w, u, y);
  // Looking back at it from a little way out: anything solid between is in the way.
  const from: [number, number, number] = [x + nx * 0.6, y, z + nz * 0.6];
  return !uses.some((v, i) => {
    if (i === w.i || hangs(v) || skip?.(i)) return false;
    const b = boxOf(v);
    if (from[0] < b.x0 - 0.7 || from[0] > b.x1 + 0.7 || from[2] < b.z0 - 0.7 || from[2] > b.z1 + 0.7)
      return false;
    if (y < b.y0 || y > b.y1) return false;
    const back = hitUse(v, { from, dir: [-nx, 0, -nz] });
    if (back && back.t < 0.59) return true;
    // Inside a solid nothing is met on the way back: is there a way out through it, seen from inside?
    const inside = hitUse(v, { from: [x + nx * 40, y, z + nz * 40], dir: [-nx, 0, -nz] });
    const other = hitUse(v, { from: [x - nx * 40, y, z - nz * 40], dir: [nx, 0, nz] });
    return !!inside && !!other && inside.t < 39.98 && other.t < 39.98;
  });
}

/** Is a rectangle of a wall wall, all of it (its corners and its middle)? */
export function onTheWall(w: Wall, u0: number, u1: number, y0: number, y1: number): boolean {
  const [a, b, c, d] = [u0 + 0.05, u1 - 0.05, y0 + 0.05, y1 - 0.05];
  return [
    [a, c],
    [b, c],
    [a, d],
    [b, d],
    [(a + b) / 2, (c + d) / 2],
  ].every(([u, y]) => inTris(w.tris, u!, y!));
}

/** What already hangs on a wall, as rectangles of it. */
export function hungOn(uses: readonly Use[], w: Wall, skip?: (i: number) => boolean) {
  const out: { i: number; u0: number; u1: number; y0: number; y1: number }[] = [];
  uses.forEach((v, i) => {
    if (!hangs(v) || skip?.(i) || (v.turn ?? 0) !== w.turn) return;
    const [nx, nz] = facing(w.turn);
    if (Math.abs(v.at[0] * nx + v.at[2] * nz - planeAt(w, v.at[1])) > 0.12) return;
    const r = onWall(v);
    if (r.u1 < w.u0 || r.u0 > w.u1 || r.y1 < w.y0 || r.y0 > w.y1) return;
    out.push({ i, ...r });
  });
  return out;
}

/** The top a point stands on, looking down from `y`: its height, or the ground's. */
export function floorAt(
  uses: readonly Use[],
  x: number,
  z: number,
  skip?: (i: number) => boolean,
  y?: number,
): number {
  const h = drop(
    uses,
    x,
    z,
    (i) => !!skip?.(i) || hangs(uses[i]!) || pieceOf(uses[i]!).shelf === 'garden',
    y,
  );
  return h ? h.at[1] : 0;
}

// ---- who holds up whom

const RINGS = new Set([
  'band',
  'turret_band',
  'hs_rim',
  'off_ledge',
  'flat_rim',
  'flat_shape_band',
  'roof_kerb',
]);
/** Runs round what it is on, rather than standing on it. */
export const isRing = (u: Use) => RINGS.has(u.p);

const middle = (b: Box): [number, number] => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];

/** Which piece this one hangs on or stands on, or −1: the ground. */
export function hostOf(uses: readonly Use[], i: number): number {
  const u = uses[i]!;
  const piece = pieceOf(u);
  if (piece.sits === 'wall') {
    const [nx, nz] = facing(u.turn ?? 0);
    const c = u.at[0] * nx + u.at[2] * nz;
    const r = onWall(u);
    const [mu, my] = [(r.u0 + r.u1) / 2, Math.max((r.y0 + r.y1) / 2, r.y0 + 0.1)];
    let best = -1;
    let least = Infinity;
    uses.forEach((v, k) => {
      if (k === i) return;
      for (const w of facesOf(v).walls) {
        if (w.turn !== (u.turn ?? 0) || Math.abs(planeAt(w, u.at[1]) - c) > 0.12) continue;
        // (A sign may stand over the top of its wall, an awning hang off its end.)
        const du = Math.max(w.u0 - mu, mu - w.u1, 0);
        const dy = Math.max(w.y0 - my, my - w.y1, 0);
        if (du > 0.6 || dy > 0.8) continue;
        const off = du + dy + Math.abs(planeAt(w, u.at[1]) - c) + w.area * 1e-4;
        if (off < least) [least, best] = [off, k];
      }
    });
    return best;
  }
  const b = boxOf(u);
  const [x, z] = middle(b);
  if (isRing(u)) {
    // The body it goes round: the same middle, and there at its height.
    let best = -1;
    let least = Infinity;
    uses.forEach((v, k) => {
      if (k === i || isRing(v) || pieceOf(v).sits === 'wall' || !facesOf(v).walls.length) return;
      const w = boxOf(v);
      const [vx, vz] = middle(w);
      const off = Math.abs(vx - x) + Math.abs(vz - z);
      if (off > 0.3 || u.at[1] < w.y0 - 0.1 || u.at[1] > w.y1 + 0.1) return;
      const size = off + Math.abs(b.x1 - b.x0 - (w.x1 - w.x0)) + Math.abs(b.z1 - b.z0 - (w.z1 - w.z0));
      if (size < 3 && size < least) [least, best] = [size, k];
    });
    return best;
  }
  if (u.at[1] <= 0.3 && piece.sits !== 'slope') return -1;
  let best = -1;
  let least = Infinity;
  uses.forEach((v, k) => {
    if (k === i) return;
    const f = facesOf(v);
    for (const t of f.tops) {
      const dy = Math.abs(t.y - u.at[1]);
      if (dy > 0.45) continue;
      const over =
        Math.max(0, Math.min(t.x1, b.x1) - Math.max(t.x0, b.x0)) *
        Math.max(0, Math.min(t.z1, b.z1) - Math.max(t.z0, b.z0));
      if (over <= 0.02) continue;
      // (A roof is on its walls, though the cornice round their top is as high, and wider.)
      const off =
        dy +
        0.4 * (1 - Math.min(1, over / Math.max(0.01, (b.x1 - b.x0) * (b.z1 - b.z0)))) +
        (isRing(v) ? 1 : 0);
      if (off < least) [least, best] = [off, k];
    }
    if (f.slopes.length) {
      const h = hitUse(v, { from: [x, 400, z], dir: [0, -1, 0] });
      // Its foot is in the roof: a chimney is sunk, a dormer runs back into it.
      if (h && h.at[1] > u.at[1] - 0.3 && h.at[1] < b.y1 + 0.5) {
        const off = 0.3 + Math.abs(h.at[1] - u.at[1]) * 0.05;
        if (off < least) [least, best] = [off, k];
      }
    }
  });
  return best;
}

/** Everything that would go with these: what hangs or stands on them, and on that, and so on. */
export function withDependants(uses: readonly Use[], of: readonly number[]): Set<number> {
  const host = uses.map((_, i) => hostOf(uses, i));
  const out = new Set(of);
  for (let more = true; more;) {
    more = false;
    host.forEach((h, i) => {
      if (h >= 0 && out.has(h) && !out.has(i)) {
        out.add(i);
        more = true;
      }
    });
  }
  return out;
}

// ---- the plot's edge

/** How far a box must move to be on the plot (0, 0 when it is), or null when it is too big to be. */
export function backInside(b: Box, r: Pick<Recipe, 'w' | 'd'>, past = PAST.stood): [number, number] | null {
  const [hw, hd] = [r.w / 2 + past, r.d / 2 + past];
  if (b.x1 - b.x0 > hw * 2 + 1e-6 || b.z1 - b.z0 > hd * 2 + 1e-6) return null;
  // (Whole steps of the grid, so that where it is set down is inside too.)
  const step = (over: number) => (over > 1e-6 ? Math.ceil(over / SNAP - 1e-6) * SNAP : 0);
  return [step(-hw - b.x0) - step(b.x1 - hw), step(-hd - b.z0) - step(b.z1 - hd)];
}

export const pastOf = (u: Use) => (pieceOf(u).sits === 'wall' ? PAST.hung : PAST.stood);

/** Is it all on the plot? */
export function onPlot(u: Use, r: Pick<Recipe, 'w' | 'd'>): boolean {
  const off = backInside(boxOf(u), r, pastOf(u) + 1e-3);
  return !!off && off[0] === 0 && off[1] === 0;
}

/** The pieces a box would be in, but for these. */
export function inTheWay(uses: readonly Use[], b: Box, gap: number, skip?: (i: number) => boolean): number {
  let n = 0;
  uses.forEach((v, i) => {
    if (!skip?.(i) && boxesMeet(b, boxOf(v), gap)) n++;
  });
  return n;
}

/** (Kept as the kit reads them: a size on its own steps.) */
export const withSetting = (u: Use, change: Record<string, Setting>): Use => ({
  ...u,
  o: readSettings(pieceOf(u), { ...settingsOf(u), ...change }),
});

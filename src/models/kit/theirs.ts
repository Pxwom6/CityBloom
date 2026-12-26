import { plotRoom } from '../plotRoom';
import type { KitPart } from './piece';
import { bounds, triangles, type Recipe } from './recipe';

/** How far a building of somebody else's may reach past its plot (a sign hangs over the pavement), and how high (m). */
export const REACH = { past: 1, high: 160 };

/**
 * The most triangles worth making of a recipe to find out whether it is too much for its plot: plenty more than any
 * building's, whose walls hide some of what is in it, and few enough for a phone to make in a moment.
 */
export const worthMaking = (r: Pick<Recipe, 'w' | 'd'>): number => plotRoom(r.w, r.d) * 8;

/** Why a building that came from somebody else isn't made, though every piece of it is the kit's: too much, too big. */
export function tooMuch(r: Recipe, parts: readonly KitPart[]): string | null {
  const real = parts.filter((p) => p.name !== 'tree_spot');
  const [tris, most] = [triangles(real), plotRoom(r.w, r.d)];
  if (tris > most * 1.02) return `${tris} triangles, and its plot takes ${most}`;
  const [hw, hd] = [r.w / 2 + REACH.past, r.d / 2 + REACH.past];
  const off = real.some((p) => {
    const b = bounds(p.tris);
    return b.x0 < -hw || b.x1 > hw || b.z0 < -hd || b.z1 > hd || b.y1 > REACH.high;
  });
  return off ? 'it reaches past its plot' : null;
}

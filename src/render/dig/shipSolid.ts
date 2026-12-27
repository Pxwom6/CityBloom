import { Matrix4, Vector3 } from 'three';
import { Solid } from '../../street/solid';
import { DEEPEST } from './pit';
import { BOW, GAP, half, MAST, MIZZEN, POOP, POOP_STAIR, POOP_STEPS, POOP_UP, poopRail, railAt, STERN } from './shipBody'; // prettier-ignore
import { berth, homeOf, type Lie } from './shipPieces';
import { PLANK } from './shipThings';
import type { P } from './soup';

const XS = [STERN, -7.8, POOP, GAP[0], GAP[1], 2, 5, 7.6, 9.4, BOW];

/** What stands on her deck, to walk round: its middle, half its two widths, from how high to how high. */
const ABOUT: readonly (readonly [x: number, z: number, w: number, d: number, y0: number, y1: number])[] = [
  [MAST.x, 0, 0.25, 0.25, 0, 3],
  [MIZZEN.x, 0, 0.18, 0.18, POOP_UP, 3.5],
  [-8.1, 0, 0.25, 0.7, POOP_UP, POOP_UP + 1.7],
  [3.4, 1.9, 0.6, 1, 0, 1.2],
  [-3.9, -2.2, 0.55, 0.15, 0, 1.3],
  [6.1, 1, 0.6, 0.45, 0, 1],
  [5, -1.9, 0.5, 0.35, 0, 0.8],
  [-1.1, -2.6, 0.4, 0.4, 0, 0.95],
  [7.1, -0.5, 0.1, 0.1, 0, 2],
];

/**
 * What one walks on and into of the ship as she lies (docs/plans/the-dig.md): her sides, her decks and rails, and the
 * plank up to her. On the lot, its zero on the pit's deepest floor.
 */
export function shipSolid(l: Lie): Solid {
  const down = new Matrix4().makeTranslation(0, -DEEPEST, 0);
  const m = down.clone().multiply(berth(l));
  const out: number[] = [];
  const put = (by: Matrix4, ...p: P[]) => {
    for (let k = 1; k + 1 < p.length; k++)
      for (const q of [p[0]!, p[k]!, p[k + 1]!]) out.push(...new Vector3(...q).applyMatrix4(by).toArray());
  };
  for (let k = 0; k + 1 < XS.length; k++) {
    const [x0, x1] = [XS[k]!, XS[k + 1]!];
    const poop = x1 <= POOP;
    const y = poop ? POOP_UP : 0;
    const [i0, i1] = [half(x0), half(x1)];
    put(m, [x0, y, i0], [x1, y, i1], [x1, y, -i1], [x0, y, -i0]);
    for (const side of [1, -1]) {
      const rail = (x: number) => (poop ? poopRail(x) : side > 0 && x0 === GAP[0] ? 0 : railAt(x));
      put(m, [x0, -4, side * i0], [x1, -4, side * i1], [x1, rail(x1), side * i1], [x0, rail(x0), side * i0]);
    }
  }
  const b = half(STERN);
  put(m, [STERN, -4, -b], [STERN, -4, b], [STERN, poopRail(STERN), b], [STERN, poopRail(STERN), -b]);
  // The front of her poop, and the steps up to it.
  const w = half(POOP);
  // (In strips over the steps: a wall is as high all along as at its highest, and she leans.)
  const s = POOP_STAIR;
  const across = [-w, -s, -s / 2, 0, s / 2, s, w];
  for (let k = 0; k + 1 < across.length; k++) {
    const [a, b] = [across[k]!, across[k + 1]!];
    put(m, [POOP, 0, a], [POOP, 0, b], [POOP, POOP_UP, b], [POOP, POOP_UP, a]);
  }
  for (const [far, up] of POOP_STEPS)
    put(m, [POOP, up, s], [POOP + far, up, s], [POOP + far, up, -s], [POOP, up, -s]);
  if (l.deck < 1) return new Solid(out, { top: Infinity });
  for (const [x, z, half0, half1, y0, y1] of ABOUT) {
    const c = [[x - half0, z - half1], [x + half0, z - half1], [x + half0, z + half1], [x - half0, z + half1]] as const; // prettier-ignore
    c.forEach(([u, v], i) => {
      const [p, q] = c[(i + 1) % 4]!;
      put(m, [u, y0, v], [p, y0, q], [p, y1, q], [u, y1, v]);
    });
  }
  // Her plank is a floor and nothing else: whoever is under it walks out again.
  const plank = down.multiply(homeOf('plank', l)!);
  const wide = PLANK.wide / 2;
  put(plank, [-wide, 0, -0.3], [-wide, 0, PLANK.long], [wide, 0, PLANK.long], [wide, 0, -0.3]);
  return new Solid(out, { top: Infinity });
}

import { Solid } from '../../street/solid';
import type { P } from './soup';
import { CUP_AT, RAMP } from './teapotPieces';
import { BISCUIT, CUP } from './teapotThings';

/** So deep one stands in the tea (m), and the lump of sugar in it that is the step out: where, how wide, how high. */
export const WADE = 0.45;
export const STEP = { x: 0.85, z: 0.75, half: 0.42, top: 1.24 } as const;

/**
 * What one walks on and into of the cup (docs/plans/the-dig.md): up the biscuit, over the rim, and on what is in it, which
 * goes up as it is filled. On the lot; its zero is `down` metres under what the cup stands on. `level`: how high the tea
 * is over the cup's foot.
 */
export function cupSolid(down: number, level: number, ramp: boolean): Solid {
  const out: number[] = [];
  const put = (...p: P[]) => {
    for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0]!, p[k]!, p[k + 1]!]) out.push(...q);
  };
  const { x, z } = CUP_AT;
  const foot = down + CUP.foot;
  const n = 14;
  const at = (k: number, r: number, y: number): P => {
    const a = (k / n) * Math.PI * 2;
    return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  };
  const [inner, rim] = [CUP.r - 0.2, foot + CUP.h];
  const floor = foot + level - WADE;
  for (let k = 0; k < n; k++) {
    put(at(k, 0, floor), at(k, inner, floor), at(k + 1, inner, floor));
    put(at(k, inner, floor), at(k, inner, rim), at(k + 1, inner, rim), at(k + 1, inner, floor));
    put(at(k, inner, rim), at(k, CUP.r, rim), at(k + 1, CUP.r, rim), at(k + 1, inner, rim));
    put(at(k, CUP.r, rim), at(k, CUP.r - 0.1, down), at(k + 1, CUP.r - 0.1, down), at(k + 1, CUP.r, rim));
    // Its saucer: a step.
    const [s0, s1] = [CUP.r - 0.1, CUP.saucer];
    put(
      at(k, s0, down + 0.24),
      at(k, s1, down + 0.27),
      at(k + 1, s1, down + 0.27),
      at(k + 1, s0, down + 0.24),
    );
    put(at(k, s1, down + 0.27), at(k, s1, down), at(k + 1, s1, down), at(k + 1, s1, down + 0.27));
  }
  // A lump of sugar, to get out by.
  const h = STEP.half;
  const [sx, sz, top] = [x + STEP.x, z + STEP.z, foot + STEP.top];
  const c = [[sx - h, sz - h], [sx + h, sz - h], [sx + h, sz + h], [sx - h, sz + h]] as const; // prettier-ignore
  put(...c.map(([u, v]): P => [u, top, v]));
  c.forEach(([u, v], i) => {
    const [p, q] = c[(i + 1) % 4]!;
    put([u, floor, v], [p, floor, q], [p, top, q], [u, top, v]);
  });
  if (ramp) {
    // The biscuit is a floor and nothing else: whoever is under it walks out again.
    const long = BISCUIT.r * 2;
    const [y0, y1] = [down + BISCUIT.thick * 0.5, down + BISCUIT.thick + Math.sin(RAMP.by) * long];
    const z1 = RAMP.z + Math.cos(RAMP.by) * long + 0.25;
    const w = 1.15;
    put([x - w, y0, RAMP.z], [x - w, y1, z1], [x + w, y1, z1], [x + w, y0, RAMP.z]);
  }
  return new Solid(out, { top: Infinity });
}

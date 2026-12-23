import { bakeModel } from '../src/models/bake';
import type { GlbFile } from '../src/models/glb';
import { makeDesign } from '../src/models/kit/design';
import type { Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';

/**
 * How many triangles a design has near, far and on the skyline before the game trims it to its skyline's
 * budget. A building of the first go is counted from its model file, by the conversion's own rules. The pieces
 * of the second go (`again_…`) say themselves what a plainer make of them looks like from afar, which a model
 * file can't hold: theirs is counted as the build and the player's device make it, by the same limits.
 */
export function countsOf(r: Recipe, file: GlbFile, report: Parameters<typeof bakeModel>[1]) {
  if (!r.pieces.some((u) => u.p.startsWith('again_'))) return bakeModel(file, report).counts;
  const t = targetOf(r.id)!;
  return makeDesign(r, { kind: t.kind, def: t.def, design: t.design }).counts;
}

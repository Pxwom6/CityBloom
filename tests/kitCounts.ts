import { bakeModel } from '../src/models/bake';
import type { GlbFile } from '../src/models/glb';
import { makeDesign } from '../src/models/kit/design';
import type { Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';

/**
 * Everyday designs made since, for lots where long rows were one shape over and over: none takes an earlier model's
 * place. Each stands on the lot of another of its type, and is held to what that one's earlier model weighed.
 */
export const ADDED: Readonly<Record<string, string>> = {
  'R203-6': 'R203-3',
  'R203-7': 'R203-3',
  'I211-3': 'I211-2',
  'I011-4': 'I011-3',
};
/** The ids of the models there were, and those added since. */
export const withAdded = (old: readonly string[], like: RegExp): string[] =>
  [...old, ...Object.keys(ADDED).filter((id) => like.test(id))].sort();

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

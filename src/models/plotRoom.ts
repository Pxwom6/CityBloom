/**
 * How many triangles a building made in the builder may have on a plot this big. More than a model file brought in
 * may have there (`budgetOf`): the kit makes its own plain versions for a building far off, so only the few that
 * are close by are ever drawn whole.
 */
export const plotRoom = (w: number, d: number): number =>
  Math.round(Math.min(6_000, 1_400 + w * d * 3.6) / 50) * 50;

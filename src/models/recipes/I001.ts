import type { Recipe } from '../kit/recipe';

/**
 * The blacksmith: a black anvil on its stump out in front of the fire, under the broad shoulders of a brick
 * chimney, and a slate-roofed forge beside it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I001',
  name: 'Blacksmith',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'redbrick',
    roof: 'slate',
    accent: 'tomato',
    awning: 'red',
    door: 'navy',
    metal: 'coal',
    wood: 'walnut',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'asphalt' } },
    // The forge, its gable to the road.
    { p: 'block', at: [2.5, 0, 1.25], o: { w: 9.5, d: 11, h: 4.25 } },
    { p: 'band', at: [2.5, 0, 1.25], o: { w: 9.5, d: 11, style: 'plinth', h: 0.9, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [2.5, 4.25, 1.25],
      o: { w: 9.5, d: 11, rise: 3.5, eave: 0.4, verge: 0.5, courses: 2 },
    },
    { p: 'barn_door', at: [2.5, 0.05, -4.25], o: { w: 3.25, h: 3.25 } },
    { p: 'window', at: [-0.6, 1.4, -4.25], o: { w: 1.25, h: 1.75, bars: 'cross' } },
    { p: 'window', at: [5.6, 1.4, -4.25], o: { w: 1.25, h: 1.75, bars: 'cross' } },
    { p: 'round_window', at: [2.5, 5.4, -4.25], o: { r: 0.75 } },
    { p: 'window', at: [7.25, 1.4, 1.25], turn: 6, o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [3, 3.2] },
    { p: 'window', at: [-2.25, 1.4, 4], turn: 2, o: { w: 1.5, h: 1.75, bars: 'cross' } },
    { p: 'roll_door', at: [2.5, 0.05, 6.75], turn: 4, o: { w: 3.25, h: 3, ribs: 4 } },
    { p: 'window', at: [2.5, 1.4, 6.75], turn: 4, o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [2, 6.25] },
    { p: 'window', at: [2.5, 4.7, 6.75], turn: 4, o: { w: 1.25, h: 1.25 } },
    // The fire and the anvil.
    { p: 'work_forge_stack', at: [-3.9, 0, -0.75], o: { w: 4, d: 3, h: 11 } },
    { p: 'work_anvil', at: [-4.75, 0, -5.4], o: { s: 4.75 } },
    // Iron in, coal in.
    { p: 'fac_plank_stack', at: [-5.5, 0, 3.75], turn: 2, o: { w: 4, d: 1.25, n: 3, skin: 'accent' } },
    { p: 'heap', at: [-5, 0, 6.6], o: { w: 4, d: 2, h: 1.25, skin: 'metal' } },
    { p: 'barrels', at: [6.5, 0, -5.75], o: { n: 2 } },
  ],
};
export default recipe;

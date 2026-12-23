import type { Recipe } from '../kit/recipe';

/** The round market: a ring of arches with a stall in each, under a wide roof in two tiers with a ring of light between. */
const recipe: Recipe = {
  v: 1,
  id: 'C103-4',
  name: 'Round market hall',
  w: 24,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'pine',
    awning: 'red',
    sign: 'yellow',
    door: 'pine',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'hs_round_hall', at: [0, 0, 0], o: { r: 9.5, h: 7, sides: 12 } },
    {
      p: 'hs_round_roof',
      at: [0, 7, 0],
      o: { r: 9.5, sides: 12, eave: 1, rise: 4, light: 2, share: 5, peak: 4.5 },
    },

    // The corners the ring leaves: trees, boxes of fruit, and somewhere to sit.
    { p: 'tree_spot', at: [10, 0, 10], o: {} },
    { p: 'tree_spot', at: [-10, 0, 10], o: {} },
    { p: 'tree_spot', at: [10, 0, -9.5], o: {} },
    { p: 'planter', at: [10, 0, 7], o: { w: 1.5, d: 1.5, of: 'sign' } },
    { p: 'planter', at: [-10, 0, 7], o: { w: 1.5, d: 1.5, of: 'awning' } },
    { p: 'parasol', at: [-9.2, 0, -10], o: { r: 1.5 } },
    { p: 'produce', at: [3, 0, -11.2], o: { w: 2, d: 1 } },
    { p: 'produce', at: [-3, 0, -11.2], o: { w: 2, d: 1, left: 'sign', right: 'awning' } },
    { p: 'crates', at: [2.5, 0, 11], o: { n: 3, size: 0.75 } },
    { p: 'barrels', at: [-2.5, 0, 11], o: { n: 2 } },
  ],
};
export default recipe;

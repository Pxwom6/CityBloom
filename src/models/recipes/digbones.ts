import type { Recipe } from '../kit/recipe';

/** The digger's hall: a hard hat with a lamp on it, the way in through some ribs, and a tail with a bow round the side. */
const recipe: Recipe = {
  v: 1,
  id: 'digbones',
  name: 'Safety first',
  w: 48,
  d: 40,
  paint: {
    wall: 'sand',
    wall_alt: 'apricot',
    trim: 'ivory',
    awning: 'red',
    accent: 'teal',
    sign: 'sunflower',
    door: 'cocoa',
    wood: 'oak',
    metal: 'gunmetal',
    roof: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -14], o: { w: 5, d: 12, of: 'paving', layer: 1 } },

    { p: 'hs_round_hall', at: [0, 0, 4], o: { r: 11, h: 6, sides: 12, awnings: false } },
    { p: 'move_hard_hat', at: [0, 6, 4], o: { r: 12, h: 10.5, brim: 2, skin: 'sign' } },
    { p: 'lens_window', at: [0, 9.75, -6.75], o: { r: 2.25, out: 1.5, skin: 'metal', ring: 'trim' } },
    { p: 'door', at: [0, 0.1, -7.15], o: { w: 3, h: 3, top: 'round', glass: 'light', leaves: 2 } },

    { p: 'dig_ribs', at: [0, 0.05, -13.5], o: { w: 7.5, h: 6, n: 4, apart: 2.5 } },
    { p: 'dig_tail', at: [10, 0, 7], o: { r: 9, turn: 5, thick: 1.5, high: 3.5 } },

    // The rest of them, who are still at it.
    { p: 'move_hard_hat', at: [-15.5, 1.5, -11], o: { r: 2, h: 1.75, brim: 0.5, sides: 12, skin: 'sign' } },
    { p: 'zoo_rock', at: [-15.5, 0, -11], o: {} },
    { p: 'barrels', at: [-19, 0.1, -13], o: {} },
    { p: 'crates', at: [-12, 0.1, -14.5], o: {} },
    { p: 'seat', at: [-14, 0.1, -6.5], o: {} },
    { p: 'hedge', at: [0, 0.05, -19.25], o: { w: 17.5, h: 1 }, row: [2, 27] },
    { p: 'tree_spot', at: [-20.5, 0, 15.5] },
    { p: 'tree_spot', at: [-20.5, 0, 3] },
    { p: 'tree_spot', at: [0, 0, 17.5], row: [2, 23] },
    { p: 'tree_spot', at: [20.5, 0, 15.5] },
  ],
};
export default recipe;

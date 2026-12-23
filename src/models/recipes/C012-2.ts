import type { Recipe } from '../kit/recipe';

/**
 * The camera shop: it is a camera. A big round lens to look in at, a flash on the roof and a button to
 * press.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C012-2',
  name: 'Camera shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    awning: 'red',
    sign: 'yellow',
    accent: 'tomato',
    door: 'navy',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 7.25, d: 5, h: 4 } },
    { p: 'fascia', at: [0, 3.1, -1.5], o: { w: 7.25, h: 0.9, out: 0.2, skin: 'trim' } },
    { p: 'fascia', at: [0, 3.1, 3.5], turn: 4, o: { w: 7.25, h: 0.9, out: 0.2, skin: 'trim' } },
    { p: 'fascia', at: [3.6, 3.1, 1], turn: 6, o: { w: 5, h: 0.9, out: 0.2, skin: 'trim' } },
    { p: 'fascia', at: [-3.6, 3.1, 1], turn: 2, o: { w: 5, h: 0.9, out: 0.2, skin: 'trim' } },
    { p: 'block', at: [-0.6, 4, 0.25], o: { w: 2.75, d: 2, h: 1.25, skin: 'trim' } },
    { p: 'ribbon', at: [-0.6, 4.2, -0.75], o: { w: 2.25, h: 0.85, runs: 1, role: 'shop_glass' } },
    { p: 'tank', at: [-2.7, 4, 0.5], o: { r: 0.5, h: 1, lid: 'flat', hoops: 0, sides: 8, skin: 'accent' } },
    { p: 'tank', at: [2.4, 4, 0.5], o: { r: 0.75, h: 1, lid: 'flat', hoops: 0, sides: 8, skin: 'metal' } },

    // The front.
    { p: 'lens_window', at: [-0.6, 1.95, -1.5], o: { r: 1.75, out: 1, ring: 'trim' } },
    { p: 'door', at: [2.5, 0.1, -1.5], o: { w: 1.5, h: 2.5, glass: 'full' } },
    { p: 'planter', at: [-2.9, 0, -2.4], o: { w: 1, d: 1 } },

    // The sides and the back.
    { p: 'window', at: [3.6, 1, 1], turn: 6, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-3.6, 1, 1], turn: 2, o: { w: 1.25, h: 1.5 } },
    { p: 'door', at: [1.75, 0.1, 3.5], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.5], turn: 4, o: { w: 1.5, h: 1.25 } },
  ],
};
export default recipe;

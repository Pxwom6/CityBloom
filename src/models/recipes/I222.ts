import type { Recipe } from '../kit/recipe';

/**
 * The sky farm: six round gardens go up a stalk like steps, each of another crop, over the glasshouse where they
 * are sown.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I222',
  name: 'Sky farm',
  w: 24,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'lagoon',
    accent: 'tomato',
    awning: 'leaf',
    sign: 'marigold',
    door: 'leaf',
    metal: 'steel',
    wood: 'plum',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, 13.25], o: { w: 24, d: 5.5, of: 'asphalt', layer: 1 } },

    // The stalk and its gardens.
    {
      p: 'tech_sky_farm',
      at: [0, 0, -4.5],
      o: { r: 2.5, n: 5, wide: 5.75, first: 3.75, step: 3.25, out: 3.75, turn: 0.8, from: 2.6 },
    },
    { p: 'tow_glass_dome', at: [0, 17.1, -4.5], o: { r: 2.5, h: 2.5, drum: 0.5, sides: 8, finial: 'none' } },
    { p: 'door', at: [0, 0.05, -6.85], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'ground', at: [0, 0, -11.5], o: { w: 3, d: 9, of: 'paving', layer: 1 } },
    {
      p: 'work_crops',
      at: [7, 0, -11.5],
      o: { of: 'flowers', n: 2, l: 6, apart: 2.5, h: 0.6, a: 'accent', b: 'sign', c: 'wood' },
    },
    {
      p: 'work_crops',
      at: [-7, 0, -11.5],
      o: { of: 'flowers', n: 2, l: 6, apart: 2.5, h: 0.6, a: 'sign', b: 'wood', c: 'accent' },
    },

    // The packing hall, glass on its roof.
    { p: 'block', at: [0, 0, 6.5], o: { w: 21, d: 8, h: 4.5 } },
    { p: 'glass_vault', at: [5, 4.5, 6.5], turn: 0, o: { w: 9, d: 8, h: 3, bays: 3 } },
    { p: 'glass_vault', at: [-5, 4.5, 6.5], turn: 0, o: { w: 9, d: 8, h: 3, bays: 3 } },
    { p: 'window', at: [6, 1.25, 2.5], o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'window', at: [-6, 1.25, 2.5], o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'window', at: [10.5, 1.25, 6.5], turn: 6, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'window', at: [-10.5, 1.25, 6.5], turn: 2, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'dock', at: [4.5, 0, 10.5], turn: 4, o: { w: 9.5, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4.5, 1, 10.5], turn: 4, o: { w: 3, h: 2.75, ribs: 4 }, row: [2, 4.25] },
    { p: 'window', at: [-5, 1.25, 10.5], turn: 4, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    {
      p: 'work_fruit_crate',
      at: [-8.5, 0, 13.25],
      o: { w: 3.5, d: 3, h: 1.75, slats: 2, across: 2, deep: 2, skin: 'trim' },
    },
  ],
};
export default recipe;

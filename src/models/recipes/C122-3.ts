import type { Recipe } from '../kit/recipe';

/** The swept-roof office: a roof that swings up from one side to the other, white blades down the front following it. */
const recipe: Recipe = {
  v: 1,
  id: 'C122-3',
  name: 'Swept-roof office',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'teal',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    {
      p: 'hs_sweep_block',
      at: [0, 0, 0.25],
      o: { w: 14.5, d: 12, low: 9, high: 16.5, eave: 0.5, roof: 'accent' },
    },

    // Glass from side to side, a storey more of it as the roof goes up, behind the blades.
    { p: 'ribbon', at: [0, 0.35, -5.75], o: { w: 14, h: 3, runs: 4, frame: 'flat', role: 'shop_glass' } },
    { p: 'ribbon', at: [0, 4.35, -5.75], o: { w: 14, h: 2.25, runs: 4, frame: 'flat' } },
    { p: 'ribbon', at: [2.25, 7.5, -5.75], o: { w: 9.5, h: 2, runs: 3, frame: 'flat' } },
    { p: 'ribbon', at: [4.75, 10.5, -5.75], o: { w: 4.5, h: 2, runs: 1, frame: 'flat' } },
    {
      p: 'hs_sweep_fins',
      at: [0, 0, -5.75],
      o: { w: 14.5, n: 9, low: 9, high: 16.5, past: 1.25, foot: 3.75, out: 1.25, thick: 0.35 },
    },
    { p: 'canopy', at: [0, 3.4, -5.75], o: { w: 14.5, out: 1.5, h: 0.4 } },
    { p: 'door', at: [0, 0.1, -5.9], o: { w: 2.5, h: 2.75, glass: 'full', leaves: 2 } },
    { p: 'planter', at: [5, 0, -7.25], o: { w: 3.5, d: 0.75, skin: 'trim' } },
    { p: 'planter', at: [-5, 0, -7.25], o: { w: 3.5, d: 0.75, skin: 'trim' } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.25, 1, 0.25],
      turn: 6,
      o: { w: 2.25, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [5, 3],
    },
    {
      p: 'window',
      at: [-7.25, 1, 0.25],
      turn: 2,
      o: { w: 2.25, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [2, 3.35],
    },
    { p: 'window', at: [0, 4.35, 6.25], turn: 4, o: { w: 2.25, h: 2, frame: 'flat' }, row: [4, 3.5] },
    { p: 'window', at: [3.5, 7.5, 6.25], turn: 4, o: { w: 2.25, h: 2, frame: 'flat' }, row: [2, 3.5] },
    { p: 'window', at: [5.25, 10.5, 6.25], turn: 4, o: { w: 2.25, h: 2, frame: 'flat' } },
    { p: 'door', at: [2, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'roll_door', at: [-3, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
  ],
};
export default recipe;

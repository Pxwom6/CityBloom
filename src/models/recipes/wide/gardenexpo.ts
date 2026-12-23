import type { Recipe, Use } from '../../kit/recipe';

/** The giant flower show: flowers as tall as towers round a lake, fields of tulips in stripes, and a glasshouse shaped as a bud. */
const flower = (at: [number, number, number], o: NonNullable<Use['o']>): Use => ({ p: 'civ_flower', at, o });

const recipe: Recipe = {
  v: 1,
  id: 'gardenexpo',
  name: 'Giant flower show',
  w: 144,
  d: 112,
  paint: {
    wall: 'ivory',
    wall_alt: 'blush',
    roof: 'verdigris',
    accent: 'plum',
    awning: 'coral',
    sign: 'sunflower',
    door: 'blue',
    metal: 'verdigris',
    wood: 'walnut',
    glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -32], o: { w: 48, d: 48 }, row: [3, 48] },
    { p: 'ground', at: [0, 0, 16], o: { w: 48, d: 48 }, row: [3, 48] },
    { p: 'ground', at: [0, 0, 48], o: { w: 48, d: 16 }, row: [3, 48] },

    // The way in: an arch of petals' colours between two tulips.
    { p: 'ground', at: [0, 0, -44], o: { w: 14, d: 24, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -24], o: { w: 8, d: 20, of: 'paving', layer: 1 } },
    {
      p: 'civ_ring_arch',
      at: [0, 0, -51],
      o: { span: 13, legs: 3, rings: 3, wide: 1.75, d: 5, step: 0.75, a: 'sign', b: 'awning', c: 'metal' },
    },
    flower([15, 0, -50], { kind: 'tulip', h: 14, r: 3.5, skin: 'awning' }),
    flower([-15, 0, -50], { kind: 'tulip', h: 14, r: 3.5, skin: 'sign', heart: 'awning' }),

    // The lake with its bridge of stepping lily pads, and a path about it.
    { p: 'civ_pond', at: [-24, 0.05, 2], o: { w: 46, d: 32, path: 3, pads: 9, sides: 24, wavy: 0.15 } },
    { p: 'civ_bridge', at: [-24, 0.1, 2], turn: 2, o: { w: 34, d: 4, rise: 4.5 } },
    { p: 'civ_boat', at: [-36, 0.2, -3], turn: 1, o: { kind: 'swan', l: 7, skin: 'trim' } },
    { p: 'civ_boat', at: [-12, 0.2, 8], turn: 6, o: { kind: 'swan', l: 7, skin: 'trim' } },

    // The glasshouse: a bud of glass with its petals open round it.
    { p: 'ground', at: [31, 0, 6], o: { w: 34, d: 34, of: 'paving', layer: 1 } },
    { p: 'hs_round_hall', at: [31, 0, 6], o: { r: 11, h: 4, sides: 12, awnings: false } },
    { p: 'tow_glass_dome', at: [31, 4, 6], o: { r: 10.5, h: 14, drum: 1, sides: 12, finial: 'sign' } },
    {
      p: 'tow_petals',
      at: [31, 3.5, 6],
      o: { r: 9.75, open: 14, h: 9, n: 8, skin: 'awning', second: 'wall_alt' },
    },

    // The tallest flowers in the city.
    flower([-55, 0, 34], { kind: 'sunflower', h: 30, r: 10, petals: 14, skin: 'sign', heart: 'wood' }),
    flower([-36, 0, 42], { kind: 'daisy', h: 21, r: 7.5, petals: 11, skin: 'trim' }),
    flower([-61, 0, 10], { kind: 'tulip', h: 19, r: 5, skin: 'accent' }),
    flower([-14, 0, 40], { kind: 'bell', h: 18, r: 4.5, skin: 'door' }),
    flower([6, 0, 45], { kind: 'tulip', h: 23, r: 5.5, skin: 'awning' }),
    flower([26, 0, 43], { kind: 'daisy', h: 17, r: 6.5, skin: 'awning', petals: 10 }),
    flower([45, 0, 44], { kind: 'sunflower', h: 25, r: 8.5, petals: 13, skin: 'sign', heart: 'wood' }),
    flower([62, 0, 28], { kind: 'daisy', h: 20, r: 7, skin: 'trim' }),
    flower([63, 0, 5], { kind: 'tulip', h: 16, r: 4.5, skin: 'sign', heart: 'awning' }),
    flower([-63, 0, -14], { kind: 'daisy', h: 13, r: 5.5, skin: 'awning', petals: 10 }),
    flower([8, 0, -14], { kind: 'bell', h: 11, r: 3, skin: 'accent' }),

    // Fields of flowers in stripes.
    { p: 'civ_flower_rows', at: [-41, 0.05, -38], o: { w: 44, d: 24, rows: 12, h: 0.75 } },
    { p: 'civ_flower_rows', at: [41, 0.05, -38], o: { w: 44, d: 24, rows: 12, h: 0.75 } },
    { p: 'civ_flower_rows', at: [59, 0.05, -14], o: { w: 14, d: 14, rows: 6, h: 0.75 } },

    // Hedges about it all, tea under parasols, and flags at the gate.
    { p: 'hedge', at: [0, 0.05, 54.75], o: { w: 22, h: 1.5, d: 1.5 }, row: [6, 23.75] },
    { p: 'hedge', at: [71, 0.05, 0], turn: 2, o: { w: 22, h: 1.5, d: 1.5 }, row: [4, 27] },
    { p: 'hedge', at: [-71, 0.05, 0], turn: 2, o: { w: 22, h: 1.5, d: 1.5 }, row: [4, 27] },
    { p: 'parasol', at: [31, 0.1, -9], o: { r: 1.75 }, row: [4, 6] },
    { p: 'civ_flag', at: [0, 0.05, -40], o: { h: 12, w: 3.5 }, row: [2, 17] },
    { p: 'tree_spot', at: [-66, 0, -26] },
    { p: 'tree_spot', at: [-66, 0, 46] },
    { p: 'tree_spot', at: [66, 0, 46] },
    { p: 'tree_spot', at: [-4, 0, 26] },
    { p: 'tree_spot', at: [4, 0, 30] },
    { p: 'tree_spot', at: [-22, 0, 50] },
    { p: 'tree_spot', at: [16, 0, 50] },
    { p: 'tree_spot', at: [35, 0, 50] },
    { p: 'tree_spot', at: [-46, 0, 22] },
    { p: 'tree_spot', at: [50, 0, 24] },
  ],
};
export default recipe;

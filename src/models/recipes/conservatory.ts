import type { Recipe, Use } from '../kit/recipe';

/** The palm that outgrew its glasshouse: a dome of glass between two long halls, and the tallest palm out through the top. */
const hall = (s: 1 | -1): Use[] => [
  { p: 'block', at: [s * 14, 0, 4], o: { w: 15, d: 11, h: 1, skin: 'wall' } },
  {
    p: 'hs_grand_window',
    at: [s * 14, 1, -1.35],
    o: { w: 14.5, h: 4.5, storeys: 1, across: 6, top: 'square', wide: 0.4 },
  },
  {
    p: 'hs_grand_window',
    at: [s * 14, 1, 9.35],
    turn: 4,
    o: { w: 14.5, h: 4.5, storeys: 1, across: 6, top: 'square', wide: 0.4 },
  },
  { p: 'block', at: [s * 14, 1, 4], o: { w: 14.75, d: 10.6, h: 4.5, skin: 'accent' } },
  { p: 'hs_passage_roof', at: [s * 14, 5.5, 4], turn: 2, o: { w: 11, d: 15, rise: 4.5, bays: 5 } },
];

const recipe: Recipe = {
  v: 1,
  id: 'conservatory',
  name: 'Palm glasshouse',
  w: 48,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    accent: 'verdigris',
    roof: 'verdigris',
    awning: 'coral',
    sign: 'sunflower',
    glass: 'lagoon',
    metal: 'verdigris',
    door: 'verdigris',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40 } },
    { p: 'ground', at: [0, 0, -12], o: { w: 6, d: 16, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -5], o: { w: 44, d: 3, of: 'paving', layer: 1 } },

    ...hall(1),
    ...hall(-1),

    // The dome, and its palm.
    { p: 'hs_round_hall', at: [0, 0, 4], o: { r: 9, h: 6, awnings: false } },
    { p: 'tow_glass_dome', at: [0, 6, 4], o: { r: 8.75, h: 10, drum: 1, sides: 12, finial: 'none' } },
    { p: 'civ_palm', at: [0, 5, 4], o: { h: 17, r: 6.5, leaves: 9, lean: 0 } },
    { p: 'door', at: [0, 0.35, -5.05], o: { w: 2.5, h: 3.25, glass: 'full', leaves: 2 } },
    { p: 'porch', at: [0, 0.1, -4.9], o: { w: 5, out: 2, h: 3.75 } },

    // Lily ponds, palms and beds in front.
    { p: 'civ_pond', at: [0, 0.05, -12.5], o: { w: 11, d: 7, path: 0, pads: 5 }, row: [2, 22] },
    { p: 'civ_palm', at: [-6, 0.05, -8], o: { h: 6, r: 2.5 } },
    { p: 'civ_palm', at: [6, 0.05, -8], o: { h: 7, r: 2.5 }, flip: true },
    { p: 'civ_palm', at: [-21, 0.05, -8.5], o: { h: 7, r: 2.75 } },
    { p: 'civ_palm', at: [21, 0.05, -8.5], o: { h: 6, r: 2.5 }, flip: true },
    { p: 'civ_flower_rows', at: [0, 0.05, 15.75], o: { w: 14, d: 5, rows: 5 }, row: [2, 20] },
    { p: 'hedge', at: [0, 0.05, -19], o: { w: 18, h: 1 }, row: [2, 26] },
    { p: 'civ_flag', at: [0, 0.05, -18.5], o: { h: 9, w: 2.5 }, row: [2, 8] },
    { p: 'tree_spot', at: [-21, 0, 16.5] },
    { p: 'tree_spot', at: [21, 0, 16.5] },
    { p: 'tree_spot', at: [0, 0, 16.5] },
  ],
};
export default recipe;

import type { Recipe, Use } from '../kit/recipe';

/** The terraced hotel: every floor steps back from the one below, and every step is a garden with a sunshade in it. */

/** A floor `d` deep with its back on the back wall, a green edge to the terrace in front of it. */
function floor(y: number, h: number, d: number): Use[] {
  const z = 10.25 - d / 2;
  return [
    { p: 'block', at: [0, y, z], o: { w: 22.5, d, h, top: 'paving' } },
    {
      p: 'hs_rim',
      at: [0, y + h - 0.35, z],
      o: { w: 22.5, d, h: 0.95, out: 0.15, sunk: 0.6, style: 'plain' },
    },
    {
      p: 'planter',
      at: [0, y + h, z - d / 2 + 0.85],
      o: { w: 7, d: 0.75, h: 0.5, skin: 'trim', tall: 0.75 },
      row: [3, 7.25],
    },
  ];
}

const recipe: Recipe = {
  v: 1,
  id: 'C113',
  name: 'Terraced garden hotel',
  w: 24,
  d: 24,
  paint: {
    wall: 'rose',
    wall_alt: 'cream',
    accent: 'teal',
    awning: 'yellow',
    sign: 'coral',
    roof: 'slate',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },

    // The lobby and its two shops.
    { p: 'block', at: [0, 0, 0], o: { w: 22.5, d: 20.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -10.25],
      o: { w: 6.5, h: 3.25, panes: 3, door: 'none', skin: 'trim' },
      row: [2, 15],
    },
    { p: 'awning', at: [0, 4.05, -10.35], o: { w: 7, out: 1.25, stripes: 7, edge: 0.3 }, row: [2, 15] },
    { p: 'door', at: [0, 0.1, -10.25], o: { w: 3, h: 3.25, glass: 'full', leaves: 2 } },
    { p: 'canopy', at: [0, 3.7, -10.25], o: { w: 6, out: 1.5, h: 0.6, skin: 'accent' } },

    ...floor(4.25, 6.75, 20.5),
    ...floor(11, 3.5, 16.5),
    ...floor(14.5, 3.5, 12.5),
    ...floor(18, 3.5, 8.5),

    // Tall garden doors on to each terrace.
    { p: 'window', at: [0, 5, -10.25], o: { w: 2.25, h: 2.25 }, row: [5, 4.3], up: [2, 3.25] },
    { p: 'window', at: [0, 11.35, -6.25], o: { w: 2.5, h: 2.5, bars: 'middle' }, row: [5, 4.3] },
    { p: 'window', at: [0, 14.85, -2.25], o: { w: 2.5, h: 2.5, bars: 'middle' }, row: [5, 4.3] },
    { p: 'window', at: [0, 18.35, 1.75], o: { w: 2.5, h: 2.5, bars: 'middle' }, row: [5, 4.3] },
    { p: 'parasol', at: [6, 11, -7.9], o: { r: 1.25 } },
    { p: 'parasol', at: [-2.5, 14.5, -3.9], o: { r: 1.25 } },
    { p: 'parasol', at: [5, 18, 0.1], o: { r: 1.25 } },
    { p: 'tree_spot', at: [-8, 11, -7.7], o: {} },
    { p: 'tree_spot', at: [8, 14.5, -3.7], o: {} },
    { p: 'tree_spot', at: [-7, 18, 0.3], o: {} },
    { p: 'ground', at: [3, 21.5, 6], o: { w: 10, d: 4, of: 'water' } },
    { p: 'block', at: [-7, 21.5, 6.5], o: { w: 4, d: 4, h: 2.5, skin: 'wall_alt', top: 'metal' } },

    // The sides and the back.
    {
      p: 'window',
      at: [11.25, 5, 0],
      turn: 6,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [4, 4.75],
      up: [2, 3.25],
    },
    {
      p: 'window',
      at: [-11.25, 5, 0],
      turn: 2,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [4, 4.75],
      up: [2, 3.25],
    },
    {
      p: 'window',
      at: [11.25, 11.6, 5.75],
      turn: 6,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [2, 4.75],
      up: [3, 3.5],
    },
    {
      p: 'window',
      at: [-11.25, 11.6, 5.75],
      turn: 2,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [2, 4.75],
      up: [3, 3.5],
    },
    { p: 'window', at: [11.25, 0.75, 0], turn: 6, o: { w: 4, h: 2.5, frame: 'flat' }, row: [3, 6.5] },
    { p: 'window', at: [-11.25, 0.75, 0], turn: 2, o: { w: 4, h: 2.5, frame: 'flat' }, row: [3, 6.5] },
    { p: 'window', at: [0, 5, 10.25], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [4, 5], up: [5, 3.35] },
    { p: 'roll_door', at: [5, 0.05, 10.25], turn: 4, o: { w: 4, h: 3, ribs: 3 } },
    { p: 'door', at: [-4, 0.1, 10.25], turn: 4, o: { w: 1.5, h: 2.25 } },
  ],
};
export default recipe;

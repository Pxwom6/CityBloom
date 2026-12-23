import type { Recipe } from '../kit/recipe';

/** The zigzag-stair tenement: old brick over a corner shop, with an iron stair zigzagging down its front, pots on every landing. */
const recipe: Recipe = {
  v: 1,
  id: 'R103',
  name: 'Zigzag-stair tenement',
  w: 8,
  d: 16,
  paint: {
    wall: 'redbrick',
    wall_alt: 'cream',
    accent: 'teal',
    door: 'teal',
    metal: 'gunmetal',
    awning: 'yellow',
    sign: 'yellow',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 6.6], o: { w: 7.5, d: 2.75, layer: 1 } },

    { p: 'block', at: [0, 0, -3], o: { w: 8, d: 7, h: 3.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.5, -6], o: { w: 8, d: 1, h: 15 } },
    { p: 'block', at: [0, 3.5, -2.5], o: { w: 7.5, d: 6, h: 15, top: 'paving' } },
    { p: 'block', at: [0, 0, 2.75], o: { w: 6, d: 4.5, h: 18.5, top: 'paving' } },
    {
      p: 'flat_cornice',
      at: [0, 3.25, -6.5],
      o: { w: 8, h: 0.35, out: 0.3, style: 'shelf', skin: 'accent' },
    },
    { p: 'flat_cornice', at: [0, 17.75, -6.5], o: { w: 8, h: 1.25, out: 0.75, blocks: 5, skin: 'accent' } },
    {
      p: 'flat_rim',
      at: [0, 18.5, -2.5],
      o: { w: 7.5, d: 6, h: 0.75, sides: 'all but the front', skin: 'accent' },
    },
    {
      p: 'flat_rim',
      at: [0, 18.5, 2.75],
      o: { w: 6, d: 4.5, h: 0.5, sides: 'all but the front', skin: 'accent' },
    },

    // The shop and the flats' own door.
    {
      p: 'shopfront',
      at: [1.15, 0.1, -6.5],
      o: { w: 5, h: 2.75, panes: 2, door: 'right', base: 0.5, skin: 'accent' },
    },
    { p: 'awning', at: [1.25, 3.2, -6.5], o: { w: 4.75, out: 1.1, drop: 0.6, stripes: 7, edge: 0.3 } },
    { p: 'stairs', at: [-2.75, 0, -6.5], o: { w: 1.75, n: 2, rise: 0.4 } },
    { p: 'door', at: [-2.75, 0.3, -6.5], o: { w: 1.5, h: 2.6, glass: 'over' } },

    // Five storeys of windows; the stair down the middle of them.
    { p: 'window', at: [2.9, 4.2, -6.5], o: { w: 1.25, h: 1.9, top: 'arch', sill: true }, up: [5, 3] },
    { p: 'window', at: [-2.9, 4.2, -6.5], o: { w: 1.25, h: 1.9, top: 'arch', sill: true }, up: [5, 3] },
    {
      p: 'window',
      at: [0, 4.2, -6.5],
      o: { w: 1.25, h: 1.9, top: 'arch', frame: 'thin' },
      row: [2, 1.6],
      up: [5, 3],
    },
    { p: 'flat_fire_stair', at: [0, 6.75, -6.5], o: { w: 4, out: 1.1, storeys: 4, ladder: 2 } },
    { p: 'flower_box', at: [2.9, 6.85, -6.5], o: { w: 1.5, flowers: 'awning' }, up: [2, 6] },
    { p: 'flower_box', at: [-2.9, 9.85, -6.5], o: { w: 1.5, flowers: 'sign' }, up: [2, 6] },

    { p: 'window', at: [0, 1.1, 5], turn: 4, o: { w: 1, h: 1.5, frame: 'thin' }, row: [2, 3], up: [6, 3] },
    { p: 'door', at: [0, 0.1, 5], turn: 4, o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [3, 4.1, 2.75], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'window', at: [-3, 4.1, 2.75], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'window', at: [-3.75, 4.1, -2.5], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'block', at: [-1.5, 18.5, 1], o: { w: 2.25, d: 2.5, h: 2.5, skin: 'wall_alt' } },
    { p: 'door', at: [-1.5, 18.6, -0.25], o: { w: 1, h: 2, glass: 'none' } },
    { p: 'washing', at: [1.75, 18.5, -3.5], o: { w: 3.75, h: 2, n: 5 } },
  ],
};
export default recipe;

import type { Recipe, Use } from '../kit/recipe';

/** The curtain theatre: its whole front is a stage, a red curtain drawn back in a gold frame, the scenery tower behind. */
const side = (x: number): Use[] => [
  { p: 'block', at: [x, 0, -7.25], o: { w: 4.25, d: 6, h: 13.5, skin: 'wall_alt', top: 'paving' } },
  { p: 'window', at: [x, 1, -10.25], o: { w: 2, h: 3, top: 'round', frame: 'moulded' }, up: [2, 4.25] },
  { p: 'round_window', at: [x, 10.2, -10.25], o: { r: 1 } },
  { p: 'hs_rim', at: [x, 12.85, -7.25], o: { w: 4.25, d: 6, h: 1.25, out: 0.35, sunk: 0.6 } },
  { p: 'dome', at: [x, 13.5, -7.25], o: { r: 1.75, h: 2, sides: 8, skin: 'metal' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'C123',
  name: 'Curtain theatre',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    accent: 'red',
    awning: 'red',
    sign: 'yellow',
    roof: 'slate',
    door: 'tomato',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    ...side(9),
    ...side(-9),

    // The stage: the foyer's lit doors at the back of it, the curtain in front, the beam over it.
    { p: 'block', at: [0, 0, -1], o: { w: 22, d: 14, h: 13.5, top: 'paving' } },
    { p: 'stairs', at: [0, 0, -8], o: { w: 13.5, n: 2, rise: 0.75, tread: 0.75, skin: 'accent' } },
    {
      p: 'hs_grand_window',
      at: [0, 0.75, -8],
      o: {
        w: 9,
        h: 9.5,
        storeys: 2,
        across: 5,
        top: 'square',
        band: 0.6,
        skin: 'metal',
        floors: 'metal',
        glass: 'shop_glass',
      },
    },
    {
      p: 'hs_stage_curtain',
      at: [0, 0.05, -8.9],
      o: { w: 13.75, h: 10.75, folds: 4, scallops: 7, skin: 'accent' },
    },
    { p: 'block', at: [0, 10.75, -9], o: { w: 13.75, d: 2, h: 2.75, skin: 'wall_alt' } },
    {
      p: 'hs_front_ledge',
      at: [0, 10.75, -10],
      o: { w: 13.75, h: 0.5, out: 0.3, style: 'line', skin: 'metal' },
    },
    {
      p: 'hs_crest',
      at: [0, 13.5, -9.5],
      o: { w: 13.75, h: 2.5, base: 0.5, d: 1, shape: 'arch', skin: 'wall_alt' },
    },
    { p: 'emblem', at: [0, 13.4, -10.1], o: { shape: 'star', size: 2.25, skin: 'metal' } },

    // The scenery tower.
    { p: 'block', at: [0, 13.5, 1.5], o: { w: 14, d: 8.5, h: 7.75, top: 'paving' } },
    { p: 'hs_rim', at: [0, 20.5, 1.5], o: { w: 14, d: 8.5, h: 1.25, out: 0.4, sunk: 0.5 } },
    { p: 'panel', at: [0, 15.5, -2.75], o: { w: 2, h: 4, out: 0.2, skin: 'accent' }, row: [3, 4.25] },

    // The back of the house, the sides and the stage door.
    { p: 'block', at: [0, 0, 8], o: { w: 21.75, d: 4.5, h: 8, skin: 'wall_alt', top: 'metal' } },
    {
      p: 'window',
      at: [11, 1.5, 0],
      turn: 6,
      o: { w: 2, h: 3, top: 'round', frame: 'flat' },
      row: [3, 4],
      up: [2, 5.5],
    },
    {
      p: 'window',
      at: [-11, 1.5, 0],
      turn: 2,
      o: { w: 2, h: 3, top: 'round', frame: 'flat' },
      row: [3, 4],
      up: [2, 5.5],
    },
    { p: 'window', at: [0, 4.75, 10.25], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [5, 4] },
    { p: 'roll_door', at: [5, 0.05, 10.25], turn: 4, o: { w: 4, h: 4, ribs: 4 } },
    { p: 'door', at: [-4, 0.1, 10.25], turn: 4, o: { w: 1.5, h: 2.5 } },
    { p: 'canopy', at: [-4, 2.9, 10.25], turn: 4, o: { w: 2.5, out: 1, h: 0.3, skin: 'awning' } },
  ],
};
export default recipe;

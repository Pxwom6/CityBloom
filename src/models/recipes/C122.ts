import type { Recipe, Use } from '../kit/recipe';

/** The pencil studio: a glass design studio whose flat roof stands on giant pencils, their points coming up through it. */
type Lead = 'awning' | 'sign' | 'accent' | 'roof';
const pencil = (x: number, z: number, h: number, skin: Lead): Use => ({
  p: 'hs_giant_pencil',
  at: [x, 0, z],
  o: { r: 0.75, h, tip: 2.5, skin, lead: skin, foot: 'trim' },
});

const recipe: Recipe = {
  v: 1,
  id: 'C122',
  name: 'Pencil studio',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    accent: 'teal',
    awning: 'yellow',
    sign: 'coral',
    roof: 'blue',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 9.75], o: { w: 14, d: 3.5, of: 'grass', layer: 1 } },

    // The studio, all glass to the street.
    { p: 'block', at: [0, 0, 0.75], o: { w: 13.5, d: 14, h: 14.5, skin: 'wall' } },
    { p: 'shopfront', at: [0, 0.1, -6.25], o: { w: 12.5, h: 3.5, panes: 4, door: 'middle', skin: 'trim' } },
    { p: 'ribbon', at: [0, 5, -6.25], o: { w: 12.5, h: 2.25, runs: 3, frame: 'flat' }, up: [3, 3.15] },

    // The roof on its pencils.
    { p: 'block', at: [0, 14.5, -1.25], o: { w: 15.5, d: 18.5, h: 0.75, skin: 'wall_alt', top: 'paving' } },
    pencil(6.4, -9, 18.5, 'awning'),
    pencil(2.15, -9, 18.5, 'sign'),
    pencil(-2.15, -9, 18.5, 'accent'),
    pencil(-6.4, -9, 18.5, 'roof'),
    { p: 'skylight', at: [0, 15.25, -3], o: { w: 3, d: 2, h: 1 }, row: [3, 4.5] },
    { p: 'air_unit', at: [4, 15.25, 4], o: { w: 2.5, d: 1.5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [6.75, 5, 0.75],
      turn: 6,
      o: { w: 3, h: 2, frame: 'flat' },
      row: [3, 4.25],
      up: [3, 3.15],
    },
    {
      p: 'window',
      at: [-6.75, 5, 0.75],
      turn: 2,
      o: { w: 3, h: 2, frame: 'flat' },
      row: [3, 4.25],
      up: [3, 3.15],
    },
    { p: 'window', at: [6.75, 0.75, 0.75], turn: 6, o: { w: 3, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-6.75, 0.75, 0.75], turn: 2, o: { w: 3, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5, 7.75],
      turn: 4,
      o: { w: 3, h: 2, frame: 'flat' },
      row: [3, 4.25],
      up: [3, 3.15],
    },
    { p: 'door', at: [0, 0.1, 7.75], turn: 4, o: { w: 2, h: 2.5, glass: 'full', leaves: 2 } },
    { p: 'window', at: [0, 0.75, 7.75], turn: 4, o: { w: 2.5, h: 2, frame: 'flat' }, row: [2, 8] },
    { p: 'hedge', at: [0, 0, 11.4], o: { w: 14, h: 1 } },
    { p: 'tree_spot', at: [5, 0, 9.75], o: {} },
    { p: 'parasol', at: [-3, 0.05, 9.75], o: { r: 1 } },
  ],
};
export default recipe;

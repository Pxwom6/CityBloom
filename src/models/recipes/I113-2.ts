import type { Recipe } from '../kit/recipe';

/**
 * The paint works: a row of brim-full vats down its side, each a colour of its own with some of it running
 * over, and a card of the colours over the door.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I113-2',
  name: 'Paint works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'leaf',
    roof: 'slate',
    accent: 'tomato',
    sign: 'marigold',
    awning: 'navy',
    door: 'tomato',
    metal: 'plum',
    wood: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [2.75, 0, -1], o: { w: 9.5, d: 18, h: 6 } },
    {
      p: 'fac_shed_roof',
      at: [2.75, 6, -1],
      o: { shape: 'arch', w: 9.5, d: 18, rise: 2.25, verge: 0.4, seams: 6 },
    },
    { p: 'panel', at: [5.75, 4.4, -10], o: { w: 1.6, h: 1.6, out: 0.15, skin: 'accent' } },
    { p: 'panel', at: [3.75, 4.4, -10], o: { w: 1.6, h: 1.6, out: 0.15, skin: 'wood' } },
    { p: 'panel', at: [1.75, 4.4, -10], o: { w: 1.6, h: 1.6, out: 0.15, skin: 'wall_alt' } },
    { p: 'panel', at: [-0.25, 4.4, -10], o: { w: 1.6, h: 1.6, out: 0.15, skin: 'metal' } },
    { p: 'roll_door', at: [2.75, 0.05, -10], o: { w: 3.75, h: 3.75, ribs: 5, role: 'door' } },
    { p: 'window', at: [6.1, 1.25, -10], o: { w: 1.75, h: 2, bars: 'cross' } },
    { p: 'door', at: [-0.75, 0.05, -10], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [7.5, 2, -1], turn: 6, o: { w: 2.25, h: 2.5, bars: 'grid' }, row: [5, 3.4] },
    { p: 'dock', at: [2.75, 0, 8], turn: 4, o: { w: 6, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [2.75, 1, 8], turn: 4, o: { w: 3.5, h: 3, ribs: 4 } },

    // The vats.
    {
      p: 'fac_paint_vat',
      at: [-5.1, 0, -8.75],
      turn: 1,
      o: { r: 1.6, h: 4, sides: 8, paint: 'accent', skin: 'trim' },
    },
    {
      p: 'fac_paint_vat',
      at: [-5.1, 0, -5],
      turn: 2,
      o: { r: 1.6, h: 4, sides: 8, paint: 'sign', skin: 'trim' },
    },
    {
      p: 'fac_paint_vat',
      at: [-5.1, 0, -1.25],
      turn: 2,
      o: { r: 1.6, h: 4, sides: 8, paint: 'wood', skin: 'trim', drips: 2 },
    },
    {
      p: 'fac_paint_vat',
      at: [-5.1, 0, 2.5],
      turn: 2,
      o: { r: 1.6, h: 4, sides: 8, paint: 'wall_alt', skin: 'trim', drips: 2 },
    },
    {
      p: 'fac_paint_vat',
      at: [-5.1, 0, 6.25],
      turn: 2,
      o: { r: 1.6, h: 4, sides: 8, paint: 'roof', skin: 'trim' },
    },

    // Tins, by the pile.
    {
      p: 'fac_tin_stack',
      at: [-5, 0, 10],
      o: { n: 4, tiers: 3, r: 0.6, h: 0.9, skin: 'trim', band: 'accent' },
    },
    {
      p: 'fac_tin_stack',
      at: [6.25, 0, 10],
      o: { n: 2, tiers: 2, r: 0.6, h: 0.9, skin: 'trim', band: 'sign' },
    },
  ],
};
export default recipe;

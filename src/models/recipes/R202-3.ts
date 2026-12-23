import type { Recipe, Use } from '../kit/recipe';

/** A slab on stilts: a white shelf of flats walking on round legs, a colour to each stack of balconies, a playground on top. */
const body = { w: 15, d: 11, floors: 14, high: 1.75, sill: 0.7 };
const stack = (x: number, skin: string): Use => ({
  p: 'tow_balconies',
  at: [x, 5.25, -4.25],
  o: { w: 4.5, floors: 14, wall: 0.5, out: 1.4, skin, walls: 'trim', door: 3.25 },
});

const recipe: Recipe = {
  v: 1,
  id: 'R202-3',
  name: 'Slab on stilts',
  w: 16,
  d: 24,
  paint: { wall: 'mint', accent: 'marigold', sign: 'yellow', awning: 'blue', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 0.5], o: { w: 15, d: 13, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -9], o: { w: 4, d: 6, of: 'paving', layer: 1 } },

    // Legs, and a small glass hall between them.
    { p: 'turret', at: [0, 0, -3.25], o: { r: 0.75, h: 5.25, sides: 6, skin: 'trim' }, row: [4, 4.5] },
    { p: 'turret', at: [0, 0, 5.25], o: { r: 0.75, h: 5.25, sides: 6, skin: 'trim' }, row: [4, 4.5] },
    { p: 'block', at: [0, 0, 1], o: { w: 7, d: 6, h: 5.25, skin: 'accent' } },
    { p: 'shopfront', at: [0, 0.1, -2], o: { w: 6, h: 3.25, panes: 2, door: 'middle', base: 0.25 } },
    { p: 'window', at: [0, 1, 4], turn: 4, o: { w: 2, h: 2.25 }, row: [2, 3] },

    // Fourteen storeys: deep balconies on the front, windows behind.
    {
      p: 'tow_floors',
      at: [0, 5.25, 1.25],
      o: { ...body, win: 2.5, apart: 4.75, on: 'back', bars: 'middle', life: 'both', edge: 'hedge' },
    },
    { p: 'tow_floors', at: [0, 5.25, 1.25], o: { ...body, win: 1.5, apart: 3.5, on: 'sides' } },
    stack(5, 'accent'),
    stack(0, 'sign'),
    stack(-5, 'awning'),

    // The roof: a white funnel, a painted hut, a parasol.
    {
      p: 'taper_tower',
      at: [4.25, 47.25, 2.5],
      o: { r: 2, h: 6, lean: 0.15, stripes: 1, skin: 'trim', sides: 8 },
    },
    { p: 'block', at: [-3.5, 47.25, 2], o: { w: 5.5, d: 5, h: 3, skin: 'accent' } },
    { p: 'dome', at: [-3.5, 50.25, 2], o: { r: 2.25, h: 1.5, sides: 8, skin: 'sign' } },
    { p: 'parasol', at: [0.75, 47.25, -1.75], o: { r: 1.75, skin: 'awning' } },

    { p: 'hedge', at: [5.25, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'hedge', at: [-5.25, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'tree_spot', at: [-5.5, 0, 9.75] },
    { p: 'tree_spot', at: [5.5, 0, 9.75] },
    { p: 'tree_spot', at: [5.5, 0, -8.5] },
  ],
};
export default recipe;

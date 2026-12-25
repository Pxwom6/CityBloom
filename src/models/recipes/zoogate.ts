import type { Recipe } from '../kit/recipe';

/** Two giraffes as tall as houses either side of the way in, ZOO in letters between them, and somewhere to buy a ticket. */
const recipe: Recipe = {
  v: 1,
  id: 'zoogate',
  name: 'Two giraffes and three letters',
  w: 32,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'leaf',
    awning: 'red',
    sign: 'yellow',
    wood: 'oak',
    metal: 'navy',
    trim: 'snow',
    door: 'cocoa',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 16, of: 'paving' } },
    // The way in, and the letters over it.
    { p: 'pillars', at: [0, 0, -2], o: { w: 10, n: 2, r: 0.75, h: 6, style: 'post', skin: 'accent' } },
    { p: 'block', at: [0, 5.5, -2], o: { w: 12, d: 1.5, h: 1, skin: 'accent' } },
    // (On a board, front and back: it says ZOO from the street and from inside.)
    { p: 'block', at: [0, 6.5, -2], o: { w: 11.5, d: 0.5, h: 4.5, skin: 'metal' } },
    { p: 'zoo_letters', at: [0, 6.75, -2.5], o: { h: 4, d: 0.5, c: 'trim' } },
    { p: 'zoo_letters', at: [0, 6.75, -1.5], turn: 4, o: { h: 4, d: 0.5, c: 'trim' } },
    { p: 'bunting', at: [0, 5.4, -2.8], o: { w: 8.5, n: 9, sag: 0.75 } },
    { p: 'zoo_giraffe', at: [11.75, 0.05, -1.5], turn: 4, o: { h: 10.5 } },
    { p: 'zoo_giraffe', at: [-11.75, 0.05, -1.5], o: { h: 10.5, scarf: 'accent' } },
    // Tickets.
    { p: 'block', at: [6.75, 0, 3.75], o: { w: 4, d: 4, h: 2.75 } },
    { p: 'cone_roof', at: [6.75, 2.75, 3.75], o: { r: 2.75, rise: 2.5, sides: 8, finial: 'sign' } },
    { p: 'arched_shop', at: [6.75, 0.75, 1.75], o: { w: 2, h: 1.75 } },
    { p: 'awning', at: [6.75, 2.65, 1.75], o: { w: 3.5, out: 1, stripes: 5 } },
    { p: 'arched_shop', at: [4.75, 0.75, 3.75], turn: 2, flip: true, o: { w: 2, h: 1.75 } },
    { p: 'door', at: [6.75, 0.1, 5.75], turn: 4 },
    { p: 'block', at: [-6.75, 0, 3.75], o: { w: 4, d: 4, h: 2.75 } },
    { p: 'cone_roof', at: [-6.75, 2.75, 3.75], o: { r: 2.75, rise: 2.5, sides: 8, finial: 'sign' } },
    { p: 'arched_shop', at: [-6.75, 0.75, 1.75], o: { w: 2, h: 1.75 } },
    { p: 'awning', at: [-6.75, 2.65, 1.75], o: { w: 3.5, out: 1, stripes: 5 } },
    { p: 'arched_shop', at: [-4.75, 0.75, 3.75], turn: 2, o: { w: 2, h: 1.75 } },
    { p: 'door', at: [-6.75, 0.1, 5.75], turn: 4 },
    // Hedges and flowers along the front, and flags.
    { p: 'hedge', at: [11.5, 0.05, -6.5], o: { w: 8, h: 1, d: 1 } },
    { p: 'hedge', at: [-11.5, 0.05, -6.5], o: { w: 8, h: 1, d: 1 } },
    { p: 'civ_flower_rows', at: [11.5, 0.05, 6], o: { w: 5, d: 2.5, rows: 2 } },
    { p: 'civ_flower_rows', at: [-11.5, 0.05, 6], o: { w: 5, d: 2.5, rows: 2 } },
    { p: 'civ_flag', at: [15, 0, -7], o: { h: 7, w: 2.25 } },
    { p: 'civ_flag', at: [-15, 0, -7], flip: true, o: { h: 7, w: 2.25 } },
    { p: 'column', at: [0, 0.05, -6.75], o: { h: 2.5, skin: 'wood' }, row: [2, 10.5] },
    { p: 'shop_lantern', at: [5.25, 2.5, -6.75], o: { r: 0.5, skin: 'metal' } },
    { p: 'shop_lantern', at: [-5.25, 2.5, -6.75], o: { r: 0.5, skin: 'metal' } },
  ],
};
export default recipe;

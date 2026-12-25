import type { Recipe } from '../kit/recipe';

/** A kiosk under an ice cream bigger than itself, and tables in the shade. */
const recipe: Recipe = {
  v: 1,
  id: 'zoosnacks',
  name: 'The giant ice cream',
  w: 16,
  d: 16,
  paint: {
    wall: 'blush',
    wall_alt: 'ivory',
    roof: 'terracotta',
    accent: 'flamingo',
    awning: 'red',
    sign: 'yellow',
    wood: 'waffle',
    metal: 'teal',
    trim: 'snow',
    door: 'plum',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 3], o: { w: 7, d: 4.5, h: 3, corner: 'round', r: 1 } },
    {
      p: 'band',
      at: [0, 3, 3],
      o: { w: 7, d: 4.5, corner: 'round', r: 1, style: 'cornice', h: 0.4, out: 0.25, skin: 'accent' },
    },
    { p: 'arched_shop', at: [0, 0.9, 0.75], o: { w: 4, h: 1.75, board: 0, skin: 'trim' } },
    { p: 'awning', at: [0, 2.9, 0.75], o: { w: 5.5, out: 1.5, stripes: 7 } },
    { p: 'window', at: [0, 1, 5.25], turn: 4, o: { w: 1.25, h: 1.25 }, row: [2, 2.5] },
    { p: 'window', at: [3.5, 1, 3], turn: 2, o: { w: 1.25, h: 1.25, top: 'round' } },
    { p: 'door', at: [-3.5, 0.1, 3], turn: 2, flip: true, o: { w: 1.25, h: 2.25 } },
    { p: 'zoo_icecream', at: [0, 3.35, 3], o: { h: 6, a: 'accent', scoops: 3 } },
    { p: 'parasol', at: [0, 0.05, -3.75], o: { r: 1.75, skin: 'awning' }, row: [2, 9.5] },
    { p: 'civ_ball', at: [0, 0.05, -5.6], o: { r: 0.35, sides: 6, skin: 'sign' }, row: [2, 9.5] },
    { p: 'civ_ball', at: [0, 0.05, -3], o: { r: 0.35, sides: 6, skin: 'accent' }, row: [2, 6] },
    { p: 'planter', at: [0, 0.05, 6.75], o: { w: 1.5, d: 1.5, of: 'accent' }, row: [2, 13.5] },
    { p: 'column', at: [7.2, 0.05, -7.2], o: { h: 2.5, skin: 'metal' } },
    { p: 'shop_lantern', at: [7.2, 2.5, -7.2], o: { r: 0.45, skin: 'metal' } },
  ],
};
export default recipe;

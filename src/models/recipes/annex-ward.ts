import type { Recipe } from '../kit/recipe';

/** A new ward: big windows to lie and look out of, a teal roof, and flowers at the sills. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-ward',
  name: 'New ward',
  w: 9,
  d: 8,
  paint: { wall: 'ivory', accent: 'teal', awning: 'red', sign: 'sunflower', door: 'teal', metal: 'tomato' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'grass' } },
    { p: 'block', at: [0, 0, 0.25], o: { w: 8, d: 6.25, h: 4 } },
    {
      p: 'hat_roof',
      at: [0, 4, 0.25],
      o: { w: 8, d: 6.25, rise: 1.75, eave: 0.4, courses: 0, skin: 'accent', edge: 'trim' },
    },
    { p: 'window', at: [2.6, 1.25, -2.85], o: { w: 1.75, h: 2, frame: 'flat' } },
    { p: 'window', at: [-2.6, 1.25, -2.85], o: { w: 1.75, h: 2, frame: 'flat' } },
    { p: 'flower_box', at: [0, 1, -2.85], o: { w: 1.75, skin: 'trim', flowers: 'awning' }, row: [2, 5.2] },
    { p: 'door', at: [0, 0.1, -2.85], o: { w: 1.5, h: 2.5, glass: 'full' } },
    { p: 'civ_badge', at: [0, 3.4, -2.85], o: { shape: 'heart', s: 1.25, out: 0.2, skin: 'awning' } },
    { p: 'window', at: [4, 1.25, 0.25], turn: 6, o: { w: 1.75, h: 2, frame: 'flat' }, row: [2, 2.75] },
    { p: 'window', at: [-4, 1.25, 0.25], turn: 2, o: { w: 1.75, h: 2, frame: 'flat' }, row: [2, 2.75] },
    { p: 'window', at: [0, 1.25, 3.4], turn: 4, o: { w: 1.75, h: 2, frame: 'flat' }, row: [3, 2.5] },
  ],
};
export default recipe;

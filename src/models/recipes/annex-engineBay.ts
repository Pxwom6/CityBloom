import type { Recipe } from '../kit/recipe';

/** One more engine bay: a red door as big as the station's own, in the same white stone and brick. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-engineBay',
  name: 'Extra engine bay',
  w: 9,
  d: 8,
  paint: { wall: 'redbrick', accent: 'tomato', awning: 'red', sign: 'sunflower', door: 'tomato' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'asphalt' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 8, d: 6, h: 4.75 } },
    {
      p: 'hat_roof',
      at: [0, 4.75, 0.5],
      o: { w: 8, d: 6, rise: 1.75, eave: 0.4, courses: 0, skin: 'accent', edge: 'trim' },
    },
    { p: 'panel', at: [0, 0, -2.5], o: { w: 3.75, h: 4.5, out: 0.2, skin: 'trim' }, row: [2, 3.9] },
    { p: 'roll_door', at: [0, 0.05, -2.7], o: { w: 3, h: 3.75, ribs: 4 }, row: [2, 3.9] },
    {
      p: 'window',
      at: [4, 1.5, 0.5],
      turn: 6,
      o: { w: 1.5, h: 2, frame: 'flat', top: 'arch' },
      row: [2, 2.75],
    },
    {
      p: 'window',
      at: [-4, 1.5, 0.5],
      turn: 2,
      o: { w: 1.5, h: 2, frame: 'flat', top: 'arch' },
      row: [2, 2.75],
    },
    {
      p: 'window',
      at: [0, 1.5, 3.5],
      turn: 4,
      o: { w: 1.5, h: 2, frame: 'flat', top: 'arch' },
      row: [3, 2.5],
    },
  ],
};
export default recipe;

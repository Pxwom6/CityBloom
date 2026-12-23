import type { Recipe } from '../kit/recipe';

/**
 * The cinema: a canopy that is all light, a tall fin of stars over it, and the big dark hall behind.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C013',
  name: 'Cinema',
  w: 16,
  d: 16,
  paint: {
    wall: 'oat',
    wall_alt: 'rose',
    awning: 'red',
    sign: 'yellow',
    accent: 'tomato',
    door: 'plum',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 3], o: { w: 14, d: 9, h: 7, skin: 'wall_alt', top: 'metal' } },
    { p: 'roof_kerb', at: [0, 7, 3], o: { w: 14, d: 9 } },
    {
      p: 'block',
      at: [0, 0, -2.75],
      o: { w: 14.5, d: 4.5, h: 5.75, corner: 'round', which: 'front', r: 2.25, top: 'paving' },
    },
    {
      p: 'band',
      at: [0, 5.35, -2.75],
      o: { w: 14.5, d: 4.5, corner: 'round', which: 'front', r: 2.25, h: 0.5, out: 0.2 },
    },
    { p: 'step_gable', at: [0, 5.75, -4.5], o: { w: 8, h: 2.75, steps: 3, d: 0.75 } },
    { p: 'fin_sign', at: [0, 3.9, -4.85], o: { h: 6.25, out: 1.75, stars: 3 } },

    // The front: the canopy, the doors under it, the posters.
    { p: 'film_canopy', at: [0, 3.05, -5], o: { w: 9.5, out: 2.5, h: 1.25, lamps: 10 } },
    {
      p: 'top_light_front',
      at: [0, 0.1, -5],
      o: { w: 7.5, h: 2.75, panes: 3, door: 'middle', skin: 'trim', base: 0 },
    },
    { p: 'window', at: [4.6, 0.75, -5], o: { w: 1.25, h: 2, frame: 'deep', bars: 'none', sill: false } },
    { p: 'window', at: [-4.6, 0.75, -5], o: { w: 1.25, h: 2, frame: 'deep', bars: 'none', sill: false } },
    { p: 'window', at: [5, 3.75, -5], o: { w: 0.75, h: 1.5 } },
    { p: 'window', at: [-5, 3.75, -5], o: { w: 0.75, h: 1.5 } },

    // The sides and the back.
    { p: 'pier', at: [7, 0, 3.5], turn: 6, o: { w: 0.75, h: 6.5, top: 'flat', skin: 'trim' }, row: [3, 3] },
    { p: 'pier', at: [-7, 0, 3.5], turn: 2, o: { w: 0.75, h: 6.5, top: 'flat', skin: 'trim' }, row: [3, 3] },
    { p: 'window', at: [7, 3.75, 3.5], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 3] },
    { p: 'window', at: [-7, 3.75, 3.5], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 3] },
    { p: 'door', at: [4, 0.1, 7.5], turn: 4, o: { w: 2, h: 2.5, leaves: 2 } },
    { p: 'door', at: [-4, 0.1, 7.5], turn: 4, o: { w: 2, h: 2.5, leaves: 2 } },
    { p: 'window', at: [0, 3.75, 7.5], turn: 4, o: { w: 1.25, h: 1.5 }, row: [3, 3.5] },
    { p: 'air_unit', at: [3.5, 7, 4], o: { w: 2.5, d: 2, h: 1.25 } },
    { p: 'planter', at: [6.4, 0, -6.6], o: { w: 1.75, d: 1 } },
    { p: 'planter', at: [-6.4, 0, -6.6], o: { w: 1.75, d: 1 } },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/** The picture-frame house: a white box lifted off the ground, its whole front one window in a bright frame. */
const recipe: Recipe = {
  v: 1,
  id: 'R022-3',
  name: 'Picture-frame house',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'gravel',
    door: 'sunflower',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [1.75, 0, -5.1], o: { w: 2.75, d: 5.75, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-1.4, 0, -5.1], o: { w: 1.25, d: 5.75, of: 'paving', layer: 1 } },
    { p: 'topiary', at: [-3.1, 0, -5.5], o: { shape: 'ball', r: 0.5, h: 1.25 } },
    { p: 'topiary', at: [-3.1, 0, -7.1], o: { shape: 'ball', r: 0.5, h: 1.25 } },

    // Stone below, set back; the white box above.
    { p: 'block', at: [0, 0, 1], o: { w: 5.75, d: 6.5, h: 2.9, skin: 'accent' } },
    { p: 'block', at: [0, 2.9, 0.75], o: { w: 6.75, d: 7.25, h: 3.35, top: 'paving' } },
    {
      p: 'picture_frame',
      at: [0, 2.9, -2.875],
      o: { w: 6.75, h: 3.5, out: 1.25, wide: 0.35, runs: 3, skin: 'awning' },
    },
    { p: 'pillars', at: [0, 0, -3.6], o: { w: 6.25, n: 2, h: 2.9, style: 'post' } },
    { p: 'roll_door', at: [1.5, 0.05, -2.25], o: { w: 2.5, h: 2.25, role: 'trim' } },
    { p: 'door', at: [-1.4, 0.1, -2.25], o: { w: 1.25, h: 2.5, glass: 'full' } },

    // The terrace on the roof.
    { p: 'low_wall', at: [3.2, 6.25, 0.75], turn: 2, o: { w: 7.25, h: 0.75, skin: 'wall' } },
    { p: 'low_wall', at: [-3.2, 6.25, 0.75], turn: 2, o: { w: 7.25, h: 0.75, skin: 'wall' } },
    { p: 'low_wall', at: [0, 6.25, 4.2], o: { w: 6.25, h: 0.75, skin: 'wall' } },
    { p: 'parasol', at: [1, 6.25, 1], o: { r: 1 } },
    { p: 'planter', at: [-1.9, 6.25, 2.5], o: { w: 1.5, d: 1.5, h: 0.5, skin: 'trim', tall: 0.75 } },

    { p: 'ribbon', at: [3.375, 3.75, 0.9], turn: 6, o: { w: 5, h: 1.5, runs: 2 } },
    { p: 'ribbon', at: [-3.375, 3.75, 0.9], turn: 2, o: { w: 5, h: 1.5, runs: 2 } },
    { p: 'window', at: [-2.875, 0.8, 1], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3] },
    { p: 'window', at: [0, 3.6, 4.375], turn: 4, o: { w: 1.75, h: 2 }, row: [2, 3] },
    { p: 'door', at: [0, 0.1, 4.25], turn: 4, o: { w: 1.25, h: 2.4, glass: 'full' } },
    { p: 'window', at: [0, 0.8, 4.25], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'ground', at: [0, 0, 6.4], o: { w: 6, d: 2.75, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6.4], o: { w: 5, d: 1.75, of: 'water', layer: 2 } },
  ],
};
export default recipe;

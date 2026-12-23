import type { Recipe } from '../../kit/recipe';

/** The shop in disguise: a hat, joke glasses and a moustache, a raincoat with its collar up, and an awning so that nobody asks. */
const recipe: Recipe = {
  v: 1,
  id: 'spyagency',
  name: 'Shop in disguise',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'coal',
    wood: 'waffle',
  },
  pieces: [
    // (The ramp goes down into the ground, so the ground is laid round it.)
    { p: 'ground', at: [-2, 0, 0], o: { w: 20, d: 24, of: 'paving' } },
    { p: 'ground', at: [10, 0, -10.5], o: { w: 4, d: 3, of: 'asphalt' } },
    { p: 'ground', at: [10, 0, 7.5], o: { w: 4, d: 9, of: 'paving' } },
    { p: 'war_ramp', at: [10, 0, -3], o: { w: 4, l: 12, down: 2.75, door: 'accent' } },

    // The raincoat, over a shop like any other.
    { p: 'block', at: [-1.5, 0, 2], o: { w: 14, d: 11, h: 9, skin: 'wall_alt' } },
    { p: 'shopfront', at: [-1.5, 0.1, -3.5], o: { w: 9, h: 2.75 } },
    { p: 'awning', at: [-1.5, 3.85, -3.5], o: { w: 10, out: 1.75, stripes: 9 } },
    { p: 'war_coat', at: [-1.5, 4.5, -3.5], o: { w: 14, h: 4.25, skin: 'accent', belt: 'metal' } },

    // His face and his hat.
    { p: 'block', at: [-1.5, 9, 2], o: { w: 10.5, d: 9.5, h: 7.75, skin: 'wood' } },
    { p: 'war_disguise', at: [-1.5, 8.85, -2.75], o: { w: 9.5 } },
    { p: 'war_hat', at: [-1.5, 16.5, 2], o: { w: 18, d: 16.5, h: 5.5 } },
    { p: 'war_dish', at: [3, 20, 5], turn: 4, o: { r: 1.75, arm: 1 } },
    { p: 'war_dish', at: [-5.5, 20, 5], turn: 4, o: { r: 1.75, arm: 1 } },

    {
      p: 'window',
      at: [-8.5, 1.5, 2],
      turn: 2,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [3, 3],
      up: [2, 3.5],
    },
    {
      p: 'window',
      at: [5.5, 1.5, 4],
      turn: 6,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [2, 3],
      up: [2, 3.5],
    },
    { p: 'window', at: [-1.5, 5, 7.5], turn: 4, o: { w: 1.5, h: 2, frame: 'flat' }, row: [4, 3] },
    { p: 'window', at: [-1.5, 11, 6.75], turn: 4, o: { w: 1.5, h: 2, frame: 'flat' }, row: [3, 3] },
    { p: 'door', at: [-1.5, 0.1, 7.5], turn: 4, o: { w: 1.5, h: 2.5 } },
    { p: 'civ_flag', at: [-8.75, 0.05, -9.5], o: { h: 7, w: 2.25 } },
    { p: 'tree_spot', at: [-10, 0, 9.75] },
  ],
};
export default recipe;

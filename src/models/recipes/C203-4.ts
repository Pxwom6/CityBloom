import type { Recipe } from '../kit/recipe';

/** The lava lamp: glass that bulges and draws in over a metal foot, great soft blobs glowing on their way up. */
const recipe: Recipe = {
  v: 1,
  id: 'C203-4',
  name: 'Lava-lamp tower',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    glass: 'navy',
    shop_glass: 'marigold',
    accent: 'plum',
    door: 'navy',
    awning: 'poppy',
    sign: 'marigold',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    {
      p: 'off_floors',
      at: [0, 0, 1.5],
      o: {
        w: 21,
        d: 19,
        h: 6,
        rows: 1,
        pane: 4,
        foot: 0.6,
        head: 1.2,
        band: 0.1,
        on: 'not_front',
        glass: 'glass',
        skin: 'wall_alt',
        lip: 0.6,
        lipOut: 0.4,
      },
    },
    { p: 'shopfront', at: [5.25, 0.1, -8], o: { w: 9.5, h: 4.25, panes: 4, door: 'left' } },
    { p: 'shopfront', at: [-5.25, 0.1, -8], o: { w: 9.5, h: 4.25, panes: 4, door: 'right' } },
    { p: 'canopy', at: [0, 4.75, -8], o: { w: 16, out: 2 } },
    { p: 'again_lava_lamp', at: [0, 6, 1.5], o: { r: 8.75, h: 84, rows: 12, lively: true } },
    { p: 'tree_spot', at: [9.5, 0, -10.5] },
    { p: 'tree_spot', at: [-9.5, 0, -10.5] },
    { p: 'planter', at: [0, 0, -10.75], o: { w: 5, d: 1, of: 'awning', skin: 'trim' } },
  ],
};
export default recipe;

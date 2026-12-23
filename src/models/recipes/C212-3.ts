import type { Recipe } from '../kit/recipe';

/** The rolled newspaper: a great roll of print standing on its end, a red band round it, its loose edge the way in. */
const recipe: Recipe = {
  v: 1,
  id: 'C212-3',
  name: 'Rolled newspaper tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'oat',
    glass: 'gunmetal',
    shop_glass: 'shopglass',
    accent: 'tomato',
    door: 'coal',
    metal: 'coal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    {
      p: 'off_floors',
      at: [0, 0, 3],
      o: {
        w: 14.5,
        d: 15.5,
        h: 5.5,
        corner: 'round',
        r: 5,
        rows: 1,
        pane: 3,
        foot: 0.6,
        head: 1.2,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'wall_alt',
        lip: 0.6,
        lipOut: 0.4,
        lipSkin: 'accent',
      },
    },
    { p: 'shopfront', at: [0, 0.1, -4.75], o: { w: 4.25, h: 4, panes: 2, door: 'middle' } },
    { p: 'off_paper_roll', at: [0, 5.5, 3], o: { r: 6, h: 52, rows: 12, layer: 1.25 } },
    {
      p: 'off_ledge',
      at: [0, 26, 3],
      o: { w: 14, d: 14, corner: 'tube', sides: 16, h: 1.75, out: 0.15, skin: 'accent' },
    },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 3.5, d: 1, of: 'accent', skin: 'metal' } },
  ],
};
export default recipe;

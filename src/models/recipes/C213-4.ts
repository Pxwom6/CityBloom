import type { Recipe } from '../kit/recipe';

/** The page: a tower ruled like writing paper, one top corner turned down to its coloured back. */
const recipe: Recipe = {
  v: 1,
  id: 'C213-4',
  name: 'Dog-eared tower',
  w: 16,
  d: 24,
  paint: { wall: 'white', wall_alt: 'rose', glass: 'teal', accent: 'tomato', door: 'teal', awning: 'red' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    {
      p: 'off_floors',
      at: [0, 0, 2],
      o: {
        w: 14.5,
        d: 17,
        h: 6.5,
        rows: 1,
        pane: 3.5,
        foot: 0.6,
        head: 1.2,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'wall_alt',
        lip: 0.6,
        lipOut: 0.4,
      },
    },
    { p: 'shopfront', at: [0, 0.1, -6.5], o: { w: 13.5, h: 4.25, panes: 5, door: 'middle' } },
    { p: 'canopy', at: [0, 4.75, -6.5], o: { w: 14, out: 2, skin: 'trim' } },
    {
      p: 'off_page_slab',
      at: [0, 6.5, 2.25],
      o: { w: 12.5, d: 13, h: 87.5, turn: 8.5, rows: 21, para: 5, pane: 2.75, foot: 0.5, back: 'none' },
    },
    // The margin line, down the left of the page.
    {
      p: 'off_fins',
      at: [4.75, 6.5, -4.25],
      o: { w: 1, n: 1, h: 76, wide: 0.35, out: 0.2, deep: 0.1, slant: 0, skin: 'accent' },
    },
    { p: 'air_unit', at: [-3, 94, 4], o: { w: 3, d: 2.5, h: 1.5 } },
    { p: 'water_tank', at: [-3, 94, 0] },
    { p: 'tree_spot', at: [5.5, 0, -10.5] },
    { p: 'tree_spot', at: [-5.5, 0, -10.5] },
    { p: 'planter', at: [0, 0, -10.75], o: { w: 4, d: 1, of: 'accent', skin: 'trim' } },
  ],
};
export default recipe;

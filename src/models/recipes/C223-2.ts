import type { Recipe } from '../kit/recipe';

/** The bishop: a tower turned like a chess piece, with a slot of light across its head. */
const recipe: Recipe = {
  v: 1,
  id: 'C223-2',
  name: 'Chess-bishop tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    glass: 'gunmetal',
    shop_glass: 'shopglass',
    accent: 'walnut',
    door: 'walnut',
    awning: 'red',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    {
      p: 'off_floors',
      at: [0, 0, 2.5],
      o: {
        w: 15.5,
        d: 16,
        h: 6,
        corner: 'tube',
        sides: 12,
        rows: 1,
        cols: 1,
        colsSide: 1,
        side: 0.4,
        foot: 0.6,
        head: 1.1,
        band: 0.1,
        glass: 'shop_glass',
        skin: 'accent',
        lip: 0.6,
        lipOut: 0.2,
      },
    },
    { p: 'off_portal', at: [0, 0, -5.2], o: { w: 3.75, h: 5.25, out: 1.25, top: 'round' } },
    { p: 'off_bishop', at: [0, 6, 2.5], o: { r: 7.25, h: 84, rows: 11 } },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 3.5, d: 1, of: 'awning', skin: 'trim' } },
  ],
};
export default recipe;

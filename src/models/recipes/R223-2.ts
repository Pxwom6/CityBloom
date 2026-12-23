import type { Recipe } from '../kit/recipe';

/** The planet: a slim round tower holding up a great lit globe with a tilted golden ring. */
const recipe: Recipe = {
  v: 1,
  id: 'R223-2',
  name: 'Planet on a tower',
  w: 16,
  d: 24,
  paint: { wall: 'white', accent: 'plum', metal: 'sunflower', awning: 'blue', door: 'navy', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.5,
        d: 14.5,
        plan: 'tube',
        sides: 12,
        floors: 1,
        storey: 5,
        win: 2.5,
        high: 3,
        sill: 0.75,
        skin: 'trim',
        bars: 'middle',
        on: 'not_front',
        cornice: 0.7,
        edge: 'hedge',
      },
    },
    { p: 'door', at: [0, 0.1, -6.5], o: { w: 2.5, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'canopy', at: [0, 3.75, -6.5], o: { w: 4, out: 2, h: 0.5, skin: 'accent' } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        w: 10.5,
        d: 10.5,
        plan: 'tube',
        sides: 12,
        floors: 17,
        win: 2,
        high: 2,
        sill: 0.6,
        frame: 'strip',
        frameSkin: 'trim',
        bars: 'middle',
        cornice: 0.9,
        out: 0.6,
        edge: 'hedge',
      },
    },
    {
      p: 'tow_planet',
      at: [0, 56, 0.5],
      o: { r: 5.75, ring: 7.9, wide: 1.5, neck: 3.5, tilt: 24, ringSkin: 'metal', skin: 'accent' },
    },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;

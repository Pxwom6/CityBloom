import type { Recipe } from '../kit/recipe';

/** A round stair tower: a slim pale slab, and a sunny tube at its corner that climbs past the roof into a red hat. */
const body = { w: 11.5, d: 15, floors: 21, win: 2, high: 1.75, sill: 0.7 };

const recipe: Recipe = {
  v: 1,
  id: 'R203-3',
  name: 'Round stair tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'mint',
    wall_alt: 'honey',
    accent: 'tomato',
    roof: 'terracotta',
    awning: 'red',
    door: 'teal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [-2, 0, -9], o: { w: 8, d: 6, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [-1.5, 0, 1.5],
      o: {
        w: 11,
        d: 14.5,
        floors: 1,
        storey: 3.75,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 4.25,
        on: 'sides',
        frame: 'none',
        bars: 'middle',
        skin: 'trim',
      },
    },
    { p: 'shopfront', at: [-2.75, 0.1, -5.75], o: { w: 6, h: 3, panes: 2, door: 'middle', base: 0.25 } },
    { p: 'canopy', at: [-2.75, 3.2, -5.75], o: { w: 6.5, out: 2.25, h: 0.45, skin: 'accent' } },
    { p: 'window', at: [-1.5, 0.9, 8.75], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [3, 3.5] },

    {
      p: 'tow_floors',
      at: [-1.5, 3.75, 1.5],
      o: { ...body, apart: 3.5, on: 'back', cornice: 1, out: 0.45, edge: 'hedge', bars: 'middle' },
    },
    { p: 'tow_floors', at: [-1.5, 3.75, 1.5], o: { ...body, apart: 4, on: 'sides' } },
    {
      p: 'tow_balconies',
      at: [-3.1, 3.75, -6],
      o: { w: 3.5, bays: 2, floors: 20, out: 1.4, wall: 0.5, skin: 'accent', walls: 'trim', door: 2.5 },
    },

    // The stair: a tube of eight sides with a tall window in each at every other landing.
    {
      p: 'tow_floors',
      at: [4.25, 0, -5],
      o: {
        plan: 'tube',
        w: 7,
        d: 7,
        sides: 8,
        floors: 12,
        storey: 6,
        over: 3,
        win: 1.25,
        high: 4,
        sill: 1,
        skin: 'wall_alt',
        frame: 'none',
      },
    },
    { p: 'turret_band', at: [4.25, 74.5, -5], o: { r: 3.25, h: 1, out: 0.4, sides: 8 } },
    {
      p: 'cone_roof',
      at: [4.25, 75.5, -5],
      o: { r: 3.25, rise: 6, eave: 0.4, courses: 2, skin: 'accent', finial: 'sign' },
    },

    { p: 'hedge', at: [-6, 0, -11.25], o: { w: 3, h: 0.75 } },
    { p: 'tree_spot', at: [6, 0, 7.5] },
    { p: 'tree_spot', at: [-4, 0, 10.5] },
    { p: 'tree_spot', at: [6, 0, -10.5] },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/**
 * A house drawn out to eighty metres: a steep tiled gable to the street with chimneys on its ridge, and one bay of
 * windows that runs from the door up to it. Quiet, and its roof takes the game's colours, since it stands by the dozen.
 */
const body = { w: 13.5, d: 15, floors: 20, win: 1.75, high: 1.75, sill: 0.7 };

const recipe: Recipe = {
  v: 1,
  id: 'R203-6',
  name: 'Tall gabled house',
  w: 16,
  d: 24,
  paint: {
    wall: 'cream',
    wall_alt: 'oat',
    accent: 'terracotta',
    roof: 'terracotta',
    awning: 'teal',
    door: 'teal',
    sign: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.75], o: { w: 6, d: 4.5, of: 'paving', layer: 1 } },

    // The hall.
    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.25,
        d: 15.75,
        floors: 1,
        storey: 4.5,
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
    { p: 'door', at: [0, 0.05, -8.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'canopy', at: [0, 3.5, -8.5], o: { w: 4.5, out: 1.6, h: 0.4, skin: 'awning' } },
    { p: 'window', at: [4.75, 0.85, -7.4], o: { w: 2.25, h: 2.25, bars: 'middle' } },
    { p: 'window', at: [-4.75, 0.85, -7.4], o: { w: 2.25, h: 2.25, bars: 'middle' } },
    { p: 'window', at: [0, 0.9, 8.4], turn: 4, o: { w: 2.25, h: 2.25, frame: 'flat' }, row: [3, 4] },

    // Twenty storeys, a pale line every fifth, and the bay.
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, apart: 3.25, on: 'not_front', frame: 'card', lines: 5, cornice: 0.75 },
    },
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, apart: 3.25, on: 'front', frame: 'card', gap: 6, life: 'boxes' },
    },
    {
      p: 'tow_floors',
      at: [0, 0, -7.4],
      o: {
        w: 5.25,
        d: 2.25,
        floors: 1,
        storey: 4.5,
        on: 'back',
        skin: 'trim',
        frame: 'none',
      },
    },
    {
      p: 'tow_floors',
      at: [0, 4.5, -7.4],
      o: { w: 5.25, d: 2.25, floors: 20, win: 2, high: 1.9, sill: 0.6, fill: true, on: 'front', frame: 'floor', skin: 'wall_alt' }, // prettier-ignore
    },
    { p: 'fac_shed_roof', at: [0, 64.5, -7.4], o: { w: 5.25, d: 2.25, rise: 2.6, eave: 0.35, verge: 0.4, seams: 0, ends: 'wall_alt' } }, // prettier-ignore

    // The gable, its dormers and its chimneys.
    {
      p: 'house_roof',
      at: [0, 64.5, 0.5],
      o: { shape: 'pitched', w: 13.5, d: 15, rise: 8, eave: 0.6, verge: 0.5, thick: 0.5, courses: 3 },
    },
    { p: 'round_window', at: [0, 69, -7], o: { r: 1, bars: 'cross' } },
    { p: 'window', at: [0, 66, 8], turn: 4, o: { w: 1.75, h: 2, frame: 'flat' }, row: [2, 3.25] },
    { p: 'chimney', at: [0, 71, 4], o: { w: 1.5, d: 2, h: 5, pots: 2 } },
    { p: 'chimney', at: [0, 71, -2.5], o: { w: 1.5, d: 2, h: 5, pots: 2 } },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;

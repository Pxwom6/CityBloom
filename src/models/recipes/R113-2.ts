import type { Recipe } from '../kit/recipe';

/** The tall-bay flats: a plain, handsome front with one bay climbing through every storey to a pointed hat of its own. */
const recipe: Recipe = {
  v: 1,
  id: 'R113-2',
  name: 'Tall-bay flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'redbrick',
    door: 'pine',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [-2.35, 0, -7.15], o: { w: 1.75, d: 1.75, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [1.4, 0, -7.6], o: { w: 5, d: 0.5, h: 0.75 } },

    // A stone foot, and a front the whole width of the lot, for its neighbours to stand against. Behind it the
    // flats draw in a little, so there is light at the side; then a lower wing.
    { p: 'block', at: [0, 0, -2.75], o: { w: 8, d: 6.5, h: 3.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.5, -5.5], o: { w: 8, d: 1, h: 15 } },
    { p: 'block', at: [0, 3.5, -2.25], o: { w: 7.5, d: 5.5, h: 15, top: 'paving' } },
    { p: 'block', at: [0, 0, 2.75], o: { w: 5.5, d: 4.5, h: 9.5, top: 'grass' } },
    { p: 'flat_cornice', at: [0, 3.35, -6], o: { w: 8, h: 0.3, out: 0.2, style: 'line' } },
    { p: 'flat_cornice', at: [0, 18, -6], o: { w: 8, h: 0.85, out: 0.55, blocks: 6 } },
    { p: 'flat_rim', at: [0, 18.5, -2.25], o: { w: 7.5, d: 5.5, h: 0.75, sides: 'all but the front' } },
    { p: 'flat_rim', at: [0, 9.5, 2.75], o: { w: 5.5, d: 4.5, h: 0.75, sides: 'all but the front' } },

    // The bay and its hat.
    {
      p: 'flat_bow',
      at: [1.5, 2.6, -6],
      o: { w: 4.25, out: 1.25, h: 3, storeys: 6, lift: 0.9, cap: 'nothing' },
    },
    { p: 'block', at: [1.5, 18.5, -4.5], o: { w: 4.25, d: 3, h: 3.1, skin: 'wall_alt' } },
    {
      p: 'hat_roof',
      at: [1.5, 21.6, -5.2],
      o: {
        style: 'bell',
        w: 4.25,
        d: 4.4,
        corner: 'cut',
        which: 'front',
        r: 1,
        rise: 4,
        eave: 0.4,
        courses: 4,
      },
    },

    // The way in, and a window over it on every floor.
    { p: 'stairs', at: [-2.35, 0, -6], o: { w: 1.75, n: 2, rise: 0.5 } },
    { p: 'door', at: [-2.35, 0.4, -6], o: { w: 1.5, h: 2.5, top: 'arch', glass: 'over' } },
    { p: 'window', at: [1.5, 0.8, -6], o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [2, 1.6] },
    { p: 'window', at: [-2.35, 4.35, -6], o: { w: 1.25, h: 1.75, sill: true }, up: [5, 3] },

    // The back and the sides.
    { p: 'window', at: [0, 1, 5], turn: 4, o: { w: 1, h: 1.5, frame: 'thin' }, row: [2, 2.5], up: [3, 3] },
    { p: 'window', at: [2.75, 4, 2.75], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [2, 3] },
    { p: 'window', at: [-2.75, 4, 2.75], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [2, 3] },
    {
      p: 'window',
      at: [0, 10.35, 0.5],
      turn: 4,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [3, 2.25],
      up: [3, 3],
    },
    { p: 'window', at: [-3.75, 4.35, -2.25], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'window', at: [3.75, 4.35, -2.25], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'flat_stack', at: [-2.5, 18.5, -1], turn: 2, o: { w: 1.75, h: 2.5, pots: 3 } },
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 7.5, d: 0.5, h: 1 } },
    { p: 'tree_spot', at: [2, 0, 6.25] },
  ],
};
export default recipe;

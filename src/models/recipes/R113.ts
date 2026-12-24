import type { Recipe } from '../kit/recipe';

/** The bridge flats: a tall half and a short half with a garden bridge between them, and a path running underneath. */
const recipe: Recipe = {
  v: 1,
  id: 'R113',
  name: 'Bridge flats',
  w: 24,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'teal',
    door: 'teal',
    awning: 'blue',
    sign: 'yellow',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    { p: 'ground', at: [0, 0, 0], o: { w: 3, d: 23.75, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -8.25], o: { w: 15, d: 1.5, of: 'paving', layer: 1 } },

    // The tall half, under a hat; the short half, under a garden.
    { p: 'block', at: [7.25, 0, -0.75], o: { w: 8.5, d: 13, h: 16 } },
    { p: 'hip_roof', at: [7.25, 16, -0.75], o: { w: 8.5, d: 13, rise: 3.25, eave: 0.45, courses: 3 } },
    { p: 'block', at: [-7.25, 0, -0.75], o: { w: 8.5, d: 13, h: 9.75, skin: 'wall_alt', top: 'grass' } },
    { p: 'flat_rim', at: [-7.25, 9.75, -0.75], o: { w: 8.5, d: 13, h: 0.75 } },

    // Two bridges, one over the other: rooms in the lower, a walk to the roof garden on the upper.
    {
      p: 'flat_bridge',
      at: [0, 3.6, -1.5],
      o: { w: 6.25, d: 5, h: 3, arch: 1, skin: 'trim', top: 'paving' },
    },
    { p: 'window', at: [0, 4.2, -4], o: { w: 2, h: 1.75, bars: 'middle' }, row: [2, 2.6] },
    { p: 'window', at: [0, 4.2, 1], turn: 4, o: { w: 2, h: 1.75, frame: 'thin' }, row: [2, 2.6] },
    {
      p: 'flat_bridge',
      at: [0, 9.5, -1.5],
      o: { w: 6.25, d: 3, h: 0.5, arch: 1, skin: 'accent', top: 'grass' },
    },
    { p: 'fence', at: [0, 10, -2.85], o: { w: 6, h: 1 } },
    { p: 'fence', at: [0, 10, -0.15], o: { w: 6, h: 1 } },
    { p: 'parasol', at: [0, 6.65, -2], o: { r: 1.25 } },

    // Rooms with a balcony each on the inner side, plain windows on the outer.
    {
      p: 'flat_balcony',
      at: [5.25, 3.5, -7.25],
      o: {
        w: 3.25,
        out: 1.25,
        storeys: 4,
        front: 'panel',
        skin: 'accent',
        sides: 'walls',
        cheeks: 'trim',
        roof: true,
      },
    },
    { p: 'window', at: [9.25, 0.9, -7.25], o: { w: 2, h: 1.75, bars: 'middle', sill: true }, up: [5, 3] },
    {
      p: 'flat_balcony',
      at: [-5.25, 3.5, -7.25],
      o: {
        w: 3.25,
        out: 1.25,
        storeys: 2,
        front: 'panel',
        skin: 'accent',
        sides: 'walls',
        cheeks: 'trim',
        roof: true,
      },
    },
    { p: 'window', at: [-9.25, 0.9, -7.25], o: { w: 2, h: 1.75, bars: 'middle', sill: true }, up: [3, 3] },
    { p: 'door', at: [0, 0.1, -7.25], o: { w: 2, h: 2.5, glass: 'over', leaves: 2 }, row: [2, 10.5] },
    { p: 'canopy', at: [0, 2.75, -7.25], o: { w: 2.75, out: 1.25, h: 0.25, skin: 'accent' }, row: [2, 10.5] },

    // The garden on the short one.
    { p: 'flat_tree', at: [-9, 9.75, -4.5], o: { shape: 'broad', r: 1.6, h: 3.5, tub: 'none' } },
    { p: 'flat_tree', at: [-6, 9.75, 3], o: { shape: 'round', r: 1.25, h: 3, tub: 'none' } },
    { p: 'flat_pergola', at: [-9.25, 9.75, 1.5], o: { w: 3, d: 4, h: 2.25, slats: 4 } },
    { p: 'chimney', at: [8.75, 17, 1], o: { w: 1, d: 1.5, h: 3, pots: 2, skin: 'accent' } },

    {
      p: 'window',
      at: [11.5, 0.9, -0.75],
      turn: 6,
      o: { w: 1.75, h: 1.6, frame: 'flat' },
      row: [3, 4],
      up: [5, 3],
    },
    {
      p: 'window',
      at: [-11.5, 0.9, -0.75],
      turn: 2,
      o: { w: 1.75, h: 1.6, frame: 'flat' },
      row: [3, 4],
      up: [3, 3],
    },
    { p: 'window', at: [3, 0.9, 3.75], turn: 2, o: { w: 1.5, h: 1.6, frame: 'flat' }, up: [5, 3] },
    {
      p: 'window',
      at: [7.25, 0.9, 5.75],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'thin' },
      row: [2, 3.75],
      up: [5, 3],
    },
    {
      p: 'window',
      at: [-7.25, 0.9, 5.75],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'thin' },
      row: [2, 3.75],
      up: [3, 3],
    },
    { p: 'hedge', at: [0, 0, -10.75], o: { w: 9, d: 1, h: 0.75 }, row: [2, 13] },
    { p: 'tree_spot', at: [-6, 0, 9] },
    { p: 'tree_spot', at: [6, 0, 9] },
  ],
};
export default recipe;

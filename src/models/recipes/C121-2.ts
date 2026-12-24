import type { Recipe } from '../kit/recipe';

/** The bow-fronted crescent: a white front that swells out over the pavement in one slow curve, windows all the way round it. */
const recipe: Recipe = {
  v: 1,
  id: 'C121-2',
  name: 'Bow-fronted crescent',
  w: 16,
  d: 16,
  paint: {
    wall: 'blush',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'teal',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.6], o: { w: 16, d: 11.25, h: 11, top: 'paving' } },

    // Shops round the foot of the bow, two storeys of tall windows over them.
    {
      p: 'hs_bow_front',
      at: [0, 0, -5],
      o: {
        w: 16,
        out: 2,
        h: 4,
        storeys: 1,
        flats: 5,
        ww: 2.75,
        wh: 3,
        sill: 0.35,
        top: 'arch',
        glass: 'shop_glass',
        skin: 'accent',
      },
    },
    { p: 'door', at: [0, 0.1, -7.05], o: { w: 1.5, h: 2.5, glass: 'full' } },
    { p: 'hs_bow_ledge', at: [0, 3.75, -5], o: { w: 16, bow: 2, flats: 5, h: 0.45, out: 0.35 } },
    {
      p: 'hs_bow_front',
      at: [0, 4, -5],
      o: {
        w: 16,
        out: 2,
        h: 6.75,
        storeys: 2,
        flats: 5,
        ww: 1.75,
        wh: 2.25,
        sill: 0.7,
        top: 'square',
        bars: 'cross',
        frame: 'moulded',
      },
    },
    { p: 'hs_bow_ledge', at: [0, 10.4, -5], o: { w: 16, bow: 2, flats: 5, h: 0.6, out: 0.45 } },
    {
      p: 'hs_bow_ledge',
      at: [0, 11, -5],
      o: { w: 16, bow: 2, flats: 5, h: 0.75, out: 0.35, wall: true, skin: 'wall' },
    },

    // A long glass room on the roof.
    { p: 'block', at: [0, 11, 1.5], o: { w: 11, d: 5, h: 2.25, skin: 'wall_alt', top: 'metal' } },
    { p: 'window', at: [0, 11.4, -1], o: { w: 2, h: 1.5, frame: 'flat' }, row: [4, 2.6] },
    { p: 'chimney', at: [7.25, 11, 2], o: { w: 1, d: 1.5, h: 3, pots: 2, skin: 'wall_alt' } },
    { p: 'chimney', at: [-7.25, 11, 2], o: { w: 1, d: 1.5, h: 3, pots: 2, skin: 'wall_alt' } },
    { p: 'topiary', at: [0, 11, -4], o: { shape: 'cone', r: 0.5, h: 1.75 }, row: [4, 3] },

    // The back: the party walls either side are plain.
    {
      p: 'window',
      at: [0, 4.9, 6.25],
      turn: 4,
      o: { w: 1.25, h: 2, frame: 'flat' },
      row: [4, 3.5],
      up: [2, 3.3],
    },
    { p: 'door', at: [0, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 }, row: [2, 6] },
    { p: 'window', at: [0, 1, 6.25], turn: 4, o: { w: 1.25, h: 1.75, frame: 'flat' }, row: [2, 11] },
    { p: 'hedge', at: [0, 0, 7.4], o: { w: 6, h: 1 } },
  ],
};
export default recipe;

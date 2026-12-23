import type { Recipe } from '../kit/recipe';

/** The loggia palazzo: round-headed windows, a row of open arches along the top floor, and a low roof reaching out. */
const recipe: Recipe = {
  v: 1,
  id: 'C112-3',
  name: 'Loggia palazzo',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    awning: 'green',
    door: 'pine',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // The ground floor: a great door between two pairs of arched windows.
    { p: 'block', at: [0, 0, 0], o: { w: 14.5, d: 12.5, h: 4.25, skin: 'wall_alt' } },
    { p: 'band', at: [0, 0, 0], o: { w: 14.5, d: 12.5, style: 'plinth', h: 0.6, out: 0.2, skin: 'accent' } },
    { p: 'door', at: [0, 0.1, -6.25], o: { w: 2.5, h: 3.5, top: 'round', glass: 'over', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -6.25], o: { w: 3.5, n: 2, rise: 0.25 } },
    {
      p: 'window',
      at: [4.6, 0.9, -6.25],
      o: { w: 1.75, h: 2.75, top: 'round', frame: 'moulded' },
      row: [2, 2.8],
    },
    {
      p: 'window',
      at: [-4.6, 0.9, -6.25],
      o: { w: 1.75, h: 2.75, top: 'round', frame: 'moulded' },
      row: [2, 2.8],
    },

    // Two storeys of offices.
    { p: 'block', at: [0, 4.25, 0], o: { w: 14.5, d: 12.5, h: 7 } },
    { p: 'hs_front_ledge', at: [0, 4.1, -6.25], o: { w: 15, h: 0.4, out: 0.3 } },
    {
      p: 'window',
      at: [0, 5.1, -6.25],
      o: { w: 1.5, h: 2.25, top: 'round', frame: 'thin' },
      row: [5, 2.8],
      up: [2, 3.4],
    },
    { p: 'flower_box', at: [0, 4.75, -6.25], o: { w: 1.75, skin: 'trim', flowers: 'awning' }, row: [5, 2.8] },

    // The loggia, its arches flush with the wall below.
    { p: 'block', at: [0, 11.25, 0.6], o: { w: 14.5, d: 11.25, h: 3.25 } },
    {
      p: 'arcade',
      at: [0, 11.25, -5],
      o: { w: 14.5, h: 3.25, out: 1.25, n: 5, pier: 0.75, skin: 'wall', top: 'trim' },
    },
    { p: 'hs_front_ledge', at: [0, 11.05, -6.25], o: { w: 15, h: 0.4, out: 0.3 } },
    { p: 'window', at: [0, 11.6, -5.05], o: { w: 1.75, h: 2.25, frame: 'flat' }, row: [5, 2.85] },
    { p: 'hip_roof', at: [0, 14.5, 0], o: { w: 14.5, d: 12.5, rise: 2.5, eave: 0.75, courses: 3 } },
    { p: 'chimney', at: [4.5, 15, 1.5], o: { w: 1, d: 1, h: 2.75, skin: 'wall_alt' } },
    { p: 'chimney', at: [-4.5, 15, 1.5], o: { w: 1, d: 1, h: 2.75, skin: 'wall_alt' } },

    { p: 'topiary', at: [2.3, 0, -7.2], o: { shape: 'ball', r: 0.5, h: 1.5 } },
    { p: 'topiary', at: [-2.3, 0, -7.2], o: { shape: 'ball', r: 0.5, h: 1.5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.25, 5.1, 0],
      turn: 6,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3.35],
    },
    {
      p: 'window',
      at: [-7.25, 5.1, 0],
      turn: 2,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3.35],
    },
    { p: 'window', at: [7.25, 1.1, 0], turn: 6, o: { w: 1.75, h: 2.25, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.25, 1.1, 0], turn: 2, o: { w: 1.75, h: 2.25, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5.1, 6.25],
      turn: 4,
      o: { w: 1.25, h: 2, frame: 'flat' },
      row: [4, 3.25],
      up: [3, 3.35],
    },
    { p: 'door', at: [0, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 1.1, 6.25], turn: 4, o: { w: 1.25, h: 1.75, frame: 'flat' }, row: [2, 6.5] },
  ],
};
export default recipe;

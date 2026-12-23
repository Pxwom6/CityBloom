import type { Recipe } from '../kit/recipe';

/** The long-roofed terrace: a café between two shops under one steep roof from end to end, a chimney at either end. */
const recipe: Recipe = {
  v: 1,
  id: 'C111-2',
  name: 'Long-roofed terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'pine',
    awning: 'green',
    door: 'sunflower',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, -0.5], o: { w: 16, d: 11.5, h: 7.75 } },
    {
      p: 'house_roof',
      at: [0, 7.75, -0.5],
      turn: 2,
      o: {
        w: 11.5,
        d: 15.75,
        rise: 5,
        eave: 0.4,
        verge: 0,
        thick: 0.3,
        courses: 4,
        edge: 'trim',
        ridge: 'roof',
      },
    },
    { p: 'dormer', at: [0, 8.5, -5.75], o: { w: 2.25, h: 2, d: 3, top: 'arch' }, row: [3, 4.75] },
    { p: 'chimney', at: [7.25, 10.5, -0.5], o: { w: 1, d: 1.5, h: 4, pots: 2, skin: 'wall_alt' } },
    { p: 'chimney', at: [-7.25, 10.5, -0.5], o: { w: 1, d: 1.5, h: 4, pots: 2, skin: 'wall_alt' } },

    // The shops, and the café with its tables out.
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 4.75, h: 3.25, panes: 2, door: 'left', skin: 'accent' },
      row: [2, 10.6],
    },
    { p: 'awning', at: [0, 4, -6.35], o: { w: 5, out: 1.25, stripes: 5, edge: 0.3 }, row: [2, 10.6] },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'trim' },
    },
    { p: 'parasol', at: [0, 0.08, -7.1], o: { r: 0.8 }, row: [2, 3.4] },
    { p: 'hs_front_ledge', at: [0, 3.9, -6.25], o: { w: 16, h: 0.35, out: 0.25 } },
    { p: 'window', at: [0, 4.9, -6.25], o: { w: 1.25, h: 1.75, shutters: true }, row: [6, 2.6] },

    // The back: the party walls either side are plain.
    { p: 'window', at: [0, 4.9, 5.25], turn: 4, o: { w: 1.25, h: 1.75, frame: 'flat' }, row: [4, 3.5] },
    { p: 'dormer', at: [0, 8.5, 4.75], turn: 4, o: { w: 1.75, h: 1.75, d: 3, style: 'lean' }, row: [2, 6] },
    { p: 'door', at: [0, 0.1, 5.25], turn: 4, o: { w: 1.25, h: 2.25 }, row: [3, 4.75] },
    { p: 'window', at: [0, 1, 5.25], turn: 4, o: { w: 1.25, h: 1.5, frame: 'flat' }, row: [2, 4.75] },
    { p: 'crates', at: [6, 0, 6.25], o: { n: 3, size: 0.75 } },
    { p: 'planter', at: [-5.5, 0, 7.25], o: { w: 4, d: 0.75 } },
  ],
};
export default recipe;

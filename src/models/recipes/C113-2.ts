import type { Recipe } from '../kit/recipe';

/** The three-arch emporium: great arched windows, each three storeys tall, between white piers, on three of its sides, over a row of shops. */
const recipe: Recipe = {
  v: 1,
  id: 'C113-2',
  name: 'Three-arch emporium',
  w: 16,
  d: 16,
  paint: { wall: 'honey', wall_alt: 'cream', accent: 'teal', awning: 'red', door: 'navy', metal: 'steel' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // The shops.
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 4.25, skin: 'wall_alt' } },
    { p: 'shopfront', at: [0, 0.1, -6.25], o: { w: 4.25, h: 3.25, panes: 2, door: 'middle' } },
    { p: 'shopfront', at: [0, 0.1, -6.25], o: { w: 4.25, h: 3.25, panes: 2, door: 'none' }, row: [2, 9.6] },
    { p: 'awning', at: [0, 4.05, -6.35], o: { w: 4.5, out: 1.25, stripes: 5, edge: 0.3 }, row: [3, 4.8] },

    // The arches between their piers, and a row of little windows under the cornice.
    { p: 'block', at: [0, 4.25, 0], o: { w: 15, d: 12.5, h: 15, top: 'paving' } },
    {
      p: 'pier',
      at: [0, 4.25, -6.25],
      o: { w: 0.5, h: 14.25, out: 0.4, top: 'between', skin: 'trim' },
      row: [4, 4.8],
    },
    {
      p: 'hs_grand_window',
      at: [0, 5, -6.25],
      o: { w: 3.75, h: 11.5, storeys: 3, across: 2, band: 0.8, floors: 'accent' },
      row: [3, 4.8],
    },
    { p: 'window', at: [0, 17.05, -6.25], o: { w: 1, h: 1, frame: 'flat' }, row: [6, 2.4] },
    { p: 'hs_rim', at: [0, 18.5, 0], o: { w: 15, d: 12.5, h: 1.25, out: 0.5 } },
    { p: 'hs_finials', at: [0, 19.75, -6.4], o: { w: 14.4, n: 4, size: 1.25, style: 'urn' } },
    { p: 'skylight', at: [2.5, 19.3, -1], o: { w: 3, d: 2, h: 1.25 } },
    { p: 'block', at: [-3.5, 19.25, 2.5], o: { w: 3.5, d: 3.5, h: 2, skin: 'wall_alt', top: 'metal' } },
    { p: 'air_unit', at: [3.5, 19.3, 3.5], o: { w: 2, d: 1.5 } },

    // The sides and the back, dressed as the front is.
    {
      p: 'pier',
      at: [7.5, 4.25, 0],
      turn: 6,
      o: { w: 0.5, h: 14.25, out: 0.3, top: 'flat', skin: 'trim' },
      row: [3, 5.75],
    },
    {
      p: 'pier',
      at: [-7.5, 4.25, 0],
      turn: 2,
      o: { w: 0.5, h: 14.25, out: 0.3, top: 'flat', skin: 'trim' },
      row: [3, 5.75],
    },
    {
      p: 'again_arch_window',
      at: [7.5, 5, 0],
      turn: 6,
      o: { w: 3.5, h: 11.5, storeys: 3 },
      row: [2, 5.75],
    },
    {
      p: 'again_arch_window',
      at: [-7.5, 5, 0],
      turn: 2,
      o: { w: 3.5, h: 11.5, storeys: 3 },
      row: [2, 5.75],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 3, h: 2.75, frame: 'flat' }, row: [2, 5.75] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 3, h: 2.75, frame: 'flat' }, row: [2, 5.75] },
    { p: 'window', at: [0, 17.05, 6.25], turn: 4, o: { w: 1, h: 1, frame: 'flat' }, row: [6, 2.4] },
    {
      p: 'window',
      at: [0, 5.25, 6.25],
      turn: 4,
      o: { w: 2, h: 2.25, frame: 'flat' },
      row: [4, 3.4],
      up: [3, 3.6],
    },
    { p: 'awning', at: [-1.5, 3.5, 6.35], turn: 4, o: { w: 9.5, out: 1, stripes: 7, edge: 0.3 } },
    { p: 'roll_door', at: [1.25, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-4.25, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.5 } },
  ],
};
export default recipe;

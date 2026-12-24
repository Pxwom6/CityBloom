import type { Recipe } from '../kit/recipe';

/** The mansard store: pale stone, tall windows, iron balconies, and a steep tiled roof full of windows of its own. */
const recipe: Recipe = {
  v: 1,
  id: 'C113-3',
  name: 'Mansard-roofed store',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'brick',
    awning: 'blue',
    door: 'teal',
    metal: 'navy',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 15.75 } },

    // The middle stands forward, all the way up.
    { p: 'block', at: [0, 0, -6.5], o: { w: 4.75, d: 1, h: 16.25, skin: 'wall_alt' } },
    { p: 'door', at: [0, 0.1, -7], o: { w: 2.5, h: 3.25, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'window', at: [0, 5, -7], o: { w: 2.25, h: 2.75, top: 'arch', bars: 'middle' }, up: [3, 3.6] },
    { p: 'dormer', at: [0, 16.25, -6.75], o: { w: 3.75, h: 2.25, d: 3, top: 'round' } },

    // Shops either side of the door.
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 4.5, h: 3.25, panes: 2, door: 'none', skin: 'metal' },
      row: [2, 9.8],
    },
    { p: 'awning', at: [0, 4.05, -6.35], o: { w: 4.75, out: 1.25, stripes: 5, edge: 0.3 }, row: [2, 9.8] },
    { p: 'hs_front_ledge', at: [4.95, 4.15, -6.25], o: { w: 5, h: 0.35, out: 0.25 } },
    { p: 'hs_front_ledge', at: [-4.95, 4.15, -6.25], o: { w: 5, h: 0.35, out: 0.25 } },
    { p: 'window', at: [4.95, 5, -6.25], o: { w: 1.5, h: 2.5 }, row: [2, 2.4], up: [3, 3.6] },
    { p: 'window', at: [-4.95, 5, -6.25], o: { w: 1.5, h: 2.5 }, row: [2, 2.4], up: [3, 3.6] },
    { p: 'balcony', at: [4.95, 8, -6.25], o: { w: 4.75, out: 0.75, h: 0.75, skin: 'metal' } },
    { p: 'balcony', at: [-4.95, 8, -6.25], o: { w: 4.75, out: 0.75, h: 0.75, skin: 'metal' } },

    // The roof.
    { p: 'band', at: [0, 15.25, 0], o: { w: 15, d: 12.5, style: 'cornice', h: 0.75, out: 0.5 } },
    {
      p: 'hip_roof',
      at: [0, 16, 0],
      o: { w: 15, d: 12.5, style: 'mansard', rise: 4.5, lean: 2, eave: 0.3, courses: 3 },
    },
    { p: 'dormer', at: [4.95, 16.75, -6.05], o: { w: 1.75, h: 2, d: 2, top: 'arch' }, row: [2, 2.6] },
    { p: 'dormer', at: [-4.95, 16.75, -6.05], o: { w: 1.75, h: 2, d: 2, top: 'arch' }, row: [2, 2.6] },
    { p: 'dormer', at: [7.3, 16.75, 0], turn: 6, o: { w: 1.75, h: 2, d: 2 }, row: [3, 3.5] },
    { p: 'dormer', at: [-7.3, 16.75, 0], turn: 2, o: { w: 1.75, h: 2, d: 2 }, row: [3, 3.5] },
    { p: 'chimney', at: [5, 19, 3], o: { w: 2, d: 1, h: 4, pots: 2 } },
    { p: 'chimney', at: [-5, 19, 3], o: { w: 2, d: 1, h: 4, pots: 2 } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.5, 5, 0],
      turn: 6,
      o: { w: 1.25, h: 2.25, frame: 'flat' },
      row: [4, 3],
      up: [3, 3.6],
    },
    {
      p: 'window',
      at: [-7.5, 5, 0],
      turn: 2,
      o: { w: 1.25, h: 2.25, frame: 'flat' },
      row: [4, 3],
      up: [3, 3.6],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5, 6.25],
      turn: 4,
      o: { w: 1.25, h: 2.25, frame: 'flat' },
      row: [4, 3.25],
      up: [3, 3.6],
    },
    { p: 'door', at: [0, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 0.9, 6.25], turn: 4, o: { w: 1.25, h: 1.75, frame: 'flat' }, row: [2, 6.5] },
  ],
};
export default recipe;

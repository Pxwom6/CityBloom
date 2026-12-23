import type { Recipe } from '../kit/recipe';

/** The water-tank lofts: a brick block with big barred windows, iron stairs down its front and a tank on the roof. */
const recipe: Recipe = {
  v: 1,
  id: 'C102-2',
  name: 'Water-tank lofts',
  w: 16,
  d: 16,
  paint: {
    wall: 'brick',
    wall_alt: 'honey',
    accent: 'tomato',
    awning: 'yellow',
    door: 'teal',
    metal: 'gunmetal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // Shops under a yellow board.
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [2.5, 0.1, -6.25],
      o: { w: 9.25, h: 3.25, panes: 3, door: 'middle', skin: 'trim' },
    },
    { p: 'roll_door', at: [-4.8, 0.05, -6.25], o: { w: 3.75, h: 3.25, ribs: 2 } },
    { p: 'awning', at: [2.5, 4.05, -6.35], o: { w: 4.75, out: 1.25, stripes: 5, edge: 0.3 }, row: [2, 4.8] },
    // Three floors of lofts.
    { p: 'block', at: [0, 4.25, 0], o: { w: 15, d: 12.5, h: 10.75, top: 'paving' } },
    { p: 'pier', at: [0, 4.25, -6.25], o: { w: 0.75, h: 10, out: 0.35, top: 'between' }, row: [4, 4.7] },
    {
      p: 'window',
      at: [0, 5, -6.25],
      o: { w: 3.25, h: 2.5, top: 'arch', frame: 'thin', bars: 'grid' },
      row: [3, 4.7],
      up: [3, 3.35],
    },
    { p: 'hs_fire_escape', at: [-4.7, 4.6, -6.25], o: { w: 4, out: 1.25, storey: 3.25, n: 3 } },
    { p: 'hs_rim', at: [0, 14.25, 0], o: { w: 15, d: 12.5, h: 1.25, out: 0.5 } },
    { p: 'water_tank', at: [3.75, 15, -1.5], o: { r: 2, h: 2.75, legs: 1.75, skin: 'wood', hat: 'accent' } },
    { p: 'washing', at: [-3, 15, 0.5], o: { w: 5, n: 5 } },
    { p: 'planter', at: [-3, 15, 4.75], o: { w: 5, d: 1, of: 'sign' } },
    { p: 'air_unit', at: [3.5, 15.05, 3.5], o: { w: 2, d: 1.5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.5, 5.25, 0],
      turn: 6,
      o: { w: 3.5, h: 2, frame: 'flat', bars: 'rail' },
      row: [2, 5.25],
      up: [3, 3.35],
    },
    {
      p: 'window',
      at: [-7.5, 5.25, 0],
      turn: 2,
      o: { w: 3.5, h: 2, frame: 'flat', bars: 'rail' },
      row: [2, 5.25],
      up: [3, 3.35],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5.25, 6.25],
      turn: 4,
      o: { w: 3.5, h: 2, frame: 'flat' },
      row: [2, 6.5],
      up: [3, 3.35],
    },
    { p: 'roll_door', at: [4, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-3, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'crates', at: [-6, 0, 6.9], o: { n: 2, size: 0.75 } },
  ],
};
export default recipe;

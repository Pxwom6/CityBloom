import type { Recipe } from '../kit/recipe';

/** The scrap works: a shed that eats old cars. They go up its tongue, and out at the side as neat square lumps. */
const recipe: Recipe = {
  v: 1,
  id: 'I203-3',
  name: 'Scrap works',
  w: 24,
  d: 24,
  paint: {
    wall: 'mist',
    wall_alt: 'slate',
    roof: 'coal',
    accent: 'slime',
    awning: 'red',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },
    { p: 'again_scrap_eater', at: [3.75, 0, 0.5], o: { w: 14, d: 15, h: 11.5, rows: 3 } },
    { p: 'tech_car_cubes', at: [3.75, 1.5, -5.75], o: { n: 1, deep: 1, tiers: 1, s: 2.25 } },
    { p: 'tech_car_cubes', at: [3.75, 0, -10.6], o: { n: 1, deep: 1, tiers: 1, s: 2.25 } },
    { p: 'roll_door', at: [3.75, 0.05, 8], turn: 4, o: { w: 4, h: 3.5, ribs: 5 } },
    // Where they come out again: a belt, and the lumps in their pile.
    { p: 'block', at: [-8, 0, 6], o: { w: 7, d: 8, h: 8 } },
    { p: 'parapet', at: [-8, 8, 6], o: { w: 7, d: 8, h: 0.75 } },
    { p: 'door', at: [-10, 0.05, 2], o: { w: 1.5, h: 2.75 } },
    { p: 'ribbon', at: [-8, 4.75, 2], o: { w: 5, h: 2, runs: 2, frame: 'deep' } },
    {
      p: 'window',
      at: [-11.5, 1.75, 6],
      turn: 2,
      o: { w: 2, h: 2, bars: 'cross' },
      row: [2, 3.5],
      up: [2, 3.5],
    },
    { p: 'window', at: [-8, 1.75, 10], turn: 4, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 3], up: [2, 3.5] },
    { p: 'tech_conveyor', at: [-7, 0, -1.5], o: { l: 7, low: 1, high: 4.5, w: 2, legs: 2 } },
    { p: 'tech_car_cubes', at: [-7.5, 0, -8.5], o: { n: 3, deep: 1, tiers: 2, s: 2.25 } },
    {
      p: 'smoke_stack',
      at: [-3.9, 0, 8.5],
      o: { r: 0.9, h: 19, base: 0, bands: 2, skin: 'metal', band: 'accent' },
    },
  ],
};
export default recipe;

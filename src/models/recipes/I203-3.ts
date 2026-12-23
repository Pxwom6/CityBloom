import type { Recipe } from '../kit/recipe';

/**
 * The scrap works: a claw machine as big as a yard picks over a heap of squashed cars. It always wins.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I203-3',
  name: 'Scrap works',
  w: 24,
  d: 24,
  paint: {
    wall: 'mist',
    wall_alt: 'slate',
    roof: 'slate',
    accent: 'poppy',
    awning: 'blue',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'tech_claw_machine', at: [3.75, 0, -4.25], o: { w: 13.5, d: 11.5, h: 15.5, pit: 2.25, drop: 4.5 } },
    { p: 'tech_car_cubes', at: [3.75, 0, -4.25], o: { n: 4, deep: 3, tiers: 2, s: 2.25 } },

    // The sorting tower, where the belt ends.
    { p: 'block', at: [-7, 0, 5], o: { w: 8, d: 9, h: 14 } },
    { p: 'parapet', at: [-7, 14, 5], o: { w: 8, d: 9, h: 0.75 } },
    { p: 'air_unit', at: [-7, 14.1, 6], o: { w: 2.5, d: 2, h: 1.25 } },
    { p: 'door', at: [-9.75, 0.05, 0.5], o: { w: 1.5, h: 2.75 } },
    { p: 'ribbon', at: [-7, 9.5, 0.5], o: { w: 6, h: 2.25, runs: 3, frame: 'deep' } },
    { p: 'window', at: [-11, 1.75, 5], turn: 2, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 4], up: [3, 4] },
    { p: 'window', at: [-3, 9.75, 5], turn: 6, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 4] },
    { p: 'roll_door', at: [-7, 0.05, 9.5], turn: 4, o: { w: 4, h: 4, ribs: 5 } },
    {
      p: 'window',
      at: [-7, 5.75, 9.5],
      turn: 4,
      o: { w: 2, h: 2, bars: 'cross' },
      row: [2, 3.75],
      up: [2, 4],
    },
    { p: 'tech_conveyor', at: [-7, 0, -3], o: { l: 8, low: 1, high: 6.75, w: 2, legs: 2 } },
    { p: 'tech_car_cubes', at: [-7.5, 0, -9], o: { n: 2, deep: 1, tiers: 2, s: 2.25 } },

    // The shed.
    { p: 'block', at: [4.5, 0, 6.5], o: { w: 13, d: 6, h: 5, skin: 'wall' } },
    { p: 'lean_roof', at: [4.5, 5, 6.5], o: { w: 13, d: 6, rise: 1.5, eave: 0.4, courses: 2 } },
    { p: 'roll_door', at: [4.5, 0.05, 9.5], turn: 4, o: { w: 3.5, h: 3.75, ribs: 5 }, row: [2, 5.5] },
    { p: 'window', at: [11, 1.75, 6.5], turn: 6, o: { w: 2, h: 2, bars: 'cross' } },
    {
      p: 'smoke_stack',
      at: [-1.5, 0, 7],
      o: { r: 0.9, h: 19, base: 0, bands: 2, skin: 'metal', band: 'accent' },
    },
  ],
};
export default recipe;

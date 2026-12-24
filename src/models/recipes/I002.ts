import type { Recipe } from '../kit/recipe';

/**
 * The boat builder: a wooden boat nearly done, up on its blocks beside the shed, its bow to the road.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I002',
  name: 'Boat builder',
  w: 16,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'oat',
    roof: 'slate',
    accent: 'navy',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    // The boat.
    {
      p: 'work_hull',
      at: [-3.9, 0, -2.75],
      o: { l: 15, b: 5.25, h: 3.25, up: 1.25, skin: 'trim', under: 'accent', rail: 'awning' },
    },
    // The shed.
    { p: 'block', at: [3.75, 0, 1], o: { w: 7.5, d: 19, h: 5 } },
    { p: 'band', at: [3.75, 0, 1], o: { w: 7.5, d: 19, style: 'plinth', h: 0.75, skin: 'trim' } },
    {
      p: 'fac_shed_roof',
      at: [3.75, 5, 1],
      o: { shape: 'arch', w: 7.5, d: 19, rise: 2.75, eave: 0, verge: 0.4, seams: 4 },
    },
    { p: 'roll_door', at: [4.5, 0.05, -8.5], o: { w: 4.25, h: 4, ribs: 5, role: 'accent' } },
    { p: 'door', at: [1.15, 0.05, -8.5], o: { w: 1.25, h: 2.5 } },
    { p: 'fac_fan_window', at: [3.75, 5, -8.5], o: { w: 4.5 } },
    { p: 'window', at: [7.5, 1.75, 1], turn: 6, o: { w: 2.25, h: 2, bars: 'cross' }, row: [5, 3.5] },
    { p: 'window', at: [0, 1.75, 0], turn: 2, o: { w: 2.25, h: 2, bars: 'cross' }, row: [2, 3.5] },
    { p: 'roll_door', at: [3.75, 0.05, 10.5], turn: 4, o: { w: 4, h: 3.75, ribs: 4 } },
    // Where the planks are steamed until they bend.
    { p: 'block', at: [-3.5, 0, 8.25], o: { w: 7, d: 4.5, h: 2.75, skin: 'wall_alt' } },
    {
      p: 'lean_roof',
      at: [-3.5, 2.75, 8.25],
      turn: 4,
      o: { w: 7, d: 4.5, rise: 1.25, courses: 0, gables: 'wall_alt' },
    },
    { p: 'fac_flue', at: [-5.25, 0, 8.5], o: { r: 0.6, h: 10 } },
    { p: 'window', at: [-7, 1, 8.25], turn: 2, o: { w: 1.5, h: 1.25 } },
    { p: 'door', at: [-4.5, 0.05, 10.5], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'fac_plank_stack', at: [2, 0, -10.5], o: { w: 3.5, d: 1.5, n: 3, thick: 0.3 } },
  ],
};
export default recipe;

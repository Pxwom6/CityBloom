import type { Recipe } from '../kit/recipe';

/** The slimy pipe mouth: a rusty pipe, leaking at a joint, that lets go into the water behind it. */
const recipe: Recipe = {
  v: 1,
  id: 'outflow',
  name: 'Slimy pipe mouth',
  w: 12,
  d: 16,
  paint: {
    wall: 'stone',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'rust',
    metal: 'cocoa',
    door: 'crust',
    awning: 'slime',
    sign: 'sunflower',
    trim: 'stone',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -3.5], o: { w: 12, d: 9, of: 'grass' } },
    { p: 'ground', at: [0, 0, 4.5], o: { w: 12, d: 7, of: 'paving' } },
    { p: 'util_outfall', at: [2, 0, -5.5], flip: true, o: { r: 1.75, l: 11, up: 4, slime: 2.25 } },
    { p: 'util_valve_wheel', at: [2, 5.65, 1], o: { r: 1.25, h: 1, skin: 'sign' } },
    {
      p: 'util_lodge',
      at: [-4, 0, -6],
      o: { w: 3, d: 3, h: 2.75, windows: 0, rise: 1.25, skin: 'wall_alt', knob: 'none' },
    },
  ],
};
export default recipe;

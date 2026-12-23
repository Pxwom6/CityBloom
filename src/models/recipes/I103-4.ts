import type { Recipe } from '../kit/recipe';

/**
 * The bolt works: a bolt four storeys high stands on its thread in the corner of the yard with a nut half way
 * up, beside two saw-toothed bays.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I103-4',
  name: 'Nut and bolt works',
  w: 24,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'white',
    roof: 'blue',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'blue',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [3.25, 0, 0.5], o: { w: 16, d: 17, h: 6 } },
    {
      p: 'band',
      at: [3.25, 0, 0.5],
      o: { w: 16, d: 17, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    { p: 'saw_roof', at: [3.25, 6, 0.5], o: { w: 16, d: 17, teeth: 3, rise: 3, courses: 0 } },
    { p: 'roll_door', at: [8, 0.05, -8], o: { w: 4, h: 4, ribs: 5 } },
    { p: 'roll_door', at: [3.25, 0.05, -8], o: { w: 4, h: 4, ribs: 5 } },
    { p: 'window', at: [-1.75, 1.5, -8], o: { w: 3, h: 2.75, bars: 'grid' } },
    { p: 'window', at: [11.25, 1.75, 0.5], turn: 6, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [4, 4] },
    { p: 'roll_door', at: [6, 0.05, 9], turn: 4, o: { w: 4, h: 4, ribs: 5, role: 'metal' } },
    { p: 'window', at: [0, 1.75, 9], turn: 4, o: { w: 2.25, h: 2.75, bars: 'grid' } },

    // The bolt, and a nut for the gate.
    { p: 'fac_giant_bolt', at: [-8.5, 0, -7.5], o: { r: 1.75, h: 14, nut: 4.5, threads: 6 } },
    {
      p: 'fac_giant_bolt',
      at: [-9.5, 0, -1.5],
      o: { r: 0.8, h: 5, nut: 0.25, threads: 4, skin: 'accent', second: 'metal' },
    },
    {
      p: 'fac_giant_bolt',
      at: [-7, 0, -0.75],
      o: { r: 0.8, h: 3.75, nut: 0.25, threads: 3, skin: 'metal', second: 'sign' },
    },

    // The office and the forge's chimney.
    { p: 'block', at: [-8, 0, 4.5], o: { w: 5.5, d: 7, h: 3.75, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [-8, 3.75, 4.5],
      o: { shape: 'slope', w: 5.5, d: 7, rise: 1.25, eave: 0.3, verge: 0.3, seams: 3, ends: 'wall_alt' },
    },
    { p: 'door', at: [-8, 0.05, 1], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [-10.75, 1.25, 4.5], turn: 2, o: { w: 2, h: 1.5, bars: 'cross' }, row: [2, 3] },
    {
      p: 'smoke_stack',
      at: [-8.5, 0, 10],
      o: { r: 1.1, h: 18, base: 2.5, bands: 2, skin: 'trim', band: 'awning' },
    },

    // Bars of steel, and boxes of bolts.
    {
      p: 'fac_log_pile',
      at: [-3.25, 0, 10.25],
      turn: 2,
      o: { n: 4, tiers: 3, r: 0.35, l: 4, skin: 'accent', ends: 'trim' },
    },
    { p: 'crates', at: [9.75, 0, 10.2], o: { n: 4, size: 1.1 } },
  ],
};
export default recipe;

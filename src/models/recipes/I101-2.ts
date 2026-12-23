import type { Recipe } from '../kit/recipe';

/**
 * The old brickworks: saw-teeth to the street with glass in every one, a great banded chimney on a square
 * foot, and a cog over the gate.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I101-2',
  name: 'Old brickworks',
  w: 16,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'oat',
    roof: 'verdigris',
    accent: 'coal',
    sign: 'yellow',
    door: 'sunflower',
    metal: 'steel',
    awning: 'blue',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall and its teeth.
    { p: 'block', at: [2.05, 0, -1.25], o: { w: 11.25, d: 17, h: 6 } },
    {
      p: 'band',
      at: [2.05, 0, -1.25],
      o: { w: 11.25, d: 17, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    { p: 'band', at: [2.05, 5.7, -1.25], o: { w: 11.25, d: 17, style: 'line', h: 0.35, out: 0.15 } },
    { p: 'saw_roof', at: [2.05, 6, -1.25], o: { w: 11.25, d: 17, teeth: 3, rise: 3.25, courses: 2 } },

    // The front: piers between three bays, two of glass and one gate.
    { p: 'pier', at: [2.05, 0, -9.75], o: { w: 0.75, h: 5.7, out: 0.35 }, row: [4, 3.5] },
    { p: 'window', at: [5.55, 1.5, -9.75], o: { w: 2.5, h: 3.5, top: 'arch', bars: 'grid' } },
    { p: 'window', at: [-1.45, 1.5, -9.75], o: { w: 2.5, h: 3.5, top: 'arch', bars: 'grid' } },
    { p: 'roll_door', at: [2.05, 0.05, -9.75], o: { w: 2.75, h: 3.75, ribs: 5 } },
    { p: 'canopy', at: [2.05, 3.9, -9.75], o: { w: 3.25, out: 1, h: 0.35, skin: 'metal' } },
    { p: 'emblem', at: [2.05, 4.85, -10.1], o: { shape: 'gear', size: 2.75 } },

    // The sides and the back.
    { p: 'window', at: [7.675, 1.75, -1.25], turn: 6, o: { w: 2.25, h: 3, bars: 'grid' }, row: [4, 4] },
    { p: 'pier', at: [7.675, 0, -1.25], turn: 6, o: { w: 0.75, h: 5.7, out: 0.25 }, row: [5, 4] },
    { p: 'window', at: [-3.575, 1.75, -6], turn: 2, o: { w: 2.25, h: 3, bars: 'grid' }, row: [2, 4] },
    { p: 'roll_door', at: [2.05, 0.05, 7.25], turn: 4, o: { w: 3.5, h: 4, ribs: 5 } },

    // The boiler house and its chimney.
    { p: 'block', at: [-5.5, 0, 1], o: { w: 3.85, d: 5, h: 4 } },
    { p: 'lean_roof', at: [-5.5, 4, 1], turn: 2, o: { w: 5, d: 3.85, rise: 1.25, eave: 0.3, courses: 2 } },
    { p: 'door', at: [-5.5, 0.05, -1.5], o: { w: 1.5, h: 2.5, glass: 'none' } },
    { p: 'smoke_stack', at: [-5.75, 0, 5.75], o: { r: 1.25, h: 18, base: 3, bands: 2 } },

    // The yard.
    { p: 'heap', at: [-5.75, 0, -6], o: { w: 3.5, d: 4, h: 1.75 } },
    { p: 'crates', at: [-6.6, 0, -10.6], o: { n: 3, size: 1 } },
    { p: 'tank', at: [-5.75, 0, 9.75], o: { r: 1.5, h: 4, hoops: 1, hoop: 'awning' } },
    { p: 'crates', at: [1, 0, 9.5], o: { n: 5, size: 1 } },
    { p: 'barrels', at: [6, 0, 9.5], o: { n: 2, skin: 'awning' } },
  ],
};
export default recipe;

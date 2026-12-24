import type { Recipe } from '../kit/recipe';

/**
 * The tuba works: the chimney is a tuba, and every puff from it a low note. The rest is a good plain brick works.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I203-2',
  name: 'Tuba works',
  w: 24,
  d: 24,
  paint: {
    wall: 'redbrick',
    wall_alt: 'oat',
    roof: 'pine',
    accent: 'sunflower',
    awning: 'green',
    sign: 'yellow',
    door: 'pine',
    metal: 'gunmetal',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // Three storeys to the road.
    { p: 'block', at: [5, 0, -0.5], o: { w: 12, d: 19, h: 9 } },
    { p: 'band', at: [5, 0, -0.5], o: { w: 12, d: 19, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    { p: 'band', at: [5, 8.4, -0.5], o: { w: 12, d: 19, style: 'cornice', h: 0.6, out: 0.35, skin: 'trim' } },
    {
      p: 'fac_shed_roof',
      at: [5, 9, -0.5],
      o: { w: 12, d: 19, rise: 3.25, eave: 0.4, verge: 0.4, seams: 5, on: 'lights', n: 3 },
    },
    { p: 'round_window', at: [5, 10, -10], o: { r: 1 } },
    { p: 'window', at: [5, 1.5, -10], o: { w: 2, h: 2.5, top: 'arch', bars: 'grid' }, row: [2, 6.5] },
    { p: 'window', at: [5, 5.25, -10], o: { w: 2, h: 2.25, top: 'arch', bars: 'grid' }, row: [3, 3.25] },
    { p: 'barn_door', at: [5, 0.05, -10], o: { w: 3, h: 3.5 } },
    {
      p: 'window',
      at: [11, 1.5, -0.5],
      turn: 6,
      o: { w: 2, h: 2.5, top: 'arch', bars: 'grid' },
      row: [4, 4.25],
    },
    {
      p: 'window',
      at: [11, 5.25, -0.5],
      turn: 6,
      o: { w: 2, h: 2.25, top: 'arch', bars: 'grid' },
      row: [4, 4.25],
    },
    {
      p: 'window',
      at: [-1, 5.25, -4],
      turn: 2,
      o: { w: 2, h: 2.25, top: 'arch', bars: 'grid' },
      row: [2, 4.25],
    },

    // A lower wing behind the tuba.
    { p: 'block', at: [-6, 0, 4.75], o: { w: 10, d: 8.5, h: 5, skin: 'wall' } },
    { p: 'lean_roof', at: [-6, 5, 4.75], o: { w: 10, d: 8.5, rise: 2, eave: 0.4, courses: 2 } },
    { p: 'window', at: [-6, 1.5, 0.5], o: { w: 2, h: 2.25, top: 'arch', bars: 'grid' }, row: [3, 3] },
    { p: 'window', at: [-11, 1.5, 4.75], turn: 2, o: { w: 2, h: 2.25, bars: 'cross' }, row: [2, 3.5] },
    { p: 'roll_door', at: [-6, 0.05, 9], turn: 4, o: { w: 4, h: 3.75, ribs: 5 } },
    { p: 'roll_door', at: [5, 0.05, 9], turn: 4, o: { w: 4, h: 3.75, ribs: 5 } },
    { p: 'window', at: [5, 5.25, 9], turn: 4, o: { w: 2, h: 2.25, bars: 'cross' }, row: [3, 3.25] },

    // The tuba.
    { p: 'tech_tuba', at: [-6.75, 0, -5], o: { h: 17 } },
    { p: 'crates', at: [-6, 0, 10.4], o: { n: 3, size: 1 } },
    {
      p: 'fac_tin_stack',
      at: [8.75, 0, 10.4],
      o: { n: 3, tiers: 2, r: 0.6, h: 1, skin: 'accent', band: 'trim' },
    },
  ],
};
export default recipe;

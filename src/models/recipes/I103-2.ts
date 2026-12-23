import type { Recipe } from '../kit/recipe';

/**
 * The brewery: two great copper domes shine behind a glass front, a malt tower stands over them with its hat
 * on, and the barrels are out in the yard.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I103-2',
  name: 'Brewery',
  w: 16,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'oat',
    roof: 'leaf',
    accent: 'copper',
    sign: 'yellow',
    awning: 'green',
    door: 'leaf',
    metal: 'copper',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The malt tower.
    { p: 'block', at: [4.5, 0, -5.5], o: { w: 6, d: 9, h: 11.5 } },
    { p: 'band', at: [4.5, 0, -5.5], o: { w: 6, d: 9, style: 'plinth', h: 1, out: 0.15, skin: 'wall_alt' } },
    {
      p: 'band',
      at: [4.5, 11.2, -5.5],
      o: { w: 6, d: 9, style: 'cornice', h: 0.5, out: 0.25, skin: 'wall_alt' },
    },
    { p: 'hat_roof', at: [4.5, 11.7, -5.5], o: { style: 'hip', w: 6, d: 9, rise: 3, eave: 0.4, courses: 2 } },
    {
      p: 'window',
      at: [4.5, 4.75, -10],
      o: { w: 1.25, h: 2.25, top: 'arch', bars: 'cross' },
      row: [2, 2.75],
      up: [2, 3.25],
    },
    { p: 'roll_door', at: [4.5, 0.05, -10], o: { w: 3.25, h: 3.25, ribs: 4 } },
    {
      p: 'window',
      at: [7.5, 1.5, -5.5],
      turn: 6,
      o: { w: 1.25, h: 2.25, top: 'arch' },
      row: [3, 2.75],
      up: [3, 3.25],
    },

    // The brewhouse: a low glass front, and the coppers standing up through its deck.
    { p: 'block', at: [-2.75, 0, -5], o: { w: 8.5, d: 8, h: 4, skin: 'wall', top: 'paving' } },
    { p: 'ribbon', at: [-2.75, 0.75, -9], o: { w: 7.5, h: 2.5, runs: 4, frame: 'deep' } },
    {
      p: 'band',
      at: [-2.75, 3.7, -5],
      o: { w: 8.5, d: 8, style: 'cornice', h: 0.5, out: 0.2, skin: 'wall_alt' },
    },
    { p: 'fac_brew_copper', at: [-0.9, 4, -5.5], o: { r: 1.75, h: 5, sides: 8 } },
    { p: 'fac_brew_copper', at: [-4.9, 4, -5.5], o: { r: 1.75, h: 5, sides: 8 } },
    { p: 'window', at: [-7, 1, -5], turn: 2, o: { w: 2, h: 2, top: 'arch' }, row: [2, 3.25] },

    // The cellars behind.
    { p: 'block', at: [0.75, 0, 3.5], o: { w: 13.5, d: 9, h: 4.5 } },
    {
      p: 'fac_shed_roof',
      at: [0.75, 4.5, 3.5],
      o: { w: 13.5, d: 9, rise: 2.25, eave: 0.2, verge: 0.3, seams: 4 },
    },
    { p: 'window', at: [7.5, 1.5, 3.5], turn: 6, o: { w: 1.5, h: 2, top: 'arch' }, row: [2, 3.5] },
    { p: 'dock', at: [2.5, 0, 8], turn: 4, o: { w: 6, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 8], turn: 4, o: { w: 2.25, h: 2.75, ribs: 3, role: 'metal' } },
    { p: 'roll_door', at: [1, 1, 8], turn: 4, o: { w: 2.25, h: 2.75, ribs: 3, role: 'metal' } },
    { p: 'fac_flue', at: [-6.75, 0, 3], o: { r: 0.75, h: 15, bands: 2 } },

    // Barrels.
    { p: 'barrels', at: [-4, 0, 10], o: { n: 5, skin: 'accent' } },
    { p: 'barrels', at: [-4.75, 0, -10.5], o: { n: 3, skin: 'accent' } },
    { p: 'barrels', at: [6, 0, 10.5], o: { n: 3, skin: 'accent' } },
  ],
};
export default recipe;

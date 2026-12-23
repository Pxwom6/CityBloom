import type { Recipe } from '../kit/recipe';

/**
 * The barrel works: its hall is a barrel too, half sunk in the ground, hoops and all.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I201-2',
  name: 'Barrel works',
  w: 24,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'brick',
    roof: 'pine',
    accent: 'crust',
    awning: 'green',
    sign: 'yellow',
    door: 'pine',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The great barrel, its head to the road.
    {
      p: 'tech_barrel',
      at: [3, 0, -0.5],
      o: { r: 7.5, l: 19, pose: 'half sunk', hoops: 4, skin: 'wood', second: 'accent', cork: true },
    },
    { p: 'barn_door', at: [3, 0.05, -9.75], o: { w: 4.5, h: 4.5 } },
    { p: 'round_window', at: [3, 6.75, -9.75], o: { r: 1.25 } },
    { p: 'window', at: [-1, 1.5, -9.75], o: { w: 1.5, h: 2, top: 'arch', bars: 'cross' } },
    { p: 'window', at: [7, 1.5, -9.75], o: { w: 1.5, h: 2, top: 'arch', bars: 'cross' } },
    { p: 'roll_door', at: [3, 0.05, 8.75], turn: 4, o: { w: 4.5, h: 4, ribs: 5 } },
    { p: 'round_window', at: [3, 6.75, 8.75], turn: 4, o: { r: 1.25 } },

    // The office leans on its side.
    { p: 'block', at: [-7.25, 0, -1], o: { w: 6.5, d: 11, h: 4 } },
    { p: 'lean_roof', at: [-7.25, 4, -1], turn: 2, o: { w: 11, d: 6.5, rise: 2.25, eave: 0.4, courses: 2 } },
    { p: 'door', at: [-8.75, 0.05, -6.5], o: { w: 1.5, h: 2.75, top: 'arch' } },
    { p: 'window', at: [-6, 1.25, -6.5], o: { w: 1.75, h: 1.75, bars: 'cross' } },
    { p: 'window', at: [-10.5, 1.25, -1], turn: 2, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [3, 3.25] },
    { p: 'window', at: [-7.25, 1.25, 4.5], turn: 4, o: { w: 1.75, h: 1.75, bars: 'cross' } },

    {
      p: 'smoke_stack',
      at: [-8.75, 0, 8],
      o: { r: 1.25, h: 20, base: 3, bands: 2, skin: 'wall_alt', band: 'trim' },
    },

    // New barrels, and the staves for the next.
    { p: 'tech_barrel', at: [-9.5, 0, -9.5], o: { r: 1, l: 2.5, second: 'wood' } },
    { p: 'tech_barrel', at: [-7.25, 0, -9.75], o: { r: 1, l: 2.5, second: 'wood' } },
    { p: 'fac_plank_stack', at: [-3.5, 0, 10.5], o: { w: 4, d: 1.75, n: 3 } },
  ],
};
export default recipe;

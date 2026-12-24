import type { Recipe } from '../kit/recipe';

/**
 * The sawmill: a round saw blade as big as the shed stands up through its roof, with logs stacked on one side
 * and clean planks on the other.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I103-5',
  name: 'Sawmill',
  w: 24,
  d: 24,
  paint: {
    wall: 'larch',
    wall_alt: 'oat',
    roof: 'leaf',
    accent: 'tomato',
    sign: 'apricot',
    awning: 'green',
    door: 'oak',
    metal: 'steel',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The long shed, open at the front, and its blade.
    { p: 'block', at: [1.5, 0, 3.5], o: { w: 20, d: 10, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [1.5, 5, 3.5],
      turn: 2,
      o: { w: 10, d: 20, rise: 3, eave: 0.6, verge: 0.4, seams: 6 },
    },
    { p: 'barn_door', at: [-1.5, 0.05, -1.5], o: { w: 4, h: 4 }, row: [2, 10] },
    { p: 'window', at: [-1.5, 1.5, -1.5], o: { w: 1.25, h: 2, bars: 'cross' } },
    { p: 'window', at: [11.5, 1.5, 3.5], turn: 6, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 4] },
    { p: 'roll_door', at: [6, 0.05, 8.5], turn: 4, o: { w: 4, h: 3.75, ribs: 5, role: 'accent' } },
    { p: 'window', at: [0, 1.5, 8.5], turn: 4, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 4] },

    { p: 'block', at: [6.5, 0, -4.5], o: { w: 5, d: 6, h: 3.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [6.5, 3.5, -4.5],
      o: { w: 5, d: 6, rise: 1.75, eave: 0.3, verge: 0.4, seams: 3, ends: 'wall_alt' },
    },
    { p: 'block', at: [-3.5, 0, -4], o: { w: 9.5, d: 1.5, h: 1.6, skin: 'accent' } },
    { p: 'fac_saw_blade', at: [-3.5, 1.5, -4], o: { r: 4, up: 3, teeth: 14, seen: true } },
    { p: 'door', at: [7.25, 0.05, -7.5], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [5.25, 1, -7.5], o: { w: 1.5, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [9, 1, -4.5], turn: 6, o: { w: 2.5, h: 1.5, bars: 'cross' } },

    // Logs in, planks out.
    { p: 'fac_log_pile', at: [-7, 0, -9], o: { n: 5, tiers: 4, r: 0.6, l: 5, ends: 'sign' } },
    { p: 'fac_plank_stack', at: [2.5, 0, -10], o: { w: 4, d: 2, n: 5 } },
    { p: 'fac_flue', at: [-10, 0, 0], o: { r: 0.8, h: 14, skin: 'metal' } },
    { p: 'heap', at: [-9, 0, 10], o: { w: 4, d: 3, h: 1.75, skin: 'sign' } },
    { p: 'fac_plank_stack', at: [0, 0, 10.4], o: { w: 5, d: 2, n: 3, skin: 'sign' } },
  ],
};
export default recipe;

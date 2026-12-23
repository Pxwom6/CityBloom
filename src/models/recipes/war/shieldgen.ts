import type { Recipe } from '../../kit/recipe';

/** The bubble bottle: a jar of bubble mixture as big as a house, and in its wand the bubble it blows over the town. */
const recipe: Recipe = {
  v: 1,
  id: 'shieldgen',
  name: 'Bubble bottle',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'teal',
    glass: 'pool',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.25], o: { w: 5, d: 5.5, of: 'paving', layer: 1 } },
    { p: 'turret', at: [0, 0, 0], o: { r: 7.25, h: 0.75, sides: 12, skin: 'accent' } },
    { p: 'war_bubbles', at: [0, 0.75, 0], o: { r: 6, h: 6.5, ring: 4.25, skin: 'metal' } },
    { p: 'door', at: [0, 0.75, -6.1], o: { w: 2, h: 2.75, top: 'arch', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -7.25], o: { w: 3, n: 3, rise: 0.25 } },
    // Some that got away.
    { p: 'war_bubble', at: [8.75, 0.05, -5], o: { r: 1.75 } },
    { p: 'war_bubble', at: [9.75, 0.05, 1.25], o: { r: 1 } },
    { p: 'war_bubble', at: [-9.25, 0.05, 3], o: { r: 1.5 } },
    { p: 'war_sentry', at: [4.25, 0.05, -10], o: { w: 2, h: 4 } },
    { p: 'civ_flag', at: [-6, 0.05, -9.75], o: { h: 8, w: 2.5 } },
    { p: 'tree_spot', at: [-9.5, 0, 9.5] },
    { p: 'tree_spot', at: [9.5, 0, 9.5] },
  ],
};
export default recipe;

import type { Recipe } from '../../kit/recipe';

/** The firework crate: six rockets with their noses at the sky, on a turning stand. */
const recipe: Recipe = {
  v: 1,
  id: 'interceptor',
  name: 'Firework crate',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -1.5], o: { w: 21, d: 20, of: 'paving', layer: 1 } },
    { p: 'turret', at: [3.5, 0.05, 1], o: { r: 5.5, h: 1.25, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [3.5, 0.75, 1], o: { r: 5.5, h: 0.5, out: 0.25, sides: 12, skin: 'wall_alt' } },
    { p: 'war_rockets', at: [3.5, 1.3, 1.5], turn: 1, o: { n: 3, rows: 2, l: 8.5, r: 0.85 } },
    // The hut under a round sheet roof, and what is still in its box.
    { p: 'block', at: [-7, 0, 1], o: { w: 6, d: 10, h: 2.5 } },
    {
      p: 'fac_shed_roof',
      at: [-7, 2.5, 1],
      o: { shape: 'arch', w: 6, d: 10, rise: 2.5, eave: 0.3, skin: 'accent', ends: 'wall', seams: 4 },
    },
    { p: 'door', at: [-7, 0.1, -4], o: { w: 1.75, h: 2.5, leaves: 2 } },
    { p: 'round_window', at: [-7, 3.75, -4], o: { r: 0.6 } },
    { p: 'window', at: [-10, 0.9, 1], turn: 2, o: { w: 1.25, h: 1.25, frame: 'flat' }, row: [3, 3] },
    { p: 'window', at: [-7, 1.25, 6], turn: 4, o: { w: 1.5, h: 1.75, frame: 'flat' }, row: [2, 2.75] },
    { p: 'war_bags', at: [3.5, 0.1, -7.5], o: { w: 7, rows: 3 } },
    { p: 'war_sentry', at: [-1.75, 0.1, -9], o: { hat: 'accent' } },
    { p: 'civ_flag', at: [-9.5, 0.1, -9], o: { h: 7, w: 2.25 } },
    { p: 'tree_spot', at: [-9.5, 0, 9.75] },
    { p: 'tree_spot', at: [9.5, 0, 9.5] },
  ],
};
export default recipe;

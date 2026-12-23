import type { Recipe, Use } from '../../kit/recipe';

/** The conjuror's hoop: jump through it here and you are there, between two top hats, a rabbit in one of them. */
const hat = (x: number): Use[] => [
  {
    p: 'top_hat',
    at: [x, 0.05, 2],
    o: { r: 4, brim: 0.75, h: 8, skin: 'metal', ribbon: 'awning', feather: false },
  },
  { p: 'war_wand', at: [Math.sign(x) * 14, 0.05, 1.5], o: { h: 25, r: 1 } },
  { p: 'war_sentry', at: [Math.sign(x) * 14, 0.05, -12.5], o: { w: 2, h: 4 } },
];
const recipe: Recipe = {
  v: 1,
  id: 'expressgate',
  name: 'Conjuror’s hoop',
  w: 48,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'plum',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, -3], o: { w: 24, d: 26, of: 'paving', layer: 1 } },
    // The carpet it stands on, with a star.
    {
      p: 'civ_badge',
      at: [0, 0.1, -9],
      o: { shape: 'star', s: 9, lies: true, back: 'disc', out: 0.15, skin: 'sign', under: 'awning' },
    },
    { p: 'war_hoop', at: [0, 0, 0], o: { r: 11.5, wide: 2.25 } },
    { p: 'civ_star', at: [0, 27, 0], o: { s: 6 } },
    ...hat(19),
    ...hat(-19),
    { p: 'war_rabbit', at: [19, 8, 2], o: { h: 7 } },
    { p: 'civ_flag', at: [21.5, 0.05, -13.5], o: { h: 9, w: 3 } },
    { p: 'tree_spot', at: [21, 0, 13] },
    { p: 'tree_spot', at: [-21, 0, 13] },
    { p: 'tree_spot', at: [-21, 0, -12.5] },
  ],
};
export default recipe;

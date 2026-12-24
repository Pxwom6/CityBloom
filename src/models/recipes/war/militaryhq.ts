import type { Recipe, Use } from '../../kit/recipe';

/** The star with a crown: a house built as a star, a round tower in the middle of it, and on that a gold crown. */
const light = (turn: number, at: [number, number, number]): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.75, h: 3, frame: 'flat', top: 'arch' },
});
const recipe: Recipe = {
  v: 1,
  id: 'militaryhq',
  name: 'Star with a crown',
  w: 40,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -15], o: { w: 14, d: 10, of: 'paving', layer: 1 } },
    { p: 'war_star', at: [0, 0, 0], o: { r: 19, h: 8, waist: 0.55, rise: 3, windows: 3 } },
    { p: 'turret', at: [0, 8, 0], o: { r: 5, h: 10, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [0, 10.75, 0], o: { r: 5, h: 0.75, out: 0.25, sides: 12, skin: 'wall_alt' } },
    { p: 'turret_band', at: [0, 17, 0], o: { r: 5, h: 1, out: 0.4, sides: 12 } },
    { p: 'war_crown', at: [0, 18, 0], o: { r: 5, h: 4.5, points: 8 } },
    { p: 'fac_sky_dish', at: [0, 21, 0], o: { r: 2.75, mount: 2.5 } },
    light(0, [0, 12.5, -5]),
    light(2, [-5, 12.5, 0]),
    light(4, [0, 12.5, 5]),
    light(6, [5, 12.5, 0]),
    // The way in, in the notch between two points.
    { p: 'block', at: [0, 0, -11], o: { w: 7, d: 5, h: 7 } },
    {
      p: 'fac_shed_roof',
      at: [0, 7, -10],
      o: { w: 7, d: 7, rise: 2.5, eave: 0.4, skin: 'accent', ends: 'wall', edge: 'trim', seams: 0 },
    },
    {
      p: 'civ_badge',
      at: [0, 6.1, -13.5],
      o: { shape: 'star', s: 2.75, back: 'disc', out: 0.4, skin: 'sign', under: 'awning' },
    },
    { p: 'door', at: [0, 0.5, -13.5], o: { w: 2.5, h: 3, top: 'arch', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -13.5], o: { w: 5, n: 2, rise: 0.25 } },
    { p: 'war_sentry', at: [5, 0.1, -15.5], o: { w: 2, h: 4 } },
    { p: 'war_sentry', at: [-5, 0.1, -15.5], o: { w: 2, h: 4 } },
    { p: 'civ_flag', at: [8.5, 0.05, -18.5], o: { h: 10, w: 3 } },
    { p: 'civ_flag', at: [-8.5, 0.05, -18.5], o: { h: 10, w: 3 } },
    // A way out at the back, between the two points there.
    { p: 'topiary', at: [13.5, 0.05, -18], o: { shape: 'ball', r: 1, h: 2.25 } },
    { p: 'topiary', at: [-14, 0.05, -18], o: { shape: 'ball', r: 1, h: 2.25 } },
    { p: 'tree_spot', at: [15, 0, 13] },
    { p: 'tree_spot', at: [-15, 0, 13] },
    { p: 'tree_spot', at: [11, 0, 17] },
    { p: 'tree_spot', at: [-11, 0, 17] },
  ],
};
export default recipe;

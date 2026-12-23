import type { Recipe, Use } from '../../kit/recipe';

/** The boxing glove on a spring: what the lab was working on has just come out through the roof. */
const windows = (turn: number, at: [number, number, number], n: number): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.5, h: 2, frame: 'flat' },
  row: [n, 3],
  up: [2, 3.5],
});
const recipe: Recipe = {
  v: 1,
  id: 'militarylab',
  name: 'Boxing glove on a spring',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, -12], o: { w: 28, d: 7, of: 'paving', layer: 1 } },
    { p: 'block', at: [2, 0, 1], o: { w: 22, d: 16, h: 8, corner: 'round', which: 'front', r: 3 } },
    {
      p: 'band',
      at: [2, 0, 1],
      o: {
        w: 22,
        d: 16,
        corner: 'round',
        which: 'front',
        r: 3,
        style: 'plinth',
        h: 0.75,
        out: 0.2,
        skin: 'wall_alt',
      },
    },
    { p: 'parapet', at: [2, 8, 1], o: { w: 22, d: 16, corner: 'round', which: 'front', r: 3, h: 0.75 } },
    // The hatch in the roof, its lid thrown back, and what came out.
    { p: 'block', at: [2, 8, 1], o: { w: 9, d: 9, h: 2.25, skin: 'accent' } },
    { p: 'band', at: [2, 9.9, 1], o: { w: 9, d: 9, h: 0.4, out: 0.2, skin: 'metal' } },
    { p: 'block', at: [2, 10, 6], o: { w: 9.5, d: 0.75, h: 7, skin: 'accent' } },
    { p: 'war_spring', at: [2, 10, 0.5], o: { r: 2.25, h: 8, turns: 3, thick: 0.45 } },
    { p: 'war_glove', at: [2, 18, 0.5], o: { h: 10 } },
    windows(0, [8, 1.25, -7], 2),
    windows(0, [-4, 1.25, -7], 2),
    windows(4, [2, 1.25, 9], 6),
    windows(2, [-9, 1.25, 2.5], 3),
    windows(6, [13, 1.25, 2.5], 3),
    { p: 'door', at: [2, 0.1, -7], o: { w: 2.5, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'awning', at: [2, 4.35, -7], o: { w: 4, out: 1.75, stripes: 7 } },
    { p: 'ribbon', at: [2, 5, -7], o: { w: 4, h: 2, frame: 'flat', runs: 1 } },
    // Where they try things out.
    { p: 'war_target', at: [-12.5, 0.05, -6], o: { r: 2, up: 0.75 } },
    { p: 'war_target', at: [-12.5, 0.05, 3], o: { r: 2, up: 0.75 } },
    { p: 'war_bags', at: [-12.75, 0.05, 7.5], o: { w: 5, rows: 4 } },
    { p: 'civ_flag', at: [9, 0.05, -14], o: { h: 9, w: 2.5 } },
    { p: 'war_sentry', at: [-3, 0.05, -13.5] },
    { p: 'tree_spot', at: [-12, 0, 13] },
    { p: 'tree_spot', at: [12.5, 0, 13] },
  ],
};
export default recipe;

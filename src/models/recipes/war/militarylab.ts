import type { Recipe, Use } from '../../kit/recipe';

/** The boxing glove on a spring: the lab is a jack-in-the-box with its handle on the side, and somebody has just turned it. */
const windows = (turn: number, at: [number, number, number], n: number, apart = 3): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.5, h: 2, frame: 'flat' },
  row: [n, apart],
  up: [2, 3.75],
});
/** An olive post at a corner of the box. */
const corner = (x: number, z: number): Use => ({
  p: 'block',
  at: [x, 0, z],
  o: { w: 1.5, d: 1.5, h: 10, skin: 'accent' },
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
    // The box.
    { p: 'block', at: [0.5, 0, 1.5], o: { w: 20, d: 17, h: 10 } },
    corner(-9.25, -6.75),
    corner(10.25, -6.75),
    corner(-9.25, 9.75),
    corner(10.25, 9.75),
    {
      p: 'band',
      at: [0.5, 0, 1.5],
      o: { w: 20, d: 17, style: 'plinth', h: 0.75, out: 0.4, skin: 'accent' },
    },
    { p: 'band', at: [0.5, 9.25, 1.5], o: { w: 20, d: 17, h: 0.75, out: 0.4, skin: 'accent' } },
    { p: 'parapet', at: [0.5, 10, 1.5], o: { w: 20, d: 17, h: 0.5, skin: 'accent' } },
    // Its lid, thrown back, and what jumped out.
    { p: 'block', at: [0.5, 10, 9.5], o: { w: 20.5, d: 1, h: 13, skin: 'accent' } },
    {
      p: 'civ_badge',
      at: [0.5, 16.5, 10],
      turn: 4,
      o: { shape: 'star', s: 6, back: 'disc', out: 0.4, skin: 'sign', under: 'awning' },
    },
    { p: 'turret', at: [0.5, 10, 1], o: { r: 4, h: 1, skin: 'accent', sides: 12 } },
    { p: 'war_spring', at: [0.5, 11, 1], o: { r: 2.75, h: 8, turns: 3, thick: 0.5 } },
    { p: 'war_glove', at: [0.5, 19, 1], o: { h: 12 } },
    { p: 'war_crank', at: [10.5, 5, 1.5], turn: 6, o: { s: 4 } },
    windows(0, [6.5, 1.5, -7], 2),
    windows(0, [-5.5, 1.5, -7], 2),
    windows(4, [0.5, 1.5, 10], 5, 3.25),
    windows(2, [-9.5, 1.5, 1.5], 4, 3.25),
    windows(6, [10.5, 1.5, 6.25], 1),
    windows(6, [10.5, 1.5, -3.25], 1),
    { p: 'door', at: [0.5, 0.1, -7], o: { w: 2.5, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'awning', at: [0.5, 4.35, -7], o: { w: 4, out: 1.75, stripes: 7 } },
    {
      p: 'civ_badge',
      at: [0.5, 7.1, -7],
      o: { shape: 'star', s: 2.75, back: 'disc', out: 0.35, skin: 'sign', under: 'awning' },
    },
    // Where they try things out.
    { p: 'war_target', at: [-12.75, 0.05, -5], o: { r: 2, up: 0.75 } },
    { p: 'war_target', at: [-12.75, 0.05, 3], o: { r: 2, up: 0.75 } },
    { p: 'war_bags', at: [-13, 0.05, 7.5], o: { w: 5, rows: 4 } },
    { p: 'civ_flag', at: [9, 0.05, -14], o: { h: 9, w: 2.5 } },
    { p: 'war_sentry', at: [-3.5, 0.05, -13.5] },
    { p: 'tree_spot', at: [-12, 0, 13] },
    { p: 'tree_spot', at: [12.5, 0, 13.25] },
  ],
};
export default recipe;

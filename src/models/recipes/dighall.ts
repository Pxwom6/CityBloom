import type { Colour } from '../kit/colours';
import type { Recipe, Use } from '../kit/recipe';

/** Forty gnomes under one hat: a hall that is a gnome's own head, its way in through his beard and its roof his hat. */
const guard = (x: number, z: number, coat: Colour, holds = 'nothing'): Use => ({
  p: 'dig_gnome',
  at: [x, 0.05, z],
  turn: x > 0 ? 2 : 6,
  o: { h: 2.75, holds },
  paint: { accent: coat },
});
const pane = (x: number, z: number, turn: 1 | 2 | 3 | 4 | 5 | 6 | 7): Use => ({
  p: 'window',
  at: [x, 1.75, z],
  turn,
  o: { w: 1.75, h: 3.25, top: 'arch', frame: 'moulded' },
  row: [2, 3.5],
});

const recipe: Recipe = {
  v: 1,
  id: 'dighall',
  name: 'Forty gnomes under one hat',
  w: 48,
  d: 40,
  paint: {
    wall: 'cream',
    wall_alt: 'salmon',
    awning: 'red',
    accent: 'blue',
    sign: 'sunflower',
    door: 'cocoa',
    wood: 'oak',
    metal: 'navy',
    trim: 'snow',
    roof: 'red',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -13.75], o: { w: 6, d: 12.5, of: 'paving', layer: 1 } },

    // His head, his hat, and the way in.
    { p: 'block', at: [0, 0, 3], o: { w: 21, d: 21, h: 7, corner: 'cut', r: 6 } },
    {
      p: 'band',
      at: [0, 0, 3],
      o: { w: 21, d: 21, corner: 'cut', r: 6, style: 'plinth', h: 1, out: 0.35, skin: 'wood' },
    },
    { p: 'dig_hat', at: [0, 7, 3], o: { r: 12, h: 21, leans: 6.5 } },
    { p: 'door', at: [0, 0.1, -7.5], o: { w: 2.5, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'dig_beard', at: [0, 0, -7.5], o: { w: 7.75, h: 3.5, gap: 2.75, high: 3 } },
    { p: 'round_window', at: [0, 5.5, -7.5], o: { r: 0.9, bars: 'cross' }, row: [2, 4.5] },
    pane(10.5, 3, 6),
    pane(-10.5, 3, 2),
    pane(0, 13.5, 4),
    pane(7.5, -4.5, 7),
    pane(-7.5, -4.5, 1),
    pane(7.5, 10.5, 5),
    pane(-7.5, 10.5, 3),

    // A guard of honour, who were out here first.
    guard(4.75, -17.5, 'blue', 'lantern'),
    guard(-4.75, -17.5, 'leaf', 'lantern'),
    guard(4.75, -13.5, 'sunflower'),
    guard(-4.75, -13.5, 'plum', 'spade'),
    guard(4.75, -9.75, 'teal', 'fishing rod'),
    guard(-4.75, -9.75, 'marigold'),

    // What the paper said it was, on a plinth, where nobody can miss it.
    {
      p: 'block',
      at: [15.5, 0, -12],
      o: { w: 7, d: 3, h: 1, skin: 'wall_alt' },
      paint: { wall_alt: 'stone' },
    },
    {
      p: 'zoo_carrot',
      at: [15.5, 1, -12],
      o: { l: 7, r: 1.25, skin: 'accent' },
      paint: { accent: 'tangerine' },
    },
    { p: 'civ_flower_rows', at: [-15.5, 0.05, -12], o: { w: 7, d: 4, rows: 3 } },
    { p: 'seat', at: [14.5, 0.1, -7.5], o: {} },
    { p: 'seat', at: [-14.5, 0.1, -7.5], o: {} },
    { p: 'hedge', at: [0, 0.05, -19.25], o: { w: 17, h: 1 }, row: [2, 27] },
    { p: 'topiary', at: [0, 0.05, -9.5], o: { shape: 'ball', r: 1, h: 2.25 }, row: [2, 19] },
    { p: 'tree_spot', at: [20.5, 0, 15.5] },
    { p: 'tree_spot', at: [-20.5, 0, 15.5] },
    { p: 'tree_spot', at: [20.5, 0, 3] },
    { p: 'tree_spot', at: [-20.5, 0, 3] },
    { p: 'tree_spot', at: [11.5, 0, 17] },
    { p: 'tree_spot', at: [-11.5, 0, 17] },
  ],
};
export default recipe;

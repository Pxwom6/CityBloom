import type { Recipe, Use } from '../kit/recipe';

/** The 8:14: a hall that is a tram as big as a house, waiting at a stop where it is 8:13. */
const wheel = (x: number, turn: 0 | 4): Use => ({
  p: 'dig_wheel',
  at: [x, 0, turn ? 10 : -2],
  turn,
  o: { r: 1.75, out: 0.5 },
});
const panes = (z: number, turn: 0 | 4): Use => ({
  p: 'window',
  at: [0, 4.75, z],
  turn,
  o: { w: 2.75, h: 2.75, frame: 'moulded', bars: 'rail' },
  row: [8, 3.5],
});
const umbrella = (x: number, z: number, skin: 'awning' | 'sign' | 'accent'): Use => ({
  p: 'fac_giant_umbrella',
  at: [x, 0.05, z],
  o: { r: 2, h: 2.75, skin },
});

const recipe: Recipe = {
  v: 1,
  id: 'digtram',
  name: 'The 8:14, waiting for 8:14',
  w: 48,
  d: 40,
  paint: {
    wall: 'cream',
    wall_alt: 'leaf',
    accent: 'leaf',
    trim: 'cream',
    awning: 'red',
    sign: 'sunflower',
    door: 'cocoa',
    wood: 'honey',
    metal: 'gunmetal',
    roof: 'leaf',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -14], o: { w: 5, d: 12, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -5.25], o: { w: 40, d: 5.5, of: 'paving', layer: 2 } },
    // What it stands on, and what it would go along.
    { p: 'fac_rail_track', at: [-19, 0.1, 4], turn: 2, o: { l: 5, w: 4, n: 4 } },
    { p: 'fac_rail_track', at: [19, 0.1, 4], turn: 2, o: { l: 5, w: 4, n: 4 } },

    { p: 'block', at: [0, 0, 4], o: { w: 32, d: 12, h: 4.25, corner: 'round', r: 3.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 4.25, 4], o: { w: 32, d: 12, h: 4, corner: 'round', r: 3.5 } },
    {
      p: 'band',
      at: [0, 4, 4],
      o: { w: 32, d: 12, corner: 'round', r: 3.5, style: 'line', h: 0.5, out: 0.2, skin: 'wood' },
    },
    { p: 'dig_tram_roof', at: [0, 8.25, 4], o: { l: 32, w: 12, h: 3.5, lamps: 2 } },
    { p: 'door', at: [0, 0.15, -2], o: { w: 3, h: 3.25, top: 'square', glass: 'light', leaves: 2 } },
    panes(-2, 0),
    panes(10, 4),
    { p: 'window', at: [16, 4.75, 4], turn: 6, o: { w: 3, h: 2.75, frame: 'moulded' }, row: [2, 3.5] },
    { p: 'window', at: [-16, 4.75, 4], turn: 2, o: { w: 3, h: 2.75, frame: 'moulded' }, row: [2, 3.5] },
    ...[-12, -7.5, 7.5, 12].flatMap((x) => [wheel(x, 0), wheel(x, 4)]),

    // The stop, whose clock says there is a minute yet; and everything anybody ever left on it.
    { p: 'dig_stop', at: [10, 0.15, -10.5], o: { h: 9 } },
    { p: 'seat', at: [15, 0.1, -10], o: {} },
    { p: 'seat', at: [-9, 0.1, -10], o: {} },
    umbrella(-14, -12, 'awning'),
    umbrella(-18, -9.5, 'sign'),
    umbrella(-19.5, -14.5, 'accent'),
    umbrella(18.5, -14, 'awning'),
    { p: 'crates', at: [5, 0.1, -10.5], o: { skin: 'awning' } },
    { p: 'hedge', at: [0, 0.05, -19.25], o: { w: 17.5, h: 1 }, row: [2, 27] },
    { p: 'tree_spot', at: [0, 0, 15.5], row: [5, 9] },
  ],
};
export default recipe;

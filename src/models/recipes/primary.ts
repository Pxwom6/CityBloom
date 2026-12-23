import type { Recipe, Use } from '../kit/recipe';

/** The bell-turret school: sunny walls under a red roof, a bell on the ridge, and a playground behind a fence of crayons. */
const win = (at: [number, number, number], n: number, apart: number, turn: 0 | 2 | 4 | 6 = 0): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 2, h: 1.75, frame: 'flat', bars: 'cross' },
  row: [n, apart],
});

const recipe: Recipe = {
  v: 1,
  id: 'primary',
  name: 'Bell-turret school',
  w: 32,
  d: 24,
  paint: {
    wall: 'lemon',
    wall_alt: 'cream',
    roof: 'poppy',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    wood: 'larch',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 24, of: 'grass' } },
    { p: 'ground', at: [-5, 0, -6.75], o: { w: 4, d: 10.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [9, 0, -4], o: { w: 12.5, d: 11, of: 'paving', layer: 1 } },

    // The long schoolroom, two storeys, its roof along the road.
    { p: 'block', at: [-5, 0, 3.75], o: { w: 19, d: 9.5, h: 6.75 } },
    { p: 'band', at: [-5, 3.3, 3.75], o: { w: 19, d: 9.5, h: 0.35, out: 0.15 } },
    {
      p: 'fac_shed_roof',
      at: [-5, 6.75, 3.75],
      turn: 2,
      o: { w: 9.5, d: 19, rise: 3.5, eave: 0.6, verge: 0.4, seams: 0, ends: 'wall', thick: 0.35 },
    },

    // The way in: a gabled porch with a sun over the door, and the bell above it.
    { p: 'block', at: [-5, 0, -1.75], o: { w: 5.5, d: 3, h: 6.75 } },
    {
      p: 'fac_shed_roof',
      at: [-5, 6.75, 0.5],
      o: { w: 5.5, d: 7.5, rise: 2.5, eave: 0.5, verge: 0.4, seams: 0, ends: 'wall', thick: 0.35 },
    },
    { p: 'door', at: [-5, 0.25, -3.25], o: { w: 2.5, h: 3, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'stairs', at: [-5, 0, -3.25], o: { w: 4, n: 1, rise: 0.25 } },
    { p: 'round_window', at: [-5, 5.25, -3.25], o: { r: 1 } },
    { p: 'civ_belfry', at: [-5, 9.4, 3.75], o: { w: 2.75, h: 1.75, rise: 2.5 } },

    // Its windows.
    win([-10.6, 1, -1], 2, 3, 0),
    win([-10.6, 4.25, -1], 2, 3, 0),
    win([1, 1, -1], 2, 3, 0),
    win([1, 4.25, -1], 2, 3, 0),
    win([-5, 1, 8.5], 5, 3.5, 4),
    win([-5, 4.25, 8.5], 5, 3.5, 4),
    win([-14.5, 1, 3.75], 2, 3.5, 2),
    win([-14.5, 4.25, 3.75], 2, 3.5, 2),
    win([4.5, 4.25, 3.75], 2, 3.5, 6),

    // The playground: a slide, a climbing frame of toy blocks, a ball, and hopscotch.
    { p: 'civ_slide', at: [12, 0.15, -3.75], o: { s: 3.5 } },
    { p: 'toy_block', at: [6.25, 0.1, -1], o: { s: 1.75, skin: 'accent', shape: 'star' } },
    { p: 'toy_block', at: [8.25, 0.1, -0.75], o: { s: 1.75, skin: 'awning', shape: 'square' } },
    { p: 'toy_block', at: [7.25, 1.85, -0.9], o: { s: 1.75, skin: 'sign', shape: 'round', mark: 'awning' } },
    {
      p: 'ground',
      at: [6.25, 0, -6],
      o: { w: 1, d: 1, of: 'water', layer: 2 },
      row: [3, 1.5],
    },
    { p: 'ground', at: [7, 0, -4.6], o: { w: 1, d: 1, of: 'wood', layer: 2 }, row: [2, 1.5] },

    // The fence of crayons, and two pencils for a gate.
    { p: 'civ_crayons', at: [4.25, 0.05, -11.5], o: { w: 13.5, n: 15, h: 1.75 } },
    { p: 'civ_crayons', at: [-11.75, 0.05, -11.5], o: { w: 7.5, n: 8, h: 1.75 } },
    {
      p: 'hs_giant_pencil',
      at: [-5, 0.05, -11.25],
      o: { r: 0.5, h: 5, tip: 1.25, skin: 'sign', lead: 'accent', foot: 'awning' },
      row: [2, 4.6],
    },
    { p: 'flower_bed', at: [-9.75, 0.1, -2.25], o: { w: 3.5, d: 1 } },
    { p: 'flower_bed', at: [0, 0.1, -2.25], o: { w: 3.5, d: 1 } },
    {
      p: 'civ_car',
      at: [13.5, 0.1, -0.25],
      turn: 0,
      o: { kind: 'bus', l: 5.5, skin: 'sign', band: 'accent' },
    },
    { p: 'civ_flag', at: [-8.5, 0.05, -9.25], o: { h: 8, w: 2.25 } },
    { p: 'tree_spot', at: [-13.25, 0, -6.5] },
    { p: 'tree_spot', at: [-10, 0, -5.75] },
    { p: 'tree_spot', at: [0.25, 0, -8] },
    { p: 'tree_spot', at: [-14, 0, 10.5] },
    { p: 'tree_spot', at: [0, 0, 10.75] },
  ],
};
export default recipe;

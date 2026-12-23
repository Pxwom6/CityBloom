import type { Recipe, Use } from '../kit/recipe';

/** The hose-tower firehouse: three red doors in a brick hall, and beside them a tower with a gold bell, its hoses hung out to dry. */
const door = (x: number): Use[] => [
  { p: 'panel', at: [x, 0, -7], o: { w: 3.75, h: 5, out: 0.2, skin: 'trim' } },
  { p: 'roll_door', at: [x, 0.05, -7.2], o: { w: 3, h: 3.5, ribs: 4 } },
  { p: 'fac_fan_window', at: [x, 3.55, -7.2], o: { w: 3, bars: 3 } },
];

const recipe: Recipe = {
  v: 1,
  id: 'firestation',
  name: 'Hose-tower firehouse',
  w: 24,
  d: 24,
  paint: {
    wall: 'redbrick',
    wall_alt: 'ivory',
    accent: 'tomato',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [8.25, 0, 0], o: { w: 7.5, d: 24, of: 'asphalt', layer: 1 } },

    // The hall and its red roof.
    { p: 'block', at: [-5, 0, 0], o: { w: 13, d: 14, h: 6.5 } },
    { p: 'band', at: [-5, 6, 0], o: { w: 13, d: 14, style: 'cornice', h: 0.6, out: 0.3 } },
    {
      p: 'hat_roof',
      at: [-5, 6.5, 0],
      o: { w: 13, d: 14, rise: 3.25, eave: 0.45, thick: 0.35, courses: 2, skin: 'accent', edge: 'trim' },
    },
    ...door(-9.25),
    ...door(-5),
    ...door(-0.75),

    // A gable in the middle of its front, with a flame on a shield.
    {
      p: 'hs_crest',
      at: [-5, 6.5, -6.75],
      o: { w: 5.5, h: 2.25, base: 1, d: 0.75, shape: 'hump', skin: 'wall' },
    },
    {
      p: 'civ_badge',
      at: [-5, 7.75, -7.15],
      o: { shape: 'flame', s: 2, back: 'shield', out: 0.35, skin: 'sign', under: 'awning' },
    },

    // The tower: hoses hang from under the bell.
    { p: 'block', at: [3.5, 0, -5], o: { w: 4, d: 4, h: 13 } },
    { p: 'band', at: [3.5, 6, -5], o: { w: 4, d: 4, style: 'line', h: 0.5, out: 0.2 } },
    { p: 'band', at: [3.5, 12.6, -5], o: { w: 4, d: 4, style: 'cornice', h: 0.6, out: 0.35 } },
    { p: 'civ_belfry', at: [3.5, 13.15, -5], o: { w: 4, h: 2.75, rise: 3.5, roof: 'accent' } },
    { p: 'canopy', at: [3.5, 12.1, -7], o: { w: 3, out: 0.75, h: 0.25, skin: 'accent' } },
    {
      p: 'pier',
      at: [3.5, 6.5, -7.1],
      o: { w: 0.35, h: 5.6, out: 0.35, top: 'flat', skin: 'wall_alt' },
      row: [2, 1.6],
    },
    { p: 'pier', at: [3.5, 7.5, -7.1], o: { w: 0.35, h: 4.6, out: 0.35, top: 'flat', skin: 'wall_alt' } },
    { p: 'panel', at: [3.5, 6.25, -7.1], o: { w: 0.5, h: 0.5, out: 0.45, skin: 'accent' }, row: [2, 1.6] },
    { p: 'panel', at: [3.5, 7.25, -7.1], o: { w: 0.5, h: 0.5, out: 0.45, skin: 'accent' } },
    { p: 'door', at: [3.5, 0.1, -7], o: { w: 1.5, h: 2.75, top: 'arch' } },
    { p: 'window', at: [5.5, 1.75, -5], turn: 6, o: { w: 1.25, h: 2, frame: 'flat' }, up: [3, 4] },
    { p: 'window', at: [3.5, 7.75, -3], turn: 4, o: { w: 1.25, h: 2, frame: 'flat' } },

    // Round it.
    {
      p: 'window',
      at: [-11.5, 1.5, 0],
      turn: 2,
      o: { w: 1.75, h: 2.5, frame: 'flat', top: 'arch' },
      row: [4, 3.25],
    },
    {
      p: 'window',
      at: [1.5, 1.5, 3],
      turn: 6,
      o: { w: 1.75, h: 2.5, frame: 'flat', top: 'arch' },
      row: [2, 3.25],
    },
    {
      p: 'window',
      at: [-7.5, 1.5, 7],
      turn: 4,
      o: { w: 1.75, h: 2.5, frame: 'flat', top: 'arch' },
      row: [2, 3.25],
    },
    { p: 'roll_door', at: [-2, 0.05, 7], turn: 4, o: { w: 3, h: 3.5, ribs: 3 } },

    // An engine out on the apron, the flag, and a hydrant.
    {
      p: 'civ_car',
      at: [8.25, 0.15, -5.75],
      o: { kind: 'fire engine', l: 7, skin: 'awning', band: 'trim', light: 'sign' },
    },
    { p: 'civ_flag', at: [-9.75, 0.05, -10.75], o: { h: 8, w: 2 } },
    { p: 'hedge', at: [-7, 0.05, 10.5], o: { w: 8, h: 1 } },
    { p: 'tree_spot', at: [-10, 0, 9] },
  ],
};
export default recipe;

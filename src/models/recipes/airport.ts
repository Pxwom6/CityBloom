import type { Recipe, Use } from '../kit/recipe';

/** The gull-winged airport: a terminal under a great white gull flying toward the road, and a control tower like a stick of rock. */
const gate = (x: number): Use[] => [
  { p: 'block', at: [x, 3.25, -24], o: { w: 2.75, d: 13, h: 3, skin: 'accent', top: 'metal' } },
  { p: 'block', at: [x + 0.25, 3, -16.5], o: { w: 4, d: 3.5, h: 3.5, skin: 'trim', top: 'metal' } },
  { p: 'column', at: [x, 0.1, -18.5], o: { r: 0.5, h: 3.25, skin: 'metal' } },
];
const hangar = (s: 1 | -1): Use[] => [
  { p: 'block', at: [s * 116, 0, -16], o: { w: 28, d: 24, h: 4.5 } },
  {
    p: 'fac_shed_roof',
    at: [s * 116, 4.5, -16],
    o: { shape: 'arch', w: 28, d: 24, rise: 8, eave: 0.5, seams: 4, skin: 'roof' },
  },
  { p: 'move_arch_door', at: [s * 116, 0.1, -4], turn: 4, o: { w: 12, h: 9.5, skin: 'accent' } },
  {
    p: 'window',
    at: [s * 130, 1.5, -16],
    turn: s > 0 ? 6 : 2,
    o: { w: 3, h: 2, frame: 'flat' },
    row: [4, 5],
  },
  { p: 'window', at: [s * 116, 1.5, -28], o: { w: 3, h: 2, frame: 'flat' }, row: [4, 6] },
];

const recipe: Recipe = {
  v: 1,
  id: 'airport',
  name: 'Gull-winged airport',
  w: 300,
  d: 130,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'flamingo',
    sign: 'sunflower',
    door: 'poppy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 300, d: 130, of: 'grass' } },

    // The runway, its lines, and the ways to it.
    { p: 'move_field', at: [0, 0, 45], o: { w: 300, d: 40, of: 'asphalt', up: 0.15 } },
    { p: 'move_line', at: [0, 0.15, 45], o: { l: 256, w: 1, n: 12 } },
    { p: 'move_line', at: [0, 0.15, 27], o: { l: 298, w: 0.75 } },
    { p: 'move_line', at: [0, 0.15, 63], o: { l: 298, w: 0.75 } },
    { p: 'move_line', at: [-139, 0.15, 45], turn: 2, o: { l: 32, w: 14, n: 7 } },
    { p: 'move_line', at: [139, 0.15, 45], turn: 2, o: { l: 32, w: 14, n: 7 } },
    { p: 'move_field', at: [0, 0, -13], o: { w: 264, d: 34, of: 'paving', up: 0.15 } },
    { p: 'move_field', at: [15, 0, 8], o: { w: 150, d: 13, of: 'asphalt', up: 0.2 } },
    { p: 'move_field', at: [0, 0, 20], o: { w: 14, d: 12, of: 'asphalt', up: 0.15 }, row: [3, 48] },
    { p: 'move_line', at: [15, 0.2, 6], o: { l: 146, w: 0.5, skin: 'sign' } },
    // (These cross the strip, which is a little higher: their paint lies on top of it.)
    { p: 'move_line', at: [0, 0.15, 16], turn: 2, o: { l: 19, w: 0.5, up: 0.1, skin: 'sign' } },
    { p: 'move_line', at: [-50, 0.15, 16], turn: 2, o: { l: 19, w: 0.5, up: 0.1, skin: 'sign' } },
    { p: 'move_line', at: [50, 0.15, 16], turn: 2, o: { l: 19, w: 0.5, up: 0.1, skin: 'sign' } },
    { p: 'move_line', at: [23.5, 0.15, -11], turn: 2, o: { l: 30, w: 0.5, up: 0.1, skin: 'sign' } },
    { p: 'move_line', at: [63.5, 0.15, -11], turn: 2, o: { l: 30, w: 0.5, up: 0.1, skin: 'sign' } },
    { p: 'move_line', at: [-16.5, 0.15, -11], turn: 2, o: { l: 30, w: 0.5, up: 0.1, skin: 'sign' } },

    // The terminal, and its bridges to the planes.
    { p: 'move_gull', at: [0, 0.1, -37.25], o: { w: 184, d: 30, h: 21 } },
    ...gate(20),
    ...gate(60),
    ...gate(-20),
    // The way in: a porch out from the glass, its doors, and a roof for the taxis.
    { p: 'block', at: [0, 0.1, -47.6], o: { w: 15, d: 3.25, h: 5, skin: 'trim' } },
    { p: 'canopy', at: [0, 4.5, -49.25], o: { w: 16, out: 4, h: 0.5, posts: 4, tall: 4.25, skin: 'accent' } },
    { p: 'door', at: [0, 0.1, -49.25], o: { w: 3, h: 3.5, leaves: 2, glass: 'full' }, row: [3, 4.5] },

    // The tower and the hangars.
    { p: 'move_candy_tower', at: [108, 0, -43], o: { r: 4.5, h: 45, turns: 3 } },
    { p: 'block', at: [108, 0, -43], o: { w: 16, d: 13, h: 4.5, corner: 'round', r: 3 } },
    ...hangar(1),
    ...hangar(-1),
    { p: 'move_plane', at: [-83, 0.15, -13], o: { l: 20, skin: 'sign', second: 'door', nose: 'trim' } },
    { p: 'move_windsock', at: [-140, 0.1, 15], o: { h: 9, l: 6, skin: 'door' } },

    // The road before it, cars and trees.
    { p: 'move_field', at: [0, 0, -61], o: { w: 300, d: 8, of: 'asphalt', up: 0.15 } },
    { p: 'move_field', at: [-118, 0, -44], o: { w: 44, d: 26, of: 'asphalt', up: 0.15 } },
    { p: 'civ_bays', at: [-118, 0.1, -50], o: { n: 14 } },
    { p: 'civ_bays', at: [-118, 0.1, -38], o: { n: 14 } },
    { p: 'move_small_car', at: [-120, 0.15, -50], o: { l: 4, skin: 'awning' }, row: [4, 8.4] },
    { p: 'move_small_car', at: [-117.2, 0.15, -38], o: { l: 4, skin: 'accent' }, row: [3, 11.2] },
    { p: 'move_small_car', at: [-111.6, 0.15, -50], o: { l: 4, skin: 'sign' }, row: [2, 16.8] },
    { p: 'move_big_bus', at: [-14, 0.15, -60.5], o: { l: 10, d: 3, h: 4, panes: 5 } },
    { p: 'hedge', at: [-68, 0.1, -55.5], o: { w: 22, h: 1.25 }, row: [2, 24] },
    { p: 'hedge', at: [68, 0.1, -55.5], o: { w: 22, h: 1.25 }, row: [2, 24] },
    { p: 'tree_spot', at: [-66, 0.1, -53], row: [3, 15] },
    { p: 'tree_spot', at: [68, 0.1, -53], row: [3, 15] },
    { p: 'tree_spot', at: [134, 0.1, -50], row: [2, 16] },
    { p: 'tree_spot', at: [-94, 0.1, -36] },
    { p: 'tree_spot', at: [136, 0.1, 14], row: [2, 14] },
    { p: 'civ_flag', at: [0, 0.1, -55.5], o: { h: 12, w: 4 }, row: [4, 24] },
  ],
};
export default recipe;

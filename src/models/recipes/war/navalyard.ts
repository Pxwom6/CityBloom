import type { Recipe, Use } from '../../kit/recipe';

/** The fishing-rod crane: a boat turned over to roof the dock, and on the quay a crane that has just had a bite. */
const shed = (x: number, door: string): Use[] => [
  { p: 'block', at: [x, 0, -5], o: { w: 12, d: 18, h: 6 } },
  { p: 'band', at: [x, 0, -5], o: { w: 12, d: 18, style: 'plinth', h: 0.75, out: 0.2, skin: 'wall_alt' } },
  {
    p: 'fac_shed_roof',
    at: [x, 6, -5],
    o: {
      w: 12,
      d: 18,
      rise: 4,
      eave: 0.45,
      verge: 0.4,
      skin: 'accent',
      ends: 'wall',
      edge: 'trim',
      seams: 0,
    },
  },
  { p: 'roll_door', at: [x, 0.05, -14], o: { w: 5, h: 4.5, ribs: 3, role: door } },
  { p: 'roll_door', at: [x, 0.05, 4], turn: 4, o: { w: 5, h: 4.5, ribs: 3, role: door } },
  { p: 'round_window', at: [x, 7.5, -14], o: { r: 1 } },
  { p: 'round_window', at: [x, 7.5, 4], turn: 4, o: { r: 1 } },
];
const recipe: Recipe = {
  v: 1,
  id: 'navalyard',
  name: 'Fishing-rod crane',
  w: 120,
  d: 64,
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
    // (The dock goes down into the ground, so the ground is laid round it.)
    { p: 'ground', at: [0, 0, -16.25], o: { w: 40, d: 31.5, of: 'paving' }, row: [3, 40] },
    { p: 'ground', at: [-53, 0, 7.75], o: { w: 14, d: 16.5, of: 'paving' } },
    { p: 'ground', at: [15, 0, 7.75], o: { w: 45, d: 16.5, of: 'paving' }, row: [2, 45] },
    { p: 'ground', at: [-38, 0, -24], o: { w: 42, d: 14, of: 'grass', layer: 1 } },
    { p: 'ground', at: [21, 0, -22], o: { w: 38, d: 10, of: 'asphalt', layer: 1 }, row: [2, 38] },
    { p: 'war_quay', at: [-53, 0, 24], o: { w: 14, d: 16, down: 8, posts: 2 } },
    { p: 'war_quay', at: [15, 0, 24], o: { w: 45, d: 16, down: 8, posts: 4 }, row: [2, 45] },
    { p: 'war_dock', at: [-38, 0, 15.75], o: { w: 16, l: 32.5, down: 8 } },
    // The boat over it, on posts.
    { p: 'war_boat', at: [-38, 6, 12], o: { w: 25, l: 38, h: 10 } },
    { p: 'column', at: [-48.5, 0.05, 16], turn: 2, o: { r: 0.75, h: 7 }, row: [3, 11] },
    { p: 'column', at: [-27.5, 0.05, 16], turn: 2, o: { r: 0.75, h: 7 }, row: [3, 11] },
    // The crane.
    {
      p: 'war_rod',
      at: [14, 0.1, 16.25],
      turn: 1,
      flip: true,
      o: { h: 34, reach: 20, drop: 17, fish: 'sign' },
    },
    // The city's star on the quayside, for those who come in by sea.
    {
      p: 'civ_badge',
      at: [-15, 0.1, 5],
      turn: 4,
      o: { shape: 'star', s: 15, lies: true, back: 'disc', out: 0.1, skin: 'sign', under: 'accent' },
    },
    // Three sheds, a gap between them, and what came in by sea.
    ...shed(4, 'trim'),
    ...shed(20, 'door'),
    ...shed(36, 'trim'),
    { p: 'crates', at: [-10, 0.05, 21], o: { n: 6, size: 2 } },
    { p: 'crates', at: [32, 0.05, 19], turn: 1, o: { n: 5, size: 2, skin: 'awning' } },
    { p: 'barrels', at: [42, 0.05, 19], o: { n: 5, skin: 'sign' } },
    // The light at the end of the quay.
    { p: 'war_mast', at: [55, 0.05, 25], o: { r: 2.75, top: 2, h: 13, stripes: 5, sides: 10 } },
    { p: 'civ_lamp', at: [55, 13.3, 25], o: { r: 1.75, skin: 'shop_glass', cage: 'accent' } },
    { p: 'door', at: [55, 0.1, 22.3], o: { w: 1.25, h: 2.25, top: 'arch' } },
    // By the road.
    { p: 'war_anchor', at: [-28, 0.05, -25.5], o: { h: 10 } },
    { p: 'civ_flag', at: [-18.5, 0.05, -29], o: { h: 11, w: 3.5 } },
    { p: 'war_sentry', at: [-14, 0.05, -28], o: { w: 2, h: 4 } },
    { p: 'war_boom', at: [-12, 0.05, -29.5], o: { l: 12, stripes: 9 } },
    { p: 'low_wall', at: [31, 0.05, -31.25], o: { w: 28, h: 1.25 }, row: [2, 28.5] },
    { p: 'tree_spot', at: [-56, 0, -28] },
    { p: 'tree_spot', at: [-45, 0, -27] },
    { p: 'tree_spot', at: [-56, 0, -8] },
    { p: 'tree_spot', at: [55, 0, -6] },
  ],
};
export default recipe;

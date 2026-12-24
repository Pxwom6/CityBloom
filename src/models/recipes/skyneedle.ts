import type { Recipe, Use } from '../kit/recipe';

/** The saucer café: a flying saucer hanging over the city on its own beam of light. */
const side = (turn: number, x: number, z: number): Use[] => [
  { p: 'porch', at: [x, 0.05, z], turn, o: { w: 4, h: 3.5, out: 3 } },
  { p: 'door', at: [x, 0.05, z], turn, o: { w: 2.25, h: 3.25, leaves: 2, glass: 'full' } },
];
const recipe: Recipe = {
  v: 1,
  id: 'skyneedle',
  name: 'Flying-saucer needle',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'plum',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'paving' } },
    { p: 'civ_pond', at: [0, 0, 0], o: { w: 27, d: 27, wavy: 0, sides: 16, path: 0, pads: 0, edge: 'trim' } },
    { p: 'ground', at: [0, 0, -12], o: { w: 5, d: 8, of: 'paving', layer: 3 } },
    { p: 'ground', at: [0, 0, 12], o: { w: 5, d: 8, of: 'paving', layer: 3 } },
    { p: 'turret', at: [0, 0, 0], o: { r: 8, h: 4.5, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [0, 4.5, 0], o: { r: 8, h: 0.75, out: 0.5, sides: 12, skin: 'metal' } },
    ...side(0, 0, -8),
    ...side(4, 0, 8),
    {
      p: 'move_light_beam',
      at: [0, 5, 0],
      o: { r: 7.25, top: 2.25, h: 99, rings: 6, sides: 12 },
    },
    { p: 'move_saucer', at: [0, 102, 0], o: { r: 15, h: 15, lamps: 12, sides: 18 } },
    { p: 'civ_flag', at: [0, 118, 0], o: { h: 12, w: 5 } },
    { p: 'tree_spot', at: [0, 0.05, -14], row: [2, 27] },
    { p: 'tree_spot', at: [0, 0.05, 14], row: [2, 27] },
  ],
};
export default recipe;

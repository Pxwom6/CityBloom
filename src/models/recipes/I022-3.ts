import type { Recipe } from '../kit/recipe';

/**
 * The watch lab: a wristwatch buckled round the building as if round a wrist, its hands at ten past ten.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I022-3',
  name: 'Watch lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'stone',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
    shop_glass: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 4.5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 1], o: { w: 11.5, d: 13, h: 4.75, corner: 'round', r: 2.5, top: 'grass' } },
    {
      p: 'band',
      at: [0, 4.2, 1],
      o: { w: 11.5, d: 13, corner: 'round', r: 2.5, style: 'line', h: 0.7, out: 0.15 },
    },
    { p: 'work_wristwatch', at: [0, 0, 1], o: { l: 15.5, wide: 5.5, r: 5, h: 5.75, face: 'shop_glass' } },
    { p: 'ribbon', at: [0, 0.6, -5.5], o: { w: 6, h: 3, runs: 3, frame: 'thin' } },
    { p: 'door', at: [0, 0.05, -5.5], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'roll_door', at: [1.5, 0.05, 7.5], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'ribbon', at: [-1.75, 1.25, 7.5], turn: 4, o: { w: 2.5, h: 1.75, runs: 2, frame: 'thin' } },
    { p: 'hedge', at: [5, 0, -7], o: { w: 4.5, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5, 0, -7], o: { w: 4.5, d: 1, h: 0.75 } },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/** The watch lab: a wristwatch stood up on its strap, its face to the road at ten past ten, the laboratory inside the loop. */
const recipe: Recipe = {
  v: 1,
  id: 'I022-3',
  name: 'Watch lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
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
    { p: 'again_watch', at: [0, 0, 0.75], o: { r: 4.75, w: 6.5, d: 11.5, h: 10.75 } },
    { p: 'block', at: [0, 0, 2], o: { w: 14.5, d: 8, h: 3.75, top: 'grass' } },
    { p: 'ribbon', at: [5.25, 0.75, -2], o: { w: 3.25, h: 2.25, runs: 2, frame: 'thin' } },
    { p: 'door', at: [-5, 0.05, -2], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [7.25, 0.75, 2], turn: 6, o: { w: 6, h: 2.25, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [-7.25, 0.75, 2], turn: 2, o: { w: 6, h: 2.25, runs: 3, frame: 'thin' } },
    { p: 'roll_door', at: [5, 0.05, 6], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'ribbon', at: [-5.25, 0.75, 6], turn: 4, o: { w: 3, h: 2, runs: 2, frame: 'thin' } },
    { p: 'ground', at: [-5, 0, -5], o: { w: 2.5, d: 5.75, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [5.25, 0, -7.25], o: { w: 4.5, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [6, 0, -4.5] },
  ],
};
export default recipe;

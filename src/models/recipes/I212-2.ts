import type { Recipe } from '../kit/recipe';

/**
 * The toothpaste works: a tube lies on the roof, squeezed, and its striped paste runs over the front to the ground.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I212-2',
  name: 'Toothpaste works',
  w: 24,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'poppy',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'pool',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'block', at: [0, 0, 1], o: { w: 20.5, d: 16, h: 6.5, corner: 'round', which: 'front', r: 2.5 } },
    {
      p: 'band',
      at: [0, 0, 1],
      o: { w: 20.5, d: 16, corner: 'round', which: 'front', r: 2.5, style: 'plinth', h: 1, out: 0.15 },
    },
    {
      p: 'parapet',
      at: [0, 6.5, 1],
      o: { w: 20.5, d: 16, corner: 'round', which: 'front', r: 2.5, h: 0.75 },
    },
    { p: 'tech_paste_tube', at: [0, 6.55, 0.25], o: { l: 17, r: 3, fall: 6.4, past: 1.5 } },

    { p: 'window', at: [7.25, 1.75, -7], o: { w: 2.25, h: 3, frame: 'deep' } },
    { p: 'roll_door', at: [-5.5, 0.05, -7], o: { w: 4.5, h: 4.25, ribs: 5 } },
    { p: 'door', at: [4.25, 0.05, -7], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [10.25, 1.75, 1.5], turn: 6, o: { w: 2.5, h: 3, frame: 'deep' }, row: [4, 3.5] },
    { p: 'window', at: [-10.25, 1.75, 1.5], turn: 2, o: { w: 2.5, h: 3, frame: 'deep' }, row: [4, 3.5] },
    { p: 'dock', at: [4, 0, 9], turn: 4, o: { w: 9.5, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 9], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [2, 4.25] },
    { p: 'window', at: [-5.5, 1.75, 9], turn: 4, o: { w: 2.5, h: 3, frame: 'deep' }, row: [2, 3.5] },
    // Its cap.
    { p: 'tank', at: [7.5, 0, -10], o: { r: 1.25, h: 1.5, lid: 'flat', hoops: 0, sides: 10, skin: 'metal' } },
    { p: 'crates', at: [-9.25, 0, -10], o: { n: 3, size: 1.1 } },
  ],
};
export default recipe;

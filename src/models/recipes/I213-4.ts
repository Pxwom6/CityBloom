import type { Recipe } from '../kit/recipe';

/**
 * The xylophone works: eight workshops in a row, each with a bar of its own for a roof, from long and low to
 * short and high, and two beaters left lying on them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I213-4',
  name: 'Xylophone works',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'plum',
    roof: 'sunflower',
    accent: 'poppy',
    awning: 'blue',
    sign: 'blue',
    door: 'teal',
    metal: 'gunmetal',
    wood: 'marigold',
    hedge: 'leaf',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'asphalt' } },

    // The workshops, in two depths.
    { p: 'block', at: [7, 0, 0], o: { w: 14.5, d: 21, h: 6.5 } },
    { p: 'block', at: [-7, 0, 0], o: { w: 14, d: 16, h: 6.5 } },
    { p: 'tech_xylophone', at: [0, 6.5, 0], o: { w: 28.5, long: 27, short: 15, n: 8, up: 0.75, thick: 0.9 } },

    { p: 'roll_door', at: [7.1, 0.05, -10.5], o: { w: 2.75, h: 4, ribs: 5, role: 'accent' }, row: [2, 7.1] },
    { p: 'roll_door', at: [3.55, 0.05, -10.5], o: { w: 2.75, h: 4, ribs: 5 } },
    { p: 'window', at: [8.9, 1.25, -10.5], o: { w: 2.5, h: 3, frame: 'deep' } },
    { p: 'window', at: [12.45, 1.25, -10.5], turn: 0, o: { w: 2.5, h: 3, frame: 'deep' } },
    { p: 'roll_door', at: [-3.55, 0.05, -8], o: { w: 2.75, h: 4, ribs: 5, role: 'accent' }, row: [2, 3.55] },
    { p: 'window', at: [-8.9, 1.25, -8], o: { w: 2.5, h: 3, frame: 'deep' } },
    { p: 'door', at: [-12.45, 0.05, -8], o: { w: 2.25, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [14.25, 2, 0], turn: 6, o: { w: 2.75, h: 2.75, frame: 'deep' }, row: [5, 4] },
    { p: 'window', at: [-14, 2, 0], turn: 2, o: { w: 2.75, h: 2.75, frame: 'deep' }, row: [4, 3.75] },
    { p: 'roll_door', at: [7, 0.05, 10.5], turn: 4, o: { w: 3.5, h: 4, ribs: 5 }, row: [3, 4.5] },
    { p: 'window', at: [-7, 2, 8], turn: 4, o: { w: 2.75, h: 2.75, frame: 'deep' }, row: [3, 4] },

    // A lawn by the street, since there is room.
    { p: 'ground', at: [-7, 0, -13], o: { w: 14, d: 5, of: 'grass', layer: 1 } },
    { p: 'hedge', at: [-7, 0, -15], o: { w: 13, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [-10, 0, -12.5] },
    { p: 'tree_spot', at: [-4, 0, -12.5] },
    { p: 'crates', at: [-10, 0, 12], o: { n: 4, size: 1.25 } },
  ],
};
export default recipe;

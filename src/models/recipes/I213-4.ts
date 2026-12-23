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

    // Four workshops, each as deep as the two bars that roof it.
    { p: 'block', at: [10.7, 0, 0], o: { w: 7.2, d: 23, h: 7.5 } },
    { p: 'block', at: [3.55, 0, 0], o: { w: 7.2, d: 19.5, h: 7.5 } },
    { p: 'block', at: [-3.55, 0, 0], o: { w: 7.2, d: 16, h: 7.5 } },
    { p: 'block', at: [-10.7, 0, 0], o: { w: 7.2, d: 12.5, h: 7.5 } },
    { p: 'tech_xylophone', at: [0, 7.5, 0], o: { w: 28.5, long: 27, short: 15, n: 8, up: 0.75, thick: 0.9 } },
    { p: 'roll_door', at: [12.2, 0.05, -11.5], o: { w: 3, h: 4, ribs: 5, role: 'accent' } },
    { p: 'window', at: [8.95, 1.25, -11.5], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [10.7, 5, -11.5], o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [10.7, 5, 11.5], turn: 4, o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'roll_door', at: [10.7, 0.05, 11.5], turn: 4, o: { w: 3.5, h: 4, ribs: 5 } },
    { p: 'roll_door', at: [5.05, 0.05, -9.75], o: { w: 3, h: 4, ribs: 5 } },
    { p: 'window', at: [1.8, 1.25, -9.75], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [3.55, 5, -9.75], o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [3.55, 5, 9.75], turn: 4, o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'roll_door', at: [3.55, 0.05, 9.75], turn: 4, o: { w: 3.5, h: 4, ribs: 5 } },
    { p: 'roll_door', at: [-2.05, 0.05, -8.0], o: { w: 3, h: 4, ribs: 5, role: 'accent' } },
    { p: 'window', at: [-5.3, 1.25, -8.0], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [-3.55, 5, -8.0], o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [-3.55, 5, 8.0], turn: 4, o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'roll_door', at: [-3.55, 0.05, 8.0], turn: 4, o: { w: 3.5, h: 4, ribs: 5 } },
    { p: 'door', at: [-9.2, 0.05, -6.25], o: { w: 2.25, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [-12.45, 1.25, -6.25], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [-10.7, 5, -6.25], o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [-10.7, 5, 6.25], turn: 4, o: { w: 2.25, h: 1.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [-10.7, 1.25, 6.25], turn: 4, o: { w: 2.25, h: 2.5, frame: 'deep' }, row: [2, 3.25] },
    { p: 'window', at: [14.3, 1.25, 0], turn: 6, o: { w: 2.75, h: 4.5, frame: 'deep' }, row: [5, 4.25] },
    { p: 'window', at: [-14.3, 1.25, 0], turn: 2, o: { w: 2.75, h: 4.5, frame: 'deep' }, row: [3, 4] },

    // A lawn by the street, since there is room.
    { p: 'ground', at: [-7, 0, -13], o: { w: 14, d: 5, of: 'grass', layer: 1 } },
    { p: 'hedge', at: [-7, 0, -15], o: { w: 13, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [-10, 0, -12.5] },
    { p: 'tree_spot', at: [-4, 0, -12.5] },
    { p: 'crates', at: [-10, 0, 12], o: { n: 4, size: 1.25 } },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/** The sugar-cube terrace: white cubes heaped up like sugar, a terrace on top of each, a pergola and a parasol in the sun. */
const recipe: Recipe = {
  v: 1,
  id: 'R121-2',
  name: 'Sugar-cube terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    trim: 'snow',
    accent: 'lagoon',
    door: 'lagoon',
    roof: 'lagoon',
    awning: 'blue',
    sign: 'yellow',
    wood: 'larch',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 6.5], o: { w: 15.5, d: 2.75, layer: 1 } },

    // Low cubes to the road, higher ones behind, so that every home has a roof to sit on.
    { p: 'block', at: [-5.4, 0, 0.75], o: { w: 5, d: 8.5, h: 3.5, top: 'paving' } },
    { p: 'block', at: [-5.65, 3.5, 2.5], o: { w: 4.5, d: 5, h: 3.25, top: 'paving' } },
    { p: 'block', at: [-0.75, 0, -0.25], o: { w: 4.5, d: 8.5, h: 6.5, top: 'paving' } },
    { p: 'block', at: [-0.75, 6.5, 1.75], o: { w: 4.5, d: 4.5, h: 3, top: 'paving' } },
    { p: 'block', at: [4.65, 0, -0.75], o: { w: 6.5, d: 8.5, h: 3.5, top: 'paving' } },
    { p: 'block', at: [5.15, 3.5, 1.5], o: { w: 5.5, d: 5.5, h: 3.25, top: 'paving' } },
    { p: 'dome', at: [5.9, 6.75, 2.25], o: { r: 1.75, h: 1.5, sides: 8 } },

    { p: 'door', at: [-6.75, 0.1, -3.5], o: { w: 1.5, h: 2.5, top: 'round', glass: 'none' } },
    { p: 'window', at: [-4.5, 0.9, -3.5], o: { w: 1.75, h: 1.75, frame: 'deep' } },
    { p: 'door', at: [-1.75, 0.1, -4.5], o: { w: 1.5, h: 2.5, top: 'round', glass: 'none' } },
    { p: 'window', at: [0.5, 0.9, -4.5], o: { w: 1.25, h: 1.75, frame: 'deep' } },
    { p: 'window', at: [-0.75, 3.9, -4.5], o: { w: 2.25, h: 1.75, frame: 'deep' } },
    { p: 'door', at: [2.75, 0.1, -5], o: { w: 1.5, h: 2.5, top: 'round', glass: 'none' } },
    { p: 'window', at: [5.75, 0.9, -5], o: { w: 2.75, h: 1.75, frame: 'deep' } },
    { p: 'door', at: [-5.65, 3.6, 0], o: { w: 1.5, h: 2.25, glass: 'light' } },
    { p: 'door', at: [5.15, 3.6, -1.25], o: { w: 1.5, h: 2.25, glass: 'light' } },
    { p: 'window', at: [7, 4.2, -1.25], o: { w: 1.25, h: 1.5, frame: 'deep' } },
    { p: 'door', at: [-0.75, 6.6, -0.5], o: { w: 1.5, h: 2.25, glass: 'light' } },

    // (Each a little inside its cube's own edge, or it shows through the walls of the cube above.)
    { p: 'flat_rim', at: [-5.4, 3.5, 0.75], o: { w: 4.75, d: 8.25, h: 0.75, thick: 0.35 } },
    { p: 'flat_rim', at: [-0.75, 6.5, -0.25], o: { w: 4.25, d: 8.25, h: 0.75, thick: 0.35 } },
    { p: 'flat_rim', at: [4.65, 3.5, -0.75], o: { w: 6.25, d: 8.25, h: 0.75, thick: 0.35 } },
    { p: 'flat_pergola', at: [5, 3.5, -3.2], o: { w: 5, d: 3, h: 2.5, slats: 5 } },
    { p: 'parasol', at: [-5.4, 3.5, -1.75], o: { r: 1 } },
    { p: 'parasol', at: [-0.75, 6.5, -2.75], o: { r: 1 } },
    { p: 'topiary', at: [0, 0, -6], o: { shape: 'ball', r: 0.5, h: 1.5 } },
    { p: 'flat_ivy', at: [7.4, 0, -5], o: { w: 1.25, h: 3, blooms: 'awning', n: 5 } },

    { p: 'window', at: [-5.4, 0.9, 5], turn: 4, o: { w: 1.75, h: 1.5, frame: 'thin' }, up: [2, 3.25] },
    { p: 'window', at: [-0.75, 0.9, 4], turn: 4, o: { w: 1.75, h: 1.5, frame: 'thin' }, up: [3, 3.1] },
    { p: 'door', at: [3.5, 0.1, 3.5], turn: 4, o: { w: 1.5, h: 2.25, glass: 'light' } },
    { p: 'window', at: [6, 0.9, 3.5], turn: 4, o: { w: 1.75, h: 1.5, frame: 'thin' } },
    { p: 'window', at: [5.15, 4.1, 4.25], turn: 4, o: { w: 2.25, h: 1.5, frame: 'thin' } },
    { p: 'window', at: [-7.9, 0.9, 0.75], turn: 2, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 3] },
    { p: 'window', at: [7.9, 0.9, -0.5], turn: 6, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 3] },
    { p: 'window', at: [1.5, 7.4, 1.75], turn: 6, o: { w: 1.25, h: 1.25, frame: 'flat' } },
    { p: 'tree_spot', at: [-5, 0, 6.6] },
    { p: 'tree_spot', at: [4.5, 0, 6.6] },
  ],
};
export default recipe;

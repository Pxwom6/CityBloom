import type { Recipe } from '../kit/recipe';

/** The boating lake, the hill and the maze: a park with something in every corner, and a bandstand in the middle. */
const recipe: Recipe = {
  v: 1,
  id: 'park_large',
  name: 'Boating lake, hill and maze',
  w: 48,
  d: 48,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    wood: 'larch',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 48 } },
    { p: 'ground', at: [1.25, 0, 0], o: { w: 2.5, d: 48, of: 'paving', layer: 1 } },
    { p: 'ground', at: [13.25, 0, -4.65], o: { w: 21.5, d: 2, of: 'paving', layer: 1 } },
    { p: 'ground', at: [13.25, 0, 10.75], o: { w: 21.5, d: 2, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-12, 0, -8.25], o: { w: 24, d: 2, of: 'paving', layer: 1 } },

    // The gate.
    { p: 'pillars', at: [1.25, 0, -23], o: { w: 5, n: 2, r: 0.5, h: 3.5, style: 'post' } },
    { p: 'civ_ball', at: [1.25, 3.45, -23], o: { r: 0.6, sides: 8, skin: 'sign' }, row: [2, 5] },
    { p: 'hedge', at: [13.75, 0.05, -23.25], o: { w: 18.5, h: 1.25, d: 1 } },
    { p: 'hedge', at: [-11.25, 0.05, -23.25], o: { w: 18.5, h: 1.25, d: 1 } },

    // The lake, its boats, and the boathouse with its jetty.
    {
      p: 'civ_pond',
      at: [-9.75, 0.05, 2.9],
      o: { w: 16.5, d: 14, wavy: 0.1, path: 1.25, pads: 5, sides: 20 },
    },
    { p: 'civ_boat', at: [-6, 0.2, 5.5], turn: 1, o: { kind: 'swan', l: 6, skin: 'trim' } },
    { p: 'civ_boat', at: [-12.5, 0.2, 0], turn: 3, o: { kind: 'sail', l: 5.5, skin: 'awning' } },
    { p: 'civ_boat', at: [-8, 0.2, -0.5], turn: 6, o: { l: 4.5, skin: 'accent' } },
    { p: 'civ_boat', at: [-12.75, 0.2, 5.75], turn: 5, o: { l: 4.5, skin: 'sign' } },
    { p: 'block', at: [-20.5, 0, -0.75], o: { w: 4.25, d: 5, h: 3 } },
    {
      p: 'fac_shed_roof',
      at: [-20.5, 3, -0.75],
      turn: 2,
      o: { w: 5, d: 4.25, rise: 2, skin: 'awning', ends: 'wall', seams: 0, eave: 0.4 },
    },
    { p: 'roll_door', at: [-18.35, 0.1, -0.75], turn: 2, flip: true, o: { w: 2.5, h: 2.25, ribs: 3 } },
    { p: 'ground', at: [-16.4, 0, -0.75], o: { w: 3.75, d: 1.5, of: 'wood', layer: 3 } },

    // The maze, a gold star at its heart.
    { p: 'civ_maze', at: [15.5, 0.05, -12.4], o: { w: 12.5, d: 12.5, rings: 4 } },
    { p: 'column', at: [15.5, 0.05, -12.4], o: { r: 0.5, h: 2 } },
    { p: 'civ_star', at: [15.5, 2, -12.4], o: { s: 2.5 } },

    // The hill, a flag on top of it.
    { p: 'civ_hill', at: [-8.05, 0.05, 17.5], o: { r: 4.75, h: 4.5, top: 1.25 } },
    { p: 'civ_flag', at: [-8.05, 4.5, 17.5], o: { h: 4.5, w: 2 } },

    // The bandstand.
    { p: 'civ_bandstand', at: [9, 0.05, 4], o: { r: 4, base: 0.5, h: 3, rise: 3, second: 'trim' } },

    // Swings and slides.
    { p: 'civ_slide', at: [19.5, 0.05, 20], o: { s: 4 } },
    { p: 'toy_block', at: [17.5, 0.05, 15], o: { s: 2, skin: 'awning', shape: 'star' } },
    { p: 'toy_block', at: [19.75, 0.05, 15], o: { s: 2, skin: 'accent', shape: 'round' } },
    { p: 'toy_block', at: [18.6, 2.05, 15], o: { s: 2, skin: 'sign', shape: 'square', mark: 'awning' } },
    { p: 'civ_crayons', at: [19.25, 0.05, 13.25], o: { w: 7.5, n: 9, h: 1.25 } },

    // Flowers, benches and trees.
    { p: 'civ_flower_rows', at: [-9, 0.05, -13.25], o: { w: 7, d: 4, rows: 4 } },
    { p: 'civ_flower_rows', at: [8.75, 0.05, 20], o: { w: 7, d: 4, rows: 4 } },
    { p: 'seat', at: [-4.4, 0.1, -6.75], turn: 4, o: { w: 2 }, row: [2, 5] },
    { p: 'seat', at: [9, 0.1, 9.1], o: { w: 2 }, row: [2, 6] },
    { p: 'tree_spot', at: [-20.5, 0, -10.5] },
    { p: 'tree_spot', at: [-20.75, 0, -19] },
    { p: 'tree_spot', at: [-11, 0, -18.5] },
    { p: 'tree_spot', at: [-5.5, 0, -17.5] },
    { p: 'tree_spot', at: [6, 0, -9] },
    { p: 'tree_spot', at: [6.5, 0, -17] },
    { p: 'tree_spot', at: [-20.5, 0, 11] },
    { p: 'tree_spot', at: [-19, 0, 20.5] },
    { p: 'tree_spot', at: [5.5, 0, 14.5] },
    { p: 'tree_spot', at: [21, 0, 1.5] },
    { p: 'tree_spot', at: [-2, 0, 22] },
  ],
};
export default recipe;

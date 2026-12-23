import type { Recipe } from '../../kit/recipe';

/** The scallop shell: a hall under one great ribbed shell, raised from its hinge, its other half laid flat before it with a pearl in the middle. */
const recipe: Recipe = {
  v: 1,
  id: 'convention',
  name: 'Scallop-shell hall',
  w: 120,
  d: 80,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blush',
    awning: 'coral',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -20], o: { w: 40, d: 40, of: 'paving' }, row: [3, 40] },
    { p: 'ground', at: [0, 0, 20], o: { w: 40, d: 40, of: 'paving' }, row: [3, 40] },

    // The hall: the upper shell, raised from its hinge at the road, its lip over a wall of glass at the back.
    {
      p: 'civ_shell',
      at: [0, 0, 11.5],
      turn: 4,
      o: { w: 98, d: 54, h: 25, lip: 17, ribs: 11, skin: 'awning', second: 'accent', rings: true },
    },

    // Under its lip: posts with lights, doors, and starfish that have climbed the glass.
    { p: 'again_shell_front', at: [0, 0, 11.5], turn: 4, o: { w: 98, d: 54, lip: 17, ribs: 11 } },

    // Its hinge: the way in, between the shell's two ears.
    { p: 'block', at: [0, 0, -13.5], o: { w: 28, d: 7, h: 6 } },
    { p: 'band', at: [0, 5.5, -13.5], o: { w: 28, d: 7, style: 'cornice', h: 0.75, out: 0.5 } },
    {
      p: 'shopfront',
      at: [0, 0.1, -17],
      o: { w: 8, h: 4.5, panes: 4, door: 'middle', skin: 'trim' },
      row: [3, 8.75],
    },
    { p: 'canopy', at: [0, 5, -17], o: { w: 12, out: 4, h: 0.6, posts: 2, tall: 4.75, skin: 'metal' } },
    { p: 'civ_ball', at: [0, 5.9, -14.5], o: { r: 1.75, skin: 'sign' } },

    // The lower shell, laid flat before it, and the pearl.
    {
      p: 'civ_shell_floor',
      at: [0, 0.1, -25.75],
      o: { w: 84, d: 27, ribs: 11, skin: 'awning', second: 'accent' },
    },
    { p: 'civ_pond', at: [0, 0.2, -29], o: { w: 12, d: 10, path: 0, pads: 0, wavy: 0, edge: 'trim' } },
    { p: 'civ_ball', at: [0, 0.3, -29], o: { r: 3.25, sides: 12 } },

    // Gardens, flags, and the cars behind.
    { p: 'ground', at: [0, 0, -31], o: { w: 16, d: 16, layer: 1 }, row: [2, 102] },
    { p: 'ground', at: [0, 0, -4], o: { w: 7, d: 30, layer: 1 }, row: [2, 112] },
    { p: 'ground', at: [0, 0, 30], o: { w: 18, d: 18, of: 'asphalt', layer: 1 }, row: [2, 100] },
    { p: 'civ_bays', at: [0, 0, 35], o: { n: 6, w: 2.75 }, row: [2, 100] },
    { p: 'civ_bays', at: [0, 0, 24.5], o: { n: 6, w: 2.75 }, row: [2, 100] },
    { p: 'civ_flag', at: [0, 0.05, -38], o: { h: 13, w: 4 }, row: [2, 80] },
    { p: 'civ_flower_rows', at: [0, 0.1, -36], o: { w: 14, d: 4, rows: 4 }, row: [2, 102] },
    { p: 'hedge', at: [0, 0.1, 10.5], o: { w: 7, h: 1.25, d: 1 }, row: [2, 112] },
    { p: 'tree_spot', at: [0, 0, -27], row: [2, 94] },
    { p: 'tree_spot', at: [0, 0, -29], row: [2, 106] },
    { p: 'tree_spot', at: [0, 0, -15], row: [2, 113] },
    { p: 'tree_spot', at: [0, 0, -4], row: [2, 111] },
    { p: 'tree_spot', at: [0, 0, 6], row: [2, 113] },
  ],
};
export default recipe;

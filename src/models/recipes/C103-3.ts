import type { Recipe, Use } from '../kit/recipe';

/** The triple-vaulted store: three tall bays side by side, painted by turns, each under a round roof of its own. */

/** A bay: its walls, its round roof, and a big window on each floor. */
function bay(x: number, skin: 'wall' | 'wall_alt'): Use[] {
  return [
    { p: 'block', at: [x, 4.25, 0], o: { w: 5, d: 12.5, h: 13.5, skin } },
    {
      p: 'house_roof',
      at: [x, 17.75, 0],
      o: {
        shape: 'arch',
        w: 5,
        d: 12.5,
        rise: 2.5,
        eave: 0,
        verge: 0.25,
        thick: 0.3,
        courses: 0,
        ends: skin,
        ridge: 'none',
      },
    },
    { p: 'round_window', at: [x, 18.6, -6.25], o: { r: 1 } },
    { p: 'window', at: [x, 5, -6.25], o: { w: 3.25, h: 2.25, bars: 'middle' }, up: [4, 3.25] },
    { p: 'window', at: [x, 5, 6.25], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, up: [4, 3.25] },
  ];
}

const recipe: Recipe = {
  v: 1,
  id: 'C103-3',
  name: 'Triple-vaulted store',
  w: 16,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    awning: 'yellow',
    door: 'teal',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 4.25, skin: 'accent' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 4.5, h: 3.25, panes: 2, door: 'middle', skin: 'trim' },
      row: [3, 5],
    },
    { p: 'awning', at: [0, 4.05, -6.3], o: { w: 15, out: 1.5, drop: 0.75, stripes: 15, edge: 0.35 } },
    ...bay(5, 'wall'),
    ...bay(0, 'wall_alt'),
    ...bay(-5, 'wall'),
    {
      p: 'window',
      at: [7.5, 5, 0],
      turn: 6,
      o: { w: 1.75, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [4, 3.25],
    },
    {
      p: 'window',
      at: [-7.5, 5, 0],
      turn: 2,
      o: { w: 1.75, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [4, 3.25],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'roll_door', at: [4.5, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-3, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;

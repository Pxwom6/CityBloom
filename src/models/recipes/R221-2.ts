import type { Recipe, Use } from '../kit/recipe';

/** Shuffled garden trays: every floor a white tray slid out to one side or the other, with a garden where it sticks out. */
const tray = (k: number): Use[] => {
  const y = 4.25 + k * 3.25;
  const s = k % 2 ? 1 : -1;
  return [
    { p: 'tow_tray', at: [s * 1.25, y, s * 0.75], flip: s < 0, o: { w: 13, d: 17.5, trees: k % 3 ? 1 : 2 } },
    {
      p: 'tow_floors',
      at: [0, y + 0.5, 0],
      o: {
        w: 9.5,
        d: 13,
        floors: 1,
        storey: 2.75,
        win: 3,
        high: 2.25,
        sill: 0.2,
        fill: true,
        frame: 'none',
        skin: 'wall',
        top: 'wall',
      },
    },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R221-2',
  name: 'Shuffled garden trays',
  w: 16,
  d: 24,
  paint: { wall: 'white', accent: 'oak', door: 'teal', wood: 'larch', awning: 'blue' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -8.75], o: { w: 9, d: 6.5, of: 'paving', layer: 1 } },

    // A glass hall behind timber legs, under the first tray.
    { p: 'block', at: [0, 0, 0], o: { w: 10, d: 13.5, h: 4.25, skin: 'accent' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.75],
      o: { w: 8.5, h: 3.5, panes: 4, door: 'middle', base: 0.25, skin: 'frame' },
    },
    {
      p: 'window',
      at: [5, 0.75, 0],
      turn: 6,
      o: { w: 3, h: 2.75, bars: 'middle', frame: 'thin' },
      row: [3, 4.25],
    },
    {
      p: 'window',
      at: [-5, 0.75, 0],
      turn: 2,
      o: { w: 3, h: 2.75, bars: 'middle', frame: 'thin' },
      row: [3, 4.25],
    },
    {
      p: 'window',
      at: [0, 0.75, 6.75],
      turn: 4,
      o: { w: 3, h: 2.75, bars: 'middle', frame: 'thin' },
      row: [2, 4.25],
    },
    { p: 'turret', at: [0, 0, -8.75], o: { r: 0.75, h: 4.25, sides: 6, skin: 'trim' }, row: [2, 9] },
    { p: 'turret', at: [0, 0, 7], o: { r: 0.75, h: 4.25, sides: 6, skin: 'trim' }, row: [2, 11] },

    ...Array.from({ length: 8 }, (_, k) => tray(k)).flat(),

    // The last floor's own roof: a white lid, and a pool to swim in.
    { p: 'tow_deck', at: [0, 30.25, 0], o: { w: 11.5, d: 15, h: 1, point: 0.5, pool: true, green: false } },

    { p: 'hedge', at: [6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'hedge', at: [-6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'tree_spot', at: [6, 0, 10.75] },
    { p: 'tree_spot', at: [-6, 0, 10.75] },
  ],
};
export default recipe;

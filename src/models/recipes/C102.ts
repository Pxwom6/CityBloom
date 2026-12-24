import type { Recipe, Use } from '../kit/recipe';

/** The filing cabinet: an office of four great drawers, one of them left open with its folders standing up. */
const drawer = (y: number, out: number): Use[] => [
  { p: 'hs_file_drawer', at: [0, y, -7.2], o: { w: 12.25, h: 3.25, out, pull: 'metal' } },
  { p: 'window', at: [4.1, y + 0.75, -7.2 - out], o: { w: 2, h: 1.75, frame: 'thin' } },
  { p: 'window', at: [-4.1, y + 0.75, -7.2 - out], o: { w: 2, h: 1.75, frame: 'thin' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'C102',
  name: 'Filing-cabinet office',
  w: 16,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    accent: 'navy',
    awning: 'yellow',
    sign: 'coral',
    door: 'navy',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 9.25], o: { w: 14, d: 4.5, of: 'grass', layer: 1 } },

    // The way in, under the lowest drawer.
    { p: 'block', at: [0, 0, 0], o: { w: 13.5, d: 14, h: 3.75, skin: 'wall_alt' } },
    { p: 'shopfront', at: [0, 0.1, -7], o: { w: 11, h: 3, panes: 3, door: 'middle', skin: 'trim' } },

    // The cabinet, its drawers a little proud of it.
    { p: 'block', at: [0, 3.75, 0], o: { w: 13.5, d: 14, h: 14, top: 'wall' } },
    { p: 'block', at: [0, 3.95, -6.95], o: { w: 12.75, d: 0.5, h: 13.6, skin: 'accent' } },
    ...drawer(4.05, 0.35),
    ...drawer(7.45, 4),
    ...drawer(10.85, 0.35),
    ...drawer(14.25, 0.35),
    { p: 'topiary', at: [-2.5, 17.75, -2], o: { shape: 'ball', r: 1.5, h: 3.75 } },
    { p: 'air_unit', at: [3.5, 17.75, 3], o: { w: 2.5, d: 1.5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [6.75, 4.75, 0],
      turn: 6,
      o: { w: 3.5, h: 1.75, frame: 'flat' },
      row: [2, 6],
      up: [4, 3.45],
    },
    {
      p: 'window',
      at: [-6.75, 4.75, 0],
      turn: 2,
      o: { w: 3.5, h: 1.75, frame: 'flat' },
      row: [2, 6],
      up: [4, 3.45],
    },
    {
      p: 'window',
      at: [0, 4.75, 7],
      turn: 4,
      o: { w: 3.5, h: 1.75, frame: 'flat' },
      row: [2, 6],
      up: [4, 3.45],
    },
    { p: 'door', at: [2.5, 0.1, 7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'roll_door', at: [-3, 0.05, 7], turn: 4, o: { w: 3, h: 2.75, ribs: 2 } },
    { p: 'hedge', at: [0, 0, 11.4], o: { w: 14, h: 1 } },
    { p: 'tree_spot', at: [5, 0, 9.5], o: {} },
  ],
};
export default recipe;

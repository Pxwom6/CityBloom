import type { Recipe } from '../kit/recipe';

/** The clock-corner store: a white store that turns its corner with a tall tower, a gold clock on every side and a green spire. */
const recipe: Recipe = {
  v: 1,
  id: 'C123-3',
  name: 'Clock-corner store',
  w: 16,
  d: 16,
  paint: {
    wall: 'sky',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'brick',
    awning: 'red',
    sign: 'yellow',
    door: 'pine',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // The store.
    { p: 'block', at: [0, 0, 0.25], o: { w: 14.5, d: 12, h: 14.5, top: 'paving' } },
    { p: 'shopfront', at: [-2.5, 0.1, -5.75], o: { w: 8.5, h: 3.25, panes: 4, door: 'none', skin: 'trim' } },
    { p: 'awning', at: [-0.4, 4.05, -5.85], o: { w: 4.25, out: 1.25, stripes: 5, edge: 0.3 } },
    { p: 'awning', at: [-4.7, 4.05, -5.85], o: { w: 4.25, out: 1.25, stripes: 5, edge: 0.3 } },
    { p: 'window', at: [-2.6, 5, -5.75], o: { w: 2.25, h: 2.25 }, row: [3, 2.9], up: [3, 3.15] },
    { p: 'hs_rim', at: [0, 13.75, 0.25], o: { w: 14.5, d: 12, h: 1.25, out: 0.5, sunk: 0.5 } },

    // The tower on the corner.
    { p: 'block', at: [4.85, 0, -4.4], o: { w: 5, d: 5, h: 18.75, skin: 'wall_alt' } },
    { p: 'door', at: [4.85, 0.1, -6.9], o: { w: 2.5, h: 3.5, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'window', at: [4.85, 5, -6.9], o: { w: 2, h: 2.25, top: 'arch', frame: 'moulded' }, up: [3, 3.15] },
    {
      p: 'window',
      at: [7.35, 5, -4.4],
      turn: 6,
      o: { w: 2, h: 2.25, top: 'arch', frame: 'moulded' },
      up: [3, 3.15],
    },
    { p: 'window', at: [7.35, 0.75, -4.4], turn: 6, o: { w: 2.5, h: 2.75, frame: 'flat' } },
    { p: 'clock', at: [4.85, 16.6, -6.9], o: { r: 1.5, rim: 'metal' } },
    { p: 'clock', at: [7.35, 16.6, -4.4], turn: 6, o: { r: 1.5, rim: 'metal' } },
    { p: 'clock', at: [2.35, 16.6, -4.4], turn: 2, o: { r: 1.5, rim: 'metal' } },
    {
      p: 'hat_roof',
      at: [4.85, 18.75, -4.4],
      o: {
        style: 'bell',
        w: 5,
        d: 5,
        rise: 5.5,
        eave: 0.5,
        thick: 0.35,
        courses: 2,
        skin: 'metal',
        edge: 'trim',
      },
    },
    { p: 'hs_finials', at: [4.85, 24, -4.4], o: { n: 1, w: 0, size: 1.25, style: 'spike', skin: 'sign' } },

    // A tea garden on the roof.
    { p: 'ground', at: [-3, 14.5, 3], o: { w: 7, d: 4, of: 'grass' } },
    { p: 'parasol', at: [-4.5, 14.55, 3], o: { r: 1 } },
    { p: 'parasol', at: [-1.5, 14.55, 3], o: { r: 1 } },
    { p: 'hedge', at: [-3, 14.5, 5.3], o: { w: 7, d: 0.5, h: 0.75 } },
    { p: 'skylight', at: [-3, 14.5, -2], o: { w: 3, d: 2, h: 1 } },
    { p: 'air_unit', at: [3, 14.5, 3.5], o: { w: 2, d: 1.5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.25, 5, 2.2],
      turn: 6,
      o: { w: 2, h: 2.25, frame: 'flat' },
      row: [2, 3.25],
      up: [3, 3.15],
    },
    { p: 'window', at: [7.25, 0.75, 2], turn: 6, o: { w: 4, h: 2.5, frame: 'flat' } },
    {
      p: 'window',
      at: [-7.25, 5, 0.25],
      turn: 2,
      o: { w: 2, h: 2.25, frame: 'flat' },
      row: [3, 3.25],
      up: [3, 3.15],
    },
    { p: 'window', at: [-7.25, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5, 6.25],
      turn: 4,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [4, 3.25],
      up: [3, 3.15],
    },
    { p: 'roll_door', at: [3.5, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-3, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;

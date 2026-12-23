import type { Recipe, Use } from '../kit/recipe';

/** The great cross: a hospital built as a green cross to the sky, a red helipad at its heart, and a heart on every front. */
const row = (x: number, z: number, turn: 0 | 2 | 4 | 6, n: number, apart = 3): Use => ({
  p: 'window',
  at: [x, 4.4, z],
  turn,
  o: { w: 2, h: 1.75, frame: 'flat' },
  row: [n, apart],
  up: [4, 3.3],
});

const recipe: Recipe = {
  v: 1,
  id: 'hospital',
  name: 'Great cross',
  w: 40,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'sky',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    wood: 'verdigris',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -16.5], o: { w: 14, d: 7, of: 'paving', layer: 1 } },
    { p: 'ground', at: [13.5, 0, -2], o: { w: 13, d: 36, of: 'asphalt', layer: 1 } },
    { p: 'ground', at: [-13.75, 0, 13], o: { w: 12, d: 13, of: 'asphalt', layer: 1 } },

    // The cross: one long wing from side to side, one from front to back, and a green roof on them both.
    { p: 'block', at: [0, 0, 1], o: { w: 29, d: 10, h: 17.25 } },
    { p: 'block', at: [0, 0, 1], o: { w: 10, d: 29, h: 17.25 } },
    { p: 'parapet', at: [0, 17.25, 1], o: { w: 29, d: 10, h: 0.75, floor: 'wood', skin: 'trim' } },
    { p: 'parapet', at: [0, 17.25, 1], o: { w: 10, d: 29, h: 0.75, floor: 'wood', skin: 'trim' } },
    { p: 'civ_helipad', at: [0, 17.25, 1], o: { r: 6.5, h: 2.25, deck: 'door', ring: 'sign', sides: 14 } },

    // Bands of teal between the storeys.
    { p: 'band', at: [0, 3.4, 1], o: { w: 29, d: 10, h: 0.5, out: 0.15, skin: 'accent' } },
    { p: 'band', at: [0, 3.4, 1], o: { w: 10, d: 29, h: 0.5, out: 0.15, skin: 'accent' } },

    // The front of it: a tall window over the lobby, a cross at the head of it.
    {
      p: 'hs_grand_window',
      at: [0, 4.4, -13.5],
      o: { w: 5.5, h: 7.75, storeys: 2, across: 2, band: 0.7, top: 'square', floors: 'accent' },
    },
    {
      p: 'civ_badge',
      at: [0, 14.9, -13.5],
      o: { shape: 'cross', s: 2.5, back: 'heart', out: 0.6, skin: 'trim', under: 'awning' },
    },
    { p: 'shopfront', at: [0, 0.1, -13.5], o: { w: 8, h: 3, panes: 4, door: 'middle' } },
    {
      p: 'canopy',
      at: [0, 3.3, -13.5],
      o: { w: 9, out: 4, h: 0.5, posts: 2, tall: 3.25, skin: 'accent' },
    },
    {
      p: 'civ_badge',
      at: [14.5, 14.75, 1],
      turn: 6,
      o: { shape: 'cross', s: 2.5, back: 'heart', out: 0.6, skin: 'trim', under: 'awning' },
    },
    {
      p: 'civ_badge',
      at: [-14.5, 14.75, 1],
      turn: 2,
      o: { shape: 'cross', s: 2.5, back: 'heart', out: 0.6, skin: 'trim', under: 'awning' },
    },

    // Its wards, wing by wing.
    row(9.75, -4, 0, 3),
    row(-9.75, -4, 0, 3),
    row(9.75, 6, 4, 3),
    row(-9.75, 6, 4, 3),
    row(5, -8.75, 6, 3),
    row(-5, -8.75, 2, 3),
    row(5, 10.75, 6, 3),
    row(-5, 10.75, 2, 3),
    row(0, 15.5, 4, 3),
    {
      p: 'window',
      at: [14.5, 4.4, 1],
      turn: 6,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3],
      up: [3, 3.3],
    },
    {
      p: 'window',
      at: [-14.5, 4.4, 1],
      turn: 2,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3],
      up: [3, 3.3],
    },
    { p: 'window', at: [-14.5, 0.9, 1], turn: 2, o: { w: 2, h: 1.75, frame: 'flat' }, row: [3, 3] },
    { p: 'window', at: [-9.75, 0.9, -4], o: { w: 2, h: 1.75, frame: 'flat' }, row: [3, 3] },
    { p: 'door', at: [0, 0.1, 15.5], turn: 4, o: { w: 2, h: 2.5, leaves: 2 } },

    // Emergencies: two red doors and the ambulances.
    { p: 'block', at: [9.75, 0, -6], o: { w: 9, d: 5, h: 4.25, top: 'paving' } },
    {
      p: 'band',
      at: [9.75, 3.75, -6],
      o: { w: 9, d: 5, style: 'cornice', h: 0.6, out: 0.3, skin: 'awning' },
    },
    { p: 'roll_door', at: [9.75, 0.1, -8.5], o: { w: 3.25, h: 3.25, ribs: 3, role: 'door' }, row: [2, 4.1] },
    { p: 'civ_car', at: [11.8, 0.15, -14.25], o: { kind: 'ambulance', l: 5.5 } },
    { p: 'civ_car', at: [17, 0.15, -3.5], o: { kind: 'ambulance', l: 5.5 } },

    // The garden in front, and the cars behind.
    { p: 'civ_fountain', at: [-13, 0.05, -11.5], o: { r: 2.5, h: 2.5, bowl: 'trim' } },
    { p: 'civ_bays', at: [-13.75, 0, 16.5], o: { n: 4 } },
    { p: 'hedge', at: [-13.5, 0.1, -19], o: { w: 11, h: 1 } },
    { p: 'flower_bed', at: [-13, 0.1, -16.5], o: { w: 6, d: 1.5 } },
    { p: 'civ_flag', at: [5.75, 0.1, -17.75], o: { h: 10, w: 2.75 } },
    { p: 'tree_spot', at: [-18, 0, -8] },
    { p: 'tree_spot', at: [-17.5, 0, -15.5] },
    { p: 'tree_spot', at: [-8.5, 0, -8] },
    { p: 'tree_spot', at: [0, 0, 18] },
    { p: 'tree_spot', at: [-18, 0, 4] },
  ],
};
export default recipe;

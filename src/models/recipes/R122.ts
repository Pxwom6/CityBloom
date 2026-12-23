import type { Recipe, Use } from '../kit/recipe';

/** The hanging gardens: four great steps of white flats, a garden on every step and green spilling over each edge. */
const step = (k: number): Use[] => {
  const [w, d] = [15 - k * 2.5, 17 - k * 3.75];
  const y = k * 3.25;
  const front = -8.5 + k * 3.25;
  const z = front + d / 2;
  const s = k % 2 ? -1 : 1;
  return [
    { p: 'block', at: [0, y, z], o: { w, d, h: 3.25, skin: k % 2 ? 'wall_alt' : 'wall', top: 'grass' } },
    { p: 'flat_rim', at: [0, y + 3.25, z], o: { w, d, h: 0.5, thick: 0.4 } },
    // Broad glass to the road, and light at the sides and the back.
    {
      p: 'window',
      at: [0, y + 0.35, front],
      o: { w: 2.25, h: 2.4, frame: 'splayed', bars: 'middle' },
      row: [k === 0 ? 4 : 4 - k + (k === 3 ? 1 : 0), k === 0 ? 3.75 : 3],
    },
    {
      p: 'window',
      at: [w / 2, y + 0.8, z],
      turn: 6,
      o: { w: 1.75, h: 1.6, frame: 'flat' },
      row: [k < 2 ? 3 : 1, 3.75],
    },
    {
      p: 'window',
      at: [-w / 2, y + 0.8, z],
      turn: 2,
      o: { w: 1.75, h: 1.6, frame: 'flat' },
      row: [k < 2 ? 3 : 1, 3.75],
    },
    {
      p: 'window',
      at: [0, y + 0.8, front + d],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'flat' },
      row: [4 - (k >> 1), 3],
    },
    // What hangs over the edge, further to one side on one step and to the other on the next.
    { p: 'flat_trail', at: [s * (w / 2 - 2), y + 3.75, front], o: { w: 3.75, drop: 2.5, n: 4, h: 0.5 } },
    { p: 'flat_trail', at: [-s * (w / 2 - 1.25), y + 3.75, front], o: { w: 2.25, drop: 1.5, n: 3, h: 0.4 } },
    {
      p: 'flat_trail',
      at: [(s * -w) / 2, y + 3.75, front + 2.25],
      turn: k % 2 ? 6 : 2,
      o: { w: 3, drop: 2.25, n: 3 },
    },
    {
      p: 'flat_trail',
      at: [(s * w) / 2, y + 3.75, front + 5],
      turn: k % 2 ? 2 : 6,
      o: { w: 2.25, drop: 1.75, n: 2 },
    },
  ];
};
const recipe: Recipe = {
  v: 1,
  id: 'R122',
  name: 'Hanging gardens',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    trim: 'snow',
    accent: 'coral',
    door: 'oak',
    wood: 'larch',
    awning: 'red',
    sign: 'yellow',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24 } },
    { p: 'ground', at: [0, 0, -10.25], o: { w: 3, d: 3.5, of: 'paving', layer: 1 } },
    ...[0, 1, 2, 3].flatMap(step),
    { p: 'door', at: [0, 0.1, -8.5], o: { w: 1.25, h: 2.6, glass: 'light' } },
    // The gardens: a pool on the first step, trees and shade on the rest.
    { p: 'ground', at: [3, 3.25, -6.75], o: { w: 5, d: 1.75, of: 'water', layer: 2 } },
    { p: 'flat_tree', at: [-5, 3.25, -6.75], o: { shape: 'broad', r: 1.25, h: 3, tub: 'none' } },
    { p: 'flat_tree', at: [4.5, 6.5, -3.5], o: { shape: 'round', r: 1.1, h: 2.75, tub: 'none' } },
    { p: 'parasol', at: [-2.5, 6.5, -3.6], o: { r: 1.25 } },
    { p: 'flat_tree', at: [-3.25, 9.75, -0.25], o: { shape: 'tall', r: 0.8, h: 3.25, tub: 'none' } },
    { p: 'flat_tree', at: [1.75, 13, 4.25], o: { shape: 'broad', r: 1.6, h: 3.5, tub: 'none' } },
    { p: 'flat_pergola', at: [-1.75, 13, 4.25], o: { w: 3, d: 3.5, h: 2.25, slats: 4, skin: 'trim' } },
    { p: 'hedge', at: [0, 0, -10.5], o: { w: 5, d: 1, h: 0.75 }, row: [2, 9.5] },
    { p: 'tree_spot', at: [-5, 0, 10] },
  ],
};
export default recipe;

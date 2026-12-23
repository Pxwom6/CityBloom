import type { Recipe, Use } from '../kit/recipe';

/** The forest flats: deep white terraces to this side and that, and a tree on every one. */
const terrace = (k: number): Use[] => {
  const s = k % 2 ? -1 : 1;
  const y = 3.6 + k * 3;
  const tree = {
    round: ['round', 0.9, 2],
    tall: ['tall', 0.65, 2.25],
    broad: ['broad', 1, 2],
  } as const;
  const [a, b] = [
    [tree.broad, tree.tall],
    [tree.tall, tree.round],
    [tree.round, tree.tall],
    [tree.broad, tree.round],
    [tree.tall, tree.broad],
  ][k]!;
  return [
    {
      p: 'flat_balcony',
      at: [s * 1.1, y, -5],
      o: { w: 5.25, out: 1.9, front: 'panel', skin: 'trim', slab: 'trim', doors: 'door and window' },
    },
    { p: 'flat_tree', at: [s * 2.75, y + 0.2, -6.15], o: { shape: a[0], r: a[1], h: a[2], tub: 'none' } },
    { p: 'flat_tree', at: [s * -0.9, y + 0.2, -6.3], o: { shape: b[0], r: b[1], h: b[2], tub: 'none' } },
    { p: 'window', at: [s * -2.95, y + 0.4, -5], o: { w: 1.5, h: 2, frame: 'thin' } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R123-3',
  name: 'Forest flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    wood: 'larch',
    accent: 'oak',
    door: 'oak',
    metal: 'steel',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.25], o: { w: 3, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6.25], o: { w: 5, d: 2, of: 'water', layer: 1 } },

    { p: 'block', at: [0, 0, -4.5], o: { w: 8, d: 1, h: 18.5 } },
    { p: 'block', at: [0, 0, -1], o: { w: 7.5, d: 6, h: 18.5, top: 'grass' } },
    { p: 'block', at: [0, 0, 3.25], o: { w: 6, d: 2.5, h: 15.5, top: 'grass' } },
    { p: 'panel', at: [0, 0, -5], o: { w: 8, h: 3.3, out: 0.1, skin: 'wood' } },
    { p: 'door', at: [0, 0.1, -5.1], o: { w: 2, h: 2.75, glass: 'over', leaves: 2 } },
    { p: 'window', at: [0, 0.4, -5.1], o: { w: 1.75, h: 2.25 }, row: [2, 4.75] },
    ...[0, 1, 2, 3, 4].flatMap(terrace),
    { p: 'flat_rim', at: [0, 18.5, -1], o: { w: 7.5, d: 6, h: 0.75 } },
    { p: 'flat_tree', at: [2.2, 18.5, -3.2], o: { shape: 'broad', r: 1.5, h: 3.5, trunk: 1, tub: 'none' } },
    {
      p: 'flat_tree',
      at: [-1.9, 18.5, -1.8],
      o: { shape: 'tall', r: 1.1, h: 4.5, trunk: 0.75, tub: 'none' },
    },

    { p: 'window', at: [0, 0.8, 4.5], turn: 4, o: { w: 2, h: 2, frame: 'thin' }, row: [2, 2.75], up: [5, 3] },
    { p: 'window', at: [-3.75, 3.9, -1], turn: 2, o: { w: 1, h: 2, frame: 'thin' }, row: [2, 3], up: [5, 3] },
    { p: 'window', at: [3.75, 3.9, -1], turn: 6, o: { w: 1, h: 2, frame: 'thin' }, row: [2, 3], up: [5, 3] },
    { p: 'topiary', at: [0, 0, -7.25], o: { shape: 'cone', r: 0.5, h: 1.75 }, row: [2, 5] },
    { p: 'hedge', at: [0, 0, 7.7], o: { w: 7.5, d: 0.5, h: 1.25 } },
  ],
};
export default recipe;

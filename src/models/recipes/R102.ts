import type { Recipe, Use } from '../kit/recipe';

/** The container flats: bright shipping boxes stacked like a child's blocks, the last one laid across the top, plants on every step. */
const box = (x: number, y: number, z: number, skin: string, o: object = {}): Use =>
  ({ p: 'flat_container', at: [x, y, z], o: { w: 3.75, d: 11, h: 3, ribs: 0, skin, ...o } }) as Use;
const recipe: Recipe = {
  v: 1,
  id: 'R102',
  name: 'Container flats',
  w: 16,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'honey',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    metal: 'gunmetal',
    door: 'navy',
    wood: 'larch',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 8.75], o: { w: 15.5, d: 6, layer: 1 } },
    { p: 'ground', at: [0, 0, -10], o: { w: 5.5, d: 3.5, layer: 1 }, row: [2, 9.5] },

    // Four on the ground, three on them pushed out over the road, then two, then one lying across.
    box(-5.7, 0, -1.5, 'wall', { front: 'glass', ribs: 4, rib: 'right' }),
    box(-1.9, 0, -1.5, 'accent', { front: 'glass' }),
    box(1.9, 0, -1.5, 'wall_alt', { front: 'glass' }),
    box(5.7, 0, -1.5, 'awning', { front: 'glass', ribs: 4, rib: 'left' }),
    box(-5.2, 3, -2.5, 'wall_alt', { ribs: 4, rib: 'right' }),
    box(-0.6, 3, -2.5, 'wall'),
    box(5, 3, -2.5, 'accent', { ribs: 4, rib: 'left' }),
    box(-3, 6, -1.5, 'awning', { ribs: 4, rib: 'right' }),
    box(2.6, 6, -3.25, 'wall_alt', { ribs: 4, rib: 'left' }),
    {
      p: 'flat_container',
      at: [0, 9, 0.25],
      turn: 2,
      o: { w: 3.75, d: 11, h: 3, ribs: 5, skin: 'accent', front: 'glass', back: 'glass' },
    },
    { p: 'window', at: [0, 9.7, -1.6], o: { w: 1.75, h: 1.6 }, row: [2, 3.6] },

    { p: 'parasol', at: [2.6, 9, -5], o: { r: 1.25, skin: 'sign' } },
    { p: 'flat_tree', at: [-3, 9, -4], o: { shape: 'round', r: 0.9, h: 2.25, tub: 'wood' } },
    { p: 'hedge', at: [6, 6, -2.5], o: { w: 1, d: 8, h: 0.75 } },
    { p: 'flat_tree', at: [3.6, 12, 0.25], o: { shape: 'broad', r: 1.25, h: 2.5, tub: 'sign' } },
    { p: 'hedge', at: [-1.75, 12, 0.25], o: { w: 5, d: 1.5, h: 0.75 } },
    { p: 'tree_spot', at: [-4.5, 0, 9] },
    { p: 'tree_spot', at: [4.5, 0, 8.5] },
  ],
};
export default recipe;

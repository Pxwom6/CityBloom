import type { Recipe, Use } from '../kit/recipe';

/** The stair-step row: three narrow shops in three colours, each a storey taller than the last. */

/** One shop: its walls to `h`, a cornice, a shaped top, and its windows. */
function shop(
  x: number,
  h: number,
  skin: 'wall' | 'wall_alt' | 'accent',
  shape: 'arch' | 'peak' | 'step',
  floors: number,
  sign: 'round' | 'shield' | 'diamond',
): Use[] {
  return [
    { p: 'block', at: [x, 0, 0], o: { w: 5.25, d: 12.5, h, skin, top: 'paving' } },
    { p: 'shopfront', at: [x, 0.1, -6.25], o: { w: 4.5, h: 3.25, panes: 2, door: 'left', skin: 'trim' } },
    { p: 'hs_hanging_sign', at: [x + 2.35, 7.4, -6.25], o: { size: 1, shape: sign } },
    { p: 'awning', at: [x, 4, -6.35], o: { w: 4.75, out: 1.25, stripes: 5, edge: 0.3 } },
    { p: 'window', at: [x, 4.9, -6.25], o: { w: 1.5, h: 2 }, row: [2, 2.2], up: [floors, 3.35] },
    { p: 'hs_front_ledge', at: [x, h - 0.35, -6.25], o: { w: 5.25, h: 0.45, out: 0.35 } },
    { p: 'hs_crest', at: [x, h, -6], o: { w: 5, h: 1, base: 0.5, shape, skin } },
    {
      p: 'window',
      at: [x, 4.9, 6.25],
      turn: 4,
      o: { w: 1.25, h: 1.75, frame: 'flat' },
      row: [2, 2.4],
      up: [floors, 3.35],
    },
    { p: 'door', at: [x - 1.2, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [x + 1.2, 1, 6.25], turn: 4, o: { w: 1.25, h: 1.5, frame: 'flat' } },
  ];
}

const recipe: Recipe = {
  v: 1,
  id: 'C101',
  name: 'Stair-step row',
  w: 16,
  d: 16,
  paint: { wall: 'honey', wall_alt: 'sky', accent: 'white', awning: 'red', door: 'navy', metal: 'steel' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    ...shop(5.35, 7.75, 'wall_alt', 'arch', 1, 'round'),
    ...shop(0, 11, 'accent', 'peak', 2, 'shield'),
    ...shop(-5.35, 14.25, 'wall', 'step', 3, 'diamond'),
    { p: 'chimney', at: [-3.3, 14.25, 1], o: { w: 0.75, d: 1.5, h: 2, pots: 2, skin: 'wall' } },
    { p: 'chimney', at: [2, 11, 1], o: { w: 0.75, d: 1.5, h: 2, pots: 2 } },
    { p: 'flower_bed', at: [5.35, 7.75, 1], o: { w: 3, d: 1.5 } },
    { p: 'crates', at: [6.4, 0, 7], o: { n: 2, size: 0.75 } },
  ],
};
export default recipe;

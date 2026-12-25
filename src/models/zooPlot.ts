import type { Recipe } from './kit/recipe';

type Pieces = Recipe['pieces'];

/**
 * What every enclosure at the zoo has alike (docs/plans/zoo.md): 32 × 32 m, with two metres of path just inside its
 * edge all the way round, so that two side by side make a path to walk along; a low fence to look over; a board with
 * a paw on it, a lantern at two corners and a bench. Only for the recipes: none of it is in the game's own files.
 */
export function plot(o: {
  /** The ground inside: grass, or sand, snow or red earth of this colour's role. */
  of?: 'grass' | 'accent' | 'trim' | 'wood' | 'hedge';
  wall?: 'wall_alt' | 'trim' | 'wood' | 'accent' | 'paving';
  posts?: 'wood' | 'trim' | 'metal' | 'accent' | 'sign';
  h?: number;
  board?: 'accent' | 'awning' | 'sign' | 'trim';
  paw?: 'door' | 'trim' | 'accent' | 'awning';
}): Pieces {
  const { of = 'grass', wall = 'wall_alt', posts = 'wood', h = 1.25, board = 'sign', paw = 'door' } = o;
  return [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'paving' } },
    of === 'grass'
      ? { p: 'ground', at: [0, 0, 0], o: { w: 27.5, d: 27.5, layer: 1 } }
      : { p: 'zoo_patch', at: [0, 0, 0], o: { w: 27.5, d: 27.5, h: 0.15, square: true, skin: of } },
    { p: 'zoo_fence', at: [0, 0.05, 0], o: { w: 28, d: 28, h, wall, skin: posts } },
    {
      p: 'zoo_sign',
      at: [9.5, 0.05, -14.45],
      o: { s: 2, skin: board, paw, post: posts === 'sign' ? 'wood' : posts === 'accent' ? 'wood' : posts },
    },
    { p: 'column', at: [15.2, 0.05, -15.2], o: { h: 2.5, skin: 'wood' } },
    { p: 'shop_lantern', at: [15.2, 2.5, -15.2], o: { r: 0.45, skin: 'metal' } },
    { p: 'column', at: [-15.2, 0.05, 15.2], o: { h: 2.5, skin: 'wood' } },
    { p: 'shop_lantern', at: [-15.2, 2.5, 15.2], o: { r: 0.45, skin: 'metal' } },
    { p: 'seat', at: [-6, 0.05, -15.3], turn: 4, o: { w: 2.25 } },
  ];
}

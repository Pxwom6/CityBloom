import type { Recipe, Use } from '../kit/recipe';

/**
 * The layer cake: nine storeys of flats in three tiers with cut corners, each iced with a pale cornice that
 * drips, planted round its edge, and a pointed little cupola on top like the candle.
 */

/** A tier: its walls, the piers and windows on them, and its icing. `front` and `side`: windows, and how far apart. */
function tier(
  y: number,
  [w, d, r]: [number, number, number],
  floors: number,
  front: [number, number],
  side: [number, number],
): Use[] {
  const cut = { corner: 'cut', r };
  const h = floors * 3 + 0.25;
  const look = { w: 1.75, h: 2, frame: 'flat' };
  const pier = { w: 0.5, h: h - 0.5, out: 0.3, top: 'between', skin: 'trim' };
  const drip = { drop: 1, out: 0.25 };
  const wall = (x: number, z: number, turn: number, [n, apart]: [number, number], wide: number): Use[] => [
    { p: 'window', at: [x, y + 0.6, z], turn, o: look, row: [n, apart], up: [floors, 3] },
    { p: 'pier', at: [x, y, z], turn, o: pier, row: [n + 1, apart] },
    { p: 'icing', at: [x, y + h - 0.5, z], turn, o: { ...drip, w: wide, n: Math.round(wide / 1.3) } },
  ];
  const corner = (x: number, z: number, turn: number): Use[] => [
    { p: 'window', at: [x, y + 0.6, z], turn, o: look, up: [floors, 3] },
    { p: 'icing', at: [x, y + h - 0.5, z], turn, o: { ...drip, w: r * 1.4, n: 2 } },
  ];
  const [X, Z] = [w / 2, d / 2];
  const c = r / 2;
  return [
    { p: 'block', at: [0, y, 0], o: { w, d, h, ...cut, skin: 'wall_alt', top: 'paving' } },
    ...wall(0, -Z, 0, front, w - 2 * r),
    ...wall(0, Z, 4, front, w - 2 * r),
    ...wall(X, 0, 6, side, d - 2 * r),
    ...wall(-X, 0, 2, side, d - 2 * r),
    ...corner(X - c, -Z + c, 7),
    ...corner(-X + c, -Z + c, 1),
    ...corner(-X + c, Z - c, 3),
    ...corner(X - c, Z - c, 5),
    { p: 'band', at: [0, y + h - 0.5, 0], o: { w, d, ...cut, style: 'cornice', h: 0.75, out: 0.5 } },
  ];
}

const foot = { w: 14, d: 16, corner: 'cut', r: 2.25 };
const balcony = { w: 2.25, out: 1.1, h: 0.9, slab: false };

const recipe: Recipe = {
  v: 1,
  id: 'R201-2',
  name: 'Layer cake flats',
  w: 16,
  d: 24,
  paint: { wall: 'cream', wall_alt: 'rose', accent: 'tomato', awning: 'red', door: 'teal', wood: 'oak' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 9, d: 4, of: 'paving', layer: 1 } },

    // The ground floor: a glass lobby between tall windows, a garden on its roof.
    { p: 'block', at: [0, 0, 0], o: { ...foot, h: 4.25, top: 'paving' } },
    { p: 'band', at: [0, 3.75, 0], o: { ...foot, style: 'cornice', h: 0.75, out: 0.5 } },
    { p: 'shopfront', at: [0, 0.1, -8], o: { w: 6, h: 3, panes: 2, door: 'middle', base: 0.25 } },
    { p: 'awning', at: [0, 3.7, -8.1], o: { w: 6.5, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [7, 0.75, 0], turn: 6, o: { w: 2, h: 2.5 }, row: [3, 3.5] },
    { p: 'window', at: [-7, 0.75, 0], turn: 2, o: { w: 2, h: 2.5 }, row: [3, 3.5] },
    { p: 'window', at: [5.9, 0.75, -6.9], turn: 7, o: { w: 2, h: 2.5 } },
    { p: 'window', at: [-5.9, 0.75, -6.9], turn: 1, o: { w: 2, h: 2.5 } },
    { p: 'window', at: [0, 0.75, 8], turn: 4, o: { w: 2, h: 2.5, frame: 'flat' }, row: [3, 3] },
    { p: 'green_edge', at: [0, 4.45, 0], o: { ...foot, h: 0.75, wide: 0.5 } },

    ...tier(4.45, [12, 14, 2], 4, [3, 2.5], [4, 2.45]),
    { p: 'balcony', at: [0, 7.7, -7], o: balcony, up: [3, 3] },
    { p: 'green_edge', at: [0, 16.9, 0], o: { w: 12, d: 14, corner: 'cut', r: 2, h: 0.75, wide: 0.5 } },
    ...tier(16.9, [9.25, 11, 1.75], 3, [2, 2.6], [3, 2.4]),
    { p: 'green_edge', at: [0, 26.35, 0], o: { w: 9.25, d: 11, corner: 'cut', r: 1.75, h: 0.75, wide: 0.5 } },
    ...tier(26.35, [6.75, 8.25, 1.5], 2, [1, 2.6], [2, 2.4]),

    // The candle.
    { p: 'turret', at: [0, 32.8, 0], o: { r: 1.75, h: 1.75, skin: 'wall' } },
    { p: 'cone_roof', at: [0, 34.55, 0], o: { r: 1.75, rise: 3, eave: 0.4, courses: 2, skin: 'accent' } },

    { p: 'hedge', at: [6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'hedge', at: [-6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'tree_spot', at: [4, 0, 11] },
    { p: 'tree_spot', at: [-4, 0, 11] },
  ],
};
export default recipe;

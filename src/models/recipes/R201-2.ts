import type { Recipe, Use } from '../kit/recipe';

/**
 * The layer cake: nine storeys of flats in three tiers with cut corners, each iced with a pale cornice that
 * drips, planted round its edge, and a pointed little cupola on top like the candle.
 */

/** A tier: its storeys, and its icing. `front` and `side`: how many pieces of icing, and how wide. */
function tier(
  y: number,
  [w, d, r]: [number, number, number],
  floors: number,
  front: [number, number],
  side: [number, number],
  gap = 0,
): Use[] {
  const shape = { w, d, r, plan: 'cut', floors, over: 0.25, win: 1.75, high: 1.75, sill: 0.65 };
  const drip = (x: number, z: number, turn: number, [n, wide]: [number, number]): Use => ({
    p: 'icing',
    at: [x, y + floors * 3 - 0.25, z],
    turn,
    o: { drop: 1, out: 0.3, w: wide, n: 2 },
    row: [n, wide],
  });
  const [X, Z] = [w / 2, d / 2];
  return [
    {
      p: 'tow_floors',
      at: [0, y, 0],
      o: {
        ...shape,
        skin: 'wall_alt',
        apart: 2.45,
        bars: 'middle',
        cornice: 0.7,
        out: 0.5,
        edge: 'hedge',
        gap,
        gapOn: 'front',
      },
    },
    drip(0, -Z, 0, front),
    drip(0, Z, 4, front),
    drip(X, 0, 6, side),
    drip(-X, 0, 2, side),
  ];
}

const foot = { w: 14, d: 16, corner: 'cut', r: 2.25 };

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

    // Three tiers, balconies let into the middle of the lowest.
    ...tier(4.45, [12.5, 14.5, 2], 4, [3, 2.75], [4, 2.6], 4),
    {
      p: 'tow_balconies',
      at: [0, 4.45, -7.25],
      o: { w: 3, out: 1, floors: 4, skin: 'accent', walls: 'trim', wall: 0.5, door: 2, lid: false },
    },
    ...tier(16.7, [9.75, 11.5, 1.75], 3, [2, 3.1], [3, 2.65]),
    ...tier(25.95, [7, 8.5, 1.5], 2, [2, 2], [2, 2.75]),

    // The candle.
    { p: 'turret', at: [0, 32.2, 0], o: { r: 1.75, h: 2, skin: 'trim' } },
    { p: 'cone_roof', at: [0, 34.2, 0], o: { r: 1.75, rise: 3.5, eave: 0.5, courses: 2, skin: 'accent' } },

    { p: 'hedge', at: [6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'hedge', at: [-6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'tree_spot', at: [4, 0, 10.75] },
    { p: 'tree_spot', at: [-4, 0, 10.75] },
  ],
};
export default recipe;

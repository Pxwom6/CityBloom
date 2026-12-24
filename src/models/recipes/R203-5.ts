import type { Recipe, Use } from '../kit/recipe';

/** Four white chimneys: an old brick power house turned into homes, tall windows in its corners and a chimney on each. */
const corner = (x: number, z: number): Use[] => {
  const slits = {
    w: 6,
    d: 6,
    floors: 8,
    storey: 5.5,
    join: 2,
    win: 1.25,
    high: 4,
    sill: 0.75,
    apart: 2.5,
    frame: 'strip',
  };
  return [
    {
      p: 'tow_floors',
      at: [x, 2, z],
      o: { ...slits, on: z < 0 ? 'front' : 'back', frameSkin: 'trim', cornice: 1, out: 0.5 },
    },
    {
      p: 'tow_floors',
      at: [x + Math.sign(x) * 2, 2, z],
      o: { ...slits, w: 2, on: 'sides', frameSkin: 'trim' },
    },
    { p: 'block', at: [x, 0, z], o: { w: 6.5, d: 6.5, h: 2, skin: 'trim' } },
    {
      p: 'taper_tower',
      at: [x, 46, z],
      o: { r: 2.25, h: 28, lean: 0.05, sides: 8, stripes: 1, skin: 'trim' },
    },
    { p: 'turret_band', at: [x, 71.5, z], o: { r: 1.5, h: 0.75, out: 0.35, sides: 8, skin: 'accent' } },
  ];
};
const body = { w: 20, d: 17, floors: 14, storey: 3.25, high: 1.75, sill: 0.75, bars: 'middle' };

const recipe: Recipe = {
  v: 1,
  id: 'R203-5',
  name: 'Four white chimneys',
  w: 24,
  d: 24,
  paint: { wall: 'brick', accent: 'verdigris', awning: 'green', door: 'teal', metal: 'gunmetal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 9, d: 4, of: 'paving', layer: 1 } },
    ...corner(8, -5.5),
    ...corner(-8, -5.5),
    ...corner(8, 7.5),
    ...corner(-8, 7.5),

    // The hall between them: homes behind balconies in front, windows on the other sides, a garden on top.
    {
      p: 'tow_floors',
      at: [0, 0, 1],
      o: {
        w: 20,
        d: 17,
        floors: 1,
        storey: 4.5,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 3.1,
        on: 'not_front',
        gap: 0,
        frame: 'none',
        bars: 'middle',
        skin: 'trim',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7.5],
      o: { w: 7, h: 3.5, panes: 3, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 4, -7.6], o: { w: 7.5, out: 2, drop: 0.75, stripes: 7, edge: 0.4 } },
    {
      p: 'tow_floors',
      at: [0, 4.5, 1],
      o: { ...body, w: 9.5, win: 2.25, apart: 3.1, on: 'back', edge: 'hedge', life: 'none' },
    },
    { p: 'tow_floors', at: [0, 4.5, 1], o: { ...body, d: 6.5, win: 2.25, apart: 3.1, on: 'sides' } },
    // (A hair over the roofs of the storeys inside it, or they show through its lawn.)
    { p: 'block', at: [0, 4.55, 1], o: { w: 20, d: 17, h: 45.5, top: 'grass' } },
    {
      p: 'tow_balconies',
      at: [0, 4.5, -7.5],
      o: { w: 4, bays: 2, floors: 14, storey: 3.25, out: 1.5, skin: 'accent', walls: 'trim', door: 3 },
    },
    { p: 'topiary', at: [0, 50, -2.5], o: { shape: 'ball', r: 1.5, h: 4, box: false } },
    { p: 'topiary', at: [2.5, 50, 1.5], o: { shape: 'ball', r: 1.25, h: 3.25, box: false } },

    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
  ],
};
export default recipe;

import type { Recipe, Use } from '../kit/recipe';

/** The clock crown: a square tower that tells the whole quarter the time, under a steep green roof. */
const clock = (x: number, z: number, turn: number): Use => ({
  p: 'clock',
  at: [x, 68.5, z],
  turn,
  o: { r: 3.75, rim: 'sign' },
});
const pinnacle = (x: number, z: number): Use[] => [
  { p: 'block', at: [x, 59, z], o: { w: 2, d: 2, h: 14.5, skin: 'trim' } },
  {
    p: 'cone_roof',
    at: [x, 73.5, z],
    o: { r: 1, rise: 3, eave: 0.25, courses: 1, sides: 4, flared: false, skin: 'accent', finial: 'none' },
  },
];
const recipe: Recipe = {
  v: 1,
  id: 'R203-4',
  name: 'Clock crown',
  w: 24,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'white',
    accent: 'verdigris',
    sign: 'yellow',
    awning: 'green',
    door: 'navy',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 10, d: 5, of: 'paving', layer: 1 } },

    // A pale foot with tall windows, and shops' awnings either side of the way in.
    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 20,
        d: 17,
        floors: 1,
        storey: 5,
        win: 2.25,
        high: 3,
        sill: 0.9,
        apart: 4.25,
        on: 'not_front',
        skin: 'trim',
        cornice: 0.75,
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -8],
      o: { w: 6, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    {
      p: 'shopfront',
      at: [6.75, 0.1, -8],
      o: { w: 5, h: 3.25, panes: 2, door: 'none', base: 0.75, skin: 'frame' },
    },
    {
      p: 'shopfront',
      at: [-6.75, 0.1, -8],
      o: { w: 5, h: 3.25, panes: 2, door: 'none', base: 0.75, skin: 'frame' },
    },
    { p: 'awning', at: [6.75, 3.6, -8.1], o: { w: 5.5, out: 1.75, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'awning', at: [-6.75, 3.6, -8.1], o: { w: 5.5, out: 1.75, drop: 0.75, stripes: 5, edge: 0.4 } },

    // Eighteen storeys between tall pale piers.
    {
      p: 'tow_floors',
      at: [0, 5, 1],
      o: {
        w: 14,
        d: 14,
        floors: 18,
        win: 2.25,
        high: 1.75,
        sill: 0.7,
        apart: 4.25,
        piers: 'trim',
        bars: 'rail',
        cornice: 1,
        out: 0.6,
        life: 'none',
      },
    },

    // The clock's own storey, and the roof.
    { p: 'block', at: [0, 59, 1], o: { w: 12, d: 12, h: 15, skin: 'wall' } },
    clock(0, -5, 0),
    clock(0, 7, 4),
    clock(6, 1, 6),
    clock(-6, 1, 2),
    { p: 'band', at: [0, 73.25, 1], o: { w: 12, d: 12, style: 'cornice', h: 0.9, out: 0.7 } },
    {
      p: 'cone_roof',
      at: [0, 74.15, 1],
      o: { r: 6, rise: 10, eave: 0.5, courses: 4, sides: 4, flared: true, skin: 'accent', finial: 'sign' },
    },
    ...pinnacle(6, -5),
    ...pinnacle(-6, -5),
    ...pinnacle(6, 7),
    ...pinnacle(-6, 7),

    { p: 'hedge', at: [9, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'hedge', at: [-9, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'tree_spot', at: [-9.5, 0, 10.75] },
    { p: 'tree_spot', at: [9.5, 0, 10.75] },
  ],
};
export default recipe;

import type { Recipe, Use } from '../kit/recipe';

/** The twin-cupola parade: two shops, two round bays over them, and a little copper dome on each. */

const bay = (x: number): Use[] => [
  { p: 'turret', at: [x, 4.5, -5.75], o: { r: 1.75, h: 7.5, skin: 'wall_alt' } },
  { p: 'window', at: [x, 5, -7.5], o: { w: 1.25, h: 2, frame: 'thin' }, up: [2, 3.35] },
  { p: 'window', at: [x + 1.2375, 5, -6.9875], turn: 7, o: { w: 1, h: 2, frame: 'thin' }, up: [2, 3.35] },
  { p: 'window', at: [x - 1.2375, 5, -6.9875], turn: 1, o: { w: 1, h: 2, frame: 'thin' }, up: [2, 3.35] },
  {
    p: 'cone_roof',
    at: [x, 12, -5.75],
    o: { r: 1.75, rise: 2.5, eave: 0.35, courses: 1, flared: false, skin: 'metal', finial: 'sign' },
  },
];

const recipe: Recipe = {
  v: 1,
  id: 'C111',
  name: 'Twin-cupola parade',
  w: 16,
  d: 16,
  paint: {
    wall: 'pistachio',
    wall_alt: 'cream',
    accent: 'brick',
    awning: 'red',
    door: 'navy',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 16, d: 12.5, h: 11, top: 'paving' } },

    // Two shops, and the door to the flats between them.
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 6, h: 3.25, panes: 2, door: 'left', skin: 'accent' },
      row: [2, 9],
    },
    { p: 'door', at: [0, 0.1, -6.25], o: { w: 1.5, h: 2.75, top: 'arch', glass: 'over' } },
    { p: 'awning', at: [0, 4, -6.35], o: { w: 6.25, out: 1.25, stripes: 7, edge: 0.3 }, row: [2, 9] },
    { p: 'hs_front_ledge', at: [0, 4, -6.25], o: { w: 16, h: 0.35, out: 0.25 } },

    ...bay(4.5),
    ...bay(-4.5),
    { p: 'window', at: [0, 5, -6.25], o: { w: 1.5, h: 2, bars: 'cross' }, row: [2, 2.4], up: [2, 3.35] },
    { p: 'hs_front_ledge', at: [0, 10.75, -6.25], o: { w: 16, h: 0.45, out: 0.35 } },
    { p: 'hs_crest', at: [0, 11.2, -6], o: { w: 4.5, h: 1, base: 0.5, shape: 'arch' } },
    { p: 'chimney', at: [7.25, 11, 1], o: { w: 1, d: 1.5, h: 2.5, pots: 2 } },
    { p: 'chimney', at: [-7.25, 11, 1], o: { w: 1, d: 1.5, h: 2.5, pots: 2 } },
    { p: 'air_unit', at: [2.5, 11, 3], o: { w: 1.75, d: 1.25 } },

    // The back: the party walls either side are plain.
    {
      p: 'window',
      at: [0, 5, 6.25],
      turn: 4,
      o: { w: 1.25, h: 1.75, frame: 'flat' },
      row: [4, 3.5],
      up: [2, 3.35],
    },
    { p: 'door', at: [0, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 }, row: [2, 6] },
    { p: 'window', at: [0, 1, 6.25], turn: 4, o: { w: 1.25, h: 1.5, frame: 'flat' }, row: [2, 11] },
    { p: 'crates', at: [1, 0, 7], o: { n: 2, size: 0.75 } },
  ],
};
export default recipe;

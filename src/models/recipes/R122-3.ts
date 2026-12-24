import type { Recipe } from '../kit/recipe';

/** The flatiron: a block shaped like a slice of cake, its round nose to the road, with a cupola on the tip. */
const wedge = { shape: 'wedge', w: 15.25, d: 14.5, curve: 2.25, facets: 5 } as const;
const recipe: Recipe = {
  v: 1,
  id: 'R122-3',
  name: 'Flatiron flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'rose',
    roof: 'verdigris',
    accent: 'verdigris',
    door: 'pine',
    awning: 'green',
    sign: 'yellow',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'flat_shape', at: [0, 0, 0.5], o: { ...wedge, h: 3.5, skin: 'wall_alt' } },
    { p: 'flat_shape', at: [0, 3.5, 0.5], o: { ...wedge, h: 9.75 } },
    { p: 'flat_shape_band', at: [0, 3.3, 0.5], o: { ...wedge, style: 'line', h: 0.4, out: 0.25 } },
    { p: 'flat_shape_band', at: [0, 12.5, 0.5], o: { ...wedge, style: 'cornice', h: 0.9, out: 0.25 } },
    {
      p: 'flat_shape_row',
      at: [0, 0.6, 0.5],
      o: { ...wedge, on: 'sides', n: 4, iw: 2, ih: 2.25, top: 'arch' },
    },
    {
      p: 'flat_shape_row',
      at: [0, 4.1, 0.5],
      o: { ...wedge, on: 'sides', n: 4, iw: 1.75, ih: 1.9, look: 'splayed' },
    },
    { p: 'flat_shape_row', at: [0, 7.1, 0.5], o: { ...wedge, on: 'sides', n: 4, iw: 1.75, ih: 1.9 } },
    {
      p: 'flat_shape_row',
      at: [0, 10.1, 0.5],
      o: { ...wedge, on: 'sides', n: 4, iw: 1.75, ih: 1.75, look: 'thin' },
    },
    {
      p: 'flat_shape_row',
      at: [0, 4.1, 0.5],
      o: { ...wedge, on: 'front', n: 1, look: 'thin', iw: 1, ih: 1.9 },
    },
    {
      p: 'flat_shape_row',
      at: [0, 7.1, 0.5],
      o: { ...wedge, on: 'front', n: 1, look: 'thin', iw: 1, ih: 1.9 },
    },
    {
      p: 'flat_shape_row',
      at: [0, 10.1, 0.5],
      o: { ...wedge, on: 'front', n: 1, look: 'thin', iw: 1, ih: 1.75 },
    },
    { p: 'door', at: [0, 0.1, -6.75], o: { w: 1.25, h: 2.5, top: 'round', glass: 'light' } },
    { p: 'canopy', at: [0, 2.75, -6.75], o: { w: 2, out: 0.9, h: 0.25, skin: 'accent' } },
    { p: 'flat_stack', at: [0, 13.25, 5.75], o: { w: 2.25, h: 2.5, pots: 2, skin: 'wall_alt' }, row: [2, 9] },
    { p: 'turret', at: [0, 13.25, -4.5], o: { r: 1.75, h: 2.75, sides: 8, skin: 'wall_alt' } },
    { p: 'cone_roof', at: [0, 16, -4.5], o: { r: 1.75, rise: 3, eave: 0.35, courses: 2, sides: 8 } },
    {
      p: 'window',
      at: [0, 1, 7.75],
      turn: 4,
      o: { w: 1.75, h: 1.75, frame: 'thin' },
      row: [4, 3.4],
      up: [4, 3.1],
    },
    { p: 'tree_spot', at: [-6.25, 0, -6] },
    { p: 'tree_spot', at: [6.25, 0, -6] },
  ],
};
export default recipe;

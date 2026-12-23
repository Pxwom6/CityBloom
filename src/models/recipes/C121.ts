import type { Recipe, Use } from '../kit/recipe';

/** The glass arcade: a passage of shops as tall as the street, under a round roof of glass, between two stone houses. */
const wing = (x: number): Use[] => [
  { p: 'block', at: [x, 0, 0], o: { w: 5, d: 12.5, h: 10.25, top: 'paving' } },
  { p: 'shopfront', at: [x, 0.1, -6.25], o: { w: 4.25, h: 3.25, panes: 2, door: 'none', skin: 'accent' } },
  { p: 'awning', at: [x, 4, -6.35], o: { w: 4.5, out: 1.25, stripes: 5, edge: 0.3 } },
  { p: 'window', at: [x, 4.9, -6.25], o: { w: 1.5, h: 2, top: 'arch' }, row: [2, 2.2], up: [2, 2.75] },
  { p: 'hs_front_ledge', at: [x, 9.9, -6.25], o: { w: 5, h: 0.45, out: 0.35 } },
  { p: 'low_wall', at: [x, 10.25, -6.1], o: { w: 4.75, h: 0.75, skin: 'wall' } },
  { p: 'hs_finials', at: [x, 11, -6.1], o: { w: 4, n: 2, size: 1, style: 'urn', skin: 'metal' } },
  {
    p: 'window',
    at: [x, 4.9, 6.25],
    turn: 4,
    o: { w: 1.25, h: 1.75, frame: 'flat' },
    row: [2, 2.2],
    up: [2, 2.75],
  },
  { p: 'door', at: [x, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
];

const recipe: Recipe = {
  v: 1,
  id: 'C121',
  name: 'Glass arcade',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    accent: 'pine',
    awning: 'green',
    sign: 'yellow',
    door: 'pine',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    ...wing(5.5),
    ...wing(-5.5),

    // The passage: open at both ends, a floor of its own, shops along it.
    { p: 'ground', at: [0, 0, 0], o: { w: 5, d: 14, of: 'wood', layer: 1 } },
    { p: 'window', at: [3, 0.5, 0], turn: 2, o: { w: 2.75, h: 2.75, frame: 'flat' }, row: [3, 3.75] },
    { p: 'window', at: [-3, 0.5, 0], turn: 6, o: { w: 2.75, h: 2.75, frame: 'flat' }, row: [3, 3.75] },
    { p: 'pier', at: [2.75, 0, -6.25], o: { w: 0.5, h: 9.75, out: 0.5, top: 'flat', skin: 'metal' } },
    { p: 'pier', at: [-2.75, 0, -6.25], o: { w: 0.5, h: 9.75, out: 0.5, top: 'flat', skin: 'metal' } },
    {
      p: 'hs_passage_roof',
      at: [0, 9.75, 0],
      o: { w: 6, d: 12.5, rise: 3, bays: 3, facets: 6, ribs: 'trim' },
    },
    { p: 'clock', at: [0, 9.75, -6.5], o: { r: 0.75, rim: 'metal' } },
    { p: 'topiary', at: [2, 0, -7.2], o: { shape: 'ball', r: 0.5, h: 1.5 } },
    { p: 'topiary', at: [-2, 0, -7.2], o: { shape: 'ball', r: 0.5, h: 1.5 } },
  ],
};
export default recipe;

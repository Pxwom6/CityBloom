import type { Recipe, Use } from '../kit/recipe';

/** The verandah parade: four little shops, each with a curled top, sharing one striped verandah on posts over the footpath. */
const shop = (x: number, skin: 'wall' | 'wall_alt'): Use[] => [
  { p: 'block', at: [x, 0, 0.25], o: { w: 4, d: 11.5, h: 8, skin, top: 'metal' } },
  { p: 'window', at: [x, 4.9, -5.5], o: { w: 2.25, h: 2, top: 'arch', bars: 'middle' } },
  { p: 'hs_crest', at: [x, 8, -5.25], o: { w: 3.5, h: 1.75, base: 0.5, shape: 'arch', skin } },
  { p: 'window', at: [x, 4.9, 6], turn: 4, o: { w: 1.5, h: 1.75, frame: 'flat' } },
  { p: 'door', at: [x, 0.1, 6], turn: 4, o: { w: 1.25, h: 2.25 } },
];

const recipe: Recipe = {
  v: 1,
  id: 'C101-2',
  name: 'Verandah parade',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    accent: 'pine',
    awning: 'red',
    door: 'teal',
    metal: 'steel',
    roof: 'terracotta',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    ...shop(6, 'wall'),
    ...shop(2, 'wall_alt'),
    ...shop(-2, 'wall'),
    ...shop(-6, 'wall_alt'),
    {
      p: 'shopfront',
      at: [0, 0.1, -5.5],
      o: { w: 7.25, h: 2.75, panes: 3, door: 'middle', skin: 'accent' },
      row: [2, 8],
    },
    { p: 'hs_front_ledge', at: [0, 7.75, -5.5], o: { w: 16, h: 0.35, out: 0.25 } },
    {
      p: 'hs_street_verandah',
      at: [0, 0, -5.5],
      o: { w: 7.75, out: 2, h: 2.75, rise: 1, posts: 3, stripes: 6, brackets: false },
      row: [2, 8],
    },
    { p: 'produce', at: [2.4, 0, -6.1], o: { w: 1.25, d: 0.75 } },
    { p: 'produce', at: [-5.6, 0, -6.1], o: { w: 1.25, d: 0.75, left: 'sign', right: 'awning' } },
    { p: 'chimney', at: [4, 8, 2], o: { w: 0.75, d: 1.5, h: 2.25, pots: 2, skin: 'wall_alt' } },
    { p: 'chimney', at: [-4, 8, 2], o: { w: 0.75, d: 1.5, h: 2.25, pots: 2, skin: 'wall_alt' } },
  ],
};
export default recipe;

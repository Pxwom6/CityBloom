import type { Recipe, Use } from '../kit/recipe';

/** The front-step terrace: four brownstones, each with a great flight of steps up to its door; every other one bows out. */
const house = (k: number): Use[] => {
  const x = -5.85 + k * 3.9;
  const bowed = k % 2 === 1;
  const skin = bowed ? 'wall_alt' : 'wall';
  const door = x + 1.1;
  const side = x - 0.85;
  const top = bowed ? 10.25 : 11;
  const z = bowed ? -3.35 : -3.5;
  return [
    { p: 'block', at: [x, 0, (z + 4) / 2], o: { w: 4, d: 4 - z, h: top, skin, top: 'paving' } },
    { p: 'flat_cornice', at: [x, top - 0.75, z], o: { w: 4, h: 0.85, out: 0.5, blocks: 0 } },
    {
      p: 'flat_stoop',
      at: [door, 0, z],
      o: { w: 1.25, n: 4, rise: 1.5, landing: 0.75, side: 0.5, skin: 'trim', walls: skin },
    },
    { p: 'door', at: [door, 1.5, z], o: { w: 1.25, h: 2.75, top: 'arch', glass: 'none' } },
    { p: 'window', at: [door, 5.1, z], o: { w: 1, h: 1.75, frame: 'thin' }, up: [2, 2.75] },
    ...(bowed
      ? [
          {
            p: 'flat_bow',
            at: [side, 0, z],
            o: {
              w: 2.25,
              out: 0.9,
              h: 2.75,
              storeys: 3,
              foot: 'ground',
              lift: 1.25,
              cap: 'roof',
              rise: 0.75,
              skin: 'wall_alt',
            },
          } as Use,
        ]
      : [
          { p: 'window', at: [side, 0.3, z], o: { w: 1.5, h: 1, frame: 'flat' } } as Use,
          { p: 'window', at: [side, 2.25, z], o: { w: 1.5, h: 2, bars: 'rail' }, up: [3, 2.8] } as Use,
        ]),
    { p: 'window', at: [x, 0.9, 4], turn: 4, o: { w: 1.75, h: 1.6, frame: 'thin' }, up: [3, 3] },
  ];
};
const recipe: Recipe = {
  v: 1,
  id: 'R111-2',
  name: 'Front-step terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'redbrick',
    wall_alt: 'peach',
    roof: 'slate',
    accent: 'pine',
    door: 'pine',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -7.25], o: { w: 16, d: 1.5, of: 'paving', layer: 1 } },
    ...[0, 1, 2, 3].flatMap(house),
    {
      p: 'flat_rim',
      at: [0, 10.25, 0.25],
      o: { w: 15.75, d: 7.5, h: 1.25, sides: 'all but the front', skin: 'wall' },
    },
    { p: 'window', at: [7.85, 4, 0.5], turn: 6, o: { w: 1.25, h: 1.75, frame: 'flat' }, up: [2, 3] },
    { p: 'window', at: [-7.85, 4, 0.5], turn: 2, o: { w: 1.25, h: 1.75, frame: 'flat' }, up: [2, 3] },
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 15.5, d: 0.5, h: 1 } },
  ],
};
export default recipe;

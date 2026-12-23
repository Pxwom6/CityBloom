import type { Recipe } from '../kit/recipe';

/**
 * The bottle works: three green bottles stand on its wall like the song, taller than the hall, with the glass
 * furnace's round cone behind them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I103',
  name: 'Bottle works',
  w: 24,
  d: 32,
  paint: {
    wall: 'lagoon',
    wall_alt: 'brick',
    roof: 'white',
    accent: 'leaf',
    sign: 'yellow',
    awning: 'green',
    door: 'sunflower',
    metal: 'steel',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'asphalt' } },

    // The glass furnace: a great brick cone.
    { p: 'fac_bottle_kiln', at: [-5.5, 0, 6], o: { r: 5, h: 18, hoops: 4, fire: false } },

    // The hall.
    { p: 'block', at: [4, 0, 1], o: { w: 14.5, d: 22, h: 6.5 } },
    { p: 'band', at: [4, 0, 1], o: { w: 14.5, d: 22, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [7.6, 6.5, 1],
      o: { w: 7.25, d: 22, rise: 2.5, eave: 0.2, verge: 0.4, seams: 6, on: 'lights', n: 4 },
    },
    {
      p: 'fac_shed_roof',
      at: [0.4, 6.5, 1],
      o: { w: 7.25, d: 22, rise: 2.5, eave: 0.2, verge: 0.4, seams: 6, on: 'lights', n: 4 },
    },
    { p: 'roll_door', at: [7.5, 0.05, -10], o: { w: 4, h: 4, ribs: 5 } },
    { p: 'window', at: [2.25, 1.5, -10], o: { w: 2.5, h: 3, top: 'arch', bars: 'grid' }, row: [2, 3.5] },
    {
      p: 'window',
      at: [11.25, 2, 1],
      turn: 6,
      o: { w: 2.5, h: 3, top: 'arch', bars: 'grid' },
      row: [5, 4.25],
    },
    { p: 'dock', at: [4, 0, 12], turn: 4, o: { w: 9, out: 1.75, h: 1 } },
    { p: 'roll_door', at: [4, 1, 12], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [2, 4.5] },

    // Three green bottles, standing on a wall.
    { p: 'block', at: [-6.75, 0, -11], o: { w: 9, d: 3.5, h: 3.5, skin: 'wall_alt' } },
    { p: 'band', at: [-6.75, 3.2, -11], o: { w: 9, d: 3.5, style: 'cornice', h: 0.5, out: 0.25 } },
    { p: 'fac_giant_bottle', at: [-3.75, 3.7, -11], o: { r: 1.25, h: 7, skin: 'accent' } },
    { p: 'fac_giant_bottle', at: [-6.75, 3.7, -11], o: { r: 1.25, h: 7, skin: 'accent' } },
    { p: 'fac_giant_bottle', at: [-9.75, 3.7, -11], o: { r: 1.25, h: 7, skin: 'accent' } },
    { p: 'door', at: [-6.75, 0.05, -12.75], o: { w: 1.75, h: 2.75, top: 'arch', leaves: 2 } },

    // The furnace's mouth, and what it eats.
    { p: 'fac_fire_mouth', at: [-5.5, 0, 1.25], o: { w: 3.5, h: 4, out: 1.5, skin: 'wall_alt' } },
    { p: 'heap', at: [-8.5, 0, 13.25], o: { w: 6, d: 4, h: 2, skin: 'sign' } },
    { p: 'heap', at: [-8.25, 0, -4.75], o: { w: 5, d: 4, h: 1.75, skin: 'accent' } },
    { p: 'crates', at: [-1.25, 0, 14], o: { n: 5, size: 1.1 } },
    { p: 'crates', at: [9.5, 0, 14], o: { n: 6, size: 1.1, skin: 'awning' } },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/**
 * The engine works: two arched sheds with their doors open, and a shining steam engine just out of one of
 * them on its rails, steam up.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I102',
  name: 'Engine works',
  w: 24,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'oat',
    roof: 'lagoon',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'leaf',
    door: 'sunflower',
    metal: 'gunmetal',
    shop_glass: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // Two sheds.
    { p: 'block', at: [0, 0, 3], o: { w: 22, d: 15, h: 6 } },
    { p: 'band', at: [0, 0, 3], o: { w: 22, d: 15, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [5.5, 6, 3],
      o: { shape: 'arch', w: 11, d: 15, rise: 3.5, verge: 0.5, seams: 4 },
    },
    {
      p: 'fac_shed_roof',
      at: [-5.5, 6, 3],
      o: { shape: 'arch', w: 11, d: 15, rise: 3.5, verge: 0.5, seams: 4 },
    },
    { p: 'fac_fan_window', at: [5.5, 6.25, -4.5], o: { w: 7, bars: 3 } },
    { p: 'fac_fan_window', at: [-5.5, 6.25, -4.5], o: { w: 7, bars: 3 } },
    { p: 'barn_door', at: [5.5, 0.05, -4.5], o: { w: 5.5, h: 5.25 } },
    { p: 'pier', at: [0, 0, -4.5], o: { w: 1, h: 6, out: 0.4 } },
    { p: 'panel', at: [-5.5, 0.05, -4.5], o: { w: 5.5, h: 5.25, out: 0.1, skin: 'metal' } },

    // The engine.
    { p: 'fac_rail_track', at: [-5.5, 0, -8], o: { l: 7.5, w: 2.25, n: 5 } },
    { p: 'fac_steam_engine', at: [-5.5, 0.35, -7], o: { l: 9, r: 1.4, wheels: 3 } },
    { p: 'fac_rail_track', at: [5.5, 0, -8], o: { l: 7.5, w: 2.25, n: 5 } },

    // The sides and the back.
    {
      p: 'window',
      at: [11, 1.75, 3],
      turn: 6,
      o: { w: 2.25, h: 3, top: 'arch', bars: 'cross' },
      row: [3, 4.5],
    },
    {
      p: 'window',
      at: [-11, 1.75, 3],
      turn: 2,
      o: { w: 2.25, h: 3, top: 'arch', bars: 'cross' },
      row: [3, 4.5],
    },
    { p: 'roll_door', at: [5.5, 0.05, 10.5], turn: 4, o: { w: 4, h: 4, ribs: 5, role: 'metal' } },
    {
      p: 'window',
      at: [-5.5, 1.75, 10.5],
      turn: 4,
      o: { w: 2.25, h: 3, top: 'arch', bars: 'grid' },
      row: [2, 4],
    },
    { p: 'fac_flue', at: [0, 0, 11.1], o: { r: 0.8, h: 16, bands: 1, skin: 'metal', band: 'accent' } },

    // Coal, and spare wheels.
    { p: 'heap', at: [0.25, 0, -9.25], o: { w: 3.5, d: 3.5, h: 1.75, skin: 'metal' } },
    { p: 'barrels', at: [10, 0, -10], o: { n: 2, skin: 'accent' } },
  ],
};
export default recipe;

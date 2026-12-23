import type { Recipe } from '../kit/recipe';

/**
 * The tile works: a roof of its own tiles, each as big as a boat, and the round kiln they were baked in.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I202-2',
  name: 'Tile works',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'brick',
    roof: 'coral',
    accent: 'terracotta',
    awning: 'green',
    sign: 'apricot',
    door: 'teal',
    metal: 'coal',
    wood: 'crust',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The hall under its tiles.
    { p: 'block', at: [0.5, 0, 2.5], o: { w: 20, d: 13, h: 6 } },
    {
      p: 'band',
      at: [0.5, 0, 2.5],
      o: { w: 20, d: 13, style: 'plinth', h: 1.1, out: 0.2, skin: 'wall_alt' },
    },
    {
      p: 'tech_big_tiles',
      at: [0.5, 6, 2.5],
      o: { w: 20, d: 13, rise: 4.5, n: 7, rows: 2, eave: 0.75, second: 'accent' },
    },
    { p: 'roll_door', at: [3.5, 0.05, -4], o: { w: 3.75, h: 4, ribs: 5 } },
    { p: 'window', at: [8.25, 1.6, -4], o: { w: 2.25, h: 2.75, top: 'arch', bars: 'grid' } },
    { p: 'window', at: [-0.75, 1.6, -4], o: { w: 2.25, h: 2.75, top: 'arch', bars: 'grid' } },
    { p: 'door', at: [-8.25, 0.05, -4], o: { w: 1.5, h: 2.75, top: 'arch' } },
    {
      p: 'window',
      at: [10.5, 1.6, 2.5],
      turn: 6,
      o: { w: 2.25, h: 2.75, top: 'arch', bars: 'grid' },
      row: [3, 3.75],
    },
    {
      p: 'window',
      at: [-9.5, 1.6, 2.5],
      turn: 2,
      o: { w: 2.25, h: 2.75, top: 'arch', bars: 'grid' },
      row: [3, 3.75],
    },
    { p: 'dock', at: [4, 0, 9], turn: 4, o: { w: 8, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 9], turn: 4, o: { w: 2.75, h: 3, ribs: 4 }, row: [2, 4] },
    {
      p: 'window',
      at: [-5, 1.6, 9],
      turn: 4,
      o: { w: 2.25, h: 2.75, top: 'arch', bars: 'grid' },
      row: [2, 4],
    },

    // The kiln, a fire in its door, and the chimney it draws through.
    { p: 'turret', at: [-5.5, 0, -6.75], o: { r: 3.75, h: 3.25, sides: 10, skin: 'wall_alt' } },
    { p: 'turret_band', at: [-5.5, 2.6, -6.75], o: { r: 3.75, h: 0.5, out: 0.25, sides: 10, skin: 'metal' } },
    { p: 'dome', at: [-5.5, 3.25, -6.75], o: { r: 3.75, h: 2.5, sides: 10, skin: 'accent' } },
    { p: 'fac_fire_mouth', at: [-5.5, 0, -10.4], o: { w: 2.25, h: 2.5, out: 0.6, skin: 'trim' } },
    {
      p: 'smoke_stack',
      at: [-10.25, 0, -4.5],
      o: { r: 1.1, h: 20, base: 2.5, bands: 2, skin: 'wall_alt', band: 'trim' },
    },

    // Tiles by the stack.
    { p: 'tech_tile_stack', at: [8.5, 0, -8.75], o: { w: 2.5, l: 3.75, n: 5 } },
    { p: 'tech_tile_stack', at: [4.75, 0, -9.25], o: { w: 2.5, l: 3.75, n: 2 } },
  ],
};
export default recipe;

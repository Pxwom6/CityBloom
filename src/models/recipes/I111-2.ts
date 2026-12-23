import type { Recipe } from '../kit/recipe';

/**
 * The pencil mill: five sharpened pencils stand along its front like a colonnade, under a barrel roof, with
 * planks of cedar waiting behind.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I111-2',
  name: 'Pencil mill',
  w: 16,
  d: 24,
  paint: {
    wall: 'cream',
    wall_alt: 'leaf',
    roof: 'periwinkle',
    accent: 'tomato',
    sign: 'marigold',
    awning: 'navy',
    door: 'plum',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [0, 0, -0.5], o: { w: 14, d: 17, h: 5 } },
    { p: 'band', at: [0, 4.75, -0.5], o: { w: 14, d: 17, style: 'line', h: 0.35, out: 0.15 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, -0.5],
      o: { shape: 'arch', w: 14, d: 17, rise: 3, verge: 0.4, seams: 5 },
    },
    { p: 'fac_fan_window', at: [0, 5.4, -9], o: { w: 6, bars: 3 } },

    // The pencils, and what stands between them.
    { p: 'fac_giant_pencil', at: [6.4, 0, -10], o: { r: 0.8, h: 8.5, skin: 'accent' } },
    { p: 'fac_giant_pencil', at: [3.2, 0, -10], o: { r: 0.8, h: 8.5, skin: 'sign' } },
    { p: 'fac_giant_pencil', at: [0, 0, -10], o: { r: 0.8, h: 8.5, skin: 'roof' } },
    { p: 'fac_giant_pencil', at: [-3.2, 0, -10], o: { r: 0.8, h: 8.5, skin: 'wall_alt' } },
    { p: 'fac_giant_pencil', at: [-6.4, 0, -10], o: { r: 0.8, h: 8.5, skin: 'awning' } },
    { p: 'window', at: [4.8, 1.25, -9], o: { w: 1.6, h: 2.5, bars: 'cross' } },
    { p: 'window', at: [-4.8, 1.25, -9], o: { w: 1.6, h: 2.5, bars: 'cross' } },
    { p: 'door', at: [1.6, 0.05, -9], o: { w: 1.6, h: 3, leaves: 2 } },
    { p: 'window', at: [-1.6, 1.25, -9], o: { w: 1.6, h: 2.5, bars: 'cross' } },

    // The sides and the back.
    { p: 'window', at: [7, 1.5, -0.5], turn: 6, o: { w: 2, h: 2.25, bars: 'cross' }, row: [4, 4] },
    { p: 'window', at: [-7, 1.5, -0.5], turn: 2, o: { w: 2, h: 2.25, bars: 'cross' }, row: [4, 4] },
    { p: 'roll_door', at: [3.5, 0.05, 8], turn: 4, o: { w: 3.5, h: 3.5, ribs: 5 } },
    { p: 'door', at: [-0.5, 0.05, 8], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },

    // Cedar planks, and a bundle of pencils to go.
    { p: 'fac_plank_stack', at: [-4.5, 0, 9.9], o: { w: 5, d: 2, n: 4 } },
    { p: 'crates', at: [6, 0, 10], o: { n: 4, size: 1 } },
  ],
};
export default recipe;

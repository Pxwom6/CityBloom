import type { Recipe } from '../kit/recipe';

/** A cottage with a carrot on its roof as long as the roof, and tomorrow's dinner growing beside it. */
const recipe: Recipe = {
  v: 1,
  id: 'zookeeper',
  name: 'The giant carrot',
  w: 16,
  d: 16,
  paint: {
    wall: 'pistachio',
    wall_alt: 'stone',
    roof: 'terracotta',
    accent: 'marigold',
    awning: 'red',
    sign: 'yellow',
    wood: 'oak',
    metal: 'steel',
    trim: 'snow',
    door: 'pine',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 0.5], o: { w: 12, d: 11, layer: 1 } },
    { p: 'block', at: [-1.5, 0, 2], o: { w: 8, d: 6, h: 3 } },
    { p: 'gable_roof', at: [-1.5, 3, 2], turn: 2, o: { w: 6, d: 8, rise: 2.5, eave: 0.6, verge: 0.5 } },
    { p: 'zoo_carrot', at: [-1.5, 5.25, 2], o: { l: 7, r: 1.1 } },
    { p: 'door', at: [-1.5, 0.1, -1], o: { w: 1.5, h: 2.25, top: 'round', glass: 'light' } },
    { p: 'window', at: [-1.5, 1, -1], o: { w: 1.25, h: 1.25, bars: 'cross', shutters: true }, row: [2, 5] },
    { p: 'window', at: [-1.5, 1, 5], turn: 4, o: { w: 1.25, h: 1.25, bars: 'cross' }, row: [3, 2.5] },
    { p: 'window', at: [2.5, 1, 2], turn: 2, o: { w: 1.25, h: 1.25, bars: 'cross' }, row: [2, 2.5] },
    {
      p: 'window',
      at: [-5.5, 1, 2],
      turn: 2,
      flip: true,
      o: { w: 1.25, h: 1.25, bars: 'cross' },
      row: [2, 2.5],
    },
    { p: 'zoo_sign', at: [5.75, 0.05, -6], o: { s: 2 } },
    { p: 'work_crops', at: [4.6, 0.1, 2.25], turn: 2, o: { of: 'pumpkins', n: 2, l: 5.5, apart: 1.25 } },
    { p: 'crates', at: [-5, 0.05, -3], o: { n: 3, size: 0.9 } },
    { p: 'heap', at: [3.75, 0.05, -3], o: { w: 2.25, d: 2, h: 1.1, skin: 'sign' } },
    { p: 'column', at: [-7.2, 0.05, -7.2], o: { h: 2.5, skin: 'wood' } },
    { p: 'shop_lantern', at: [-7.2, 2.5, -7.2], o: { r: 0.45, skin: 'metal' } },
  ],
};
export default recipe;

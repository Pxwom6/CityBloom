import type { Recipe } from '../../kit/recipe';

/** The fish-market port: three bright cranes on the quay, a striped lighthouse at its corner, and a market under a giant fish. */
const recipe: Recipe = {
  v: 1,
  id: 'seaport',
  name: 'Fish-market port',
  w: 200,
  d: 90,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'leaf',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, -10], o: { w: 200, d: 70, of: 'asphalt', up: 0.15 } },
    { p: 'move_quay', at: [0, 0, 35], o: { w: 200, d: 20, deep: 8, n: 14 } },

    // The cranes.
    {
      p: 'again_quay_crane',
      at: [-60, 0.2, 22.5],
      o: { h: 42, w: 15, d: 12, out: 19, back: 17, skin: 'awning', load: 'sign' },
    },
    {
      p: 'again_quay_crane',
      at: [-5, 0.2, 22.5],
      o: { h: 42, w: 15, d: 12, out: 34, back: 17, lift: 0.7, skin: 'sign', load: 'accent' },
    },
    {
      p: 'again_quay_crane',
      at: [50, 0.2, 22.5],
      o: { h: 42, w: 15, d: 12, out: 19, back: 17, skin: 'accent', load: 'awning' },
    },

    // The lighthouse.
    { p: 'turret', at: [89, 0.2, 34], o: { r: 6.5, h: 3, sides: 12, skin: 'wall_alt' } },
    {
      p: 'taper_tower',
      at: [89, 3, 34],
      o: { r: 5, h: 26, lean: 0.1, sides: 12, stripes: 5, skin: 'trim', second: 'awning' },
    },
    { p: 'turret_band', at: [89, 28.75, 34], o: { r: 2.75, h: 0.5, out: 0.75, sides: 12 } },
    { p: 'move_yard_lamp', at: [89, 29.1, 34], o: { h: 7, s: 5.5, hat: 'awning' } },
    { p: 'door', at: [89, 0.3, 27.5], o: { w: 2, h: 2.75 } },

    // Boxes waiting between the market and the quay.
    {
      p: 'move_box_pile',
      at: [-78, 0.15, 7],
      turn: 2,
      o: { n: 4, k: 3, high: 3, l: 10, w: 4, h: 3.5, how: 'steps' },
    },
    {
      p: 'move_box_pile',
      at: [-38, 0.15, 7],
      turn: 2,
      o: { n: 4, k: 3, high: 4, l: 10, w: 4, h: 3.5, how: 'ragged', from: 1 },
    },
    {
      p: 'move_box_pile',
      at: [2, 0.15, 7],
      turn: 2,
      o: { n: 4, k: 3, high: 3, l: 10, w: 4, h: 3.5, how: 'pyramid', from: 2 },
    },
    {
      p: 'move_box_pile',
      at: [42, 0.15, 7],
      turn: 2,
      o: { n: 4, k: 3, high: 4, l: 10, w: 4, h: 3.5, how: 'ragged', from: 3 },
    },
    {
      p: 'move_box_pile',
      at: [-78, 0.15, -18],
      turn: 2,
      o: { n: 4, k: 3, high: 2, l: 10, w: 4, h: 3.5, how: 'ragged', from: 2 },
    },

    // The fish market.
    { p: 'block', at: [60, 0, -24], o: { w: 32, d: 20, h: 8 } },
    {
      p: 'fac_shed_roof',
      at: [60, 8, -24],
      o: { shape: 'arch', w: 32, d: 20, rise: 6, eave: 0.75, verge: 1, seams: 5 },
    },
    { p: 'move_giant_fish', at: [60, 13.5, -24], o: { l: 26, up: 2, skin: 'awning', fin: 'sign' } },
    { p: 'move_arch_door', at: [60, 0.1, -34], o: { w: 6, h: 6.5, skin: 'accent' }, row: [3, 9.5] },
    { p: 'market_tent', at: [84, 0.15, -29], o: { w: 9, d: 14, h: 4, rise: 3, stripes: 6, skin: 'accent' } },
    { p: 'move_anchor', at: [84, 0.1, -40], o: { h: 7, skin: 'accent' } },

    // The warehouses.
    { p: 'block', at: [0, 0, -26], o: { w: 18, d: 22, h: 8 }, row: [3, 19] },
    {
      p: 'fac_shed_roof',
      at: [0, 8, -26],
      o: { w: 18, d: 22, rise: 5, seams: 4, skin: 'roof' },
      row: [3, 19],
    },
    { p: 'move_arch_door', at: [0, 0.1, -37], o: { w: 7, h: 7, skin: 'awning' }, row: [3, 19] },
    // Windows on the sides the sea sees.
    { p: 'window', at: [60, 3, -14], turn: 4, o: { w: 3.5, h: 2.5, frame: 'flat' }, row: [4, 7] },
    { p: 'window', at: [44, 3, -24], turn: 2, o: { w: 3.5, h: 2.5, frame: 'flat' }, row: [2, 9] },
    { p: 'window', at: [76, 3, -24], turn: 6, o: { w: 3.5, h: 2.5, frame: 'flat' }, row: [2, 9] },
    { p: 'window', at: [0, 3, -15], turn: 4, o: { w: 3.5, h: 2.5, frame: 'flat' }, row: [6, 9.5] },
    { p: 'window', at: [-28, 3, -26], turn: 2, o: { w: 3.5, h: 2.5, frame: 'flat' }, row: [2, 9] },
    { p: 'civ_flag', at: [0, 0.1, -42], o: { h: 12, w: 4 }, row: [2, 60] },
  ],
};
export default recipe;

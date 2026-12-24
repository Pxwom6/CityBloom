import type { Recipe } from '../kit/recipe';

/** The gem mine: a rocky hill with crystals in it, carts coming out of its mouth, and a red winding tower with gold wheels. */
const recipe: Recipe = {
  v: 1,
  id: 'oremine',
  name: 'Winding-tower mine',
  w: 40,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'plum',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'crust',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 40, of: 'paving' } },
    { p: 'ground', at: [-7.5, 0, 7.5], o: { w: 25, d: 25, layer: 1 } },
    { p: 'ground', at: [-16.25, 0, -13], o: { w: 7.5, d: 14, layer: 1 } },

    // The hill, its mouth, and what is dug out of it.
    { p: 'move_crag', at: [-7, 0, 6.5], o: { w: 26, d: 26, h: 10.5, top: 0.45, skin: 'wood' } },
    { p: 'move_mine_mouth', at: [-7, 0, -5], o: { w: 6, h: 6, d: 6 } },
    { p: 'move_crystals', at: [-0.25, 0, -7], o: { h: 6, n: 5 } },
    { p: 'move_crystals', at: [-8.5, 9.75, 7], o: { h: 8, n: 6 } },
    { p: 'move_crystals', at: [-16.5, 0, -5.5], turn: 3, o: { h: 4, n: 4 } },
    { p: 'fac_rail_track', at: [-7, 0.05, -13.75], o: { l: 11.5, w: 1.75, n: 9 } },
    {
      p: 'move_ore_cart',
      at: [-7, 0.25, -12.75],
      turn: 0,
      o: { l: 2.75, skin: 'door', ore: 'accent' },
    },
    { p: 'move_ore_cart', at: [-7, 0.25, -9.5], o: { l: 2.75, skin: 'door', ore: 'accent' } },
    { p: 'move_ore_cart', at: [-7, 0.25, -16], o: { l: 2.75, skin: 'door', ore: 'accent' } },

    // The winding tower and the house its ropes run to.
    { p: 'move_headframe', at: [12, 0, -4], o: { h: 21, w: 6, back: 10.5, wheel: 3, rope: 15, seen: true } },
    { p: 'block', at: [12, 0, 13], o: { w: 12, d: 9, h: 6.5 } },
    { p: 'gable_roof', at: [12, 6.5, 13], turn: 2, o: { w: 9, d: 12, rise: 3, courses: 1 } },
    { p: 'gable', at: [12, 6.5, 13], turn: 2, o: { w: 9, d: 12, rise: 3 } },
    { p: 'move_arch_door', at: [12, 0.05, 8.5], o: { w: 3.5, h: 4.5, skin: 'door' } },
    {
      p: 'window',
      at: [12, 1.75, 8.5],
      o: { w: 1.75, h: 3, top: 'arch', frame: 'flat' },
      row: [2, 8],
    },
    {
      p: 'window',
      at: [12, 1.75, 17.5],
      turn: 4,
      o: { w: 1.75, h: 3, top: 'arch', frame: 'flat' },
      row: [3, 3.5],
    },
    {
      p: 'window',
      at: [18, 1.75, 13],
      turn: 6,
      o: { w: 1.75, h: 3, top: 'arch', frame: 'flat' },
      row: [2, 4],
    },
    {
      p: 'smoke_stack',
      at: [4, 0, 17.25],
      o: { r: 1.25, h: 21, base: 2, bands: 3, skin: 'trim', band: 'awning' },
    },

    { p: 'heap', at: [3, 0, -14.5], o: { w: 7, d: 5.5, h: 3, skin: 'accent' } },
    { p: 'move_yard_lamp', at: [-1.5, 0.05, -18], o: { h: 6, s: 1.25 } },
    { p: 'move_yard_lamp', at: [6, 0.05, 5], o: { h: 6, s: 1.25 } },
    { p: 'civ_flag', at: [17.5, 0.05, -17.5], o: { h: 9, w: 2.5 } },
    { p: 'hedge', at: [11, 0.05, -18.75], o: { w: 10, h: 1.25 } },
    { p: 'tree_spot', at: [-17, 0.05, -15] },
  ],
};
export default recipe;

import type { Recipe } from '../../kit/recipe';

/** The cloud-topped cooling towers: two white giants hung with bunting, clean cloud sitting in their mouths. */
const recipe: Recipe = {
  v: 1,
  id: 'nuclear',
  name: 'Cloud-topped towers',
  w: 56,
  d: 64,
  paint: {
    wall: 'ivory',
    wall_alt: 'mist',
    roof: 'verdigris',
    trim: 'snow',
    awning: 'teal',
    sign: 'sunflower',
    accent: 'teal',
    door: 'teal',
    metal: 'steel',
    shop_glass: 'shopglass',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 8], o: { w: 28, d: 48, of: 'grass' }, row: [2, 28] },
    { p: 'ground', at: [0, 0, -24], o: { w: 28, d: 16, of: 'grass' }, row: [2, 28] },
    { p: 'util_cooling_tower', at: [-14, 0, 17], o: { r: 12.5, h: 42 } },
    { p: 'util_steam_cloud', at: [-14, 38.5, 17], o: { r: 9.5, drift: 0.3 } },
    { p: 'util_cooling_tower', at: [13.5, 0, 17], o: { r: 12.5, h: 36, a: 'sign', b: 'awning' } },
    { p: 'util_steam_cloud', at: [13.5, 32.5, 17], turn: 4, o: { r: 9.5, drift: 0.2 } },
    // The hall of glass where the work is done, and the turbines'.
    { p: 'block', at: [-15.5, 0, -9], o: { w: 18, d: 18, corner: 'cut', r: 5, h: 5 } },
    { p: 'tow_glass_dome', at: [-15.5, 5, -9], o: { r: 8.25, h: 8.5, drum: 1.5, sides: 14 } },
    { p: 'block', at: [8.5, 0, -8], o: { w: 28, d: 13, h: 8 } },
    { p: 'fac_shed_roof', at: [8.5, 8, -8], o: { shape: 'arch', w: 28, d: 13, rise: 4, seams: 8 } },
    { p: 'window', at: [8.5, 1.75, -14.5], o: { w: 2.25, h: 5, top: 'arch' }, row: [6, 4.25] },
    { p: 'window', at: [22.5, 1.75, -8], turn: 6, o: { w: 2.25, h: 5, top: 'arch' }, row: [3, 4] },
    { p: 'window', at: [8.5, 1.75, -1.5], turn: 4, o: { w: 2.25, h: 5, top: 'arch' }, row: [6, 4.25] },
    { p: 'door', at: [-15.5, 0, -18], o: { w: 3.5, h: 3.75, glass: 'full', leaves: 2, top: 'arch' } },
    { p: 'civ_pond', at: [10, 0.1, -23.5], o: { w: 22, d: 12, pads: 4 } },
    { p: 'civ_duck', at: [13, 0.4, -24], turn: 1, o: { s: 2.5 } },
    { p: 'civ_flag', at: [-6.5, 0.1, -27], o: { h: 12, w: 3.25 } },
    { p: 'ground', at: [-15.5, 0, -25], o: { w: 4, d: 14, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [-22.5, 0.1, -31], o: { w: 9, h: 1 } },
    { p: 'tree_spot', at: [-24, 0, -26] },
    { p: 'tree_spot', at: [24.5, 0, -27] },
    { p: 'tree_spot', at: [0, 0, 28] },
    { p: 'tree_spot', at: [-25, 0, 1] },
  ],
};
export default recipe;

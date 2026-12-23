import type { Recipe } from '../../kit/recipe';

/** The sun on a tower: rings of mirrors, every one turned to a golden sun that shines over the whole city. */
const recipe: Recipe = {
  v: 1,
  id: 'helioarray',
  name: 'Sun on a tower',
  w: 128,
  d: 128,
  paint: {
    wall: 'ivory',
    wall_alt: 'mist',
    roof: 'verdigris',
    trim: 'snow',
    awning: 'marigold',
    sign: 'sunflower',
    accent: 'copper',
    door: 'teal',
    metal: 'gunmetal',
    wood: 'waffle',
    glass: 'sky',
    shop_glass: 'lemon',
  },
  pieces: [
    { p: 'ground', at: [40, 0, 40], o: { w: 48, d: 48, of: 'grass' } },
    { p: 'ground', at: [-40, 0, 40], o: { w: 48, d: 48, of: 'grass' } },
    { p: 'ground', at: [40, 0, -40], o: { w: 48, d: 48, of: 'grass' } },
    { p: 'ground', at: [-40, 0, -40], o: { w: 48, d: 48, of: 'grass' } },
    { p: 'ground', at: [0, 0, 40], o: { w: 32, d: 48, of: 'grass' } },
    { p: 'ground', at: [0, 0, -40], o: { w: 32, d: 48, of: 'grass' } },
    { p: 'ground', at: [40, 0, 0], o: { w: 48, d: 32, of: 'grass' } },
    { p: 'ground', at: [-40, 0, 0], o: { w: 48, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'grass' } },
    { p: 'util_rays', at: [0, 0, 0], o: { r: 62, from: 14, n: 16, skin: 'wood' } },
    { p: 'util_mirror_ring', at: [0, 0, 0], o: { r: 24, n: 14, s: 8, skin: 'awning', post: 'trim', gap: 6 } },
    {
      p: 'util_mirror_ring',
      at: [0, 0, 0],
      o: { r: 35, n: 22, s: 8, skin: 'awning', post: 'trim', gap: 6, shift: 0.5 },
    },
    { p: 'util_mirror_ring', at: [0, 0, 0], o: { r: 46, n: 30, s: 8, skin: 'sign', post: 'trim', gap: 6 } },
    {
      p: 'util_mirror_ring',
      at: [0, 0, 0],
      o: { r: 57, n: 38, s: 8, skin: 'sign', post: 'trim', gap: 6, shift: 0.5 },
    },
    { p: 'util_sun_tower', at: [0, 0, 0], o: { h: 60, r: 8.5, sun: 11, rays: 14 } },
    { p: 'util_heat_store', at: [12, 0, 4], o: { r: 4, h: 10 } },
    { p: 'util_heat_store', at: [-12, 0, 4], o: { r: 4, h: 10 } },
    { p: 'util_lodge', at: [54, 0, -55], o: { w: 12, d: 10, h: 5, rise: 4, windows: 3 } },
    { p: 'civ_flag', at: [44, 0.1, -58], o: { h: 14, w: 4 } },
  ],
};
export default recipe;

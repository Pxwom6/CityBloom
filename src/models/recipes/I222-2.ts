import type { Recipe } from '../kit/recipe';

/**
 * The dinosaur lab: the egg on its roof has hatched, and somebody is looking out to see what the city is like.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I222-2',
  name: 'Dinosaur lab',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'coral',
    awning: 'periwinkle',
    sign: 'apricot',
    door: 'verdigris',
    metal: 'gunmetal',
    wood: 'larch',
    trim: 'ivory',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 10], o: { w: 24, d: 4, of: 'asphalt', layer: 1 } },

    // The lab, and the nest on it.
    { p: 'block', at: [0, 0, -0.5], o: { w: 20, d: 17, h: 5, corner: 'round', r: 3 } },
    { p: 'parapet', at: [0, 5, -0.5], o: { w: 20, d: 17, h: 0.6, corner: 'round', r: 3 } },
    { p: 'heap', at: [0.5, 5, -1], o: { w: 14, d: 13, h: 1.75, skin: 'wood' } },
    { p: 'tech_dino_egg', at: [0.5, 5.75, -1], turn: 0, o: { r: 4.75 } },

    { p: 'door', at: [0, 0.05, -9], o: { w: 3, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [4.25, 1.25, -9], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [-4.25, 1.25, -9], o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [10, 1.25, -0.5], turn: 6, o: { w: 2.25, h: 2.5, frame: 'deep' }, row: [3, 3.5] },
    { p: 'window', at: [-10, 1.25, -0.5], turn: 2, o: { w: 2.25, h: 2.5, frame: 'deep' }, row: [3, 3.5] },
    { p: 'roll_door', at: [3.5, 0.05, 8], turn: 4, o: { w: 4, h: 3.75, ribs: 5 } },
    { p: 'window', at: [-3, 1.25, 8], turn: 4, o: { w: 2.25, h: 2.5, frame: 'deep' }, row: [2, 3.25] },

    { p: 'civ_palm', at: [8.75, 0, -9], o: { h: 7, r: 2.5, lean: 0.75 } },
    { p: 'civ_palm', at: [-9, 0, -9.25], o: { h: 5.5, r: 2.25, lean: 0.5 } },
    { p: 'hedge', at: [5.75, 0, -11], o: { w: 5, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5.75, 0, -11], o: { w: 5, d: 1, h: 0.75 } },
  ],
};
export default recipe;

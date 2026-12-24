import type { Recipe } from '../kit/recipe';

/**
 * The umbrella works: the round tower at its corner stands under an open umbrella, striped, that keeps the
 * whole front dry.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I112-2',
  name: 'Umbrella works',
  w: 16,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'white',
    roof: 'navy',
    accent: 'navy',
    sign: 'yellow',
    awning: 'red',
    door: 'navy',
    metal: 'steel',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [0, 0, 2.5], o: { w: 14.5, d: 13, h: 5.5, top: 'paving' } },
    { p: 'parapet', at: [0, 5.5, 2.5], o: { w: 14.5, d: 13, h: 0.75 } },
    { p: 'skylight', at: [0, 5.5, 4], o: { w: 3, d: 2, h: 1 }, row: [3, 4.25] },
    { p: 'window', at: [7.25, 1.5, 2.5], turn: 6, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [3, 4] },
    { p: 'window', at: [-7.25, 1.5, 2.5], turn: 2, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [3, 4] },
    { p: 'dock', at: [2.5, 0, 9], turn: 4, o: { w: 6, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [2.5, 1, 9], turn: 4, o: { w: 3.5, h: 3, ribs: 4 } },
    { p: 'door', at: [-4, 0.05, 9], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },

    // The front: a round room under the umbrella.
    { p: 'turret', at: [0, 0, -5], o: { r: 4.75, h: 5, sides: 8, skin: 'wall_alt' } },
    { p: 'turret_band', at: [0, 4.7, -5], o: { r: 4.75, h: 0.4, out: 0.2, sides: 8 } },
    { p: 'fac_giant_umbrella', at: [0, 5, -5], o: { r: 6.75, h: 2.5, skin: 'awning', second: 'trim' } },
    { p: 'door', at: [0, 0.05, -9.75], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [3.35, 1.25, -8.35], turn: 7, o: { w: 2, h: 2.25 } },
    { p: 'window', at: [-3.35, 1.25, -8.35], turn: 1, o: { w: 2, h: 2.25 } },
    { p: 'roll_door', at: [6, 0.05, -4], o: { w: 2.25, h: 3, ribs: 4 } },

    // Umbrellas in a stand.
    { p: 'crates', at: [-6, 0, 10.5], o: { n: 3, size: 1 } },
    { p: 'parasol', at: [6.5, 0, -9.5], o: { r: 1, skin: 'sign' } },
    { p: 'parasol', at: [-6.5, 0, -9.5], o: { r: 1, skin: 'awning' } },
  ],
};
export default recipe;

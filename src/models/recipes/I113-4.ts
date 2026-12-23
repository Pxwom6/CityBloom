import type { Recipe } from '../kit/recipe';

/**
 * The biscuit works: a rolling pin as long as the building lies along its flat roof, biscuits stand on the
 * parapet, and the oven's vents puff beside them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I113-4',
  name: 'Biscuit works',
  w: 24,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'larch',
    roof: 'teal',
    accent: 'cocoa',
    sign: 'yellow',
    awning: 'red',
    door: 'teal',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'block', at: [0, 0, -1.5], o: { w: 21.5, d: 16, h: 6.25, top: 'paving' } },
    { p: 'band', at: [0, 0, -1.5], o: { w: 21.5, d: 16, style: 'plinth', h: 0.9, out: 0.15, skin: 'trim' } },
    { p: 'parapet', at: [0, 6.25, -1.5], o: { w: 21.5, d: 16, h: 0.75 } },

    // The pin.
    { p: 'fac_rolling_pin', at: [0, 6.25, 0], o: { l: 19, r: 2.25 } },

    // The front, and its biscuits.
    { p: 'window', at: [6.75, 1.5, -9.5], o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 3.5] },
    { p: 'window', at: [-6.75, 1.5, -9.5], o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 3.5] },
    { p: 'awning', at: [0, 3.4, -9.5], o: { w: 5.5, out: 1.5, drop: 0.75, stripes: 9 } },
    { p: 'door', at: [0, 0.05, -9.5], o: { w: 2.25, h: 2.9, leaves: 2 } },
    { p: 'fac_giant_biscuit', at: [7.5, 6.9, -9], o: { r: 1.05, thick: 0.4, skin: 'wood' } },
    { p: 'fac_giant_biscuit', at: [0, 6.9, -9], o: { r: 2.1, thick: 0.6, skin: 'wood' } },
    { p: 'fac_giant_biscuit', at: [-7.5, 6.9, -9], o: { r: 1.05, thick: 0.4, skin: 'wood' } },

    // The sides and the back.
    { p: 'window', at: [10.75, 1.5, -1.5], turn: 6, o: { w: 2.25, h: 2.75, bars: 'cross' }, row: [4, 3.75] },
    { p: 'window', at: [-10.75, 1.5, -1.5], turn: 2, o: { w: 2.25, h: 2.75, bars: 'cross' }, row: [4, 3.75] },
    { p: 'dock', at: [3, 0, 6.5], turn: 4, o: { w: 10, out: 1.75, h: 1 } },
    { p: 'roll_door', at: [3, 1, 6.5], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 }, row: [2, 4.5] },
    { p: 'tank', at: [-8, 0, 9.25], o: { r: 1.75, h: 7.5, skin: 'trim', hoop: 'awning' } },
    { p: 'fac_giant_biscuit', at: [6.5, 0, 10], o: { r: 1.25, thick: 0.5, lying: true, skin: 'wood' } },
    { p: 'crates', at: [-3, 0, 10.25], o: { n: 5, size: 1.1, skin: 'awning' } },
  ],
};
export default recipe;

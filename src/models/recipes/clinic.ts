import type { Recipe } from '../kit/recipe';

/** The doctor's bag: a clinic in a great leather bag, its gold clasps shut, a heart with a cross on its side. */
const recipe: Recipe = {
  v: 1,
  id: 'clinic',
  name: 'Doctor’s bag',
  w: 20,
  d: 20,
  paint: {
    wall: 'ivory',
    wall_alt: 'mist',
    wood: 'crust',
    accent: 'walnut',
    awning: 'red',
    sign: 'sunflower',
    door: 'teal',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 20, d: 20, of: 'grass' } },
    { p: 'ground', at: [0, 0, -8.25], o: { w: 5, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [8.25, 0, -4], o: { w: 3.5, d: 12, of: 'asphalt', layer: 1 } },

    // The bag, on a white step.
    { p: 'block', at: [0, 0, -2.5], o: { w: 14, d: 9.5, h: 0.5, skin: 'wall', top: 'paving' } },
    { p: 'civ_bag', at: [0, 0.5, -2.5], o: { w: 13, d: 8.5, h: 9 } },

    // The heart on both its sides.
    {
      p: 'civ_badge',
      at: [0, 4.85, -6.75],
      o: { shape: 'cross', s: 2.25, back: 'heart', out: 0.5, skin: 'trim', under: 'awning' },
    },
    {
      p: 'civ_badge',
      at: [0, 4.85, 1.75],
      turn: 4,
      o: { shape: 'cross', s: 2.25, back: 'heart', out: 0.2, skin: 'trim', under: 'awning' },
    },

    // The way in, and the windows in the leather.
    { p: 'door', at: [0, 0.5, -6.75], o: { w: 2, h: 2.5, glass: 'full', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -7.25], o: { w: 3.5, n: 1, rise: 0.25 } },
    { p: 'window', at: [0, 1.5, -6.75], o: { w: 1.5, h: 2, top: 'arch' }, row: [2, 5.25] },
    { p: 'window', at: [0, 1.5, -6.75], o: { w: 1.5, h: 2, top: 'arch' }, row: [2, 9.75] },
    { p: 'window', at: [0, 1.5, 1.75], turn: 4, o: { w: 1.5, h: 2, top: 'arch' }, row: [4, 3] },
    { p: 'window', at: [-6.5, 1.5, -2.5], turn: 2, o: { w: 1.5, h: 2, top: 'arch' }, row: [2, 3.5] },
    { p: 'roll_door', at: [6.5, 0.5, -3.5], turn: 6, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'awning', at: [6.6, 3.95, -3.5], turn: 6, o: { w: 3.75, out: 1.25, stripes: 5, edge: 0.3 } },

    // The garden.
    { p: 'civ_car', at: [8.4, 0.15, -6.5], o: { kind: 'ambulance', l: 4.5 } },
    { p: 'flower_bed', at: [-5, 0.1, -8.25], o: { w: 4, d: 1.25 } },
    { p: 'hedge', at: [-6.25, 0.1, -9.5], o: { w: 7, h: 0.75 } },
    { p: 'civ_flag', at: [4.25, 0.1, -8.75], o: { h: 6.5, w: 1.75 } },
    { p: 'tree_spot', at: [-8.5, 0, -7] },
    { p: 'tree_spot', at: [0, 0, 7] },
  ],
};
export default recipe;

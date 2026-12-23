import type { Recipe } from '../kit/recipe';

/**
 * The seed lab: a seedling as tall as a tree in a flowerpot as big as a room, and the glasshouse it was brought up in.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I023-3',
  name: 'Seed lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'pistachio',
    roof: 'pine',
    accent: 'terracotta',
    awning: 'blue',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'cocoa',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'work_giant_pot', at: [-3.25, 0, -2.5], o: { r: 4, h: 5.5 } },
    { p: 'work_sprout', at: [-3.25, 5.4, -2.5], o: { h: 6.5, leaf: 5.5 } },
    { p: 'block', at: [4.25, 0, 0.75], o: { w: 6.5, d: 12.5, h: 3.5, top: 'grass' } },
    { p: 'band', at: [4.25, 3.1, 0.75], o: { w: 6.5, d: 12.5, style: 'line', h: 0.75, out: 0.2 } },
    {
      p: 'ribbon',
      at: [5.25, 0.6, -5.5],
      o: { w: 3.5, h: 2.25, runs: 2, frame: 'thin', role: 'shop_glass' },
    },
    { p: 'door', at: [2.4, 0.05, -5.5], o: { w: 1.75, h: 2.75, glass: 'full' } },
    { p: 'ribbon', at: [7.5, 1, 0.75], turn: 6, o: { w: 10, h: 1.5, runs: 4, frame: 'thin' } },
    { p: 'roll_door', at: [4.25, 0.05, 7], turn: 4, o: { w: 3, h: 2.75, ribs: 4 } },
    {
      p: 'glasshouse',
      at: [-3.5, 0, 4.5],
      turn: 2,
      o: { w: 5.5, d: 8, h: 2, rise: 1.75, panes: 4, skin: 'trim' },
    },
    { p: 'hedge', at: [-3.5, 0, -7.4], o: { w: 8, d: 0.75, h: 0.75 } },
  ],
};
export default recipe;

import type { Recipe } from '../kit/recipe';

/**
 * The microscope lab: a white microscope looks down at a slide of glass on the lawn beside the laboratory.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I021-2',
  name: 'Microscope lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'pistachio',
    roof: 'pine',
    accent: 'teal',
    awning: 'blue',
    sign: 'yellow',
    door: 'teal',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [-4, 0, -0.5], o: { w: 7, d: 7, of: 'paving', layer: 1 } },
    { p: 'work_microscope', at: [-4, 0.1, -0.5], turn: 0, o: { s: 11 } },
    { p: 'block', at: [3.75, 0, 0.5], o: { w: 7.5, d: 13.5, h: 5, top: 'grass' } },
    {
      p: 'band',
      at: [3.75, 4.6, 0.5],
      o: { w: 7.5, d: 13.5, style: 'line', h: 0.8, out: 0.2, skin: 'wall_alt' },
    },
    {
      p: 'ribbon',
      at: [4.75, 0.75, -6.25],
      o: { w: 4.25, h: 3.25, runs: 2, frame: 'thin', role: 'shop_glass' },
    },
    { p: 'door', at: [1.4, 0.05, -6.25], o: { w: 1.75, h: 3, glass: 'full' } },
    { p: 'ribbon', at: [7.5, 1.75, 0.5], turn: 6, o: { w: 11, h: 1.75, runs: 4, frame: 'thin' } },
    { p: 'ribbon', at: [0, 1.75, 0.5], turn: 2, o: { w: 11, h: 1.75, runs: 4, frame: 'thin' } },
    { p: 'roll_door', at: [3.75, 0.05, 7.25], turn: 4, o: { w: 3.5, h: 3.5, ribs: 4 } },
    { p: 'solar_panel', at: [3.75, 5.1, -2.5], o: { w: 5.5, d: 2 } },
    { p: 'solar_panel', at: [3.75, 5.1, 1], o: { w: 5.5, d: 2 } },
    { p: 'hedge', at: [-4, 0, -7], o: { w: 7, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [-5, 0, 5.75] },
  ],
};
export default recipe;

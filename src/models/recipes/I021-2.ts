import type { Recipe } from '../kit/recipe';

/** The microscope lab: a microscope as tall as a house stands on the laboratory's roof and looks down at a slide of glass. */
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
    { p: 'ground', at: [0, 0, -7], o: { w: 4, d: 2, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 13.5, d: 13, h: 4.5, top: 'grass' } },
    {
      p: 'band',
      at: [0, 4.1, 0.5],
      o: { w: 13.5, d: 13, style: 'line', h: 0.8, out: 0.2, skin: 'wall_alt' },
    },
    { p: 'work_microscope', at: [0, 4.6, 0.75], o: { s: 12 } },
    { p: 'ribbon', at: [4, 0.75, -6], o: { w: 4.5, h: 2.75, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'ribbon', at: [-4, 0.75, -6], o: { w: 4.5, h: 2.75, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'door', at: [0, 0.05, -6], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [6.75, 1.25, 0.5], turn: 6, o: { w: 10.5, h: 2, runs: 4, frame: 'thin' } },
    { p: 'ribbon', at: [-6.75, 1.25, 0.5], turn: 2, o: { w: 10.5, h: 2, runs: 4, frame: 'thin' } },
    { p: 'roll_door', at: [3.5, 0.05, 7], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'ribbon', at: [-2.5, 1.25, 7], turn: 4, o: { w: 5, h: 2, runs: 2, frame: 'thin' } },
  ],
};
export default recipe;

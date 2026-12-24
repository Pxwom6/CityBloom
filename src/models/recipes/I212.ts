import type { Recipe } from '../kit/recipe';

/**
 * The bubble-gum works: a gumball machine three storeys high, lit up at night, and the hall where the gum is made.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I212',
  name: 'Bubble-gum works',
  w: 24,
  d: 32,
  paint: {
    wall: 'coral',
    wall_alt: 'white',
    roof: 'teal',
    accent: 'poppy',
    awning: 'flamingo',
    sign: 'plum',
    door: 'leaf',
    metal: 'steel',
    wood: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'asphalt' } },
    { p: 'ground', at: [3.5, 0, -8], o: { w: 14, d: 15, of: 'paving', layer: 1 } },

    { p: 'tech_gumball', at: [3.75, 0, -7.5], o: { r: 5.25, foot: 7.5 } },
    // A porch, since its foot leans back.
    { p: 'block', at: [3.75, 0, -11.6], o: { w: 2.75, d: 1.5, h: 3 } },
    { p: 'door', at: [3.75, 0.05, -12.35], o: { w: 2, h: 2.5, leaves: 2, glass: 'full' } },

    // The hall.
    { p: 'block', at: [0, 0, 6], o: { w: 21, d: 15.5, h: 6.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 6.5, 6],
      turn: 2,
      o: {
        shape: 'arch',
        w: 15.5,
        d: 21,
        rise: 3.75,
        eave: 0.25,
        verge: 0.4,
        seams: 6,
        ends: 'wall_alt',
        on: 'lights',
        n: 4,
      },
    },
    { p: 'fac_fan_window', at: [10.5, 6.25, 6], turn: 6, o: { w: 9, foot: 0 } },
    { p: 'fac_fan_window', at: [-10.5, 6.25, 6], turn: 2, o: { w: 9, foot: 0 } },
    { p: 'roll_door', at: [-6.75, 0.05, -1.75], o: { w: 4.5, h: 4.5, ribs: 5 } },
    { p: 'awning', at: [-6.75, 5.4, -1.75], o: { w: 5.5, out: 1.5, stripes: 7, points: false } },
    { p: 'window', at: [10.5, 1.5, 6], turn: 6, o: { w: 2.75, h: 2.5, frame: 'deep' }, row: [4, 3.6] },
    { p: 'window', at: [-10.5, 1.5, 6], turn: 2, o: { w: 2.75, h: 2.5, frame: 'deep' }, row: [4, 3.6] },
    { p: 'dock', at: [4, 0, 13.75], turn: 4, o: { w: 10, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 13.75], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [2, 4.5] },
    { p: 'window', at: [-5, 1.5, 13.75], turn: 4, o: { w: 2.75, h: 2.5, frame: 'deep' }, row: [2, 3.6] },

    // Some got away.
    { p: 'civ_ball', at: [-5.5, 0, -11.5], o: { r: 1.4, sides: 8, skin: 'accent' } },
    { p: 'civ_ball', at: [-8.25, 0, -10], o: { r: 1.4, sides: 8, skin: 'wood' } },
    { p: 'civ_ball', at: [-8, 0, -13.5], o: { r: 1.4, sides: 8, skin: 'awning' } },
  ],
};
export default recipe;

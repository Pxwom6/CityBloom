import type { Recipe } from '../kit/recipe';

/**
 * The jeweller: pale stone and round-headed windows, and over the door a cut diamond in four gold claws.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C021-2',
  name: 'Jeweller',
  w: 8,
  d: 8,
  paint: { wall: 'ivory', awning: 'blue', sign: 'yellow', accent: 'sunflower', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 4.25, top: 'paving' } },
    { p: 'band', at: [0, 3.75, 1.1], o: { w: 7, d: 5.25, style: 'crown', h: 0.75, out: 0.25 } },
    { p: 'band', at: [0, 0, 1.1], o: { w: 7, d: 5.25, style: 'plinth', h: 0.4, out: 0.12, skin: 'accent' } },
    { p: 'block', at: [0, 4.25, -0.25], o: { w: 2.75, d: 2.25, h: 0.75, skin: 'trim' } },
    { p: 'giant_gem', at: [0, 5, -0.25], o: { r: 1.5 } },

    // The front.
    { p: 'door', at: [0, 0.1, -1.5], o: { w: 1.75, h: 3, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'canopy', at: [0, 3.2, -1.5], o: { w: 2.5, out: 1.25, h: 0.35, skin: 'awning' } },
    { p: 'arched_shop', at: [2.2, 0.1, -1.5], o: { w: 1.9, h: 3.1 } },
    { p: 'arched_shop', at: [-2.2, 0.1, -1.5], o: { w: 1.9, h: 3.1 } },
    { p: 'planter', at: [1.25, 0, -2.4], o: { w: 0.75, d: 0.75, skin: 'trim', tall: 1 } },
    { p: 'planter', at: [-1.25, 0, -2.4], o: { w: 0.75, d: 0.75, skin: 'trim', tall: 1 } },

    // The sides and the back.
    { p: 'window', at: [3.5, 0.9, 1.1], turn: 6, o: { w: 1.25, h: 2, top: 'round' }, row: [2, 2.25] },
    { p: 'window', at: [-3.5, 0.9, 1.1], turn: 2, o: { w: 1.25, h: 2, top: 'round' }, row: [2, 2.25] },
    { p: 'door', at: [1.75, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.7], turn: 4, o: { w: 1.25, h: 1.5 } },
  ],
};
export default recipe;

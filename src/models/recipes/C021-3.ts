import type { Recipe } from '../kit/recipe';

/**
 * The hat shop: a round shop wearing a top hat, its brim an awning all the way round.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C021-3',
  name: 'Hat shop',
  w: 8,
  d: 8,
  paint: { wall: 'white', awning: 'red', sign: 'yellow', accent: 'plum', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'turret', at: [0, 0, 0], o: { r: 2.75, h: 3.25, skin: 'wall' } },
    { p: 'hat_roof', at: [0, 3.25, 0], o: { r: 2.75, brim: 0.9, h: 3.25, skin: 'awning' } },

    // A door, and a tall window on each flat.
    { p: 'door', at: [0, 0.1, -2.75], o: { w: 1.75, h: 2.75, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'arched_shop', at: [-1.95, 0.1, -1.95], turn: 1, o: { w: 1.75, h: 2.75 } },
    { p: 'arched_shop', at: [1.95, 0.1, -1.95], turn: 7, o: { w: 1.75, h: 2.75 } },
    { p: 'window', at: [-2.75, 0.6, 0], turn: 2, o: { w: 1.5, h: 2.25, top: 'round' } },
    { p: 'window', at: [2.75, 0.6, 0], turn: 6, o: { w: 1.5, h: 2.25, top: 'round' } },
    { p: 'door', at: [0, 0.1, 2.75], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'planter', at: [-3.1, 0, -3.1], o: { w: 1, d: 1, skin: 'trim', tall: 0.75 } },
  ],
};
export default recipe;

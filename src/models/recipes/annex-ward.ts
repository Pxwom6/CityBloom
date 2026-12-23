import type { Recipe } from '../kit/recipe';

/** The tucked-in ward: its roof is a made bed, somebody asleep under the quilt, and the windows look out from under it. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-ward',
  name: 'Tucked-in ward',
  w: 9,
  d: 8,
  paint: {
    wall: 'ivory',
    accent: 'lagoon',
    awning: 'red',
    sign: 'sunflower',
    door: 'teal',
    metal: 'tomato',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'grass' } },
    { p: 'block', at: [0, 0, 0.25], o: { w: 7.75, d: 6, h: 3.5 } },
    { p: 'again_bed', at: [0, 3.5, 0.25], o: { w: 7.75, d: 6, down: 0.75, foot: 3.45 } },
    { p: 'window', at: [2.4, 0.9, -2.75], o: { w: 1.75, h: 1.6, frame: 'flat' } },
    { p: 'window', at: [-2.4, 0.9, -2.75], o: { w: 1.75, h: 1.6, frame: 'flat' } },
    { p: 'door', at: [0, 0.1, -2.75], o: { w: 1.5, h: 2.5, glass: 'full' } },
    { p: 'window', at: [4.22, 0.9, 0.25], turn: 6, o: { w: 1.5, h: 1.6, frame: 'flat' }, row: [2, 2.6] },
    { p: 'window', at: [-4.22, 0.9, 0.25], turn: 2, o: { w: 1.5, h: 1.6, frame: 'flat' }, row: [2, 2.6] },
    { p: 'window', at: [0, 0.9, 3.25], turn: 4, o: { w: 1.75, h: 1.6, frame: 'flat' }, row: [3, 2.4] },
  ],
};
export default recipe;

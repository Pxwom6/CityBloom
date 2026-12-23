import type { Recipe } from '../kit/recipe';

/** The ambulance bay: a white garage under a green roof, a heart with a cross over its red doors. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-ambulanceBay',
  name: 'Ambulance bay',
  w: 9,
  d: 8,
  paint: {
    wall: 'ivory',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'asphalt' } },
    { p: 'block', at: [0, 0, 0.9], o: { w: 8.25, d: 5.25, h: 3.75, top: 'metal' } },
    { p: 'band', at: [0, 3.25, 0.9], o: { w: 8.25, d: 5.25, style: 'cornice', h: 0.6, out: 0.3 } },
    { p: 'roll_door', at: [0, 0.05, -1.75], o: { w: 2.75, h: 2.75, ribs: 3 }, row: [2, 4.75] },
    { p: 'canopy', at: [0, 3, -1.75], o: { w: 8, out: 1.75, h: 0.3, posts: 2, tall: 3, skin: 'accent' } },
    // (Over the roof's edge, so it has a back to it.)
    {
      p: 'civ_badge',
      at: [0, 4.6, -1.75],
      o: { shape: 'cross', s: 1.25, back: 'heart', out: 0.35, skin: 'trim', under: 'awning' },
    },
    {
      p: 'civ_badge',
      at: [0, 4.6, -1.75],
      turn: 4,
      o: { shape: 'cross', s: 1.25, back: 'heart', out: 0.35, skin: 'trim', under: 'awning' },
    },
    { p: 'window', at: [4.1, 1.25, 1], turn: 6, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 2.5] },
    { p: 'window', at: [-4.1, 1.25, 1], turn: 2, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 2.5] },
    { p: 'window', at: [0, 1.25, 3.5], turn: 4, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [3, 2.5] },
  ],
};
export default recipe;

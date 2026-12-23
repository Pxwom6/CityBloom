import type { Recipe } from '../../kit/recipe';

/** The giant ear: it listens for trouble from the top of a striped tower. */
const recipe: Recipe = {
  v: 1,
  id: 'radar',
  name: 'Giant ear',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    roof: 'olive',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'coral',
    metal: 'gunmetal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -2.75], o: { w: 21, d: 18, of: 'paving', layer: 1 } },
    { p: 'war_mast', at: [4, 0.05, 1], o: { r: 3.75, top: 3, h: 12, stripes: 5, sides: 12 } },
    { p: 'war_ear', at: [4, 12.3, 1], o: { h: 10, stand: 1.25, lean: 16, inner: 'door' } },
    { p: 'door', at: [4, 0.1, -2.7], o: { w: 1.75, h: 2.5, top: 'arch' } },
    { p: 'block', at: [-5.5, 0, 0], o: { w: 9, d: 9, h: 4 } },
    { p: 'band', at: [-5.5, 3.5, 0], o: { w: 9, d: 9, style: 'cornice', h: 0.5, out: 0.25 } },
    {
      p: 'hat_roof',
      at: [-5.5, 4, 0],
      o: { w: 9, d: 9, rise: 2.5, eave: 0.4, thick: 0.35, courses: 2, skin: 'accent', edge: 'trim' },
    },
    { p: 'door', at: [-5.5, 0.1, -4.5], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [-5.5, 1.25, -4.5], o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 5.5] },
    { p: 'window', at: [-10, 1.25, 0], turn: 2, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [3, 2.75] },
    { p: 'window', at: [-5.5, 1.25, 4.5], turn: 4, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [3, 2.75] },
    { p: 'civ_flag', at: [-1, 0.1, -9.5], o: { h: 7, w: 2.25 } },
    { p: 'war_sentry', at: [8.5, 0.1, -8.5] },
    { p: 'war_boom', at: [7, 0.1, -9.75], flip: true, o: { l: 6, stripes: 7 } },
    { p: 'tree_spot', at: [-9, 0, 9.5] },
    { p: 'tree_spot', at: [9.75, 0, 9.5] },
  ],
};
export default recipe;

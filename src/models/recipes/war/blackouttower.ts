import type { Recipe } from '../../kit/recipe';

/** The tower in a nightcap: fast asleep in its striped pyjamas, and when it wakes another city's lights go out. */
const recipe: Recipe = {
  v: 1,
  id: 'blackouttower',
  name: 'Tower in a nightcap',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'coral',
    sign: 'sunflower',
    door: 'plum',
    metal: 'navy',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -8], o: { w: 5, d: 8, of: 'paving', layer: 1 } },
    {
      p: 'war_mast',
      at: [0, 0.05, 1],
      o: { r: 5, top: 4.25, h: 35.25, stripes: 11, sides: 12, a: 'accent', b: 'wall' },
    },
    { p: 'block', at: [0, 35.25, 1], o: { w: 9.5, d: 9.5, h: 9, corner: 'round', r: 2.5 } },
    { p: 'war_sleeper', at: [0, 39.25, -3.75], o: { w: 6, out: 0.25 } },
    { p: 'war_nightcap', at: [0, 44, 1], o: { r: 4.75, h: 11.5 } },
    { p: 'civ_star', at: [0, 47.5, -3.1], o: { s: 2.75 } },
    { p: 'war_dish', at: [4.75, 39.5, 1], turn: 6, o: { r: 2.75, arm: 1.5 } },
    { p: 'war_dish', at: [-4.75, 39.5, 1], turn: 2, o: { r: 2.75, arm: 1.5 } },
    { p: 'war_dish', at: [0, 24, 5.4], turn: 4, o: { r: 2.75, arm: 1.5 } },
    { p: 'door', at: [0, 0.1, -4], o: { w: 1.75, h: 2.75, top: 'round' } },
    // The bedside house.
    { p: 'block', at: [-8.5, 0, 1], o: { w: 6, d: 10, h: 4.25 } },
    {
      p: 'hat_roof',
      at: [-8.5, 4.25, 1],
      o: { w: 6, d: 10, rise: 2.5, eave: 0.4, thick: 0.35, courses: 2, skin: 'accent', edge: 'trim' },
    },
    { p: 'window', at: [-8.5, 1.25, -4], o: { w: 1.5, h: 1.75, frame: 'flat' }, row: [2, 2.75] },
    { p: 'window', at: [-11.5, 1.25, 1], turn: 2, o: { w: 1.5, h: 1.75, frame: 'flat' }, row: [3, 3] },
    { p: 'window', at: [-8.5, 1.25, 6], turn: 4, o: { w: 1.5, h: 1.75, frame: 'flat' }, row: [2, 2.75] },
    { p: 'war_moon', at: [0, 39.75, 5.75], turn: 4, o: { s: 5.5 } },
    { p: 'civ_flag', at: [-7.5, 0.05, -10], o: { h: 8, w: 2.5 } },
    { p: 'war_sentry', at: [4, 0.05, -9.5], o: { a: 'door' } },
    { p: 'tree_spot', at: [-9.5, 0, 9.75] },
    { p: 'tree_spot', at: [9.75, 0, 9.75] },
  ],
};
export default recipe;

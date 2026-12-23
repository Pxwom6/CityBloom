import type { Recipe } from '../../kit/recipe';

/** The pop gun on the quay: a great cork gun on a round stone tower, looking out to sea. */
const recipe: Recipe = {
  v: 1,
  id: 'coastalgun',
  name: 'Pop gun on the quay',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -0.75], o: { w: 16, d: 14.5, of: 'grass' } },
    { p: 'ground', at: [0, 0, -6.25], o: { w: 3, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'war_quay', at: [0, 0, 7.25], o: { w: 16, d: 1.5, down: 3, posts: 2 } },
    { p: 'turret', at: [0, 0, 0], o: { r: 5.25, h: 4, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [0, 0, 0], o: { r: 5.25, h: 0.75, out: 0.2, sides: 12, skin: 'wall_alt' } },
    { p: 'turret_band', at: [0, 3.5, 0], o: { r: 5.25, h: 1, out: 0.35, sides: 12, skin: 'accent' } },
    { p: 'war_popgun', at: [0, 4, -0.75], turn: 4, o: { l: 6, r: 1.1, pitch: 'flat', stock: true } },
    { p: 'door', at: [0, 0.1, -5.25], o: { w: 1.5, h: 2.5, top: 'arch' } },
    { p: 'window', at: [-5.25, 1.25, 0], turn: 2, o: { w: 1.25, h: 1.5, frame: 'flat' } },
    { p: 'window', at: [5.25, 1.25, 0], turn: 6, o: { w: 1.25, h: 1.5, frame: 'flat' } },
    { p: 'window', at: [0, 1.25, 5.25], turn: 4, o: { w: 1.25, h: 1.5, frame: 'flat' } },
    { p: 'civ_flag', at: [6.75, 0.05, -6.5], o: { h: 7, w: 2 } },
    { p: 'war_bags', at: [-6.5, 0.05, -5.5], turn: 1, o: { w: 2.5, rows: 2 } },
  ],
};
export default recipe;

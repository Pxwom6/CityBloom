import type { Recipe, Use } from '../../kit/recipe';

/** The city's umbrella: put up over a round house, the glass ball that makes the dome on the top of it. */
const light = (turn: number, at: [number, number, number]): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.75, h: 2.75, frame: 'flat', top: 'arch' },
});
const recipe: Recipe = {
  v: 1,
  id: 'domeshield',
  name: 'City’s umbrella',
  w: 40,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
    glass: 'pool',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -14.5], o: { w: 7, d: 11, of: 'paving', layer: 1 } },
    { p: 'hs_round_hall', at: [0, 0.05, 0], turn: 1, o: { r: 10.5, h: 7, awnings: false } },
    { p: 'turret_band', at: [0, 7.05, 0], o: { r: 8, h: 1, out: 1, sides: 12, skin: 'accent' } },
    { p: 'turret', at: [0, 7, 0], o: { r: 7, h: 6.5, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [0, 12.75, 0], o: { r: 7, h: 0.75, out: 0.4, sides: 12, skin: 'accent' } },
    light(0, [0, 8.75, -7]),
    light(2, [-7, 8.75, 0]),
    light(4, [0, 8.75, 7]),
    light(6, [7, 8.75, 0]),
    { p: 'war_umbrella', at: [0, 13.5, 0], o: { r: 17, h: 10.5, rise: 8, pole: 1.75, a: 'door', b: 'trim' } },
    { p: 'war_emitter', at: [0, 34.5, 0], o: { r: 2.75 } },
    // Its boots by the door, and the puddles it is all about.
    { p: 'war_wellies', at: [6.5, 0.05, -14.5], o: { h: 5 } },
    { p: 'war_sentry', at: [-5.5, 0.05, -14], o: { w: 2, h: 4 } },
    { p: 'civ_flag', at: [-9, 0.05, -17], o: { h: 9, w: 3 } },
    { p: 'ground', at: [13, 0, -14.5], o: { w: 5, d: 3, of: 'water', layer: 1 } },
    { p: 'civ_duck', at: [13, 0.1, -14.5], turn: 1, o: { s: 1.75 } },
    { p: 'tree_spot', at: [-16.5, 0, 16.5] },
    { p: 'tree_spot', at: [16.5, 0, 16.5] },
    { p: 'tree_spot', at: [-16.5, 0, -8] },
  ],
};
export default recipe;

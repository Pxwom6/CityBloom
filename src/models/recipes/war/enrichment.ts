import type { Recipe, Use } from '../../kit/recipe';

/** The humming-top works: what has to be spun very fast is spun in three great humming tops. */
const windows = (turn: number, at: [number, number, number], n: number, apart = 3.5): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.75, h: 2.75, frame: 'flat', top: 'arch' },
  row: [n, apart],
});
const recipe: Recipe = {
  v: 1,
  id: 'enrichment',
  name: 'Humming-top works',
  w: 48,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'paving' } },
    { p: 'ground', at: [0, 0, -13], o: { w: 12, d: 14, of: 'asphalt', layer: 1 } },
    // The hall, a wing each side of a round-shouldered middle.
    { p: 'block', at: [0, 0, 9.5], o: { w: 16, d: 15, h: 7.5 } },
    { p: 'band', at: [0, 0, 9.5], o: { w: 16, d: 15, style: 'plinth', h: 0.75, out: 0.2, skin: 'wall_alt' } },
    {
      p: 'band',
      at: [0, 6.9, 9.5],
      o: { w: 16, d: 15, style: 'cornice', h: 0.75, out: 0.4, skin: 'accent' },
    },
    { p: 'block', at: [0, 0, 11.5], o: { w: 32, d: 10, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [12, 5, 11.5],
      turn: 2,
      o: { w: 10, d: 8, rise: 2.5, eave: 0.4, verge: 0.3, skin: 'accent', ends: 'wall', seams: 0 },
    },
    {
      p: 'fac_shed_roof',
      at: [-12, 5, 11.5],
      turn: 2,
      o: { w: 10, d: 8, rise: 2.5, eave: 0.4, verge: 0.3, skin: 'accent', ends: 'wall', seams: 0 },
    },
    { p: 'war_top', at: [0, 7.5, 9.5], o: { r: 6.75, a: 'awning', b: 'sign', seen: true } },
    { p: 'war_top', at: [14, 0.05, -4], o: { r: 6, a: 'door', b: 'sign', seen: true } },
    { p: 'war_top', at: [-14, 0.05, -4], o: { r: 6, a: 'accent', b: 'sign', seen: true } },
    { p: 'roll_door', at: [0, 0.05, 2], o: { w: 5, h: 4.75, ribs: 4 } },
    windows(0, [12, 1.25, 6.5], 2),
    windows(0, [-12, 1.25, 6.5], 2),
    windows(4, [0, 1.25, 17], 4, 3.5),
    windows(4, [12, 1.25, 16.5], 2),
    windows(4, [-12, 1.25, 16.5], 2),
    windows(6, [16, 1.25, 11.5], 2),
    windows(2, [-16, 1.25, 11.5], 2),
    // The wall round it and the way in.
    { p: 'low_wall', at: [14.75, 0.05, -19.25], o: { w: 17, h: 1.5 } },
    { p: 'low_wall', at: [-14.75, 0.05, -19.25], o: { w: 17, h: 1.5 } },
    { p: 'war_boom', at: [6, 0.05, -18.75], flip: true, o: { l: 11, stripes: 9 } },
    { p: 'war_sentry', at: [8.25, 0.05, -16.5], o: { w: 2, h: 4 } },
    { p: 'civ_flag', at: [-7.5, 0.05, -16.5], o: { h: 9, w: 3 } },
    { p: 'war_mast', at: [21, 0.05, 6], o: { r: 1.25, top: 1, h: 14, stripes: 7, sides: 8 } },
    { p: 'war_mast', at: [-21, 0.05, 6], o: { r: 1.25, top: 1, h: 14, stripes: 7, sides: 8 } },
    { p: 'tree_spot', at: [21, 0, 17] },
    { p: 'tree_spot', at: [-21, 0, 17] },
  ],
};
export default recipe;

import type { Recipe } from '../../kit/recipe';

/** The cardboard range: a toy car's track round a cardboard castle, a cardboard monster and bullseyes, a shoebox for a hangar. */
const recipe: Recipe = {
  v: 1,
  id: 'provingground',
  name: 'Cardboard range',
  w: 64,
  d: 48,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 48, of: 'grass' }, row: [2, 32] },
    { p: 'war_track', at: [0, 0.05, 0], o: { w: 60, d: 44, wide: 6, r: 9 } },
    // The hangar, and the way from it to the track.
    { p: 'war_shoebox', at: [15, 0.05, -4.5], o: { w: 13, d: 11, h: 7 } },
    { p: 'ground', at: [15, 0, -13], o: { w: 8, d: 6, of: 'asphalt', layer: 1 } },
    { p: 'window', at: [21.55, 2, -4.5], turn: 6, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [1, 3] },
    // What there is to aim at.
    { p: 'war_cutout', at: [-1.5, 0.05, 10], o: { shape: 'castle', w: 18 } },
    { p: 'war_cutout', at: [-16.5, 0.05, 3], o: { shape: 'monster', w: 14 } },
    { p: 'war_target', at: [12.25, 0.05, 11], o: { r: 2.75, up: 1 } },
    { p: 'war_target', at: [19.25, 0.05, 11], o: { r: 2.75, up: 1 } },
    { p: 'war_bags', at: [-2, 0.05, -2.5], o: { w: 8, rows: 3 } },
    // The tower they watch from.
    { p: 'war_mast', at: [-3, 0.05, -11], o: { r: 1.75, top: 1.25, h: 7, stripes: 5, sides: 8 } },
    { p: 'block', at: [-3, 7.3, -11], o: { w: 5, d: 4, h: 2.75 } },
    { p: 'ribbon', at: [-3, 8.1, -13], o: { w: 4, h: 1.25, runs: 1, frame: 'flat' } },
    { p: 'ribbon', at: [-3, 8.1, -9], turn: 4, o: { w: 4, h: 1.25, runs: 1, frame: 'flat' } },
    {
      p: 'hat_roof',
      at: [-3, 10.05, -11],
      o: { w: 5, d: 4, rise: 1.75, eave: 0.35, thick: 0.3, courses: 0, skin: 'accent', edge: 'trim' },
    },
    { p: 'civ_flag', at: [-3, 11.5, -11], o: { h: 4, w: 2.25 } },
    // A paddling pool to splash through, and the duck that lives there.
    { p: 'war_pool', at: [-17, 0.05, -10.5], o: { r: 5 } },
    { p: 'civ_duck', at: [-17, 0.8, -10.5], turn: 7, o: { s: 3 } },
    { p: 'war_tyres', at: [28.5, 0.05, 20.5], o: { r: 1, n: 3 } },
    { p: 'war_tyres', at: [-28.5, 0.05, 20.5], o: { r: 1, n: 3 } },
    { p: 'tree_spot', at: [2, 0, 3.5] },
    { p: 'tree_spot', at: [-11, 0, -4] },
  ],
};
export default recipe;

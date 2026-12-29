import type { Recipe, Use } from '../kit/recipe';

/** A pirate ship on a lawn, as straight as anybody could get her, with the sea she was promised, cut out of plywood. */
const LEANS = 7;
const CLIMBS = 4;
const tree = (x: number, z: number): Use => ({ p: 'tree_spot', at: [x, 0, z] });

const recipe: Recipe = {
  v: 1,
  id: 'digship',
  name: 'The ship that turned left',
  w: 48,
  d: 40,
  paint: {
    wall: 'cream',
    wall_alt: 'larch',
    awning: 'poppy',
    accent: 'pool',
    sign: 'sunflower',
    door: 'cocoa',
    wood: 'brick',
    metal: 'navy',
    trim: 'snow',
    // (Of the flamingo.)
    roof: 'flamingo',
    paving: 'sand',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -13.75], o: { w: 5, d: 12.5, of: 'paving', layer: 1 } },
    // The beach they were on the way to.
    {
      p: 'ground',
      at: [14.5, 0, -13.5],
      o: { w: 15, d: 9, of: 'paving', layer: 1 },
    },

    // She, with everything up.
    {
      p: 'digship_hull',
      at: [1.5, 0, 4.5],
      flip: true,
      o: { l: 36, w: 11.5, h: 6.5, leans: LEANS, climbs: CLIMBS, holes: 7 },
    },
    {
      p: 'digship_mast',
      at: [-0.5, 5.75, 3.5],
      flip: true,
      o: { h: 20, w: 14, cloth: 'metal', sails: 2, leans: LEANS, climbs: CLIMBS },
    },
    { p: 'digship_mast', at: [13, 8.5, 3.25], flip: true, o: { h: 11.5, w: 7.5, sails: 1, leans: LEANS, climbs: CLIMBS, nest: false, flag: false, stripes: 5 } }, // prettier-ignore
    {
      p: 'digship_flamingo',
      at: [-15.75, 6.25, 3.5],
      flip: true,
      o: { h: 6, skin: 'roof' },
    },
    { p: 'digship_cannon', at: [-6.5, 6.25, 0.5], o: { l: 3 } },
    { p: 'digship_cannon', at: [4.75, 6.25, 0.25], o: { l: 3, sock: false } },
    { p: 'parasol', at: [-10, 6.25, 2.5], o: { r: 1.75, skin: 'sign' } },

    // Lights from her bow to her masts, and down again.
    { p: 'digship_lights', at: [-7.75, 9.5, 3], o: { w: 17.5, a: 0, b: 15.5, back: -1.75, n: 9, sag: 1 } },
    { p: 'digship_lights', at: [7.25, 19.75, 1.25], o: { w: 12.75, a: 5.25, b: 0, back: 0.5, n: 6, sag: 0.75 } }, // prettier-ignore
    { p: 'digship_lights', at: [16.5, 10.5, 1.75], o: { w: 5.75, a: 9.25, b: 0, back: 1.75, n: 4, sag: 0.25 } }, // prettier-ignore

    // The way in, by a door somebody has put in her side.
    { p: 'block', at: [0, 0, -2], o: { w: 5.5, d: 5, h: 4 } },
    { p: 'awning', at: [0, 3.5, -4.5], o: { w: 5.5, out: 1.75, drop: 0.75, stripes: 7 } },
    { p: 'door', at: [0, 0.1, -4.5], o: { w: 2.5, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },
    // (Her wheel, on her rail over it.)
    { p: 'digship_wheel', at: [0, 6.5, -2.25], o: { r: 1.5, turns: true, skin: 'wall_alt' } },

    // The sea, as promised.
    {
      p: 'digship_waves',
      at: [11.75, 0.05, -4.25],
      o: { w: 17.5, h: 1.5, rows: 2, gap: 1 },
    },
    {
      p: 'digship_waves',
      at: [-11.75, 0.05, -4.25],
      o: { w: 17.5, h: 1.5, rows: 2, gap: 1 },
    },

    { p: 'digship_signpost', at: [4.25, 0.05, -18], o: { h: 4.5 } },
    { p: 'parasol', at: [17.5, 0.1, -13.5], o: { r: 2, skin: 'awning' } },
    { p: 'parasol', at: [11.5, 0.1, -14.5], o: { r: 1.75, skin: 'accent' } },
    { p: 'seat', at: [16.5, 0.1, -15], turn: 1, o: { skin: 'accent' } },
    { p: 'seat', at: [12.5, 0.1, -12], turn: 7, o: { skin: 'awning' } },
    { p: 'zoo_beachball', at: [20, 0.1, -11], o: { r: 1 } },
    { p: 'washing_line', at: [-14.5, 0.05, -10], o: { w: 9, h: 3, n: 5 } },
    { p: 'fac_giant_anchor', at: [-14.5, 0.05, -15.5], o: { s: 5, skin: 'metal' } },
    { p: 'civ_palm', at: [21, 0.05, -16.5], o: { h: 6.5, r: 2.5 } },
    { p: 'civ_palm', at: [-21, 0.05, -16.5], o: { h: 7, r: 2.75, lean: 1 } },
    { p: 'seat', at: [5.5, 0.1, -12], turn: 2, o: {} },
    tree(20.5, 16.5),
    tree(-20.5, 16.5),
    tree(10.5, 17),
    tree(-10.5, 17),
    tree(0, 17.5),
  ],
};
export default recipe;

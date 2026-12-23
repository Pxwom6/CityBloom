import type { Recipe, Use } from '../kit/recipe';

/** The clock and the running track: brick classrooms on the road, a clock tower over the door, a gym, and a track behind. */
const win = (
  at: [number, number, number],
  n: number,
  up: number,
  turn: 0 | 2 | 4 | 6 = 0,
  apart = 2.75,
): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.75, h: 2, frame: 'flat' },
  row: [n, apart],
  up: [up, 3.4],
});

const recipe: Recipe = {
  v: 1,
  id: 'highschool',
  name: 'Clock and running track',
  w: 40,
  d: 32,
  paint: {
    wall: 'redbrick',
    wall_alt: 'ivory',
    roof: 'verdigris',
    accent: 'verdigris',
    awning: 'blue',
    sign: 'sunflower',
    door: 'navy',
    shop_glass: 'snow',
    metal: 'gunmetal',
    asphalt: 'coral',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 32, of: 'grass' } },
    { p: 'ground', at: [-1.5, 0, -13.75], o: { w: 9, d: 4.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [14.75, 0, 3.75], o: { w: 10, d: 7, of: 'paving', layer: 1 } },

    // The classrooms: two brick wings either side of the clock.
    { p: 'block', at: [-3.25, 0, -6.5], o: { w: 28.5, d: 9, h: 10.5 } },
    { p: 'band', at: [-3.25, 3.3, -6.5], o: { w: 28.5, d: 9, h: 0.4, out: 0.2 } },
    { p: 'band', at: [-3.25, 0, -6.5], o: { w: 28.5, d: 9, style: 'plinth', h: 0.75, out: 0.2 } },
    {
      p: 'hip_roof',
      at: [-3.25, 10.5, -6.5],
      o: { w: 28.5, d: 9, rise: 3, eave: 0.6, courses: 2 },
    },

    // The clock tower.
    { p: 'block', at: [-1.5, 0, -10.5], o: { w: 5.5, d: 5.5, h: 17 } },
    { p: 'band', at: [-1.5, 16.5, -10.5], o: { w: 5.5, d: 5.5, style: 'cornice', h: 0.75, out: 0.45 } },
    { p: 'band', at: [-1.5, 11, -10.5], o: { w: 5.5, d: 5.5, style: 'line', h: 0.4, out: 0.2 } },
    { p: 'civ_clock', at: [-1.5, 14, -13.25], o: { r: 1.75, rim: 'sign', face: 'shop_glass' } },
    { p: 'civ_clock', at: [1.25, 14, -10.5], turn: 6, o: { r: 1.75, rim: 'sign', face: 'shop_glass' } },
    { p: 'civ_clock', at: [-4.25, 14, -10.5], turn: 2, o: { r: 1.75, rim: 'sign', face: 'shop_glass' } },
    { p: 'civ_clock', at: [-1.5, 14, -7.75], turn: 4, o: { r: 1.75, rim: 'sign', face: 'shop_glass' } },
    { p: 'civ_belfry', at: [-1.5, 17.2, -10.5], o: { w: 4, h: 2, rise: 4 } },
    { p: 'door', at: [-1.5, 0.5, -13.25], o: { w: 2.75, h: 3.25, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'stairs', at: [-1.5, 0, -13.25], o: { w: 4.5, n: 2, rise: 0.5 } },
    {
      p: 'window',
      at: [-1.5, 5.25, -13.25],
      o: { w: 2.5, h: 4.75, top: 'arch', frame: 'moulded', bars: 'grid' },
    },

    // Classroom windows, storey by storey.
    win([-10.9, 1.1, -11], 4, 3, 0, 3),
    win([6.1, 1.1, -11], 3, 3, 0, 3),
    win([-3.25, 1.1, -2], 9, 3, 4, 3),
    win([-17.5, 1.1, -6.5], 2, 3, 2, 3.5),

    // The gym: a round roof, high windows, and blue doors.
    { p: 'block', at: [14.5, 0, -6.5], o: { w: 9.5, d: 13, h: 6.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [14.5, 6.5, -6.5],
      o: { shape: 'arch', w: 9.5, d: 13, rise: 3, eave: 0.3, seams: 0, ends: 'wall_alt', thick: 0.35 },
    },
    { p: 'window', at: [14.5, 3.75, -13], o: { w: 1.75, h: 1.75, frame: 'flat' }, row: [3, 2.5] },
    { p: 'door', at: [14.5, 0.1, -13], o: { w: 2.5, h: 2.75, leaves: 2 } },
    { p: 'window', at: [19.25, 3.75, -6.5], turn: 6, o: { w: 1.75, h: 1.75, frame: 'flat' }, row: [4, 3] },
    { p: 'window', at: [14.5, 3.75, 0], turn: 4, o: { w: 1.75, h: 1.75, frame: 'flat' }, row: [3, 2.5] },

    // The track and its field, with goals.
    { p: 'civ_track', at: [-5.25, 0.05, 7.25], o: { w: 28, d: 15.5, lane: 3, lines: 2 } },
    { p: 'low_wall', at: [-5.25, 0.05, -0.75], o: { w: 14, h: 0.5, skin: 'wall_alt' } },
    { p: 'civ_goal', at: [3, 0.2, 7.25], turn: 2, o: { w: 4, h: 2 } },
    { p: 'civ_goal', at: [-13.5, 0.2, 7.25], turn: 6, o: { w: 4, h: 2 } },

    // In front.
    { p: 'civ_flag', at: [4.25, 0.05, -13.75], o: { h: 9, w: 2.5 } },
    { p: 'hedge', at: [-12, 0.05, -14.75], o: { w: 11, h: 0.75 } },
    { p: 'hedge', at: [7, 0.05, -14.75], o: { w: 6, h: 0.75 } },
    { p: 'tree_spot', at: [-17, 0, -13.25] },
    { p: 'tree_spot', at: [-8, 0, -13.25] },
    { p: 'tree_spot', at: [8, 0, -13.25] },
    { p: 'tree_spot', at: [18.25, 0, 3] },
    { p: 'tree_spot', at: [-18.5, 0, 14.5] },
  ],
};
export default recipe;

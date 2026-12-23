import type { Recipe } from '../kit/recipe';

/**
 * The digger works: a digger as tall as the hall reaches right across the yard, with a small one at its feet.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I203-4',
  name: 'Digger works',
  w: 32,
  d: 32,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'slate',
    roof: 'slate',
    accent: 'sunflower',
    awning: 'red',
    sign: 'yellow',
    door: 'marigold',
    metal: 'coal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'asphalt' } },
    { p: 'ground', at: [-8, 0, -8.5], o: { w: 14, d: 11, of: 'wood', layer: 1 } },

    { p: 'tech_digger', at: [6.75, 0, -7.5], o: { s: 12.5 } },
    { p: 'heap', at: [-10.5, 0, -8.5], o: { w: 7, d: 6, h: 2.25, skin: 'wood' } },
    { p: 'tech_digger', at: [-1.5, 0, -13.5], o: { s: 4 } },

    // The hall: three saw teeth over big doors.
    { p: 'block', at: [2, 0, 7.5], o: { w: 24, d: 13, h: 8 } },
    { p: 'band', at: [2, 0, 7.5], o: { w: 24, d: 13, style: 'plinth', h: 1.25, out: 0.2, skin: 'wall_alt' } },
    { p: 'saw_roof', at: [2, 8, 7.5], o: { w: 24, d: 13, teeth: 3, rise: 3, courses: 1 } },
    { p: 'roll_door', at: [2, 0.05, 1], o: { w: 5.5, h: 6, ribs: 6 }, row: [3, 7.5] },
    { p: 'window', at: [14, 2.25, 7.5], turn: 6, o: { w: 2.25, h: 3.5, bars: 'grid' }, row: [3, 3.75] },
    { p: 'roll_door', at: [8, 0.05, 14], turn: 4, o: { w: 5, h: 5, ribs: 5 } },
    { p: 'window', at: [-1.75, 2.25, 14], turn: 4, o: { w: 2.25, h: 3.5, bars: 'grid' }, row: [4, 3.75] },

    // The office at its end.
    { p: 'block', at: [-12.25, 0, 7.5], o: { w: 5, d: 11, h: 13, skin: 'wall_alt' } },
    { p: 'parapet', at: [-12.25, 13, 7.5], o: { w: 5, d: 11, h: 0.75, skin: 'wall_alt' } },
    { p: 'ribbon', at: [-12.25, 4, 2], o: { w: 3.75, h: 2, runs: 2, frame: 'deep' }, up: [3, 3] },
    { p: 'door', at: [-12.25, 0.05, 2], o: { w: 2, h: 2.75, leaves: 2 } },
    {
      p: 'window',
      at: [-14.75, 1, 7.5],
      turn: 2,
      o: { w: 2.25, h: 2, frame: 'deep' },
      row: [3, 3.25],
      up: [4, 3],
    },
    { p: 'window', at: [-12.25, 4, 13], turn: 4, o: { w: 2.25, h: 2, frame: 'deep' }, up: [3, 3] },
    {
      p: 'smoke_stack',
      at: [-8, 0, 12.5],
      o: { r: 1.25, h: 23, base: 3, bands: 3, skin: 'trim', band: 'accent' },
    },
  ],
};
export default recipe;

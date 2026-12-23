import type { Recipe } from '../kit/recipe';

/**
 * The envelope works: its roof is folded like the back of an envelope and shut with a seal, airmail stripes run
 * round its walls, and its windows are lines of an address under a stamp.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I211-2',
  name: 'Envelope works',
  w: 24,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'poppy',
    awning: 'periwinkle',
    sign: 'yellow',
    door: 'blue',
    metal: 'blue',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'block', at: [0, 0, -0.75], o: { w: 21, d: 17.5, h: 7 } },
    {
      p: 'band',
      at: [0, 0, -0.75],
      o: { w: 21, d: 17.5, style: 'plinth', h: 0.75, out: 0.15, skin: 'trim' },
    },
    { p: 'tech_airmail_band', at: [0, 6, -9.5], o: { w: 21.3, h: 1, n: 16 } },
    { p: 'tech_airmail_band', at: [0, 6, 8], turn: 4, o: { w: 21.3, h: 1, n: 16 } },
    { p: 'tech_airmail_band', at: [10.5, 6, -0.75], turn: 6, o: { w: 17.5, h: 1, n: 14 } },
    { p: 'tech_airmail_band', at: [-10.5, 6, -0.75], turn: 2, o: { w: 17.5, h: 1, n: 14 } },
    {
      p: 'tech_envelope_roof',
      at: [0, 7, -0.75],
      turn: 4,
      o: { w: 21, d: 17.5, rise: 3.5, eave: 0.5, seal: 2.25, skin: 'wall_alt', flap: 'wall' },
    },

    // The front: an address of three lines, and its stamp.
    { p: 'window', at: [5.5, 3.75, -9.5], o: { w: 2.5, h: 1.5, frame: 'deep' }, row: [3, 2.9] },
    { p: 'door', at: [8.4, 0.05, -9.5], o: { w: 1.75, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'window', at: [4.05, 1.25, -9.5], o: { w: 2.5, h: 1.5, frame: 'deep' }, row: [2, 2.9] },
    { p: 'roll_door', at: [-2.5, 0.05, -9.5], o: { w: 4.25, h: 4.25, ribs: 5 } },
    { p: 'panel', at: [-7.5, 1.75, -9.5], o: { w: 3.25, h: 3.75, out: 0.2, skin: 'trim' } },
    { p: 'panel', at: [-7.5, 2.1, -9.7], o: { w: 2.5, h: 3, out: 0.1, skin: 'metal' } },
    { p: 'civ_badge', at: [-7.5, 3.6, -9.8], o: { shape: 'star', s: 1.9, skin: 'trim' } },

    { p: 'window', at: [10.5, 1.5, -0.75], turn: 6, o: { w: 2.75, h: 2.5, frame: 'deep' }, row: [4, 4] },
    { p: 'window', at: [-10.5, 1.5, -0.75], turn: 2, o: { w: 2.75, h: 2.5, frame: 'deep' }, row: [4, 4] },
    { p: 'dock', at: [3.5, 0, 8], turn: 4, o: { w: 12, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [3.5, 1, 8], turn: 4, o: { w: 2.75, h: 3, ribs: 4 }, row: [3, 3.75] },
    { p: 'window', at: [-6.5, 1.5, 8], turn: 4, o: { w: 2.75, h: 2.5, frame: 'deep' } },

    // The other side of the envelope: a stamp, its postmark, and who it is for.
    { p: 'again_address', at: [0, 7.35, -0.75], turn: 4, o: { w: 22, d: 18.5, rise: 3.75, ink: 'metal' } },
    // Letters by the sack.
    { p: 'crates', at: [-8.5, 0, 10], o: { n: 4, size: 1 } },
    { p: 'hedge', at: [5.5, 0, -11.2], o: { w: 7, d: 0.9, h: 0.75 } },
  ],
};
export default recipe;

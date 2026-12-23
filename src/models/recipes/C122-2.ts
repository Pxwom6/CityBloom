import type { Recipe } from '../kit/recipe';

/** The strongbox bank: a treasure chest of white stone with a round lid, gold straps, and a keyhole to walk in by. */
const recipe: Recipe = {
  v: 1,
  id: 'C122-2',
  name: 'Strongbox bank',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    roof: 'pine',
    accent: 'pine',
    awning: 'green',
    sign: 'yellow',
    door: 'pine',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'band', at: [0, 0, 0], o: { w: 14, d: 12, style: 'plinth', h: 0.75, out: 0.3, skin: 'accent' } },
    { p: 'block', at: [0, 0, 0], o: { w: 14, d: 12, h: 9.75 } },
    { p: 'hs_rim', at: [0, 9.1, 0], o: { w: 14, d: 12, h: 0.75, out: 0.35, sunk: 0.1, skin: 'metal' } },
    { p: 'hs_chest_lid', at: [0, 9.75, 0], o: { w: 14, d: 12, h: 5, straps: 4, strap: 0.75 } },

    // The straps run on down the front and the back.
    {
      p: 'pier',
      at: [0, 0.75, -6],
      o: { w: 0.75, h: 8.5, out: 0.2, top: 'between', skin: 'metal' },
      row: [2, 12.2],
    },
    {
      p: 'pier',
      at: [0, 0.75, -6],
      o: { w: 0.75, h: 8.5, out: 0.2, top: 'between', skin: 'metal' },
      row: [2, 4.0667],
    },
    {
      p: 'pier',
      at: [0, 0.75, 6],
      turn: 4,
      o: { w: 0.75, h: 8.5, out: 0.2, top: 'between', skin: 'metal' },
      row: [2, 12.2],
    },

    // The lock, and the windows between the straps.
    { p: 'hs_keyhole_door', at: [0, 0, -6.2], o: { w: 4.75, h: 7, out: 0.4 } },
    { p: 'stairs', at: [0, 0, -6.6], o: { w: 5, n: 2, rise: 0.25 } },
    { p: 'window', at: [0, 1.5, -6], o: { w: 2, h: 3, top: 'round', frame: 'moulded' }, row: [2, 8.1] },
    { p: 'window', at: [0, 5.75, -6], o: { w: 2, h: 2.25, frame: 'moulded' }, row: [2, 8.1] },
    { p: 'topiary', at: [0, 0, -7.2], o: { shape: 'cone', r: 0.5, h: 2 }, row: [2, 7] },

    // The sides and the back.
    {
      p: 'window',
      at: [7, 1.5, 0],
      turn: 6,
      o: { w: 2, h: 3, top: 'arch', frame: 'moulded' },
      row: [3, 3.5],
    },
    {
      p: 'window',
      at: [-7, 1.5, 0],
      turn: 2,
      o: { w: 2, h: 3, top: 'arch', frame: 'moulded' },
      row: [3, 3.5],
    },
    { p: 'window', at: [7, 5.75, 0], turn: 6, o: { w: 2, h: 2, frame: 'flat' }, row: [3, 3.5] },
    { p: 'window', at: [-7, 5.75, 0], turn: 2, o: { w: 2, h: 2, frame: 'flat' }, row: [3, 3.5] },
    { p: 'round_window', at: [7, 11.75, 0], turn: 6, o: { r: 1.25 } },
    { p: 'round_window', at: [-7, 11.75, 0], turn: 2, o: { r: 1.25 } },
    { p: 'window', at: [0, 5.75, 6], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [3, 3.5] },
    { p: 'door', at: [0, 0.1, 6], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },
    { p: 'window', at: [0, 1.5, 6], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [2, 7] },
  ],
};
export default recipe;

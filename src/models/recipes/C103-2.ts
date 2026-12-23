import type { Recipe } from '../kit/recipe';

/** The rising-sun store: a front that climbs in steps to half a sun, coming up over the roof in the colours of its sign. */
const recipe: Recipe = {
  v: 1,
  id: 'C103-2',
  name: 'Rising-sun store',
  w: 16,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    accent: 'marigold',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // One long shop window under one long canopy.
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 14.25, h: 3.25, panes: 4, door: 'middle', skin: 'accent' },
    },
    { p: 'canopy', at: [0, 3.6, -6.25], o: { w: 15, out: 1.5, h: 0.6, skin: 'awning' } },

    // The steps: 15.5 m, 17.5 m and 19.5 m.
    { p: 'block', at: [0, 4.25, 0], o: { w: 15, d: 12.5, h: 11.25, top: 'paving' } },
    { p: 'hs_rim', at: [0, 15.1, 0], o: { w: 15, d: 12.5, h: 0.9, out: 0.15, style: 'plain' } },
    { p: 'block', at: [0, 4.25, -1.75], o: { w: 10.5, d: 9.5, h: 13.25, top: 'paving' } },
    { p: 'hs_front_ledge', at: [0, 17.5, -6.5], o: { w: 10.75, h: 0.3, out: 0.15, style: 'line' } },
    { p: 'block', at: [0, 4.25, -2.75], o: { w: 7.5, d: 8, h: 15.25, top: 'paving' } },
    { p: 'hs_front_ledge', at: [0, 19.5, -6.75], o: { w: 7.75, h: 0.3, out: 0.15, style: 'line' } },
    {
      p: 'hs_sun_crest',
      at: [0, 19.5, -6.4],
      o: { r: 3.75, rays: 9, first: 'sign', second: 'awning', core: 'trim' },
    },

    // Tall strips of glass in the middle, windows either side.
    {
      p: 'hs_grand_window',
      at: [0, 5.25, -6.75],
      o: {
        w: 1.75,
        h: 12.75,
        storeys: 4,
        across: 1,
        top: 'square',
        wide: 0.25,
        out: 0.4,
        band: 0.9,
        floors: 'accent',
      },
      row: [3, 2.2],
    },
    { p: 'window', at: [0, 5.25, -6.25], o: { w: 1.75, h: 2, bars: 'cross' }, row: [2, 12.6], up: [3, 3.4] },

    // The sides and the back.
    {
      p: 'window',
      at: [7.5, 5.25, 0],
      turn: 6,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3.4],
    },
    {
      p: 'window',
      at: [-7.5, 5.25, 0],
      turn: 2,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3.4],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 5.25, 6.25],
      turn: 4,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 4.5],
      up: [3, 3.4],
    },
    { p: 'roll_door', at: [3.5, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-3, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'air_unit', at: [4.5, 15.55, 4], o: { w: 2, d: 1.5 } },
    { p: 'air_unit', at: [-4.5, 15.55, 4], o: { w: 2, d: 1.5 } },
  ],
};
export default recipe;

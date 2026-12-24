import type { Recipe, Use } from '../../kit/recipe';

/** The pilot's-head tower: the control tower is a pilot in goggles, his scarf in the wind, watching the road and the sky. */
const hangar = (x: number): Use[] => [
  { p: 'war_hangar', at: [x, 0.05, -23.75], turn: 4, o: { w: 28, d: 24, h: 11 } },
  // Its back, which is what the road sees.
  { p: 'door', at: [x, 0.1, -35.8], o: { w: 2.5, h: 3, leaves: 2, top: 'arch' } },
  {
    p: 'civ_badge',
    at: [x, 7, -35.8],
    o: { shape: 'star', s: 3.5, back: 'disc', out: 0.35, skin: 'sign', under: 'awning' },
  },
  { p: 'window', at: [x + 6.5, 1.75, -35.8], o: { w: 1.75, h: 2, frame: 'flat' }, row: [2, 3.25] },
  { p: 'window', at: [x - 6.5, 1.75, -35.8], o: { w: 1.75, h: 2, frame: 'flat' }, row: [2, 3.25] },
];
const recipe: Recipe = {
  v: 1,
  id: 'airfield',
  name: 'Pilot’s-head tower',
  w: 200,
  d: 80,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'steel',
    metal: 'gunmetal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -20], o: { w: 40, d: 40, of: 'grass' }, row: [5, 40] },
    { p: 'ground', at: [0, 0, 20], o: { w: 40, d: 40, of: 'grass' }, row: [5, 40] },
    { p: 'ground', at: [0, 0, 2.5], o: { w: 40, d: 23, of: 'paving', layer: 1 }, row: [5, 40] },
    { p: 'war_runway', at: [0, 0.05, 31], o: { l: 199, d: 14, dashes: 10 } },
    { p: 'war_runway', at: [0, 0.05, 18.5], o: { l: 184, d: 9, kind: 'taxiway', line: 'sign' } },
    // (On the paving, not in it.)
    { p: 'war_pad', at: [60, 0.1, 2], o: { r: 7 }, row: [3, 22] },

    // The tower, and the crew's house at its foot.
    { p: 'war_mast', at: [-91, 0.05, -25], o: { r: 5.5, top: 4.5, h: 13, stripes: 5, sides: 12 } },
    { p: 'war_pilot', at: [-91, 13.3, -25], turn: 7, o: { r: 6.5 } },
    { p: 'door', at: [-91, 0.1, -30.35], o: { w: 1.75, h: 2.75, top: 'arch' } },
    ...hangar(20),
    ...hangar(50.5),
    ...hangar(81),

    // Where the sky fortress ties up: nothing here is taller than a man but the posts at its corners.
    {
      p: 'civ_badge',
      at: [-41, 0.1, -25],
      o: { shape: 'star', s: 22, lies: true, back: 'disc', out: 0.1, skin: 'sign', under: 'accent' },
    },
    { p: 'war_bags', at: [-41, 0.05, -38.25], o: { w: 16, rows: 2 }, row: [2, 40] },
    { p: 'war_windsock', at: [1.25, 0.05, -36.5], o: { h: 11, l: 5 } },
    { p: 'civ_flag', at: [-41, 0.05, -38], o: { h: 7, w: 3 } },
    { p: 'war_sentry', at: [-37.5, 0.05, -37.75], o: { w: 2, h: 4 } },
    { p: 'war_sentry', at: [-44.5, 0.05, -37.75], o: { w: 2, h: 4 } },
    { p: 'tank', at: [97, 0.05, -14], o: { r: 2, h: 5, lid: 'dome', skin: 'trim', hoop: 'awning' } },
    { p: 'tank', at: [97, 0.05, -20], o: { r: 2, h: 5, lid: 'dome', skin: 'trim', hoop: 'awning' } },
    { p: 'tree_spot', at: [-97, 0, -36] },
    { p: 'tree_spot', at: [-84, 0, -36.5] },
    { p: 'tree_spot', at: [35, 0, -37] },
    { p: 'tree_spot', at: [66, 0, -37] },
  ],
};
export default recipe;

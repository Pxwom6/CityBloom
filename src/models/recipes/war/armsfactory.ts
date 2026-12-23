import type { Recipe, Use } from '../../kit/recipe';

/** The wind-up works: a works that is wound up with a great brass key, toy tanks coming out of it on belts. */
const side = (s: 1 | -1): Use => ({
  p: 'window',
  at: [s * 16 + 2, 1.75, 4.5],
  turn: s > 0 ? 6 : 2,
  o: { w: 2, h: 4, frame: 'flat', top: 'arch', bars: 'grid' },
  row: [4, 4.25],
});
const line = (x: number, first: string, second: string): Use[] => [
  { p: 'roll_door', at: [x, 1.25, -4.5], o: { w: 5, h: 4.5, ribs: 3, role: 'metal' } },
  { p: 'canopy', at: [x, 6, -4.5], o: { w: 6, out: 1.5, h: 0.4, skin: 'awning' } },
  { p: 'war_belt', at: [x, 0.05, -10.5], o: { w: 3.5, l: 13, h: 1.25 } },
  { p: 'war_tank', at: [x, 1.3, -8], o: { l: 5, skin: first, top: first } },
  { p: 'war_tank', at: [x, 1.3, -14], o: { l: 5, skin: second, top: second } },
];
const recipe: Recipe = {
  v: 1,
  id: 'armsfactory',
  name: 'Wind-up works',
  w: 48,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    roof: 'olive',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'paving' } },
    { p: 'ground', at: [2, 0, -12.5], o: { w: 32, d: 15, of: 'asphalt', layer: 1 } },
    { p: 'block', at: [2, 0, 4.5], o: { w: 32, d: 18, h: 8 } },
    { p: 'band', at: [2, 0, 4.5], o: { w: 32, d: 18, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    { p: 'band', at: [2, 7.4, 4.5], o: { w: 32, d: 18, style: 'cornice', h: 0.6, out: 0.35 } },
    { p: 'saw_roof', at: [2, 8, 4.5], o: { w: 32, d: 18, teeth: 4, rise: 3, boards: 'trim' } },
    // The winder, on a tower of its own in the middle of the front.
    { p: 'block', at: [2, 0, -5], o: { w: 8, d: 4, h: 12 } },
    { p: 'band', at: [2, 11.4, -5], o: { w: 8, d: 4, style: 'cornice', h: 0.6, out: 0.35 } },
    { p: 'war_key', at: [2, 12, -5], o: { r: 4, h: 2.75 } },
    {
      p: 'civ_badge',
      at: [2, 8.75, -7],
      o: { shape: 'star', s: 3, back: 'disc', out: 0.35, skin: 'sign', under: 'awning' },
    },
    { p: 'door', at: [2, 0.1, -7], o: { w: 2.5, h: 3, leaves: 2, top: 'arch', glass: 'over' } },
    ...line(11.5, 'awning', 'accent'),
    ...line(-7.5, 'sign', 'door'),
    side(1),
    side(-1),
    {
      p: 'window',
      at: [2, 1.75, 13.5],
      turn: 4,
      o: { w: 2, h: 4, frame: 'flat', top: 'arch', bars: 'grid' },
      row: [6, 5],
    },
    {
      p: 'smoke_stack',
      at: [-19.5, 0, 8],
      o: { r: 1.5, h: 22, base: 3, bands: 3, skin: 'trim', band: 'awning' },
    },
    {
      p: 'smoke_stack',
      at: [-19.5, 0, 2],
      o: { r: 1.5, h: 18, base: 3, bands: 3, skin: 'trim', band: 'awning' },
    },
    { p: 'crates', at: [-19.5, 0.05, -6], o: { n: 6, size: 1.5 } },
    { p: 'civ_flag', at: [21.75, 0.05, -17.5], o: { h: 9, w: 3 } },
    { p: 'war_sentry', at: [-22, 0.05, -18] },
    { p: 'tree_spot', at: [21, 0, 17] },
    { p: 'tree_spot', at: [-20.5, 0, 17] },
  ],
};
export default recipe;

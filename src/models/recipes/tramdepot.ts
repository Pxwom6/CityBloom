import type { Recipe, Use } from '../kit/recipe';

/** The roundhouse: five brick sheds in a ring about a turntable, a tram turning on it and another nosing out. */
const Z = -4.8;
const DOORS = ['door', 'sign', 'awning', 'sign', 'door'];
/** Down a spoke of the ring, eighths of a turn from straight back: where, and which way it looks. */
const down = (e: number, r: number): { at: [number, number, number]; turn: number } => {
  const k = e % 2 ? Math.SQRT1_2 : 1;
  const snap = (v: number) => Math.round(v * 20) / 20;
  const [x, z] = [e === 0 ? 0 : Math.sign(e) * k * r, e === 0 ? r : Math.abs(e) === 1 ? k * r : 0];
  return { at: [snap(x), 0, snap(Z + z)], turn: (e + 8) % 8 };
};
const sheds = [-2, -1, 0, 1, 2].flatMap((e, i): Use[] => {
  const door = down(e, 9);
  const back = down(e, 19.25);
  const rails = down(e, 8);
  return [
    {
      p: 'move_arch_door',
      at: [door.at[0], 0.05, door.at[2]],
      turn: door.turn,
      o: { w: 4.5, h: 5.5, skin: DOORS[i]! },
    },
    {
      p: 'fac_rail_track',
      at: [rails.at[0], 0.05, rails.at[2]],
      turn: rails.turn,
      o: { l: 2, w: 1.75, n: 2 },
    },
    {
      p: 'window',
      at: [back.at[0], 2, back.at[2]],
      turn: (back.turn + 4) % 8,
      o: { w: 2.25, h: 3, top: 'arch', frame: 'flat', bars: 'cross' },
      ...(e % 2 ? {} : { row: [2, 6] as [number, number] }),
    },
  ];
});

const recipe: Recipe = {
  v: 1,
  id: 'tramdepot',
  name: 'Tram roundhouse',
  w: 44,
  d: 30,
  paint: {
    wall: 'redbrick',
    wall_alt: 'ivory',
    roof: 'verdigris',
    accent: 'leaf',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 44, d: 30, of: 'paving' } },
    {
      p: 'move_roundhouse',
      at: [0, 0, Z],
      o: { r: 19.25, inner: 9, n: 5, h: 6.75, rise: 2.75, edge: 'trim' },
    },
    ...sheds,
    { p: 'move_turntable', at: [0, 0.05, Z], o: { r: 7, w: 3.75, turn: 1 } },
    { p: 'move_tram', at: [0, 0.45, Z], turn: 1, o: { l: 10.5, w: 2.75, h: 3.75 } },
    { p: 'fac_rail_track', at: [0, 0.05, -13.25], o: { l: 3.25, w: 1.75, n: 3 } },
    // A tram putting its nose out, a clock over the middle door, and a lamp room on the roof.
    { p: 'move_tram', at: [-6.4, 0.2, 1.6], turn: 7, o: { l: 5, w: 2.75, h: 3.75 } },
    { p: 'civ_clock', at: [0, 7.5, 4.2], o: { r: 1, out: 0.25 } },
    {
      p: 'lantern',
      at: [0, 9.25, 9.5],
      o: { r: 1.25, h: 1.75, out: 0.5, rise: 1.75, sides: 8, hat: 'roof' },
    },
    { p: 'civ_flag', at: [0, 12.75, 9.5], o: { h: 5, w: 2.25 } },
    { p: 'ground', at: [0, 0, -11.75], o: { w: 7, d: 6.5, layer: 1 }, row: [2, 37] },
    { p: 'tree_spot', at: [0, 0.05, -12], row: [2, 39] },
    { p: 'hedge', at: [0, 0.05, -14], o: { w: 7, h: 1 }, row: [2, 36] },
    { p: 'tree_spot', at: [0, 0.05, 12.5], row: [2, 40] },
  ],
};
export default recipe;

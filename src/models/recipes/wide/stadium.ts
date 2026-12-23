import type { Recipe, Use } from '../../kit/recipe';

/** The crown stadium: a gold crown of points and jewels round a bowl of seats like spilt confetti. */
const gate = (x: number): Use[] => [
  { p: 'block', at: [x, 0, -43.5], o: { w: 8, d: 6, h: 6.5 } },
  { p: 'gable_roof', at: [x, 6.5, -43.5], o: { w: 8, d: 6, rise: 3, courses: 0 } },
  { p: 'move_arch_door', at: [x, 0.1, -46.5], o: { w: 4, h: 5, skin: 'door' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'stadium',
  name: 'Crown stadium',
  w: 120,
  d: 96,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'plum',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 120, d: 96, of: 'paving' } },
    { p: 'move_crown_bowl', at: [0, 0, 0], o: { l: 116.5, points: 24, h: 7, d: 'trim' } },
    { p: 'move_pitch', at: [0, 0, 0], o: { w: 64, d: 42, n: 8 } },
    { p: 'civ_goal', at: [29.5, 0.2, 0], turn: 2, o: { w: 8, h: 2.5 } },
    { p: 'civ_goal', at: [-29.5, 0.2, 0], turn: 6, o: { w: 8, h: 2.5 } },
    ...gate(-30),
    ...gate(-10),
    ...gate(10),
    ...gate(30),
    { p: 'move_floodlight', at: [-52, 0, -40], turn: 5, o: { h: 33 } },
    { p: 'move_floodlight', at: [52, 0, -40], turn: 3, o: { h: 33 } },
    { p: 'move_floodlight', at: [-52, 0, 40], turn: 7, o: { h: 33 } },
    { p: 'move_floodlight', at: [52, 0, 40], turn: 1, o: { h: 33 } },
    { p: 'civ_flag', at: [0, 0.1, -46.5], o: { h: 14, w: 4.5 }, row: [2, 86] },
    { p: 'tree_spot', at: [-52, 0.1, -45] },
    { p: 'tree_spot', at: [52, 0.1, -45] },
    { p: 'tree_spot', at: [0, 0.1, 45], row: [2, 90] },
  ],
};
export default recipe;

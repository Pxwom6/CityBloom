import type { Recipe } from '../kit/recipe';

/** The ice-cream kiosk: a waffle tub with a great swirl of soft ice cream on it, another flavour on every copy. */
const recipe: Recipe = {
  v: 1,
  id: 'C001-2',
  name: 'Ice-cream kiosk',
  w: 8,
  d: 8,
  paint: {
    wall: 'blush',
    wall_alt: 'blush',
    awning: 'red',
    sign: 'yellow',
    accent: 'crust',
    door: 'teal',
    wood: 'waffle',
    metal: 'cocoa',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'again_soft_serve', at: [0, 0, 0.75], o: { r: 2.75, h: 3, swirl: 4 } },

    // The hatch in front, its counter and its awning; the way in behind.
    { p: 'block', at: [0, 0, -1.6], o: { w: 3.75, d: 1.5, h: 2.9, skin: 'trim' } },
    {
      p: 'top_light_front',
      at: [0, 0.7, -2.35],
      o: { w: 3.25, h: 1.9, panes: 2, door: 'none', skin: 'trim', base: 0 },
    },
    { p: 'panel', at: [0, 0.05, -2.35], o: { w: 3.75, h: 0.75, out: 0.35, skin: 'accent' } },
    { p: 'awning', at: [0, 3, -2.35], o: { w: 4, out: 1.25, drop: 0.5, stripes: 5, edge: 0.25 } },
    { p: 'block', at: [0, 0, 3], o: { w: 2, d: 1, h: 2.6, skin: 'trim' } },
    { p: 'door', at: [0, 0.05, 3.5], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;

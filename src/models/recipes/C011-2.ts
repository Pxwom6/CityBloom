import type { Recipe } from '../kit/recipe';

/** The corner café: the whole café is a cup on its saucer, with a heart in its milk for whoever looks down. */
const recipe: Recipe = {
  v: 1,
  id: 'C011-2',
  name: 'Corner café',
  w: 8,
  d: 8,
  paint: {
    wall: 'pistachio',
    awning: 'red',
    sign: 'yellow',
    accent: 'tomato',
    door: 'teal',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'again_latte_cup', at: [-0.4, 0, 0.35], o: { r: 2.85, h: 5, band: 'trim' } },
    { p: 'parasol', at: [2.9, 0, -2.9], o: { r: 0.9, skin: 'awning' } },
  ],
};
export default recipe;

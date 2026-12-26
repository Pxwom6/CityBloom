import type { Colour } from '../kit/colours';
import type { Role } from '../roles';

/**
 * What the whole park wears, so that one ride belongs with the next: red, sunflower, sky blue, pink and teal on white,
 * and lamps the colour of butter. Only roles the game never repaints. (`wood` is the people's skin too.)
 */
export const FAIR: Partial<Record<Role, Colour>> = {
  trim: 'snow',
  awning: 'poppy',
  sign: 'sunflower',
  door: 'blue',
  accent: 'teal',
  frame: 'flamingo',
  metal: 'walnut',
  wood: 'larch',
  light: 'yellow',
  shop_glass: 'sunflower',
  paving: 'sand',
};

/** The rooms of a kind of building: `src/models/recipes/inside/homes/`, whatever is in it. */
import { gather } from '../inside/gather';

export const rooms = gather(import.meta.glob('../models/recipes/inside/homes/*.ts', { eager: true }));

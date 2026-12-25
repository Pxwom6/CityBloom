/** The rooms of a kind of building: `src/models/recipes/inside/works/`, whatever is in it. */
import { gather } from '../inside/gather';

export const rooms = gather(import.meta.glob('../models/recipes/inside/works/*.ts', { eager: true }));

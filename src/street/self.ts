import type { Look } from '../look/look';
import type { CarModel } from './toys';

/**
 * Who the player is down in the street, in plain numbers and words: written by one place (`street.ts`), read by
 * whatever wants to know (their picture, jobs, friends). Metres, seconds and radians, in the city's own coordinates.
 */
export interface StreetSelf {
  x: number;
  y: number;
  z: number;
  /** (cos, sin) of it is (x, z), as everything on the roads has it. */
  heading: number;
  /** Metres a second along the way they go; at the wheel, backwards is less than nothing. */
  speed: number;
  doing: 'stand' | 'walk' | 'run' | 'jump' | 'wave' | 'drive' | 'inside' | 'sit';
  /** What they are driving, and its colour (#rrggbb). */
  car: { model: CarModel; colour: string } | null;
  /** What they have on, the colour one remembers them by, and their own (#rrggbb). */
  look: Look;
  colours: { cap: string; shirt: string };
  /** The street they are on, if it has a name. */
  street: string | null;
}

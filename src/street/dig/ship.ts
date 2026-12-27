import type { FindDoing } from './find';
import { Hauling } from './shipHaul';
import { ShipPlay } from './shipPlay';

/** The pirate ship, from down there: ropes to haul on, and a cannon full of socks. */
export const ship: FindDoing = {
  free: (street, effects, view) => new Hauling(street, effects, view),
  play: (street, effects) => new ShipPlay(street, effects),
};

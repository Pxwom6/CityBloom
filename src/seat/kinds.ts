import type { ParkThing } from '../sim/park/plan';
import { CoasterRide, TrainCarrier } from './coaster';
import type { Carrier, Ridden } from './ridden';

/** Every kind of ride there is a seat on: as the player in it has it, and as anybody else sees it. */
export const riddenOf = (t: ParkThing): Ridden | null => (t.kind === 'coaster' ? new CoasterRide(t) : null);
export const carrierOf = (t: ParkThing): Carrier | null =>
  t.kind === 'coaster' ? new TrainCarrier(t) : null;

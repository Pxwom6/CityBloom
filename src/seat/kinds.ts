import type { ParkPicture } from '../render/parkPicture';
import type { ParkThing } from '../sim/park/plan';
import { CoasterRide, TrainCarrier } from './coaster';
import type { Carrier, Ridden } from './ridden';
import { WheelCarrier, WheelRide } from './rides/wheel';

/** Has a ride's model been made yet? (A coaster's train needs none.) */
const ready = (t: ParkThing, picture: ParkPicture | null): picture is ParkPicture =>
  !!picture?.models.get(t)?.turns;

/**
 * Every kind of ride there is a seat on: as the player in it has it (`town`: where most of the city is, as the ride
 * stands), and as anybody else sees it. Null: nobody can sit in it, or its model isn't there yet.
 */
export function riddenOf(
  t: ParkThing,
  picture: ParkPicture | null,
  town: { x: number; z: number } | null,
): Ridden | null {
  if (t.kind === 'coaster') return new CoasterRide(t);
  if (t.kind === 'wheel' && ready(t, picture)) return new WheelRide(t, picture, town);
  return null;
}

export function carrierOf(t: ParkThing, picture: ParkPicture | null): Carrier | null {
  if (t.kind === 'coaster') return new TrainCarrier(t);
  if (t.kind === 'wheel' && ready(t, picture)) return new WheelCarrier(t, picture);
  return null;
}

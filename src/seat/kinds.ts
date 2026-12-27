import type { ParkPicture } from '../render/parkPicture';
import type { ParkThing } from '../sim/park/plan';
import { CoasterRide, TrainCarrier } from './coaster';
import type { Carrier, Ridden } from './ridden';
import { CarouselCarrier, CarouselRide } from './rides/carousel';
import { DodgemsCarrier, DodgemsRide } from './rides/dodgems';
import { HauntedCarrier, HauntedRide } from './rides/haunted';
import { HelterCarrier, HelterRide } from './rides/helter';
import { ShipCarrier, ShipRide } from './rides/ship';
import { TeacupsCarrier, TeacupsRide } from './rides/teacups';
import { TowerCarrier, TowerRide } from './rides/tower';
import { WheelCarrier, WheelRide } from './rides/wheel';

/** Has a ride's model been made yet? (A coaster's train needs none.) */
const ready = (t: ParkThing, picture: ParkPicture | null): picture is ParkPicture =>
  !!picture?.models.get(t)?.turns;

/** Where most of the city is, as the ride stands (m); null: there is none yet. */
type Town = { x: number; z: number } | null;

/**
 * Every kind of ride there is a seat on: as the player in it has it, and as anybody else sees it. Null: nobody can sit in
 * it, or its model isn't there yet.
 */
export function riddenOf(t: ParkThing, picture: ParkPicture | null, town: Town): Ridden | null {
  if (t.kind === 'coaster') return new CoasterRide(t);
  if (!ready(t, picture)) return null;
  if (t.kind === 'wheel') return new WheelRide(t, picture, town);
  if (t.kind === 'tower') return new TowerRide(t, picture, town);
  if (t.kind === 'ship') return new ShipRide(t, picture, town);
  if (t.kind === 'carousel') return new CarouselRide(t, picture);
  if (t.kind === 'teacups') return new TeacupsRide(t, picture);
  if (t.kind === 'haunted') return new HauntedRide(t, picture);
  if (t.kind === 'slide') return new HelterRide(t, picture);
  if (t.kind === 'dodgems') return new DodgemsRide(t, picture);
  return null;
}

export function carrierOf(t: ParkThing, picture: ParkPicture | null, town: Town): Carrier | null {
  if (t.kind === 'coaster') return new TrainCarrier(t);
  if (!ready(t, picture)) return null;
  if (t.kind === 'wheel') return new WheelCarrier(t, picture, town);
  if (t.kind === 'tower') return new TowerCarrier(t, picture, town);
  if (t.kind === 'ship') return new ShipCarrier(t, picture, town);
  if (t.kind === 'carousel') return new CarouselCarrier(t, picture);
  if (t.kind === 'teacups') return new TeacupsCarrier(t, picture);
  if (t.kind === 'haunted') return new HauntedCarrier(t, picture);
  if (t.kind === 'slide') return new HelterCarrier(t, picture);
  if (t.kind === 'dodgems') return new DodgemsCarrier(t, picture);
  return null;
}

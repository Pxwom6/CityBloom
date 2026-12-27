import type { Camera, Group } from 'three';
import type { Quality } from '../../client/settings';
import type { Solid } from '../../street/solid';
import type { ClientWorld } from '../../client/world';
import type { ModelBuilder } from '../assets/builder';
import type { Seat } from './hole';

/**
 * What a find is to the dig that shows it (docs/plans/the-dig.md): one of these a find, in a file of its own, listed in
 * `finds.ts`. The pit, the lamps, the diggers and the flag are the dig's (`show.ts`). All of it in the lot's own metres:
 * x along the road, z away from it (the road is at −z), y up from the lawn, 0, 0 the lot's middle; a find stands on
 * `DEEPEST` from the first state on, and shows as the earth over it goes.
 */

/** Something of it to walk round. */
export interface FindPost {
  x: number;
  z: number;
  r: number;
  y0: number;
  y1: number;
}

/** What stands in one pit, in one of its states. */
export interface FindShow {
  readonly state: number;
  /** Everything that is drawn of it: put on the lot by the dig. */
  readonly group: Group;
  /** As many triangles as are drawn now. */
  readonly triangles: number;
  /** Told once of the city it lies under, and where in it: before it is drawn for the first time. */
  look?(world: ClientWorld, at: Seat): void;
  /** The pieces that are free (a bit each): those that weren't come free now. */
  set(free: number): void;
  /** Every frame, seconds since the last. */
  update(dt: number, camera: Camera): void;
  /** The lamps over it are on, 0 to 1: brighter than the night. */
  lit(on: number): void;
  /** Somebody is down there, at that place; null: nobody is, and the map's camera looks. */
  lookFrom(at: { x: number; z: number } | null): void;
  /** What one walks round, and whether that has changed since it was last asked. */
  posts(): readonly FindPost[];
  shifted: boolean;
  /** What one walks on and into, its zero on `DEEPEST`: another object whenever it changes. */
  readonly solid?: Solid | null;
  /** Where its things stand (tests and pictures). */
  places(): readonly { x: number; z: number; yaw: number }[];
  dispose(): void;
}

export interface Dug {
  x: number;
  z: number;
  size: number;
  side?: 1 | -1;
  wall?: boolean;
}

/** A place on the lot, and the way one looks from it (radians: 0 is along x, a quarter turn is away from the road). */
export type Spot = readonly [u: number, v: number, way: number];

export interface FindKind {
  show(state: number, free: number, quality: Quality): FindShow;
  /**
   * Where the diggers are at a piece. `size`: 1 is as big as a person; `side`: the one they stand on (−1, the road's, unless
   * said otherwise); `wall`: it is part of something nobody can stand behind.
   */
  dugAt(state: number, piece: number): Dug | null;
  /**
   * Where somebody who asks to go down is put: near enough to that piece to be at it (`near`), or, with nothing left to do,
   * before what has come out (null).
   */
  standBy(state: number, piece: number | null): Spot;
  /** So near a piece there is something to do about it (m). */
  near: number;
  /** The bones of its hall in the scaffold of the fifth state (`beam`, `face`: pit.ts). */
  bones(b: ModelBuilder): void;
}

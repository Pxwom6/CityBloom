import type { PerspectiveCamera } from 'three';
import type { DigEffects } from '../../render/dig/show';
import type { FindShow } from '../../render/dig/find';
import type { Seat } from '../../render/dig/hole';
import type { Offer, StreetHost } from '../parts';
import type { Bent } from './bent';

/**
 * What one does about a find, from down there: one of these a find, in a file of its own, listed in `finds.ts`. The
 * button over the thumb, what one walks round and the way down are the dig's (`part.tsx`).
 */
export interface FindDoing {
  /** Bent over the next piece (`bent.ts`): how it is freed. Its button's words are the find's own (`FindWords.doing`). */
  free(street: StreetHost, effects: DigEffects, view: Bent['View']): Bent;
  /** Down there with it, whatever has come out: made as they come near the pit. (`view`: for a lens of its own.) */
  play?(street: StreetHost, effects: DigEffects, view: Bent['View']): FindPlay;
}

/** Somebody down there: their number in the room, and where, in the lot's own metres. */
export interface Mate {
  id: number;
  x: number;
  z: number;
  /** The way they look: (cos, sin) of it is (x, z). */
  way: number;
}

/** How it is down there this frame. */
export interface Down {
  show: FindShow;
  /** Where the pit is in the city. */
  at: Seat;
  camera: PerspectiveCamera;
  /** The player, in the lot's own metres. */
  me: { x: number; y: number; z: number };
  /** Friends on foot within sight of the pit. */
  friends: readonly Mate[];
  /** The player is bent over something. */
  busy: boolean;
}

export interface FindPlay {
  frame(dt: number, o: Down): void;
  /** Something to do where they stand, once there is no piece of earth in reach. */
  offer?(me: { x: number; z: number }): Offer | null;
  /**
   * A friend has done something with their hands (`Hands.did` on their page): which part of it, 1 to 63. A few at once when
   * they are quick; one now and then never comes.
   */
  heard?(who: Mate, part: number): void;
  dispose?(): void;
}

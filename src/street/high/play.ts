import type { HighEffects } from '../../render/high/show';
import type { HighPlan } from '../../render/high/plan';
import type { Offer, StreetHost } from '../parts';

/**
 * What one does on the High Street, from down there (docs/plans/high-street.md): one of these a thing, in a file of its
 * own, listed in `part.tsx`. Everything in the city's own metres.
 */

/** A friend on foot who is there too. */
export interface Mate {
  id: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  sits: boolean;
}

/** How it is there this frame. */
export interface Here {
  fx: HighEffects;
  plan: HighPlan;
  me: { x: number; y: number; z: number };
  friends: readonly Mate[];
  /** Seconds by the clock everybody in the room is in touch with; alone, the page's own. */
  now: number;
}

export interface Play {
  /** There while cars still drive there, too. */
  readonly always?: boolean;
  frame(dt: number, h: Here): void;
  offer?(h: Here): Offer | null;
  /** A friend has done something with their hands (`HAND`). */
  heard?(who: Mate, part: number, h: Here): void;
  /** The street was laid out anew: whatever was here isn't. */
  anew(): void;
  dispose(): void;
}

/**
 * What friends' pages are told of (`Hands.did`), 1 to 63. From `give` on it is which of a stall's four things and which
 * customer it is for (by fours, so that one word that is lost puts nobody out for good); from `point` on the same.
 */
export const HAND = { splash: 1, kick: 2, bite: 3, ting: 4, drum: 5, give: 16, point: 32 } as const;

export const away = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** A place `u` along and `w` across something that stands there (its front is towards less `w`). */
export function by(o: { x: number; z: number; yaw: number }, u: number, w: number): { x: number; z: number } {
  const c = Math.cos(o.yaw);
  const s = Math.sin(o.yaw);
  return { x: o.x + u * c + w * s, z: o.z - u * s + w * c };
}
/** The way one looks who looks where its front does; and who looks the other way. */
export const front = (yaw: number): number => Math.atan2(-Math.cos(yaw), -Math.sin(yaw));

export const nameOf = (street: StreetHost, id: number): string =>
  street.game.mates.here?.name(id) ?? 'Somebody';
export const did = (street: StreetHost, part: number): void => street.game.mates.here?.did(part);

/** One after another out of a list of words, each in its turn. */
export class Turns {
  private readonly n = new Map<readonly string[], number>();
  next(list: readonly string[]): string {
    const n = this.n.get(list) ?? Math.floor(Math.random() * list.length);
    this.n.set(list, n + 1);
    return list[n % list.length]!;
  }
}

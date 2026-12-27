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

/** Two are on one place when they are so near each other (m); after so long (s) it isn't one who only walks past. */
const ONE = { place: 0.35, for: 0.5 };
/**
 * Two friends who press in the same moment both take a place to be free, for word of it comes late. Whoever came into the
 * room after the other makes way: over to the next place there, or up again if there is none.
 */
export class MakesWay {
  private at: Play | null = null;
  private t = 0;

  constructor(private readonly street: StreetHost) {}

  /** What it is that they sit at, or stand at, now. */
  took(play: Play): void {
    this.at = play;
    this.t = 0;
  }

  frame(dt: number, h: Here): void {
    const { street, at } = this;
    const { stay } = street;
    const you = street.game.mates.line?.you ?? 0;
    const both = (m: Mate) => m.id < you && m.sits === stay!.sits && away(m, stay!) < ONE.place;
    this.t = stay && at && h.friends.some(both) ? this.t + dt : 0;
    if (!stay || !at || this.t < ONE.for) return;
    this.t = 0;
    const me = { x: stay.x, y: stay.y, z: stay.z };
    street.settle(null);
    at.offer?.({ ...h, me })?.go();
  }
}

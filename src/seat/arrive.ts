import { Group, Matrix4, Vector3 } from 'three';
import { balloonsShape } from '../models/park/balloons';
import { Toy, ToyPaint } from './rides/machine';

/**
 * How friends get on a ride and off it, as the others see them (docs/plans/theme-park.md, "The other rides, sat in").
 * While it stands they hop in. Once it is on its way under the open sky they come down into their seat by a bunch of
 * balloons, which then goes its own way; and by balloons they leave it: nobody appears in the air or is gone from it.
 */

/** So long after it set out a ride may still be hopped on (s). */
export const SETS_OUT = 1.5;

/** Hopping in or out, and floating (s; m over the seat). */
const HOP = { long: 0.42, high: 0.55 } as const;
const FLOAT = { long: 1.7, high: 2.6 } as const;
/** Balloons nobody holds any more: how fast they rise (m/s), and for how long they are to be seen (s). */
const LOOSE = { up: 1.7, long: 3.2 } as const;
/** Somebody's hips, over their soles (m): a toy grows from there. And the hand that holds the strings (at -z or +z). */
const HIPS = 0.74;
const HAND = { x: 0.19, y: 1.57, z: 0.34 } as const;
/** What `wave` is while that hand is up and still (see `sitIn`: a sine of thirteen times it). */
export const HOLDS = (5 * Math.PI) / 13;

const smooth = (u: number) => u * u * (3 - 2 * u);

export interface Way {
  /** So far on it is (s), by balloons or on their own feet; are they on the way out? */
  t: number;
  floats: boolean;
  off: boolean;
}
export const longOf = (w: Way): number => (w.floats ? FLOAT : HOP).long;

/** How high over their seat somebody is, how far to the side they sway (m), and how much of them there is (0 to 1). */
export function wayOf(w: Way): { up: number; aside: number; size: number } {
  const k = Math.min(1, Math.max(0, w.t / longOf(w)));
  const u = w.off ? 1 - k : k;
  if (w.floats)
    return {
      up: FLOAT.high * (1 - smooth(u)),
      aside: Math.sin(w.t * 3.1) * 0.22 * (1 - u),
      size: smooth(Math.min(1, u * 4)),
    };
  // (A little too big for a moment, as a toy is that was just put there.)
  return { up: HOP.high * (1 - u) ** 2, aside: 0, size: smooth(u) * (1 + 0.5 * u * (1 - u)) };
}

const M = new Matrix4();
const V = new Vector3();
const handOf = (at: Matrix4, side: number, out: Vector3): Vector3 =>
  out.set(HAND.x, HAND.y, HAND.z * side).applyMatrix4(at);

/** Everybody's balloons: those in a hand, and those that were let go. */
export class Balloons {
  readonly group = new Group();
  private paint: ToyPaint | null = null;
  private readonly held = new Map<number, Toy>();
  private readonly loose: { toy: Toy; at: Vector3; t: number }[] = [];

  /** How many there are to be seen. */
  get count(): number {
    return this.held.size + this.loose.length;
  }

  /** In the hand of somebody who is there (`at`), so much of them. */
  hold(id: number, at: Matrix4, size: number, side: 1 | -1): void {
    let toy = this.held.get(id);
    if (!toy) {
      toy = new Toy(balloonsShape(), (this.paint ??= new ToyPaint()));
      this.held.set(id, toy);
      this.group.add(toy.group);
    }
    toy.at(M.makeScale(size, size, size).setPosition(handOf(at, side, V)));
  }
  /** Let go (they sit), or gone with whoever held them. */
  drop(id: number, at: Matrix4 | null, side: 1 | -1 = -1): void {
    const toy = this.held.get(id);
    if (!toy) return;
    this.held.delete(id);
    if (at) this.loose.push({ toy, at: handOf(at, side, new Vector3()), t: 0 });
    else toy.dispose();
  }

  frame(dt: number): void {
    for (const b of [...this.loose]) {
      b.t += dt;
      if (b.t >= LOOSE.long) {
        b.toy.dispose();
        this.loose.splice(this.loose.indexOf(b), 1);
        continue;
      }
      b.at.y += LOOSE.up * dt * Math.min(1, 0.3 + b.t);
      const size = smooth(Math.min(1, (LOOSE.long - b.t) / 0.7));
      const sway = Math.sin(b.t * 2.3) * 0.16;
      b.toy.at(M.makeScale(size, size, size).setPosition(b.at.x + sway, b.at.y, b.at.z));
    }
  }

  dispose(): void {
    for (const toy of this.held.values()) toy.dispose();
    for (const { toy } of this.loose) toy.dispose();
    this.held.clear();
    this.loose.length = 0;
    this.paint?.dispose();
    this.group.removeFromParent();
  }
}

/** Moves somebody who sits there (`m`) to where they are on their way in or out. */
export function onTheWay(m: Matrix4, w: Way): void {
  const { up, aside, size } = wayOf(w);
  const k = Math.max(0.001, size);
  m.multiply(M.makeScale(k, k, k).setPosition(0, HIPS * (1 - k), 0));
  m.elements[12]! += aside;
  m.elements[13]! += up;
}

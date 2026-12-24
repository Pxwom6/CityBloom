import { RULES } from './rules';
import type { Me, Stop } from './types';

/** Have they stopped in a ring? A thumb that rolls through it slowly has too. */
export class Arrive {
  private there = 0;

  /** One of the stops, once they have stood in its ring for a moment. */
  step(me: Me, dt: number, stops: readonly Stop[]): Stop | null {
    const at = stops.find((s) => inRing(me, s));
    const still = Math.abs(me.speed) < RULES.still || (!me.driving && Math.abs(me.speed) < 4);
    this.there = at && still ? this.there + dt : 0;
    if (!at || this.there < RULES.wait) return null;
    this.there = 0;
    return at;
  }
}

/** By the kerb there; on foot, on the pavement beside it is there too. */
export function inRing(me: { x: number; z: number; driving: boolean }, s: Stop): boolean {
  if (Math.hypot(me.x - s.x, me.z - s.z) < s.r) return true;
  return !me.driving && Math.hypot(me.x - s.px, me.z - s.pz) < 3.2;
}

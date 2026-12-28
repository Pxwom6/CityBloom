import { alongStreet, clearest } from '../../client/clearView';
import type { ClientWorld } from '../../client/world';
import type { CameraPose } from '../camera';
import { alongRope } from '../festivalPlan';
import type { HighPlan } from './plan';

/** From how far one looks at the dog (m), how far down, and how far round from its face: a little to either side. */
const DOG = { off: 18, low: 0.5, round: [0.6, 0.35, 0.9] };
/** From how far one looks at the clock (m), and how high up it: its feet in the middle, the card lay over its face. */
const CLOCK = { off: 33, up: 10 };
/** A camera's pitch so near, before its tilt; and how near the line to the dog a flag is in the way (m). */
const PITCH = 0.33;
const FLAG = 1.5;

/**
 * To see the dog and those who listen to it: over their heads, from the side that is nearest to how the player looks now
 * and has no string of flags before it. (From where one sees all of the street it was nowhere to be found.)
 */
export function atTheDog(world: ClientWorld, plan: HighPlan, yaw: number): CameraPose | null {
  const it = plan.busker;
  if (!it) return null;
  const flags = plan.ropes.flatMap((r) => alongRope(r, 0.8));
  const [flat, up] = [Math.cos(PITCH + DOG.low), Math.sin(PITCH + DOG.low)];
  /** How many flags hang before it. */
  const before = (a: number): number => {
    const d = [Math.sin(a) * flat, up, Math.cos(a) * flat] as const;
    return flags.filter((p) => {
      const o = [p.x - it.x, p.y - it.y - 0.8, p.z - it.z] as const;
      const along = o[0] * d[0] + o[1] * d[1] + o[2] * d[2];
      if (along < 0 || along > DOG.off) return false;
      return Math.hypot(...o.map((v, k) => v - along * d[k]!)) < FLAG;
    }).length;
  };
  const off = (a: number) => Math.abs(Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)));
  const yaws = DOG.round
    .flatMap((l) => [it.yaw + Math.PI + l, it.yaw + Math.PI - l].sort((a, b) => off(a) - off(b)))
    .map((a) => ({ a, n: before(a) }))
    .sort((a, b) => a.n - b.n)
    .map((v) => v.a);
  return clearest(world, { x: it.x, z: it.z }, yaws, DOG.off, { low: DOG.low });
}

/** To see the clock, down the street that goes the way `t` there. */
export function atTheClock(
  world: ClientWorld,
  plan: HighPlan,
  t: { x: number; z: number },
  yaw: number,
): CameraPose | null {
  const it = plan.clock;
  if (!it) return null;
  const view = alongStreet(world, { x: it.x, z: it.z }, t, CLOCK.off, yaw);
  // (Looking on past it, by as much as puts so high a point of it in the middle.)
  const [pitch, { up }] = [PITCH + view.tilt, CLOCK];
  const on = up / Math.tan(pitch);
  return {
    ...view,
    x: view.x - Math.sin(view.yaw) * on,
    z: view.z - Math.cos(view.yaw) * on,
    distance: view.distance + up / Math.sin(pitch),
  };
}

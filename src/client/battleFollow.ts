/**
 * "Follow the fighting" (the war polish): the camera stays with the raiders as they drive into town. It
 * flew to them once and stayed, so within two seconds the fight was off the screen. It keeps the player's
 * own turn, tilt and zoom, and lets go when they move the map, send the camera elsewhere, or the battle ends.
 */
import type { BattleFrame } from '../sim/battle/types';

export interface View {
  x: number;
  z: number;
  distance: number;
  yaw: number;
  tilt: number;
}

/**
 * The middle of the fighting, and how wide it is: the attackers still in it, else whoever is left, and of
 * them the group nearest their centre (one straggler shouldn't drag the picture between two streets).
 */
export function fightingAt(f: Pick<BattleFrame, 'units'>): { x: number; z: number; spread: number } | null {
  if (!f.units.length) return null;
  const live = f.units.filter((u) => u.state !== 2);
  const attackers = live.filter((u) => u.side === 0);
  const list = attackers.length ? attackers : live.length ? live : f.units;
  const mid = (us: typeof list) => ({
    x: us.reduce((a, u) => a + u.x, 0) / us.length,
    z: us.reduce((a, u) => a + u.z, 0) / us.length,
  });
  const c = mid(list);
  const near = [...list].sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
  const core = near.slice(0, Math.max(1, Math.ceil(near.length * 0.6)));
  const at = mid(core);
  return { ...at, spread: Math.max(...core.map((u) => Math.hypot(u.x - at.x, u.z - at.z))) };
}

export class BattleFollow {
  private set: View | null = null;

  get on(): boolean {
    return this.set !== null;
  }

  /** Start: the view to fly to (close enough to see toy units), or null with nothing to look at. */
  start(f: Pick<BattleFrame, 'units'> | null, now: View): View | null {
    const at = f && fightingAt(f);
    this.set = at
      ? { ...now, x: at.x, z: at.z, distance: Math.min(420, Math.max(120, at.spread * 1.8 + 80)) }
      : null;
    return this.set;
  }

  stop(): void {
    this.set = null;
  }

  /** Where the camera was really sent (it keeps to the map, and raiders come from past its edge). */
  sent(goal: View): void {
    if (this.set)
      this.set = { x: goal.x, z: goal.z, distance: goal.distance, yaw: goal.yaw, tilt: goal.tilt };
  }

  /** Each frame: the view to head for, or null to leave the camera be (it stops itself when it should). */
  aim(f: Pick<BattleFrame, 'units'> | null, now: View): View | null {
    const was = this.set;
    if (!was) return null;
    const at = f && fightingAt(f);
    const turned = now.distance !== was.distance || now.yaw !== was.yaw || now.tilt !== was.tilt;
    // Moved along without a turn or a zoom: the player pans, or something else has sent the camera away.
    const moved = Math.hypot(now.x - was.x, now.z - was.z) > 0.01;
    if (!at || (moved && !turned)) {
      this.set = null;
      return null;
    }
    this.set = { ...now, x: at.x, z: at.z };
    return this.set;
  }
}

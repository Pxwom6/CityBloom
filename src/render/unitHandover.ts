/**
 * Units going into a battle and coming home from one, on screen (the war polish). The battle has its own
 * places for them, so in one frame a squad stood in the street and in the next on its parade ground 189 m
 * away, and every wreck was gone. Now a unit that changes places shrinks away where it was and grows where
 * it is, its wrecks smoulder on for a while after the battle, and nothing else is touched but a unit whose
 * base has given it another turn: pure functions of the display clock and the poses of the frame before.
 */
import type { UnitPose } from './unitPoses';

/** In ticks (8 a second at normal speed): going, coming, how long a winner stands on the field, a wreck stays. */
export const HANDOVER = { out: 6, in: 6, stay: 16, wreck: 64, wreckOut: 24 } as const;
/** Two places closer than this (m) are one: the unit just goes on. */
const NEAR = 10;
/**
 * No unit out from its base goes this far (m) at a frame, and so much more a tick: a bomber does 16. One that seems to
 * was given another turn (`outings` in unitPoses.ts), when a unit joined its base, or left it for a battle.
 */
const LEAP = 30;
const LEAP_A_TICK = 20;

export interface ShownPose {
  pose: UnitPose;
  /** Its size on screen, 0 (not there) to 1. */
  scale: number;
  /** What is left of a unit where it was: drawn, but the unit itself is counted elsewhere. */
  ghost?: true;
}

interface Ghost {
  pose: UnitPose;
  /** Stands whole until `until`, and is gone at `end`. */
  until: number;
  end: number;
}

const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

export class UnitHandover {
  private last = new Map<number, UnitPose>();
  private ghosts: Ghost[] = [];
  /** When a unit starts to show at the place it has gone to. */
  private arrive = new Map<number, number>();
  private tick = -Infinity;
  private fighting = false;

  /** Wrecks standing now, in the battle or after it (they smoulder). */
  readonly wrecks: UnitPose[] = [];

  /** The frame's units at display time `tick`: each once at its scale, and what is left of those that moved. */
  step(poses: readonly UnitPose[], tick: number, battle: boolean): ShownPose[] {
    // (Loaded, or the clock leapt back or a game day on: nothing to hand over. The display clock steps
    // back a little now and then, as the sim's word comes in.)
    if (tick < this.tick - 60 || tick - this.tick > 24 * 60) {
      this.last.clear();
      this.ghosts = [];
      this.arrive.clear();
    }
    const begun = this.last.size > 0 || this.tick === tick;
    const leap = LEAP + LEAP_A_TICK * Math.abs(tick - this.tick);
    this.tick = tick;
    const now = new Map(poses.map((p) => [p.id, p]));
    if (begun)
      for (const [id, was] of this.last) {
        const p = now.get(id);
        const fought = was.doing === 'battle';
        const far = p ? Math.hypot(p.x - was.x, p.z - was.z) : 0;
        if (p && (p.doing === 'battle') === fought && (fought || far < leap || this.arrive.has(id))) continue;
        if (p && far < NEAR) continue;
        // (Units come and go at their bases too: trained, stood down, sent away. Only a battle's hand over.)
        if (!fought && !p) continue;
        // Knocked out it lies a while; through the battle it stands a moment on the field, then goes home.
        const stay = was.wreck ? HANDOVER.wreck : fought && !battle ? HANDOVER.stay : 0;
        const out = was.wreck ? HANDOVER.wreckOut : HANDOVER.out;
        this.ghosts.push({ pose: { ...was }, until: tick + stay, end: tick + stay + out });
        if (p) this.arrive.set(id, tick + stay + out);
      }
    this.last = now;
    this.fighting = battle;
    this.ghosts = this.ghosts.filter((g) => tick < g.end);
    this.wrecks.length = 0;
    const out: ShownPose[] = [];
    for (const pose of poses) {
      const from = this.arrive.get(pose.id);
      let scale = 1;
      if (from !== undefined) {
        scale = smooth((tick - from) / HANDOVER.in);
        if (scale >= 1) this.arrive.delete(pose.id);
      }
      out.push({ pose, scale });
      if (pose.wreck) this.wrecks.push(pose);
    }
    for (const g of this.ghosts) {
      const scale = tick <= g.until ? 1 : 1 - smooth((tick - g.until) / (g.end - g.until));
      out.push({ pose: g.pose, scale, ghost: true });
      if (g.pose.wreck && tick <= g.until) this.wrecks.push(g.pose);
    }
    return out;
  }

  /** Is there still something of a battle on the field that is over? */
  get busy(): boolean {
    return this.ghosts.length > 0 || this.fighting;
  }
}

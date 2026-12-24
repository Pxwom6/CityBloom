/** What a flying saucer or a giant duck is up to (the test API's `getSilly()`). */
import { isSilly, type SillyKind } from '../data/silly';
import type { SillyStats } from '../render/silly';
import { sillyAt, type Silly, type SillyAct } from '../sim/systems/silly';
import type { ClientWorld } from './world';

export interface SillyView {
  /** The one that is here: what it is doing, where it is now, and how far through that it is (0 to 1). */
  visit: {
    id: number;
    kind: SillyKind;
    act: SillyAct;
    k: number;
    x: number;
    z: number;
    a: number;
    end: number;
  } | null;
  /** The next one, what is out for it, the lights, and what has been left. */
  silly: Silly | null;
  drawn: SillyStats;
}

export function sillyView(world: ClientWorld, drawn: SillyStats): SillyView {
  const d = world.disasters.active.find((x) => x.visit && isSilly(x.kind));
  const v = d?.visit;
  const t = world.displayTick;
  return {
    visit:
      d && v
        ? {
            id: d.id,
            kind: d.kind as SillyKind,
            act: v.act,
            k: Math.min(1, Math.max(0, (t - v.from) / Math.max(1, v.until - v.from))),
            ...sillyAt(v, t),
            end: d.end,
          }
        : null,
    silly: world.disasters.silly ?? null,
    drawn,
  };
}

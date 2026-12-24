import { Group, type PerspectiveCamera } from 'three';
import { Later } from '../client/later';
import type { Watched } from '../client/sillyFollow';
import type { ClientWorld } from '../client/world';
import type { Calm } from './calm';
import type { LifeFrame } from './life';
import type { SillyEffects, SillyStats, TownShapes } from './silly';

/** The saucer, the duck and what they leave: most cities never see either in their first years. */
export const SILLY_PICTURE = new Later('silly', () => import('../late/silly'));

const NOTHING: SillyStats = { duck: 0, saucer: 0, beam: 0, people: 0, marks: 0, ms: 0 };

/**
 * The silly disasters as the renderer knows them: nothing until their part of the game is here, which comes in
 * the background once a city is open, or with the city if one of them has been (`main.ts`).
 */
export class SillyShow {
  readonly group = new Group();
  /** The roofs and shapes of the town (set by the renderer). */
  town: TownShapes | null = null;
  /** A sound of theirs, for the page to play (set by the game). */
  onSound: SillyEffects['onSound'] = null;
  private effects: SillyEffects | null = null;

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
  ) {}

  /** Is one here, or has one left anything? */
  static on(world: ClientWorld): boolean {
    const d = world.disasters;
    return !!d.silly || d.active.some((a) => a.visit);
  }

  get stats(): SillyStats {
    return this.effects?.stats ?? NOTHING;
  }

  /** The one that is here, as it was last drawn: what "Watch it" keeps in the middle of the picture. */
  get watched(): Watched | null {
    return this.effects?.watched ?? null;
  }

  /** Is it drawn over this spot of the picture? */
  over(nx: number, ny: number, camera: PerspectiveCamera): boolean {
    return this.effects?.over(nx, ny, camera) ?? false;
  }

  /** The city's own lights, 0 to 1: put out for a saucer, a few candles are left. */
  get lights(): number {
    return this.world.disasters.silly?.dark !== undefined ? 0.12 : 1;
  }

  update(f: LifeFrame): void {
    const e = this.effects ?? this.bring();
    if (!e) return;
    e.town = this.town;
    e.onSound = this.onSound;
    e.update(f);
  }

  private bring(): SillyEffects | null {
    if (!SillyShow.on(this.world)) return null;
    const { here } = SILLY_PICTURE;
    if (!here) {
      void SILLY_PICTURE.load();
      return null;
    }
    this.effects = new here.SillyEffects(this.world, this.calm);
    this.group.add(this.effects.group);
    return this.effects;
  }
}

/** Where on a roof a car would stand: the most level spot that is well up (in the building's own space). */
export function parkingSpot(
  m: { pos: ArrayLike<number>; height: number },
  w: number,
  d: number,
): { x: number; y: number; z: number } {
  const step = 1.6;
  const [nx, nz] = [Math.max(3, Math.round(w / step)), Math.max(3, Math.round(d / step))];
  // How high the building is over each point of a grid.
  const top = new Float32Array(nx * nz);
  const { pos } = m;
  const cell = (v: number, size: number, n: number) => ((v + size / 2) / size) * (n - 1);
  for (let t = 0; t < pos.length; t += 9) {
    const [x0, z0] = [cell(pos[t]!, w, nx), cell(pos[t + 2]!, d, nz)];
    const [x1, z1] = [cell(pos[t + 3]!, w, nx), cell(pos[t + 5]!, d, nz)];
    const [x2, z2] = [cell(pos[t + 6]!, w, nx), cell(pos[t + 8]!, d, nz)];
    const area = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0);
    if (Math.abs(area) < 1e-6) continue;
    const [i0, i1] = [Math.ceil(Math.min(x0, x1, x2)), Math.floor(Math.max(x0, x1, x2))];
    const [j0, j1] = [Math.ceil(Math.min(z0, z1, z2)), Math.floor(Math.max(z0, z1, z2))];
    for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++)
      for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
        const u = ((i - x0) * (z2 - z0) - (x2 - x0) * (j - z0)) / area;
        const v = ((x1 - x0) * (j - z0) - (i - x0) * (z1 - z0)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = pos[t + 1]! + (pos[t + 4]! - pos[t + 1]!) * u + (pos[t + 7]! - pos[t + 1]!) * v;
        const k = j * nx + i;
        if (y > top[k]!) top[k] = y;
      }
  }
  let best = { x: 0, y: m.height, z: 0 };
  let least = Infinity;
  for (let j = 1; j < nz - 1; j++)
    for (let i = 1; i < nx - 1; i++) {
      let [lo, hi] = [Infinity, 0];
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const y = top[(j + dj) * nx + i + di]!;
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      if (hi < m.height * 0.5) continue;
      const score = hi - lo + (m.height - hi) * 0.25;
      if (score >= least) continue;
      least = score;
      best = { x: (i / (nx - 1) - 0.5) * w, y: hi, z: (j / (nz - 1) - 0.5) * d };
    }
  return best;
}

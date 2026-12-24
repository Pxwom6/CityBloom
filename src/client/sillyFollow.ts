/**
 * "Watch it": the camera stays with the flying saucer or the giant duck. It keeps the player's own turn, tilt and
 * zoom, swings slowly round as a duck turns (not for those who ask for less movement), and lets go when they move
 * the map, send the camera elsewhere, or the visitor has gone.
 */
import type { View } from './battleFollow';

/** The middle of whatever is watched, as it is drawn, and the way it faces (null: every way is as good). */
export interface Watched {
  x: number;
  /** How high its middle is (m, as the ground's heights are). */
  y: number;
  z: number;
  a: number | null;
}

/** No higher than this is looked up to: what comes down out of the sky is waited for near the ground (m). */
const UP_MOST = 90;
const DISTANCE = { ufo: 210, duck: 165 };
/** What the view is worked out from: how steeply the camera looks down in a view, and the ground's height. */
export interface Lens {
  pitch(v: View): number;
  ground(x: number, z: number): number;
}
/** Looked at from ahead and a little to one side (radians). */
const ASIDE = 0.75;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class SillyFollow {
  private set: View | null = null;
  /** How far below the middle of the picture it is kept, clear of its own card, as a share of the distance. */
  low = 0.17;
  /** The heading the view has swung to. */
  private a: number | null = null;

  get on(): boolean {
    return this.set !== null;
  }

  /** Start: the view to fly to. */
  start(kind: 'ufo' | 'duck', w: Watched, now: View, lens: Lens): View {
    this.a = w.a;
    const yaw = w.a === null ? now.yaw : Math.PI / 2 - (w.a + ASIDE);
    // (The short way round from where the player is looking.)
    const v = {
      ...now,
      distance: DISTANCE[kind],
      yaw: now.yaw + wrap(yaw - now.yaw),
      tilt: kind === 'ufo' ? -0.12 : 0,
    };
    this.set = this.at(w, v, lens);
    return this.set;
  }

  stop(): void {
    this.set = null;
  }

  /** Where the camera was really sent (it keeps to the map). */
  sent(goal: View): void {
    if (this.set)
      this.set = { x: goal.x, z: goal.z, distance: goal.distance, yaw: goal.yaw, tilt: goal.tilt };
  }

  /** Each frame: the view to head for, or null to leave the camera be (it stops itself when it should). */
  aim(w: Watched | null, now: View, lens: Lens, dt: number, still: boolean): View | null {
    const was = this.set;
    if (!was) return null;
    const turned = now.distance !== was.distance || now.yaw !== was.yaw || now.tilt !== was.tilt;
    const moved = Math.hypot(now.x - was.x, now.z - was.z) > 0.01;
    if (!w || (moved && !turned)) {
      this.set = null;
      return null;
    }
    let { yaw } = now;
    if (w.a !== null && !still) {
      if (this.a === null) this.a = w.a;
      const by = wrap(w.a - this.a) * (1 - Math.exp(-dt / 5));
      this.a += by;
      yaw -= by;
    }
    this.set = this.at(w, { ...now, yaw }, lens);
    return this.set;
  }

  /**
   * Its middle a little below the middle of the picture: the view is aimed past it, by as much as it stands above
   * the ground there. (That ground may be a hill's: a few goes find where the two meet.)
   */
  private at(w: Watched, v: View, lens: Lens): View {
    const steep = Math.tan(Math.max(0.3, lens.pitch(v)));
    const y = Math.min(w.y, lens.ground(w.x, w.z) + UP_MOST);
    const spot = (by: number) => ({ x: w.x - Math.sin(v.yaw) * by, z: w.z - Math.cos(v.yaw) * by });
    let by = 0;
    for (let i = 0; i < 4; i++) {
      const p = spot(by);
      const to = (y - lens.ground(p.x, p.z)) / steep + v.distance * this.low;
      by += (Math.min(v.distance * 0.8, Math.max(0, to)) - by) * (i ? 0.6 : 1);
    }
    return { ...v, ...spot(by) };
  }
}

/**
 * "Watch it": the camera stays with the flying saucer or the giant duck. It keeps the player's own turn, tilt and
 * zoom, swings slowly round as a duck turns (not for those who ask for less movement), and lets go when they move
 * the map, send the camera elsewhere, or the visitor has gone.
 */
import type { View } from './battleFollow';

/** The middle of whatever is watched, as it is drawn, and the way it faces (null: every way is as good). */
export interface Watched {
  x: number;
  /** How high its middle is over the ground there (m). */
  up: number;
  z: number;
  a: number | null;
}

/** No higher than this is looked up to: what comes down out of the sky is waited for near the ground (m). */
const UP_MOST = 70;
const DISTANCE = { ufo: 210, duck: 165 };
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

  /** Start: the view to fly to. `pitch` is how steeply the camera looks down in a view. */
  start(kind: 'ufo' | 'duck', w: Watched, now: View, pitch: (v: View) => number): View {
    this.a = w.a;
    const yaw = w.a === null ? now.yaw : Math.PI / 2 - (w.a + ASIDE);
    // (The short way round from where the player is looking.)
    const v = {
      ...now,
      distance: DISTANCE[kind],
      yaw: now.yaw + wrap(yaw - now.yaw),
      tilt: kind === 'ufo' ? -0.12 : 0,
    };
    this.set = this.at(w, v, pitch);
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
  aim(w: Watched | null, now: View, pitch: (v: View) => number, dt: number, still: boolean): View | null {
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
    this.set = this.at(w, { ...now, yaw }, pitch);
    return this.set;
  }

  /** Its middle in the middle of the picture: the view is aimed past it by as much as it stands above the ground. */
  private at(w: Watched, v: View, pitch: (v: View) => number): View {
    const past = Math.min(UP_MOST, Math.max(0, w.up)) / Math.tan(Math.max(0.35, pitch(v)));
    const by = Math.min(past, v.distance * 0.6) + v.distance * this.low;
    return { ...v, x: w.x - Math.sin(v.yaw) * by, z: w.z - Math.cos(v.yaw) * by };
  }
}

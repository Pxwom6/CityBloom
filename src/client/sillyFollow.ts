/**
 * "Watch it": the camera stays with the flying saucer or the giant duck. It keeps the player's own turn, tilt and
 * zoom, swings slowly round as a duck turns (not for those who ask for less movement), and lets go when they move
 * the map, send the camera elsewhere, or the visitor has gone.
 */
import type { View } from './battleFollow';

/** The middle of whatever is watched, as it is drawn, how tall it stands, and the way it faces (null: every way is as good). */
export interface Watched {
  x: number;
  /** How high its middle is (m, as the ground's heights are). */
  y: number;
  z: number;
  /** From its feet (or the ground its beam falls on) to its top (m). */
  tall: number;
  a: number | null;
}

/** What the view is worked out from: how steeply the camera looks down in a view, and the ground's height. */
export interface Lens {
  pitch(v: View): number;
  ground(x: number, z: number): number;
  /** Half the picture's height, and its width, as shares of the distance (the camera's angle). */
  half: number;
  wide: number;
}

/** The part of the picture that is free of cards and bars: its middle (-1 to 1, right and up) and its height (0 to 1). */
export interface Free {
  x: number;
  y: number;
  tall: number;
}

/** No higher than this is looked up to: what comes down out of the sky is waited for near the ground (m). */
const UP_MOST = 80;
/** How much of the free height it fills, with the camera's distance no less and no more than this (m). */
const FILLS = 0.84;
const NEAREST = 120;
const FARTHEST = 800;
/** A duck is looked at from ahead and a little to one side (radians). */
const ASIDE = 0.75;

/** What the bars and cards over the map leave free, from where they stand (px). */
export function freePart(
  width: number,
  height: number,
  over: readonly { left: number; right: number; top: number; bottom: number }[],
): Free {
  let [left, right, top, bottom] = [0, width, 0, height];
  for (const r of over) {
    if (r.right <= r.left || r.bottom <= r.top) continue;
    if (r.right < width * 0.4) left = Math.max(left, r.right);
    else if (r.left > width * 0.5) right = Math.min(right, r.left);
    else if (r.top + r.bottom < height) top = Math.max(top, r.bottom);
    else bottom = Math.min(bottom, r.top);
  }
  // (A window with next to nothing free: the middle of it all.)
  if (bottom - top < height * 0.25) [top, bottom] = [0, height];
  return { x: (left + right) / width - 1, y: 1 - (top + bottom) / height, tall: (bottom - top) / height };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class SillyFollow {
  private set: View | null = null;
  /** Where in the picture it is kept: clear of its own card. */
  free: Free = { x: 0, y: 0, tall: 1 };
  /** The player has chosen how near to be. */
  private zoomed = false;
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
      distance: 200,
      yaw: now.yaw + wrap(yaw - now.yaw),
      tilt: kind === 'ufo' ? -0.12 : 0,
    };
    this.zoomed = false;
    v.distance = this.fits(w, v, lens);
    this.set = this.at(w, v, lens);
    return this.set;
  }

  /**
   * How near it fits in. (The camera's distance is to the ground it looks at, a good way past the visitor; and it
   * looks down more steeply from farther off, so a few goes.)
   */
  private fits(w: Watched, from: View, lens: Lens): number {
    const v = { ...from };
    const up = Math.min(w.y - lens.ground(w.x, w.z), UP_MOST);
    for (let i = 0; i < 6; i++) {
      const [sin, cos] = [Math.sin(lens.pitch(v)), Math.cos(lens.pitch(v))];
      const away = (w.tall * cos) / (2 * lens.half * this.free.tall * FILLS) + (w.tall / 2) * sin;
      const past = (up * cos - this.free.y * lens.half * away) / sin;
      v.distance = Math.min(FARTHEST, Math.max(NEAREST, away + up * sin + past * cos));
    }
    return v.distance;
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
    let { yaw, distance } = now;
    // It grows and shrinks (a parachute, a climb over the tower blocks): the camera draws back, or comes nearer.
    if (distance !== was.distance) this.zoomed = true;
    if (!this.zoomed && !still) distance += (this.fits(w, now, lens) - distance) * (1 - Math.exp(-dt / 2.5));
    if (w.a !== null && !still) {
      if (this.a === null) this.a = w.a;
      const by = wrap(w.a - this.a) * (1 - Math.exp(-dt / 5));
      this.a += by;
      yaw -= by;
    }
    this.set = this.at(w, { ...now, yaw, distance }, lens);
    return this.set;
  }

  /**
   * Its middle in the middle of what is free: the view is aimed past it, by as much as it stands above the ground
   * there, and to the side. (That ground may be a hill's: a few goes find where the two meet.)
   */
  private at(w: Watched, v: View, lens: Lens): View {
    const { free } = this;
    const [sin, cos] = [Math.sin(lens.pitch(v)), Math.cos(lens.pitch(v))];
    const y = Math.min(w.y, lens.ground(w.x, w.z) + UP_MOST);
    const down = -free.y * lens.half;
    const spot = (by: number, side: number) => ({
      x: w.x - Math.sin(v.yaw) * by + Math.cos(v.yaw) * side,
      z: w.z - Math.cos(v.yaw) * by - Math.sin(v.yaw) * side,
    });
    let [by, side] = [0, 0];
    for (let i = 0; i < 5; i++) {
      const p = spot(by, side);
      const up = y - lens.ground(p.x, p.z);
      const to = (up * cos + down * (v.distance - up * sin)) / (sin + down * cos);
      by += (Math.min(v.distance * 0.9, Math.max(-v.distance * 0.5, to)) - by) * (i ? 0.6 : 1);
      side = -free.x * lens.wide * (v.distance - up * sin - by * cos);
    }
    return { ...v, ...spot(by, side) };
  }
}

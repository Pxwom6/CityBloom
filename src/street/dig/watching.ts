import { Vector3, type PerspectiveCamera } from 'three';
import { WATCHED_WORDS } from '../../data/digWords';
import { PIT_STATES } from '../../data/dig';
import type { Army } from '../../render/dig/army';
import { GNOMES, tall } from '../../render/dig/gnomes';
import { toCity, toLot, type Seat } from '../../render/dig/hole';
import { DEEPEST, floorAt } from '../../render/dig/pit';
import { wrap } from '../body';

/**
 * They only move when nobody looks (docs/plans/the-dig.md). A gnome out of everybody's sight for a moment has turned
 * to whoever is down there with him by the time they look again; and one of them comes along, always a step behind.
 * This page's own: another player's gnomes look at another player.
 */

/** Out of sight for so long before he dares (s), and only this near the player (m). */
const DARES = { after: 0.45, spread: 0.12, near: 26 };
/** The one who comes along: unseen for so long, with the player so far off, and no sooner again than this (s, m, s). */
const ALONG = { after: 1.1, far: 5.5, again: 6 };
/** He stands this near behind whoever looks the other way (m). */
const BEHIND = [1.7, 2.3, 3] as const;

/** The gnome who can't stay where he is: the one with the duck, in the last rank but one. */
export const RESTLESS = (() => {
  const k = GNOMES.findIndex((g) => g.hobby === 'duck' && g.row > 1);
  return k < 0 ? 0 : k;
})();

/** Somebody who may be looking, in the lot's own metres: `way` as (cos, sin) of it is (x, z). */
export interface Looker {
  x: number;
  z: number;
  way: number;
}

/** Can somebody who stands there see a spot, as wide as eyes go? */
export const sees = (o: Looker, x: number, z: number): boolean =>
  Math.hypot(x - o.x, z - o.z) < 45 && Math.abs(wrap(Math.atan2(z - o.z, x - o.x) - o.way)) < 1;

/** The turn that has him look at (dx, dz) from where he stands. */
export const facing = (dx: number, dz: number): number => Math.atan2(-dx, -dz);

export class Watching {
  private readonly unseen = new Map<number, number>();
  /** Those who have moved since they were last seen: for the first of them the player notices. */
  private readonly moved = new Set<number>();
  private rest = 0;
  private told = { turned: false, behind: false };
  private readonly v = new Vector3();

  constructor(private readonly say: (words: string) => void) {}

  frame(
    dt: number,
    o: {
      army: Army;
      at: Seat;
      camera: PerspectiveCamera;
      /** The player, in the city's metres. */
      me: { x: number; z: number };
      /** Friends down there, wherever they look. */
      friends: readonly { x: number; z: number; heading: number }[];
      /** Somebody is bent over a piece: all of them hold their breath. */
      busy: boolean;
    },
  ): void {
    const { army, at } = o;
    const me = toLot(at, o.me.x, o.me.z);
    this.rest -= dt;
    const others = o.friends.map((f): Looker => {
      const p = toLot(at, f.x, f.z);
      const q = toLot(at, f.x + Math.cos(f.heading), f.z + Math.sin(f.heading));
      return { x: p.x, z: p.z, way: Math.atan2(q.z - p.z, q.x - p.x) };
    });
    for (const k of army.shown) {
      const s = army.stood[k]!;
      const looked = this.inPicture(o.camera, at, s.x, s.z, k) || others.some((f) => sees(f, s.x, s.z));
      const off = Math.hypot(s.x - me.x, s.z - me.z);
      if (looked) {
        this.unseen.set(k, 0);
        if (this.moved.delete(k)) this.noticed(k, off);
        continue;
      }
      const long = (this.unseen.get(k) ?? 0) + dt;
      this.unseen.set(k, long);
      if (o.busy || off > DARES.near || !army.clean(k)) continue;
      if (k === RESTLESS && army.state >= PIT_STATES && this.along(army, at, o.camera, me, others, long, off))
        continue;
      if (long < DARES.after + (k % 7) * DARES.spread) continue;
      const yaw = facing(me.x - s.x, me.z - s.z);
      if (Math.abs(wrap(yaw - s.yaw)) < 0.3) continue;
      army.move(k, { yaw });
      this.moved.add(k);
    }
  }

  /** Is he in the player's picture? (A wall between them is nothing to him: he can't be sure.) */
  private inPicture(camera: PerspectiveCamera, at: Seat, x: number, z: number, k: number): boolean {
    const p = toCity(at, x, z);
    const high = tall(GNOMES[k]!);
    for (const up of [0.2, high * 0.55, high]) {
      this.v.set(p.x, at.y + DEEPEST + up, p.z).project(camera);
      if (this.v.z < 1 && Math.abs(this.v.x) < 1.12 && Math.abs(this.v.y) < 1.12) return true;
    }
    return false;
  }

  /** A step behind them, where they don't look, on the pit's floor and in nobody's way. */
  private along(
    army: Army,
    at: Seat,
    camera: PerspectiveCamera,
    me: { x: number; z: number },
    others: readonly Looker[],
    long: number,
    off: number,
  ): boolean {
    if (long < ALONG.after || off < ALONG.far || this.rest > 0 || floorAt(army.state, me.x, me.z) !== DEEPEST)
      return false;
    const eye = toLot(at, camera.position.x, camera.position.z);
    const back = Math.atan2(eye.z - me.z, eye.x - me.x);
    for (const d of BEHIND)
      for (const turn of [0, 0.5, -0.5, 0.9, -0.9]) {
        const x = eye.x + Math.cos(back + turn) * d;
        const z = eye.z + Math.sin(back + turn) * d;
        const room = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([u, v]) => floorAt(army.state, x + u!, z + v!) === DEEPEST); // prettier-ignore
        const free = army.stood.every((s, k) => k === RESTLESS || Math.hypot(s.x - x, s.z - z) > 1.5);
        if (!room || !free || this.inPicture(camera, at, x, z, RESTLESS) || others.some((f) => sees(f, x, z)))
          continue;
        army.move(RESTLESS, { x, z, yaw: facing(me.x - x, me.z - z) });
        this.moved.add(RESTLESS);
        this.unseen.set(RESTLESS, 0);
        this.rest = ALONG.again;
        return true;
      }
    return false;
  }

  /** The player looks again, and something isn't as it was: the first time, a word about it. */
  private noticed(k: number, off: number): void {
    if (k === RESTLESS && off < 7 && !this.told.behind) {
      this.told.behind = true;
      this.say(WATCHED_WORDS.behind);
    } else if (off < 9 && !this.told.turned && k !== RESTLESS) {
      this.told.turned = true;
      this.say(WATCHED_WORDS.turned);
    }
  }
}

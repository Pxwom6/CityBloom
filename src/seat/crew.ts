import { Group, type Matrix4 } from 'three';
import type { Look } from '../look/look';
import type { Person } from '../look/person';
import type { Track } from '../sim/park/track';
import { Balloons, HOLDS, longOf, onTheWay, wayOf, type Way } from './arrive';
import { isGuest } from './guests';
import { asSeen } from './neighbour';
import type { Drove } from './rides/wheels';
import type { Turn } from './turns';
import { acrossOf, rowOf, seated, sitIn } from './sit';

/** Friends in a coaster's train, in what they wear (docs/plans/theme-park.md, "Riding together"). */

export interface Sitter {
  id: number;
  seat: number;
  hands: boolean;
  /** Since when they are on their way, and when their hands went out and back (ms), as their page told (`Heard`). */
  since?: number | undefined;
  turns?: readonly Turn[];
  /** How they drive (`rides/wheels.ts`). */
  drove?: Drove | null;
  look: Look;
  shirt: string;
}

export interface Known {
  p: Person;
  wears: string;
  /** How far up their hands are (0 to 1), and how long they still wave (s: whoever sits down does). */
  up: number;
  wave: number;
  across: number;
  /** The hand that has the balloons: the one away from the player beside them (1: the one on their right). */
  hand: 1 | -1;
  /** On their way into the seat, or out of it; and where they sat then. */
  way: Way | null;
  sat?: Matrix4;
}

/**
 * How many people may be dressed for one picture. (It takes a phone a while for each: so for the player who gets on, one
 * after another while the camera is on its way there, `ParkSeat`.)
 * `waits`: somebody still does.
 */
export const dressing = { most: Infinity, waits: false };

/** Everybody on a ride but the player, each in what they wear; `put` says where they sit. */
export class People {
  readonly group = new Group();
  private readonly known = new Map<number, Known>();
  private readonly balloons = new Balloons();
  /** (Whoever sits there as this page first sees the ride has sat there all along.) */
  private begun = false;

  /** `floats`: it is on its way, in the open: a friend who comes or goes now does so by balloons. */
  show(
    all: readonly Sitter[],
    dt: number,
    put: (o: Sitter, m: Known, k: number) => void,
    floats = false,
  ): void {
    const seen = new Set<number>();
    let [dressed, later] = [0, false];
    for (const o of all) {
      seen.add(o.id);
      const wears = JSON.stringify([o.look, o.shirt]);
      let m = this.known.get(o.id);
      if (m?.wears !== wears) {
        if (++dressed > dressing.most) {
          later = true;
          continue;
        }
        m?.p.dispose();
        const p = seated(o.look, o.shirt);
        const comes =
          !m && this.begun && dt > 0
            ? { t: 0, floats: floats && !isGuest(o.id), off: false }
            : (m?.way ?? null);
        m = { p, wears, up: 0, across: NaN, wave: m ? 0 : 1.6, hand: -1, way: comes };
        this.known.set(o.id, m);
        this.group.add(p.group);
      }
      // (Off, and on again before they were gone.)
      if (m.way?.off) m.way = null;
      const k = dt ? 1 - Math.exp(-dt * 7) : 1;
      m.up += ((o.hands ? 1 : 0) - m.up) * k;
      m.wave = m.way?.floats ? HOLDS : Math.max(0, m.wave - dt);
      put(o, m, k);
      if (m.way) this.moves(o.id, m, m.way, dt);
    }
    for (const [id, m] of this.known) {
      if (seen.has(id)) continue;
      m.way = m.way?.off ? m.way : dt > 0 ? { t: 0, floats: floats && !isGuest(id), off: true } : null;
      if (m.way) {
        if (m.way.t) m.p.group.matrix.copy(m.sat!);
        else m.sat = m.p.group.matrix.clone();
        this.moves(id, m, m.way, dt);
      }
      if (m.way) continue;
      this.balloons.drop(id, null);
      m.p.dispose();
      this.known.delete(id);
    }
    this.balloons.frame(dt);
    if (this.balloons.count && !this.balloons.group.parent) this.group.add(this.balloons.group);
    else if (!this.balloons.count) this.balloons.group.removeFromParent();
    dressing.waits = later;
    this.begun ||= !later;
  }

  /** Somebody as they are drawn just now. */
  of(id: number): Person | undefined {
    return this.known.get(id)?.p;
  }

  /** A moment on somebody's way in or out; at the end of it there is none any more. */
  private moves(id: number, m: Known, w: Way, dt: number): void {
    const { matrix } = m.p.group;
    m.p.group.matrixWorldNeedsUpdate = true;
    w.t += dt;
    if (w.t >= longOf(w)) {
      m.way = null;
      if (!w.off) this.balloons.drop(id, matrix, m.hand);
      return;
    }
    onTheWay(matrix, w);
    if (w.floats) this.balloons.hold(id, matrix, wayOf(w).size, m.hand);
  }

  dispose(): void {
    for (const { p } of this.known.values()) p.dispose();
    this.known.clear();
    this.balloons.dispose();
    this.group.removeFromParent();
  }
}

export class Crew {
  private readonly people = new People();
  readonly group = this.people.group;

  of(id: number): Person | undefined {
    return this.people.of(id);
  }

  /** How many cars from the front they take up. */
  static rows(all: Iterable<Pick<Sitter, 'seat'>>): number {
    let most = 0;
    for (const o of all) most = Math.max(most, rowOf(o.seat) + 1);
    return most;
  }

  /**
   * Everybody where they sit, the train's middle `s` metres along. `mine`: the player's own seat, if this is their train;
   * seen from there (`eyes`), whoever is beside them leans forward, so that they are in sight.
   */
  show(
    all: readonly Sitter[],
    track: Track,
    s: number,
    dt: number,
    time: number,
    mine = -1,
    eyes = false,
  ): void {
    const seats = [mine, ...all.map((o) => o.seat)];
    this.people.show(all, dt, (o, m, k) => {
      const row = rowOf(o.seat);
      const to = acrossOf(o.seat, seats.filter((q) => q >= 0 && rowOf(q) === row).length > 1);
      m.across = Number.isNaN(m.across) ? to : m.across + (to - m.across) * k;
      const as = { row, across: m.across, up: m.up, time, wave: m.wave };
      if (eyes && rowOf(mine) === row) asSeen(m.p, track, s, as);
      else sitIn(m.p, track, s, as);
    });
  }

  dispose(): void {
    this.people.dispose();
  }
}

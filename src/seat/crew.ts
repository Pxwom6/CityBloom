import { Group } from 'three';
import type { Look } from '../look/look';
import type { Person } from '../look/person';
import type { Track } from '../sim/park/track';
import { asSeen } from './neighbour';
import { acrossOf, rowOf, seated, sitIn } from './sit';

/** Friends in a coaster's train, in what they wear (docs/plans/theme-park.md, "Riding together"). */

export interface Sitter {
  id: number;
  seat: number;
  hands: boolean;
  look: Look;
  shirt: string;
}

export class Crew {
  readonly group = new Group();
  private readonly people = new Map<
    number,
    { p: Person; wears: string; up: number; across: number; wave: number }
  >();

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
    const seen = new Set<number>();
    for (const o of all) {
      seen.add(o.id);
      const wears = JSON.stringify([o.look, o.shirt]);
      let m = this.people.get(o.id);
      if (m?.wears !== wears) {
        m?.p.dispose();
        const p = seated(o.look, o.shirt);
        // (Whoever sits down waves.)
        m = { p, wears, up: 0, across: NaN, wave: m ? 0 : 1.6 };
        this.people.set(o.id, m);
        this.group.add(p.group);
      }
      const row = rowOf(o.seat);
      const to = acrossOf(o.seat, seats.filter((q) => q >= 0 && rowOf(q) === row).length > 1);
      const k = dt ? 1 - Math.exp(-dt * 7) : 1;
      m.across = Number.isNaN(m.across) ? to : m.across + (to - m.across) * k;
      m.up += ((o.hands ? 1 : 0) - m.up) * k;
      m.wave = Math.max(0, m.wave - dt);
      const beside = eyes && rowOf(mine) === row;
      const as = { row, across: m.across, up: m.up, time, wave: m.wave };
      if (beside) asSeen(m.p, track, s, as);
      else sitIn(m.p, track, s, as);
    }
    for (const [id, m] of this.people)
      if (!seen.has(id)) {
        m.p.dispose();
        this.people.delete(id);
      }
  }

  dispose(): void {
    for (const { p } of this.people.values()) p.dispose();
    this.people.clear();
    this.group.removeFromParent();
  }
}

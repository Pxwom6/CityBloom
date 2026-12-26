import { Group, Matrix4 } from 'three';
import type { Look } from '../look/look';
import { JOINTS } from '../look/body';
import { Person } from '../look/person';
import { byLamps, carMatrix } from '../render/parkTrain';
import { along, TRAIN, type Track } from '../sim/park/track';
import { LEAD } from './moments';

/** Friends in a coaster's train, in what they wear (docs/plans/theme-park.md, "Riding together"). */

/** From the middle of a car to either of its two seats (m). */
export const ASIDE = 0.37;
/** Which car a seat is in, and where across it they sit: in the middle, if they have it to themselves. */
export const rowOf = (seat: number): number => seat >> 1;
export const acrossOf = (seat: number, shared: boolean): number => (shared ? (seat % 2 ? ASIDE : -ASIDE) : 0);

/** The track's lamps on them after dark (a dashboard's light is 1). */
const GLOW = 2.2;

const AT = new Matrix4();
const PLACE = new Matrix4();

/**
 * How whoever is beside a player sits, as that player sees them: a little ahead (m), or they'd be out of sight, and less
 * so in a hat wider than a straw one (`brim`: m from the middle), or it would be all there is to see. Their near arm goes
 * up straighter than the other, or it would be up before the player's own nose.
 */
const NEXT = { ahead: 0.38, brim: 0.44, less: 1.6, arm: 0.2 };

/**
 * Somebody sat in a car of a train whose middle is `s` metres along; `up`: how far up their arms are (0 to 1). `near`: the
 * player who sees them sits to their left (-1) or right (1).
 */
export function sitIn(
  p: Person,
  track: Track,
  s: number,
  to: { row: number; across: number; up: number; time: number; wave?: number; ahead?: number; near?: number },
): void {
  const { up, time, near = 0 } = to;
  const spread = (side: number) => (side === near ? NEXT.arm : 0.34) * up;
  p.joint('legL', 1.5);
  p.joint('legR', 1.5);
  // (Right up and a little apart, or they are over their own face; and never quite still.)
  const sway = time ? Math.sin(time * 9 + to.row * 2.1 + to.across * 5) * 0.12 * up : 0;
  const arm = 1 + 2 * up;
  // (`armL` is on the right of somebody who looks ahead.)
  p.joint('armL', arm + sway, spread(1));
  p.joint('armR', to.wave ? 2.7 : arm - sway, to.wave ? -0.35 + Math.sin(to.wave * 13) * 0.35 : -spread(-1));
  p.glow(byLamps.value * GLOW);
  p.moved({ speed: 3, air: false, sit: true, time: time || 1 });
  carMatrix(track, along(track, s + LEAD - to.row * TRAIN.gap), AT);
  // (A person faces +x, a car −z; their hips on its seat.)
  AT.multiply(PLACE.makeRotationY(Math.PI / 2).setPosition(to.across, 0.06, 0.34 - (to.ahead ?? 0)));
  p.group.matrix.copy(AT);
  p.group.matrixWorldNeedsUpdate = true;
}

/** Whoever has the other half of the seat, out of the corner of the player's eye. */
export function asSeen(p: Person, track: Track, s: number, to: Parameters<typeof sitIn>[3]): void {
  const ahead = NEXT.ahead - NEXT.less * Math.max(0, brimOf(p) - NEXT.brim);
  sitIn(p, track, s, { ...to, ahead, near: -Math.sign(to.across) });
}
/**
 * How much of a hat they have on (m from the middle): as far as it reaches to the front and side at once, as a brim does.
 * Horns only stick out to the side, and count for a bit less.
 */
function brimOf(p: Person): number {
  let wide = BRIMS.get(p);
  if (wide !== undefined) return wide;
  const { position: at, skinIndex: joint } = p.mesh.geometry.attributes;
  const head = JOINTS.indexOf('head');
  wide = 0;
  for (let i = 0; i < at!.count; i++) {
    if (joint!.getX(i) !== head) continue;
    const side = Math.abs(at!.getZ(i));
    wide = Math.max(wide, (at!.getX(i) + side) * Math.SQRT1_2, side * 0.87);
  }
  BRIMS.set(p, wide);
  return wide;
}
const BRIMS = new WeakMap<Person, number>();

export function seated(look: Look, shirt: string): Person {
  const p = new Person(look, shirt);
  p.group.matrixAutoUpdate = false;
  return p;
}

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

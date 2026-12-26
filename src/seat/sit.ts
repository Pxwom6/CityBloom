import { Matrix4 } from 'three';
import type { Look } from '../look/look';
import { Person } from '../look/person';
import { byLamps, carMatrix } from '../render/parkTrain';
import { along, TRAIN, type Track } from '../sim/park/track';
import { LEAD } from './moments';

/** How somebody sits in a coaster's car. */

/** From the middle of a car to either of its two seats (m). */
export const ASIDE = 0.37;
/** Which car a seat is in, and where across it they sit: in the middle, if they have it to themselves. */
export const rowOf = (seat: number): number => seat >> 1;
export const acrossOf = (seat: number, shared: boolean): number => (shared ? (seat % 2 ? ASIDE : -ASIDE) : 0);

/** The track's lamps on them after dark (a dashboard's light is 1). */
export const GLOW = 2.2;

const AT = new Matrix4();
const PLACE = new Matrix4();

/** An arm up and waving (`side`: 1 the one on their right, -1 the other), so long as `wave` runs down (s). */
export function waveWith(p: Person, side: 1 | -1, wave: number): void {
  p.joint(side > 0 ? 'armL' : 'armR', 2.7, side * (0.35 - Math.sin(wave * 13) * 0.35));
}

/** Next to the player an arm goes up straighter than this wide apart (`near`), or it would be up before their own nose. */
const NEAR_ARM = 0.2;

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
  const spread = (side: number) => (side === near ? NEAR_ARM : 0.34) * up;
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

export function seated(look: Look, shirt: string): Person {
  const p = new Person(look, shirt);
  p.group.matrixAutoUpdate = false;
  return p;
}

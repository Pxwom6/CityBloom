import { Quaternion, Vector3 } from 'three';
import { FRONT } from '../render/parkTrain';
import { along, spotAt, TRAIN, type Track } from '../sim/park/track';
import { ASIDE } from './sit';
import { LEAD } from './moments';

/**
 * What a player on a coaster sees out of: where their eyes are and which way they look, in the coaster's own metres.
 * With a friend beside them there is a little more room between the two than a toy car has, or a top hat would be all
 * there is to see (tests/park/beside.test.ts holds it to that, in everything the wardrobe has).
 */

/** The view (degrees, upright), and how much wider it gets flat out. */
export const FOV = { wide: 62, tall: 80, fast: 11 };
/**
 * With somebody beside them: a little further back (m) and to their own side (a share of what they sit off the middle),
 * seeing a little wider (degrees) and a touch outwards (radians).
 */
const BESIDE = { back: 0.12, aside: 0.1, wider: 8, out: 0.05 };
/** Behind the front row there is no big head to look over (m). */
const HIGH = 1.85;

/** 0: they have the seat to themselves; 1: somebody has the other half of it. */
export const shares = (across: number): number => Math.min(1, Math.abs(across) / ASIDE);

export interface Eyes {
  at: Vector3;
  look: Vector3;
  up: Vector3;
  /** To their right: the three stand square. */
  side: Vector3;
}
const FORE = new Vector3();

export const eyesFor = (): Eyes => ({
  ...{ at: new Vector3(), look: new Vector3(), up: new Vector3(), side: new Vector3() },
});

/** Up and to the side, square to where they look. */
export function square(e: Eyes): Eyes {
  e.side.crossVectors(e.look, e.up).normalize();
  e.up.crossVectors(e.side, e.look);
  return e;
}

const TURN = new Quaternion();
/** Their head turned so far to the right about the way up, and then so far up (radians). */
export function turnHead(e: Eyes, right: number, up: number): void {
  e.look.applyQuaternion(TURN.setFromAxisAngle(e.up, -right));
  e.side.applyQuaternion(TURN);
  e.look.applyQuaternion(TURN.setFromAxisAngle(e.side, up));
  e.up.applyQuaternion(TURN);
}

/** From this row, so far across the car (m; to the right), the train's middle `s` metres along; `high`: over the front car's nose. */
export function eyesOf(track: Track, s: number, row: number, across: number, high: number, out: Eyes): Eyes {
  const { at, look, up, side } = out;
  const both = shares(across);
  const front = along(track, s + LEAD + FRONT.back - row * TRAIN.gap);
  const p = spotAt(track, along(track, front - BESIDE.back * both));
  const q = spotAt(track, along(track, front + FRONT.ahead));
  const off = across * (1 + BESIDE.aside * both);
  const h = row ? HIGH : high;
  at.set(...p.at).addScaledVector(up.set(...p.up), h);
  at.addScaledVector(side.crossVectors(FORE.set(...p.way), up).normalize(), off);
  look.set(...q.at).addScaledVector(up.set(...q.up), h * 0.75);
  look.addScaledVector(side.crossVectors(FORE.set(...q.way), up).normalize(), off);
  look.sub(at).normalize();
  up.set(...p.up);
  return square(out);
}

const HEAD = eyesFor();
/**
 * How far off the car's own nose they look (radians): round to the right, as into a bend that goes there; and down, as over
 * the top of a hill.
 */
export function turnedBy(track: Track, s: number, row: number): { round: number; down: number } {
  const { look } = eyesOf(track, s, row, 0, HIGH, HEAD);
  const p = spotAt(track, along(track, s + LEAD + FRONT.back - row * TRAIN.gap));
  const up = HEAD.up.set(...p.up);
  FORE.set(...p.way);
  const down = Math.asin(Math.min(1, Math.max(-1, -look.dot(up))));
  return { round: Math.atan2(look.dot(HEAD.side.crossVectors(FORE, up)), look.dot(FORE)), down };
}

/** How far round they look by themselves (radians to the right): a touch away from whoever is beside them. */
export const outwards = (across: number): number => Math.sign(across) * BESIDE.out * shares(across);

/** The view for a picture this wide for its height (degrees, upright). */
export const viewOf = (aspect: number, across: number): number =>
  aspect > 1 ? FOV.wide + BESIDE.wider * shares(across) : FOV.tall;

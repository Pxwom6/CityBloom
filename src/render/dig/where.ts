import { FINDS, PIT_STATES } from '../../data/dig';
import type { CivicData } from '../../sim/protocol';
import { buildingYaw } from '../buildings';
import { KINDS } from './finds';
import { toCity } from './hole';

type Dug = Pick<NonNullable<CivicData['dig']>, 'find' | 'state' | 'free'>;

/** Pieces there are in this state (none once the hall goes up). */
export const piecesOf = (d: Dug): number => (d.state > PIT_STATES ? 0 : FINDS[d.find].pieces[d.state - 1]!);

/**
 * The first piece of a pit that nobody has freed yet; null: all of them are out. Friends at it at once begin from either
 * end, the second (`nth` 1) with the last, and only the last one of all is everybody's.
 */
export function nextPiece(d: Dug, nth = 0): number | null {
  const left: number[] = [];
  for (let piece = 0; piece < piecesOf(d); piece++) if (!(d.free & (1 << piece))) left.push(piece);
  const k = Math.min(nth >> 1, left.length - 1);
  return left.at(nth & 1 ? -1 - k : k) ?? null;
}
/** Which piece the diggers are at: the last there is (`digHour`). */
export function lastPiece(d: Dug): number | null {
  for (let k = piecesOf(d) - 1; k >= 0; k--) if (!(d.free & (1 << k))) return k;
  return null;
}

/** Where somebody who asks to go down into the pit is put: by the next piece, or before what has come out. */
export function standBy(c: CivicData): { x: number; z: number; facing: number } {
  const at = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const d = c.dig!;
  const [u, v, way] = KINDS[d.find].standBy(d.state, nextPiece(d));
  const p = toCity(at, u, v);
  const q = toCity(at, u + Math.cos(way), v + Math.sin(way));
  return { x: p.x, z: p.z, facing: Math.atan2(q.z - p.z, q.x - p.x) };
}

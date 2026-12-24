import { facing } from './shapes';

/** A little to one side of a wall, as the first view of a building is. */
const ASIDE = 0.5;

/**
 * The turn of the view (radians) that shows a wall which looks away from the player, the short way round; null for
 * one they see already. A tapped shop window goes where there is room, and that can be the far side of the house: all
 * there was of it then was its blue outline, drawn through the walls as if it hung in the air.
 */
export function comeRound(yaw: number, turn: number): number | null {
  const [nx, nz] = facing(turn);
  if (nx * -Math.sin(yaw) + nz * -Math.cos(yaw) > 0.1) return null;
  const flat = Math.atan2(-nx, -nz);
  const by = (to: number) => Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw));
  const [a, b] = [by(flat - ASIDE), by(flat + ASIDE)];
  return yaw + (Math.abs(a) <= Math.abs(b) ? a : b);
}

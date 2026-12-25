import type { Piece } from './piece';

/**
 * A piece's settings, read from anything. By themselves, away from the pieces: the rooms' furniture is set the same
 * way, and a door somebody opens has no use for four hundred kilobytes of walls, cranes and roofs.
 */

export type Setting = number | string | boolean;

/** Places snap to 5 cm: fine enough to set a window in its bay, coarse enough that pieces meet. */
export const SNAP = 0.05;
export const snap = (v: number, step: number) => Math.round(Math.round(v / step) * step * 1e4) / 1e4;

export const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A piece's settings from anything: unknown ones dropped, the rest brought into range and on to their steps. */
export function readSettings(piece: Pick<Piece, 'params'>, given: unknown): Record<string, Setting> {
  const from = given && typeof given === 'object' ? (given as Record<string, unknown>) : {};
  const out: Record<string, Setting> = {};
  for (const [key, p] of Object.entries(piece.params)) {
    const v = Object.hasOwn(from, key) ? from[key] : undefined;
    if (p.kind === 'yes') out[key] = typeof v === 'boolean' ? v : p.def;
    else if (p.kind === 'pick') out[key] = typeof v === 'string' && p.of.includes(v) ? v : p.def;
    else {
      const n = num(v) ? Math.min(p.max, Math.max(p.min, v)) : p.def;
      out[key] = p.kind === 'count' ? Math.round(n) : snap(n, p.step);
    }
  }
  return out;
}

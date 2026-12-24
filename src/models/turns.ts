import { cos, hypot, sin } from './maths';
import type { Turn } from './baked';

/**
 * Parts that turn, as plain data: put somewhere else, read from a file nobody can vouch for, and turned. The shader
 * that turns them in the city (src/render/turning.ts) does the same sum as `turned`, and a browser test holds the two
 * to each other.
 */

/** As `Turn`, with what carries it itself in the place of a number. */
export type PartTurn = Omit<Turn, 'on'> & { on?: PartTurn };

/** The fastest anything turns (turns a minute): quicker than this it is a flicker, not a wheel. */
export const FASTEST = 30;
/** … and the widest it swings, for what goes round a few times one way and then the other (radians). */
const WIDEST = 20;
/** Turns within turns: a cabin on a wheel, a ring in a ring in a ring. */
export const DEEPEST = 3;

type P3 = [number, number, number];
const TAU = Math.PI * 2;

/** Where something is put: mirrored left to right, made larger, turned (as a building is by its yaw), and set down. */
export interface Putting {
  at: P3;
  /** The angle, with its cosine and sine as whoever moves the triangles reckons them. */
  angle: number;
  c: number;
  s: number;
  flip?: boolean;
  scale?: number;
}

/**
 * A turn put where its part is put. Mirrored, a wheel goes round the other way, as it does in a mirror; a clock's hand
 * still goes clockwise, and what it says at rest is read from the other side.
 */
export function putTurn<T extends Omit<Turn, 'on'>>(t: T, p: Putting): T {
  const f = p.flip ? -1 : 1;
  const k = p.scale ?? 1;
  const [x, y, z] = [t.at[0] * f * k, t.at[1] * k, t.at[2] * k];
  const [ax, ay, az] = [t.axis[0] * f, t.axis[1], t.axis[2]];
  const out: T = {
    ...t,
    at: [x * p.c + z * p.s + p.at[0], y + p.at[1], -x * p.s + z * p.c + p.at[2]],
    axis: [ax * p.c + az * p.s, ay, -ax * p.s + az * p.c],
  };
  if (p.flip && t.by !== 'hour') out.rate = -t.rate;
  if (t.rest !== undefined) {
    if (t.by === 'hour') out.rest = t.rest * f;
    else out.rest = (p.flip ? Math.PI - t.rest : t.rest) - p.angle;
  }
  return out;
}

/** Numbers short enough to be the same in a file and on a device: a pivot to the millimetre. */
export function tidyTurn(t: PartTurn): PartTurn {
  const r = (v: number, k: number) => Math.round(v * k) / k || 0;
  const l = hypot(t.axis[0], t.axis[1], t.axis[2]) || 1;
  return {
    at: t.at.map((v) => r(v, 1e3)) as P3,
    axis: t.axis.map((v) => r(v / l, 1e6)) as P3,
    by: t.by,
    rate: r(t.rate, 1e6),
    ...(t.swing === undefined ? {} : { swing: r(t.swing, 1e4) }),
    ...(t.rest === undefined ? {} : { rest: r(t.rest - TAU * Math.round(t.rest / TAU), 1e4) }),
    ...(t.level ? { level: true as const } : {}),
    ...(t.on ? { on: t.on } : {}),
  };
}

/**
 * A turn from a file that may be a stranger's: every number a number and in range, or none at all.
 * (No quicker than `FASTEST`, no deeper than `DEEPEST`.)
 */
export function readTurn(v: unknown, deep = 1): PartTurn | undefined {
  if (!v || typeof v !== 'object' || deep > DEEPEST) return undefined;
  const o = v as Record<string, unknown>;
  const num = (x: unknown, most: number): x is number =>
    typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= most;
  const three = (x: unknown, most: number): x is P3 =>
    Array.isArray(x) && x.length === 3 && x.every((c) => num(c, most));
  if (!three(o.at, 1000) || !three(o.axis, 1.001) || !num(o.rate, FASTEST)) return undefined;
  if (Math.abs(hypot(o.axis[0], o.axis[1], o.axis[2]) - 1) > 1e-3) return undefined;
  if (o.by !== 'power' && o.by !== 'wind' && o.by !== 'hour' && o.by !== 'vane') return undefined;
  if (o.swing !== undefined && !num(o.swing, WIDEST)) return undefined;
  if (o.swing !== undefined && Math.abs(o.swing * o.rate) > FASTEST) return undefined;
  if (o.rest !== undefined && !num(o.rest, TAU)) return undefined;
  const on = o.on === undefined ? undefined : readTurn(o.on, deep + 1);
  if (o.on !== undefined && !on) return undefined;
  return {
    at: [...o.at],
    axis: [...o.axis],
    by: o.by,
    rate: o.rate,
    ...(o.swing === undefined ? {} : { swing: o.swing }),
    ...(o.rest === undefined ? {} : { rest: o.rest }),
    ...(o.level === true ? { level: true as const } : {}),
    ...(on ? { on } : {}),
  };
}

/**
 * The turns of many parts in one list, each once, what carries another before it. The function gives a part's number
 * in it (1 first; 0 for one that stands still, and past `most`: a byte says which, so a player's three-hundredth
 * pinwheel doesn't go round).
 */
export function turnList(turns: Turn[], most = 255): (t: PartTurn | undefined) => number {
  const had = new Map<string, number>();
  const number = (t: PartTurn | undefined): number => {
    if (!t) return 0;
    const { on, ...own } = t;
    const by = number(on);
    // (What is carried by one there was no room for can't turn in its place either.)
    if (on && !by) return 0;
    const it: Turn = { ...own, ...(by ? { on: by } : {}) };
    const key = JSON.stringify(it);
    let n = had.get(key);
    if (n === undefined) had.set(key, (n = turns.length < most ? turns.push(it) : 0));
    return n;
  };
  return number;
}

/** A point turned by an angle about an axle, the right-hand way. */
export function turned(p: P3, at: P3, axis: P3, angle: number): P3 {
  const [c, s] = [cos(angle), sin(angle)];
  const [x, y, z] = [p[0] - at[0], p[1] - at[1], p[2] - at[2]];
  const [i, j, k] = axis;
  const d = (i * x + j * y + k * z) * (1 - c);
  return [
    x * c + (j * z - k * y) * s + i * d + at[0],
    y * c + (k * x - i * z) * s + j * d + at[1],
    z * c + (i * y - j * x) * s + k * d + at[2],
  ];
}

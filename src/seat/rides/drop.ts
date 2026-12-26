import { Way } from './way';

/**
 * The way of the drop tower (docs/plans/theme-park.md, "The other rides, sat in"): slowly up and once round for a look,
 * a held breath at the very top, a clunk and a hand's breadth down that isn't it yet, and then it is. A cushion of air
 * catches the ring and throws it up again, a little less each time, and it is let down to where it began. Everybody on
 * it works out where it is from when it set out, so this is all there is to know. Pure.
 */

/** How high the middle of its ring is (m over the ground the tower stands on), where people get on and at the top. */
export const RING = { low: 2.7, high: 21.6 } as const;
const G = 9.81;

/** Up: m/s, and how long it takes to come to that (s). */
const CLIMB = { pace: 1.15, ease: 1.6 };
/** The wait at the top (s), the dip that isn't it yet (m, s), and the wait after that. */
const TOP = { wait: 3.4, dip: 0.3, dips: 0.48, after: 1.2 };
/** The middle of the ring where the air begins to catch it (m), and how fast it is thrown up again each time (m/s). */
const CATCH = { y: 6.9, up: [9, 4.6], long: [1.15, 1, 1.1], ends: 0.9 };
const DOWN = { pace: 1.2, ease: 1, rest: 0.7 };

interface Piece {
  t: number;
  long: number;
  /** How high it is, so many seconds into this piece. */
  y: (s: number) => number;
}

const smooth = (u: number) => u * u * (3 - 2 * u);

function pieces(): { all: Piece[]; falls: number; caught: number[]; seconds: number } {
  const all: Piece[] = [];
  let t = 0;
  const add = (long: number, y: Piece['y']) => {
    all.push({ t, long, y });
    t += long;
  };
  const { low, high } = RING;
  const climb = new Way([{ to: high - low, ...CLIMB }]);
  add(climb.seconds, (s) => low + climb.at(s));
  add(TOP.wait, () => high);
  add(TOP.dips, (s) => high - TOP.dip * smooth(s / TOP.dips));
  const edge = high - TOP.dip;
  add(TOP.after, () => edge);
  const falls = t;
  const fall = Math.sqrt((2 * (edge - CATCH.y)) / G);
  add(fall, (s) => edge - (G * s * s) / 2);
  let v = G * fall;
  const caught: number[] = [];
  CATCH.long.forEach((long, i) => {
    caught.push(t);
    const [into, out] = [v, CATCH.up[i] ?? 0];
    const last = i === CATCH.long.length - 1 ? CATCH.ends : 0;
    // (In with one speed, out with the other, and no corner between: a spring of air.)
    add(long, (s) => {
      const u = s / long;
      return CATCH.y - last * smooth(u) - long * (into * u * (1 - u) ** 2 + out * u * u * (1 - u));
    });
    if (out) add((2 * out) / G, (s) => CATCH.y + out * s - (G * s * s) / 2);
    v = out;
  });
  const from = CATCH.y - CATCH.ends;
  const down = new Way([{ to: from - low, ...DOWN }, { wait: DOWN.rest }]);
  add(down.seconds, (s) => from - down.at(s));
  return { all, falls, caught, seconds: t };
}
const MADE = pieces();

/** Seconds from standing to standing; when it falls, and when the air catches it (three times). */
export const DROP = { seconds: MADE.seconds, falls: MADE.falls, caught: MADE.caught } as const;
/** When it is at the top, when it dips, and when the photo is taken: well into the fall. */
export const DROP_TOP = MADE.all[1]!.t;
export const DROP_DIP = MADE.all[2]!.t;
export const DROP_PHOTO = DROP.falls + 0.8;
/** How far straight down it goes at once (m). */
export const FALL = RING.high - TOP.dip - CATCH.y;

/** How high the middle of the ring is, `t` seconds after it set out (m). */
export function ringAt(t: number): number {
  const p = MADE.all.findLast((q) => t >= q.t) ?? MADE.all[0]!;
  return p.y(Math.min(p.long, Math.max(0, t - p.t)));
}
/** How fast it goes (m/s; up is more than nothing). */
export function paceAt(t: number, h = 0.02): number {
  return (ringAt(t + h) - ringAt(t - h)) / (2 * h);
}
/** How heavy somebody on it feels: 1 as ever, 0 nothing at all, more where the air catches them. */
export function weightAt(t: number, h = 0.03): number {
  return 1 + (ringAt(t + h) + ringAt(t - h) - 2 * ringAt(t)) / (h * h) / G;
}

/** Once round on the way up, for a look at everything; it begins and ends facing the town (0 to 1). */
const ROUND = new Way([{ to: 1, pace: 1 / 14, ease: 2.6 }]);
export const lookRound = (t: number): number => ROUND.at(Math.max(0, t - 0.8));

/** With a friend beside them they look a little that way as they go up (0 to 1), until they look at each other at the top. */
export function peekAt(t: number): number {
  const s = t - DROP_TOP - 0.9;
  return smooth(Math.min(1, Math.max(0, (t - 0.6) / 2))) * (1 - smooth(Math.min(1, Math.max(0, s / 0.55))));
}

/** Up there, when there is a friend beside them: a look at each other before it goes (0 to 1). */
export function glanceAt(t: number): number {
  const s = t - DROP_TOP - 0.9;
  return s < 0 || s > 2 ? 0 : smooth(Math.min(1, s / 0.55)) * smooth(Math.min(1, (2 - s) / 0.55));
}

import type { V3 } from '../../models/kit/geometry';
import { Chute, GATES, HEAP, LINES, SKELTER } from '../../models/park/chute';
import { lineOf, outerAt, RACE, SEATS, startOf, type Mat } from './race';

/**
 * Where everybody on the helter-skelter is (docs/plans/theme-park.md, "The helter-skelter"): in the queue under the slide, on
 * the stairs inside, on a mat, in the air over the cushions, in them, and on the way back to the queue. In the ride's own
 * metres, and pure: from the ride's time and how the race stands (`race.ts`).
 */

const TAU = Math.PI * 2;
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const clamp = (u: number) => Math.min(1, Math.max(0, u));
export const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** So high over the ground is the step the tower stands on; and what they stand on at the top. */
export const FLOOR = 0.25;
const TOP = SKELTER.h + 0.14;
/** The stairs go round from the one door to the other (radians). */
export const STAIRS = GATES.top + TAU - GATES.foot;
/** One behind the other (m; the last four stand closer), so fast (m/s). */
const behind = (seat: number): number => {
  const n = lineOf(seat);
  return 0.95 * Math.min(n, 3) + 0.6 * Math.max(0, n - 3);
};
const RUNS = 1.95;
/** From the door at the top onto their mat; from the end of the chute into the cushions; and up out of those (s). */
export const HOPS = 0.85;
export const FLIES = 0.62;

export type How = 'stands' | 'climbs' | 'hops' | 'sits' | 'flies' | 'sinks' | 'runs';
export interface Spot {
  /** Where their feet are; sitting, where their mat is. */
  at: V3;
  /** Which way they face (radians from +x towards +z). */
  way: number;
  /** How steeply down it goes ahead, and how far it leans to their right (m for every one). */
  down: number;
  roll: number;
  how: How;
  /** How far into that they are (0 to 1), where it has an end. */
  into: number;
  /** How fast their legs go (m/s). */
  pace: number;
}
export const spot = (): Spot => ({
  ...{ at: [0, 0, 0], way: 0, down: 0, roll: 0, how: 'stands', into: 0, pace: 0 },
});

// ---- the way up: how far round the tower's middle they are, from the foot of the stairs on (radians)

const chute = new Chute();
/** How far from the middle they walk there. */
function wide(round: number): number {
  const inside = chute.wall(high(round)) - 0.78;
  if (round < -0.7) return 3.95;
  if (round < 0.5) {
    const k = clamp((round + 0.7) / 1.2);
    return mix(3.95, inside, smooth(k));
  }
  const left = STAIRS - round;
  return left < 0.5 ? mix(SKELTER.neck + 0.25, inside, smooth(clamp(left / 0.5))) : inside;
}
/** And how high: the last bit is level. */
export function high(round: number): number {
  return FLOOR + (TOP - FLOOR) * clamp((round - 0.35) / (STAIRS - 1.05));
}
const about = (round: number, r: number, y: number): V3 => [Math.cos(round) * r, y, -Math.sin(round) * r];

const N = 900;
const FROM = -2.1;
/** How far they have walked (m along the ground) by so far round. */
const WALKED = (() => {
  const s = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const [a, b] = [i - 1, i].map((k) => {
      const q = FROM + ((STAIRS - FROM) * k) / N;
      return about(q, wide(q), 0);
    }) as [V3, V3];
    s[i] = s[i - 1]! + Math.hypot(b[0] - a[0], b[2] - a[2]);
  }
  return s;
})();
const roundAt = (walked: number): number => {
  let [a, b] = [0, N];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (WALKED[m]! <= walked) a = m;
    else b = m;
  }
  const k = clamp((walked - WALKED[a]!) / (WALKED[b]! - WALKED[a]!));
  return FROM + ((STAIRS - FROM) * (a + k)) / N;
};
const walkedBy = (round: number): number => {
  const k = ((round - FROM) / (STAIRS - FROM)) * N;
  const a = Math.min(N - 1, Math.floor(k));
  return mix(WALKED[a]!, WALKED[a + 1]!, k - a);
};
/** Where the first of the queue stands. */
const FIRST = walkedBy(-0.65);
const ALL = WALKED[N]! - FIRST;

/** How far the first of them has gone so many seconds into the round (m). */
const gone = (t: number): number => {
  const s = Math.max(0, t - RACE.up);
  return s < 0.6 ? (RUNS * s * s) / 1.2 : RUNS * (s - 0.3);
};
/** When whoever has this seat is out at the top (s into the round). */
export const outAt = (seat: number): number => RACE.up + 0.3 + (ALL + behind(seat)) / RUNS;

/** In the queue, or on the stairs. */
function climbs(seat: number, t: number, out: Spot): void {
  const back = behind(seat);
  const walked = FIRST - back + Math.min(gone(t), ALL + back);
  const round = roundAt(walked);
  const d = 0.02;
  const [p, q] = [about(round - d, wide(round - d), 0), about(round + d, wide(round + d), 0)];
  out.at = about(round, wide(round), high(round));
  out.way = Math.atan2(q[2] - p[2], q[0] - p[0]);
  out.how = t > RACE.up ? 'climbs' : 'stands';
  out.pace = t > RACE.up ? Math.min(1, (t - RACE.up) / 0.6) * RUNS : 0;
}

/** On the chute: so many metres from the start, between the inner line (0) and the outer (1). */
function slides(s: number, line: number, out: Spot): void {
  const c = chute.at(s, line);
  Object.assign(out, { at: c.at, way: c.way, down: c.down, roll: c.roll, how: 'sits', pace: 0 });
}
/** Where the how-manieth of them comes down in the cushions: the first in the middle. */
export function landsAt(place: number): V3 {
  if (place < 2) return [HEAP.x + 0.42, 0.5, HEAP.z];
  const a = (place - 2) * ((TAU * 3) / 7) + 0.5;
  return [HEAP.x + 0.1 + Math.cos(a) * 1.16, 0.34, HEAP.z + Math.sin(a) * 1.16];
}

const [A, B] = [spot(), spot()];
/**
 * Where whoever has this seat is. `late`: so far on since the race's last step (s), for a picture between two of them; `t`:
 * the ride's own time.
 */
export function whereIs(seat: number, t: number, m: Readonly<Mat>, late: number, out: Spot): Spot {
  out.down = out.roll = out.into = out.pace = 0;
  const up = outAt(seat);
  if (t < up) {
    climbs(seat, t, out);
    return out;
  }
  if (!m.done) {
    if (t >= RACE.go) slides(m.s + m.v * late, m.line, out);
    else {
      slides(startOf(seat), outerAt(seat) ? 1 : 0, out);
    }
    // Out of the door, round, and down onto it.
    const u = clamp((t - up) / HOPS);
    if (u < 1) {
      climbs(seat, t, A);
      const k = smooth(clamp(u * 1.25));
      out.at = [
        mix(A.at[0], out.at[0], k),
        mix(A.at[1], out.at[1], k) + 0.34 * Math.sin(Math.PI * k),
        mix(A.at[2], out.at[2], k),
      ];
      out.way = A.way + wrap(out.way - A.way) * k;
      out.how = 'hops';
      out.into = u;
      out.roll *= k;
    }
    return out;
  }
  // Off the end of it and into the cushions.
  const since = t - m.done / 60;
  const to = landsAt(m.place);
  const u = clamp(since / FLIES);
  slides(chute.long, m.line, B);
  out.way = 0.02 * (seat - 3);
  out.at = [mix(B.at[0], to[0], u), mix(B.at[1], to[1], u * u) + 1.9 * u * (1 - u), mix(B.at[2], to[2], u)];
  [out.how, out.into] = u < 1 ? ['flies', u] : ['sinks', clamp((since - FLIES) / 0.7)];
  if (out.how === 'sinks') {
    // (Right in, and up again a bit.)
    out.at[1] -= 0.26 * Math.sin(Math.PI * Math.min(1, out.into * 1.2)) * (1 - out.into);
  }
  // And back to the queue.
  const back = t - RACE.back - 0.12 * m.place;
  if (back <= 0) return out;
  climbs(seat, 0, A);
  const [x, z] = [out.at[0], out.at[2]];
  const [a, r] = [Math.atan2(z, x), Math.hypot(x, z)];
  const [b, q] = [Math.atan2(A.at[2], A.at[0]), Math.hypot(A.at[0], A.at[2])];
  const k = clamp(back / (RACE.seconds - 0.25 - RACE.back - 0.12 * SEATS));
  // (Round the tower's foot, not through it: out a little first, for the heap is in the way.)
  const [on, off] = [mix(a, b, smooth(k)), mix(r, q, smooth(clamp(k * 1.4))) + 0.25 * Math.sin(Math.PI * k)];
  const hop = clamp(k / 0.28);
  out.at = [
    Math.cos(on) * off,
    mix(out.at[1], FLOOR, smooth(hop)) + 0.5 * Math.sin(Math.PI * hop) * (1 - hop * 0.4),
    Math.sin(on) * off,
  ];
  const turned = clamp((k - 0.82) / 0.18);
  out.way = on + Math.PI / 2 + wrap(A.way - on - Math.PI / 2) * smooth(turned);
  out.how = 'runs';
  out.into = k;
  out.pace = 3.2 * Math.sin(Math.PI * clamp(k * 0.94 + 0.04));
  return out;
}

/** Where the race's lines are, for what is drawn on the chute. */
export const theChute = chute;
export const across = (line: number): number => LINES.in + LINES.apart * line;

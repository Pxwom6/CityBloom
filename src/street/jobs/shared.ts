import { Chase } from './chase';
import type { CityMap } from './cityMap';
import { Delivery } from './delivery';
import { Fire } from './fire';
import { result } from './rules';
import { Taxi } from './taxi';
import { Reader } from './tell';
import { JOBS, pick, type Job, type JobKind, type Me, type Result, type Roll } from './types';
import { CHASE, DELIVERY, FIRE, GOODS, TAXI } from './words';

/**
 * A job two (or more) are at together (docs/plans/two-in-a-car.md): the driver's page plays it, and the page of whoever
 * rides along shows it, from a few whole numbers at a time. That page has a job of the very same kind, which nothing
 * steps: it is only made to be as the other one is (`Taxi.shown` and the rest), so that everything that draws a job, tells
 * of it or points the way knows nothing of any of this.
 *
 * What another page says is taken warily: it is numbers and never words, whatever makes no sense here is left out whole,
 * and no go is worth more coins than one can be.
 */

/** One of these jobs, as the page of whoever rides along keeps it. */
export interface Shown extends Job {
  /** A moment on, without the other page: its clocks go on, and what moves by itself. */
  drift(me: Me, dt: number): void;
}

/** What each go's coins are made of, as the cards have it: sent as numbers in this order. */
const LINES: Record<JobKind, readonly string[]> = {
  taxi: ['Fare', 'Quick', 'Smooth'],
  delivery: ['Delivered', 'Great throws', 'Quick'],
  fire: ['Call-out', 'Quick', 'Flames', 'Good aim', 'For coming'],
  chase: ['Caught', 'Coins picked up', 'Quick'],
};
const MOST = { line: 80, all: 130 };
const COUNT = 5;
/** Kind, which go, what is left and out of how much (tenths of a second), how it ended, and the coins: then the rest. */
const HEAD = 5 + COUNT;
/** How it ended: not yet, well, not so well, or not at all (the road has gone). */
const ENDS = { on: 0, won: 1, lost: 2, off: 3 } as const;
const OFF = new Set(['Change of plan', 'False alarm']);

/** The driver's side: their job as it stands. `go` tells one from the next. */
export function wordOf(job: Job, go: number, hose = 0): number[] {
  const { result: r } = job;
  const tenths = (s: number) => Math.min(99_999, Math.round(s * 10));
  const lines = LINES[job.kind];
  const coins = Array.from(
    { length: COUNT },
    (_, k) => r?.lines.find((l) => l.label === lines[k])?.coins ?? 0,
  );
  const end = !r ? ENDS.on : OFF.has(r.title) ? ENDS.off : r.won ? ENDS.won : ENDS.lost;
  return [
    ...[JOBS.indexOf(job.kind), go, job.left === null ? -1 : tenths(job.left), tenths(job.of), end, ...coins],
    ...(job instanceof Fire ? job.tells(hose) : (job as Taxi | Delivery | Chase).tells()),
  ].map(Math.round);
}

/** Which go this is of theirs, or -1. */
export const goOf = (w: readonly number[]): number => w[1] ?? -1;

/** The same go, as far as this page can show it; `was` is what it had of it. Null: it makes no sense here. */
export function readJob(map: CityMap, w: readonly number[], was: Job | null, roll: Roll): Shown | null {
  const kind = JOBS[w[0] ?? -1];
  if (!kind || w.length < HEAD) return null;
  const head = new Reader(w, map, 2);
  const [left, of] = [head.num(-1, 99_999), head.num(0, 99_999)];
  const end = head.num(0, 3);
  const coins = Array.from({ length: COUNT }, () => head.num(0, MOST.line));
  if (head.bad || coins.reduce((a, b) => a + b, 0) > MOST.all) return null;
  const clock = { left: left < 0 ? null : left / 10, of: of / 10 };
  const r = new Reader(w, map, HEAD);
  const job =
    kind === 'taxi'
      ? Taxi.shown(r, was instanceof Taxi ? was : null, clock, roll)
      : kind === 'delivery'
        ? Delivery.shown(r, was instanceof Delivery ? was : null, clock, roll)
        : kind === 'fire'
          ? Fire.shown(r, was instanceof Fire ? was : null, clock, roll)
          : Chase.shown(r, was instanceof Chase ? was : null, clock, roll);
  if (!job) return null;
  if (end !== ENDS.on && !job.result) job.ends(ending(job, end, coins, roll));
  return job;
}

/** The card at the end of it, in this page's own words. */
function ending(job: Taxi | Delivery | Fire | Chase, end: number, coins: number[], roll: Roll): Result {
  const lines = LINES[job.kind].map((label, k) => ({ label, coins: coins[k]! }));
  const won = end === ENDS.won;
  const card = (title: string, words: string) => result(job.kind, won, title, words, lines);
  if (end === ENDS.off) return card('Change of plan', 'The road has gone. What a day!');
  if (job instanceof Taxi) return card(`${job.who} is there!`, pick(TAXI.happy, roll));
  if (job instanceof Delivery)
    return won
      ? card('All delivered!', pick(DELIVERY.all, roll))
      : card(`${job.given} of ${job.all} delivered`, GOODS[job.goods].late);
  if (job instanceof Fire)
    return coins[4] ? card('Already out!', FIRE.beaten) : card('Fire’s out!', pick(FIRE.done, roll));
  return won ? card('Gotcha!', pick(CHASE.sorry, roll)) : card('Got away!', CHASE.away);
}

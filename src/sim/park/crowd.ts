import { PARK, PARK_INFO, type ParkKind } from '../../data/park';
import { infoOf, type ParkThing } from './plan';

/**
 * Who comes to a theme park and what they pay (docs/plans/theme-park.md): plain sums, so the price slider can show what
 * would come of a price before the city has tried it.
 */

/** The fun of everything that is open: the second of a kind counts half, the third a quarter. */
export function funOf(open: readonly ParkThing[]): number {
  const seen = new Map<string, number>();
  let fun = 0;
  for (const t of open) {
    if (t.kind === 'gate') continue;
    // (No two coasters are alike.)
    const k = t.kind === 'coaster' ? 1 : (seen.get(t.kind) ?? 1);
    fun += (t.kind === 'coaster' ? (t.fun ?? 0) : infoOf(t)!.fun) * k;
    seen.set(t.kind, k * PARK.again);
  }
  return Math.round(fun * 10) / 10;
}

/** What a day there is worth to people, in dollars. */
export const worthOf = (fun: number): number => PARK.worth[0] + PARK.worth[1] * fun;

/** How many still come at this price, against how many would for nothing much: a few more for half of what it is worth, hardly any for twice as much. */
export function gladToPay(price: number, fun: number): number {
  const r = price / worthOf(fun) / 1.2;
  return 1.15 / (1 + r * r * r * r);
}

/** How many of the city and round about could come. */
export const reachOfTown = (population: number): number =>
  PARK.reach[0] + (1 - PARK.reach[0]) * Math.min(1, population / PARK.reach[1]);

export interface ParkSky {
  kind: string;
  strength: number;
}
export function skyShare(w: ParkSky): number {
  const { heat, fog, rain, storm, snow } = PARK.weather;
  if (w.kind === 'heat') return heat;
  if (w.kind === 'fog') return fog;
  if (w.kind === 'rain') return rain[0] + (rain[1] - rain[0]) * w.strength;
  if (w.kind === 'storm') return storm;
  if (w.kind === 'snow') return snow;
  return 1;
}

/** How many the rides take a day before everybody is only standing about. */
export const roomFor = (open: readonly ParkThing[]): number => open.reduce((n, t) => n + takesOf(t), 0) * 1.5;
export const takesOf = (t: Pick<ParkThing, 'kind'>): number =>
  t.kind === 'coaster' ? PARK.coaster.takes : (infoOf(t)?.takes ?? 0);

export interface Comers {
  guests: number;
  /** What they pay at the gate, and at the stalls: a day in the park is a month in the books. */
  tickets: number;
  stalls: number;
}

/** A day's guests with these things open at this price, in this town and weather. */
export function comers(
  open: readonly ParkThing[],
  o: { price: number; population: number; sky: number; care: number },
): Comers {
  const fun = funOf(open);
  if (!open.some((t) => takesOf(t) > 0)) return { guests: 0, tickets: 0, stalls: 0 };
  const would =
    fun * PARK.perFun * reachOfTown(o.population) * o.sky * Math.min(1.25, o.care) * gladToPay(o.price, fun);
  const guests = Math.round(Math.min(would, roomFor(open)));
  return {
    guests,
    tickets: Math.round(guests * o.price),
    stalls: Math.round(guests * spendOf(open, guests)),
  };
}

/** What each guest spends at the stalls: the three kinds share it, as long as there are enough of them. */
export function spendOf(open: readonly ParkThing[], guests: number): number {
  const stalls = open.filter((t) => infoOf(t)?.what === 'stall');
  if (!stalls.length || !guests) return 0;
  const kinds = new Set(stalls.map((t) => t.kind)).size;
  const all = PARK_INFO.filter((i) => i.what === 'stall').length;
  return PARK.spend * (kinds / all) * Math.min(1, (stalls.length * PARK.serves) / guests);
}

/** How long the queue is at each ride (minutes): how many of the day's guests want it against how many it takes. */
export function queueAt(t: ParkThing, open: readonly ParkThing[], guests: number): number {
  const takes = takesOf(t);
  const of = (x: ParkThing) => (x.kind === 'coaster' ? (x.fun ?? 0) : (infoOf(x)?.fun ?? 0));
  const all = open.reduce((n, x) => n + (takesOf(x) ? of(x) : 0), 0);
  if (!takes || !all || !guests) return 0;
  // Everybody goes on about three.
  const rides = Math.min(3, open.filter((x) => takesOf(x)).length);
  const want = (guests * rides * of(t)) / all;
  return Math.min(60, Math.round((12 * want) / takes));
}

export const KINDS: readonly ParkKind[] = PARK_INFO.map((i) => i.id);

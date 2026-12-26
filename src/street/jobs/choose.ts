import { CIVIC, type CivicCategory } from '../../data/civic';
import type { CityMap, Reach } from './cityMap';
import { RULES } from './rules';
import type { Goods } from './words';
import { pick, type Roll, type Stop } from './types';

/**
 * Where a job goes: real places that can be driven to over the player's own roads, some way off but not too far, and
 * somewhere new each time. Everything here answers null or nothing where a town is too small, and says so by that.
 */

/** Metres round about that are looked through for places: a fare never asks for further. */
const AROUND = 750;
/** City buildings nobody takes a taxi to: works, and anything of the army's. */
const DULL = new Set<CivicCategory | 'military'>(['power', 'water', 'garbage', 'military' as CivicCategory]);

const visitable = (map: CityMap, s: Stop): boolean => {
  if (s.kind !== 'civic') return true;
  const def = CIVIC.get(map.world.civics.get(s.id)?.def ?? '');
  return !!def && !DULL.has(def.category);
};

export interface Asked {
  /** Seconds of driving there: this many if there is anywhere so far off; no fewer than `least` whatever happens. */
  from: number;
  to: number;
  least: number;
  /** Which places will do. */
  only?: (s: Stop) => boolean;
  /** Places not to go to again (their ids). */
  not?: ReadonlySet<number>;
  /** Places worth more than another (1 is as good as any). */
  worth?: (s: Stop) => number;
}

/** A place to go from (x, z), by dice; null when there is none that will do. */
export function somewhere(
  map: CityMap,
  x: number,
  z: number,
  ask: Asked,
  roll: Roll,
  reach: Reach | null = map.reach(x, z, ask.to + 40),
): Stop | null {
  if (!reach) return null;
  let best: Stop | null = null;
  let top = 0;
  const look = (s: Stop | null) => {
    if (!s || ask.not?.has(s.id) || (ask.only && !ask.only(s))) return;
    const t = reach.seconds(s);
    if (t < ask.least || t === Infinity) return;
    // In the span asked for any will do; out of it, the nearer to it the better.
    const miss = t < ask.from ? t / ask.from : t > ask.to ? ask.to / t : 1;
    const worth = (miss < 1 ? miss * 0.2 : 0.3 + 0.7 * roll()) * (ask.worth?.(s) ?? 1);
    if (worth > top) [best, top] = [s, worth];
  };
  for (const id of map.near(x, z, AROUND, roll)) look(map.stopAt(id));
  return best;
}

/** Somewhere along a named street, for a town with few buildings. */
function aStreet(map: CityMap, x: number, z: number, ask: Asked, roll: Roll, reach: Reach): Stop | null {
  const ids = [...map.world.net.segHash.queryPoint(x, z, AROUND)].sort((a, b) => a - b);
  let best: Stop | null = null;
  let top = 0;
  for (let k = 0; k < Math.min(60, ids.length); k++) {
    const s = map.streetStop(ids[Math.floor(roll() * ids.length)]!, roll);
    const t = s ? reach.seconds(s) : Infinity;
    if (!s || t < ask.least || t === Infinity) continue;
    const worth = Math.min(1, t / ask.from) * Math.min(1, ask.to / t) * (0.6 + 0.4 * roll());
    if (worth > top) [best, top] = [s, worth];
  }
  return best;
}

/** Where a fare who stands at `from` wants to go: somewhere worth seeing if there is, else a home, a shop, a street. */
export function rideTo(map: CityMap, from: Stop, not: ReadonlySet<number>, roll: Roll): Stop | null {
  const [a, b] = RULES.taxi.ride;
  const ask: Asked = {
    ...{ from: a, to: b, least: RULES.taxi.least, not: new Set([...not, from.id]) },
    only: (s) => visitable(map, s),
    worth: (s) => (s.kind === 'civic' ? 1.6 : s.kind === 'work' ? 0.6 : 1),
  };
  const reach = map.reach(from.x, from.z, b + 40);
  if (!reach) return null;
  const place = somewhere(map, from.x, from.z, ask, roll, reach);
  if (place && reach.seconds(place) >= a * 0.6) return place;
  const street = aStreet(map, from.x, from.z, ask, roll, reach);
  if (street && (!place || reach.seconds(street) > reach.seconds(place) * 1.5)) return street;
  return place;
}

/** Somebody who waits by the kerb near (x, z), `from` to `to` seconds' drive off, and wants a lift. */
export function fareNear(map: CityMap, x: number, z: number, not: ReadonlySet<number>, roll: Roll) {
  const only = (s: Stop) => visitable(map, s);
  const by = somewhere(map, x, z, { from: 3, to: 14, least: 0.8, only, not }, roll);
  if (by) return by;
  const reach = map.reach(x, z, 60);
  return reach && aStreet(map, x, z, { from: 3, to: 14, least: 0.8 }, roll, reach);
}

/** Who sends something out: a shop, or for want of one a home with too many cakes. */
export function shopNear(
  map: CityMap,
  x: number,
  z: number,
  not: ReadonlySet<number>,
  roll: Roll,
): { stop: Stop; goods: Goods } | null {
  const ask = { from: 2, to: 18, least: 0, not };
  const shop = somewhere(map, x, z, { ...ask, only: (s) => s.kind === 'shop' }, roll);
  if (shop) return { stop: shop, goods: pick(['pizza', 'pizza', 'ice', 'parcel'] as const, roll) };
  const work = somewhere(map, x, z, { ...ask, only: (s) => s.kind === 'work' }, roll);
  if (work) return { stop: work, goods: 'parcel' };
  const home = somewhere(map, x, z, { ...ask, only: (s) => s.kind === 'home' }, roll);
  return home && { stop: home, goods: 'cake' };
}

/** Up to three homes that want it, one after another, each a short way from the last. */
export function doorsFrom(map: CityMap, shop: Stop, roll: Roll, most: number = RULES.delivery.drops): Stop[] {
  const [a, b] = RULES.delivery.leg;
  const out: Stop[] = [];
  const not = new Set([shop.id]);
  let at = shop;
  while (out.length < most) {
    const only = (s: Stop) =>
      s.kind === 'home' && out.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > 22) && s.id !== shop.id;
    const next = somewhere(map, at.x, at.z, { from: a, to: b, least: 0.5, only, not }, roll);
    if (!next) break;
    not.add(next.id);
    out.push(next);
    at = next;
  }
  return out;
}

/** What burns in the city now, nearest first, that can be driven to. */
export function burning(map: CityMap, reach: Reach): Stop[] {
  const out: { s: Stop; t: number }[] = [];
  for (const b of map.world.buildings.values()) {
    if (!(b.fire > 0)) continue;
    const s = map.stopAt(b.id);
    const t = s ? reach.seconds(s) : Infinity;
    if (s && t < Infinity) out.push({ s, t });
  }
  return out.sort((p, q) => p.t - q.t).map((o) => o.s);
}

/** Where the fire is: a real one, if there is, or a building some way off for a practice. */
export function fireFrom(
  map: CityMap,
  x: number,
  z: number,
  not: ReadonlySet<number>,
  roll: Roll,
): { stop: Stop; real: boolean } | null {
  const reach = map.reach(x, z, 200);
  if (!reach) return null;
  const real = burning(map, reach)[0];
  if (real) return { stop: real, real: true };
  const [from, to] = RULES.fire.ride;
  // (Only what stands on a street of its own size: a stadium's front is a long way from any kerb.)
  const only = (s: Stop) => s.kind !== 'civic' && s.kind !== 'street';
  const stop = somewhere(map, x, z, { from, to, least: RULES.fire.least, only, not }, roll, reach);
  return stop && { stop, real: false };
}

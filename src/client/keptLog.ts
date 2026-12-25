/**
 * The month in hand as it goes in a save (`SaveMeta.life.paper`), so a city opened again part way through a
 * month has the whole of it in its next paper: what happened before the load, and how many lived there as it
 * began. Read back like a stranger's: a save may be edited, or cut short.
 */
import { WEATHER_KINDS, type WeatherKind } from '../data/climate';
import { TICKS_PER_MONTH, dateOf } from '../sim/time';
import { COUNTED, KEPT, RAZED, type Happening, type MonthLog, type Place } from './monthLog';

/** The month in hand, for the save's head. (JSON has no infinities: a log that has seen no weather leaves it out.) */
export function keepLog(log: MonthLog, month: number): Record<string, unknown> {
  const { start, known } = log;
  return {
    month,
    start: { ...start, policies: [...start.policies], deals: [...start.deals] },
    happened: log.happened,
    counts: [...log.counts],
    last: [...log.last],
    sky: [...log.sky],
    ...(log.high >= log.low ? { high: log.high, low: log.low } : {}),
    short: log.short,
    streets: [...log.streets],
    razed: [...log.razed],
    had: [...known.had],
    ...(log.goals ? { goals: log.goals } : {}),
    ...(log.newBeach ? { newBeach: true } : {}),
    ...(log.taxes ? { taxes: log.taxes } : {}),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const some = (v: unknown): v is number => Number.isFinite(v);
const word = (v: unknown, most = 60): v is string => typeof v === 'string' && v.length <= most;
const isPlace = (v: unknown): v is Place =>
  isObj(v) && [v.x, v.z].every((n) => some(n) && n > -2048 && n < 4096);
const list = (v: unknown, most: number): unknown[] => (Array.isArray(v) ? v.slice(0, most) : []);
const pairs = <K, V>(
  v: unknown,
  most: number,
  key: (k: unknown) => k is K,
  value: (v: unknown) => v is V,
): [K, V][] => list(v, most).filter((p): p is [K, V] => Array.isArray(p) && key(p[0]) && value(p[1]));
const isKind = (v: unknown): v is WeatherKind => WEATHER_KINDS.includes(v as WeatherKind);

function happeningOf(v: unknown, now: number): Happening | null {
  if (!isObj(v) || !word(v.kind) || !Number.isSafeInteger(v.id) || !whole(v.tick) || v.tick > now)
    return null;
  if (!whole(v.hour) || v.hour > 23 || !isKind(v.sky)) return null;
  const info: Happening['info'] = {};
  for (const [k, x] of Object.entries(isObj(v.info) ? v.info : {}).slice(0, 16))
    if (some(x) || word(x, 300)) info[k.slice(0, 30)] = x;
  return {
    kind: v.kind,
    id: v.id as number,
    info,
    hour: v.hour,
    tick: v.tick,
    sky: v.sky,
    ...(isPlace(v.at) ? { at: { x: v.at.x, z: v.at.z } } : {}),
    ...(word(v.def) ? { def: v.def } : {}),
  };
}

/**
 * Go on with the month a save has, in a log that begins now. Another month's is of no use, nor what hasn't
 * happened yet (a room can hand a page a copy of the city older than the page's own save).
 */
export function takeUpLog(log: MonthLog, raw: unknown): void {
  const now = log.start.tick;
  if (!isObj(raw) || !isObj(raw.start) || raw.month !== dateOf(now).totalMonths) return;
  const { start } = raw;
  if (!whole(start.tick) || start.tick > now || !whole(start.population) || !some(start.approval)) return;
  const happened = list(raw.happened, KEPT).map((h) => happeningOf(h, now));
  const counted = (k: unknown): k is string => word(k) && COUNTED.has(k);
  Object.assign(log.start, {
    tick: start.tick,
    population: start.population,
    approval: start.approval,
    policies: new Set(list(start.policies, 100).filter((p) => word(p))),
    deals: new Set(list(start.deals, 100).filter(whole)),
  });
  log.happened.push(...happened.filter((h) => h !== null));
  for (const [k, n] of pairs(raw.counts, 100, counted, whole)) log.counts.set(k, n);
  for (const [k, at] of pairs(raw.last, 100, counted, isPlace)) log.last.set(k, { x: at.x, z: at.z });
  for (const [k, t] of pairs(raw.sky, 100, isKind, whole)) log.sky.set(k, Math.min(t, TICKS_PER_MONTH));
  if (some(raw.high) && some(raw.low)) [log.high, log.low] = [raw.high, raw.low];
  for (const u of ['power', 'water', 'sewage'] as const) {
    const s = isObj(raw.short) ? raw.short[u] : null;
    if (isObj(s) && whole(s.most) && whole(s.ticks)) log.short[u] = { most: s.most, ticks: s.ticks };
  }
  for (const [name, at] of pairs(raw.streets, 500, (k) => word(k), isPlace))
    log.streets.set(name, { x: at.x, z: at.z });
  for (const id of list(raw.razed, RAZED)) if (whole(id)) log.razed.add(id);
  log.known.had = new Map(pairs(raw.had, 500, (k) => word(k), whole));
  const g = raw.goals;
  if (isObj(g) && whole(g.civic))
    log.goals = { civic: g.civic, home: list(g.home, 50).filter(some), away: list(g.away, 50).filter(some) };
  log.newBeach = raw.newBeach === true;
  const taxes = list(raw.taxes, 50);
  if (taxes.length && taxes.every(some)) log.taxes = taxes;
}

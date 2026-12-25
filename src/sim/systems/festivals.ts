import {
  FESTIVAL,
  FESTIVALS,
  FESTIVAL_DAY,
  FESTIVAL_SIZES,
  LEAGUE,
  type ClubSize,
  type FestivalDef,
  type FestivalId,
  type FestivalShow,
  type FestivalSize,
} from '../../data/festivals';
import { fail, ok, type CommandResult } from '../commands';
import { DMath, formatInt } from '../dmath';
import { Rng, type RngState } from '../rng';
import type { Sim } from '../sim';
import {
  HOURLY_AT,
  MONTHS_PER_YEAR,
  START_MONTH,
  START_TICK_OFFSET,
  TICKS_PER_HOUR,
  TICKS_PER_MONTH,
  dateOf,
} from '../time';
import { BState, type Building } from '../world/buildings';
import { civicDef, civicOnline, type Civic } from '../world/civic';
import { ZONE_R } from '../../data/zones';
import { chronicleEvent } from './chronicle';
import { openProject } from './projects';
import { lifeForbids } from './scenario';
import {
  matchSummary,
  seasonHour,
  seasonMonth,
  seasonReport,
  type MatchSummary,
  type Season,
  type SeasonReport,
} from './season';

export type { Match, MatchResult, MatchSummary, Season, SeasonReport, TeamRow } from './season';

/**
 * Festivals and the stadium's season (City Life, feature 3; docs/plans/city-life-parts.md).
 *
 * `SimState.festivals` is kept as the war's parts are: absent until first used, so a city that never holds
 * one is the same to the bit. Nothing is held until the mayor asks (`setFestival`), and a choice taken
 * back before anything was held takes the whole record with it. The stadium's match days stay what M17
 * made them (`SimState.matchDay`); what City Life adds round them (a visiting team, a result, the table,
 * the cup) is `season` (`season.ts`), from the first match day played.
 *
 * A festival opens on its hour (`festivalsHour` runs twelve minutes before it), pays, picks its place and
 * throws its own dice for the crowd; what the other systems read of it (`festivalVisitors`,
 * `festivalCrowd`, `festivalMood`) is worked out from `now` alone, so it stops with it.
 */
export interface Festivals {
  /** Dice of their own (crowds, results), so a festival never moves another system's. */
  rng: RngState;
  /** The mayor's choice for each celebration; one not here isn't held. */
  choice: Partial<Record<FestivalId, FestivalChoice>>;
  /** The last one held of each. */
  last: Partial<Record<FestivalId, FestivalHeld>>;
  /** The one on now. */
  now?: FestivalNow;
  /** The opening each was last called off at, so it isn't tried again that day. */
  off?: Partial<Record<FestivalId, number>>;
  /** The last one's good cheer, still felt round where it was until `until` (it closed at `from`). */
  glow?: { x: number; z: number; mood: number; reach: number; from: number; until: number };
  /** The mayor's backing for the stadium's team; absent, it plays on its own. */
  club?: ClubSize;
  /** The stadium's season, from its first match day on. */
  season?: Season;
}

export interface FestivalChoice {
  size: Exclude<FestivalSize, 'none'>;
  /**
   * The park or plaza the player picked, by its id. Absent, or the building gone: the best place there is
   * then (`festivalPlaces`, first). A bulldozed park's id is left here, so undoing it brings it back.
   */
  at?: number;
}

/** A festival under way: what the page draws and the other systems read. */
export interface FestivalNow {
  id: FestivalId;
  size: Exclude<FestivalSize, 'none'>;
  /** Where: the park's id, and its spot as it opened (kept, should it be bulldozed in the middle of things: `placeOf`). */
  civic: number;
  x: number;
  z: number;
  /** Ticks it opened and closes at. */
  from: number;
  until: number;
  /** Visitors it drew. */
  visitors: number;
}

export interface FestivalHeld {
  /** The tick it opened at. */
  tick: number;
  size: Exclude<FestivalSize, 'none'>;
  civic: number;
  visitors: number;
  cost: number;
  /** How many of them the city has held. */
  times: number;
}

/** The record, made on first use. */
export function festivalsOf(sim: Sim): Festivals {
  return (sim.state.festivals ??= {
    rng: Rng.fromSeed(`${sim.state.options.seed}:festivals`).getState(),
    choice: {},
    last: {},
  });
}

/** Nothing chosen, nothing ever held: the record goes, and the city is as it was before it. */
export function tidyFestivals(sim: Sim): void {
  const f = sim.state.festivals;
  if (f && !f.now && !f.season && !f.club && !Object.keys(f.choice).length && !Object.keys(f.last).length)
    delete sim.state.festivals;
}

/**
 * The mayor's choice for a celebration (`setFestival`): how big, and where. `at`: a park's id, null for
 * the best place, undefined to leave the place as it is. It stands every year until it is changed.
 */
export function setFestival(
  sim: Sim,
  id: FestivalId,
  size: FestivalSize,
  at: number | null | undefined,
  dryRun: boolean,
): CommandResult {
  const def = FESTIVAL.get(id);
  if (!def || !FESTIVAL_SIZES.includes(size)) return fail('No such festival');
  if (size === 'none') {
    if (dryRun) return ok(0);
    if (sim.state.festivals) delete sim.state.festivals.choice[id];
    tidyFestivals(sim);
    return ok(0);
  }
  const no = lifeForbids(sim);
  if (no) return fail(no);
  const show = def.shows[size];
  if (!sim.isUnlocked(show.unlockPopulation))
    return fail(`Unlocks at ${formatInt(show.unlockPopulation)} residents`);
  if (typeof at === 'number' && !festivalPlaces(sim).some((c) => c.id === at))
    return fail('A festival needs an open park or plaza');
  const cost = festivalCost(sim, show);
  if (dryRun) return ok(0, { info: { cost } });
  const f = festivalsOf(sim);
  const place = at === undefined ? f.choice[id]?.at : at;
  f.choice[id] = { size, ...(typeof place === 'number' ? { at: place } : {}) };
  return ok(0, { info: { cost } });
}

/** How much bigger than the plain figures a festival is in a city this size (1 up to 20,000 residents). */
export function festivalScale(sim: Sim): number {
  const { scaleFrom, scaleMost } = FESTIVAL_DAY;
  return Math.max(1, Math.min(scaleMost, Math.sqrt(sim.state.totals.population / scaleFrom)));
}

/** What a festival costs this city now, to the hundred. */
export function festivalCost(sim: Sim, show: FestivalShow): number {
  return Math.round((show.cost * festivalScale(sim)) / 100) * 100;
}

/** The share of a crowd a place holds: more in a park than on a corner. */
export function festivalRoom(def: { w: number; d: number }): number {
  const { base, perMetre, min, max } = FESTIVAL_DAY.room;
  return Math.max(min, Math.min(max, base + Math.sqrt(def.w * def.d) * perMetre));
}

/** Is there a road from the highway to its gate? */
const reached = (sim: Sim, c: Civic): boolean => !!c.access && sim.isSegmentConnected(c.access.seg);

/** Parks and plazas a festival can be held in, the best first: the largest, then the oldest. */
export function festivalPlaces(sim: Sim): Civic[] {
  const area = (c: Civic) => civicDef(c).w * civicDef(c).d;
  return [...sim.state.civics.values()]
    .filter(
      (c) => civicDef(c).category === 'parks' && !civicDef(c).leisure && civicOnline(c) && reached(sim, c),
    )
    .sort((a, b) => area(b) - area(a) || a.id - b.id);
}

/** The calendar month (0 = January) a celebration falls in. */
export function festivalMonth(def: FestivalDef): number {
  return def.month === 'founding' ? START_MONTH : def.month;
}

/** The tick a celebration opens next, at `tick` or after it. */
export function nextOpening(def: FestivalDef, tick: number): number {
  const now = dateOf(tick);
  const months = (festivalMonth(def) - now.month + MONTHS_PER_YEAR) % MONTHS_PER_YEAR;
  const at = (now.totalMonths + months) * TICKS_PER_MONTH + def.hour * TICKS_PER_HOUR - START_TICK_OFFSET;
  return at >= tick ? at : at + MONTHS_PER_YEAR * TICKS_PER_MONTH;
}

/**
 * When it is held next, as the page tells it: today's opening too while one chosen now would still begin late (it
 * said "in 12 months", and an hour later the festival was on and paid for). Asked of the next turn of
 * `festivalsHour`, by which time it may be too late to begin.
 */
function heldNext(def: FestivalDef, f: Festivals | undefined, tick: number): number {
  const wait = (HOURLY_AT.economy + TICKS_PER_HOUR - 1 - (tick % TICKS_PER_HOUR)) % TICKS_PER_HOUR;
  return due(def, f ?? { last: {} }, tick + 1 + wait) ? opensToday(def, tick) : nextOpening(def, tick);
}

/** The tick it opens at on the day it is, if this is its month (a month is a day). */
const opensToday = (def: FestivalDef, tick: number): number =>
  dateOf(tick).totalMonths * TICKS_PER_MONTH + def.hour * TICKS_PER_HOUR - START_TICK_OFFSET;

// ---------------------------------------------------------------- the slots

/** As each month closes, after the stadium's match day is called (`projectEvents`): the season. */
export function festivalsMonth(sim: Sim): void {
  seasonMonth(sim);
}

/** Every game hour, before the visitors are counted, only in a city with a record: opening and closing. */
export function festivalsHour(sim: Sim): void {
  const f = sim.state.festivals;
  if (!f) return;
  seasonHour(sim, f);
  if (f.glow && sim.state.tick >= f.glow.until) delete f.glow;
  const now = f.now;
  if (now) {
    // (Raiders in the middle of it send everyone home, as they would have kept them there.)
    const why = placeTrouble(sim, now) ?? raiders(sim);
    if (sim.state.tick >= now.until || why) closeFestival(sim, f, now, why);
    return;
  }
  for (const def of FESTIVALS) {
    const choice = f.choice[def.id];
    if (choice && due(def, f, sim.state.tick)) return openFestival(sim, f, def, choice);
  }
}

/** The hour that begins next (this runs at 48 minutes past), or the one under way for a choice made late. */
function due(def: FestivalDef, f: Pick<Festivals, 'last' | 'off'>, tick: number): boolean {
  const next = tick + TICKS_PER_HOUR - (tick % TICKS_PER_HOUR);
  if (dateOf(tick).month !== festivalMonth(def)) return false;
  const start = opensToday(def, tick);
  if (next < start || tick >= start + def.hours * TICKS_PER_HOUR * FESTIVAL_DAY.late) return false;
  return f.last[def.id]?.tick !== start && f.off?.[def.id] !== start;
}

/** Why a festival can't go on where it is, or null: said as the end of "… was called off: ". */
function placeTrouble(sim: Sim, at: { civic: number }): string | null {
  const c = sim.state.civics.get(at.civic);
  if (!c) return 'its park has gone';
  if (c.flooded) return 'its park is under water';
  if (!civicOnline(c)) return 'its park is closed for repairs';
  return reached(sim, c) ? null : 'no road reaches its park';
}

function raiders(sim: Sim): string | null {
  const { war } = sim.state;
  return war?.battle || war?.incoming?.some((r) => r.warned) ? 'there are raiders on the way' : null;
}

/** Why nobody would come out to one now, or null. */
function cityTrouble(sim: Sim): string | null {
  const s = sim.state;
  const war = raiders(sim);
  if (war) return war;
  // (A giant duck come for its breakfast is no emergency: everybody is out of doors already, looking.)
  if (s.disasters.some((d) => !d.visit)) return 'the city has an emergency on its hands';
  return null;
}

function openFestival(sim: Sim, f: Festivals, def: FestivalDef, choice: FestivalChoice): void {
  const s = sim.state;
  const show = def.shows[choice.size];
  const cost = festivalCost(sim, show);
  const start = opensToday(def, s.tick);
  const places = festivalPlaces(sim);
  const place = places.find((c) => c.id === choice.at) ?? places[0];
  const why =
    cityTrouble(sim) ??
    (!place ? 'there is no open park or plaza to hold it in' : null) ??
    (!s.options.sandbox && s.treasury < cost ? 'there isn’t the money for it' : null);
  if (why || !place) {
    (f.off ??= {})[def.id] = start;
    sim.events.push({ kind: 'festivalOff', id: place?.id ?? 0, info: { festival: def.id, why: why! } });
    return;
  }
  sim.spend(cost, 'festivals');
  hold(sim, f, def, choice.size, place, start, start + def.hours * TICKS_PER_HOUR, cost);
}

/** Put a festival on at a place, and note it. */
function hold(
  sim: Sim,
  f: Festivals,
  def: FestivalDef,
  size: Exclude<FestivalSize, 'none'>,
  place: Civic,
  from: number,
  until: number,
  cost: number,
): void {
  const rng = new Rng(f.rng);
  const [lo, hi] = FESTIVAL_DAY.luck;
  const visitors = Math.round(
    def.shows[size].visitors *
      festivalScale(sim) *
      festivalRoom(civicDef(place)) *
      festivalWeather(sim, def.id) *
      rng.range(lo, hi),
  );
  f.rng = rng.getState();
  if (!f.last[def.id]) chronicleEvent(sim, 'festival', def.id);
  f.now = { id: def.id, size, civic: place.id, x: place.x, z: place.z, from, until, visitors };
  f.last[def.id] = {
    tick: from,
    size,
    civic: place.id,
    visitors,
    cost,
    times: (f.last[def.id]?.times ?? 0) + 1,
  };
  sim.events.push({ kind: 'festival', id: place.id, info: { festival: def.id, size, visitors } });
}

/** How the weather suits it: rain and snow keep people in, except from the winter lights in the snow. */
export function festivalWeather(sim: Sim, id: FestivalId): number {
  const w = sim.state.weather;
  if (w.kind === 'snow' && id === 'lights') return 1 + (FESTIVAL_DAY.snowyLights - 1) * w.strength;
  if (w.kind !== 'rain' && w.kind !== 'storm' && w.kind !== 'snow') return 1;
  return 1 - (1 - FESTIVAL_DAY.wet) * w.strength;
}

/** The spot it is on: its park's, wherever that has been moved to, or where that was. */
const placeOf = (sim: Sim, now: FestivalNow): { x: number; z: number } =>
  sim.state.civics.get(now.civic) ?? now;

function closeFestival(sim: Sim, f: Festivals, now: FestivalNow, why: string | null): void {
  delete f.now;
  const { x, z } = placeOf(sim, now);
  const { mood, reach } = showOf(now);
  const { hours, share } = FESTIVAL_DAY.glow;
  const t = sim.state.tick;
  f.glow = { x, z, mood: mood * share, reach, from: t, until: t + hours * TICKS_PER_HOUR };
  // (Over anyway by the time its park went: it was held.)
  if (why && sim.state.tick < now.until)
    sim.events.push({ kind: 'festivalOff', id: now.civic, info: { festival: now.id, why } });
  else
    sim.events.push({
      kind: 'festivalOver',
      id: now.civic,
      info: { festival: now.id, size: now.size, visitors: now.visitors, cost: f.last[now.id]?.cost ?? 0 },
    });
}

/** Test mode: hold a festival at once (the `festival` cheat), for e2e and pictures. */
export function festivalCheat(
  sim: Sim,
  id: FestivalId,
  size: Exclude<FestivalSize, 'none'>,
  dryRun: boolean,
): CommandResult {
  const def = FESTIVAL.get(id);
  if (!def || !FESTIVAL_SIZES.includes(size)) return fail('No such festival');
  const places = festivalPlaces(sim);
  if (!places.length) return fail('A festival needs an open park or plaza');
  if (dryRun) return ok(0);
  const f = festivalsOf(sim);
  const place = places.find((c) => c.id === f.choice[id]?.at) ?? places[0]!;
  const t = sim.state.tick;
  hold(sim, f, def, size, place, t, t + def.hours * TICKS_PER_HOUR, 0);
  return ok(0, { info: { civic: place.id, x: place.x, z: place.z } });
}

// ---------------------------------------------------------------- what the other systems read

/** The festival on now, if its hours aren't over. */
export function festivalNow(sim: Sim): FestivalNow | null {
  const now = sim.state.festivals?.now;
  return now && sim.state.tick >= now.from && sim.state.tick < now.until ? now : null;
}

const showOf = (now: FestivalNow): FestivalShow => FESTIVAL.get(now.id)!.shows[now.size];

/** Visitors it brings to the city today (`specialisationsHour`, beside a match day's). */
export function festivalVisitors(sim: Sim): number {
  return festivalNow(sim)?.visitors ?? 0;
}

/** Its crowd on the roads in from the highway (`runFreight`, beside a match day's). */
export function festivalCrowd(sim: Sim): { civic: Civic; trips: number } | null {
  const now = festivalNow(sim);
  const civic = now && sim.state.civics.get(now.civic);
  if (!now || !civic) return null;
  const show = showOf(now);
  return { civic, trips: Math.round((show.trips * now.visitors) / show.visitors) };
}

/** The lift to a home's mood near where it is held, or was yesterday (`happinessFactors`), or 0. */
export function festivalMood(sim: Sim, b: Building): number {
  const now = sim.state.festivals?.now;
  const t = sim.state.tick;
  if (now && t >= now.from) {
    const show = showOf(now);
<<<<<<< HEAD
    // (Its hours over and the hour's turn not come yet, there is no glow to read: homes sulked in between.)
    const share = t < now.until ? 1 : FESTIVAL_DAY.glow.share;
    return show.mood * share * Math.max(0, 1 - DMath.hypot(b.x - now.x, b.z - now.z) / show.reach);
=======
    const at = placeOf(sim, now);
    return show.mood * Math.max(0, 1 - DMath.hypot(b.x - at.x, b.z - at.z) / show.reach);
>>>>>>> fix-drawing
  }
  const g = sim.state.festivals?.glow;
  if (!g || t >= g.until) return 0;
  const left = Math.min(1, (g.until - t) / (g.until - g.from));
  return g.mood * left * Math.max(0, 1 - DMath.hypot(b.x - g.x, b.z - g.z) / g.reach);
}

// ---------------------------------------------------------------- for the page

/** In every frame's stats: the festival on now, the next one coming and today's match. Null in a city with no record. */
export interface FestivalsSummary {
  now: FestivalNow | null;
  next: { id: FestivalId; size: Exclude<FestivalSize, 'none'>; at: number } | null;
  match: MatchSummary | null;
}

export function festivalsSummary(sim: Sim): FestivalsSummary | null {
  const f = sim.state.festivals;
  if (!f) return null;
  let next: FestivalsSummary['next'] = null;
  for (const def of FESTIVALS) {
    const c = f.choice[def.id];
    if (!c) continue;
    const at = heldNext(def, f, sim.state.tick);
    if (!next || at < next.at) next = { id: def.id, size: c.size, at };
  }
  const now = festivalNow(sim);
  // (One opening within the hour is given too, so the page has its stalls up as the clock strikes.)
  const soon = now ?? (f.now && sim.state.tick < f.now.from ? f.now : null);
  // (In every frame: places to the tenth of a metre are near enough to draw by.)
  const near = (v: number) => Math.round(v * 10) / 10;
  const at = soon && placeOf(sim, soon);
  return {
    now: soon && at ? { ...soon, x: near(at.x), z: near(at.z) } : null,
    next,
    match: matchSummary(f),
  };
}

/** The `festivals` query: the year's calendar, the places to choose from, and the stadium's season. */
export interface FestivalsReport {
  calendar: {
    id: FestivalId;
    size: FestivalSize;
    /** The park the player picked (null: the best there is). */
    at: number | null;
    month: number;
    /** The tick it falls on next, whether or not it is to be held. */
    next: number;
    last: FestivalHeld | null;
    /** Why each size can't be chosen yet, or null. */
    locked: Record<Exclude<FestivalSize, 'none'>, string | null>;
    /** What each size costs this city now, and how many it should bring to the place it would be held in. */
    cost: Record<Exclude<FestivalSize, 'none'>, number>;
    visitors: Record<Exclude<FestivalSize, 'none'>, number>;
  }[];
  /** Why none can be chosen in this city now (a weekly challenge from before them), or null. */
  closed: string | null;
  /** Where one may be held, the best first, with the residents within 400 and 750 m of it. */
  places: { id: number; def: string; x: number; z: number; near: number; wide: number }[];
  season: SeasonReport | null;
  /** The mayor's backing for the stadium's team, and whether there is one to back. */
  club: FestivalSize;
  stadium: number | null;
}

export function festivalsReport(sim: Sim): FestivalsReport {
  const f = sim.state.festivals;
  const no = lifeForbids(sim);
  const lock = (show: FestivalShow) =>
    no ??
    (sim.isUnlocked(show.unlockPopulation)
      ? null
      : `Unlocks at ${formatInt(show.unlockPopulation)} residents`);
  const places = festivalPlaces(sim);
  const near = residentsNear(sim, places);
  const draw = (def: FestivalDef, size: Exclude<FestivalSize, 'none'>) => {
    const place = places.find((c) => c.id === f?.choice[def.id]?.at) ?? places[0];
    const share = place ? festivalRoom(civicDef(place)) : 1;
    return Math.round((def.shows[size].visitors * festivalScale(sim) * share) / 10) * 10;
  };
  return {
    calendar: FESTIVALS.map((def) => ({
      id: def.id,
      size: f?.choice[def.id]?.size ?? 'none',
      at: f?.choice[def.id]?.at ?? null,
      month: festivalMonth(def),
      next: heldNext(def, f, sim.state.tick),
      last: f?.last[def.id] ? { ...f.last[def.id]! } : null,
      locked: { small: lock(def.shows.small), big: lock(def.shows.big) },
      cost: { small: festivalCost(sim, def.shows.small), big: festivalCost(sim, def.shows.big) },
      visitors: { small: draw(def, 'small'), big: draw(def, 'big') },
    })),
    closed: no,
    places: places.map((c, i) => ({ id: c.id, def: c.def, x: c.x, z: c.z, ...near[i]! })),
    season: seasonReport(sim),
    club: f?.club ?? 'none',
    stadium: openProject(sim, 'stadium')?.id ?? null,
  };
}

/** Residents within 400 and 750 m of each place (metres a festival's good cheer carries, small and big). */
function residentsNear(sim: Sim, places: readonly Civic[]): { near: number; wide: number }[] {
  const out = places.map(() => ({ near: 0, wide: 0 }));
  // (Homes are gathered by 64 m squares first: a big city has more of them than there are squares.)
  const size = 64;
  const squares = new Map<number, { x: number; z: number; pop: number }>();
  for (const b of sim.state.buildings.values()) {
    if (b.zone !== ZONE_R || b.state !== BState.Active || b.pop <= 0) continue;
    const key = Math.floor(b.x / size) * 1024 + Math.floor(b.z / size);
    const q = squares.get(key);
    if (q) q.pop += b.pop;
    else squares.set(key, { x: b.x, z: b.z, pop: b.pop });
  }
  for (const q of squares.values())
    for (const [i, c] of places.entries()) {
      const d = DMath.hypot(q.x - c.x, q.z - c.z);
      if (d > 750) continue;
      out[i]!.wide += q.pop;
      if (d <= 400) out[i]!.near += q.pop;
    }
  return out;
}

/**
 * Load-time repair (`repairState`): a save edited by hand may name a festival or a size there isn't; those
 * choices are dropped, as a look that isn't a hash is.
 */
export function repairFestivals(f: Festivals): void {
  const record = (v: unknown): boolean => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!record(f.choice)) f.choice = {};
  if (!record(f.last)) f.last = {};
  for (const id of Object.keys(f.choice) as FestivalId[])
    if (!FESTIVAL.has(id) || !['small', 'big'].includes(f.choice[id]?.size ?? '')) delete f.choice[id];
  for (const id of Object.keys(f.last) as FestivalId[])
    if (!FESTIVAL.has(id) || !record(f.last[id])) delete f.last[id];
  if (f.now && (!FESTIVAL.has(f.now.id) || !['small', 'big'].includes(f.now.size))) delete f.now;
  if (f.club && !['small', 'big'].includes(f.club)) delete f.club;
  // A league with teams missing is begun again on the next match day.
  const table = f.season?.table;
  if (f.season && (!Array.isArray(table) || table.length !== LEAGUE.teams || table[0]?.team !== 0))
    delete f.season;
}

import {
  FESTIVAL,
  FESTIVALS,
  FESTIVAL_SIZES,
  type CupRound,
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
  MONTHS_PER_YEAR,
  START_MONTH,
  START_TICK_OFFSET,
  TICKS_PER_HOUR,
  TICKS_PER_MONTH,
  dateOf,
} from '../time';
import type { Building } from '../world/buildings';
import { civicDef, civicOnline, type Civic } from '../world/civic';

/**
 * Festivals and the stadium's season (City Life, feature 3; docs/plans/city-life-parts.md).
 *
 * `SimState.festivals` is kept as the war's parts are: absent until first used, so a city that never holds
 * one is the same to the bit. Nothing is held until the mayor asks (`setFestival`), and a choice taken
 * back before anything was held takes the whole record with it. The stadium's match days stay what M17
 * made them (`SimState.matchDay`); what City Life adds round them (a visiting team, a result, the table,
 * the cup) is `season`, from the first match day played.
 *
 * What is here now: the record, the mayor's choice, the calendar's arithmetic and what the other systems
 * read while a festival is on. Holding one (`festivalsMonth`, `festivalsHour`) is feature 3's to write.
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
  /** Where: the park's id, and its spot (kept, should it be bulldozed in the middle of things). */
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
  tick: number;
  size: Exclude<FestivalSize, 'none'>;
  civic: number;
  visitors: number;
  cost: number;
}

/** A team's line in the table; points come from `LEAGUE.points`. */
export interface TeamRow {
  /** 0: the city's own; a neighbour's id; below 0, one of `LEAGUE.others` (−1 the first). */
  team: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
}

export interface MatchResult {
  tick: number;
  /** The visitors, as `TeamRow.team`, and their town's name then. */
  team: number;
  name: string;
  home: number;
  away: number;
  /** The cup round it was, if it was the cup's. */
  cup?: CupRound;
}

export interface Season {
  /** The calendar year it is played in (`dateOf(tick).year`). */
  year: number;
  table: TeamRow[];
  /** The latest results, newest last (at most `LEAGUE.results`). */
  results: MatchResult[];
  /** How far the city is in this year's cup: the round it plays next, or how it ended. */
  cup: CupRound | 'won' | 'out';
  /** Leagues and cups won over the city's life. */
  titles: { league: number; cup: number };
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
function tidy(sim: Sim): void {
  const f = sim.state.festivals;
  if (f && !f.now && !f.season && !Object.keys(f.choice).length && !Object.keys(f.last).length)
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
    tidy(sim);
    return ok(0);
  }
  const show = def.shows[size];
  if (!sim.isUnlocked(show.unlockPopulation))
    return fail(`Unlocks at ${formatInt(show.unlockPopulation)} residents`);
  if (typeof at === 'number' && !festivalPlaces(sim).some((c) => c.id === at))
    return fail('A festival needs an open park or plaza');
  if (dryRun) return ok(0, { info: { cost: show.cost } });
  const f = festivalsOf(sim);
  const place = at === undefined ? f.choice[id]?.at : at;
  f.choice[id] = { size, ...(typeof place === 'number' ? { at: place } : {}) };
  return ok(0, { info: { cost: show.cost } });
}

/** Parks and plazas a festival can be held in, the best first: the largest, then the oldest. */
export function festivalPlaces(sim: Sim): Civic[] {
  const area = (c: Civic) => civicDef(c).w * civicDef(c).d;
  return [...sim.state.civics.values()]
    .filter((c) => civicDef(c).category === 'parks' && !civicDef(c).leisure && civicOnline(c))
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

// ---------------------------------------------------------------- the slots (feature 3 writes these)

/** As each month closes, after the stadium's match day is called (`projectEvents`): the season. */
export function festivalsMonth(_sim: Sim): void {}

/** Every game hour, before the visitors are counted, only in a city with a record: opening and closing. */
export function festivalsHour(_sim: Sim): void {}

/** Test mode: hold a festival at once (the `festival` cheat), for e2e and pictures. */
export function festivalCheat(
  _sim: Sim,
  _id: FestivalId,
  _size: Exclude<FestivalSize, 'none'>,
  _dryRun: boolean,
): CommandResult {
  return fail('Festivals can’t be held yet');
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
  return now && civic ? { civic, trips: showOf(now).trips } : null;
}

/** The lift to a home's mood near where it is held (`happinessFactors`), or 0. */
export function festivalMood(sim: Sim, b: Building): number {
  const now = festivalNow(sim);
  if (!now) return 0;
  const show = showOf(now);
  return show.mood * Math.max(0, 1 - DMath.hypot(b.x - now.x, b.z - now.z) / show.reach);
}

// ---------------------------------------------------------------- for the page

/** In every frame's stats: the festival on now and the next one coming. Null in a city with no record. */
export interface FestivalsSummary {
  now: FestivalNow | null;
  next: { id: FestivalId; size: Exclude<FestivalSize, 'none'>; at: number } | null;
}

export function festivalsSummary(sim: Sim): FestivalsSummary | null {
  const f = sim.state.festivals;
  if (!f) return null;
  let next: FestivalsSummary['next'] = null;
  for (const def of FESTIVALS) {
    const c = f.choice[def.id];
    if (!c) continue;
    const at = nextOpening(def, sim.state.tick);
    if (!next || at < next.at) next = { id: def.id, size: c.size, at };
  }
  const now = festivalNow(sim);
  return { now: now ? { ...now } : null, next };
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
  }[];
  places: { id: number; def: string; x: number; z: number }[];
  season: Season | null;
}

export function festivalsReport(sim: Sim): FestivalsReport {
  const f = sim.state.festivals;
  const lock = (show: FestivalShow) =>
    sim.isUnlocked(show.unlockPopulation) ? null : `Unlocks at ${formatInt(show.unlockPopulation)} residents`;
  return {
    calendar: FESTIVALS.map((def) => ({
      id: def.id,
      size: f?.choice[def.id]?.size ?? 'none',
      at: f?.choice[def.id]?.at ?? null,
      month: festivalMonth(def),
      next: nextOpening(def, sim.state.tick),
      last: f?.last[def.id] ? { ...f.last[def.id]! } : null,
      locked: { small: lock(def.shows.small), big: lock(def.shows.big) },
    })),
    places: festivalPlaces(sim).map((c) => ({ id: c.id, def: c.def, x: c.x, z: c.z })),
    season: f?.season ? structuredClone(f.season) : null,
  };
}

/**
 * Load-time repair (`repairState`): a save edited by hand may name a festival or a size there isn't; those
 * choices are dropped, as a look that isn't a hash is.
 */
export function repairFestivals(f: Festivals): void {
  for (const id of Object.keys(f.choice) as FestivalId[])
    if (!FESTIVAL.has(id) || !['small', 'big'].includes(f.choice[id]!.size)) delete f.choice[id];
  for (const id of Object.keys(f.last) as FestivalId[]) if (!FESTIVAL.has(id)) delete f.last[id];
  if (f.now && (!FESTIVAL.has(f.now.id) || !['small', 'big'].includes(f.now.size))) delete f.now;
}

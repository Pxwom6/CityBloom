/**
 * A month as the page saw it, for the town newspaper (City Life, feature 2): what happened, when and where, and
 * the weather, kept from the frames as they come. What is news in it, and the words for that, are
 * `paperNews.ts` and `paperDesk.ts`, which come later than a city's page (`src/late/words.ts`).
 */
import type { WeatherKind } from '../data/climate';
import type { Facts, StoryKind } from '../data/paper';
import { ZONE_R } from '../data/zones';
import type { CityStats, FrameDiff } from '../sim/protocol';
import type { MatchSummary } from '../sim/systems/season';
import { hourOfDay } from '../sim/time';
import { BState } from '../sim/world/buildings';
import type { ClientWorld } from './world';

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface Place {
  x: number;
  z: number;
}

/** Something that happened, for the paper to weigh up. */
export interface NewsItem {
  kind: StoryKind;
  /** The heavier leads (a disaster 100, a milestone 88, a quiet month 15). */
  weight: number;
  facts: Facts;
  /** What the words may take for granted (`StoryTemplate.when`). */
  tags?: readonly string[];
  /** Where, for the picture and for flying the camera there. */
  at?: Place;
  /** How much ground the picture takes in (m from the camera to the place). */
  span?: number;
  /** The hour it happened at, when that was at night. */
  night?: number;
  /** How a resident asked about it feels. */
  tone?: 'good' | 'bad';
  /** Nothing funny goes on the page with it. */
  solemn?: boolean;
}

type Info = Record<string, number | string>;

/** An event as it was when it happened: what it was about may be gone by the month's end. */
export interface Happening {
  kind: string;
  id: number;
  info: Info;
  at?: Place;
  hour: number;
  tick: number;
  /** The weather it happened in. */
  sky: WeatherKind;
  /** The city building it was about. */
  def?: string;
}

/** Events that come by the hundred: counted, with where the last one was. */
export const COUNTED: ReadonlySet<string> = new Set([
  'built',
  'upgrading',
  'patientSaved',
  'crimeStopped',
  'crime',
  'abandoned',
  'closed',
  'decayed',
  'demolished',
  'collapsed',
  'unitTrained',
  'roadRepaired',
]);
/** Other events kept in full, at most (a war's month is a busy one). */
export const KEPT = 300;
/** Buildings cleared that are remembered one by one, at most. */
export const RAZED = 2_000;

export type Utility = 'power' | 'water' | 'sewage';
const UTILITIES: readonly Utility[] = ['power', 'water', 'sewage'];

/** Hours at which a picture is taken by night. */
export const isNight = (hour: number): boolean => hour < 6 || hour >= 20;

/** One month as the page saw it. Told of every frame, so it only counts. */
export class MonthLog {
  readonly happened: Happening[] = [];
  readonly counts = new Map<string, number>();
  readonly last = new Map<string, Place>();
  /** Buildings the mayor had cleared, by id: an undo puts them back where they stood. */
  readonly razed = new Set<number>();
  /** Game minutes of each kind of weather, and the temperatures reached. */
  readonly sky = new Map<WeatherKind, number>();
  high = -Infinity;
  low = Infinity;
  /** The most buildings short of each at once, and for how many game minutes any were. */
  readonly short: Record<Utility, { most: number; ticks: number }> = {
    power: { most: 0, ticks: 0 },
    water: { most: 0, ticks: 0 },
    sewage: { most: 0, ticks: 0 },
  };
  /** Streets named since the month began, and a place on each. */
  readonly streets = new Map<string, Place>();
  /** The city as the month began. */
  readonly start: {
    tick: number;
    population: number;
    approval: number;
    policies: Set<string>;
    deals: Set<number>;
  };
  /** The month's match, with the minutes of its goals. */
  goals: Pick<MatchSummary, 'civic' | 'home' | 'away'> | null = null;
  /** The city's first sand was laid this month. */
  newBeach = false;
  /** When this page's clock said the month began (ms since 1970): what the player did since is this month's. */
  readonly since = Date.now();
  /** Taxes as the month began (null: not known, a city just opened). */
  taxes: number[] | null = null;
  private lastTick: number;

  constructor(
    stats: CityStats,
    /** What outlasts a month: the streets known, the city's buildings by id, and its ruins. */
    readonly known: Known,
  ) {
    this.lastTick = stats.tick;
    this.start = {
      tick: stats.tick,
      population: stats.population,
      approval: stats.approval,
      policies: new Set(stats.policies),
      deals: new Set(stats.region.deals.map((d) => d.id)),
    };
    this.known.had = new Map();
    for (const c of this.known.civics.values())
      this.known.had.set(c.def, (this.known.had.get(c.def) ?? 0) + 1);
  }

  count(kind: string): number {
    return this.counts.get(kind) ?? 0;
  }

  of(kind: string): Happening[] {
    return this.happened.filter((h) => h.kind === kind);
  }

  frame(diff: FrameDiff, world: Pick<ClientWorld, 'buildings' | 'netState'>): void {
    const w = diff.stats.weather;
    const dt = Math.max(0, diff.tick - this.lastTick);
    this.lastTick = diff.tick;
    this.sky.set(w.kind, (this.sky.get(w.kind) ?? 0) + dt);
    this.high = Math.max(this.high, w.temp);
    this.low = Math.min(this.low, w.temp);
    for (const u of UTILITIES) {
      const n = diff.stats.utilities[u].unserved;
      if (n <= 0) continue;
      this.short[u].most = Math.max(this.short[u].most, n);
      this.short[u].ticks += dt;
    }
    for (const s of diff.net?.segments ?? []) {
      if (!s.name || this.known.streets.has(s.name)) continue;
      const a = world.netState.nodes.get(s.a);
      const b = world.netState.nodes.get(s.b);
      this.known.streets.add(s.name);
      if (a && b) this.streets.set(s.name, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    }
    const match = diff.stats.festivals?.match;
    if (match) this.goals = { civic: match.civic, home: match.home, away: match.away };
    if (diff.beach !== undefined) {
      if (diff.beach && !this.known.sand) this.newBeach = true;
      this.known.sand = !!diff.beach;
    }
    for (const e of diff.events ?? []) this.note(e, diff.tick, w.kind, world);
    // (After the events: one about a building just taken away still finds it.)
    for (const id of diff.civics?.removed ?? []) this.known.civics.delete(id);
    for (const c of diff.civics?.upserts ?? []) this.known.civics.set(c.id, { def: c.def, x: c.x, z: c.z });
  }

  private note(
    e: NonNullable<FrameDiff['events']>[number],
    tick: number,
    sky: WeatherKind,
    world: Pick<ClientWorld, 'buildings'>,
  ): void {
    const info = e.info ?? {};
    const civic = this.known.civics.get(e.id) ?? null;
    const b = world.buildings.get(e.id);
    const at =
      typeof info.x === 'number' && typeof info.z === 'number'
        ? { x: info.x, z: info.z }
        : b
          ? { x: b.x, z: b.z }
          : civic
            ? { x: civic.x, z: civic.z }
            : undefined;
    // A ruin cleared away is not the mayor's doing.
    if (e.kind === 'destroyed' || e.kind === 'decayed' || e.kind === 'collapsed') this.known.ruins.add(e.id);
    if (e.kind === 'demolished') {
      // (Nor is one cleared, put back by an undo and cleared again two of them.)
      if (this.known.ruins.delete(e.id) || this.razed.has(e.id)) return;
      if (this.razed.size < RAZED) this.razed.add(e.id);
    }
    if (COUNTED.has(e.kind)) {
      this.counts.set(e.kind, this.count(e.kind) + 1);
      // (Where homes were built, not a shop or a works: it is told as people moving in.)
      if (at && (e.kind !== 'built' || b?.zone === ZONE_R)) this.last.set(e.kind, at);
      return;
    }
    if (this.happened.length < KEPT)
      this.happened.push({
        kind: e.kind,
        id: e.id,
        info,
        hour: Math.floor(hourOfDay(tick)),
        tick,
        sky,
        ...(at ? { at } : {}),
        ...(civic ? { def: civic.def } : {}),
      });
  }
}

/** What the log knows from month to month. */
export interface Known {
  streets: Set<string>;
  civics: Map<number, { def: string } & Place>;
  ruins: Set<number>;
  /** How many of each city building stood as the month began. */
  had: Map<string, number>;
  /** Whether the city has a beach. */
  sand: boolean;
}

export function knownOf(world: ClientWorld): Known {
  const streets = new Set<string>();
  for (const s of world.netState.segments.values()) if (s.name) streets.add(s.name);
  const ruins = new Set<number>();
  for (const b of world.buildings.values()) if (b.state === BState.Rubble) ruins.add(b.id);
  return {
    streets,
    civics: new Map([...world.civics.values()].map((c) => [c.id, { def: c.def, x: c.x, z: c.z }])),
    ruins,
    had: new Map(),
    sand: !!world.beach,
  };
}

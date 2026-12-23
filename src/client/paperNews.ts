/**
 * The month's news for the town newspaper (City Life, feature 2): what happened, found in the frames as
 * they pass (`MonthLog`) and in a few of the sim's answers as the month closes (`gatherNews`). Everything
 * here is read from the city as it is: a story's facts are true, and what nobody can tell is left out, so
 * the template that wanted it is passed over.
 *
 * The other features' news (festivals, matches, the water, stickers) is `paperLife.ts`.
 */
import { CIVIC, type CivicDef } from '../data/civic';
import { CLIMATES, seasonOf, type WeatherKind } from '../data/climate';
import { MILESTONES } from '../data/progression';
import { POLICIES } from '../data/policies';
import { ZONE_I, ZONE_R } from '../data/zones';
import { MASTHEADS, type Facts, type StoryKind } from '../data/paper';
import { BState } from '../sim/world/buildings';
import { MONTHS_PER_YEAR, calendarMonth, hourOfDay } from '../sim/time';
import { plural } from '../sim/words';
import type { BudgetReport, CityStats, FrameDiff } from '../sim/protocol';
import type { FestivalsReport } from '../sim/systems/festivals';
import type { MatchSummary } from '../sim/systems/season';
import type { WaterReport } from '../sim/systems/waterLeisure';
import { nameInSentence } from '../ui/warWords';
import { isWarm, lifeNews } from './paperLife';
import { capital, inWords, listed, num, some } from './paperWords';
import type { RoadSegment } from '../sim/world/network';
import type { StreetNames } from './names';
import { busiestCell } from './timelapseThin';
import type { ClientWorld } from './world';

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
const COUNTED = new Set([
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
const KEPT = 300;

export type Utility = 'power' | 'water' | 'sewage';
const UTILITIES: readonly Utility[] = ['power', 'water', 'sewage'];

/** Hours at which a picture is taken by night. */
export const isNight = (hour: number): boolean => hour < 6 || hour >= 20;

/** One month as the page saw it. Told of every frame, so it only counts. */
export class MonthLog {
  readonly happened: Happening[] = [];
  readonly counts = new Map<string, number>();
  readonly last = new Map<string, Place>();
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
  goals: MatchSummary | null = null;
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
    private readonly known: Known,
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
    if (match) this.goals = match;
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
    if (e.kind === 'demolished' && this.known.ruins.delete(e.id)) return;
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

// ——— Words for facts ———

const money = (v: number): string => `$${num(Math.abs(v))}`;
const percent = (v: number): string => `${Math.round(v * 100)}%`;
const NTH = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** What a building is called in the middle of a sentence, where its own name won't do. */
const CALLED: Readonly<Record<string, string>> = {
  wind: 'wind farm',
  septic: 'septic tank',
  outflow: 'sewage outflow',
  militaryhq: 'military headquarters',
  raillink: 'rail link',
};
const buildingName = (d: CivicDef): string =>
  d.category === 'custom' ? 'landmark' : (CALLED[d.id] ?? nameInSentence(d.name));
/** "a clinic", "an airport", "a university". */
const withArticle = (name: string): string => `${/^(?!uni)[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

const buildingFacts = (d: CivicDef): Facts => {
  const building = buildingName(d);
  return { building, Building: capital(building), aBuilding: withArticle(building) };
};

const kindOfPlace = (population: number): string =>
  population < 2_000 ? 'village' : population < 10_000 ? 'town' : 'city';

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

/**
 * The words the news makes for itself, beside the templates' and the names of things (`paperCheck.ts` knows an
 * issue from another page by them): numbers, counts and what was short, broken or won. A fact worded anew here or in
 * `paperLife.ts` goes in this list (a test plays a year and says which are missing).
 */
export const NEWS_WORDS: readonly string[] = [
  ...MONTHS,
  ...NTH,
  ...Object.values(CALLED),
  'no first second third fourth fifth sixth th million',
  'a an and more landmark village town city',
  'building buildings fire fires year years people person minutes min',
  'earthquake tornado flood meteor electricity water rubbish',
  'C on penalties a neighbour the city couldn’t back its team',
  'Residents. Pleased with the mayor. Getting to work. In the treasury.',
  'The management, aged',
  'a new place, the old street',
];

// ——— How much each new building is worth, and what may be said of it ———

const OPENING: Readonly<Record<string, readonly [weight: number, ...tags: string[]]>> = {
  firestation: [40, 'fire', 'doors'],
  police: [40, 'police', 'doors'],
  clinic: [40, 'health', 'doors'],
  hospital: [56, 'health', 'doors'],
  primary: [42, 'school', 'doors'],
  highschool: [44, 'highschool', 'doors'],
  university: [58, 'university', 'doors'],
  library: [40, 'library', 'doors'],
  park_small: [30, 'park'],
  park_large: [42, 'park'],
  plaza: [36, 'plaza'],
  wind: [36, 'power', 'wind'],
  coal: [40, 'power', 'coal'],
  solar: [38, 'power', 'solar'],
  nuclear: [58, 'power'],
  pump: [30, 'water'],
  riverpump: [30, 'water'],
  outflow: [28, 'sewage'],
  septic: [28, 'sewage'],
  treatment: [32, 'sewage'],
  landfill: [30, 'landfill'],
  recycling: [34, 'recycling'],
  works: [34, 'works'],
  busdepot: [44, 'busdepot', 'doors'],
  tramdepot: [44, 'doors'],
  station: [56, 'station', 'doors'],
  airport: [62, 'airport'],
  seaport: [60, 'seaport'],
  oremine: [38, 'oremine'],
  oilwell: [38, 'oilwell'],
  techpark: [46, 'techpark', 'doors'],
  hotel: [44, 'hotel', 'doors'],
  ferrypier: [38, 'pier'],
  marina: [54, 'marina'],
  fishingpier: [38, 'fishingpier'],
  clocktower: [62, 'landmark', 'clocktower'],
  wheel: [62, 'landmark', 'wheel'],
  shelter: [38, 'shelter'],
};

function opening(d: CivicDef): readonly [number, ...string[]] {
  const own = OPENING[d.id];
  if (own) return own;
  if (d.category === 'custom') return [60, 'own'];
  if (d.category === 'landmark') return [62, 'landmark'];
  if (d.category === 'military') return [34, 'military'];
  if (d.category === 'power') return [38, 'power'];
  return [32];
}

/** Round figures worth a line when the treasury first passes them. */
const MARKS = [
  100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000, 25_000_000, 50_000_000,
];
const markName = (m: number): string =>
  m >= 1_000_000 ? `$${(m / 1_000_000).toLocaleString('en-US')} million` : `$${num(m)}`;

export interface MonthNews {
  log: MonthLog;
  known: Known;
  world: ClientWorld;
  names: Pick<StreetNames, 'street' | 'neighbourhood'>;
  /** The month that closed (months since the city was founded), and the tick now. */
  month: number;
  tick: number;
  /** The issue this is for, 1 for the city's first, and what the last one was called. */
  no: number;
  before: { style: string; population: number } | null;
  budget: BudgetReport | null;
  /** What happened to the residents the player follows: a sentence each. */
  people: readonly { name: string; line: string; gone: boolean; at?: Place }[];
  /** The calendar and the stadium's season, the ferries and the beach, where the city has any. */
  festivals?: FestivalsReport | null;
  water?: WaterReport | null;
  /** Stickers the player won this month. */
  stickers?: readonly { name: string; shiny?: boolean }[];
}

/** The nearest street to a place, its neighbourhood, and both as an address. */
export function placeWords(
  world: ClientWorld,
  names: MonthNews['names'],
  at: Place,
): { street?: string; hood: string } {
  const near = world.net.nearestSegment(at, 140);
  const name = near && world.netState.segments.get(near.seg)?.name;
  return { ...(name ? { street: name } : {}), hood: names.neighbourhood(at.x, at.z) };
}

/** Somewhere in town worth a picture when nothing says where: a home, another each month (`turn`). */
export function somewhere(world: ClientWorld, turn: number): Place | undefined {
  const lived = [...world.buildings.values()].filter((b) => b.zone === ZONE_R && b.state === BState.Active);
  const list = lived.length ? lived : [...world.buildings.values()];
  if (!list.length) return undefined;
  // (A stride that shares nothing with most counts, so the paper gets about.)
  const b = list[(turn * 7919 + 13) % list.length]!;
  return { x: b.x, z: b.z };
}

/** News of the whole town has the whole town in its picture: its middle, from as far as its size asks. */
function townView(world: ClientWorld): Partial<NewsItem> {
  const middle = busiestCell([...world.buildings.values()].filter((b) => b.zone !== ZONE_I));
  const n = world.stats.population;
  const span = n < 600 ? 170 : n < 5_000 ? 240 : n < 20_000 ? 320 : 400;
  return { ...(middle ? { at: { x: middle.x, z: middle.z } } : {}), span };
}

/** The facts every story may use, for a story set `at` a place. */
export function commonFacts(m: MonthNews, at?: Place): Facts {
  const s = m.world.stats;
  const mast = [...MASTHEADS].reverse().find((x) => s.population >= x.population) ?? MASTHEADS[0]!;
  return {
    town: capital(s.cityName),
    kind: kindOfPlace(s.population),
    residents: num(s.population),
    people: plural(s.population, 'person', 'people'),
    month: MONTHS[calendarMonth(m.month)]!,
    paper: mast.short,
    ...(at ? placeWords(m.world, m.names, at) : {}),
  };
}

/** A month's news, each item with its facts. In no order: `rankNews` puts the heaviest first. */
export function gatherNews(m: MonthNews): NewsItem[] {
  const out: NewsItem[] = [];
  const { log, world } = m;
  const s = world.stats;
  const home = somewhere(world, m.month + 1);
  const add = (kind: StoryKind, weight: number, facts: Facts = {}, more: Partial<NewsItem> = {}) => {
    const at = more.at ?? home;
    out.push({ kind, weight, ...more, ...(at ? { at } : {}), facts: { ...commonFacts(m, at), ...facts } });
  };

  // Always something: nothing.
  add('quiet', 15);

  // The paper itself.
  if (m.no === 1) {
    const years = Math.floor(m.month / MONTHS_PER_YEAR);
    if (years > 0)
      add('first', 90, { years: some(years, 'year') }, { tags: ['old'], tone: 'good', ...townView(world) });
    else add('first', 90, {}, { tone: 'good', ...townView(world) });
  }
  const mast = [...MASTHEADS].reverse().find((x) => s.population >= x.population) ?? MASTHEADS[0]!;
  if (m.before && m.before.style !== mast.style && mast.style === 'broadsheet')
    add('paper', 52, {}, { tone: 'good', ...townView(world) });

  // How the town grew.
  const reached = log.of('milestone').at(-1);
  const rank = reached && MILESTONES[reached.id]?.name.toLowerCase();
  if (rank) add('milestone', 88, { rank }, { tone: 'good', ...townView(world) });
  // (A city that held its Town Day has had its birthday told already.)
  const party = log.of('festival').some((e) => e.info.festival === 'townday');
  if (m.month > 0 && m.month % MONTHS_PER_YEAR === 0 && !party) {
    const n = m.month / MONTHS_PER_YEAR;
    add(
      'anniversary',
      n % 5 === 0 ? 66 : 44,
      { years: some(n, 'year'), Years: capital(some(n, 'year')), nth: NTH[n] ?? num(n) },
      { tone: 'good', ...townView(world) },
    );
  }
  const grown = s.population - log.start.population;
  const enough = Math.max(10, log.start.population * 0.02);
  if (m.no > 1 && grown >= enough) {
    const boom = grown >= 150 && grown >= log.start.population * 0.3;
    const at = log.last.get('built');
    add(
      'homes',
      boom ? 46 : 18 + Math.min(14, (grown / Math.max(1, log.start.population)) * 60),
      { newcomers: `${num(grown)} people` },
      { tags: [boom ? 'boom' : 'up'], ...(at ? { at } : {}), span: 150, tone: 'good' },
    );
  } else if (m.no > 1 && -grown >= enough)
    add('homes', 46, { leavers: `${num(-grown)} people` }, { tags: ['down'], tone: 'bad' });
  const emptied = log.count('abandoned');
  if (emptied >= Math.max(1, s.buildings * 0.004)) {
    const buildings = some(emptied, 'building');
    add(
      'empty',
      24 + Math.min(20, emptied * 2),
      { buildings, Buildings: capital(buildings) },
      { at: log.last.get('abandoned'), span: 100, tone: 'bad' },
    );
  }

  built(m, add);

  // Roads.
  const live = new Set([...world.netState.segments.values()].map((x) => x.name));
  const streets = [...log.streets].filter(([name]) => live.has(name));
  if (streets.length && m.no > 1) {
    const [street, at] = streets[streets.length - 1]!;
    const count = inWords(streets.length);
    add(
      'roads',
      20 + Math.min(12, streets.length * 2),
      { count, Count: capital(count), street },
      { tags: [streets.length > 1 ? 'many' : 'one'], at, span: 140, tone: 'good' },
    );
  }

  trouble(m, add);
  fromEvents(m, add);
  lifeNews(m, add);

  // The town's own business.
  // (The highway into town is always the busiest road there is, which is no news.)
  let seg: RoadSegment | undefined;
  let cars = 0;
  for (const [id, volume] of world.traffic) {
    const s = world.netState.segments.get(id);
    if (volume > cars && s?.name && !HIGHWAYS.has(s.type)) [seg, cars] = [s, volume];
  }
  if (seg?.name && cars >= 250) {
    const mid = world.net.curve(seg.id).pointAt(world.net.curve(seg.id).length / 2);
    const minutes = Math.round(s.avgCommute / 60);
    const on = { at: { x: mid.x, z: mid.z }, span: 110 };
    add('traffic', 11, { cars: num(cars), street: seg.name }, { tags: ['busy'], ...on });
    if (minutes >= 25)
      add('traffic', 30, { minutes: `${minutes} minutes` }, { tags: ['slow'], ...on, tone: 'bad' });
    else if (minutes >= 2 && minutes <= 8 && s.population >= 500)
      add('traffic', 10, { minutes: `${minutes} minutes` }, { tags: ['quick'], tone: 'good' });
  }
  const buses = world.lines.filter((l) => l.mode === 'bus').reduce((n, l) => n + l.riders, 0);
  if (buses >= 40) {
    const stop = [...world.stops.values()][m.month % Math.max(1, world.stops.size)];
    add('buses', 12, { riders: num(buses) }, { ...(stop ? { at: stop, span: 90 } : {}) });
  }
  if (s.workers >= 100) {
    const vacancies = s.jobs - s.jobsFilled;
    if (s.unemployed >= s.workers * 0.12)
      add('jobs', 30, { jobless: `${num(s.unemployed)} people` }, { tags: ['short'], tone: 'bad' });
    else if (vacancies >= 30 && vacancies >= s.jobs * 0.12)
      add('jobs', 14, { vacancies: num(vacancies) }, { tags: ['hiring'] });
  }
  // (On the day of a festival or a match there is no asking what brought them.)
  const drawn = log.of('festival').length + log.of('matchResult').length > 0;
  if (s.visitors >= 100 && !drawn) add('visitors', 13, { visitors: num(s.visitors) }, { tone: 'good' });
  if (s.population >= 200) {
    if (s.approval >= 0.75) add('mood', 14, { mood: percent(s.approval) }, { tags: ['high'], tone: 'good' });
    else if (s.approval <= 0.42)
      add('mood', s.approval <= 0.3 ? 42 : 32, { mood: percent(s.approval) }, { tags: ['low'], tone: 'bad' });
  }
  ledger(m, add);

  // The council's rules, and the neighbours.
  const rules = new Set(s.policies);
  for (const p of POLICIES) {
    const was = log.start.policies.has(p.id);
    if (was !== rules.has(p.id))
      add('policy', was ? 30 : 38, { policy: p.name }, { tags: was ? ['off'] : ['on', p.id] });
  }
  const goods = { power: 'electricity', water: 'water', garbage: 'rubbish' } as const;
  for (const d of s.region.deals) {
    const n = s.region.neighbours.find((x) => x.id === d.neighbour);
    if (!n || log.start.deals.has(d.id)) continue;
    const tag = d.resource !== 'garbage' ? d.direction : d.direction === 'buy' ? 'rubbish' : 'theirs';
    add('deal', 34, { neighbour: n.name, goods: goods[d.resource] }, { tags: [tag], tone: 'good' });
  }
  const towns = s.region.neighbours;
  const n = towns[m.month % Math.max(1, towns.length)];
  if (n && s.population >= 100)
    add(
      'neighbour',
      8,
      { neighbour: n.name, theirs: num(n.population) },
      { tags: [n.population > s.population ? 'bigger' : 'smaller'] },
    );

  // (Each of them in turn has the first word, so it isn't always the same one in the paper.)
  const turn = m.month % Math.max(1, m.people.length);
  for (const p of [...m.people.slice(turn), ...m.people.slice(0, turn)])
    add(
      'person',
      p.gone ? 36 : 20,
      { name: p.name, line: p.line },
      { ...(p.at ? { at: p.at } : {}), span: 90, tags: [p.gone ? 'gone' : 'here'] },
    );
  return out;
}

const HIGHWAYS: ReadonlySet<string> = new Set(['highway', 'motorway', 'ramp']);

export type Add = (kind: StoryKind, weight: number, facts?: Facts, more?: Partial<NewsItem>) => void;

/** What the mayor built, moved and took down. */
function built(m: MonthNews, add: Add): void {
  const { log, world, known } = m;
  const opened = new Map<string, { n: number; at: Place }>();
  for (const e of log.of('civicBuilt')) {
    // (Undone or bulldozed since: it never opened. A big project opens when its last stage is done.)
    const c = world.civics.get(e.id);
    const d = c && CIVIC.get(c.def);
    if (!c || !d || 'project' in d) continue;
    // (The ferry's first day is the news, not the piers it goes from.)
    if (d.ferry && log.of('ferryStarted').length) continue;
    opened.set(c.def, { n: (opened.get(c.def)?.n ?? 0) + 1, at: { x: c.x, z: c.z } });
  }
  const news = [...opened]
    .map(([id, o]) => {
      const d = CIVIC.get(id)!;
      const [weight, ...tags] = opening(d);
      if (d.ferry && !world.lines.some((l) => l.mode === 'ferry')) tags.push('lonely');
      // The town's third clinic is less of a surprise than its first.
      const had = known.had.get(id) ?? 0;
      return { d, ...o, tags, weight: weight - Math.min(14, had * 5) };
    })
    .sort((a, b) => b.weight - a.weight);
  if (news.length >= 3) {
    const [first] = news;
    const names = news.slice(0, 4).map(({ d, n }) => {
      const name = buildingName(d);
      return n === 1 ? withArticle(name) : some(n, name, manyOf(name));
    });
    const count = news.reduce((a, x) => a + x.n, 0);
    const words = inWords(count);
    const list = news.length > 4 ? `${names.join(', ')} and more` : listed(names);
    add(
      'openings',
      44,
      { count: words, Count: capital(words), List: capital(list) },
      { at: first!.at, span: 130, tone: 'good' },
    );
  }
  for (const x of news.slice(0, 2))
    add('opening', x.weight, buildingFacts(x.d), { tags: x.tags, at: x.at, span: spanOf(x.d), tone: 'good' });

  for (const e of log.of('projectDone')) {
    const d = CIVIC.get(e.def ?? '');
    if (d)
      add('project', 86, buildingFacts(d), { at: e.at, tags: [d.id], span: spanOf(d) + 40, tone: 'good' });
  }
  const works = log.of('projectWaiting').at(-1) ?? log.of('projectStage').at(-1);
  const wd = works && CIVIC.get(works.def ?? '');
  if (works && wd) {
    const waiting = works.kind === 'projectWaiting';
    add('works', waiting ? 34 : 17, buildingFacts(wd), {
      tags: [waiting ? 'waiting' : 'stage'],
      at: works.at,
      span: spanOf(wd) + 40,
      ...(waiting ? { tone: 'bad' as const } : {}),
    });
  }
  const rocket = log.of('launch').at(-1);
  if (rocket) add('launch', 28, {}, { at: rocket.at, span: 220, tone: 'good' });

  const moved = log
    .of('civicMoved')
    .filter((e) => world.civics.has(e.id))
    .at(-1);
  const to = moved && world.civics.get(moved.id);
  const md = to && CIVIC.get(to.def);
  if (to && md) add('moved', 28, buildingFacts(md), { at: { x: to.x, z: to.z }, span: spanOf(md) });
  // Taken down by the mayor: one that stood there when the month began.
  const razed = new Set(log.of('civicDestroyed').map((e) => e.id));
  const fresh = new Set(log.of('civicBuilt').map((e) => e.id));
  const gone = log
    .of('civicRemoved')
    .filter((e) => e.def && !razed.has(e.id) && !fresh.has(e.id))
    .at(-1);
  const gd = gone && CIVIC.get(gone.def!);
  if (gone && gd) add('closing', 30, buildingFacts(gd), { at: gone.at, span: 130 });
  const cleared = log.count('demolished');
  if (cleared >= 3) {
    const buildings = some(cleared, 'building');
    add(
      'cleared',
      16 + Math.min(14, cleared),
      { buildings, Buildings: capital(buildings) },
      { at: log.last.get('demolished'), span: 140 },
    );
  }
}

const manyOf = (name: string): string =>
  /(s|sh|ch|x)$/.test(name) ? name : /[^aeiou]y$/.test(name) ? `${name.slice(0, -1)}ies` : `${name}s`;
/** Far enough back to have the whole of a building in the picture. */
const spanOf = (d: CivicDef): number => 55 + Math.max(d.w, d.d) * 1.5;

/** Fires, crimes, disasters, and what the town went short of. */
function trouble(m: MonthNews, add: Add): void {
  const { log, world } = m;
  for (const e of log.of('disasterOver')) {
    const what = { earthquake: 'earthquake', tornado: 'tornado', flood: 'flood', meteor: 'meteor' }[
      String(e.info.kind)
    ];
    if (!what) continue;
    const down = Number(e.info.destroyed) || 0;
    const hurt = (Number(e.info.damaged) || 0) + (Number(e.info.roads) || 0);
    // (The desert's river come and gone, and nothing broken: `paperLife.ts` tells it.)
    if (what === 'flood' && !down && !hurt && log.of('flashFlood').length) continue;
    add(
      'disaster',
      down ? Math.min(100, 72 + down * 1.5) : hurt ? 64 : 46,
      { what, What: capital(what), Fallen: capital(some(down, 'building')) },
      {
        tags: [down ? 'damage' : hurt ? 'scrapes' : 'none', ...(down || hurt ? [what] : [])],
        at: e.at,
        span: 170,
        ...(isNight(e.hour) ? { night: e.hour } : {}),
        tone: 'bad',
      },
    );
  }

  const fires = log.of('fire');
  const lost = log.of('destroyed').length;
  if (fires.length) {
    const e = lost ? (log.of('destroyed').at(-1) ?? fires.at(-1)!) : fires.at(-1)!;
    const out = log.of('fireOut').length > 0;
    const station = [...world.civics.values()].some((c) => c.def === 'firestation');
    const often = Math.max(1, world.stats.buildings / 400);
    if (lost || out)
      add(
        'fire',
        lost ? 34 + Math.min(20, (lost / often) * 5) : 19,
        { Lost: capital(some(lost, 'building')), Fires: capital(some(fires.length, 'fire')) },
        {
          tags: [lost ? 'lost' : 'out', ...(station ? [] : ['nostation'])],
          at: e.at,
          span: 90,
          ...(isNight(e.hour) ? { night: e.hour } : {}),
          tone: lost ? 'bad' : 'good',
        },
      );
  }
  if (log.count('crimeStopped'))
    add('crime', 12, {}, { tags: ['caught'], at: log.last.get('crimeStopped'), span: 90, tone: 'good' });
  if (log.count('crime') >= Math.max(1, world.stats.buildings / 500))
    add('crime', 17, {}, { tags: ['loose'], at: log.last.get('crime'), span: 90, tone: 'bad' });

  // Short of power, water or drains: for two hours or more, in more than a corner of town.
  for (const [u, tag] of [
    ['power', 'power'],
    ['water', 'water'],
    ['sewage', 'sewage'],
  ] as const) {
    const { most, ticks } = log.short[u];
    if (most < 3 || most < world.stats.buildings * 0.03 || ticks < 120) continue;
    const buildings = some(most, 'building');
    const at = flagged(world, u === 'power' ? 2 : u === 'water' ? 4 : 8);
    add(
      'complaint',
      40 + Math.min(16, (most / Math.max(1, world.stats.buildings)) * 24) - (u === 'sewage' ? 6 : 0),
      { buildings, Buildings: capital(buildings) },
      { tags: [tag], ...(at ? { at } : {}), tone: 'bad', ...(u === 'power' ? { night: 21 } : {}) },
    );
  }
  let bins = 0;
  for (const b of world.buildings.values()) if (b.flags & 16) bins++;
  if (bins >= 5 && bins >= world.stats.buildings * 0.03) {
    const buildings = some(bins, 'building');
    add(
      'complaint',
      33 + Math.min(12, (bins / Math.max(1, world.stats.buildings)) * 24),
      { buildings, Buildings: capital(buildings) },
      { tags: ['bins'], at: flagged(world, 16), span: 100, tone: 'bad' },
    );
  }
}

/** A building with this flag set, if any still has it. */
function flagged(world: ClientWorld, bit: number): Place | undefined {
  for (const b of world.buildings.values()) if (b.flags & bit) return { x: b.x, z: b.z };
  return undefined;
}

/** The month's money, from the ledger that closed. */
function ledger(m: MonthNews, add: Add): void {
  const { log, budget, world } = m;
  const at = [...world.civics.values()].find((c) => c.def === 'plaza' || c.def === 'clocktower');
  const more = at ? { at: { x: at.x, z: at.z } } : {};
  if (log.of('moneyNegative').length) add('money', 58, {}, { ...more, tags: ['broke'], tone: 'bad' });
  else if (log.of('loanRepaid').length) add('money', 33, {}, { ...more, tags: ['repaid'], tone: 'good' });
  if (!budget) return;
  const now = budget.history.at(-1);
  const was = budget.history.at(-2);
  if (now && was && now.month === m.month) {
    const lent = now.lines.loans ?? 0;
    const change = now.treasury - was.treasury;
    const facts = { treasury: money(now.treasury), amount: money(lent || change) };
    const worth = Math.max(1_000, Math.abs(was.treasury) * 0.05);
    const mark = MARKS.filter((x) => was.treasury < x && now.treasury >= x).at(-1);
    // (A test city's grants aren't the council's doing.)
    if (!now.lines.cheats) {
      if (lent > 0) add('money', 36, facts, { ...more, tags: ['borrowed'] });
      else if (mark)
        add('money', 34, { ...facts, mark: markName(mark) }, { ...more, tags: ['rich'], tone: 'good' });
      else if (now.treasury >= 0 && Math.abs(change) >= worth)
        add('money', change > 0 ? 13 : 16, facts, { ...more, tags: [change > 0 ? 'profit' : 'loss'] });
    }
  }
  const rates = [...budget.taxes.R, ...budget.taxes.C, ...budget.taxes.I];
  if (log.taxes) {
    const by = rates.reduce((a, r, i) => a + r - log.taxes![i]!, 0);
    if (Math.abs(by) >= 1)
      add('money', 40, {}, { ...more, tags: [by > 0 ? 'taxup' : 'taxdown'], tone: by > 0 ? 'bad' : 'good' });
  }
}

/** Diplomacy nobody would stop the presses for. */
const SMALL_TALK = new Set(['rejected', 'refused', 'lapsed', 'countered', 'offer', 'offerDeclined', 'ended']);

/**
 * Votes, seasons, weather and the war: news that comes ready made as an event, with templates of its kind in
 * `paperStories.ts` and the facts it brings in its `FACTS`. (City Life's own events are `paperLife.ts`'s.)
 */
function fromEvents(m: MonthNews, add: Add): void {
  const { log } = m;
  if (log.of('campaign').length) add('election', 42, {}, { tags: ['campaign'] });
  for (const e of [...log.of('electionWon'), ...log.of('electionLost')]) {
    const won = e.kind === 'electionWon';
    add(
      'election',
      won ? 82 : 84,
      { share: percent(Number(e.info.share) || 0) },
      { tags: [won ? 'won' : 'lost'], tone: won ? 'good' : 'bad', ...townView(m.world) },
    );
  }

  // (The first month of a season, by the calendar: its event comes with the month before's last frame.)
  const month = calendarMonth(m.month);
  const { climate } = m.world.stats.weather;
  const season = seasonOf(month);
  // (The desert and the islands have no frost and no fallen leaves: the season is told in words of their own.)
  const land =
    climate === 'arid'
      ? ['arid', season === 'summer' ? 'hot' : season === 'winter' ? 'cool' : 'mild']
      : [climate];
  if (m.world.stats.weather.seasons && month % 3 === 2)
    add('season', 18, {}, { tags: isWarm(climate) ? land : [season], span: 130 });
  const lasted = [...log.sky.values()].reduce((a, v) => a + v, 0) || 1;
  const share = (k: WeatherKind) => (log.sky.get(k) ?? 0) / lasted;
  const degrees = { high: `${Math.round(log.high)}°C`, low: `${Math.round(log.low)}°C` };
  if (share('storm') >= 0.1) add('weather', 25, degrees, { tags: ['storm'] });
  if (share('snow') >= 0.12 || m.world.stats.weather.snow >= 0.4)
    add('weather', 31, degrees, { tags: ['snow'] });
  // (What the sim calls a heatwave may be a mild day in winter: it is news when it was hot.)
  if (share('heat') >= 0.15 && log.high >= (isWarm(climate) ? 33 : 26))
    add('weather', 29, degrees, { tags: ['heat'] });
  if (share('fog') >= 0.3) add('weather', 20, degrees, { tags: ['fog'], span: 90 });
  if (climate === 'arid' && share('rain') >= 0.12) add('weather', 27, degrees, { tags: ['downpour'] });
  else if (share('rain') >= 0.4) add('weather', 17, degrees, { tags: ['rain'] });

  // War. Nobody is hurt in the {paper}: things are broken, and mended.
  for (const e of log.of('battleEnded')) {
    const held = e.info.outcome === 'repelled' || e.info.outcome === 'withdrew';
    add(
      'war',
      held ? 80 : 84,
      { neighbour: String(e.info.from) },
      {
        tags: [held ? 'repelled' : 'raided'],
        ...(e.at ? { at: e.at } : {}),
        span: 190,
        tone: held ? 'good' : 'bad',
      },
    );
  }
  for (const e of log.of('expeditionReport')) {
    const hit = e.info.outcome === 'raided';
    add('war', 60, { neighbour: String(e.info.to) }, { tags: [hit ? 'away' : 'awaylost'], span: 190 });
  }
  const talk = log.of('diplomacy');
  for (const e of talk) {
    const what = String(e.info.what);
    const text = String(e.info.text ?? '').replace(/[.\s]+$/, '');
    const who = m.world.stats.region.neighbours.find((x) => x.id === e.id)?.name;
    if (what === 'declaredOn' && who) add('war', 78, { neighbour: who }, { tags: ['declared'], tone: 'bad' });
    else if (what === 'signed' && who && /\bpeace\b/i.test(text))
      add('war', 79, { neighbour: who }, { tags: ['peace'], tone: 'good', ...townView(m.world) });
    // (What a declaration's reason or a friend typed isn't repeated: only the sim's own lines are.)
    else if (text && !text.includes('“') && what !== 'proposal')
      add('war', SMALL_TALK.has(what) ? 13 : 36, { line: text }, { tags: ['talk'] });
  }

  // The atom bomb: plain words, and nothing funny beside the worst of it.
  const from = (e: Happening) => String(e.info.from ?? e.info.to ?? 'A neighbour');
  for (const e of log.of('bombLanded'))
    add(
      'atom',
      100,
      { neighbour: from(e) },
      { tags: ['hit'], at: e.at, span: 410, solemn: true, tone: 'bad' },
    );
  for (const e of log.of('bombStopped'))
    add('atom', 97, { neighbour: from(e) }, { tags: ['stopped'], solemn: true, ...townView(m.world) });
  for (const e of log.of('bombFired'))
    add('atom', 99, { neighbour: from(e) }, { tags: ['fired'], solemn: true });
  if (log.of('bombReady').length) add('atom', 78, {}, { tags: ['ready'], at: log.of('bombReady')[0]!.at });
  if (log.of('nuclearWinter').length) add('atom', 74, {}, { tags: ['winter'], tone: 'bad' });
  for (const e of log.of('rivalBomb').slice(-1))
    add('atom', 48, { line: String(e.info.text ?? '').replace(/[.\s]+$/, '') }, { tags: ['rival'] });
}

/** The weather there was most of; rain, snow and storms count for more, being noticed more. */
export function mainWeather(log: MonthLog): WeatherKind {
  const pull: Partial<Record<WeatherKind, number>> = { storm: 2.5, snow: 2, heat: 2, rain: 1.4, fog: 1.3 };
  let best: WeatherKind = 'clear';
  let most = 0;
  for (const [k, t] of log.sky) {
    const v = t * (pull[k] ?? 1);
    if (v > most) [best, most] = [k, v];
  }
  return best;
}

/** How next month's usual weather differs from this one's. */
export function outlook(stats: CityStats, month: number): 'warmer' | 'same' | 'colder' | 'nuclear' {
  if (stats.weather.winter > 0.2) return 'nuclear';
  if (!stats.weather.seasons) return 'same';
  const { temps } = CLIMATES[stats.weather.climate];
  const by = temps[calendarMonth(month + 1)]! - temps[calendarMonth(month)]!;
  return by >= 1.5 ? 'warmer' : by <= -1.5 ? 'colder' : 'same';
}

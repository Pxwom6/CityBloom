/**
 * What the residents of a home do, think and are off to (City Life, feature 1), worked out from who they are
 * (`peopleWho.ts`), what the home knows of itself (`HomeFacts`) and the city on this page. The home's own
 * figures are kept to: as many of its people have work as it says, as many of its children a school place,
 * and what is on their minds is what makes that home happy or not.
 *
 * Whole-number maths where it is decided who somebody is or does, as in `peopleWho.ts`.
 */
import {
  AGES,
  ERRANDS,
  JOBS,
  MIND,
  MIND_ANY,
  MIND_BATTLE,
  MIND_PLACE,
  type JobPlace,
  type Line,
  type Stage,
} from '../data/people';
import { ZONED_DEFS } from '../data/buildings';
import { CIVIC } from '../data/civic';
import { ZONE_C, ZONE_I, ZONE_R } from '../data/zones';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { TripSample } from '../sim/systems/traffic';
import { BState } from '../sim/world/buildings';
import { nameInSentence } from '../ui/warWords';
import { mix, personOf, residentAt, rollOf, seedOf, type Person, type PersonId } from './peopleWho';
import type { ClientWorld } from './world';

/** The city as the residents know it: this page's picture of it, and what its streets are called. */
export interface Town {
  world: ClientWorld;
  /** The street by a spot, without its neighbourhood (a district's name is typed by whoever painted it). */
  street(x: number, z: number): string;
}

export const seedIn = (t: Town): string => t.world.options.seed;

export function stageOf(age: number): Stage {
  return age < AGES.child
    ? 'tiny'
    : age < AGES.teen
      ? 'child'
      : age < AGES.adult
        ? 'teen'
        : age < AGES.old
          ? 'adult'
          : 'old';
}

/** Where somebody works, as it is kept: a building's id, or one of these. */
export const AWAY = 0;
export const NO_WORK = -1;

/** What somebody does with their days. */
export interface Doing {
  stage: Stage;
  kind: 'tiny' | 'pupil' | 'noPlace' | 'student' | 'work' | 'away' | 'seeking' | 'retired';
  /** Their job ("baker"), or what it was. */
  job?: string;
  /** The building they work or learn in, where that is known. */
  at?: number;
}

const CIVIC_PLACE: Readonly<Record<string, JobPlace>> = {
  firestation: 'fire',
  police: 'police',
  clinic: 'clinic',
  hospital: 'clinic',
  primary: 'school',
  highschool: 'school',
  university: 'university',
  library: 'library',
  busdepot: 'depot',
  tramdepot: 'depot',
  station: 'rail',
  park_large: 'garden',
  conservatory: 'garden',
  gardenexpo: 'garden',
  landfill: 'works',
  recycling: 'works',
  works: 'works',
  wind: 'power',
  gas: 'power',
  solar: 'power',
  coal: 'power',
  hotel: 'hotel',
  airport: 'airport',
  seaport: 'seaport',
  stadium: 'stadium',
};
const SCHOOLS = ['primary', 'highschool', 'university'] as const;

/** What kind of place a building is to work in, or null for one nobody here says they work in. */
export function jobPlace(town: Town, id: number): JobPlace | null {
  const b = town.world.buildings.get(id);
  if (!b) return CIVIC_PLACE[town.world.civics.get(id)?.def ?? ''] ?? null;
  if (b.zone === ZONE_C) {
    if (b.density === 0) return 'shop';
    if (b.density === 1) return b.level === 1 ? 'shop' : b.level === 2 ? 'office' : 'store';
    return 'office';
  }
  if (b.zone !== ZONE_I) return null;
  if (b.wealth === 2) return 'lab';
  return b.density === 0 ? (b.level === 1 ? 'workshop' : b.level === 2 ? 'warehouse' : 'factory') : 'factory';
}

/** A building's name within a sentence ("corner shop"), or null if it has gone. */
export function placeName(town: Town, id: number): string | null {
  const b = town.world.buildings.get(id);
  if (b) return ZONED_DEFS.get(b.def)?.name.toLowerCase() ?? null;
  const c = town.world.civics.get(id);
  return c ? nameInSentence(CIVIC.get(c.def)?.name ?? 'building') : null;
}

export function placeOf(town: Town, id: number): { x: number; z: number } | null {
  return town.world.buildings.get(id) ?? town.world.civics.get(id) ?? null;
}

/** The street a building stands on. */
export function streetOf(town: Town, id: number): string {
  const p = placeOf(town, id);
  return p ? town.street(p.x, p.z) : 'the old street';
}

/** Open for work: standing, finished, and not abandoned, in ruins or being put up. */
export function openToWork(town: Town, id: number): boolean {
  const b = town.world.buildings.get(id);
  if (b) return (b.zone === ZONE_C || b.zone === ZONE_I) && b.state === BState.Active;
  const c = town.world.civics.get(id);
  return !!c && c.stage === undefined;
}

const HOME_REACH = 900;
const CIVIC_REACH = 2_200;

/**
 * A workplace for somebody: one of those within reach of home, the same one for as long as it stands and
 * nothing suits them better (each draws a number for every place, and the highest wins, so a new shop in
 * town changes few people's jobs). One in six works for the city.
 */
export function workplaceFor(town: Town, p: Person, home: { x: number; z: number }): number | null {
  const w = town.world;
  const own = rollOf(seedIn(town), p.id, 200);
  let best: number | null = null;
  let top = -1;
  const offer = (id: number) => {
    const n = mix(own, id);
    if (n > top) [best, top] = [id, n];
  };
  if (own % 6 === 0) {
    for (const c of w.civics.values())
      if (
        CIVIC_PLACE[c.def] &&
        openToWork(town, c.id) &&
        Math.hypot(c.x - home.x, c.z - home.z) < CIVIC_REACH
      )
        offer(c.id);
    if (best !== null) return best;
  }
  const near = w.bldHash.queryPoint(home.x, home.z, HOME_REACH).filter((id) => openToWork(town, id));
  const from = near.length > 2 ? near : [...w.buildings.keys()].filter((id) => openToWork(town, id));
  for (const id of from) offer(id);
  return best;
}

/** The nearest school of a level (0 primary, 1 high, 2 university) to a home. */
export function schoolNear(town: Town, level: 0 | 1 | 2, home: { x: number; z: number }): number | null {
  let best: number | null = null;
  let bd = Infinity;
  for (const c of town.world.civics.values()) {
    if (c.def !== SCHOOLS[level]) continue;
    const d = Math.hypot(c.x - home.x, c.z - home.z);
    if (d < bd) [best, bd] = [c.id, d];
  }
  return best;
}

/** Whether somebody is among the `share` (0 to 1) of a home's people who have something. */
const among = (town: Town, p: Person, what: number, share: number): boolean =>
  rollOf(seedIn(town), p.id, what) % 1000 < Math.round(share * 1000);

/** The share of a home's workers with a job, and of those the share with it in a neighbouring town. */
export function workShare(facts: HomeFacts): { employed: number; away: number } {
  return {
    employed: facts.workers > 0 ? Math.min(1, facts.employed / facts.workers) : 1,
    away: facts.employed > 0 ? Math.min(1, facts.toRegion / facts.employed) : 0,
  };
}

/** Which of a home's people have a job as its figures stand (`slack`: how much worse they must get to lose it). */
export function hasWork(town: Town, p: Person, facts: HomeFacts, slack = 0): boolean {
  return among(town, p, 201, workShare(facts).employed + slack);
}
export const worksAway = (town: Town, p: Person, facts: HomeFacts): boolean =>
  among(town, p, 202, workShare(facts).away);
/** Whether a child or a student has a place at a school of this level (few of those of an age go to university). */
export function hasSeat(town: Town, p: Person, facts: HomeFacts, level: 0 | 1 | 2, slack = 0): boolean {
  const share = facts.seats[level];
  return share > 0 && among(town, p, 203 + level, level === 2 ? share * 0.6 : share + slack);
}

const isStudent = (town: Town, p: Person, facts: HomeFacts, known: Known): boolean =>
  p.age < AGES.graduate && (known.school === undefined ? hasSeat(town, p, facts, 2) : known.school === 2);

/** The job somebody has at a place: the same person always takes to the same sort of thing there. */
export function jobAt(town: Town, p: Person, place: JobPlace): string {
  const list = JOBS[place];
  return list[rollOf(seedIn(town), p.id, 210) % list.length]!;
}

/** What somebody did before they retired, or does in the next town. */
export function tradeOf(town: Town, p: Person): string {
  const own = rollOf(seedIn(town), p.id, 211);
  const kinds = ['shop', 'office', 'workshop', 'factory', 'school', 'depot'] as const;
  const list = JOBS[kinds[own % kinds.length]!];
  return list[(own >>> 8) % list.length]!;
}

/** What the page already knows of somebody, from having met them on the way there or following them. */
export interface Known {
  /** Where they work: `AWAY`, `NO_WORK` or a building. */
  work?: number;
  /** The level of school they have a place at (0 primary, 1 high, 2 university); null: none. */
  school?: 0 | 1 | 2 | null;
}

/** What somebody does. */
export function doingOf(town: Town, p: Person, facts: HomeFacts, known: Known = {}): Doing {
  const stage = stageOf(p.age);
  if (stage === 'tiny') return { stage, kind: 'tiny', job: p.age < 2 ? 'baby' : 'toddler' };
  if (stage === 'child' || stage === 'teen') {
    const level = stage === 'child' ? 0 : 1;
    const seat = known.school === undefined ? hasSeat(town, p, facts, level) : known.school === level;
    if (!seat) return { stage, kind: 'noPlace' };
    const at = schoolNear(town, level, facts);
    return { stage, kind: 'pupil', ...(at ? { at } : {}) };
  }
  if (stage === 'old') return { stage, kind: 'retired', job: tradeOf(town, p) };
  const { work } = known;
  if (work === undefined && isStudent(town, p, facts, known)) {
    const at = schoolNear(town, 2, facts);
    if (at) return { stage, kind: 'student', at };
  }
  if (work === undefined ? !hasWork(town, p, facts) : work === NO_WORK) return { stage, kind: 'seeking' };
  if (work === undefined ? worksAway(town, p, facts) : work === AWAY)
    return { stage, kind: 'away', job: tradeOf(town, p) };
  const at = work ?? workplaceFor(town, p, facts);
  const place = at === null ? null : jobPlace(town, at);
  if (at === null || !place) return { stage, kind: 'work', job: tradeOf(town, p) };
  return { stage, kind: 'work', job: jobAt(town, p, place), at };
}

const capital = (s: string): string => `${s[0]!.toUpperCase()}${s.slice(1)}`;
export const withArticle = (job: string): string => `${/^[aeiou]/.test(job) ? 'an' : 'a'} ${job}`;

/** What somebody does, in a word or two under their name. */
export function roleWords(d: Doing): string {
  switch (d.kind) {
    case 'tiny':
      return `Full-time ${d.job}`;
    case 'pupil':
      return d.stage === 'child' ? 'Primary school pupil' : 'High school student';
    case 'noPlace':
      return 'Waiting for a school place';
    case 'student':
      return 'University student';
    case 'seeking':
      return 'Looking for work';
    case 'retired':
      return `Retired ${d.job}`;
    default:
      return capital(d.job ?? 'works in town');
  }
}

/** Where they do it ("Corner shop, Mill Lane"), or null when there is nowhere to name. */
export function whereWords(town: Town, d: Doing): string | null {
  if (d.kind === 'away') return 'In the next town';
  const name = d.at === undefined ? null : placeName(town, d.at);
  return name && d.at !== undefined ? `${capital(name)}, ${streetOf(town, d.at)}` : null;
}

export interface Mind {
  text: string;
  /** How it leaves them: 1 pleased, 0 neither, −1 put out. Never worse than put out. */
  mood: -1 | 0 | 1;
}

/** The words of a list that are for somebody of this age. */
export const linesFor = (lines: readonly Line[], stage: Stage): { say: string; at: number }[] =>
  lines.flatMap((l, at) =>
    typeof l === 'string' ? [{ say: l, at }] : l.who.includes(stage) ? [{ say: l.say, at }] : [],
  );

/** Whether a factor is any concern of theirs: a child with a school place doesn't say there are none. */
function concerns(label: string, p: Person, d: Doing): boolean {
  const adult = d.stage === 'adult';
  if (/without jobs/i.test(label)) return d.kind === 'seeking';
  if (/has a job|commute/i.test(label)) return d.kind === 'work' || d.kind === 'away';
  if (/university/i.test(label)) return d.stage === 'teen';
  if (/school/i.test(label)) {
    if (adult) return p.household.length > 2;
    return /nearby$/.test(label) && !/^no /i.test(label) ? d.kind === 'pupil' : d.kind === 'noPlace';
  }
  return true;
}

/**
 * What is on somebody's mind this `month`: one of the home's real happiness factors (the ones that weigh most
 * the likeliest, and each of a household its own), or now and then nothing to do with anything.
 */
export function mindOf(
  town: Town,
  p: Person,
  d: Doing,
  facts: Pick<HomeFacts, 'factors'>,
  month: number,
  battle = false,
): Mind {
  const seed = seedIn(town);
  const draw = (what: number) => mix(rollOf(seed, p.id, 220), month, what);
  const any = MIND_ANY[d.stage];
  const idle: Mind = { text: any[draw(1) % any.length]!, mood: 1 };
  if (d.stage === 'tiny') return idle;
  if (battle) {
    const lines = linesFor(MIND_BATTLE, d.stage);
    return { text: lines[draw(2) % lines.length]!.say, mood: 0 };
  }
  // The household's own order of what matters (the weightiest the likeliest to come first), and each of them
  // speaks of the next thing in it, so that a family doesn't say one thing in chorus.
  const place = p.id.slot - p.household[0]!;
  const ours = (what: number) => mix(seedOf(seed), p.id.home, p.id.born, p.household[0]!, month, what);
  const all = facts.factors.flatMap((f, k) => {
    // (Past a point, worse is no likelier: a street with one great trouble has other things to say too.)
    const weight = Math.min(0.1, Math.abs(f.value) * (f.value < 0 ? 1.4 : 1));
    if (weight < 0.012 || !concerns(f.label, p, d)) return [];
    const words =
      f.label === 'Neighbourhood'
        ? MIND_PLACE[f.value > 0 ? 'good' : 'bad']
        : MIND.find((m) => m.on.test(f.label))?.lines;
    const lines = words ? linesFor(words, d.stage) : [];
    return lines.length ? [{ lines, value: f.value, score: weight * (200 + (ours(10 + k) % 1000)) }] : [];
  });
  // (Real trouble, no power or a flood, is all anybody talks of.)
  const trouble = all.filter((f) => f.value <= -0.15);
  const list = (trouble.length ? trouble : all).sort((a, b) => b.score - a.score);
  const said = list[place % Math.max(1, Math.min(4, list.length))];
  // One month in five they have something else on their mind.
  if (!said || (!trouble.length && draw(3) % 5 === 0)) return idle;
  return {
    text: said.lines[(ours(4) + place) % said.lines.length]!.say,
    mood: said.value > 0.004 ? 1 : said.value < -0.004 ? -1 : 0,
  };
}

/** Nobody younger is out on an errand alone. */
const ERRAND_AGE = 10;

/** Whether this trip could be theirs. */
export function couldBe(
  town: Town,
  p: Person,
  trip: TripSample,
  facts: HomeFacts,
  driving: boolean,
): boolean {
  if (trip.purpose === 'shop') return p.age >= (driving ? AGES.adult : ERRAND_AGE);
  // (A festival or a match is for everybody old enough to walk there.)
  if (trip.purpose === 'event') return p.age >= AGES.child;
  return stageOf(p.age) === 'adult' && hasWork(town, p, facts);
}

/**
 * Which of a home's residents a trip is (a walker's or a car's), the same one each time it is seen: each trip
 * draws slots in an order of its own and the first who could be on it is. It comes to someone else only when
 * they have gone. `ours`: residents of the home who go first where the trip could be theirs, for the player
 * follows them and would like to see them about.
 */
export function whoIs(
  town: Town,
  trip: TripSample,
  facts: HomeFacts,
  tick: number,
  driving: boolean,
  ours: readonly { id: PersonId; work?: number }[] = [],
): Person | null {
  if (!facts.lived || facts.pop < 1) return null;
  const seed = seedIn(town);
  const working = trip.purpose !== 'shop' && trip.purpose !== 'event';
  for (const f of ours) {
    if (f.id.home !== facts.id || f.id.born !== facts.born) continue;
    const p = personOf(seed, f.id, tick);
    const where = trip.purpose === 'outcommute' ? AWAY : trip.to;
    if (working ? f.work === where : couldBe(town, p, trip, facts, driving)) return p;
  }
  const key = mix(seedOf(seed), facts.id, facts.born, trip.to, working ? 1 : 0, 9);
  const asked = new Set<number>();
  const most = Math.min(facts.pop, 120);
  let grownUp: Person | null = null;
  for (let j = 0; asked.size < most && j < 20_000; j++) {
    const slot = mix(key, j) % 1024;
    if (slot >= facts.pop || asked.has(slot)) continue;
    asked.add(slot);
    const p = residentAt(seed, facts, slot, tick);
    if (couldBe(town, p, trip, facts, driving)) return p;
    if (!grownUp && p.age >= AGES.adult) grownUp = p;
  }
  // Nobody fits (a home of the retired, say): any grown-up of the house.
  return grownUp ?? residentAt(seed, facts, 0, tick);
}

/** What they have gone to the shops for: the trip's own, so it is the same there and back. */
export function errandOf(town: Town, trip: TripSample): string {
  return ERRANDS[mix(seedOf(seedIn(town)), trip.from, trip.to, 12) % ERRANDS.length]!;
}

/**
 * Trips that are one of a home's residents, those walking to a festival or a match from it among them. (The rest
 * come from out of town, or carry goods.)
 */
export const isResidents = (world: Pick<ClientWorld, 'buildings'>, trip: TripSample): boolean =>
  trip.purpose === 'work' ||
  trip.purpose === 'shop' ||
  trip.purpose === 'outcommute' ||
  (trip.purpose === 'event' && world.buildings.get(trip.from)?.zone === ZONE_R);

/** Somebody who lives nowhere in this city: the driver of a lorry, or a visitor. Theirs to be met, not followed. */
export function strangerOn(town: Town, trip: TripSample, tick: number): Person {
  // (No home has this id: buildings, roads and lots share one count, far below it.)
  const id = 0x40000000 | (mix(trip.from, trip.to, trip.purpose.length, 5) & 0x3fffffff);
  return residentAt(seedIn(town), { id, born: 0 }, 0, tick);
}

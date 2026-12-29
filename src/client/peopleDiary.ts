/**
 * The diaries of the residents the player follows (City Life, feature 1): written from what really happens
 * to their home, their work and the town, as the frames and the home's own figures tell it. Nothing here
 * asks the sim anything; `People` does that, once a month for each of them.
 *
 * Only what is kept in the save is kept here (`Followed`), so a diary goes on from a save as it would have.
 */
import { CIVIC } from '../data/civic';
import { AGES, DIARY, DIARY_FACTS, DIARY_REST, FOLLOW, type DiaryKind, type Stage } from '../data/people';
import { FESTIVAL, FESTIVAL_IDS, type FestivalId, type FinalKind } from '../data/festivals';
import { BEACH } from '../data/waterLife';
import { MILESTONES } from '../data/progression';
import { GRID_CELL, GRID_RES } from '../data/world';
import { ZONE_C, ZONE_R } from '../data/zones';
import type { FrameDiff } from '../sim/protocol';
import type { HomeFacts } from '../sim/systems/homeFacts';
import { BState } from '../sim/world/buildings';
import {
  MONTHS_PER_YEAR,
  START_TICK_OFFSET,
  TICKS_PER_HOUR,
  TICKS_PER_MONTH,
  calendarMonth,
  calendarSpan,
  dateOf,
} from '../sim/time';
import { personOf, rollOf, samePerson, type Person, type PersonId } from './peopleWho';
import {
  AWAY,
  NO_WORK,
  doingOf,
  hasSeat,
  hasWork,
  jobAt,
  jobPlace,
  linesFor,
  mindOf,
  placeName,
  schoolNear,
  seedIn,
  stageOf,
  streetOf,
  withArticle,
  workplaceFor,
  worksAway,
  type Known,
  type Town,
} from './peopleLife';

export interface DiaryEntry {
  tick: number;
  kind: DiaryKind;
  /** Which of `DIARY[kind]` it is told in, and what goes in the gaps. */
  line: number;
  facts: Record<string, string | number>;
}

/** Somebody the player follows, as kept in the save. */
export interface Followed {
  id: PersonId;
  /** The tick the player began to follow them. */
  since: number;
  diary: DiaryEntry[];
  /** Their home: where it stands, and its street (kept for when it has gone). */
  at?: { x: number; z: number; street: string };
  /** Where they work, once known: a building's id, 0 in a neighbouring town, −1 nowhere just now. */
  work?: number;
  /** The level of school they have a place at (0 to 2). */
  school?: 0 | 1 | 2;
  /** The highest school they have started at (0 or 1): a place lost and got back is no first day. */
  started?: 0 | 1;
  /** The tick the power went, the taps ran dry, and the rubbish began to pile up, while it lasts. */
  dark?: number;
  dry?: number;
  bins?: number;
  /** They have left: the tick, and the street they lived on; `coast`: for good, whatever becomes of the home. */
  gone?: { tick: number; from: string; coast?: boolean };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
/** A place on the map or a little beyond it: a doctored save's 1e300 would have the search for neighbours never end. */
const onMap = (v: unknown): v is number =>
  Number.isFinite(v) && (v as number) > -2048 && (v as number) < 4096;
const words = (v: unknown): v is string => typeof v === 'string';
const WORDS_MOST = 120;

/** Followed residents as a save has them, checked (a save may be edited, or older): the bad ones dropped. */
export function cleanFollowed(raw: unknown): Followed[] {
  if (!Array.isArray(raw)) return [];
  const out: Followed[] = [];
  for (const r of raw) {
    if (!isObj(r) || !isObj(r.id) || !whole(r.since) || out.length >= FOLLOW.most) continue;
    const { home, born, slot, turn } = r.id;
    if (!whole(home) || !whole(born) || !whole(slot) || slot > 10_000) continue;
    if (turn !== undefined && (!whole(turn) || turn > 500)) continue;
    const id: PersonId = { home, born, slot, ...(turn ? { turn } : {}) };
    if (out.some((f) => samePerson(f.id, id))) continue;
    const diary: DiaryEntry[] = [];
    for (const e of Array.isArray(r.diary) ? r.diary.slice(-FOLLOW.entries) : []) {
      if (!isObj(e) || !whole(e.tick) || !whole(e.line) || !words(e.kind) || !Object.hasOwn(DIARY, e.kind))
        continue;
      const facts: DiaryEntry['facts'] = {};
      for (const [k, v] of Object.entries(isObj(e.facts) ? e.facts : {}).slice(0, 8))
        if (typeof v === 'number' ? Number.isFinite(v) : words(v))
          facts[k.slice(0, 20)] = words(v) ? v.slice(0, WORDS_MOST) : (v as number);
      diary.push({ tick: e.tick, kind: e.kind as DiaryKind, line: e.line, facts });
    }
    const f: Followed = { id, since: r.since, diary };
    if (isObj(r.at) && onMap(r.at.x) && onMap(r.at.z) && words(r.at.street))
      f.at = { x: r.at.x as number, z: r.at.z as number, street: r.at.street.slice(0, WORDS_MOST) };
    if (r.work === NO_WORK || whole(r.work)) f.work = r.work;
    if (r.school === 0 || r.school === 1 || r.school === 2) f.school = r.school;
    if (r.started === 0 || r.started === 1) f.started = r.started;
    for (const k of ['dark', 'dry', 'bins'] as const) if (whole(r[k])) f[k] = r[k];
    if (isObj(r.gone) && whole(r.gone.tick) && words(r.gone.from))
      f.gone = {
        tick: r.gone.tick,
        from: r.gone.from.slice(0, WORDS_MOST),
        ...(r.gone.coast === true ? { coast: true } : {}),
      };
    out.push(f);
  }
  return out;
}

/** An entry in words, or null if its words are gone or it hasn't the facts for them. */
export function diaryText(e: DiaryEntry): string | null {
  const lines = Object.hasOwn(DIARY, e.kind) ? DIARY[e.kind] : undefined;
  if (!lines?.length) return null;
  const line = lines[e.line % lines.length]!;
  let whole = true;
  const text = (typeof line === 'string' ? line : line.say).replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = Object.hasOwn(e.facts, k) ? e.facts[k] : undefined;
    if (v === undefined || v === '') whole = false;
    return String(v ?? '');
  });
  return whole ? text[0]!.toUpperCase() + text.slice(1) : null;
}

/** Small news of the street: worth a line when the month has nothing better, and one line only. */
const SMALL: ReadonlySet<DiaryKind> = new Set<DiaryKind>([
  'fireNear',
  'newShop',
  'newWork',
  'newHomes',
  'storm',
  'heat',
  'rubbish',
  'spring',
  'summer',
  'autumn',
  'winter',
  'desert',
  'island',
  'beachDay',
]);
/** News of any kind, which everybody could write of: a few in a month, and no two people in the same words. */
const NEWS: ReadonlySet<DiaryKind> = new Set<DiaryKind>([
  ...SMALL,
  'newPark',
  'newSchool',
  'newService',
  'newSight',
  'snow',
  'milestone',
  'vote',
  'match',
  'matchWon',
  'matchLost',
  'matchDrawn',
  'finalLost',
  'bottom',
  'notBottom',
  'title',
  'launch',
  ...FESTIVAL_IDS,
  'festivalOff',
  'ferry',
  'beachShut',
  'beachOpen',
  'flashFlood',
  'battle',
]);
const NEWS_A_MONTH = 3;
/** What the whole town was out for: there is still the rest of their life to write about (`quietMonth`). */
const PARTIES: ReadonlySet<DiaryKind> = new Set<DiaryKind>([
  ...FESTIVAL_IDS,
  'festivalOff',
  'match',
  'matchWon',
  'matchLost',
  'matchDrawn',
  'finalLost',
  'bottom',
  'notBottom',
  'title',
]);
/** Months before the same words are fit to use again. */
const FRESH = 48;

export const monthOf = (tick: number): number => dateOf(tick).totalMonths;

/** The ages a diary's words are chosen by: whoever is too small to write has it taken down for them. */
const writes = (s: Stage): Stage => (s === 'tiny' ? 'child' : s);

/**
 * Write in somebody's diary; false when it isn't the time for it (they wrote of the same lately, there has been
 * enough news this month, or everything there is to say has just been said). `others`: whoever else is
 * followed, so two neighbours don't put a thing in the same words.
 */
export function write(
  town: Town,
  f: Followed,
  kind: DiaryKind,
  tick: number,
  facts: DiaryEntry['facts'] = {},
  others: readonly Followed[] = [],
): boolean {
  const month = monthOf(tick);
  const news = NEWS.has(kind);
  const ago = (e: DiaryEntry) => month - monthOf(e.tick);
  const rest = DIARY_REST[kind] ?? 0;
  if (rest && f.diary.some((e) => e.kind === kind && ago(e) < rest)) return false;
  const already = (of: ReadonlySet<DiaryKind>) =>
    f.diary.filter((e) => of.has(e.kind) && ago(e) === 0).length;
  if (news && already(NEWS) >= NEWS_A_MONTH) return false;
  if (SMALL.has(kind) && already(SMALL)) return false;
  const p = personOf(seedIn(town), f.id, tick);
  const said = (list: readonly DiaryEntry[], line: number) =>
    list.reduce((n, e) => (e.kind === kind && e.line === line ? Math.min(n, ago(e)) : n), Infinity);
  const choices = linesFor(DIARY[kind], writes(stageOf(p.age))).map(({ at }) => ({
    at,
    own: said(f.diary, at),
    theirs: Math.min(Infinity, ...others.filter((o) => o !== f).map((o) => said(o.diary, at))),
    draw: rollOf(seedIn(town), f.id, 400 + at + month * 64),
  }));
  const fresh = choices.filter((c) => c.own >= FRESH && c.theirs >= 6);
  if (news && !fresh.length) return false;
  const pick = (fresh.length ? fresh : choices).sort(
    (a, b) =>
      (fresh.length ? 0 : b.own - a.own || 0) || b.theirs - a.theirs || a.draw - b.draw || a.at - b.at,
  )[0];
  if (!pick) return false;
  const all = { street: f.at?.street ?? 'our street', ...facts };
  const wanted = DIARY_FACTS[kind] ?? ['street'];
  const kept = Object.fromEntries(Object.entries(all).filter(([k]) => wanted.includes(k)));
  f.diary.push({ tick, kind, line: pick.at, facts: kept });
  // (Moving in is written after the event, and goes where it belongs.)
  if (f.diary.length > 1 && f.diary[f.diary.length - 2]!.tick > tick) f.diary.sort((a, b) => a.tick - b.tick);
  if (f.diary.length > FOLLOW.entries) f.diary.splice(0, f.diary.length - FOLLOW.entries);
  return true;
}

export const knownOf = (f: Followed): Known => ({
  ...(f.work === undefined ? {} : { work: f.work }),
  // (Until their home has been asked, nothing is known of a school either.)
  ...(f.at ? { school: f.school ?? null } : {}),
});

/** Somebody to follow, their diary begun: moving in, if they would remember it, and meeting the mayor. */
export function begin(
  town: Town,
  p: Person,
  facts: HomeFacts,
  tick: number,
  known: Known,
  others: readonly Followed[],
): Followed {
  const f: Followed = {
    id: p.id,
    since: tick,
    diary: [],
    at: { x: facts.x, z: facts.z, street: town.street(facts.x, facts.z) },
  };
  const d = doingOf(town, p, facts, known);
  settle(
    f,
    d.kind === 'work'
      ? (d.at ?? undefined)
      : d.kind === 'away'
        ? AWAY
        : d.kind === 'seeking'
          ? NO_WORK
          : undefined,
  );
  if (d.kind === 'pupil') f.school = d.stage === 'child' ? 0 : 1;
  else if (d.kind === 'student') f.school = 2;
  const moved = Math.max(0, p.since * TICKS_PER_MONTH - START_TICK_OFFSET);
  const then = personOf(seedIn(town), p.id, moved);
  if (moved < tick - 6 * TICKS_PER_HOUR && then.age >= AGES.child)
    write(town, f, 'movedIn', moved, {}, others);
  write(town, f, 'met', tick, {}, others);
  return f;
}

function settle(f: Followed, work: number | undefined): void {
  if (work === undefined) delete f.work;
  else f.work = work;
}

/** They leave: their home has gone or emptied, or they are ready for the coast. */
export function leave(
  town: Town,
  f: Followed,
  tick: number,
  others: readonly Followed[],
  coast = false,
): void {
  f.gone = { tick, from: f.at?.street ?? 'our street', ...(coast ? { coast } : {}) };
  for (const k of ['dark', 'dry', 'bins'] as const) delete f[k];
  write(town, f, 'movedAway', tick, {}, others);
}

/** Back within this many ticks, they had only been round the block. */
const UNDONE = 12 * TICKS_PER_HOUR;

/** They are back in the home they left: at once (a demolition undone), as though they had never gone. */
function comeBack(town: Town, f: Followed, tick: number, others: readonly Followed[]): void {
  const left = f.gone!.tick;
  delete f.gone;
  if (tick - left < UNDONE) f.diary = f.diary.filter((e) => e.kind !== 'movedAway' || e.tick < left);
  else {
    delete f.work;
    write(town, f, 'cameBack', tick, {}, others);
  }
}

const NO_POWER = 2;
const NO_WATER = 4;
const RUBBISH = 16;
const FLOODED = 1024;

/** What only the page remembers of each. */
export interface Remembered {
  /** The name and street of their work, for when it shuts. */
  work?: { id: number; place: string; street: string };
  /** Where they worked until it shut, and when; and the new places of the city's they wrote of: an undo takes either back. */
  shut?: { id: number; tick: number };
  seen?: { id: number; tick: number; kind: DiaryKind }[];
}

/** Has this workplace gone, or been left empty or in ruins? */
function isShut(town: Town, id: number): boolean {
  const w = town.world.buildings.get(id);
  return w ? w.state === BState.Abandoned || w.state === BState.Rubble : !town.world.civics.has(id);
}

/** What was written of a building pulled down or put up a moment ago goes again when that is undone. */
function takeBack(town: Town, f: Followed, tick: number, mem: Remembered): void {
  const strike = (at: number, ...kinds: DiaryKind[]) =>
    void (f.diary = f.diary.filter((e) => e.tick !== at || !kinds.includes(e.kind)));
  if (mem.shut) {
    const { id, tick: at } = mem.shut;
    if (tick - at >= UNDONE || f.work !== NO_WORK) delete mem.shut;
    else if (!isShut(town, id)) {
      f.work = id;
      strike(at, 'workShut', 'laidOff');
      delete mem.shut;
    }
  }
  mem.seen = mem.seen?.filter(({ id, tick: at, kind }) => {
    if (tick - at >= UNDONE) return false;
    if (town.world.civics.has(id)) return true;
    strike(at, kind);
    return false;
  });
}

/** Every frame: their home and their work, as the page has them. Two looks in a map each. */
export function watch(
  town: Town,
  f: Followed,
  tick: number,
  mem: Remembered,
  others: readonly Followed[],
): void {
  const b = town.world.buildings.get(f.id.home);
  if (f.gone) {
    // (A demolition undone: they never left.)
    if (!f.gone.coast && b?.state === BState.Active && tick - f.gone.tick < UNDONE)
      comeBack(town, f, tick, others);
    return;
  }
  if (!b || b.zone !== ZONE_R || b.state === BState.Abandoned || b.state === BState.Rubble)
    return leave(town, f, tick, others);
  // The power and the taps: written of once they are back, with how long it was.
  const spell = (key: 'dark' | 'dry', on: boolean, kind: DiaryKind) => {
    if (on) f[key] ??= tick;
    else if (f[key] !== undefined) {
      const hours = (tick - f[key]) / TICKS_PER_HOUR;
      delete f[key];
      if (hours >= 3) write(town, f, kind, tick, { hours: calendarSpan(hours) }, others);
    }
  };
  spell('dark', !!(b.flags & NO_POWER), 'powerCut');
  spell('dry', !!(b.flags & NO_WATER), 'waterOut');
  if (!(b.flags & RUBBISH)) delete f.bins;
  else if ((f.bins ??= tick) + 36 * TICKS_PER_HOUR <= tick) {
    f.bins = tick;
    write(town, f, 'rubbish', tick, {}, others);
  }
  if (b.flags & FLOODED) write(town, f, 'flood', tick, {}, others);
  takeBack(town, f, tick, mem);
  if (f.work === undefined || f.work <= 0) return;
  if (!isShut(town, f.work)) {
    if (mem.work?.id !== f.work)
      mem.work = { id: f.work, place: placeName(town, f.work) ?? 'place', street: streetOf(town, f.work) };
    return;
  }
  const was = mem.work?.id === f.work ? mem.work : null;
  mem.shut = { id: f.work, tick };
  f.work = NO_WORK;
  if (was) write(town, f, 'workShut', tick, { place: was.place, street: was.street }, others);
  else write(town, f, 'laidOff', tick, {}, others);
}

/** Something that happened in the city, as it touches each of the followed. */
export function hear(
  town: Town,
  list: readonly Followed[],
  events: NonNullable<FrameDiff['events']>,
  tick: number,
  memory?: (f: Followed) => Remembered,
): void {
  for (const e of events)
    for (const f of list) {
      if (f.gone || !f.at) continue;
      // (The first of the ways to tell it that they haven't written of lately.)
      for (const told of newsOf(town, f, e, tick))
        if (write(town, f, told.kind, told.tick ?? tick, told.facts, list)) {
          if (e.kind === 'civicBuilt' && memory)
            (memory(f).seen ??= []).push({ id: e.id, tick, kind: told.kind });
          break;
        }
    }
}

/** News as it would go in somebody's diary; `tick`: when it was, if that was not now. */
type Told = { kind: DiaryKind; facts?: DiaryEntry['facts']; tick?: number };

/** How far off something new is still "by us" (m). */
const REACH = { shop: 170, work: 220, homes: 80, park: 450, school: 900, service: 700, fire: 90 };

function newsOf(
  town: Town,
  f: Followed,
  e: { kind: string; id: number; info?: Record<string, number | string> },
  tick: number,
): Told[] {
  const told = tell(town, f, e, tick);
  return Array.isArray(told) ? told : told ? [told] : [];
}

function tell(
  town: Town,
  f: Followed,
  e: { kind: string; id: number; info?: Record<string, number | string> },
  tick: number,
): Told | Told[] | null {
  const w = town.world;
  const at = f.at!;
  const { home } = f.id;
  const b = w.buildings.get(e.id);
  const c = b ? undefined : w.civics.get(e.id);
  const near = (r: number, o = b ?? c) => !!o && Math.hypot(o.x - at.x, o.z - at.z) <= r;
  const named = () => {
    const place = placeName(town, e.id) ?? 'place';
    return { place, a: withArticle(place), street: streetOf(town, e.id) };
  };
  // What the whole town could write of, about half of it does, each time a different half.
  const half = (what: number) => rollOf(seedIn(town), f.id, 300 + what + 37 * monthOf(tick)) % 2 === 0;
  switch (e.kind) {
    case 'fire':
      if (e.id === home) return { kind: 'fire' };
      if (e.id === f.work) return { kind: 'workFire', facts: named() };
      return b && near(REACH.fire) ? { kind: 'fireNear', facts: named() } : null;
    case 'upgrading':
      if (e.id === home) return { kind: 'homeWorks' };
      return e.id === f.work ? { kind: 'promoted', facts: named() } : null;
    case 'built':
      if (!b || e.id === home || e.id === f.work) return null;
      if (b.zone === ZONE_R) return near(REACH.homes) ? { kind: 'newHomes' } : null;
      if (b.zone === ZONE_C && jobPlace(town, e.id) !== 'office')
        return near(REACH.shop) ? { kind: 'newShop', facts: named() } : null;
      return near(REACH.work) ? { kind: 'newWork', facts: named() } : null;
    case 'civicBuilt':
    case 'projectDone':
    case 'digOpen': {
      const def = c && CIVIC.get(c.def);
      // (Nobody writes home about a hole.)
      if (!def || def.dig === 'pit' || c.stage !== undefined) return null;
      if (def.category === 'landmark' || def.category === 'project' || def.zoo?.part === 'gate')
        return half(1) ? { kind: 'newSight', facts: named() } : null;
      if (def.category === 'custom')
        return half(1) ? { kind: 'newSight', facts: { place: 'new landmark' } } : null;
      if (def.category === 'parks') return near(REACH.park) ? { kind: 'newPark', facts: named() } : null;
      if (def.id === 'primary' || def.id === 'highschool')
        return near(REACH.school) ? { kind: 'newSchool', facts: named() } : null;
      if (['library', 'clinic', 'hospital', 'firestation', 'police'].includes(def.id))
        return near(REACH.service) ? { kind: 'newService', facts: named() } : null;
      return null;
    }
    case 'weather': {
      // (By their place in `WEATHER_KINDS`: 3 a storm, 4 snow, 6 a heatwave.)
      const kind = ({ 3: 'storm', 4: 'snow', 6: 'heat' } as const)[e.id as 3 | 4 | 6];
      // (A heatwave in the middle of winter has nobody's feet in the washing-up bowl.)
      if (!kind || !half(2) || (kind === 'heat' && w.stats.weather.temp < 24)) return null;
      return kind === 'heat' && sunny(town, f) ? [{ kind: 'beachDay' }, { kind }] : { kind };
    }
    case 'milestone': {
      const m = MILESTONES[e.id];
      return m && half(3)
        ? { kind: 'milestone', facts: { people: m.population.toLocaleString('en-GB') } }
        : null;
    }
    case 'electionWon':
    case 'electionLost':
      return half(4) ? { kind: 'vote' } : null;
    case 'matchResult': {
      const [ours, theirs] = [Number(e.info?.home) || 0, Number(e.info?.away) || 0];
      const pens = String(e.info?.pens ?? '');
      const [p, q] = pens.split('–').map(Number);
      const by = ours - theirs || (p || 0) - (q || 0);
      const final = e.info?.cup as FinalKind | undefined;
      // (Finals day is everybody's: a cup or a plate won is written of as it is lifted, `titleWon`.)
      // (Some people live for it, and some hardly notice there is a team.)
      const keen = [70, 30, 0][rollOf(seedIn(town), f.id, 320) % 3]!;
      const goes = rollOf(seedIn(town), f.id, 321 + monthOf(tick)) % 100 < keen;
      if (final ? final !== 'spoon' && by > 0 : !goes) return null;
      const facts = {
        them: String(e.info?.them ?? 'the visitors'),
        // (As it is said: the winners' goals first.)
        score: `${Math.max(ours, theirs)}–${Math.min(ours, theirs)}${pens ? ', on penalties' : ''}`,
      };
      if (final === 'spoon') return { kind: by > 0 ? 'notBottom' : 'bottom', facts };
      if (final === 'cup') return { kind: 'finalLost', facts };
      return [
        { kind: by > 0 ? 'matchWon' : by < 0 ? 'matchLost' : 'matchDrawn', facts },
        { kind: 'match', facts: {} },
      ];
    }
    case 'titleWon': {
      const title = String(e.info?.title ?? '');
      return title === 'spoon' ? null : { kind: 'title', facts: { title } };
    }
    case 'launch':
      return half(8) ? { kind: 'launch' } : null;
    // (Once it is over: it is dated by its last hour, for two of them end as the month does.)
    case 'festivalOver': {
      const id = e.info?.festival as FestivalId;
      return FESTIVAL.has(id) && half(9) ? { kind: id, tick: tick - 2 * TICKS_PER_HOUR } : null;
    }
    case 'festivalOff':
      return FESTIVAL.has(e.info?.festival as FestivalId) && half(9) ? { kind: 'festivalOff' } : null;
    case 'ferryStarted':
      return { kind: 'ferry' };
    case 'beachDirty':
      return half(12) ? { kind: 'beachShut' } : null;
    case 'beachClean':
      return half(13) ? { kind: 'beachOpen' } : null;
    case 'flashFlood':
      return half(14) && !e.info?.shore ? { kind: 'flashFlood' } : null;
    case 'battleEnded':
      return half(11) ? { kind: 'battle' } : null;
    default:
      return null;
  }
}

/** A new month: a birthday, or a postcard from somebody who left. */
export function newMonth(town: Town, f: Followed, tick: number, others: readonly Followed[]): void {
  const month = monthOf(tick);
  if (f.gone) {
    // Two months on, a postcard: once.
    if (
      month - monthOf(f.gone.tick) === 2 &&
      !f.diary.some((e) => e.kind === 'postcard' && e.tick > f.gone!.tick)
    )
      write(town, f, 'postcard', tick, {}, others);
    return;
  }
  const p = personOf(seedIn(town), f.id, tick);
  if (p.age >= AGES.coast) return leave(town, f, tick, others, true);
  if (calendarMonth(month) === p.birthday && month > monthOf(f.since)) {
    if (!f.diary.some((e) => e.kind === 'birthday' && month - monthOf(e.tick) < MONTHS_PER_YEAR - 1))
      write(town, f, 'birthday', tick, { age: p.age }, others);
  }
}

/**
 * Two months of nothing, or three of nothing but parties and matches: a word on the season, or whatever was on their mind (which is their home's own good
 * and bad points, `mindOf`), if they haven't said it lately, and nobody else has.
 */
function quietMonth(
  town: Town,
  f: Followed,
  facts: HomeFacts,
  tick: number,
  others: readonly Followed[],
): void {
  const month = monthOf(tick);
  const last = f.diary.at(-1);
  const own = f.diary.findLast((e) => !PARTIES.has(e.kind));
  const ago = (e?: DiaryEntry) => (e ? month - monthOf(e.tick) : Infinity);
  if (ago(last) < 2 && (ago(last) < 1 || ago(own) < 3)) return;
  const seed = seedIn(town);
  const p = personOf(seed, f.id, tick);
  const thought = (): boolean => {
    // (Another draw than this month's, which the card above the diary is showing.)
    const d = doingOf(town, p, facts, knownOf(f));
    const said = mindOf(town, p, d, facts, month + 5_000).text;
    const heard = (o: Followed, months: number) =>
      o.diary.some((e) => e.facts.said === said && month - monthOf(e.tick) < months);
    if (heard(f, FRESH) || others.some((o) => heard(o, 6))) return false;
    return write(town, f, 'thought', tick, { said }, others);
  };
  const { season, winter, temp, climate } = town.world.stats.weather;
  // (The desert and the islands have no frost to write of, and no leaves to sweep.)
  const land = climate === 'arid' ? 'desert' : climate === 'tropical' ? 'island' : season;
  const now = winter > 0 ? 'winter' : land;
  const word = () =>
    (sunny(town, f) && write(town, f, 'beachDay', tick, {}, others)) ||
    ((now !== 'winter' || temp < 10) && write(town, f, now, tick, {}, others));
  if (rollOf(seed, f.id, 900 + month) % 2) void (thought() || word());
  else void (word() || thought());
}

/** Beach weather, and open sand near enough to walk to. */
function sunny(town: Town, f: Followed): boolean {
  const { world } = town;
  const { kind, temp } = world.stats.weather;
  if (!world.beach || !f.at || (temp < BEACH.warm && kind !== 'heat') || kind === 'rain' || kind === 'storm')
    return false;
  const reach = Math.floor(BEACH.walk / GRID_CELL);
  const [i, j] = [Math.floor(f.at.x / GRID_CELL), Math.floor(f.at.z / GRID_CELL)];
  for (let y = Math.max(0, j - reach); y <= Math.min(GRID_RES - 1, j + reach); y++)
    for (let x = Math.max(0, i - reach); x <= Math.min(GRID_RES - 1, i + reach); x++)
      if (world.beach[y * GRID_RES + x] === 1 && Math.hypot(x - i, y - j) <= reach) return true;
  return false;
}

/** Months since they last wrote of any of these. */
function since(f: Followed, tick: number, ...kinds: DiaryKind[]): number {
  const e = f.diary.findLast((x) => kinds.includes(x.kind));
  return e ? monthOf(tick) - monthOf(e.tick) : Infinity;
}

/** What their home says of itself this month: school, work, and whether there is room for them still. */
export function review(
  town: Town,
  f: Followed,
  facts: HomeFacts | null,
  tick: number,
  others: readonly Followed[],
): void {
  const { slot, born, home } = f.id;
  const theirs = !!facts && facts.born === born && facts.lived;
  if (f.gone) {
    if (!f.gone.coast && theirs && facts.pop > slot && !town.world.buildings.get(home)?.fire)
      comeBack(town, f, tick, others);
    return;
  }
  // Whoever is followed is the last of a home to go: only when there isn't room even for them.
  const before = others.filter((o) => o !== f && !o.gone && o.id.home === home && o.id.slot < slot).length;
  if (!theirs) return leave(town, f, tick, others);
  if (facts.pop <= before) return leave(town, f, tick, others, true);
  f.at = { x: facts.x, z: facts.z, street: town.street(facts.x, facts.z) };
  stepOn(town, f, facts, tick, others);
  quietMonth(town, f, facts, tick, others);
}

/** School and work, as their age and the home's figures have them now. */
function stepOn(town: Town, f: Followed, facts: HomeFacts, tick: number, others: readonly Followed[]): void {
  const p = personOf(seedIn(town), f.id, tick);
  const stage = stageOf(p.age);
  const street = (level: 0 | 1 | 2): DiaryEntry['facts'] => {
    const at = schoolNear(town, level, facts);
    return at === null ? {} : { street: streetOf(town, at) };
  };
  if (stage === 'child' || stage === 'teen') {
    const level = stage === 'child' ? 0 : 1;
    const kind = level ? 'highSchool' : 'school';
    if (f.school === level) f.started = level;
    if (f.school !== level && hasSeat(town, p, facts, level)) {
      f.school = level;
      // (At the edge of a full school a home loses its places and gets them back all the time.)
      if ((f.started ?? -1) < level && !f.diary.some((e) => e.kind === kind))
        write(town, f, kind, tick, street(level), others);
      f.started = level;
    } else if (f.school === level && !hasSeat(town, p, facts, level, 0.2)) delete f.school;
    return;
  }
  if (stage === 'adult') {
    if (f.school === 0 || f.school === 1) {
      delete f.school;
      write(town, f, 'leftSchool', tick, {}, others);
      if (p.age < AGES.graduate && hasSeat(town, p, facts, 2)) {
        f.school = 2;
        write(town, f, 'university', tick, street(2), others);
      }
      return;
    }
    // (The university pulled down, or lost: there is nothing to finish, and work to look for.)
    if (f.school === 2 && schoolNear(town, 2, facts) === null) delete f.school;
    if (f.school === 2) {
      if (p.age < AGES.graduate) return;
      delete f.school;
      write(town, f, 'graduated', tick, {}, others);
      return settle(f, NO_WORK);
    }
    const worked = hasWork(town, p, facts);
    // Met before they had a job, or only just grown up.
    f.work ??= NO_WORK;
    if (f.work === NO_WORK) {
      if (!worked || since(f, tick, 'workShut', 'laidOff', 'graduated', 'leftSchool') < 1) return;
      if (worksAway(town, p, facts)) {
        f.work = AWAY;
        write(town, f, 'jobAway', tick, {}, others);
        return;
      }
      const at = workplaceFor(town, p, facts);
      const place = at === null ? null : jobPlace(town, at);
      if (at === null || !place) return;
      f.work = at;
      const where = { place: placeName(town, at) ?? 'place', street: streetOf(town, at) };
      const left = f.diary.findLast((e) => e.kind === 'laidOff')?.facts;
      const back = left?.place === where.place && left.at === where.street;
      write(
        town,
        f,
        back ? 'jobBack' : 'job',
        tick,
        back ? where : { a: withArticle(jobAt(town, p, place)), ...where },
        others,
      );
    } else if (!hasWork(town, p, facts, 0.1) && since(f, tick, 'job', 'jobAway', 'jobBack', 'met') >= 4) {
      const place = f.work > 0 ? placeName(town, f.work) : null;
      const was: DiaryEntry['facts'] = place ? { place, at: streetOf(town, f.work) } : {};
      f.work = NO_WORK;
      write(town, f, 'laidOff', tick, was, others);
    }
    return;
  }
  if (stage === 'old' && f.work !== undefined) {
    if (f.work !== NO_WORK) write(town, f, 'retired', tick, {}, others);
    delete f.work;
  }
}

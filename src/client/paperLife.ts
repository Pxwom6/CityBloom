/**
 * City Life's own news for the town newspaper (docs/plans/city-life.md): the month's festival, the stadium's
 * match, the ferry, the beach, a flash flood in the desert and the stickers the mayor won. Found in the
 * month's events (`MonthLog`; their facts are in `lifeNotices.ts`) and in what the sim says of the season and
 * the water as the month closes. The words are `src/data/paperLifeStories.ts`.
 */
import { BEACH } from '../data/waterLife';
import { FESTIVAL, LEAGUE, clubOf, festivalWords, type FestivalId } from '../data/festivals';
import type { Facts } from '../data/paper';
import { GRID_CELL, GRID_RES } from '../data/world';
import { MONTHS_PER_YEAR, calendarMonth } from '../sim/time';
import type { Add, Happening, MonthLog, MonthNews } from './paperNews';
import { capital, inWords, num, nth, some } from './paperWords';

/** Lands with no cold season and no autumn leaves: the seasons are told in words of their own. */
export const isWarm = (climate: string): boolean => climate === 'arid' || climate === 'tropical';

/** Did a flash flood come down the desert's dry riverbed, as its stories say? (On a player's own map there is none.) */
export const downTheBed = (e: Happening): boolean => !e.info.shore;

/** The hour a festival's picture is of, when it is one for after dark. */
const BY_NIGHT: Partial<Record<FestivalId, number>> = { newyear: 21, lights: 20 };
/** Minutes of a half, and of the break the goals' times have in them (`Match.home`). */
const { half: HALF, break: BREAK } = LEAGUE;

export function lifeNews(m: MonthNews, add: Add): void {
  festivals(m, add);
  matches(m, add);
  water(m, add);
  stickers(m, add);
}

function festivals(m: MonthNews, add: Add): void {
  const { log } = m;
  const held = log.of('festival').at(-1);
  const off = log.of('festivalOff').filter((e) => e.info.festival !== 'club');
  const facts = (e: Happening): Facts | null => {
    const id = String(e.info.festival) as FestivalId;
    const def = FESTIVAL.get(id);
    if (!def) return null;
    const festival = festivalWords(id);
    return {
      name: def.name,
      festival,
      Festival: capital(festival),
      high: `${Math.round(log.high)}°C`,
      ...(e.info.visitors ? { visitors: num(Number(e.info.visitors)) } : {}),
      ...(e.info.why ? { why: String(e.info.why) } : {}),
    };
  };
  if (held) {
    const id = String(held.info.festival) as FestivalId;
    const f = facts(held);
    const cut = off.find((e) => e.info.festival === id);
    if (!f) return;
    const big = held.info.size === 'big';
    const first = m.festivals?.calendar.find((c) => c.id === id)?.last?.times === 1;
    const years = Math.floor(m.month / MONTHS_PER_YEAR);
    const wet = held.sky === 'rain' || held.sky === 'storm';
    add(
      'festival',
      (big ? 50 : 36) + (first ? 14 : 0) + (cut ? 6 : 0),
      {
        ...f,
        ...(cut ? { why: String(cut.info.why) } : {}),
        ...(id === 'townday' && years > 0 ? { years: some(years, 'year') } : {}),
      },
      {
        tags: cut
          ? ['cut']
          : [
              id,
              ...(first ? ['first'] : []),
              ...(wet ? ['wet'] : held.sky === 'snow' ? ['snow'] : []),
              ...(isWarm(m.world.stats.weather.climate) ? ['warm'] : []),
            ],
        at: held.at,
        span: big ? 100 : 78,
        ...(BY_NIGHT[id] ? { night: BY_NIGHT[id] } : {}),
        tone: cut ? 'bad' : 'good',
      },
    );
    return;
  }
  const e = off.at(-1);
  const f = e && facts(e);
  if (f) add('festival', 38, f, { tags: ['off'], ...(e.at ? { at: e.at } : {}), tone: 'bad' });
}

/** What of the city's own season the paper tells: the last match of the month, and what was won with it. */
function matches(m: MonthNews, add: Add): void {
  const { log } = m;
  const club = (town: unknown) => capital(clubOf(String(town)).name);
  const city = m.world.stats.cityName;
  const unbacked = log.of('festivalOff').find((e) => e.info.festival === 'club');
  if (unbacked)
    add(
      'match',
      21,
      { us: club(city), why: String(unbacked.info.why) },
      { tags: ['unbacked'], ...(unbacked.at ? { at: unbacked.at } : {}), tone: 'bad' },
    );
  const e = log.of('matchResult').at(-1);
  if (!e) return;
  const [home, away] = [Number(e.info.home) || 0, Number(e.info.away) || 0];
  const pens = String(e.info.pens ?? '');
  const [p, q] = pens.split('–').map(Number);
  const by = home - away || (p || 0) - (q || 0);
  const result = by > 0 ? 'won' : by < 0 ? 'lost' : 'drew';
  const place = m.festivals?.season?.table.findIndex((r) => r.team === 0) ?? -1;
  const goals = goalsOf(log, e, home, away);
  const facts: Facts = {
    us: club(e.info.us || city),
    them: club(e.info.them),
    // (A score is told the winners' goals first, as it is said.)
    score: `${Math.max(home, away)}–${Math.min(home, away)}${pens ? ` (${pensOf(pens, by)} on penalties)` : ''}`,
    home,
    away,
    crowd: num(Number(e.info.crowd) || 0),
    ...(pens ? { pens: pensOf(pens, by) } : {}),
    ...(place >= 0 ? { place: nth(place + 1) } : {}),
    ...(goals.last ? { minute: `${goals.last}th` } : {}),
  };
  const final = String(e.info.cup ?? '');
  const more = {
    at: e.at,
    span: 165,
    ...(final ? { night: 20 } : {}),
    tone: by < 0 ? ('bad' as const) : ('good' as const),
  };
  if (log.of('titleWon').some((t) => t.info.title === 'league'))
    add('match', 90, facts, { ...more, tags: ['league'], tone: 'good' });
  if (final)
    add('match', FINALS[final]?.[by > 0 ? 0 : 1] ?? 40, facts, {
      ...more,
      tags: [final, result, ...(pens ? ['pens'] : [])],
    });
  else
    add('match', (by > 0 ? 24 : 21) + (Math.abs(by) >= 3 ? 8 : 0), facts, {
      ...more,
      tags: [
        result,
        ...(goals.last ? ['late'] : []),
        ...(goals.behind ? ['behind'] : []),
        ...(Math.abs(by) >= 3 ? ['big'] : []),
        ...(home + away === 0 ? ['goalless'] : []),
      ],
    });
}

/** How much each of finals day's matches is worth, won and lost: the cup won is a front page. */
const FINALS: Readonly<Record<string, readonly [number, number]>> = {
  cup: [96, 66],
  plate: [54, 32],
  spoon: [32, 46],
};

const pensOf = (pens: string, by: number): string => (by < 0 ? pens.split('–').reverse().join('–') : pens);

/** The minute of a winner that came late (84 on, and by the one goal), and whether the city won from behind. */
function goalsOf(
  log: MonthLog,
  e: Happening,
  home: number,
  away: number,
): { last?: number; behind?: boolean } {
  const g = log.goals;
  if (!g || g.civic !== e.id || g.home.length !== home || g.away.length !== away || home <= away) return {};
  const minute = (t: number) => (t > HALF + BREAK ? t - BREAK : t);
  const winner = Math.max(...g.home);
  const last = minute(winner);
  // (Its minute is said "88th": the few before that end otherwise.)
  const late = home - away === 1 && last >= 84 && g.away.every((t) => t < winner);
  let behind = false;
  for (const t of g.away)
    if (g.away.filter((x) => x <= t).length > g.home.filter((x) => x <= t).length) behind = true;
  return { ...(late ? { last } : {}), behind };
}

function water(m: MonthNews, add: Add): void {
  const { log, world } = m;
  const w = m.water;
  const started = log.of('ferryStarted').at(-1);
  // (Somewhere only the boats go.)
  const island = world.joined?.length ? ['island'] : [];
  if (started)
    add(
      'ferry',
      62,
      {},
      { tags: ['first', ...island], ...(started.at ? { at: started.at } : {}), span: 140, tone: 'good' },
    );
  else if (w && w.riders >= 40) {
    const lines = world.lines.filter((l) => l.mode === 'ferry');
    const stops = lines.flatMap((l) => l.stops);
    const pier = world.civics.get(stops[m.month % Math.max(1, stops.length)] ?? -1);
    add(
      'ferry',
      12,
      { riders: num(w.riders) },
      { tags: ['running', ...island], ...(pier ? { at: { x: pier.x, z: pier.z } } : {}), span: 120 },
    );
  }

  const sand = sandOf(m);
  const dirty = log.of('beachDirty').at(-1);
  const clean = log.of('beachClean').at(-1);
  const at = (e?: Happening) => ({ ...(e?.at ? { at: e.at } : sand ? { at: sand } : {}), span: 130 });
  // (Shut and opened again in a month, or the other way about: as it stands now.)
  if (dirty && w?.foul) add('beach', 45, {}, { ...at(dirty), tags: ['dirty'], tone: 'bad' });
  else if (clean && w && !w.foul) add('beach', 37, {}, { ...at(clean), tags: ['clean'], tone: 'good' });
  else if (w?.beach && log.newBeach) add('beach', 35, {}, { ...at(), tags: ['new'], tone: 'good' });
  else if (w && !w.foul && w.open >= 6 && log.high >= BEACH.warm + 2 && outdoors(m))
    add('beach', 17, { high: `${Math.round(log.high)}°C` }, { ...at(), tags: ['sunny'], tone: 'good' });

  // (Told of a flood that came to nothing much; one that broke something is a disaster's story.)
  const e = log.of('flashFlood').filter(downTheBed).at(-1);
  if (e) {
    const came = log.of('disaster').some((d) => d.tick > e.tick) || log.of('disasterOver').length > 0;
    const hurt = log.of('disasterOver').some((d) => Number(d.info.destroyed) || Number(d.info.damaged));
    if (!hurt) add('weather', 48, {}, { tags: [came ? 'flash' : 'flashsoon'], at: e.at, span: 220 });
  }
}

/** Beach weather: a month when people would be out on it. */
function outdoors(m: MonthNews): boolean {
  const sky = [...m.log.sky];
  const all = sky.reduce((n, [, t]) => n + t, 0) || 1;
  const wet = sky.reduce((n, [k, t]) => n + (k === 'rain' || k === 'storm' ? t : 0), 0);
  const month = calendarMonth(m.month);
  return wet / all < 0.35 && (isWarm(m.world.stats.weather.climate) || (month >= 4 && month <= 8));
}

/** The middle cell of the beach there is. */
function sandOf(m: MonthNews): { x: number; z: number } | undefined {
  const cells: number[] = [];
  m.world.beach?.forEach((v, k) => v && cells.push(k));
  const k = cells[cells.length >> 1];
  return k === undefined
    ? undefined
    : { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL };
}

function stickers(m: MonthNews, add: Add): void {
  const won = m.stickers ?? [];
  if (!won.length) return;
  // (The best of them is the one named.)
  const best = won.find((s) => s.shiny) ?? won.at(-1)!;
  add(
    'sticker',
    won.length > 2 ? 30 : best.shiny ? 28 : 19,
    { sticker: best.name, count: inWords(won.length), Count: capital(inWords(won.length)) },
    { tags: won.length > 1 ? ['many'] : ['one', ...(best.shiny ? ['shiny'] : [])], tone: 'good' },
  );
}

/** What of the month a letter or a small ad may take for granted (`LetterTemplate.after`, `AdTemplate.when`). */
export function lifeTags(m: Pick<MonthNews, 'log' | 'world'>): Set<string> {
  const { log, world } = m;
  const out = new Set<string>();
  const e = log.of('matchResult').at(-1);
  if (e) {
    out.add('match');
    const by = (Number(e.info.home) || 0) - (Number(e.info.away) || 0);
    if (by) out.add(by > 0 ? 'won' : 'lost');
  }
  if (log.of('titleWon').some((t) => t.info.title === 'cup')) out.add('trophy');
  if (log.of('festival').length) out.add('festival');
  if (log.of('ferryStarted').length) out.add('ferry');
  if (log.of('flashFlood').some(downTheBed)) out.add('flash');
  if (world.beach && log.high >= BEACH.warm) out.add('beach');
  const { climate } = world.stats.weather;
  if (isWarm(climate)) out.add(climate);
  return out;
}

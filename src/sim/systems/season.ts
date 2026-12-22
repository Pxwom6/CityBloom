/**
 * The stadium's season (City Life, feature 3): the team the big project's match days are for. M17 calls the
 * day (`SimState.matchDay`, its visitors, its traffic and its cheer) and that stays as it was; what is here
 * is who comes, how it ends, the table, finals day in November, and the city's backing.
 *
 * Every team plays every other once from January to September, all the city's at home, and the season is
 * whole however late in the year the stadium opened: the rounds it missed were played away. The dice are
 * the festivals' own, and money and moods move only in a city that chose to back its team (`setClub`): the
 * results of one that didn't are only something to read.
 */
import {
  FESTIVAL_SIZES,
  LEAGUE,
  type ClubSize,
  type FestivalSize,
  type FinalKind,
  type TitleKind,
} from '../../data/festivals';
import { lifeReady } from '../../data/cityLife';
import { fail, ok, type CommandResult } from '../commands';
import { DMath } from '../dmath';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import { START_TICK_OFFSET, TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf } from '../time';
import { civicOnline } from '../world/civic';
import { chronicleEvent } from './chronicle';
import { festivalsOf, tidyFestivals, type Festivals } from './festivals';
import { openProject } from './projects';
import { challengeRunning } from './scenario';

/** A team's line in the table; points come from `LEAGUE.points`. */
export interface TeamRow {
  /** 0: the city's own; a neighbour's id; below 0, one of `LEAGUE.others` (−1 the first). */
  team: number;
  /** Its town ('' for the city's own, which may be renamed). */
  name: string;
  /** How good it is this season (`matchOdds`); the city's is worked out on the day. */
  rating: number;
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
  /** What it was the final of, if it was finals day, and the penalties if they were needed. */
  final?: FinalKind;
  pens?: [number, number];
  /** Played away: before the stadium opened, or while it was out of service. */
  gone?: boolean;
  crowd?: number;
}

/** Today's match, from midnight until the ground has emptied. */
export interface Match {
  team: number;
  name: string;
  /** The stadium, by its id. */
  civic: number;
  /** Ticks it kicks off and ends at. */
  kickOff: number;
  until: number;
  crowd: number;
  /** When each goal goes in, in ticks after the kick-off (the break counted), once it is about to start. */
  home: number[];
  away: number[];
  final?: FinalKind;
  pens?: [number, number];
  /** The backing the city paid for today. */
  backed?: ClubSize;
  /** The result is in. */
  over?: boolean;
  /** What was won with it. */
  won?: TitleKind;
}

export interface Season {
  /** The calendar year it is played in (`dateOf(tick).year`). */
  year: number;
  /** League rounds played, and the city's team's place in each year's order of play is its row's index. */
  round: number;
  table: TeamRow[];
  /** The latest results, newest last (at most `LEAGUE.results`). */
  results: MatchResult[];
  /** Today's match. */
  match?: Match;
  /** What the city's team has won over the city's life. */
  titles: Record<TitleKind, number>;
  /** Who won what this year, by town ('' the city), for whatever has been decided. */
  honours: Partial<Record<'league' | 'cup', string>>;
  /** What the city still feels of the last result, and until when. */
  cheer?: { lift: number; until: number };
}

/** Points, then goal difference, then goals scored; level on all of those, the order they are listed in. */
export function standings(table: readonly TeamRow[]): TeamRow[] {
  const at = new Map(table.map((r, i) => [r, i]));
  return [...table].sort(
    (a, b) =>
      pointsOf(b) - pointsOf(a) ||
      b.scored - b.conceded - (a.scored - a.conceded) ||
      b.scored - a.scored ||
      at.get(a)! - at.get(b)!,
  );
}

export function pointsOf(r: TeamRow): number {
  const { win, draw, loss } = LEAGUE.points;
  return r.won * win + r.drawn * draw + r.lost * loss;
}

/** The pairs of a round, by row: the circle method, so in five rounds everyone meets everyone once. */
export function roundPairs(round: number): [number, number][] {
  const n = LEAGUE.teams - 1;
  const at = (k: number) => (round + k) % n;
  return [
    [at(0), n],
    [at(1), at(4)],
    [at(2), at(3)],
  ];
}

/** Goals to expect of a side rated `mine` against one rated `theirs`. */
function goalsOf(base: number, mine: number, theirs: number): number {
  return Math.max(0.25, Math.min(4, base * DMath.exp((mine - theirs) / LEAGUE.goals.edge)));
}

/** The city's team's rating today: its supporters' mood, how many of them there are, and its backing. */
export function cityRating(sim: Sim, backed: ClubSize | undefined): number {
  const r = LEAGUE.rating;
  const t = sim.state.totals;
  return (
    r.base +
    r.mood * t.approval +
    Math.min(r.fansMost, (r.fans * t.population) / 10_000) +
    (backed ? LEAGUE.backing[backed].strength : 0)
  );
}

/** The minutes each side scores in (1–90), five at a time so a goal is seldom on top of another. */
function playMatch(rng: Rng, home: number, away: number, level = false): { home: number[]; away: number[] } {
  const slots = 18;
  // (A neutral ground favours nobody.)
  const mean = (LEAGUE.goals.home + LEAGUE.goals.away) / 2;
  const p = goalsOf(level ? mean : LEAGUE.goals.home, home, away) / slots;
  const q = goalsOf(level ? mean : LEAGUE.goals.away, away, home) / slots;
  const out = { home: [] as number[], away: [] as number[] };
  for (let k = 0; k < slots; k++) {
    const minute = k * 5 + 1 + rng.int(5);
    if (rng.next() < p) out.home.push(minute);
    if (rng.next() < q) out.away.push(minute);
  }
  return out;
}

/** Five penalties each, then on until one side has missed. */
function penalties(rng: Rng): [number, number] {
  let a = 0;
  let b = 0;
  for (let k = 0; k < 5; k++) {
    if (rng.chance(0.75)) a++;
    if (rng.chance(0.75)) b++;
  }
  for (let k = 0; a === b && k < 20; k++) {
    if (rng.chance(0.75)) a++;
    if (rng.chance(0.75)) b++;
  }
  if (a === b) a++;
  return [a, b];
}

function count(r: TeamRow, scored: number, conceded: number): void {
  r.played++;
  if (scored > conceded) r.won++;
  else if (scored === conceded) r.drawn++;
  else r.lost++;
  r.scored += scored;
  r.conceded += conceded;
}

function remember(season: Season, m: MatchResult): void {
  season.results.push(m);
  if (season.results.length > LEAGUE.results)
    season.results.splice(0, season.results.length - LEAGUE.results);
}

/** A new year's teams, the city's first: its neighbours, then towns further off to make up the six. */
function newTable(sim: Sim, rng: Rng): TeamRow[] {
  const row = (team: number, name: string, rating: number): TeamRow => ({
    team,
    name,
    rating: Math.round(rating * 10) / 10,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    scored: 0,
    conceded: 0,
  });
  const near = LEAGUE.neighbour;
  const teams = [...sim.state.region.neighbours]
    .sort((a, b) => a.id - b.id)
    .slice(0, LEAGUE.teams - 1)
    .map((n) =>
      row(
        n.id,
        n.name,
        near.base + Math.min(near.sizeMost, n.population * near.perResidents) + near.luck * rng.next(),
      ),
    );
  const others = rng.shuffle(LEAGUE.others.map((name, i) => ({ name, team: -1 - i })));
  for (const o of others) {
    if (teams.length >= LEAGUE.teams - 1) break;
    if (!teams.some((t) => t.name === o.name))
      teams.push(row(o.team, o.name, LEAGUE.other.base + LEAGUE.other.luck * rng.next()));
  }
  return [row(0, '', 0), ...rng.shuffle(teams)];
}

/** Play the rest of a round: every pair but the city's, or with it too (`away`), as it had no ground to play on. */
function playRound(sim: Sim, season: Season, rng: Rng, round: number, away: boolean, tick: number): void {
  for (const [i, j] of roundPairs(round)) {
    const a = season.table[i]!;
    const b = season.table[j]!;
    const city = a.team === 0 ? a : b.team === 0 ? b : null;
    if (city && !away) continue;
    const other = city === a ? b : a;
    if (city) {
      const g = playMatch(rng, other.rating, cityRating(sim, undefined));
      count(other, g.home.length, g.away.length);
      count(city, g.away.length, g.home.length);
      remember(season, {
        tick,
        team: other.team,
        name: other.name,
        home: g.away.length,
        away: g.home.length,
        gone: true,
      });
    } else {
      const g = playMatch(rng, a.rating, b.rating);
      count(a, g.home.length, g.away.length);
      count(b, g.away.length, g.home.length);
    }
  }
  season.round = round + 1;
}

/** Which match day of the year this month's is (0: January's), or -1 if it isn't one. */
export function matchDayOf(tick: number): number {
  const { month } = dateOf(tick);
  return month % LEAGUE.every === 0 ? month / LEAGUE.every : -1;
}

/**
 * As a month closes, after the stadium's match day is called (`projectEvents`): today's match is set. The
 * season starts with the first of them, and a new one each January. A weekly challenge's city plays none
 * while its run is on (it is played again on other pages, and stays as it was played), and nor does a quick
 * match's, which is over in half an hour.
 */
export function seasonMonth(sim: Sim): void {
  const s = sim.state;
  const day = s.matchDay;
  if (s.festivals?.season?.match) delete s.festivals.season.match;
  if (!lifeReady('festivals') || s.options.match || challengeRunning(sim)) return;
  if (!day || day.until !== s.tick + TICKS_PER_MONTH) return;
  const k = matchDayOf(s.tick);
  if (k < 0) return;
  const f = festivalsOf(sim);
  const rng = new Rng(f.rng);
  const { year } = dateOf(s.tick);
  let season = f.season;
  if (!season || season.year !== year)
    f.season = season = {
      year,
      round: 0,
      table: newTable(sim, rng),
      results: season?.results ?? [],
      titles: season?.titles ?? { league: 0, cup: 0, plate: 0, spoon: 0 },
      honours: {},
      ...(season?.cheer ? { cheer: season.cheer } : {}),
    };
  // Rounds played before the ground was there, or while it was out of service.
  while (season.round < Math.min(k, LEAGUE.rounds))
    playRound(
      sim,
      season,
      rng,
      season.round,
      true,
      s.tick - (k - season.round) * LEAGUE.every * TICKS_PER_MONTH,
    );
  if (k >= LEAGUE.rounds) decideLeague(sim, season);
  let other: TeamRow;
  let final: FinalKind | undefined;
  if (k < LEAGUE.rounds) {
    const pair = roundPairs(k).find(
      ([i, j]) => season!.table[i]!.team === 0 || season!.table[j]!.team === 0,
    )!;
    other = season.table[pair[0]]!.team === 0 ? season.table[pair[1]]! : season.table[pair[0]]!;
  } else {
    const order = standings(season.table);
    const place = order.findIndex((r) => r.team === 0);
    final = LEAGUE.finals[place >> 1]!;
    other = order[place ^ 1]!;
  }
  const at = s.tick + (final ? LEAGUE.finalKickOff : LEAGUE.kickOff) * TICKS_PER_HOUR;
  const { seats, crowd } = LEAGUE;
  const fans =
    (crowd.base + crowd.share * s.totals.population * (0.5 + s.totals.approval)) * (final ? crowd.finals : 1);
  season.match = {
    team: other.team,
    name: other.name,
    civic: day.civic,
    kickOff: at,
    until: at + 2 * LEAGUE.half + LEAGUE.break,
    crowd: Math.round(Math.min(seats, fans * (0.92 + 0.16 * rng.next()))),
    home: [],
    away: [],
    ...(final ? { final } : {}),
  };
  f.rng = rng.getState();
}

/** Every game hour in a city with a season: the kick-off, the final whistle, and the ground emptying. */
export function seasonHour(sim: Sim, f: Festivals): void {
  const season = f.season;
  if (!season) return;
  const t = sim.state.tick;
  if (season.cheer && t >= season.cheer.until) delete season.cheer;
  const m = season.match;
  if (!m) return;
  const ground = sim.state.civics.get(m.civic);
  if (!m.over && (!ground || !civicOnline(ground))) {
    // Bulldozed or put out of service: the match is played somewhere else, another day (`seasonMonth`).
    delete season.match;
    return;
  }
  const soon = t + (TICKS_PER_HOUR - (t % TICKS_PER_HOUR));
  if (!m.over && soon >= m.kickOff && !m.home.length && !m.away.length && t < m.kickOff)
    kickOff(sim, f, season, m);
  else if (!m.over && t >= m.until) fullTime(sim, season, m, f);
  else if (m.over && t >= m.until + LEAGUE.after * TICKS_PER_HOUR) delete season.match;
}

/** Just before the kick-off: the backing is paid, and how it will go is thrown. */
function kickOff(sim: Sim, f: Festivals, season: Season, m: Match): void {
  const s = sim.state;
  if (f.club) {
    const { cost } = LEAGUE.backing[f.club];
    if (s.options.sandbox || s.treasury >= cost) {
      sim.spend(cost, 'clubBacking');
      m.backed = f.club;
    } else
      sim.events.push({
        kind: 'festivalOff',
        id: m.civic,
        info: { festival: 'club', why: 'there isn’t the money for it' },
      });
  }
  const other = season.table.find((r) => r.team === m.team)!;
  const rng = new Rng(f.rng);
  const g = playMatch(rng, cityRating(sim, m.backed), other.rating, !!m.final);
  const at = (minute: number) => minute + (minute > LEAGUE.half ? LEAGUE.break : 0);
  m.home = g.home.map(at);
  m.away = g.away.map(at);
  if (m.final && g.home.length === g.away.length) {
    m.pens = penalties(rng);
    m.until += LEAGUE.penalties;
  }
  f.rng = rng.getState();
}

/** The final whistle: the result, the others' of the round, the gate money, and whatever has been won. */
function fullTime(sim: Sim, season: Season, m: Match, f: Festivals): void {
  const [h, a] = [m.home.length, m.away.length];
  const rng = new Rng(f.rng);
  m.over = true;
  const won = h > a || (m.pens ? m.pens[0] > m.pens[1] : false);
  const lost = h < a || (m.pens ? m.pens[1] > m.pens[0] : false);
  const tick = m.until;
  remember(season, {
    tick,
    team: m.team,
    name: m.name,
    home: h,
    away: a,
    crowd: m.crowd,
    ...(m.final ? { final: m.final } : {}),
    ...(m.pens ? { pens: [...m.pens] } : {}),
  });
  sim.events.push({
    kind: 'matchResult',
    id: m.civic,
    info: {
      us: sim.state.options.cityName,
      them: m.name,
      home: h,
      away: a,
      crowd: m.crowd,
      ...(m.final ? { cup: m.final } : {}),
      ...(m.pens ? { pens: `${m.pens[0]}–${m.pens[1]}` } : {}),
    },
  });
  if (m.final) {
    if (won) win(sim, season, m, m.final);
    if (m.final === 'cup') season.honours.cup = won ? '' : m.name;
    else {
      const [x, y] = standings(season.table);
      const g = playMatch(rng, x!.rating, y!.rating, true);
      season.honours.cup = (g.home.length >= g.away.length ? x! : y!).name;
    }
  } else {
    count(
      season.table.find((r) => r.team === 0)!,
      h,
      a,
    );
    count(
      season.table.find((r) => r.team === m.team)!,
      a,
      h,
    );
    playRound(sim, season, rng, season.round, false, tick);
    if (season.round >= LEAGUE.rounds) decideLeague(sim, season);
  }
  f.rng = rng.getState();
  if (!m.backed) return;
  const back = LEAGUE.backing[m.backed];
  sim.earn(m.crowd * back.gate, 'matchTakings');
  // A trophy is talked about for days; any other result until tomorrow.
  const trophy = !!m.won && m.won !== 'spoon';
  const lift =
    (won ? back.cheer.win : lost ? back.cheer.loss : back.cheer.draw) + (trophy ? LEAGUE.trophyCheer : 0);
  if (lift)
    season.cheer = {
      lift,
      until: sim.state.tick + (trophy ? LEAGUE.trophyHours : LEAGUE.cheerHours) * TICKS_PER_HOUR,
    };
}

/** Every round played: the league is won, once. */
function decideLeague(sim: Sim, season: Season): void {
  if (season.honours.league !== undefined || season.round < LEAGUE.rounds) return;
  const top = standings(season.table)[0]!;
  season.honours.league = top.name;
  if (top.team === 0) win(sim, season, season.match, 'league');
}

function win(sim: Sim, season: Season, m: Match | undefined, title: TitleKind): void {
  season.titles[title]++;
  if (m) m.won = title;
  sim.events.push({ kind: 'titleWon', id: m?.civic ?? 0, info: { title, us: sim.state.options.cityName } });
  // (The history is for a city's whole life: the league and the cup are marked in it, the plate isn't.)
  if (title === 'league' || title === 'cup') chronicleEvent(sim, 'title', title);
  if (sim.state.festivals?.club && LEAGUE.prizes[title]) sim.earn(LEAGUE.prizes[title], 'prizeMoney');
}

/** What the last result does to the city's approval (`computeTotals`), or 0. */
export function matchCheer(sim: Sim): number {
  const c = sim.state.festivals?.season?.cheer;
  return c && sim.state.tick < c.until ? c.lift : 0;
}

/** The mayor's backing for the team (`setClub`), a standing choice as a festival's is. */
export function setClub(sim: Sim, size: FestivalSize, dryRun: boolean): CommandResult {
  if (!FESTIVAL_SIZES.includes(size)) return fail('No such backing');
  if (size === 'none') {
    if (!dryRun && sim.state.festivals) {
      delete sim.state.festivals.club;
      tidyFestivals(sim);
    }
    return ok(0);
  }
  if (challengeRunning(sim)) return fail('No matches are played in the weekly challenge');
  if (sim.state.options.match) return fail('No matches are played in a quick match');
  if (!openProject(sim, 'stadium')) return fail('The city has no team until its stadium is open');
  if (!dryRun) festivalsOf(sim).club = size;
  return ok(0, { info: { cost: LEAGUE.backing[size].cost } });
}

/** The chances of a win, a draw and a defeat between two ratings at the city's ground, worked out goal by goal. */
export function matchOdds(
  ours: number,
  theirs: number,
  level: boolean,
): { win: number; draw: number; loss: number } {
  const mean = (LEAGUE.goals.home + LEAGUE.goals.away) / 2;
  const chances = (goals: number) => {
    // Eighteen throws at this chance each: a binomial, one throw at a time.
    let out = [1];
    const p = goals / 18;
    for (let k = 0; k < 18; k++) {
      const next = new Array<number>(out.length + 1).fill(0);
      for (let i = 0; i < out.length; i++) {
        next[i]! += out[i]! * (1 - p);
        next[i + 1]! += out[i]! * p;
      }
      out = next;
    }
    return out;
  };
  const h = chances(goalsOf(level ? mean : LEAGUE.goals.home, ours, theirs));
  const a = chances(goalsOf(level ? mean : LEAGUE.goals.away, theirs, ours));
  const odds = { win: 0, draw: 0, loss: 0 };
  for (let i = 0; i < h.length; i++)
    for (let j = 0; j < a.length; j++) odds[i > j ? 'win' : i < j ? 'loss' : 'draw'] += h[i]! * a[j]!;
  return odds;
}

/** Today's match for the frame's stats: what the page draws the crowd, the score and the cheers from. */
export interface MatchSummary {
  name: string;
  civic: number;
  kickOff: number;
  until: number;
  crowd: number;
  home: number[];
  away: number[];
  final?: FinalKind;
  pens?: [number, number];
  won?: TitleKind;
  backed?: ClubSize;
}

export function matchSummary(f: Festivals): MatchSummary | null {
  const m = f.season?.match;
  if (!m) return null;
  return {
    name: m.name,
    civic: m.civic,
    kickOff: m.kickOff,
    until: m.until,
    crowd: m.crowd,
    home: [...m.home],
    away: [...m.away],
    ...(m.final ? { final: m.final } : {}),
    ...(m.pens ? { pens: [...m.pens] } : {}),
    ...(m.won ? { won: m.won } : {}),
    ...(m.backed ? { backed: m.backed } : {}),
  };
}

/** For the `festivals` query: the season as it stands, and what comes next. */
export interface SeasonReport extends Omit<Season, 'table'> {
  /** In order, the leaders first. */
  table: (TeamRow & { points: number })[];
  next: {
    /** The tick it kicks off, if the ground is there for it. */
    at: number;
    /** Who comes, or null while it hangs on other results (finals day). */
    name: string | null;
    final: boolean;
    odds: { win: number; draw: number; loss: number } | null;
  };
}

export function seasonReport(sim: Sim): SeasonReport | null {
  const f = sim.state.festivals;
  const season = f?.season;
  if (!f || !season) return null;
  const t = sim.state.tick;
  const m = season.match;
  // The next match day after today's: this year's next round, or next January.
  const now = dateOf(t);
  const today = m && !m.over;
  const ahead = today ? 0 : LEAGUE.every - (now.month % LEAGUE.every);
  const start = (now.totalMonths + ahead) * TICKS_PER_MONTH - START_TICK_OFFSET;
  const k = matchDayOf(start);
  const sameYear = dateOf(start).year === season.year;
  const final = k >= LEAGUE.rounds;
  let other: TeamRow | undefined;
  if (today) other = season.table.find((r) => r.team === m.team);
  else if (sameYear && !final) {
    const pair = roundPairs(k).find((p) => p.some((i) => season.table[i]!.team === 0))!;
    other = season.table[pair.find((i) => season.table[i]!.team !== 0)!];
  } else if (sameYear && season.round >= LEAGUE.rounds) {
    const order = standings(season.table);
    other = order[order.findIndex((r) => r.team === 0) ^ 1];
  }
  return {
    ...structuredClone(season),
    table: standings(season.table).map((r) => ({ ...r, points: pointsOf(r) })),
    next: {
      at: today ? m.kickOff : start + (final ? LEAGUE.finalKickOff : LEAGUE.kickOff) * TICKS_PER_HOUR,
      name: other?.name ?? null,
      final,
      odds: other ? matchOdds(cityRating(sim, f.club), other.rating, final) : null,
    },
  };
}

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { challengeFor } from '../src/data/challenges';
import { lifeReady } from '../src/data/cityLife';
import { LEAGUE, clubOf } from '../src/data/festivals';
import { lifeNotice } from '../src/client/lifeNotices';
import { roomRefusal } from '../src/sim/rules';
import { Sim } from '../src/sim/sim';
import type { SimEvent } from '../src/sim/sim';
import type { FestivalsReport } from '../src/sim/systems/festivals';
import {
  cityRating,
  matchCheer,
  matchOdds,
  pointsOf,
  roundPairs,
  standings,
  type TeamRow,
} from '../src/sim/systems/season';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf } from '../src/sim/time';
import { stadiumTown } from './stadiumTown';

/** The stadium's season (City Life, feature 3): who comes, how it ends, the table, finals day and the backing. */

/** On to just before `hour` o'clock (minute 50 of the hour before), gathering the events. */
function until(sim: Sim, pred: () => boolean, events: SimEvent[] = [], most = 14 * 24): SimEvent[] {
  for (let h = 0; h < most && !pred(); h++) {
    sim.advance(TICKS_PER_HOUR);
    events.push(...sim.events.splice(0));
  }
  if (!pred()) throw new Error('it never came');
  return events;
}
const season = (sim: Sim) => sim.state.festivals!.season!;

describe('the order of play', () => {
  it('everyone meets everyone once in five rounds', () => {
    const met = new Set<string>();
    for (let r = 0; r < LEAGUE.rounds; r++) {
      const pairs = roundPairs(r);
      expect(new Set(pairs.flat()).size).toBe(LEAGUE.teams);
      for (const [a, b] of pairs) met.add([a, b].sort((x, y) => x - y).join('-'));
    }
    expect(met.size).toBe((LEAGUE.teams * (LEAGUE.teams - 1)) / 2);
  });

  it('the table goes by points, then goal difference, then goals', () => {
    const row = (team: number, won: number, drawn: number, scored: number, conceded: number): TeamRow => ({
      team,
      name: String(team),
      rating: 50,
      played: 5,
      won,
      drawn,
      lost: 5 - won - drawn,
      scored,
      conceded,
    });
    const t = [row(0, 2, 1, 6, 6), row(1, 2, 1, 8, 7), row(2, 3, 0, 4, 9), row(3, 2, 1, 7, 7)];
    expect(standings(t).map((r) => r.team)).toEqual([2, 1, 3, 0]);
    expect(pointsOf(t[2]!)).toBe(9);
  });

  it('the odds add up, favour the better side, and favour nobody on neutral ground', () => {
    const o = matchOdds(55, 50, false);
    expect(o.win + o.draw + o.loss).toBeCloseTo(1, 9);
    expect(o.win).toBeGreaterThan(o.loss);
    expect(matchOdds(70, 50, false).win).toBeGreaterThan(o.win + 0.1);
    const even = matchOdds(50, 50, true);
    expect(even.win).toBeCloseTo(even.loss, 9);
  });

  it('a club’s name and shirt come from its town, and two that meet can be told apart', () => {
    expect(clubOf('Thistlewick')).toEqual(clubOf('Thistlewick'));
    for (const town of LEAGUE.others) {
      const home = clubOf('Ashford');
      expect(clubOf(town, home).shirt).not.toBe(home.shirt);
      expect(clubOf(town).name.startsWith(`${town} `)).toBe(true);
    }
  });
});

// (With the feature off no season is ever begun, so there is nothing here to look at.)
describe.skipIf(!lifeReady('festivals'))('a year at the stadium', () => {
  it('the first match day starts the season: rounds missed played away, a visitor, a result and a table', () => {
    const { sim, stadium } = stadiumTown();
    expect(sim.state.festivals).toBeUndefined();
    const plain = sim.state.treasury;
    until(sim, () => !!sim.state.festivals?.season?.match);
    // Founded in March: the first match day on is May's, the third of the year.
    const s = season(sim);
    expect(dateOf(sim.tick).month).toBe(4);
    expect(s.round).toBe(2);
    expect(s.results.every((r) => r.gone)).toBe(true);
    expect(s.table.map((r) => r.played)).toEqual([2, 2, 2, 2, 2, 2]);
    // The neighbours, and towns further off to make up the six.
    const names = s.table.map((r) => r.name);
    for (const n of sim.state.region.neighbours) expect(names).toContain(n.name);
    expect(names.filter((n) => LEAGUE.others.includes(n))).toHaveLength(
      5 - sim.state.region.neighbours.length,
    );
    const m = s.match!;
    expect(m.civic).toBe(stadium);
    expect(dateOf(m.kickOff)).toMatchObject({ month: 4, hour: 15, minute: 0 });
    expect(m.crowd).toBeGreaterThan(5_000);
    expect(m.crowd).toBeLessThanOrEqual(LEAGUE.seats);
    expect(sim.stats().festivals!.match).toMatchObject({ name: m.name, civic: stadium });
    // M17's day, as it was.
    expect(sim.state.matchDay).toMatchObject({ civic: stadium });

    const events = until(sim, () => !!season(sim).match?.over);
    const said = events.filter((e) => e.kind === 'matchResult');
    expect(said).toHaveLength(1);
    const { home, away } = season(sim).match!;
    expect(said[0]!.info).toMatchObject({ them: m.name, home: home.length, away: away.length });
    expect(lifeNotice(said[0]!)!.text).toContain(`${home.length}–${away.length}`);
    for (const t of [...home, ...away]) {
      expect(t).toBeGreaterThan(0);
      expect(m.kickOff + t).toBeLessThanOrEqual(m.until);
    }
    expect(season(sim).round).toBe(3);
    expect(season(sim).table.map((r) => r.played)).toEqual([3, 3, 3, 3, 3, 3]);
    // Nobody chose anything: no money moved for it, and nobody's mood did.
    const lines = sim.state.economy.month;
    expect([lines.matchTakings, lines.prizeMoney, lines.clubBacking]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(matchCheer(sim)).toBe(0);
    expect(plain).toBeGreaterThan(0);
    // The ground empties, and the day is done.
    until(sim, () => !season(sim).match);
    expect(season(sim).results.at(-1)).toMatchObject({ team: m.team, crowd: m.crowd });
  });

  it('five rounds decide the league, finals day the cup, and January begins again', () => {
    const { sim } = stadiumTown('season-b');
    const events: SimEvent[] = [];
    until(sim, () => !!sim.state.festivals?.season?.match?.final, events);
    const s = season(sim);
    expect(dateOf(sim.tick).month).toBe(10);
    expect(s.round).toBe(LEAGUE.rounds);
    expect(s.honours.league).toBeDefined();
    expect(s.table.every((r) => r.played === LEAGUE.rounds)).toBe(true);
    const order = standings(s.table);
    const place = order.findIndex((r) => r.team === 0);
    expect(s.match!.final).toBe(LEAGUE.finals[place >> 1]);
    expect(s.match!.team).toBe(order[place ^ 1]!.team);
    expect(dateOf(s.match!.kickOff).hour).toBe(LEAGUE.finalKickOff);
    until(sim, () => !!season(sim).match?.over, events);
    const over = season(sim).match!;
    // A final has a winner, by penalties if it must.
    if (over.home.length === over.away.length) expect(over.pens![0]).not.toBe(over.pens![1]);
    expect(season(sim).honours.cup).toBeDefined();
    const won = events.filter((e) => e.kind === 'titleWon').map((e) => e.info!.title);
    const { titles } = season(sim);
    expect(titles.league + titles.cup + titles.plate + titles.spoon).toBe(won.length);
    const marks = sim.state.chronicle.events.filter((e) => e.kind === 'title').length;
    expect(marks).toBe(titles.league + titles.cup);
    // The table stands as it was: finals day isn't the league's.
    expect(season(sim).table.every((r) => r.played === LEAGUE.rounds)).toBe(true);
    until(sim, () => season(sim).year === 2, events);
    expect(dateOf(sim.tick).month).toBe(0);
    expect(season(sim).round).toBe(0);
    expect(season(sim).honours).toEqual({});
    expect(season(sim).titles).toEqual(titles);
  });

  it('a ground out of service plays its round away, and a stadium bulldozed mid-match ends it', () => {
    const { sim, stadium } = stadiumTown('season-c');
    until(sim, () => !!sim.state.festivals?.season?.match);
    const round = season(sim).round;
    const gone = () => season(sim).results.filter((r) => r.gone).length;
    const before = gone();
    sim.state.civics.get(stadium)!.damage = 30;
    until(sim, () => !season(sim).match);
    expect(season(sim).round).toBe(round);
    until(sim, () => !!season(sim).match);
    expect(gone()).toBe(before + 1);
    until(sim, () => !!season(sim).match && !season(sim).match!.over);
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: stadium } });
    expect(sim.state.civics.has(stadium)).toBe(false);
    sim.advance(TICKS_PER_MONTH);
    expect(season(sim).match).toBeUndefined();
  });

  it('plays on the same from a save, in the middle of a match', () => {
    const { sim } = stadiumTown('season-d');
    sim.dispatch({ type: 'setClub', size: 'big' });
    until(sim, () => (sim.state.festivals?.season?.match?.home.length ?? 0) > 0);
    const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    for (const s of [sim, back]) s.advance(3 * TICKS_PER_MONTH);
    expect(back.hash()).toBe(sim.hash());
  });

  it('a save edited by hand into a league of three starts another', () => {
    const { sim } = stadiumTown('season-d');
    until(sim, () => !!sim.state.festivals?.season?.match);
    const file = JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>;
    (file.state as unknown as { festivals: { season: { table: unknown[] } } }).festivals.season.table.length =
      3;
    const odd = Sim.fromSave(file);
    odd.testMode = true;
    expect(odd.state.festivals?.season).toBeUndefined();
    odd.advance(3 * TICKS_PER_MONTH);
    expect(odd.state.festivals!.season!.table).toHaveLength(LEAGUE.teams);
  });

  it('plays under the city’s name as it is now, not the one it was founded with', () => {
    const { sim } = stadiumTown('season-n', { cityName: 'Oldham Green' });
    expect(sim.dispatch({ type: 'renameCity', name: 'Newbridge' })).toMatchObject({ ok: true });
    const events: SimEvent[] = [];
    const result = () => events.find((e) => e.kind === 'matchResult');
    until(sim, () => !!result(), events);
    expect(result()!.info!.us).toBe('Newbridge');
    // Nor do the pages go by the first name: only a save's own options do, and a battle's record, which goes
    // into what every page fights it out from (`tests/fixtures/war/m36-war.json`), and what turns that into the
    // name it has now for whoever reads of the battle (`tests/sideNames.test.ts`).
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
    const old = files.filter((f) => readFileSync(`src/${f}`, 'utf8').includes('options.cityName'));
    expect(old.map((f) => f.replaceAll('\\', '/')).sort()).toEqual([
      'client/sideNames.ts',
      'sim/battle/away.ts',
      'sim/battle/layout.ts',
      'sim/sim.ts',
      'sim/systems/raids.ts',
    ]);
  });

  it('no season in a challenge’s city while its run is on, nor in a quick match’s', () => {
    const { sim } = stadiumTown('season-e');
    const month = (kept: boolean) => {
      until(sim, () => !sim.state.matchDay);
      until(sim, () => !!sim.state.matchDay);
      expect(!!sim.state.festivals?.season).toBe(kept);
    };
    // (Its runs are played again on other pages.)
    const def = challengeFor(50);
    sim.state.options.challenge = def;
    const sc = { id: def.id, start: 0, status: 'playing' as const, stars: 0, end: -1, reason: '' as const };
    sim.state.scenario = { ...sc, held: def.goals.map(() => 0) };
    sim.state.scenario.start = sim.tick;
    month(false);
    expect(sim.dispatch({ type: 'setClub', size: 'big' })).toMatchObject({ ok: false });
    sim.state.options.challenge = undefined;
    sim.state.scenario = null;
    sim.state.options.match = {} as never;
    month(false);
    expect(sim.dispatch({ type: 'setClub', size: 'big' })).toMatchObject({ ok: false });
    // The city kept after the match has its season with the next match day.
    sim.state.options.match = undefined;
    month(true);
  });
});

describe.skipIf(!lifeReady('festivals'))('backing the team', () => {
  it('needs a stadium, is a policy to a room, and taken back leaves nothing', () => {
    const { sim, stadium } = stadiumTown('season-f');
    const before = sim.hash();
    sim.state.civics.get(stadium)!.damage = 10;
    expect(sim.dispatch({ type: 'setClub', size: 'small' })).toMatchObject({ ok: false });
    sim.state.civics.get(stadium)!.damage = 0;
    expect(sim.dispatch({ type: 'setClub', size: 'small' })).toMatchObject({ ok: true });
    expect((sim.query({ type: 'festivals' }) as FestivalsReport).club).toBe('small');
    sim.dispatch({ type: 'setClub', size: 'none' });
    expect(sim.hash()).toBe(before);
    expect(
      roomRefusal({ perms: { 2: ['money'] }, host: 1, spendLimit: null }, 2, {
        type: 'setClub',
        size: 'big',
      }),
    ).toMatch(/back the team/);
  });

  it('is paid before the kick-off, makes the team better, and shares its gate and its mood', () => {
    const { sim } = stadiumTown('season-g');
    sim.dispatch({ type: 'setClub', size: 'big' });
    expect(cityRating(sim, 'big') - cityRating(sim, undefined)).toBe(LEAGUE.backing.big.strength);
    until(sim, () => sim.state.economy.month.clubBacking !== undefined);
    expect(sim.state.economy.month.clubBacking).toBe(-LEAGUE.backing.big.cost);
    expect(season(sim).match!.backed).toBe('big');
    until(sim, () => !!season(sim).match!.over);
    const m = season(sim).match!;
    expect(sim.state.economy.month.matchTakings).toBe(Math.round(m.crowd * LEAGUE.backing.big.gate));
    const by = m.home.length - m.away.length;
    const { cheer } = LEAGUE.backing.big;
    expect(matchCheer(sim)).toBe(by > 0 ? cheer.win : by < 0 ? cheer.loss : cheer.draw);
    sim.advance((LEAGUE.cheerHours + 1) * TICKS_PER_HOUR);
    expect(matchCheer(sim)).toBe(0);
  });

  it('a city that can’t pay plays without it, and is told', () => {
    const { sim } = stadiumTown('season-h');
    sim.dispatch({ type: 'setClub', size: 'big' });
    until(sim, () => !!sim.state.festivals?.season?.match);
    const events = until(sim, () => {
      if (sim.state.treasury !== 4_000) sim.spend(sim.state.treasury - 4_000, 'cheats');
      return !!season(sim).match?.over;
    });
    const off = events.find((e) => e.kind === 'festivalOff');
    expect(lifeNotice(off!)!.text).toBe(
      'The city couldn’t back its team today: there isn’t the money for it.',
    );
    expect(season(sim).match?.backed).toBeUndefined();
  });

  it('pays off over the years: a backed team wins more often', () => {
    const wins = (size: 'big' | 'none') => {
      let won = 0;
      const { sim } = stadiumTown('season-i');
      sim.dispatch({ type: 'setClub', size });
      const events: SimEvent[] = [];
      for (let m = 0; m < 24; m++) {
        sim.advance(TICKS_PER_MONTH);
        events.push(...sim.events.splice(0));
      }
      for (const e of events)
        if (e.kind === 'matchResult' && Number(e.info!.home) > Number(e.info!.away)) won++;
      return won;
    };
    expect(wins('big')).toBeGreaterThanOrEqual(wins('none'));
  });
});

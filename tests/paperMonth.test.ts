import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CityLife } from '../src/client/cityLife';
import { takeUpLog } from '../src/client/keptLog';
import { StreetNames } from '../src/client/names';
import { Paper, type Issue } from '../src/client/paper';
import { composeIssue } from '../src/client/paperDesk';
import { gatherNews, type Known, type MonthLog, type NewsItem } from '../src/client/paperNews';
import { ClientWorld } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import type { WeatherKind } from '../src/data/climate';
import type { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import type { SaveMeta } from '../src/sim/save';
import type { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR, dateOf } from '../src/sim/time';
import { roadsidePose, type Civic } from '../src/sim/world/civic';
import { openSave } from './lifeTown';

/** The newspaper of a page without the page: the month as it saw it, and what it would print of it. */
class Newsroom {
  readonly world: ClientWorld;
  readonly paper: Paper;
  readonly names: StreetNames;

  constructor(
    readonly sim: Sim,
    meta: SaveMeta | null = null,
  ) {
    this.world = new ClientWorld(structuredClone(sim.snapshot()));
    this.names = new StreetNames(this.world);
    const game = {
      world: this.world,
      names: this.names,
      city: { id: 'town' },
      panel: null,
      notify: () => {},
    };
    this.paper = new Paper(game as unknown as Game);
    this.paper.begin(meta);
  }

  get log(): MonthLog {
    return this.paper.logs[0]!;
  }

  /** The city's save, as a file: what the page puts in its head has been text. */
  saved(): SaveMeta {
    const meta: Parameters<CityLife['save']>[0] = {};
    this.paper.save(meta);
    return JSON.parse(JSON.stringify(meta)) as SaveMeta;
  }

  issue(month: number, before: Issue[] = []): Promise<Issue | undefined> {
    const known: Known = this.log.known;
    return composeIssue(
      {
        world: this.world,
        names: this.names,
        ask: (q) => Promise.resolve(this.sim.query(q) as never),
        seed: 5,
      },
      this.log,
      known,
      { month, tick: this.sim.tick, no: 7, before, people: [] },
    ).then((made) => made?.issue);
  }

  news(): NewsItem[] {
    const month = dateOf(this.sim.tick).totalMonths;
    const { world, names, log } = this;
    const about = { budget: null, people: [], festivals: null, water: null, stickers: [] };
    return gatherNews({
      log,
      known: log.known,
      world,
      names,
      month,
      tick: this.sim.tick,
      no: 7,
      before: null,
      ...about,
    });
  }

  kinds(): string[] {
    return this.news().map((n) => n.kind);
  }
}

/** An hour of the city to each page that has it open. */
function hour(sim: Sim, ...pages: Newsroom[]): void {
  sim.advance(TICKS_PER_HOUR);
  look(sim, ...pages);
}

function look(sim: Sim, ...pages: Newsroom[]): void {
  const diff = sim.collectFrame();
  for (const p of pages) {
    const own = structuredClone(diff);
    p.world.applyFrame(own);
    p.paper.frame(own);
  }
}

/** Play to the month's first hour. */
function toMonth(sim: Sim, ...pages: Newsroom[]): void {
  const k = dateOf(sim.tick).totalMonths;
  while (dateOf(sim.tick).totalMonths === k) hour(sim, ...pages);
}

describe('a city saved and opened again part way through a month', () => {
  it('has the paper it would have had', async () => {
    const sim = openSave('public/demo.citybloom');
    toMonth(sim);
    const page = new Newsroom(sim);
    const month = dateOf(sim.tick).totalMonths;
    for (let h = 0; h < 3; h++) hour(sim, page);
    const clinic = [...sim.state.civics.values()].find((c) => c.def === 'clinic' || c.def === 'primary')!;
    const at = { x: clinic.x, z: clinic.z };
    expect(sim.dispatch({ type: 'disaster', kind: 'earthquake', at }).ok).toBe(true);
    for (let h = 0; h < 14; h++) hour(sim, page);
    expect(page.kinds()).toContain('disaster');

    const again = new Newsroom(sim, page.saved());
    // (Whose stickers count from when is the page's own clock.)
    expect({ ...again.log, since: 0 }).toEqual({ ...page.log, since: 0 });
    while (dateOf(sim.tick).totalMonths === month) hour(sim, page, again);
    const issue = await page.issue(month);
    expect([issue!.lead, ...issue!.stories].map((s) => s.kind)).toContain('disaster');
    expect(await again.issue(month)).toEqual(issue);
  });

  it('begins afresh from a save of another month, of none, or of nonsense', () => {
    const sim = openSave('public/demo.citybloom');
    toMonth(sim);
    const page = new Newsroom(sim);
    hour(sim, page);
    const meta = page.saved();
    const fresh = () => ({ ...new Newsroom(sim).log, since: 0 });
    toMonth(sim);
    for (const m of [meta, null, {} as SaveMeta])
      expect({ ...new Newsroom(sim, m).log, since: 0 }).toEqual(fresh());

    // A save somebody has been at: what makes no sense goes, and the rest stays.
    const log = new Newsroom(sim).log;
    const now = sim.tick;
    const good = { kind: 'fire', id: 3, info: { x: 5 }, hour: 4, tick: now, sky: 'rain', at: { x: 1, z: 2 } };
    takeUpLog(log, {
      month: dateOf(now).totalMonths,
      start: { tick: now, population: 50, approval: 0.5, policies: ['busLanes', 7], deals: ['x', 2] },
      happened: [
        good,
        { ...good, tick: now + 1 },
        { ...good, sky: 'frogs' },
        { ...good, hour: 90 },
        null,
        'x',
      ],
      counts: [['demolished', 2], ['nonsense', 4], ['crime', -1], 'x'],
      last: [
        ['crime', { x: 1e300, z: 0 }],
        ['built', { x: 9, z: 9, extra: 1 }],
      ],
      sky: [
        ['rain', 1e12],
        ['frogs', 5],
      ],
      high: 'hot',
      low: 2,
      short: { power: { most: 3, ticks: 'x' }, water: null, sewage: { most: 4, ticks: 9 } },
      streets: [
        ['Mill Lane', { x: 1, z: 1 }],
        ['Far Lane', {}],
      ],
      razed: [4, 'x', 1.5],
      had: 'x',
      goals: { civic: 1, home: 'x', away: [3] },
      taxes: [1, 'x'],
    });
    expect(log.start).toEqual({
      tick: now,
      population: 50,
      approval: 0.5,
      policies: new Set(['busLanes']),
      deals: new Set([2]),
    });
    expect(log.happened).toEqual([good]);
    expect([...log.counts]).toEqual([['demolished', 2]]);
    expect([...log.last]).toEqual([['built', { x: 9, z: 9 }]]);
    expect([...log.sky]).toEqual([['rain', 1440]]);
    expect([log.high, log.low]).toEqual([-Infinity, Infinity]);
    expect(log.short.power).toEqual({ most: 0, ticks: 0 });
    expect(log.short.sewage).toEqual({ most: 4, ticks: 9 });
    expect([...log.streets.keys()]).toEqual(['Mill Lane']);
    expect([...log.razed]).toEqual([4]);
    expect(log.goals).toEqual({ civic: 1, home: [], away: [3] });
    expect(log.taxes).toBeNull();
  });
});

describe('what the player took back with Undo is no news', () => {
  let sim: Sim;
  let page: Newsroom;
  let clinic: Civic;
  beforeAll(() => {
    sim = openSave('public/demo.citybloom');
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    toMonth(sim);
    clinic = { ...[...sim.state.civics.values()].find((c) => c.def === 'clinic' || c.def === 'primary')! };
  });
  beforeEach(() => {
    page = new Newsroom(sim);
  });
  const act = (cmd: Command) => {
    const r = sim.dispatch(cmd);
    if (!r.ok) throw new Error(r.reason);
    look(sim, page);
    return r;
  };
  const undo = () => act({ type: 'undo' });
  /** The spots along the streets for one, further off than the next corner. */
  function* spots(def: string) {
    const { w, d } = CIVIC.get(def)!;
    for (const { id } of [...sim.state.net.segments.values()].filter((s) => sim.isSegmentConnected(s.id)))
      for (const side of [1, -1] as const) {
        const len = sim.net.curve(id).length;
        if (len < w + 12) continue;
        const pose = roadsidePose(sim.net, id, len / 2, side, d);
        if (Math.hypot(pose.x - clinic.x, pose.z - clinic.z) > 150) yield pose;
      }
  }
  const first = (def: string, cmd: (pose: ReturnType<typeof roadsidePose>) => Command) => {
    for (const pose of spots(def)) {
      const c = cmd(pose);
      if (sim.preview(c).ok) return act(c);
    }
    throw new Error(`no room for a ${def}`);
  };

  it('a building of the city’s bulldozed and put back has not closed', () => {
    const cmd: Command = { type: 'bulldoze', target: { kind: 'civic', id: clinic.id } };
    act(cmd);
    expect(page.kinds()).toContain('closing');
    undo();
    expect(page.world.civics.has(clinic.id)).toBe(true);
    expect(page.kinds()).not.toContain('closing');
  });

  it('homes cleared and put back are not gone, and one cleared twice over is one', () => {
    const homes = [...sim.state.buildings.values()].filter((b) => b.zone === 1).slice(0, 3);
    const clear = () =>
      homes.forEach(({ id }) => act({ type: 'bulldoze', target: { kind: 'building', id } }));
    clear();
    expect(page.kinds()).toContain('cleared');
    homes.forEach(undo);
    expect(homes.every((b) => page.world.buildings.has(b.id))).toBe(true);
    expect(page.kinds()).not.toContain('cleared');
    clear();
    expect(page.log.count('demolished')).toBe(3);
    expect(page.kinds()).toContain('cleared');
    homes.forEach(undo);
  });

  it('one moved and moved back is where it was, and those in its way are standing', () => {
    first(clinic.def, (pose) => ({ type: 'moveBuilding', id: clinic.id, ...pose }));
    expect(page.kinds()).toContain('moved');
    undo();
    expect(page.world.civics.get(clinic.id)).toMatchObject({ x: clinic.x, z: clinic.z });
    expect(page.kinds()).not.toContain('moved');
    expect(page.kinds()).not.toContain('cleared');
  });

  it('one placed, undone and placed again is one', () => {
    const place = (def: string) =>
      first(def, (pose) => ({ type: 'placeBuilding', def, ...pose })).created![0]!;
    const id = place('park_small');
    undo();
    expect(place('park_small')).toBe(id);
    place('plaza');
    place('clinic');
    const said = page.news().find((n) => n.kind === 'openings');
    expect(said?.facts.count).toBe('three');
  });
});

describe('what a paper says of itself and of the sky', () => {
  it('it has a new name once, however often the town shrinks and grows past it', async () => {
    const sim = openSave('public/demo.citybloom');
    const page = new Newsroom(sim);
    const month = dateOf(sim.tick).totalMonths;
    page.world.stats.population = 900;
    const small = (await page.issue(month))!;
    page.world.stats.population = 6_000;
    const kinds = (i?: Issue) => [i!.lead, ...i!.stories].map((s) => s.kind);
    const first = (await page.issue(month, [small]))!;
    expect(first.style).toBe('broadsheet');
    expect(kinds(first)).toContain('paper');
    const again = await page.issue(month, [small, first, small]);
    expect(again!.style).toBe('broadsheet');
    expect(kinds(again)).not.toContain('paper');
  });

  it('a wet month is one of mostly rain, as its weather box has it', () => {
    const page = new Newsroom(openSave('public/demo.citybloom'));
    const { sky } = page.log;
    const wet = (rain: number, other: WeatherKind) => {
      sky.clear();
      sky.set('rain', rain).set(other, 100 - rain);
      return page.news().some((n) => n.kind === 'weather' && n.tags?.includes('rain'));
    };
    expect(wet(42, 'clear')).toBe(false);
    expect(wet(48, 'cloudy')).toBe(false);
    expect(wet(52, 'storm')).toBe(false);
    expect(wet(60, 'clear')).toBe(true);
  });
});

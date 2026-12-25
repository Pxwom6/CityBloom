import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { StreetNames } from '../src/client/names';
import { Paper } from '../src/client/paper';
import { gatherNews, type MonthLog, type NewsItem } from '../src/client/paperNews';
import { ClientWorld } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import type { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR, dateOf } from '../src/sim/time';
import { roadsidePose, type Civic } from '../src/sim/world/civic';
import { openSave } from './lifeTown';

/** The newspaper of a page without the page: the month as it saw it, and what it would print of it. */
class Newsroom {
  readonly world: ClientWorld;
  readonly paper: Paper;
  readonly names: StreetNames;

  constructor(readonly sim: Sim) {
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
    this.paper.begin();
  }

  get log(): MonthLog {
    return this.paper.logs[0]!;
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

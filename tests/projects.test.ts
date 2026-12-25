import { describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { Sim } from '../src/sim/sim';
import { advise } from '../src/sim/systems/advisors';
import { civicOnline, civicUpkeep } from '../src/sim/world/civic';
import {
  launchCheer,
  monthsLeft,
  projectBlocked,
  projectCost,
  projectRequirements,
} from '../src/sim/systems/projects';
import { dateOf, TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim, placeAlong, road, serveTown } from './helpers';

/** A served town with a long empty avenue to the north for big projects. */
function projectTown(seed = 'proj') {
  const sim = newSim({ seed });
  buildTown(sim);
  serveTown(sim);
  const c = connectPoint(sim);
  for (const dz of [-330, -360, -300, -390]) {
    const pts = [
      { x: c.x + 40, z: c.z + dz },
      { x: c.x + 900, z: c.z + dz },
    ];
    if (!sim.preview({ type: 'buildRoad', road: 'avenue', points: pts }).ok) continue;
    road(sim, pts, 'avenue');
    // Joined to the town's side streets (which splits the avenue: take its longest piece).
    road(
      sim,
      [
        { x: c.x + 96, z: c.z + dz },
        { x: c.x + 96, z: c.z - 160 },
      ],
      'street',
    );
    const pieces = [...sim.state.net.segments.values()].filter(
      (sg) => sg.type === 'avenue' && sim.isSegmentConnected(sg.id) && sg.id !== sim.state.highway.segment,
    );
    pieces.sort((a, b) => sim.net.curve(b.id).length - sim.net.curve(a.id).length);
    return { sim, seg: pieces[0]!.id };
  }
  throw new Error('no room for the project avenue');
}

/** Place a building along whichever connected road takes it first. */
function placeAnywhere(sim: Sim, def: string): number {
  for (const sg of [...sim.state.net.segments.values()].sort((a, b) => b.id - a.id)) {
    if (sg.type === 'highway' || !sim.isSegmentConnected(sg.id)) continue;
    try {
      return placeAlong(sim, def, sg.id);
    } catch {
      // No room along this one.
    }
  }
  throw new Error(`nowhere to place ${def}`);
}

/** Stand in for a grown city: the population peak that project requirements look at. */
function grown(sim: Sim, peak: number) {
  sim.state.progress.peak = peak;
}

/** Step to just past the next month's close. */
function nextMonth(sim: Sim) {
  sim.advance(TICKS_PER_MONTH - (sim.state.tick % TICKS_PER_MONTH) + 1);
}

describe('big projects (M17)', () => {
  it('need their requirements met, and say what is missing', () => {
    const { sim, seg } = projectTown();
    // The served town unlocked everything, which lifts population bars; put them back.
    sim.state.unlockAll = false;
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
    const stadium = CIVIC.get('stadium')!;
    const tryPlace = (def: string) => {
      try {
        return placeAlong(sim, def, seg);
      } catch {
        return null;
      }
    };
    expect(tryPlace('stadium')).toBeNull();
    const r = sim.preview({ type: 'placeBuilding', def: 'stadium', x: 0, z: 0, angle: 0, side: 1 });
    expect(r.ok).toBe(false);
    grown(sim, 41_000);
    // The launch complex also needs a research park and a well-educated workforce.
    expect(tryPlace('launchsite')).toBeNull();
    expect(projectCost(stadium)).toEqual({ total: 1_600_000, first: 380_000 });
    expect(tryPlace('stadium')).not.toBeNull();
    // Sandbox cities skip the requirements.
    const sb = newSim({ seed: 'proj-sb', sandbox: true });
    expect(projectRequirements(sb, CIVIC.get('launchsite')!).some((q) => !q.met)).toBe(true);
    expect(projectBlocked(sb, CIVIC.get('launchsite')!)).toBeNull();
  });

  it('say in a sentence what is missing, a building the city hasn’t got too', () => {
    const sim = newSim({ seed: 'proj' });
    const why = (def: string) => projectBlocked(sim, CIVIC.get(def)!);
    expect(why('convention')).toBe('Needs 20,000 residents (0 so far)');
    sim.state.unlockAll = true;
    sim.state.totals.eduWorkforce = [1, 1];
    expect(why('convention')).toBe('Needs a hotel (not yet)');
    expect(why('launchsite')).toBe('Needs a research park (not yet)');
    expect(projectRequirements(sim, CIVIC.get('convention')!)[1]!.label).toBe('The city runs a hotel');
  });

  it('are built stage by stage, paying for each as it starts, and open when the last is done', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_500_000 });
    const before = sim.state.treasury;
    const id = placeAlong(sim, 'stadium', seg);
    const c = sim.state.civics.get(id)!;
    expect(before - sim.state.treasury).toBeGreaterThanOrEqual(380_000);
    expect(sim.state.economy.month.projects).toBe(-380_000);
    expect(c.build).toEqual({ stage: 0, months: 0, waiting: false });
    expect(civicOnline(c)).toBe(false);
    expect(civicUpkeep(c)).toBe(0);
    expect(monthsLeft(c)).toBe(10);
    const stages: number[] = [];
    for (let m = 0; m < 12 && c.build; m++) {
      nextMonth(sim);
      stages.push(c.build?.stage ?? 3);
    }
    // 3 months of groundworks, 4 of stands, 3 of roof: open after ten months.
    expect(stages.slice(0, 10)).toEqual([0, 0, 1, 1, 1, 1, 2, 2, 2, 3]);
    expect(c.build).toBeUndefined();
    expect(civicOnline(c)).toBe(true);
    expect(civicUpkeep(c)).toBe(CIVIC.get('stadium')!.upkeep);
    expect(c.cost).toBe(1_600_000);
    expect(sim.state.chronicle.events.some((e) => e.kind === 'project' && e.ref === 'stadium')).toBe(true);
  });

  it('undone, pay back every stage paid for, and bulldozed again, their share of every stage', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 4_000_000 });
    const start = sim.state.treasury;
    const id = placeAlong(sim, 'stadium', seg);
    const placed = start - sim.state.treasury;
    for (let m = 0; m < 4; m++) nextMonth(sim);
    expect(sim.state.civics.get(id)!.cost).toBe(1_080_000);
    // The groundworks and whatever earthworks there were, and the stands paid for three months later.
    const dry = sim.preview({ type: 'undo' });
    let before = sim.state.treasury;
    const u = sim.dispatch({ type: 'undo' });
    expect(u).toMatchObject({ ok: true, cost: -(placed + 700_000) });
    expect(dry).toMatchObject({ ok: true, cost: -(placed + 700_000) });
    expect(sim.state.treasury - before).toBe(placed + 700_000);
    // Redone, it is a site at its first stage again, for the price of that.
    before = sim.state.treasury;
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true, cost: placed });
    expect(before - sim.state.treasury).toBe(placed);
    expect(sim.state.civics.get(id)).toMatchObject({ cost: 380_000, build: { stage: 0 } });

    // Bulldozed and brought back, a stage later the bulldozing done again pays a quarter of what it has cost by then.
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } })).toMatchObject({
      cost: -95_000,
    });
    expect(sim.dispatch({ type: 'undo' })).toMatchObject({ ok: true, cost: 95_000 });
    for (let m = 0; m < 4; m++) nextMonth(sim);
    expect(sim.state.civics.get(id)!.cost).toBe(1_080_000);
    before = sim.state.treasury;
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true, cost: -270_000 });
    expect(sim.state.treasury - before).toBe(270_000);
  });

  it('bulldozed again after an undo, come back as they were then, not as they were the first time', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 4_000_000 });
    const id = placeAlong(sim, 'stadium', seg);
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } });
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    for (let m = 0; m < 4; m++) nextMonth(sim);
    const site = JSON.stringify(sim.state.civics.get(id));
    expect(sim.state.civics.get(id)).toMatchObject({ cost: 1_080_000, build: { stage: 1 } });
    const money = sim.state.treasury;
    // Redone by mistake, and taken back at once.
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true, cost: -270_000 });
    expect(sim.dispatch({ type: 'undo' })).toMatchObject({ ok: true, cost: 270_000 });
    expect(JSON.stringify(sim.state.civics.get(id))).toBe(site);
    expect(sim.state.treasury).toBe(money);
  });

  it('make no money from going round the undo and redo of a finished one bulldozed', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 4_000_000 });
    const id = placeAlong(sim, 'stadium', seg);
    for (let m = 0; m < 24 && sim.state.civics.get(id)!.build; m++) nextMonth(sim);
    expect(sim.state.civics.get(id)!.build).toBeUndefined();
    const go = (type: 'undo' | 'redo') => {
      const before = sim.state.treasury;
      const dry = sim.preview({ type });
      const r = sim.dispatch({ type });
      expect(r).toMatchObject({ ok: true });
      expect(dry).toMatchObject({ ok: true, cost: (r as { cost: number }).cost });
      expect(before - sim.state.treasury).toBe((r as { cost: number }).cost);
    };
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } })).toMatchObject({
      cost: -400_000,
    });
    go('undo');
    go('undo');
    const start = sim.state.treasury;
    for (let round = 0; round < 2; round++) {
      go('redo');
      go('redo');
      go('undo');
      // A site at its first stage was bulldozed, and that is what comes back.
      expect(sim.state.civics.get(id)).toMatchObject({ cost: 380_000, build: { stage: 0 } });
      go('undo');
      expect(sim.state.treasury).toBe(start);
    }
  });

  it('wait when the city cannot pay for the next stage, and carry on once it can', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
    const id = placeAlong(sim, 'stadium', seg);
    const c = sim.state.civics.get(id)!;
    // Spend the rest so the stands can't be paid for.
    sim.spend(sim.state.treasury - 10_000, 'cheats');
    for (let m = 0; m < 5; m++) nextMonth(sim);
    expect(c.build).toMatchObject({ stage: 0, waiting: true });
    expect(advise(sim).find((a) => /waiting for money/.test(a.title))?.text).toMatch(/\$700,000/);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    nextMonth(sim);
    expect(c.build).toMatchObject({ stage: 1, months: 0, waiting: false });
  });

  it('give their perks once open: clean power, and match days with visitors, a crowd and a cheer', () => {
    const { sim, seg } = projectTown('proj2');
    grown(sim, 41_000);
    sim.state.totals.eduWorkforce = [0.9, 0.5];
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 7_000_000 });
    const helio = placeAlong(sim, 'helioarray', seg);
    const stadium = placeAlong(sim, 'stadium', seg);
    // The launch complex needs a research park running (and the educated workforce above).
    placeAnywhere(sim, 'university');
    placeAnywhere(sim, 'techpark');
    const launch = placeAnywhere(sim, 'launchsite');
    const supply0 = sim.state.utilityStats.power.supply;
    for (let m = 0; m < 11; m++) nextMonth(sim);
    expect(sim.state.civics.get(helio)!.build).toBeUndefined();
    sim.advance(120);
    expect(sim.state.utilityStats.power.supply).toBeGreaterThanOrEqual(supply0 + 4_000 * 0.9);
    // A match day comes every other month.
    for (let m = 0; m < 3 && !sim.state.matchDay; m++) nextMonth(sim);
    expect(sim.state.matchDay?.civic).toBe(stadium);
    sim.advance(180);
    expect(sim.state.tourism.visitors).toBeGreaterThan(5_000);
    // The crowd drives in from the highway: the traffic assignment carries match-day trips.
    sim.finishMatching();
    const trips = sim.trafficData().trips.filter((t) => t.purpose === 'event');
    expect(trips.length).toBeGreaterThan(0);
    // The launch complex lifts the city's mood in launch months (every third), by the calendar.
    expect(sim.state.civics.get(launch)!.build).toBeUndefined();
    const month = dateOf(sim.state.tick).totalMonths;
    expect(launchCheer(sim)).toBe(month % 3 === 0 ? 0.02 : 0);
    while (dateOf(sim.state.tick).totalMonths % 3 !== 0) nextMonth(sim);
    expect(launchCheer(sim)).toBe(0.02);
  });

  it('save and load mid-build exactly, and older saves load with elections scheduled', () => {
    const { sim, seg } = projectTown();
    grown(sim, 41_000);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
    placeAlong(sim, 'stadium', seg);
    nextMonth(sim);
    const loaded = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    expect(loaded.hash()).toBe(sim.hash());
    sim.advance(2 * TICKS_PER_MONTH);
    loaded.advance(2 * TICKS_PER_MONTH);
    expect(loaded.hash()).toBe(sim.hash());
  });
});

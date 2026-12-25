import { describe, expect, it } from 'vitest';
import { challengeFor, challengeOptions } from '../src/data/challenges';
import { SCENARIO } from '../src/data/scenarios';
import { Sim } from '../src/sim/sim';
import { simDesync } from '../src/sim/sync';
import { fieldAt } from '../src/sim/systems/pollution';
import { goalValue } from '../src/sim/systems/scenario';
import { route } from '../src/sim/systems/vehicles';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { openScenario } from './scenarios/harness';
import { openSave } from './lifeTown';
import { buildTown, connectPoint, newSim, placeAlong, road } from './helpers';

/**
 * Two copies of a city that must stay the same: one opened from a save beside the one it was made of, and one
 * whose page draws it and asks it questions beside one that nobody looks at. (Found by saving at random ticks.)
 */
const copyOf = (sim: Sim): Sim => {
  const copy = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
  copy.testMode = sim.testMode;
  return copy;
};
const until = (sim: Sim, minute: number) => {
  while (sim.tick % TICKS_PER_HOUR !== minute) sim.step();
};

describe('growing back after a disaster', () => {
  /** A town whose tornado has flattened `gone` buildings and blows out half way through an hour. */
  const struck = (sim: Sim, gone: number) => {
    until(sim, 5);
    const r = sim.dispatch({ type: 'disaster', kind: 'tornado', at: { x: 1900, z: 1900 } });
    expect(r.ok).toBe(true);
    const d = sim.state.disasters[0]!;
    d.end = sim.tick + 12;
    d.destroyed = gone;
  };

  it('counts from the peak there was, whether a page took the notices away or not', () => {
    const seen = openSave('Saves/Ashton.citybloom');
    struck(seen, 12);
    const unseen = copyOf(seen);
    const few = copyOf(seen);
    few.state.disasters[0]!.destroyed = 9;
    for (let i = 0; i < 2 * TICKS_PER_HOUR; i++) {
      seen.step();
      seen.collectFrame();
      unseen.step();
      few.step();
    }
    expect(seen.state.disasters).toHaveLength(0);
    expect(seen.state.progress.recoverTo).toBe(seen.state.progress.peak);
    expect(simDesync(seen, unseen).text).toBe('The cities agree');
    expect(few.state.progress.recoverTo).toBe(0);
    // And it stays where it was as the city grows past it, which is the achievement.
    const target = seen.state.progress.recoverTo;
    expect(seen.state.progress.achievements.comeback).toBeUndefined();
    for (const sim of [seen, unseen]) {
      const homes = [...sim.state.buildings.values()].filter((b) => b.pop > 0 && b.zone === 1);
      for (const b of homes) b.pop = b.cap = b.cap + 10;
      sim.advance(TICKS_PER_HOUR);
      expect(sim.state.totals.population).toBeGreaterThan(target);
      expect(sim.state.progress.recoverTo).toBe(target);
      expect(sim.state.progress.achievements.comeback).toBeDefined();
    }
    expect(simDesync(seen, unseen).text).toBe('The cities agree');
  });

  it('in a challenge from before City Life is counted as its replays always have, drawn or not', () => {
    const def = challengeFor(54);
    expect(def.disaster).toBeDefined();
    const make = () => {
      const sim = Sim.create(challengeOptions(def, 'Challenge town'));
      sim.state.progress.peak = 900;
      struck(sim, 12);
      return sim;
    };
    const seen = make();
    const unseen = make();
    for (const peak of [900, 1000, 1100]) {
      for (const sim of [seen, unseen]) sim.state.progress.peak = peak;
      for (let i = 0; i < TICKS_PER_HOUR; i++) {
        seen.step();
        seen.collectFrame();
        unseen.step();
      }
      expect(unseen.state.progress.recoverTo).toBe(peak);
    }
    expect(seen.runHash()).toBe(unseen.runHash());
  });
});

describe('what is worked out and kept', () => {
  it('homes hear what an airport makes now, with the noise map open or shut', () => {
    const sim = newSim({ seed: 'region', disasters: false });
    buildTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 3_000_000 });
    const c = connectPoint(sim);
    let airport = -1;
    for (const dz of [-420, -480, -540, -360]) {
      const points = [
        { x: c.x + 40, z: c.z + dz },
        { x: c.x + 800, z: c.z + dz },
      ];
      if (!sim.preview({ type: 'buildRoad', road: 'avenue', points }).ok) continue;
      airport = placeAlong(sim, 'airport', road(sim, points, 'avenue').created![0]!);
      break;
    }
    sim.advance(TICKS_PER_MONTH);
    // Early in the three hours the noise map is kept for, once homes have been asked.
    while (sim.tick % (3 * TICKS_PER_HOUR) !== 45) sim.step();
    const at = sim.state.civics.get(airport)!;
    expect(fieldAt(sim.loudness(), at.x, at.z)).toBeGreaterThan(0.5);
    // (The page has the noise map open in this one.)
    sim.query({ type: 'overlay', map: 'noise' });
    // A disaster shuts it for a day.
    at.damage = 24;
    sim.civicStatusChanged(airport);
    const copy = copyOf(sim);
    expect(fieldAt(sim.loudness(), at.x, at.z)).toBe(0);
    sim.advance(3 * TICKS_PER_HOUR);
    copy.advance(3 * TICKS_PER_HOUR);
    expect(simDesync(sim, copy).text).toBe('The cities agree');
  });

  it('a fire engine’s way takes a road as it is now, not as it was when the hour began', () => {
    const sim = openSave('Saves/Ashton.citybloom');
    until(sim, 40);
    const before = sim.congestedCosts();
    expect(sim.congestedCosts()).toBe(before);
    // Snow ploughed off one road, a jam moved to another, a road closed: each is new to it.
    const segs = [...sim.state.net.segments.values()].filter((s) => s.type === 'street');
    segs[0]!.snow = 1;
    sim.roadSnowChanged(segs[0]!.id);
    const snowed = sim.congestedCosts();
    expect([...snowed]).not.toEqual([...before]);
    sim.state.traffic.set(segs[1]!.id, 60_000);
    sim.trafficChanged();
    expect([...sim.congestedCosts()]).not.toEqual([...snowed]);
    expect([...sim.congestedCosts()]).toEqual([...copyOf(sim).congestedCosts()]);
    // The same number of roads and junctions, one of them quicker.
    const wider = segs.find((s) => sim.preview({ type: 'upgradeRoad', seg: s.id, road: 'dirt' }).ok)!;
    expect(sim.dispatch({ type: 'upgradeRoad', seg: wider.id, road: 'dirt' }).ok).toBe(true);
    const copy = copyOf(sim);
    expect([...sim.congestedCosts()]).toEqual([...copy.congestedCosts()]);
    const ends = [segs[2]!, segs[segs.length - 1]!].map((s) => ({ seg: s.id, s: 5 }));
    expect(route(sim, ends[0]!, ends[1]!)).toEqual(route(copy, ends[0]!, ends[1]!));
  });

  it('a city that was saved and the one opened from it hear the same and drive the same, at any minute', () => {
    const sim = openSave('Saves/Ashton.citybloom');
    // On its edge, a stretch of motorway: loud with traffic, and cracked and mended on the way.
    const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street');
    const loud = streets[Math.floor(streets.length / 2)]!;
    loud.type = 'motorway';
    sim.markNetworkChanged();
    for (const [k, minute] of [2, 17, 29, 31, 32, 34, 45, 59].entries()) {
      until(sim, minute);
      // Both have been asked for in this hour before the city is saved, and something changes in between.
      sim.loudness();
      sim.congestedCosts();
      if (k % 3 === 0) sim.state.traffic.set(loud.id, 20_000 + k * 5_000);
      if (k % 3 === 0) sim.trafficChanged();
      if (k % 3 === 1) sim.state.roadDamage.set(streets[k]!.id, 1 + k);
      if (k % 3 === 1) sim.roadsBlockedChanged();
      const copy = copyOf(sim);
      for (let i = 0; i < 20; i++) {
        expect(sim.loudness()).toEqual(copy.loudness());
        expect(sim.congestedCosts()).toEqual(copy.congestedCosts());
        sim.step();
        copy.step();
      }
      expect(simDesync(sim, copy).text).toBe('The cities agree');
    }
  });

  it('what went by sea still counts in a city opened just before the month closes', () => {
    const goal = SCENARIO.get('harbour')!.goals.find((g) => g.measure === 'shipped')!;
    const sim = openScenario('harbour');
    const shore = [...sim.state.net.segments.values()]
      .filter((s) => s.type === 'street')
      .sort((a, b) => sim.net.curve(b.id).pointAt(0).x - sim.net.curve(a.id).pointAt(0).x);
    const port = shore.slice(0, 6).reduce<number | null>((had, s) => {
      if (had !== null) return had;
      try {
        return placeAlong(sim, 'seaport', s.id);
      } catch {
        return null;
      }
    }, null);
    expect(port).not.toBeNull();
    sim.advance(TICKS_PER_MONTH);
    const held = () => sim.state.scenario!.held[1]!;
    const was = held();
    while (held() === was) sim.advance(TICKS_PER_MONTH);
    // On to half an hour before the next close: no round of traffic comes between.
    const close = sim.tick + TICKS_PER_MONTH - (sim.tick % TICKS_PER_MONTH);
    sim.advance(close - 30 - sim.tick);
    const copy = copyOf(sim);
    expect(goalValue(sim, goal)).toBeGreaterThanOrEqual(goal.min!);
    expect(goalValue(copy, goal)).toBe(goalValue(sim, goal));
    sim.advance(TICKS_PER_MONTH);
    copy.advance(TICKS_PER_MONTH);
    expect(simDesync(sim, copy).text).toBe('The cities agree');
  });

  it('people on the trams count towards a goal whichever depot the trams would leave from now', () => {
    const goal = { measure: 'riders', min: 600, label: '' } as const;
    const sim = newSim();
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    const c = connectPoint(sim);
    const at = (x: number, z = 0) => ({ x: c.x + x, z: c.z + z });
    road(sim, [at(0), at(600)], 'avenue');
    for (const x of [200, 400]) road(sim, [at(x), at(x, -100)]);
    const seg = (x: number) => sim.net.nearestSegment(at(x), 3)!.seg;
    for (const g of [...sim.state.net.segments.values()].filter((g) => g.type === 'avenue'))
      sim.dispatch({ type: 'setTram', seg: g.id, on: true });
    const west = placeAlong(sim, 'tramdepot', seg(100));
    const east = placeAlong(sim, 'tramdepot', seg(500));
    // One stop by each depot, and one half way between them.
    const mid = (sim.state.civics.get(west)!.x + sim.state.civics.get(east)!.x) / 2 - c.x;
    for (const x of [60, mid + 1, 560])
      expect(sim.dispatch({ type: 'placeStop', ...at(x), tram: true }).ok).toBe(true);
    const depots = (city: Sim) => city.lines().map((l) => l.depot);
    // The last round of traffic had them all leave from one end of town.
    expect(depots(sim)).toHaveLength(1);
    const from = depots(sim)[0]!;
    sim.state.transit.riders = new Map([[from, 700]]);
    // Then it snows there, and a player joins.
    const snowy = seg(from === west ? 100 : 500);
    sim.state.net.segments.get(snowy)!.snow = 1;
    sim.roadSnowChanged(snowy);
    const copy = copyOf(sim);
    expect(depots(copy)).toEqual([from === west ? east : west]);
    expect(goalValue(sim, goal)).toBe(700);
    expect(goalValue(copy, goal)).toBe(700);
  });
});

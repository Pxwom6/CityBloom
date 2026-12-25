import { describe, expect, it, vi } from 'vitest';
import { Sim } from '../src/sim/sim';
import { BState } from '../src/sim/world/buildings';
import { HOURLY_AT, MATCH_SLICES, TICKS_PER_HOUR, TICKS_PER_MONTH, ticksUntilHour } from '../src/sim/time';
import { segVC, shownRoute } from '../src/sim/systems/traffic';
import { MatchRound } from '../src/sim/systems/commute';
import { segSpeed } from '../src/sim/systems/vehicles';
import { ROAD_TYPES } from '../src/data/roads';
import { buildTown, connectPoint, newSim, placeAlong, road, serveTown } from './helpers';
import { TRANSIT } from '../src/data/balance';
import { openSave } from './lifeTown';
import { twoDistricts } from './trafficTown';

function avgCommute(sim: Sim): number {
  let n = 0;
  let t = 0;
  for (const b of sim.state.buildings.values()) {
    if (b.state !== BState.Active || b.employed <= 0) continue;
    n += b.employed;
    t += b.commute * b.employed;
  }
  return n ? t / n : 0;
}

function totalVolume(sim: Sim): number {
  let v = 0;
  for (const x of sim.state.traffic.values()) v += x;
  return v;
}

/** Advance to the next time the clock reads `hour`:00. */
function advanceToHour(sim: Sim, hour: number): void {
  sim.advance(ticksUntilHour(sim.state.tick, hour));
}

describe('traffic', () => {
  it('grows with the city and loads the roads people actually use', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const early = totalVolume(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    const later = totalVolume(sim);
    expect(early).toBeGreaterThan(0);
    expect(later).toBeGreaterThan(early * 1.8);
    // Every loaded segment exists; the busiest ones are town roads, not the empty highway spur.
    for (const id of sim.state.traffic.keys()) expect(sim.state.net.segments.has(id)).toBe(true);
    const busiest = [...sim.state.traffic].sort((a, b) => b[1] - a[1])[0]!;
    expect(['avenue', 'street']).toContain(sim.state.net.segments.get(busiest[0])!.type);
  });

  it('a narrow link between homes and jobs jams at rush hour, and a bypass relieves it', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'dirt');
    sim.advance(TICKS_PER_MONTH * 5);
    const jam = segVC(sim, t.link, 1);
    const before = avgCommute(sim);
    expect(jam).toBeGreaterThan(1.5);
    expect(before).toBeGreaterThan(5 * 60);
    t.bypass();
    sim.advance(TICKS_PER_MONTH * 2);
    expect(segVC(sim, t.link, 1)).toBeLessThan(jam * 0.7);
    expect(avgCommute(sim)).toBeLessThan(before * 0.6);
  });

  it('congestion peaks at rush hour and service vehicles are slowed by it', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'dirt');
    sim.advance(TICKS_PER_MONTH * 5);
    const free = ROAD_TYPES.dirt.speed / 3.6;
    advanceToHour(sim, 8);
    const rush = segSpeed(sim, t.link);
    advanceToHour(sim, 3);
    const night = segSpeed(sim, t.link);
    expect(rush).toBeLessThan(free * 0.5);
    expect(night).toBeGreaterThan(free * 0.9);
  });

  it('freight runs from industry to shops and out to the highway', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 3);
    expect(sim.state.traffic.get(sim.state.highway.segment) ?? 0).toBeGreaterThan(0);
    const kinds = new Set(sim.tripSamples.map((s) => s.purpose));
    expect(kinds.has('work')).toBe(true);
    expect(kinds.has('shop')).toBe(true);
    expect(kinds.has('freight') || kinds.has('export') || kinds.has('import')).toBe(true);
  });

  it('visible trips follow connected roads from one building to another', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    expect(sim.tripSamples.length).toBeGreaterThan(20);
    const at = (seg: number, s: number) => sim.net.curve(seg).pointAt(s);
    for (const trip of sim.tripSamples) {
      expect(trip.legs.length).toBeGreaterThan(0);
      for (let i = 1; i < trip.legs.length; i++) {
        const a = trip.legs[i - 1]!;
        const b = trip.legs[i]!;
        const pa = at(a.seg, a.s1);
        const pb = at(b.seg, b.s0);
        expect(Math.hypot(pa.x - pb.x, pa.z - pb.z)).toBeLessThan(1);
      }
      if (trip.purpose === 'work' || trip.purpose === 'shop') {
        const from = sim.state.buildings.get(trip.from)!;
        const acc = sim.buildingAccess(from)!;
        expect(trip.legs[0]!.seg).toBe(acc.seg);
        expect(trip.legs[0]!.s0).toBeCloseTo(acc.s, 3);
      }
    }
  });

  it('upgrading a street keeps what is built along it, costs the difference and can be undone', () => {
    const sim = newSim();
    const town = buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    // The side street piece with the most buildings along it.
    const onSeg = (id: number) => {
      const seg = sim.state.net.segments.get(id)!;
      const out = new Set<number>();
      for (const bid of [seg.left, seg.right]) {
        const bl = bid ? sim.state.net.blocks.get(bid) : undefined;
        if (bl) for (const x of bl.bld) if (x) out.add(x);
      }
      return [...out];
    };
    const segId = [...town.streets]
      .filter((id) => sim.state.net.segments.has(id))
      .sort((a, b) => onSeg(b).length - onSeg(a).length)[0]!;
    const before = onSeg(segId);
    expect(before.length).toBeGreaterThan(4);
    const curve = sim.net.curve(segId);
    const dist = (id: number) => {
      const b = sim.state.buildings.get(id)!;
      return curve.project({ x: b.x, z: b.z }).d;
    };
    const d0 = new Map(before.map((id) => [id, dist(id)]));
    const t0 = sim.state.treasury;
    const preview = sim.preview({ type: 'upgradeRoad', seg: segId, road: 'avenue' });
    expect(preview.ok).toBe(true);
    const r = sim.dispatch({ type: 'upgradeRoad', seg: segId, road: 'avenue' });
    expect(r.ok).toBe(true);
    // The difference in road price, plus earthworks to widen its formation (M13).
    const earth = (r.info as { earth: { cost: number } | null }).earth?.cost ?? 0;
    const expected =
      Math.round(curve.length * (ROAD_TYPES.avenue.costPerMetre - ROAD_TYPES.street.costPerMetre)) + earth;
    expect(t0 - sim.state.treasury).toBe(expected);
    expect(sim.state.net.segments.get(segId)!.type).toBe('avenue');
    const kept = before.filter((id) => sim.state.buildings.has(id));
    expect(kept.length).toBeGreaterThanOrEqual(Math.ceil(before.length * 0.6));
    for (const id of kept) expect(dist(id)).toBeGreaterThan(d0.get(id)! + 3);
    // Same type again is refused; undo restores the street and refunds.
    expect(sim.dispatch({ type: 'upgradeRoad', seg: segId, road: 'avenue' }).ok).toBe(false);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.net.segments.get(segId)!.type).toBe('street');
    expect(sim.state.treasury).toBe(t0);
  });

  it('upgrading the bottleneck relieves the jam', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'dirt');
    sim.advance(TICKS_PER_MONTH * 5);
    const jam = segVC(sim, t.link, 1);
    const before = avgCommute(sim);
    expect(sim.dispatch({ type: 'upgradeRoad', seg: t.link, road: 'avenue' }).ok).toBe(true);
    sim.advance(TICKS_PER_MONTH * 2);
    expect(segVC(sim, t.link, 1)).toBeLessThan(jam * 0.4);
    expect(avgCommute(sim)).toBeLessThan(before * 0.6);
  });

  it('a bus line takes cars off a jammed link and cuts commutes', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'dirt');
    // Commutes wobble by ±2 % from one sample to the next, so compare averages over a while.
    const meanCommute = (months: number) => {
      let sum = 0;
      for (let k = 0; k < 8; k++) {
        sim.advance((TICKS_PER_MONTH * months) / 8);
        sum += avgCommute(sim);
      }
      return sum / 8;
    };
    sim.advance(TICKS_PER_MONTH * 4);
    const before = meanCommute(1);
    const jam = segVC(sim, t.link, 1);
    expect(sim.lines().length).toBe(0);
    expect(t.buses().length).toBeGreaterThanOrEqual(6);
    sim.advance(TICKS_PER_MONTH);
    const after = meanCommute(2);
    const lines = sim.lines();
    expect(lines.length).toBe(1);
    const riders = sim.state.transit.riders.get(lines[0]!.depot) ?? 0;
    expect(riders).toBeGreaterThan(500);
    // Mostly by taking cars off the jammed link; door-to-door, riders also walk and wait.
    expect(segVC(sim, t.link, 1)).toBeLessThan(jam * 0.85);
    expect(after).toBeLessThan(before * 0.985);
  });

  it('bus stops snap to roads, cost money, can be undone, and follow their road', () => {
    const sim = newSim();
    buildTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = { x: 24, z: sim.state.net.nodes.get(sim.state.highway.connect)!.z };
    expect(sim.dispatch({ type: 'placeStop', x: c.x + 150, z: c.z - 60 }).ok).toBe(false); // mid-block
    const t0 = sim.state.treasury;
    const r = sim.dispatch({ type: 'placeStop', x: c.x + 150, z: c.z + 6 });
    if (!r.ok) throw new Error(r.reason);
    const id = r.created![0]!;
    expect(t0 - sim.state.treasury).toBe(TRANSIT.stopCost);
    const stop = sim.state.transit.stops.get(id)!;
    expect(sim.net.curve(stop.seg).project({ x: stop.x, z: stop.z }).d).toBeLessThan(0.5);
    expect(sim.dispatch({ type: 'placeStop', x: c.x + 160, z: c.z + 6 }).ok).toBe(false); // too close
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.transit.stops.has(id)).toBe(false);
    expect(sim.state.treasury).toBe(t0);
    // A stop on a road that gets split moves to the piece it stands on; bulldozed roads take it.
    const r2 = sim.dispatch({ type: 'placeStop', x: c.x + 150, z: c.z + 6 });
    if (!r2.ok) throw new Error(r2.reason);
    const id2 = r2.created![0]!;
    const segBefore = sim.state.transit.stops.get(id2)!.seg;
    road(sim, [
      { x: c.x + 170, z: c.z - 60 },
      { x: c.x + 170, z: c.z + 60 },
    ]);
    const moved = sim.state.transit.stops.get(id2)!;
    expect(sim.state.net.segments.has(moved.seg)).toBe(true);
    expect(moved.seg === segBefore || !sim.state.net.segments.has(segBefore)).toBe(true);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: moved.seg } }).ok).toBe(true);
    expect(sim.state.transit.stops.has(id2)).toBe(false);
  });

  it('a street joined to a jammed road doesn’t cure the jam, nor does taking it back', () => {
    const sim = openSave('public/scenarios/gridlock.citybloom');
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const cars = (id: number) => sim.state.traffic.get(id) ?? 0;
    const roads = () => new Set(sim.state.net.segments.keys());
    const busy = [...sim.state.net.segments.values()]
      .filter((s) => s.id !== sim.state.highway.segment && sim.net.curve(s.id).length > 60)
      .sort((a, b) => cars(b.id) - cars(a.id));
    /** A street built off the middle of a road, and the two halves it leaves. */
    const cut = (id: number): number[] => {
      const was = roads();
      const { type, name } = sim.state.net.segments.get(id)!;
      const c = sim.net.curve(id);
      const p = c.pointAt(c.length / 2);
      const t = c.tangentAt(c.length / 2);
      for (const side of [45, -45]) {
        const to = { x: p.x - t.z * side, z: p.z + t.x * side };
        if (!sim.dispatch({ type: 'buildRoad', road: 'street', points: [p, to] }).ok) continue;
        const made = [...sim.state.net.segments.values()].filter((s) => !was.has(s.id));
        return made.filter((s) => s.type === type && s.name === name).map((s) => s.id);
      }
      return [];
    };
    let halves: number[] = [];
    const then = new Map(sim.state.traffic);
    const jam = busy.find((s) => (halves = cut(s.id)).length === 2)!;
    const before = then.get(jam.id)!;
    expect(before).toBeGreaterThan(1000);
    expect(halves.map(cars)).toEqual([before, before]);
    expect(sim.state.traffic.has(jam.id)).toBe(false);
    expect(sim.collectFrame().traffic, 'the page hears of it').toBeDefined();
    sim.advance(6 * TICKS_PER_HOUR);
    for (const id of halves) expect(cars(id)).toBeGreaterThan(before * 0.8);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(cars(jam.id)).toBe(before);
    expect(sim.collectFrame().traffic).toBeDefined();
    for (const id of halves) expect(sim.state.traffic.has(id)).toBe(false);
  }, 60_000);

  it('saves keep the traffic exactly', () => {
    const sim = Sim.create({ seed: 'citybloom', preset: 'river' });
    sim.testMode = true;
    const town = buildTown(sim);
    serveTown(sim);
    placeAlong(sim, 'busdepot', town.avenue[town.avenue.length - 1]!);
    const hz = sim.state.net.nodes.get(sim.state.highway.connect)!.z;
    for (const x of [120, 300, 440]) sim.dispatch({ type: 'placeStop', x, z: hz + 6 });
    expect(sim.state.transit.stops.size).toBe(3);
    sim.advance(TICKS_PER_MONTH + 331);
    expect(sim.lines().length).toBe(1);
    const loaded = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    expect(loaded.hash()).toBe(sim.hash());
    sim.advance(TICKS_PER_HOUR * 7);
    loaded.advance(TICKS_PER_HOUR * 7);
    expect(loaded.hash()).toBe(sim.hash());
  });
});

/**
 * Everybody is matched to work and shops over four ticks, on the roads as they were at the first of them. A
 * street built between two of those ticks splits the ones it meets, and a trip looked up on a street that had
 * gone threw: a test's `advance` never answered, and a player's city could not be saved for a month or more.
 */
describe('streets that change while people are being matched to work', () => {
  /** The first tick of the matching hour, and on to `slice` slices of it. */
  const into = (sim: Sim, slice: number) => {
    while (sim.tick % (2 * TICKS_PER_HOUR) !== HOURLY_AT.matcher + slice - 1) sim.step();
  };
  const nodeAt = (sim: Sim, x: number, z: number) =>
    [...sim.state.net.nodes.values()].find((n) => Math.hypot(n.x - x, n.z - z) < 1)!.id;
  const busiest = (sim: Sim) => {
    const v = (id: number) => sim.state.traffic.get(id) ?? 0;
    return [...sim.state.net.segments.values()]
      .filter((s) => s.id !== sim.state.highway.segment)
      .sort((a, b) => v(b.id) - v(a.id));
  };
  const split = (sim: Sim) => {
    let n = 0;
    for (const s of busiest(sim).slice(0, 30)) {
      const c = sim.net.curve(s.id);
      const [p, q] = [c.pointAt(c.length * 0.45), c.pointAt(c.length * 0.55)];
      const [dx, dz] = [(q.x - p.x) / (c.length * 0.1), (q.z - p.z) / (c.length * 0.1)];
      const points = [p, { x: p.x - dz * 50, z: p.z + dx * 50 }];
      if (sim.dispatch({ type: 'buildRoad', road: 'street', points }).ok) n++;
    }
    return n;
  };
  const clear = (sim: Sim) => {
    let n = 0;
    for (const s of busiest(sim).slice(0, 12))
      if (sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: s.id } }).ok) n++;
    return n;
  };

  for (const file of ['Saves/Ashton.citybloom', 'public/lessons/traffic.citybloom'])
    it(`the round goes on, the trips shown keep to streets that stand, and the city saves (${file})`, () => {
      const start = openSave(file);
      start.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      start.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
      // (Free buses ask where each home's junction is, which may have gone too.)
      start.dispatch({ type: 'setPolicy', id: 'freeTransit', on: true });
      const save = start.save();
      for (const slice of [1, 2, 3])
        for (const change of [split, clear]) {
          const sim = Sim.fromSave(structuredClone(save));
          sim.testMode = true;
          into(sim, slice);
          expect(change(sim), `${change.name} after slice ${slice}`).toBeGreaterThan(3);
          sim.advance(MATCH_SLICES);
          expect(() => sim.save()).not.toThrow();
          // The next round knows the streets as they are now.
          into(sim, MATCH_SLICES);
          expect(sim.tripSamples.length).toBeGreaterThan(0);
          for (const t of sim.tripSamples)
            for (const l of t.legs) expect(sim.state.net.segments.has(l.seg)).toBe(true);
        }
    }, 60_000);

  it('the way out of town is found round a street that has gone, and there is none from one built since', () => {
    const sim = newSim();
    const { avenue, streets } = buildTown(sim, { zone: false });
    const c = connectPoint(sim);
    // A second way along the north ends, so that the avenue isn't the only one.
    road(sim, [
      { x: c.x + 96, z: c.z - 160 },
      { x: c.x + 384, z: c.z - 160 },
    ]);
    const old = sim.graph();
    const from = { seg: sim.net.segmentsAt(nodeAt(sim, c.x + 96, c.z + 160))[0]!, s: 0 };
    const to = { seg: sim.net.segmentsAt(nodeAt(sim, c.x + 384, c.z + 160))[0]!, s: 0 };
    const before = shownRoute(sim, old, from, to)!.map((l) => l.seg);
    const gone = before.find((id) => avenue.includes(id) && !streets.includes(id))!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: gone } }).ok).toBe(true);
    const after = shownRoute(sim, old, from, to)!.map((l) => l.seg);
    expect(after).not.toContain(gone);
    for (const id of after) expect(sim.state.net.segments.has(id)).toBe(true);
    const added = road(sim, [
      { x: c.x + 384, z: c.z + 160 },
      { x: c.x + 384, z: c.z + 260 },
    ]).created![0]!;
    expect(shownRoute(sim, old, { seg: added, s: 50 }, to)).toBeNull();
    expect(shownRoute(sim, old, { seg: gone, s: 5 }, to)).toBeNull();
  });

  it('a round that fails is over: the city saves, and the next one is a new one', () => {
    const sim = openSave('Saves/Ashton.citybloom');
    into(sim, 2);
    // This round fails however often it is asked.
    const real = MatchRound.prototype.finish;
    const failing = new Set<MatchRound>();
    const finish = vi.spyOn(MatchRound.prototype, 'finish').mockImplementation(function (this: MatchRound) {
      if (!failing.size) failing.add(this);
      if (failing.has(this)) throw new Error('a street too few');
      real.call(this);
    });
    expect(() => sim.advance(MATCH_SLICES)).toThrow('a street too few');
    expect(() => sim.save()).not.toThrow();
    sim.advance(3 * TICKS_PER_HOUR);
    expect(sim.tripSamples.length).toBeGreaterThan(0);
    finish.mockRestore();
  });
});

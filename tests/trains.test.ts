import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import { RAIL } from '../src/data/balance';
import { CIVIC } from '../src/data/civic';
import { CHRONICLE_SERIES, monthFigures } from '../src/sim/systems/chronicle';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { connectPoint, newSim, placeAlong, road, roadsidePose } from './helpers';
import { trainCorridor } from './railTown';
import { advise } from '../src/sim/systems/advisors';
import { twoDistricts } from './trafficTown';

describe('trains (M20)', () => {
  it('the regional railway comes in on the west edge, in new cities and in older saves', () => {
    const sim = newSim({ seed: 'tr' });
    const r = sim.state.railway!;
    expect(r).not.toBeNull();
    expect(sim.net.segment(r.segment).type).toBe('mainline');
    const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const at = sim.state.net.nodes.get(r.connect)!;
    expect(at.x).toBe(hw.x);
    expect(Math.abs(at.z - hw.z)).toBeGreaterThanOrEqual(260);
    // The playtest city (save version 10) gets one where it fits, and plays on.
    const old = Sim.fromSave(decodeSave(readFileSync('Saves/Ashton.citybloom')));
    expect(old.state.railway).not.toBeNull();
    const link = old.state.net.nodes.get(old.state.railway!.connect)!;
    for (const seg of old.state.net.segments.values()) {
      if (seg.id === old.state.railway!.segment) continue;
      expect(old.net.curve(seg.id).project(link).d).toBeGreaterThan(20);
    }
    old.testMode = true;
    old.advance(TICKS_PER_MONTH / 4);
    // Saved again and loaded, exactly.
    const again = Sim.fromSave(JSON.parse(JSON.stringify(old.save())));
    expect(again.hash()).toBe(old.hash());
  });

  it('stations face a railway, and those on connected track run one line calling at each in turn', () => {
    const sim = newSim({ seed: 'tr2' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const c = connectPoint(sim);
    const street = road(sim, [c, { x: c.x + 300, z: c.z }]).created!;
    // A station beside a road isn't a station.
    expect(() => placeAlong(sim, 'station', street[0]!)).toThrow();
    const track = road(
      sim,
      [
        { x: c.x + 60, z: c.z + 160 },
        { x: c.x + 900, z: c.z + 160 },
      ],
      'rail',
    ).created!;
    const segAt = (x: number) => sim.net.nearestSegment({ x: c.x + x, z: c.z + 160 }, 4)!.seg;
    const a = placeAlong(sim, 'station', segAt(120));
    expect(sim.lines().filter((l) => l.mode === 'train')).toHaveLength(0);
    // The transport advisor points out a station with nothing to run to.
    expect(advise(sim).some((x) => x.title === 'A station with no trains')).toBe(true);
    const b = placeAlong(sim, 'station', segAt(800));
    const mid = placeAlong(sim, 'station', segAt(480));
    const lines = sim.lines().filter((l) => l.mode === 'train');
    expect(lines).toHaveLength(1);
    expect(advise(sim).some((x) => x.title === 'A station with no trains')).toBe(false);
    const line = lines[0]!;
    expect(line.shuttle).toBe(true);
    // Trains run at least five minutes apart: a short line needs few of the stations' trains.
    expect(line.buses).toBeGreaterThanOrEqual(1);
    expect(line.buses === 1 || line.headway >= RAIL.minHeadway).toBe(true);
    // In order along the track, whichever end it starts from.
    const order = line.stops.join(',');
    expect([`${a},${mid},${b}`, `${b},${mid},${a}`]).toContain(order);
    expect(line.stopTime[1]!).toBeLessThan(line.stopTime[2]!);
    // A station on track of its own joins no line.
    const lone = road(
      sim,
      [
        { x: c.x + 60, z: c.z + 400 },
        { x: c.x + 400, z: c.z + 400 },
      ],
      'rail',
    ).created!;
    placeAlong(sim, 'station', lone[0]!);
    expect(sim.lines().filter((l) => l.mode === 'train')).toHaveLength(1);
    void track;
  });

  it('no train calls on track that is closed for repairs, at its ends or between them', () => {
    const sim = newSim({ seed: 'tr2' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const c = connectPoint(sim);
    const at = (x: number) => ({ x: c.x + x, z: c.z + 160 });
    for (const x of [60, 340, 620]) road(sim, [at(x), at(x + 280)], 'rail');
    const segAt = (x: number) => sim.net.nearestSegment(at(x), 4)!.seg;
    const [a, mid, b] = [200, 480, 760].map((x) => placeAlong(sim, 'station', segAt(x)));
    const called = () =>
      sim
        .lines()
        .filter((l) => l.mode === 'train')
        .map((l) => l.stops.slice().sort((p, q) => p - q));
    expect(called()).toEqual([[a, mid, b]]);
    const close = (x: number | null) => {
      sim.state.roadDamage.clear();
      if (x !== null) sim.state.roadDamage.set(segAt(x), 12);
      sim.roadsBlockedChanged();
    };
    // The last station's own track: the line ends at the one before it.
    close(760);
    expect(called()).toEqual([[a, mid]]);
    expect(sim.civicDetails(b!)!.transit!.why).toMatch(/closed/);
    // The middle one's: neither side has anywhere to go.
    close(480);
    expect(called()).toEqual([]);
    const why = (id: number) => sim.civicDetails(id)!.transit!.why;
    expect(why(a!)).toMatch(/run again once it is mended/);
    close(null);
    expect(called()).toEqual([[a, mid, b]]);
    // Two of the three damaged: the last one waits for them, and nobody is told to build another.
    for (const id of [mid!, b!]) {
      sim.state.civics.get(id)!.damage = 48;
      sim.civicStatusChanged(id);
    }
    expect(called()).toEqual([]);
    expect(why(a!)).toMatch(/run again once it is mended/);
    expect(why(b!)).toMatch(/until it is repaired/);
    expect(advise(sim).find((x) => x.title === 'A station with no trains')!.text).toBe(why(a!));
    for (const id of [mid!, b!]) sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } });
    expect(why(a!)).toMatch(/Build another station/);
  });

  it('a station goes up where the track is on the ground, not at the foot of a viaduct', () => {
    const sim = newSim({ seed: 'hill', preset: 'highlands' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    // Across a valley: more than half of it is up on a viaduct.
    const track = road(
      sim,
      [
        { x: 960, z: 300 },
        { x: 1340, z: 300 },
      ],
      'rail',
    ).created!;
    const { w, d } = CIVIC.get('station')!;
    let ground = 0;
    let high = 0;
    for (const seg of track) {
      const curve = sim.net.curve(seg);
      for (let s = 24; s < curve.length - 24; s += 8)
        for (const side of [1, -1] as const) {
          const pose = roadsidePose(sim, seg, s, side, d);
          const r = sim.preview({ type: 'placeBuilding', def: 'station', ...pose });
          if (!r.ok) {
            if (/viaduct/.test(r.reason)) high++;
            continue;
          }
          // Its floor is as high as the highest ground under it, and the rails are at its platform.
          let floor = -Infinity;
          for (const u of [-1, 0, 1])
            for (const v of [-1, 0, 1])
              floor = Math.max(floor, sim.terrain.heightAt(pose.x + (u * w) / 2, pose.z + (v * d) / 2));
          const p = curve.pointAt(s);
          expect(sim.roadHeightAt(seg, s, p.x, p.z) - floor, `${s} m along`).toBeLessThan(3.1);
          ground++;
        }
    }
    expect(high).toBeGreaterThan(3);
    expect(ground).toBeGreaterThan(0);
  });

  it('a train line beside a jammed link takes commuters out of their cars', () => {
    // Homes west, jobs east, and one dirt road between them (the M6 jam town).
    const sim = newSim({ seed: 'rail' });
    const t = twoDistricts(sim, 'dirt');
    sim.advance(5 * TICKS_PER_MONTH);
    sim.finishMatching();
    const control = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    trainCorridor(sim, t.c);
    sim.advance(3 * TICKS_PER_MONTH);
    control.advance(3 * TICKS_PER_MONTH);
    const link = (s: Sim) => s.state.traffic.get(t.link) ?? 0;
    const riders = [...sim.state.transit.riders.values()].reduce((a, b) => a + b, 0);
    const commute = (s: Sim) => monthFigures(s)[CHRONICLE_SERIES.indexOf('traffic')]!;
    // The link carries a sixth or more fewer cars, hundreds ride the train, and commutes shorten.
    expect(link(control)).toBeGreaterThan(1_500);
    expect(link(sim)).toBeLessThan(link(control) * 0.85);
    expect(riders).toBeGreaterThan(400);
    expect(commute(sim)).toBeLessThan(commute(control));
  });
});

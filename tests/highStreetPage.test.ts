import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { roadStyle, ROAD_STYLES } from '../src/render/roadStyle';
import { toTheDoor } from '../src/render/toTheDoor';
import { Sim } from '../src/sim/sim';
import { MatchRound } from '../src/sim/systems/commute';
import type { TripSample } from '../src/sim/systems/traffic';
import { accessOf, BState } from '../src/sim/world/buildings';
import { drawn, streets } from './streets';
import { avenue, highTown, pieceAt } from './highTown';

/**
 * What a page makes of a street closed to cars (docs/plans/high-street.md): it works out by itself which pieces are,
 * paves them, drives no car there and walks people on to the door.
 */

let file: Uint8Array;
beforeAll(() => {
  file = encodeSave(highTown().save());
}, 120_000);
function town(steps: number): Sim {
  const sim = Sim.fromSave(decodeSave(file));
  sim.testMode = true;
  sim.state.options.sandbox = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  for (let step = 1; step <= steps; step++) {
    const r = sim.dispatch({ type: 'highStreet', step, ...(step === 1 ? { seg: avenue(sim)[1]! } : {}) });
    if (!r.ok) throw new Error(r.reason);
  }
  return sim;
}
const shutIn = (sim: Sim): number[] => [...(sim.graph().high?.shut ?? [])].sort((a, b) => a - b);

describe('a page and a street closed to cars', () => {
  it('works out which pieces are closed as the sim does, by its own copy of the roads', () => {
    for (const steps of [0, 1, 2]) {
      const sim = town(steps);
      const world = new ClientWorld(sim.snapshot());
      expect([...world.closedToCars()].sort((a, b) => a - b)).toEqual(shutIn(sim));
      expect(world.closedToCars().size > 0).toBe(steps >= 2);
    }
    // And that it is open again as long as there is no way round it.
    const sim = town(2);
    for (const id of [pieceAt(sim, 240, -160), pieceAt(sim, 240, 230)])
      sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
    const world = new ClientWorld(sim.snapshot());
    expect(shutIn(sim).length).toBeLessThan(shutIn(town(2)).length);
    expect([...world.closedToCars()].sort((a, b) => a - b)).toEqual(shutIn(sim));
  });

  it('paves it from kerb to kerb, as wide and as high as the road was', () => {
    for (const type of ['street', 'avenue', 'boulevard'] as const) {
      const [plain, open, paved] = [undefined, 1 as const, 2 as const].map((high) =>
        roadStyle({ type, high }),
      );
      expect(plain).toBe(ROAD_STYLES[type]);
      expect(open).toBe(plain);
      expect(paved).not.toBe(plain);
      expect(paved!.paved).toBe(true);
      expect(paved!.asphaltHalf).toBe(plain!.asphaltHalf);
      expect(paved!.totalHalf).toBe(plain!.totalHalf);
      // One floor from kerb to kerb, an avenue's planted middle gone, and no lines for cars.
      const floor = paved!.strips.filter((s) => s.lift === paved!.lift);
      expect(floor).toEqual([expect.objectContaining({ from: -paved!.asphaltHalf, to: paved!.asphaltHalf })]);
      expect(paved!.medianHalf).toBe(0);
      expect(paved!.strips.filter((s) => s.lift !== paved!.lift)).toHaveLength(6);
      // (One of each kind, not a new one for every piece.)
      expect(roadStyle({ type, high: 2 })).toBe(paved);
    }
  });

  it('nobody is seen driving along it, though the cars of whoever lives there are about', () => {
    const sim = town(2);
    for (let i = 0; i < 8; i++) new MatchRound(sim).finish();
    const s = streets(sim);
    const shut = s.world.closedToCars();
    s.flow.closeStreets(shut);
    let cars = 0;
    for (let k = 0; k < 40; k++) {
      s.step(20);
      for (const d of drawn(s, (m) => m.startsWith('traffic-'))) {
        cars++;
        const hit = s.world.net.nearestSegment(d, 3);
        if (!hit || !shut.has(hit.seg)) continue;
        // (Across the end of it, over a junction, they do drive.)
        const long = s.world.net.curve(hit.seg).length;
        expect(Math.min(hit.s, long - hit.s)).toBeLessThan(14);
      }
    }
    expect(cars).toBeGreaterThan(20);
  });
});

describe('the last of the way, on foot', () => {
  const setUp = () => {
    const sim = town(2);
    const world = new ClientWorld(sim.snapshot());
    const shut = world.closedToCars();
    const homes = [...sim.state.buildings.values()].filter((b) => b.state === BState.Active);
    const on = homes.filter((b) => shut.has(accessOf(sim, b)?.seg ?? -1));
    const off = homes.filter((b) => !shut.has(accessOf(sim, b)?.seg ?? -1));
    return { sim, world, shut, on, off };
  };
  /** Every leg goes on from where the one before it ended. */
  const joined = (world: ClientWorld, t: TripSample) => {
    const at = (l: { seg: number }, s: number) => world.net.curve(l.seg).pointAt(s);
    for (let i = 1; i < t.legs.length; i++) {
      const [a, b] = [at(t.legs[i - 1]!, t.legs[i - 1]!.s1), at(t.legs[i]!, t.legs[i]!.s0)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1);
    }
  };

  it('goes from the corner the car is left at along the closed street, there and back', () => {
    const { world, shut, on, off } = setUp();
    expect(on.length).toBeGreaterThan(0);
    // From a side street that meets it: the car's way ends short of the corner.
    const [first] = [...shut];
    const node = world.net.segment(first!).a;
    const side = world.net.segmentsAt(node).find((s) => !shut.has(s))!;
    const seg = world.net.segment(side);
    const long = world.net.curve(side).length;
    const [s0, s1] = seg.a === node ? [long * 0.6, 14] : [long * 0.4, long - 14];
    for (const b of on.slice(0, 6)) {
      const trip: TripSample = {
        from: off[0]!.id,
        to: b.id,
        purpose: 'shop',
        legs: [{ seg: side, s0, s1 }],
        weight: 1,
      };
      const there = toTheDoor(world, trip);
      const door = there.legs.at(-1)!;
      expect(shut.has(door.seg)).toBe(true);
      // It ends at the house.
      const p = world.net.curve(door.seg).pointAt(door.s1);
      expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeLessThan(45);
      joined(world, there);
      const back = toTheDoor(world, {
        ...trip,
        from: b.id,
        to: off[0]!.id,
        legs: [{ seg: side, s0: s1, s1: s0 }],
      });
      expect(shut.has(back.legs[0]!.seg)).toBe(true);
      joined(world, back);
    }
  });

  it('leaves every other trip as it was', () => {
    const { world, off } = setUp();
    const trip = { from: off[0]!.id, to: off[1]!.id, purpose: 'shop', legs: [], weight: 1 } as TripSample;
    expect(toTheDoor(world, trip)).toBe(trip);
    const open = new ClientWorld(town(1).snapshot());
    expect(toTheDoor(open, trip)).toBe(trip);
  });
});

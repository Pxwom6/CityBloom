import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { HIGH_STEPS } from '../src/data/highStreet';
import { HOME } from '../src/data/home';
import { BELL, onMap } from '../src/home/plot';
import { atGate } from '../src/late/home';
import { buildingYaw } from '../src/render/buildings';
import { piecesOf, planHigh, type HighPlan } from '../src/render/high/plan';
import type { Command } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { migrations, SAVE_VERSION } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { homeIn } from '../src/sim/systems/home';
import { roadsidePose } from '../src/sim/world/civic';
import { avenue, highTown } from './highTown';

/**
 * The mayor lives on the High Street (docs/plans/mayors-house.md, docs/plans/high-street.md): whichever came first, the
 * house stands on it, the way from the street to its bell and its door is free, and each can be undone from the other.
 */

let file: Uint8Array;
beforeAll(() => {
  file = encodeSave(highTown().save());
}, 120_000);
function town(): Sim {
  const sim = Sim.fromSave(decodeSave(file));
  sim.testMode = true;
  sim.state.options.sandbox = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  return sim;
}
const go = (sim: Sim, cmd: Command) => {
  const r = sim.dispatch(cmd);
  expect(r.ok, r.ok ? '' : `${cmd.type}: ${r.reason}`).toBe(true);
};
/** Every plot along the street that is to be the High Street, on both sides, as far as it takes the house. */
function plots(sim: Sim): Extract<Command, { type: 'placeBuilding' }>[] {
  const seg = avenue(sim)[1]!;
  const long = sim.net.curve(seg).length;
  const out: Extract<Command, { type: 'placeBuilding' }>[] = [];
  for (let at = 12; at < long - 6; at += 1)
    for (const s of [1, -1] as const) {
      const { x, z, angle, side } = roadsidePose(sim.net, seg, at, s, HOME.d);
      const cmd = { type: 'placeBuilding', def: 'mayorhouse', x, z, angle, side } as const;
      if (sim.preview(cmd).ok) out.push(cmd);
    }
  return out;
}
const steps = (sim: Sim, from = 1, to: number = HIGH_STEPS) => {
  for (let step = from; step <= to; step++)
    go(sim, { type: 'highStreet', step, ...(step === 1 ? { seg: avenue(sim)[1]! } : {}) });
};

describe('the mayor’s house on the High Street', () => {
  it('stands there whichever came first, and the bell is rung', () => {
    for (const first of ['house', 'street'] as const) {
      const sim = town();
      const at = plots(sim)[0]!;
      expect(at).toBeTruthy();
      if (first === 'street') steps(sim);
      go(sim, at);
      if (first === 'house') steps(sim);
      const c = homeIn(sim.state)!;
      expect(sim.state.net.segments.get(c.access!.seg)!.high).toBe(2);
      expect(sim.graph().high!.shut.has(c.access!.seg)).toBe(true);
      go(sim, { type: 'homeDo', civic: c.id, work: 'slide' });
      go(sim, { type: 'homeDo', civic: c.id, work: 'pond' });
      go(sim, { type: 'ringBell', civic: c.id });
      sim.advance(1440 * 3);
      checkInvariants(sim);
      const again = Sim.fromSave(decodeSave(encodeSave(sim.save())));
      expect(again.hash()).toBe(sim.hash());
      expect(homeIn(again.state)!.home!.did).toEqual(c.home!.did);
      expect(again.state.highStreet).toEqual(sim.state.highStreet);
    }
  });

  it('undone and done again, one doesn’t take the other along', () => {
    const sim = town();
    go(sim, plots(sim)[0]!);
    steps(sim, 1, 2);
    go(sim, { type: 'undo' });
    expect(homeIn(sim.state)).toBeTruthy();
    expect(sim.graph().high?.shut.size ?? 0).toBe(0);
    go(sim, { type: 'redo' });
    expect(sim.graph().high!.shut.size).toBeGreaterThan(0);
    checkInvariants(sim);
    // Given back to the cars, the house stays where it was.
    go(sim, { type: 'highStreet', step: 0 });
    expect(homeIn(sim.state)!.access).toBeTruthy();
    checkInvariants(sim);
  });

  it('nothing of the street stands between its gate and the road, wherever along it the house is', () => {
    const sim = town();
    const all = plots(sim);
    expect(all.length).toBeGreaterThan(30);
    steps(sim);
    const world = new ClientWorld(sim.snapshot());
    const trims = new Map([...world.netState.segments.keys()].map((id) => [id, [9, 9] as [number, number]]));
    const pieces = piecesOf(world, trims);
    // (Whatever one can't step round: how far it reaches, m. A pole is as thin as an arm.)
    const solid = (plan: HighPlan) => [
      ...plan.benches.map((o) => ({ ...o, what: 'bench', r: 1 })),
      ...plan.tables.map((o) => ({ ...o, what: 'table', r: 1 })),
      ...plan.stalls.map((o) => ({ ...o, what: 'stall', r: 1.6 })),
      ...plan.tubs.map((o) => ({ ...o, what: 'tub', r: 0.5 })),
      ...(plan.busker ? [{ ...plan.busker, what: 'busker', r: 0.8 }] : []),
    ];
    const near: string[] = [];
    for (const at of all) {
      const c = { id: 1, ...at, y: 0, home: {} } as unknown as Parameters<typeof atGate>[0];
      world.civics.set(1, c);
      const gate = atGate(c);
      const lot = { x: at.x, y: 0, z: at.z, yaw: buildingYaw(c) };
      const bell = onMap(lot, BELL.x, BELL.z);
      for (const o of solid(planHigh(world, pieces, HIGH_STEPS)))
        for (const [name, p] of [
          ['gate', gate],
          ['bell', bell],
        ] as const) {
          const off = Math.hypot(o.x - p.x, o.z - p.z) - o.r;
          if (off < 0.35) near.push(`${o.what} ${off.toFixed(2)} m from the ${name}`);
        }
    }
    expect(near).toEqual([]);
  });
});

describe('an old city, through all that came at once', () => {
  afterEach(() => void vi.restoreAllMocks());

  it('goes up by the dig’s, the house’s and the High Street’s version in turn, and is the same city', () => {
    const now = decodeSave(file);
    expect(now.version).toBe(SAVE_VERSION);
    const same = Sim.fromSave(now).hash();
    for (const from of [35, 36, 37]) {
      const steps = [35, 36, 37].map((v) => vi.spyOn(migrations, v));
      const sim = Sim.fromSave({ ...decodeSave(file), version: from });
      expect(sim.state.version).toBe(SAVE_VERSION);
      expect(sim.hash()).toBe(same);
      const seen = steps.map((m) => m.mock.calls.length);
      expect(seen, `from ${from}`).toEqual([35, 36, 37].map((v) => (v >= from ? 1 : 0)));
      const order = steps.flatMap((m) => m.mock.invocationCallOrder);
      expect(order).toEqual(order.toSorted((a, b) => a - b));
      vi.restoreAllMocks();
    }
  });
});

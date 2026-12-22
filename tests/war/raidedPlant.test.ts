import { describe, expect, it } from 'vitest';
import { WAR_DAMAGE } from '../../src/data/battle';
import { CIVIC } from '../../src/data/civic';
import type { BattleEvent } from '../../src/sim/battle/types';
import type { Sim } from '../../src/sim/sim';
import { advise } from '../../src/sim/systems/advisors';
import { applyWarDamage, damageCivic, type BattleReport } from '../../src/sim/systems/raids';
import { civicOutput, updateUtilities } from '../../src/sim/systems/utilities';
import { TICKS_PER_HOUR } from '../../src/sim/time';
import { buildTown, newSim, serveTown } from '../helpers';

/**
 * One raid used to black out a whole town: both power plants wrecked, four days without power, approval
 * and jobs gone. A power plant a raid hit keeps half its output while it is repaired (the owner's yes,
 * December 2026); closed any other way it gives nothing, and a peaceful city never meets the rule.
 */

function town(rivals: boolean): { sim: Sim; plants: number[] } {
  const sim = newSim({ rivals, disasters: false });
  buildTown(sim);
  serveTown(sim);
  sim.advance(2 * 24 * TICKS_PER_HOUR);
  const plants = [...sim.state.civics.values()]
    .filter((c) => CIVIC.get(c.def)?.output?.power)
    .map((c) => c.id);
  expect(plants.length).toBeGreaterThan(0);
  return { sim, plants };
}

const report = (): BattleReport => ({
  id: 1,
  start: 0,
  end: 0,
  other: 'Calhaven',
  ours: false,
  target: 'power',
  outcome: null,
  collapsed: [],
  burning: [],
  civics: [],
  craters: 0,
  lost: {},
  theirLost: 0,
  theirTotal: 3,
  near: 0,
  sheltered: 0,
  homeless: 0,
});

const hit = (sim: Sim, id: number, k: 'damaged' | 'destroyed') =>
  applyWarDamage(sim, report(), [{ k, s: id } as BattleEvent]);

const power = (sim: Sim, id: number) => civicOutput(sim, sim.state.civics.get(id)!, 'power');

describe('a power plant hit in a raid', () => {
  it('keeps half its output while it is repaired, hit or wrecked, and all of it after', () => {
    for (const how of ['damaged', 'destroyed'] as const) {
      const { sim, plants } = town(true);
      const before = plants.map((id) => power(sim, id));
      sim.events.length = 0;
      for (const id of plants) hit(sim, id, how);
      expect(plants.map((id) => power(sim, id))).toEqual(before.map((v) => v * WAR_DAMAGE.plantOutput));
      expect(WAR_DAMAGE.plantOutput).toBe(0.5);
      // The page is told which it is, so the notice doesn't call it offline.
      expect(sim.events.filter((e) => e.kind === 'civicDamaged').map((e) => e.info)).toEqual(
        plants.map(() => ({ limping: 1 })),
      );
      // The town keeps the lights on where half is enough, and the network's supply says so.
      updateUtilities(sim);
      expect(sim.state.utilityStats.power.supply).toBe(
        Math.round(before.reduce((a, v) => a + v, 0) * WAR_DAMAGE.plantOutput),
      );
      const said = advise(sim).find((a) => a.title.includes('out of action') || a.title.includes('repair'));
      expect(said?.text).toMatch(/half its power/);
      sim.advance((WAR_DAMAGE.wreckHours + 1) * TICKS_PER_HOUR);
      for (const id of plants) {
        expect(sim.state.civics.get(id)!.damage).toBe(0);
        expect(sim.state.civics.get(id)!.limping).toBeUndefined();
      }
      expect(plants.reduce((a, id) => a + power(sim, id), 0)).toBeGreaterThan(
        before.reduce((a, v) => a + v, 0) * 0.9,
      );
    }
  });

  it('gives nothing when a saboteur or a bomb closed it, under water, or in a building that makes no power', () => {
    const { sim, plants } = town(true);
    const id = plants[0]!;
    damageCivic(sim, id, 24, false);
    expect(power(sim, id)).toBe(0);
    hit(sim, id, 'damaged');
    expect(power(sim, id)).toBeGreaterThan(0);
    sim.state.civics.get(id)!.flooded = true;
    expect(power(sim, id)).toBe(0);
    sim.state.civics.get(id)!.flooded = false;
    damageCivic(sim, id, 24, false);
    expect(power(sim, id)).toBe(0);
    const pump = [...sim.state.civics.values()].find((c) => CIVIC.get(c.def)?.output?.water)!;
    hit(sim, pump.id, 'destroyed');
    expect(pump.limping).toBeUndefined();
    expect(civicOutput(sim, pump, 'water')).toBe(0);
  });
});

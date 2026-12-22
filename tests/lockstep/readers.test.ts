import { describe, expect, it } from 'vitest';
import { lifeReady } from '../../src/data/cityLife';
import { Sim } from '../../src/sim/sim';
import { checksum, differingParts, partHashes } from '../../src/sim/sync';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import type { Command } from '../../src/sim/commands';
import { newSim, placeAlong } from '../helpers';
import { riverTown } from '../waterTown';

/**
 * Two players in one city never look at it alike: one's page draws every tick and asks about everything,
 * another's phone catches up on an hour at a time without drawing once. What a page reads is worked out
 * when it is first asked for and kept, so a thing kept from the wrong moment would be a city of its own.
 */

/** A copy of a city, as a player joining it has it. */
const copy = (sim: Sim): Sim => {
  const s = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('', true))) as ReturnType<Sim['save']>);
  s.testMode = true;
  return s;
};

/** Run both on, the one drawn every tick and the other never, with commands given at their hours. */
function sideBySide(sim: Sim, hours: number, at: Record<number, Command>): { drawn: Sim; blind: Sim } {
  const drawn = copy(sim);
  const blind = copy(sim);
  for (let h = 0; h < hours; h++) {
    if (at[h])
      for (const s of [drawn, blind]) expect(s.dispatch(at[h]!), `hour ${h}`).toMatchObject({ ok: true });
    for (let t = 0; t < TICKS_PER_HOUR; t++) {
      drawn.step();
      drawn.collectFrame();
    }
    blind.advance(TICKS_PER_HOUR);
    expect(checksum(blind), `hour ${h}: ${differingParts(partHashes(drawn), partHashes(blind)).join()}`).toBe(
      checksum(drawn),
    );
  }
  return { drawn, blind };
}

/** A river town with a bus line through it and a ferry across, grown for a while. */
function busyTown(): Sim {
  const sim = newSim({ seed: 'd', preset: 'river', disasters: false });
  const town = riverTown(sim);
  if (lifeReady('water')) town.piers();
  const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street').map((s) => s.id);
  for (const id of streets)
    try {
      placeAlong(sim, 'busdepot', id);
      break;
    } catch {
      /* the next */
    }
  for (const id of streets) {
    const c = sim.net.curve(id);
    const p = c.pointAt(c.length / 2);
    sim.dispatch({ type: 'placeStop', x: p.x, z: p.z });
  }
  sim.advance(2 * TICKS_PER_MONTH);
  return sim;
}

describe('what a page reads never changes the city', () => {
  const town = busyTown();

  it('(the town has buses, and a ferry with City Life)', () => {
    const modes = new Set(town.lines().map((l) => l.mode));
    expect(modes).toContain('bus');
    expect([...town.state.transit.riders.values()].some((n) => n > 0)).toBe(true);
    if (lifeReady('water')) expect(modes).toContain('ferry');
  });

  it('transit funding changed between two rounds of traffic runs the same boats and buses on both', () => {
    const at: Record<number, Command> = {};
    for (let h = 1; h < 30; h += 3)
      at[h] = { type: 'setFunding', dept: 'transit', pct: [50, 150, 100][Math.floor(h / 3) % 3]! };
    sideBySide(town, 30, at);
  });

  it('snow on the roads, and the roads’ funding, slow the buses the same on both', () => {
    sideBySide(town, 36, {
      1: { type: 'cheat', cheat: 'weather', kind: 'snow', strength: 1, hours: 24 },
      7: { type: 'setFunding', dept: 'roads', pct: 50 },
      19: { type: 'setFunding', dept: 'roads', pct: 120 },
    });
  });
});

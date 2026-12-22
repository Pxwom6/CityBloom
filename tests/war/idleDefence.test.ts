import { describe, expect, it } from 'vitest';
import type { MilitaryDetails } from '../../src/sim/protocol';
import type { Sim } from '../../src/sim/sim';
import { militaryDetails } from '../../src/sim/systems/war';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { defenceShare, idleHead } from '../../src/ui/Military';
import { buildTown, newSim, placeAlong, serveTown } from '../helpers';

/**
 * A bunker with nobody in it does nothing in a raid, and a radar sees nothing, but their panels read as
 * though they worked: the reason was given only where a unit was in training (the war polish).
 */
function placer(sim: Sim, streets: number[]) {
  const segs = [...streets].reverse();
  const place = (def: string): number => {
    for (const seg of segs)
      try {
        return placeAlong(sim, def, seg);
      } catch {
        /* next street */
      }
    throw new Error(`no room for ${def}`);
  };
  // (The rest of the forces come after an HQ.)
  place('militaryhq');
  return place;
}

describe('a military building that does nothing says so, and why', () => {
  it('an unmanned bunker carries a reason with nothing in training', () => {
    const sim = newSim({ rivals: true, disasters: false });
    const { streets } = buildTown(sim, { zone: false });
    serveTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const bunker = sim.state.civics.get(placer(sim, streets)('bunker'))!;
    // Just built: its crew has not had the chance to come.
    expect(militaryDetails(sim, bunker).idle).toBeNull();
    sim.advance(TICKS_PER_MONTH);
    const d = militaryDetails(sim, bunker);
    expect(d.training).toEqual([]);
    expect(d.staffed).toBe(0);
    expect(d.idle).toMatch(/^Short of staff \(0%\)/);
    expect(d.stalled).toBeNull();
    // Closed for repairs is told by the damage, not by its empty posts.
    bunker.damage = 5;
    expect(militaryDetails(sim, bunker).idle).toBeNull();
  });

  it('a manned one has none, and the quarter rule is named where the posts outrun it', () => {
    const sim = newSim({ rivals: true, disasters: false });
    const { streets } = buildTown(sim);
    serveTown(sim);
    sim.advance(3 * TICKS_PER_MONTH);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    const place = placer(sim, streets);
    const bunker = sim.state.civics.get(place('bunker'))!;
    sim.advance(TICKS_PER_MONTH);
    expect(militaryDetails(sim, bunker).idle).toBeNull();
    // Far more posts than a quarter of the town's workers.
    place('barracks');
    place('barracks');
    sim.state.totals.workers = 200;
    bunker.staff = 0;
    expect(militaryDetails(sim, bunker).idle).toMatch(
      /the forces may take a quarter of the city's workers \(50\) and the bases have [\d,]+ posts; bases that are training come first$/,
    );
    bunker.staff = 1;
    bunker.powered = 0.2;
    const need = militaryDetails(sim, bunker).power > 0;
    expect(militaryDetails(sim, bunker).idle).toBe(need ? 'Short of power' : null);
  });

  it('in words: what it won’t do, and a half-manned one at its share', () => {
    const m = (over: Partial<MilitaryDetails>) =>
      ({
        jobs: 8,
        staffed: 0,
        powered: 1,
        radar: 0,
        defends: null,
        idle: 'Short of staff (0%): why',
        ...over,
      }) as MilitaryDetails;
    const defends = { against: ['land'], strength: 1, range: 120 };
    expect(idleHead(m({ defends }))).toBe('Not manned: it won’t fight.');
    expect(idleHead(m({ radar: 3000 }))).toBe('Not manned: it sees nothing coming.');
    expect(idleHead(m({ staffed: 1 }))).toBe('Hardly manned: it does no work.');
    expect(idleHead(m({ defends, staffed: 1 }))).toBe('Hardly manned: it can hardly fight.');
    expect(idleHead(m({ defends, idle: 'Short of power', powered: 0 }))).toBe('No power: it won’t fight.');
    expect(idleHead(m({ defends, idle: 'Short of power', powered: 0.3 }))).toBe(
      'Little power: it can hardly fight.',
    );
    expect(defenceShare(m({ staffed: 4 }))).toBe(0.5);
    expect(defenceShare(m({ staffed: 8, powered: 0.5 }))).toBe(0.5);
  });
});

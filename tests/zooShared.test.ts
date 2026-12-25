/**
 * What Step Inside added to a shared city, held to the rules its other commands go by (the bug swarm's): whose work a
 * guest may change, whose district keeps its ground, and what an undo may take away.
 */
import { describe, expect, it } from 'vitest';
import type { Command } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { roomRefusal, type SharedRules } from '../src/sim/rules';
import { addPiece, placeGate, zooTurn } from './zooTown';
import { connectPoint, newSim, road } from './helpers';

/** 1 is the host, 2 a guest who may only build, 3 one who may do everything a guest starts with. */
const rules: SharedRules = { host: 1, perms: { 2: [] }, spendLimit: null };

const park = () => {
  const sim = newSim({ seed: 'zoo', sandbox: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  return sim;
};
/** Two play it from here on, each with a history of their own. */
const share = (sim: ReturnType<typeof park>) => {
  sim.setHistoryState([]);
  sim.shared = true;
};

/** What `act` sends is this player's. */
const as = <T>(sim: ReturnType<typeof park>, who: number, act: () => T): T => {
  const send = sim.dispatch;
  sim.dispatch = (cmd, by = who) => send.call(sim, cmd, by);
  try {
    return act();
  } finally {
    sim.dispatch = send;
  }
};

describe('dressing up', () => {
  it('is for those who may set the city’s other rules', () => {
    const cmd: Command = { type: 'setDress', dress: 'winter' };
    expect(roomRefusal(rules, 2, cmd)).toMatch(/let you dress up the city/);
    expect(roomRefusal(rules, 1, cmd)).toBeNull();
  });

  it('keeps a district’s ground where it is, as its policies and its paint do', () => {
    const sim = park();
    share(sim);
    sim.rules = rules;
    const paint = (district: number, x: number) =>
      sim.dispatch(
        { type: 'paintDistrict', district, area: { kind: 'brush', points: [{ x, z: 0 }], radius: 40 } },
        2,
      );
    expect(sim.dispatch({ type: 'createDistrict', name: 'Old Town' }, 1).ok).toBe(true);
    expect(paint(1, 0).ok).toBe(true);
    expect(sim.dispatch({ type: 'setDress', district: 1, dress: 'winter' }, 1).ok).toBe(true);
    for (const [d, x] of [
      [0, 0],
      [1, 300],
    ] as const)
      expect(paint(d, x)).toMatchObject({ ok: false, reason: expect.stringMatching(/own rules hold/) });
    expect(sim.dispatch({ type: 'setDress', district: 1, dress: null }, 1).ok).toBe(true);
    expect(paint(0, 0).ok).toBe(true);
  });
});

describe('a zoo two have built', () => {
  it('keeps the animals another chose from a guest who may not bulldoze, from an old city’s as well', () => {
    const sim = park();
    placeGate(sim);
    const old = addPiece(sim, 'zoo_lion');
    share(sim);
    sim.rules = rules;
    const swap = (civic: number, by: number) => sim.dispatch({ type: 'zooPen', civic, animal: 'panda' }, by);
    const no = { ok: false, reason: expect.stringMatching(/change the animals others chose/) };
    // (Nobody is on record as having built it: it was the host's city.)
    expect(swap(old, 2)).toMatchObject(no);
    sim.state.builtBy.set(old, 3);
    expect(swap(old, 2)).toMatchObject(no);
    sim.state.builtBy.set(old, 2);
    expect(swap(old, 2).ok).toBe(true);
  });

  it('keeps its gate when whoever placed or moved it takes that back after a friend has built on', () => {
    for (const moved of [false, true]) {
      const sim = park();
      const old = moved ? placeGate(sim) : 0;
      share(sim);
      const gate = as(sim, 1, () => {
        if (!moved) return placeGate(sim);
        // Along the avenue, with nothing behind it yet.
        const { x, z, angle, side } = sim.state.civics.get(old)!;
        expect(sim.dispatch({ type: 'moveBuilding', id: old, x: x + 160, z, angle, side }).ok).toBe(true);
        return old;
      });
      const pen = as(sim, 2, () => addPiece(sim, 'zoo_lion'));
      expect(sim.dispatch({ type: 'undo' }, 1)).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/there is more of the zoo behind it now/),
      });
      zooTurn(sim);
      checkInvariants(sim);
      // The friend's own goes, and then the gate may.
      expect(sim.dispatch({ type: 'undo' }, 2).ok).toBe(true);
      expect(sim.state.civics.has(pen)).toBe(false);
      expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
      expect(sim.state.civics.has(gate)).toBe(moved);
      checkInvariants(sim);
    }
  });

  it('played alone, a gate bulldozed with its zoo behind it can be put back and taken away again', () => {
    const sim = park();
    const gate = placeGate(sim);
    addPiece(sim, 'zoo_lion');
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: gate } }).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true });
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    checkInvariants(sim);
  });
});

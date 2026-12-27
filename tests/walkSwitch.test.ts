import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { walkSwitch } from '../src/client/wayDown';
import { challengeFor, challengeOptions } from '../src/data/challenges';
import type { Game as GameClass } from '../src/game';
import type { Command } from '../src/sim/commands';
import { DEFAULT_PERMS, HOST_ONLY_WALK, PERMISSIONS, roomRefusal } from '../src/sim/rules';
import { decodeSave, encodeSave } from '../src/sim/saveBytes';
import { Sim } from '../src/sim/sim';
import { partHashes } from '../src/sim/sync';
import { TICKS_PER_MONTH } from '../src/sim/time';

/**
 * "Step inside", the new-city switch: a city founded with it off is seen from above only. It is kept with the city,
 * like its other choices, and changes nothing about how the city plays.
 */
describe('a city nobody goes down into', () => {
  it('says so in its options; every other city’s options are as they were before the switch', () => {
    expect(Sim.create({ seed: 'w', walk: false }).state.options.walk).toBe(false);
    for (const opts of [{}, { walk: true }, { walk: undefined }])
      expect('walk' in Sim.create({ seed: 'w', ...opts }).state.options).toBe(false);
  });

  it('is still one after saving and loading, and a city saved before the switch lets everybody down', () => {
    const again = (sim: Sim) => Sim.fromSave(decodeSave(encodeSave(sim.save()))).state.options;
    expect(again(Sim.create({ seed: 'w', walk: false })).walk).toBe(false);
    expect('walk' in again(Sim.create({ seed: 'w' }))).toBe(false);
  });

  it('plays to the same city, whichever way the switch stands', () => {
    const [on, off] = [{}, { walk: false }].map((o) => {
      const sim = Sim.create({ seed: 'w', ...o });
      sim.advance(TICKS_PER_MONTH);
      expect(sim.tick).toBeGreaterThan(0);
      const { options, ...rest } = partHashes(sim);
      return { options, rest };
    });
    expect(off!.rest).toEqual(on!.rest);
    expect(off!.options).not.toBe(on!.options);
  });
});

const OFF: Command = { type: 'setWalk', on: false };
const ON: Command = { type: 'setWalk', on: true };

/** The same switch for a city that has begun: in its Settings, a command of its own. */
describe('“Step inside”, switched in a running city', () => {
  it('goes off and on again, is said to the page, and leaves no trace in the city once it is on', () => {
    const sim = Sim.create({ seed: 'w' });
    const before = partHashes(sim).options;
    expect(sim.stats().fromAbove).toBeUndefined();
    expect(sim.dispatch(OFF).ok).toBe(true);
    expect([sim.state.options.walk, sim.stats().fromAbove]).toEqual([false, true]);
    expect(Sim.fromSave(decodeSave(encodeSave(sim.save()))).stats().fromAbove).toBe(true);
    // The city as it was founded with the switch off is this very city.
    expect(partHashes(sim).options).toBe(partHashes(Sim.create({ seed: 'w', walk: false })).options);
    expect(sim.dispatch(ON).ok).toBe(true);
    expect('walk' in sim.state.options).toBe(false);
    expect(partHashes(sim).options).toBe(before);
  });

  it('is nothing undo takes back, nor redo', () => {
    const sim = Sim.create({ seed: 'w' });
    const { x, z } = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const road: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x, z },
        { x: x + 200, z },
      ],
    };
    expect(sim.dispatch(road).ok).toBe(true);
    const roads = sim.state.net.segments.size;
    const steps = sim.history.undo.length;
    sim.dispatch(OFF);
    expect(sim.history.undo).toHaveLength(steps);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.net.segments.size).toBeLessThan(roads);
    expect(sim.state.options.walk).toBe(false);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.state.net.segments.size).toBe(roads);
    expect(sim.state.options.walk).toBe(false);
  });

  it('stays as it was in a weekly challenge while that is played: its run is played again by every page', () => {
    const sim = Sim.create(challengeOptions(challengeFor(60), 'Challenge town'));
    const r = sim.dispatch(OFF);
    expect(r.ok ? '' : r.reason).toMatch(/^This week’s challenge keeps/);
    // Over (its last tick has gone by), the town is the player's like any other.
    sim.state.scenario!.end = 0;
    sim.state.tick = 1;
    expect(sim.dispatch(OFF).ok).toBe(true);
  });

  it('is the host’s alone in a shared city, whatever else their friends may do', () => {
    const all = PERMISSIONS.map((p) => p.id);
    const rules = { perms: { 2: all, 3: [...DEFAULT_PERMS] }, host: 1, spendLimit: null };
    for (const cmd of [OFF, ON]) {
      expect(roomRefusal(rules, 2, cmd)).toBe(HOST_ONLY_WALK);
      expect(roomRefusal(rules, 3, cmd)).toBe(HOST_ONLY_WALK);
      expect(roomRefusal(rules, 1, cmd)).toBeNull();
      expect(roomRefusal(null, 0, cmd)).toBeNull();
    }
  });
});

describe('“Step inside” switched off, on the page', () => {
  let Game: typeof GameClass;
  beforeEach(async () => {
    vi.stubGlobal('localStorage', {
      ...{ length: 0, key: () => null, getItem: () => null },
      ...{ setItem: () => undefined, removeItem: () => undefined },
    });
    ({ Game } = await import('../src/game'));
  });
  afterEach(() => vi.unstubAllGlobals());

  const session = (isHost: boolean) => ({
    session: {
      isHost,
      players: [
        { id: 1, host: true, name: 'Ada' },
        { id: 2, name: 'Ben' },
      ],
    },
  });
  /** A player indoors, by a street they walked down, in a city that has just had the switch turned off. */
  function below(net: unknown) {
    const told: string[] = [];
    const did: string[] = [];
    const g = Object.create(Game.prototype) as GameClass;
    Object.assign(g, {
      ...{ net, screens: ['inside'], seat: null, cover: null, world: { stats: { fromAbove: true } } },
      street: { leave: () => did.push('up') },
      insideLeave: () => {
        did.push('out');
        g.screens = [];
        return Promise.resolve();
      },
      toast: (t: string) => void told.push(t),
    });
    return { g, told, did, frame: () => (g as unknown as { bringUp(): void }).bringUp() };
  }

  it('brings whoever is down there up the way they would go: out of the door, then up, told why once', () => {
    const b = below(session(false));
    for (let k = 0; k < 3; k++) b.frame();
    expect(b.did.slice(0, 2)).toEqual(['out', 'up']);
    expect(b.told).toEqual(['Ada switched “Step inside” off for this city, so you’re back up above it']);
    // Up again: the next time it is said again.
    b.g.street = null;
    b.frame();
    b.g.street = { leave: () => undefined } as unknown as GameClass['street'];
    b.frame();
    expect(b.told).toHaveLength(2);
  });

  it('says it without a name to whoever switched it themselves', () => {
    for (const net of [null, session(true)]) {
      const b = below(net);
      b.frame();
      expect(b.told).toEqual(['“Step inside” is off for this city now, so you’re back up above it']);
    }
  });

  it('offers the switch where there is one to move', () => {
    const at = (over: object) =>
      walkSwitch({
        ...{ mode: 'play', readOnly: false, viewing: null, net: null, challengeDef: null },
        ...{ match: { active: false, kept: null }, world: { options: {}, stats: {} } },
        ...over,
      } as unknown as GameClass);
    expect(at({})).toBe('mine');
    expect(at({ net: session(true) })).toBe('mine');
    expect(at({ net: session(false) })).toBe('hosts');
    expect(at({ mode: 'menu' })).toBeNull();
    expect(at({ readOnly: true })).toBeNull();
    expect(at({ match: { active: true, kept: null } })).toBeNull();
    const played = { options: {}, stats: { scenario: { status: 'playing' } } };
    expect(at({ challengeDef: {}, world: played })).toBeNull();
    expect(at({ world: played })).toBe('mine');
  });
});

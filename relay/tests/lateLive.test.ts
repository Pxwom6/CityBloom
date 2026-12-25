import { afterEach, describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim';
import { simDesync } from '../../src/sim/sync';
import { buildTown, serveTown } from '../../tests/helpers';
import { loopTo, makeRoom, player, settle, stopAll, until, type TestPlayer } from './harness';

let players: TestPlayer[] = [];
afterEach(() => {
  stopAll(players);
  players = [];
});

describe('two cities on two machines, one of them slow', () => {
  it('the quick one goes on at the city’s speed, and the slow one is the same city when it gets there', async () => {
    const sim = Sim.create({ seed: 'late', preset: 'river', cityName: 'Lateford' });
    buildTown(sim, { zone: true });
    serveTown(sim);
    const room = makeRoom('LATE44');
    const connect = loopTo(room);
    const ada = player('Ada', connect, sim, { create: { cityName: 'Lateford' } });
    players.push(ada);
    await ada.session.start();
    const sam = player('Sam', connect, null);
    players.push(sam);
    await sam.session.start();
    await until(
      () => sam.session.state === 'playing' && sam.driver.tick === ada.driver.tick,
      20_000,
      'Sam in',
    );
    ada.session.setSpeed(1);
    await until(
      () => ada.driver.tick > sim.state.tick - 1 && ada.session.allowed > 600,
      30_000,
      'the city to run',
    );
    // Sam's machine manages a third of it from here.
    sam.driver.most = 100;
    const from = { tick: ada.session.allowed, at: performance.now() };
    await until(() => ada.session.allowed - sam.driver.tick > 1500, 60_000, 'Sam to be late');
    const rate = (ada.session.allowed - from.tick) / ((performance.now() - from.at) / 1000);
    expect(rate).toBeGreaterThan(300 * 0.85);
    expect(ada.session.waitingFor).toBeNull();
    // What each of them does meanwhile is in both cities, at the same moment of it.
    const streets = [...sim.state.net.segments.keys()].slice(0, 3);
    const act = (p: TestPlayer, i: number) =>
      p.session.command({ type: 'zone', zone: 'C', area: { kind: 'segment', id: streets[i]! } });
    const did = [act(ada, 0), act(sam, 1), act(ada, 2)];
    sam.driver.most = 900;
    expect((await Promise.all(did)).map((r) => r.ok)).toEqual([true, true, true]);
    await settle(ada, [ada, sam]);
    expect(simDesync(ada.driver.sim, sam.driver.sim).text).toBe('The cities agree');
    expect([...ada.driver.errors, ...sam.driver.errors]).toEqual([]);
  }, 180_000);
});

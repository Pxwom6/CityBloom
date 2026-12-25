import { afterEach, describe, expect, it } from 'vitest';
import type { CommandResult } from '../../src/sim/commands';
import { Sim } from '../../src/sim/sim';
import { simDesync } from '../../src/sim/sync';
import { buildTown, serveTown } from '../../tests/helpers';
import { MemoryStore } from '../room';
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

  it('one that never catches up is sent the city as it stands, and is the same city from there', async () => {
    const sim = Sim.create({ seed: 'late', preset: 'river', cityName: 'Lateford' });
    buildTown(sim, { zone: true });
    serveTown(sim);
    // (The room's clock runs twenty times as fast: a minute late is three seconds.)
    const room = makeRoom(
      'LATE66',
      new MemoryStore(),
      { now: () => performance.now() * 20 },
      { rate: 1e6, burst: 1e6 },
    );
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
    await until(() => sam.driver.tick > 300, 30_000, 'the city to run');
    let copies = 0;
    const load = sam.driver.loadShared.bind(sam.driver);
    sam.driver.loadShared = (...a) => (copies++, load(...a));
    sam.driver.most = 100;
    // What he does all the while is told of one way or the other, never left hanging.
    const streets = [...sim.state.net.segments.keys()];
    const did: Promise<CommandResult>[] = [];
    const going = setInterval(
      () =>
        did.push(
          sam.session.command({
            type: 'zone',
            zone: did.length % 2 ? 'C' : 'R',
            area: { kind: 'segment', id: streets[did.length % streets.length]! },
          }),
        ),
      400,
    );
    await until(() => copies > 0, 60_000, 'a fresh copy');
    await until(() => ada.session.allowed - sam.driver.tick < 1200, 20_000, 'Sam nearly level');
    clearInterval(going);
    expect(ada.session.waitingFor).toBeNull();
    expect(sam.notices.concat(ada.notices).filter((n) => /out of step/.test(n.text))).toEqual([]);
    sam.driver.most = 900;
    const said = await Promise.all(did);
    expect(said.length).toBeGreaterThan(5);
    // (In the copy already, however it went.)
    for (const r of said) if (!r.ok) expect(r.info?.inCopy).toBe(true);
    await settle(ada, [ada, sam]);
    expect(simDesync(ada.driver.sim, sam.driver.sim).text).toBe('The cities agree');
  }, 180_000);
});

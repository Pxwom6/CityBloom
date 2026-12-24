import { afterEach, describe, expect, it } from 'vitest';
import { lifeReady } from '../../src/data/cityLife';
import { DEFAULT_PERMS } from '../../src/sim/rules';
import type { Sim } from '../../src/sim/sim';
import { checkInvariants } from '../../src/sim/invariants';
import { differingParts, partHashes } from '../../src/sim/sync';
import { beachCells } from '../../src/sim/systems/waterLeisure';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf, hourOfDay } from '../../src/sim/time';
import { allTheSand, lifeTown } from '../../tests/lifeTown';
import { loopTo, makeRoom, player, settle, stopAll, until, type TestPlayer } from './harness';

/**
 * City Life in a shared city: festivals and the club by role, piers and beaches painted by two at once and
 * undone by whose they were, and players who join with a festival on and with a match being played.
 */
let players: TestPlayer[] = [];
afterEach(() => {
  stopAll(players);
  players = [];
});

const agree = (a: Sim, b: Sim, when: string) =>
  expect(differingParts(partHashes(a), partHashes(b)), when).toEqual([]);

/** Run on to an hour of the day in the month a year has `month` months to. */
function runTo(sim: Sim, month: number, hour: number): void {
  while (dateOf(sim.tick).month !== month) sim.advance(TICKS_PER_MONTH - (sim.tick % TICKS_PER_HOUR));
  while (Math.floor(hourOfDay(sim.tick)) !== hour) sim.advance(TICKS_PER_HOUR);
}

describe.runIf(lifeReady('festivals') && lifeReady('water'))('City Life in a room', () => {
  it('two paint, undo, choose and are refused; one joins a festival and one a match; all stay in step', async () => {
    const town = lifeTown('public/demo.citybloom');
    const [first, second] = town.piers;
    // The sand is left for the players, and one pier to be built again.
    for (const cmd of allTheSand(town.sim))
      if (cmd.type === 'paintBeach') town.sim.dispatch({ ...cmd, on: false });
    expect(town.sim.state.beach).toBeUndefined();
    const pier = town.sim.state.civics.get(second!)!;
    const place = { def: pier.def, x: pier.x, z: pier.z, angle: pier.angle, side: pier.side };
    town.sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: second! } });
    // April's morning, an hour before Blossom Day.
    runTo(town.sim, 3, 8);
    const sand = allTheSand(town.sim);

    const room = makeRoom('ABCDEF');
    const connect = loopTo(room);
    const host = player('Ada', connect, town.sim, { create: { cityName: 'Bayford' } });
    players.push(host);
    await host.session.start();
    const sam = player('Sam', connect, null);
    players.push(sam);
    await sam.session.start();
    await until(() => host.session.players.length === 2, 20_000, 'Sam');
    const sims = () => players.map((p) => p.driver.sim);

    // Both paint at the same moment, the same cells among them, and Sam builds the pier.
    const half = Math.ceil(sand.length * 0.6);
    const stroke = (list: typeof sand, id: number) =>
      list.map((c) => ({ ...c, stroke: id }) as (typeof sand)[number]);
    const mine = stroke(sand.slice(0, half), 1).map((c) => host.session.command(c));
    const theirs = stroke(sand.slice(sand.length - half), 2).map((c) => sam.session.command(c));
    const built = await sam.session.command({ type: 'placeBuilding', ...place });
    const done = await Promise.all([...mine, ...theirs]);
    expect(built.ok).toBe(true);
    // (Where they overlap the second is told it's a beach already.)
    expect(done.filter((r) => !r.ok).every((r) => !r.ok && r.reason === 'Already a beach')).toBe(true);
    expect(done.filter((r) => r.ok).length).toBeGreaterThanOrEqual(sand.length - 2);
    await settle(host, players);
    const all = beachCells(host.driver.sim.state.beach);
    expect(all).toBe(town.beach);
    agree(host.driver.sim, sam.driver.sim, 'both painted');

    // Each undoes their own: Sam's pier, then his sand; Ada's stays.
    for (const what of ['ferry pier', 'beach']) {
      const r = await sam.session.command({ type: 'undo' });
      expect(r, what).toMatchObject({ ok: true });
    }
    await settle(host, players);
    const left = beachCells(host.driver.sim.state.beach);
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThan(all);
    agree(host.driver.sim, sam.driver.sim, 'both undone');
    for (let k = 0; k < 2; k++)
      expect(await sam.session.command({ type: 'redo' })).toMatchObject({ ok: true });

    // Festivals and the club are the host's to give away.
    host.session.setPermissions(
      sam.session.you,
      DEFAULT_PERMS.filter((p) => p !== 'policies'),
    );
    await until(() => !!sam.session.room?.rules.perms[sam.session.you], 5000, 'the rule');
    for (const cmd of [
      { type: 'setFestival', festival: 'blossom', size: 'none' },
      { type: 'setClub', size: 'none' },
    ] as const)
      expect(await sam.session.command(cmd)).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/hasn't let you/),
      });
    host.session.setPermissions(sam.session.you, [...DEFAULT_PERMS]);
    await until(
      () => sam.session.room!.rules.perms[sam.session.you]!.includes('policies'),
      5000,
      'the rule back',
    );
    expect(
      await sam.session.command({ type: 'setFestival', festival: 'blossom', size: 'small' }),
    ).toMatchObject({
      ok: true,
    });

    // Blossom Day opens for both, and Kit joins in the middle of it.
    host.session.setSpeed(1);
    await until(() => sims().every((s) => s.state.festivals?.now?.id === 'blossom'), 60_000, 'Blossom Day');
    host.session.setSpeed(0);
    await settle(host, players);
    expect(host.driver.sim.state.festivals!.now!.size).toBe('small');
    const kit = player('Kit', connect, null);
    players.push(kit);
    await kit.session.start();
    expect(kit.driver.sim.state.festivals!.now?.id).toBe('blossom');
    host.session.setSpeed(3);
    const from = host.driver.tick;
    await until(() => host.driver.tick > from + 12 * TICKS_PER_HOUR, 60_000, 'the evening');
    await settle(host, players);
    for (const s of sims()) expect(s.state.festivals!.now).toBeUndefined();
    agree(host.driver.sim, sam.driver.sim, 'after the festival');
    agree(host.driver.sim, kit.driver.sim, 'after the festival, Kit');

    // To May's match (April has none), and Lee joins with the ball on the pitch.
    const playing = (s: Sim) => {
      const m = s.state.festivals?.season?.match;
      return !!m && !m.over && s.tick > m.kickOff && s.tick < m.until;
    };
    // (On a busy machine the whistle may go before the pause lands: the next month's match will do.)
    for (let missed = 0; missed < 4 && !playing(host.driver.sim); missed++) {
      host.session.setSpeed(1);
      await until(() => playing(host.driver.sim), 120_000, 'a match');
      await settle(host, players);
    }
    expect(playing(host.driver.sim)).toBe(true);
    const lee = player('Lee', connect, null);
    players.push(lee);
    await lee.session.start();
    expect(playing(lee.driver.sim)).toBe(true);
    host.session.setSpeed(3);
    const played = host.driver.sim.state.festivals!.season!.results.length;
    await until(
      () => sims().every((s) => s.state.festivals!.season!.results.length > played),
      60_000,
      'the result',
    );
    // And on for a month, with the ferry running and the beach open.
    const at = host.driver.tick;
    await until(() => host.driver.tick > at + TICKS_PER_MONTH, 120_000, 'a month');
    await settle(host, players);
    const [a, ...rest] = sims();
    for (const [k, s] of rest.entries()) agree(a!, s, `at the end, player ${k + 2}`);
    for (const s of sims()) checkInvariants(s);
    expect(a!.lines().map((l) => l.mode)).toContain('ferry');
    expect(first).toBeDefined();
    for (const p of players) {
      expect(p.driver.errors).toEqual([]);
      expect(p.notices.filter((n) => /out of step/.test(n.text))).toEqual([]);
    }
  }, 400_000);
});

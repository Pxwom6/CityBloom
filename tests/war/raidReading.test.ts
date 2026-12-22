import { describe, expect, it } from 'vitest';
import { DIPLOMACY } from '../../src/data/diplomacy';
import { readAway, readFrame, readOutcome, readResult } from '../../src/sim/battle/reading';
import type { BattleFrame } from '../../src/sim/battle/types';
import { homeBattleFacts, scoreHomeBattle } from '../../src/sim/systems/diplomacy';
import type { BattleReport } from '../../src/sim/systems/raids';
import type { Sim } from '../../src/sim/sim';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, newSim, placeAlong, serveTown } from '../helpers';

/**
 * How a battle's end is read (the war polish, December 2026): a raid whose whole force was knocked out
 * for one bunker in six was called a success by the report, the notice and the war score alike. The
 * battle's own outcome stays as it was; the cities read it as beaten off.
 */

const M = TICKS_PER_MONTH;

function warTown(): Sim {
  const sim = newSim({ rivals: true, disasters: false });
  const { streets } = buildTown(sim);
  serveTown(sim);
  sim.advance(3 * M);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  const segs = [...streets].reverse();
  const place = (def: string) => {
    for (const seg of segs)
      try {
        return placeAlong(sim, def, seg);
      } catch {
        /* next street */
      }
    throw new Error(`no room for ${def}`);
  };
  place('militaryhq');
  const barracks = place('barracks');
  place('bunker');
  for (let k = 0; k < 3; k++) sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
  sim.advance(2 * M);
  return sim;
}

describe('the reading of a battle', () => {
  it('a raid wiped out with under half of what it came for down was beaten off', () => {
    expect(readOutcome('raided', 0, 6, 1)).toBe('repelled');
    expect(readOutcome('raided', 0, 6, 2)).toBe('repelled');
    // Half of it down, or anyone left to go home: the raid did what it came to do.
    expect(readOutcome('raided', 0, 6, 3)).toBe('raided');
    expect(readOutcome('raided', 0, 1, 1)).toBe('raided');
    expect(readOutcome('raided', 1, 6, 1)).toBe('raided');
    // Any other end is read as it is.
    expect(readOutcome('repelled', 0, 6, 0)).toBe('repelled');
    expect(readOutcome('withdrew', 2, 6, 0)).toBe('withdrew');
  });

  it('both ends of a battle read it alike: the defender’s result, the attacker’s account, the map’s last picture', () => {
    const unit = (side: 0 | 1, out: boolean, owner = 0) => ({
      side,
      id: side ? 7 : -1,
      kind: 'tank' as const,
      hp: out ? 0 : 1,
      out,
      owner,
    });
    const objectives = { aimed: 6, down: 1 };
    const beaten = { outcome: 'raided' as const, units: [unit(0, true), unit(1, false)], objectives };
    expect(readResult(beaten)).toBe('repelled');
    expect(readAway({ outcome: 'raided', units: [{ out: true }], objectives })).toEqual({
      outcome: 'repelled',
      wiped: true,
    });
    // An ally's unit that came through keeps the raid a raid, for both of them.
    expect(readResult({ ...beaten, units: [...beaten.units, unit(0, false, 3)] })).toBe('raided');
    expect(readAway({ outcome: 'raided', units: [{ out: true }], alliesLeft: 1, objectives })).toEqual({
      outcome: 'raided',
      wiped: false,
    });
    const target = (hp: number) => ({ id: 1, x: 0, z: 0, hp });
    const frame = (
      states: (0 | 2)[],
      total: number,
    ): Pick<BattleFrame, 'outcome' | 'units' | 'sides' | 'targets'> => ({
      outcome: 'raided',
      units: states.map((state, k) => ({
        id: -k - 1,
        kind: 'tank',
        side: 0,
        x: 0,
        z: 0,
        y: 0,
        yaw: 0,
        aim: 0,
        hp: state ? 0 : 1,
        state,
      })),
      sides: [{ name: 'a', color: 0, alive: 0, total }],
      targets: [target(0), target(1), target(1)],
    });
    expect(readFrame(frame([2, 2], 2))).toBe('repelled');
    // One of the three is not in the picture any more: it went home.
    expect(readFrame(frame([2, 2], 3))).toBe('raided');
    expect(readFrame({ ...frame([2, 2], 2), outcome: null })).toBeNull();
  });
});

describe('a raid wiped out in the city', () => {
  it('raises the war score, is reported as beaten off, and says what it wrecked', () => {
    const sim = warTown();
    const n = sim.state.region.neighbours.find((x) => x.rival && !x.player)!;
    for (const r of sim.state.region.neighbours)
      if (r.rival) sim.dispatch({ type: 'cheat', cheat: 'rival', neighbour: r.id, forces: 0.5, defences: 1 });
    expect(sim.dispatch({ type: 'declareWar', neighbour: n.id, scale: 'war', reason: '' }).ok).toBe(true);
    sim.advance((DIPLOMACY.warningHours + 1) * TICKS_PER_HOUR);
    const war = () => sim.state.war!.diplomacy!.wars.find((w) => w.with === n.id)!;
    expect(war().score).toBe(0);
    sim.dispatch({ type: 'cheat', cheat: 'rival', neighbour: n.id, forces: 20, defences: 5 });
    sim.dispatch({ type: 'cheat', cheat: 'raidIn', hours: 0, neighbour: n.id });
    sim.step();
    // The battle as it is fought, one of the three things it came for down; its last raider knocked out too.
    const run = sim.battleRun!;
    const fought = run.result.bind(run);
    run.result = () => {
      const r = fought();
      return { ...r, units: r.units.map((u) => (u.side === 0 ? { ...u, hp: 0, out: true } : u)) };
    };
    sim.events.length = 0;
    let end: Record<string, number | string> | undefined;
    for (let t = 0; t < 12 * TICKS_PER_HOUR && !end; t++) {
      sim.step();
      end = sim.events.splice(0).find((e) => e.kind === 'battleEnded')?.info;
    }
    expect(fought().outcome, 'the battle’s own outcome is not touched').toBe('raided');
    expect(fought().objectives).toEqual({ aimed: 3, down: 1 });
    const report = sim.state.war!.reports!.at(-1)!;
    expect(report.outcome).toBe('repelled');
    expect(report.wiped).toBe(true);
    expect(report.civics.filter((c) => c.wrecked)).toHaveLength(1);
    expect(war().battles).toBe(1);
    expect(war().score).toBeGreaterThan(0);
    expect(end).toMatchObject({ outcome: 'repelled', wiped: 1, broke: report.civics[0]!.def });
  });

  it('a force knocked out to the last one takes no seat of power', () => {
    const sim = warTown();
    const n = sim.state.region.neighbours.find((x) => x.rival && !x.player)!;
    expect(sim.dispatch({ type: 'declareWar', neighbour: n.id, scale: 'total', reason: '' }).ok).toBe(true);
    sim.advance((DIPLOMACY.warningHours + 1) * TICKS_PER_HOUR);
    const report: BattleReport = {
      id: 1,
      start: 0,
      end: 0,
      other: n.name,
      ours: false,
      target: 'cityhall',
      outcome: 'repelled',
      wiped: true,
      collapsed: [],
      burning: [],
      civics: [{ id: 1, def: 'militaryhq', wrecked: true }],
      craters: 0,
      lost: {},
      theirLost: 4,
      theirTotal: 4,
      near: 0,
      sheltered: 0,
      homeless: 0,
      worth: 40_000,
    };
    expect(homeBattleFacts(report, 3, 1)).toMatchObject({
      outcome: 'repelled',
      decisive: 1,
      seatDown: false,
    });
    scoreHomeBattle(sim, n.id, report, 3, 1);
    const war = sim.state.war!.diplomacy!.wars.find((w) => w.with === n.id)!;
    expect(war.hold).toBeUndefined();
    expect(war.score).toBeGreaterThan(0);
  });
});

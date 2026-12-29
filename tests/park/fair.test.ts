import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { FAIR_LINE, lifeNotice } from '../../src/client/lifeNotices';
import { FUNFAIR, PARK, PARK_THING, type ParkKind } from '../../src/data/park';
import { checkCommand } from '../../src/sim/commandCheck';
import type { Command, CommandOk } from '../../src/sim/commands';
import { foresee } from '../../src/sim/foresee';
import { checkInvariants } from '../../src/sim/invariants';
import { snapTo, type ParkThing } from '../../src/sim/park/plan';
import type { SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { monthlyRates } from '../../src/sim/systems/economy';
import { parkReport } from '../../src/sim/systems/themePark';
import { gateRisk } from '../../src/tools/parkRisk';
import { connectPoint, newSim, road } from '../helpers';
import { runParkTown } from './parkSection';

/**
 * The travelling fair's present (docs/plans/first-ride.md): a city's first theme park goes up on the fair's old pitch,
 * its gate for less, and the first helter-skelter in it costs nothing; once, whatever is taken away, undone, saved or
 * shared.
 */

const SLIDE = PARK_THING.get('slide')!.cost;
const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));
const reload = (sim: Sim): Sim => Sim.fromSave(packed(sim));

/** A city where money matters, with an avenue and everything open. */
function city(cash = 60_000, sandbox = false): Sim {
  const sim = newSim({ seed: 'zoo', sandbox });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: cash - sim.state.treasury });
  return sim;
}
const must = (sim: Sim, cmd: Command, by = 0): CommandOk => {
  const dry = sim.preview(cmd, by);
  const was = sim.state.treasury;
  const r = sim.dispatch(cmd, by);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  // What it was said to cost, it costs; and that is what goes from the city's money.
  expect(dry.ok && dry.cost).toBe(r.cost);
  if (!sim.state.options.sandbox) expect(was - sim.state.treasury).toBeCloseTo(r.cost, 6);
  checkInvariants(sim);
  return r;
};
/** The gate where the field has most room. */
function gate(sim: Sim, by = 0): number {
  const c = connectPoint(sim);
  let best: { x: number; z: number; n: number } | null = null;
  for (let x = c.x + 80; x < c.x + 560; x += 20)
    for (const dz of [-20, 20]) {
      const r = sim.preview({ type: 'buildPark', x, z: c.z + dz });
      const n = r.ok ? (r.info!.squares as number[]).length : 0;
      if (n > (best?.n ?? 0)) best = { x, z: c.z + dz, n };
    }
  return must(sim, { type: 'buildPark', x: best!.x, z: best!.z }, by).created![0]!;
}
/** The first spot of the park that takes it, this far back or further. */
function spot(sim: Sim, kind: ParkKind, more: { gift?: true } = {}, back = 8): Command {
  for (let v = back; v < 100; v += 4)
    for (const way of [-1, 1])
      for (let u = 0; u < 60; u += 4) {
        const at = snapTo({ kind, turn: 0 }, u * way, v);
        const cmd: Command = { type: 'placeRide', kind, u: at.x, v: at.z, turn: 0, ...more };
        if (sim.preview(cmd).ok) return cmd;
      }
  throw new Error(`nowhere for ${kind}`);
}
const thing = (sim: Sim, r: CommandOk): ParkThing => sim.state.park!.things.get(r.created![0]!)!;
const waits = (sim: Sim): boolean => sim.parkData()?.present === true;

describe('the travelling fair', () => {
  it('leaves a helter-skelter with a city’s first gate, and says so before and after', () => {
    const sim = city();
    expect(sim.state.fair).toBeUndefined();
    const c = connectPoint(sim);
    const say = sim.preview({ type: 'buildPark', x: c.x + 200, z: c.z + 20 });
    expect(say.ok && say.info!.present).toBe(true);
    expect(say.ok && say.cost).toBe(FUNFAIR.gate);
    expect(sim.stats().gateCost).toBe(FUNFAIR.gate);
    sim.events = [];
    gate(sim);
    expect(sim.events.filter((e) => e.kind === 'fairLeft')).toHaveLength(1);
    expect(sim.state.fair).toBe('here');
    expect(waits(sim)).toBe(true);
    const told = lifeNotice({ kind: 'fairLeft', info: {} })!;
    expect(told).toMatchObject({ text: FAIR_LINE, toast: true, tone: 'ok' });
    expect(FAIR_LINE.length).toBeLessThan(115);
  });

  it('costs nothing at all to put up: not the ride, nor its path, nor level ground', () => {
    const sim = city(FUNFAIR.gate + 40);
    gate(sim);
    expect(sim.state.treasury).toBeCloseTo(40, 6);
    const r = must(sim, spot(sim, 'slide'));
    expect(r.cost).toBe(0);
    expect(r.info!.gift).toBe(true);
    expect(thing(sim, r)).toMatchObject({ kind: 'slide', cost: 0, gift: true });
    expect(sim.state.treasury).toBeCloseTo(40, 6);
    expect(sim.state.fair).toBe('gone');
    expect(waits(sim)).toBe(false);
    // (It has its keep like any other, and guests come for it.)
    const keep = monthlyRates(sim).parkCare!;
    must(sim, { type: 'removeRide', id: r.created![0]! });
    expect(monthlyRates(sim).parkCare! - keep).toBeGreaterThan(PARK_THING.get('slide')!.upkeep * 0.8);
  });

  it('is one helter-skelter: the next costs what it costs, and so does any other ride before it', () => {
    const sim = city(200_000);
    gate(sim);
    const teacups = must(sim, spot(sim, 'teacups'));
    expect(teacups.cost).toBeGreaterThanOrEqual(PARK_THING.get('teacups')!.cost);
    expect(waits(sim)).toBe(true);
    must(sim, spot(sim, 'slide'));
    const second = must(sim, spot(sim, 'slide'));
    expect(second.cost).toBeGreaterThanOrEqual(SLIDE);
    expect(thing(sim, second).gift).toBeUndefined();
  });

  it('never comes twice: not after it is taken away, nor with a second park', () => {
    const sim = city(200_000);
    const g = gate(sim);
    const r = must(sim, spot(sim, 'slide'));
    // Nothing back for it, now or later.
    expect(must(sim, { type: 'removeRide', id: r.created![0]! }).cost).toBeCloseTo(0, 9);
    expect(must(sim, spot(sim, 'slide')).cost).toBeGreaterThanOrEqual(SLIDE);
    must(sim, { type: 'removeRide', id: g });
    expect(sim.state.park).toBeUndefined();
    // (Nor is the second gate the fair's.)
    expect(sim.stats().gateCost).toBe(PARK.cost);
    const again = gate(sim);
    const second = sim.state.park!.things.get(again)!;
    expect(second.cost).toBe(PARK.cost);
    expect(second.gift).toBeUndefined();
    expect(waits(sim)).toBe(false);
    expect(must(sim, spot(sim, 'slide')).cost).toBeGreaterThanOrEqual(SLIDE);
  });

  it('waits for the next gate, where the first was closed before it was put up', () => {
    const sim = city(200_000);
    // (What comes back for a gate is of what it cost.)
    expect(must(sim, { type: 'removeRide', id: gate(sim) }).cost).toBe(-FUNFAIR.gate);
    expect(waits(sim)).toBe(false);
    gate(sim);
    expect(waits(sim)).toBe(true);
    expect(must(sim, spot(sim, 'slide')).cost).toBe(0);
  });

  it('comes back with an undo and goes with a redo, and the city’s money stays where it was', () => {
    const sim = city(100_000);
    const none = sim.hash();
    gate(sim);
    const before = sim.state.treasury;
    must(sim, spot(sim, 'slide'));
    must(sim, { type: 'undo' });
    expect(sim.state.fair).toBe('here');
    expect(waits(sim)).toBe(true);
    must(sim, { type: 'redo' });
    expect(sim.state.fair).toBe('gone');
    expect(sim.state.treasury).toBeCloseTo(before, 6);
    must(sim, { type: 'undo' });
    must(sim, { type: 'undo' });
    // (As if no gate had ever stood: the key itself is gone.)
    expect('fair' in sim.state).toBe(false);
    expect(sim.state.park).toBeUndefined();
    expect(none).toBe(sim.hash());
  });
});

describe('a town that can’t pay for the gate yet', () => {
  it('is told what it costs that town, first or not', () => {
    const c = (sim: Sim): Command => ({
      type: 'buildPark',
      x: connectPoint(sim).x + 200,
      z: connectPoint(sim).z + 20,
    });
    const poor = city(FUNFAIR.gate - 1);
    const r = poor.preview(c(poor));
    expect(r.ok ? 'fine' : [r.reason, r.info!.cost]).toEqual(['Not enough money', FUNFAIR.gate]);
    poor.state.fair = 'gone';
    poor.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000 });
    const later = poor.preview(c(poor));
    expect(later.ok ? 'fine' : later.info!.cost).toBe(PARK.cost);
  });
});

describe('the present in a city that friends share', () => {
  /** Ada is 1 and Sam 2. */
  const shared = (): Sim => {
    const sim = city(100_000);
    sim.setHistoryState([]);
    sim.shared = true;
    return sim;
  };

  it('is one, whoever puts it up: a redo finds it taken', () => {
    const sim = shared();
    gate(sim, 1);
    must(sim, spot(sim, 'slide'), 1);
    must(sim, { type: 'undo' }, 1);
    // (Not where Ada had it: her own spot is free still.)
    must(sim, spot(sim, 'slide', {}, 36), 2);
    const before = sim.hash();
    const r = sim.dispatch({ type: 'redo' }, 1);
    expect(r.ok ? 'done' : r.reason).toMatch(/present stands somewhere else/);
    expect(sim.hash()).toBe(before);
    expect([...sim.state.park!.things.values()].filter((t) => t.gift && t.kind === 'slide')).toHaveLength(1);
  });

  it('is never paid for by whoever was shown “Free” and came second', () => {
    const sim = shared();
    gate(sim, 1);
    const [a, b] = [spot(sim, 'slide', { gift: true }), spot(sim, 'slide', { gift: true })];
    must(sim, a, 1);
    const before = sim.state.treasury;
    const r = sim.dispatch(b, 2);
    expect(r.ok ? 'done' : r.reason).toMatch(/A friend has put the fair’s present up already/);
    expect(sim.state.treasury).toBe(before);
    // (The wish comes through the room's door as it is, and nothing else does.)
    expect(checkCommand(a)).toEqual({ cmd: a });
    const { gift: _, ...plain } = a as Extract<Command, { type: 'placeRide' }>;
    expect(checkCommand({ ...plain, gift: 1 })).toEqual({ cmd: plain });
  });

  it('is on the presser’s own page before the city has answered', () => {
    const sim = shared();
    gate(sim, 1);
    const cmd = spot(sim, 'slide', { gift: true });
    const seen = foresee(sim, [{ ref: 1, cmd, by: 1 }], 1, sim.stats(true))!;
    expect(seen.cost).toBe(0);
    expect(seen.part.park?.present ?? false).toBe(false);
    expect(seen.part.park?.things.some((t) => t.kind === 'slide' && t.gift)).toBe(true);
    expect(waits(sim)).toBe(true);
  });
});

describe('saves', () => {
  it('keep the present, put up or not, and what it cost', () => {
    const sim = city(100_000);
    gate(sim);
    const early = reload(sim);
    expect(early.state.fair).toBe('here');
    expect(waits(early)).toBe(true);
    const gates = [...early.state.park!.things.values()].filter((t) => t.kind === 'gate');
    expect(gates).toMatchObject([{ cost: FUNFAIR.gate, gift: true }]);
    const r = must(sim, spot(sim, 'slide'));
    const late = reload(sim);
    expect(late.state.fair).toBe('gone');
    expect(late.state.park!.things.get(r.created![0]!)).toMatchObject({ cost: 0, gift: true });
    expect(checksum(late)).toBe(checksum(reload(late)));
    // Nothing back for it after a load, either.
    expect(must(late, { type: 'removeRide', id: r.created![0]! }).cost).toBeCloseTo(0, 9);
    expect(parkReport(late)!.things.some((t) => t.id === r.created![0]!)).toBe(false);
  });

  it('from before the fair: a present for a city without a park, none for one that has its park already', () => {
    const none = city(100_000);
    const old = packed(none);
    expect('fair' in (old.state as object)).toBe(false);
    const sim = Sim.fromSave(old);
    gate(sim);
    expect(waits(sim)).toBe(true);

    // (As such a save was written: a park, and no word of a fair.)
    const has = city(200_000);
    gate(has);
    const file = packed(has);
    delete (file.state as { fair?: string }).fair;
    const was = Sim.fromSave(file);
    for (const t of was.state.park!.things.values()) if (t.kind === 'gate') delete t.gift;
    expect('fair' in was.state).toBe(false);
    expect(waits(was)).toBe(false);
    expect(must(was, spot(was, 'slide')).cost).toBeGreaterThanOrEqual(SLIDE);
    expect('fair' in was.state).toBe(false);
    // Nor for its second park, after the first is closed for good.
    const g = [...was.state.park!.things.values()].find((t) => t.kind === 'gate')!.id;
    must(was, { type: 'removeRide', id: g });
    gate(was);
    expect(waits(was)).toBe(false);
  });

  it('that were tampered with have no other ride for nothing', () => {
    const sim = city(200_000);
    gate(sim);
    must(sim, spot(sim, 'slide'));
    must(sim, spot(sim, 'teacups'));
    const bad = reload(sim);
    Object.assign(bad.state, { fair: 'everywhere' });
    for (const t of bad.state.park!.things.values()) Object.assign(t, { gift: true, cost: 0 });
    const back = reload(bad);
    expect('fair' in back.state).toBe(false);
    const teacups = [...back.state.park!.things.values()].find((t) => t.kind === 'teacups')!;
    expect(teacups.gift).toBeUndefined();
    expect(teacups.cost).toBe(PARK_THING.get('teacups')!.cost);
    expect(waits(back)).toBe(false);
  });
});

it('is in the town every browser plays through: up for nothing, taken back, up again, and the next one paid for', () => {
  const out = runParkTown((_, r) => r);
  expect(out.filter((l) => /^(nowhere|no room)/.test(l))).toEqual([]);
  const costs = (cmd: string) => out.filter((l) => l.startsWith(cmd)).map((l) => Number(l.split(' ')[1]));
  expect(costs('buildPark')[0]).toBe(FUNFAIR.gate);
  const [present, next] = costs('placeRide').slice(-2);
  expect(present).toBe(0);
  expect(next).toBeGreaterThanOrEqual(PARK_THING.get('slide')!.cost);
}, 120_000);

describe('where there is no present', () => {
  it('a sandbox, where money is no matter, keeps no count of one', () => {
    const sim = city(0, true);
    gate(sim);
    expect('fair' in sim.state).toBe(false);
    expect(waits(sim)).toBe(false);
    expect(must(sim, spot(sim, 'slide')).info!.gift).toBeUndefined();
  });

  it('a city without a park has no word of one', () => {
    const sim = city();
    for (let k = 0; k < 200; k++) sim.step();
    expect('fair' in sim.state).toBe(false);
    expect('fair' in (packed(sim).state as object)).toBe(false);
  });
});

describe('the gate’s question', () => {
  it('has nothing to say of the price of a first ride where the fair leaves one', () => {
    const town = { treasury: PARK.cost + 40, netMonthly: 900, sandbox: false };
    expect(gateRisk(town, PARK.cost)?.words).toMatch(/cheapest costs \$12,000/);
    expect(gateRisk(town, PARK.cost, true)).toBeNull();
    // (A town that loses money hears that all the same.)
    expect(gateRisk({ ...town, netMonthly: -500 }, PARK.cost, true)).toMatchObject({ bad: true });
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scatterPiers } from '../scripts/dev/ferries';
import { decodeSave } from '../src/client/saves';
import type { WeatherKind } from '../src/data/climate';
import { lifeReady } from '../src/data/cityLife';
import { BEACH, FERRY, MOORINGS } from '../src/data/waterLife';
import { ALL_PRESETS, GRID_CELL, GRID_RES, SHORE_HEIGHT } from '../src/data/world';
import { ledgerLabel } from '../src/data/economy';
import { checkInvariants } from '../src/sim/invariants';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { advise } from '../src/sim/systems/advisors';
import { ferryLines, ferryPiers, ferryTrouble, ferryWays, pierLanding } from '../src/sim/systems/ferries';
import { monthlyRates } from '../src/sim/systems/economy';
import {
  beachCells,
  beachMood,
  beachUse,
  repairShore,
  sandyCell,
  shoreValue,
  waterHour,
  waterVisitors,
  type WaterReport,
} from '../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH, ticksUntilHour } from '../src/sim/time';
import type { Building } from '../src/sim/world/buildings';
import { awayDir, berth, type Civic } from '../src/sim/world/civic';
import { sandyRun } from './lockstep/waterSection';
import { newSim, road } from './helpers';
import { islandTown, placeOnShore, riverTown, shoreStreet } from './waterTown';

/**
 * Life on the water (City Life, feature 4): ferries, the beach, and the buildings on the shore. (A build with
 * the feature off knows no pier or marina, so there is none to test; the sand is the sim's either way.)
 */

function shoreTown(): { sim: Sim; shore: { x: number; z: number }[] } {
  const sim = newSim({ seed: 'port', preset: 'coast', disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  return { sim, shore: sandyRun(sim) };
}
const paint = (points: { x: number; z: number }[], on = true, radius = 20, stroke?: number): Command => ({
  type: 'paintBeach',
  on,
  area: { kind: 'brush', points, radius },
  ...(stroke !== undefined ? { stroke } : {}),
});

/** A seaport on this map's shore, its back to deep water, put straight into the city (no road), or null. */
function seaportHere(sim: Sim): Civic | null {
  for (const angle of [Math.PI / 2, 0])
    for (const side of [1, -1] as const)
      for (let z = 420; z < 1640; z += 20)
        for (let x = 420; x < 1640; x += 20) {
          const c = { id: 0, def: 'seaport', x, z, angle, side };
          const away = awayDir(angle, side);
          const dry = [0, -90, 90].every(
            (d) =>
              sim.terrain.heightAt(
                x + Math.cos(angle) * d - away.x * 30,
                z + Math.sin(angle) * d - away.z * 30,
              ) > 1,
          );
          if (!dry || !berth(sim, c)) continue;
          const civic = {
            ...c,
            id: sim.state.nextId++,
            y: 1,
            access: { seg: 0, s: 0 },
            damage: 0,
            flooded: false,
            modules: [],
          };
          sim.state.civics.set(civic.id, civic as unknown as Civic);
          return civic as unknown as Civic;
        }
  return null;
}

describe('the beach', () => {
  it('is painted on the sand the brush covers, paid for by the cell, and shown to the page', () => {
    const { sim, shore } = shoreTown();
    sim.collectFrame();
    const before = sim.state.treasury;
    const asked = sim.preview(paint(shore));
    expect('beach' in sim.state).toBe(false);
    const r = sim.dispatch(paint(shore));
    expect(r).toEqual(asked);
    const n = beachCells(sim.state.beach);
    expect(n).toBeGreaterThan(5);
    expect(r).toMatchObject({ ok: true, cost: n * BEACH.cost, info: { cells: n } });
    expect(sim.state.treasury).toBe(before - n * BEACH.cost);
    expect(sim.state.economy.month.beaches).toBe(-n * BEACH.cost);
    for (let k = 0; k < GRID_RES * GRID_RES; k++)
      if (sim.state.beach![k]) expect(sandyCell(sim, k)).toBe(true);
    checkInvariants(sim);
    const frame = sim.collectFrame();
    expect(frame.beach).toEqual(sim.state.beach);
    expect(frame.beach).not.toBe(sim.state.beach);
    expect(sim.collectFrame().beach).toBeUndefined();
    expect(sim.snapshot().beach).toEqual(sim.state.beach);
    expect(sim.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Already a beach' });
    expect((sim.query({ type: 'water' }) as WaterReport).beach).toBe(n);
  });

  it('goes only where there is sand by the water, once the town is big enough, with the money for it', () => {
    const { sim, shore } = shoreTown();
    expect(sim.dispatch(paint([{ x: 300, z: 1000 }]))).toMatchObject({
      ok: false,
      reason: 'Too far from the water for a beach',
    });
    for (const radius of [0, 5, 81, NaN])
      expect(sim.dispatch(paint(shore, true, radius))).toMatchObject({ ok: false, reason: 'Invalid brush' });
    expect(sim.dispatch(paint(shore, false))).toMatchObject({ ok: false, reason: 'No beach here' });
    const village = newSim({ seed: 'port', preset: 'coast' });
    expect(village.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Unlocks at 800 residents' });
    sim.state.treasury = 10;
    sim.state.economy.monthStartTreasury = 10;
    sim.state.economy.month = {};
    expect(sim.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Not enough money' });
    expect('beach' in sim.state).toBe(false);
  });

  it('is undone cell by cell, a drag in one step, down to no beach at all', () => {
    const { sim, shore } = shoreTown();
    const before = sim.hash();
    const [a, b] = shore as [{ x: number; z: number }, { x: number; z: number }];
    const mid = { x: a.x, z: (a.z + b.z) / 2 };
    expect(sim.dispatch(paint([a, mid], true, 20, 1)).ok).toBe(true);
    expect(sim.dispatch(paint([mid, b], true, 20, 1)).ok).toBe(true);
    const whole = sim.state.beach!.slice();
    expect(sim.history.undo).toHaveLength(1);
    expect(sim.stats().undoLabel).toBe('beach');
    sim.collectFrame();
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect('beach' in sim.state).toBe(false);
    expect(sim.hash()).toBe(before);
    expect(sim.collectFrame().beach).toBeNull();
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.state.beach).toEqual(whole);
    // Taking up the last of it leaves no key either, and undoing that brings it back.
    expect(sim.dispatch(paint(shore, false, BEACH.brush.max)).ok).toBe(true);
    expect('beach' in sim.state).toBe(false);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.beach).toEqual(whole);
    checkInvariants(sim);
  });

  it('undoing one player’s strip leaves another’s sand alone', () => {
    const { sim, shore } = shoreTown();
    const [a, b] = shore as [{ x: number; z: number }, { x: number; z: number }];
    sim.dispatch(paint([a]), 1);
    const first = beachCells(sim.state.beach);
    sim.dispatch(paint([b]), 2);
    const both = beachCells(sim.state.beach);
    expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
    expect(beachCells(sim.state.beach)).toBe(both - first);
    const at = Math.floor(b.z / GRID_CELL) * GRID_RES + Math.floor(b.x / GRID_CELL);
    expect(sim.state.beach![at]).toBe(1);
  });

  it('is kept up month by month at the parks’ funding', () => {
    const { sim, shore } = shoreTown();
    expect(monthlyRates(sim).beaches).toBeUndefined();
    sim.dispatch(paint(shore));
    const n = beachCells(sim.state.beach);
    expect(monthlyRates(sim).beaches).toBeCloseTo(-n * BEACH.upkeep * sim.upkeepScale(), 6);
    sim.dispatch({ type: 'setFunding', dept: 'parks', pct: 50 });
    expect(monthlyRates(sim).beaches).toBeCloseTo((-n * BEACH.upkeep * sim.upkeepScale()) / 2, 6);
    expect(ledgerLabel('beaches')).toBe('Beaches');
    sim.advance(TICKS_PER_MONTH);
    checkInvariants(sim);
  });
});

describe('what a beach does', () => {
  /** July at an hour, under a sky: the calendar is moved, the systems then run on it. */
  const at = (sim: Sim, month: number, hour: number) => {
    // (Every city is founded in March, at `START_TICK_OFFSET` into its first day.)
    const want = ((month - 2 + 12) % 12) * TICKS_PER_MONTH + ticksUntilHour(0, hour);
    sim.state.tick = want;
  };
  const sky = (sim: Sim, kind: WeatherKind, strength = 1) => {
    sim.state.weather.offset = 0;
    return sim.dispatch({ type: 'cheat', cheat: 'weather', kind, strength, hours: 40 });
  };
  const visitors = (sim: Sim) => {
    waterHour(sim);
    return Math.round(waterVisitors(sim));
  };

  it('fills on a hot day and empties in the cold, the rain, a storm and the dark', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    at(sim, 6, 13);
    sky(sim, 'clear');
    const fine = visitors(sim);
    expect(fine).toBeGreaterThan(sim.state.shore!.open * BEACH.visitors * 0.5);
    sky(sim, 'heat');
    expect(visitors(sim)).toBe(sim.state.shore!.open * BEACH.visitors);
    sky(sim, 'rain', 0.4);
    const wet = visitors(sim);
    expect(wet).toBeLessThan(fine * 0.2);
    sky(sim, 'storm');
    expect(visitors(sim)).toBe(0);
    sky(sim, 'clear');
    at(sim, 6, 2);
    expect(visitors(sim)).toBe(0);
    at(sim, 0, 13);
    sky(sim, 'clear');
    expect(visitors(sim)).toBe(0);
  });

  it('lifts the homes and the land beside it, less in winter, and nothing far off', () => {
    const { sim, shore } = shoreTown();
    const mid = { x: shore[0]!.x - 60, z: (shore[0]!.z + shore[1]!.z) / 2 };
    const home = (x: number, z: number) => ({ x, z }) as Building;
    expect(beachMood(sim, home(mid.x, mid.z))).toBe(0);
    expect(shoreValue(sim)).toBeNull();
    sim.dispatch(paint(shore));
    at(sim, 6, 13);
    sky(sim, 'clear');
    waterHour(sim);
    const summer = beachMood(sim, home(mid.x, mid.z));
    expect(summer).toBeGreaterThan(BEACH.mood * 0.4);
    expect(summer).toBeLessThanOrEqual(BEACH.mood);
    expect(beachMood(sim, home(mid.x - BEACH.walk - 60, mid.z))).toBe(0);
    at(sim, 0, 13);
    sky(sim, 'clear');
    const winter = beachMood(sim, home(mid.x, mid.z));
    expect(winter).toBeGreaterThan(0);
    expect(winter).toBeLessThan(summer / 2);
    const value = shoreValue(sim)!;
    const cell = (x: number, z: number) => Math.floor(z / GRID_CELL) * GRID_RES + Math.floor(x / GRID_CELL);
    expect(value[cell(mid.x, mid.z)]).toBeGreaterThan(BEACH.value * 0.4);
    expect(value[cell(mid.x - BEACH.valueReach - 60, mid.z)]).toBe(0);
    for (const v of value) expect(v).toBeLessThanOrEqual(BEACH.value + 1e-6);
  });

  it('is emptied by dirty water, says so once, and opens again when it is clean', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    at(sim, 6, 13);
    sky(sim, 'clear');
    sim.collectFrame();
    const said = () => (sim.collectFrame().events ?? []).map((e) => e.kind).filter((k) => /^beach/.test(k));
    const fine = visitors(sim);
    expect(said()).toEqual([]);
    // Pollution over the sand, as an outflow or a works leaves it.
    sim.state.groundPollution.fill(0.6);
    expect(visitors(sim)).toBe(0);
    expect(sim.state.shore).toMatchObject({ foul: true, open: 0 });
    const frame = sim.collectFrame();
    expect(frame.events!.filter((e) => e.kind === 'beachDirty')).toHaveLength(1);
    expect(new Set(frame.beach!)).toEqual(new Set([0, 2]));
    expect(beachMood(sim, { x: shore[0]!.x - 60, z: shore[0]!.z } as Building)).toBe(0);
    expect(shoreValue(sim)).toBeNull();
    waterHour(sim);
    expect(said()).toEqual([]);
    expect(sim.query({ type: 'water' })).toMatchObject({ foul: true, open: 0, crowd: 0, visitors: 0 });
    checkInvariants(sim);
    sim.state.groundPollution.fill(0);
    expect(visitors(sim)).toBe(fine);
    expect(said()).toEqual(['beachClean']);
    expect(sim.state.shore!.foul).toBeUndefined();
  });

  it('a sewage outflow by the sand closes the cells near it at once', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    const all = beachUse(sim).open.length;
    const id = sim.state.nextId++;
    const pipe = { id, def: 'outflow', ...shore[0]!, damage: 0, flooded: false, modules: [] };
    sim.state.civics.set(id, pipe as unknown as Civic);
    const use = beachUse(sim);
    expect(use.dirty.length).toBeGreaterThan(0);
    expect(use.open.length + use.dirty.length).toBe(all);
    for (const k of use.dirty) {
      const d = Math.hypot(
        ((k % GRID_RES) + 0.5) * 16 - pipe.x,
        (Math.floor(k / GRID_RES) + 0.5) * 16 - pipe.z,
      );
      expect(d).toBeLessThan(BEACH.outflow);
    }
  });

  it('a road over the sand takes its cells out of use and leaves them painted', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    const n = beachCells(sim.state.beach);
    const z = (shore[0]!.z + shore[1]!.z) / 2;
    const x = shore[0]!.x;
    road(sim, [
      { x: x - 90, z },
      { x, z },
    ]);
    const use = beachUse(sim);
    expect(use.built.length).toBeGreaterThan(0);
    expect(use.open.length).toBe(n - use.built.length);
    expect(beachCells(sim.state.beach)).toBe(n);
    waterHour(sim);
    expect(sim.state.shore!.open).toBe(use.open.length);
    expect([...sim.collectFrame().beach!].filter((v) => v === 3)).toHaveLength(use.built.length);
  });

  it('sand that is built over is no beach to walk to, with another open far away', () => {
    const { sim, shore } = shoreTown();
    const mid = { x: shore[0]!.x - 60, z: (shore[0]!.z + shore[1]!.z) / 2 };
    const mood = () => {
      waterHour(sim);
      return beachMood(sim, mid as Building);
    };
    at(sim, 6, 13);
    sky(sim, 'clear');
    sim.dispatch(paint(shore));
    const cells = beachUse(sim).open;
    const by = mood();
    expect(by).toBeGreaterThan(0);
    // One stretch on the far side of the map, and the near sand under a road, a city building, or a hill.
    const middleOf = (k: number) => ({
      x: ((k % GRID_RES) + 0.5) * GRID_CELL,
      z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL,
    });
    const away = (k: number) => Math.hypot(middleOf(k).x - mid.x, middleOf(k).z - mid.z);
    let far = -1;
    for (let k = 0; k < GRID_RES * GRID_RES; k++)
      if (away(k) > Math.max(BEACH.walk + 60, far < 0 ? 0 : away(far)) && sandyCell(sim, k)) far = k;
    sim.dispatch({
      type: 'paintBeach',
      on: true,
      area: { kind: 'brush', points: [middleOf(far)], radius: 8 },
    });
    expect(mood()).toBeCloseTo(by, 9);
    const over = middleOf(cells[Math.floor(cells.length / 2)]!);
    const park = { id: 9_999, def: 'park_large', ...over, y: 1, angle: 0, side: 1, access: null };
    sim.addCivic({ ...park, damage: 0, flooded: false, modules: [] } as unknown as Civic);
    const less = mood();
    expect(less).toBeLessThan(by);
    sim.removeCivic(9_999);
    expect(mood()).toBeCloseTo(by, 9);
    for (let n = 0; n < 14; n++)
      for (const k of cells)
        sim.dispatch({ type: 'terraform', mode: 'raise', points: [middleOf(k)], radius: 30, stroke: 5 });
    expect(beachUse(sim).open).toEqual([far]);
    expect(sim.state.shore!.foul).toBeUndefined();
    expect(mood()).toBe(0);
  });

  it('ground raised far under the sand is no beach; put back, it is again', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    waterHour(sim);
    const n = beachCells(sim.state.beach);
    expect(sim.state.shore!.open).toBe(n);
    const mid = shore[Math.floor(shore.length / 2)]!;
    sim.collectFrame();
    for (let k = 0; k < 12; k++) {
      const up: Command = { type: 'terraform', mode: 'raise', points: [mid], radius: 40, stroke: 9 };
      expect(sim.dispatch(up).ok).toBe(true);
    }
    // (Told at once, not on the hour: the city may be paused.)
    expect(sim.collectFrame().beach!.filter((v) => v === 3).length).toBe(beachUse(sim).built.length);
    expect(beachUse(sim).built.length).toBeGreaterThan(1);
    expect(beachCells(sim.state.beach)).toBe(n);
    expect(sim.terrain.heightAt(mid.x, mid.z)).toBeGreaterThan(BEACH.maxHeight + 3);
    waterHour(sim);
    expect(sim.state.shore!.open).toBe(n - beachUse(sim).built.length);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(beachUse(sim).built).toEqual([]);
    expect(beachUse(sim).open).toHaveLength(n);
  });

  it('leaves nothing behind when it is taken up, and a save’s made-up figures are dropped', () => {
    const { sim, shore } = shoreTown();
    sim.dispatch(paint(shore));
    waterHour(sim);
    expect('shore' in sim.state).toBe(true);
    const save = JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>;
    expect(Sim.fromSave(save).state.shore).toEqual(sim.state.shore);
    for (const bad of [null, 'x', { open: -1, dirty: 0 }, { open: 1.5, dirty: 0 }, []])
      expect(repairShore(bad)).toBeUndefined();
    expect(repairShore({ open: 3, dirty: 1, foul: 'yes', sailed: -4, more: 1 })).toEqual({
      open: 3,
      dirty: 1,
    });
    sim.dispatch(paint(shore, false, BEACH.brush.max));
    waterHour(sim);
    expect('shore' in sim.state).toBe(false);
  });
});

describe.skipIf(!lifeReady('water'))('the marina and the fishing pier', () => {
  it('stand on a shore, bring visitors, and the marina’s moorings pay', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const { banks } = riverTown(sim);
    const marina = placeOnShore(sim, 'marina', banks[0]!);
    const pier = placeOnShore(sim, 'fishingpier', banks[1]!);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 30 });
    sim.advance(60);
    expect(sim.query({ type: 'water' })).toMatchObject({ marinas: 1, fishingPiers: 1 });
    const pay = MOORINGS.berths * MOORINGS.fee * MOORINGS.taken.spring;
    expect(monthlyRates(sim).moorings).toBeCloseTo(pay, 6);
    expect(ledgerLabel('moorings')).toBe('Marina moorings');
    const details = sim.civicDetails(marina)!;
    expect(details.leisure).toMatchObject({ kind: 'marina', most: 180, moorings: Math.round(pay) });
    expect(sim.civicDetails(pier)!.leisure).toMatchObject({ kind: 'fishingpier', most: 45, moorings: 0 });
    expect(details.leisure!.visitors).toBeGreaterThan(0);
    expect(waterVisitors(sim)).toBeGreaterThan(0);
    // One in a town with no road to it brings nobody; one under repair earns nothing.
    sim.state.civics.get(marina)!.damage = 10;
    expect(monthlyRates(sim).moorings).toBeUndefined();
  });
});

describe.skipIf(!lifeReady('water'))('ferries', () => {
  const ferries = (sim: Sim) => sim.lines().filter((l) => l.mode === 'ferry');
  /** The highest ground under a way (m), looked for every metre. */
  const shallowest = (sim: Sim, path: { x: number; z: number }[]) => {
    let worst = -Infinity;
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, b] = [path[i]!, path[i + 1]!];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)));
      for (let k = 0; k <= n; k++)
        worst = Math.max(
          worst,
          sim.terrain.heightAt(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n),
        );
    }
    return worst;
  };

  it('a city without piers has none, and asks nothing of its lines', () => {
    const { sim } = shoreTown();
    expect(ferryPiers(sim)).toEqual([]);
    expect(ferryLines(sim)).toEqual([]);
    expect(sim.query({ type: 'water' })).toMatchObject({
      piers: 0,
      lines: 0,
      riders: 0,
      beach: 0,
      marinas: 0,
    });
    sim.advance(TICKS_PER_MONTH / 12);
    expect('shore' in sim.state).toBe(false);
  });

  it('keep to deep water on every kind of map, turning on curves', () => {
    for (const preset of ALL_PRESETS)
      for (const seed of ['f0', 'f1', 'f2']) {
        const sim = newSim({ seed, preset: preset.id });
        scatterPiers(sim, 8, seed);
        for (const way of ferryWays(sim)) {
          expect(shallowest(sim, way.path), `${preset.id} ${seed}`).toBeLessThanOrEqual(FERRY.depth);
          expect(way.dist).toHaveLength(way.piers.length);
          expect([...way.dist].sort((a, b) => a - b)).toEqual(way.dist);
          let gone = 0;
          for (let i = 0; i + 1 < way.path.length; i++) {
            const [a, b, c] = [way.path[i]!, way.path[i + 1]!, way.path[i + 2]];
            const step = Math.hypot(b.x - a.x, b.z - a.z);
            gone += step;
            expect(step).toBeLessThan(8.1);
            // (A pier it calls at on the way it leaves as it came: that is the only place it turns back.)
            if (!c || way.dist.some((d) => Math.abs(d - gone) < 6)) continue;
            const turn = Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x);
            const deg = (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180) / Math.PI;
            expect(deg, `${preset.id} ${seed} at ${Math.round(gone)} m`).toBeLessThan(70);
          }
          expect(gone).toBeCloseTo(way.dist[way.dist.length - 1]!, 0);
        }
      }
  });

  it('two waters, two lines; a lone pier has none, and is told why', () => {
    const sim = newSim({ seed: 'f0', preset: 'lakes' });
    const piers = scatterPiers(sim, 8, 'f0');
    const ways = ferryWays(sim);
    expect(ways.length).toBeGreaterThan(1);
    const seen = ways.flatMap((w) => w.piers.map((p) => p.id));
    expect(new Set(seen).size).toBe(seen.length);
    // All but one of a line's piers gone: the last has nowhere to go.
    const [last, ...others] = ways[0]!.piers;
    for (const c of others) sim.state.civics.delete(c.id);
    expect(ferryWays(sim)).toHaveLength(ways.length - 1);
    expect(ferryTrouble(sim, last!)).toMatch(/No other pier can be reached/);
    for (const c of piers) if (c.id !== last!.id) sim.state.civics.delete(c.id);
    expect(ferryTrouble(sim, last!)).toMatch(/build a second pier/);
  });

  it('a pier flooded, damaged or bulldozed stops the line, and it runs again when it can', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const town = riverTown(sim);
    const [a, b] = town.piers() as [number, number];
    expect(ferries(sim)).toHaveLength(1);
    expect(sim.civicDetails(a)!.transit).toMatchObject({ mode: 'ferry', stops: 2, why: null });
    sim.state.civics.get(b)!.flooded = true;
    sim.civicStatusChanged(b);
    expect(ferries(sim)).toHaveLength(0);
    expect(sim.civicDetails(b)!.transit!.why).toMatch(/water has gone down/);
    // (The one that works doesn't ask for a second: there is one, and it will be back.)
    expect(sim.civicDetails(a)!.transit!.why).toMatch(
      /pier across the water is being repaired or under water/,
    );
    expect(advise(sim).some((x) => x.title === 'A pier with no ferry')).toBe(true);
    sim.state.civics.get(b)!.flooded = false;
    sim.civicStatusChanged(b);
    expect(ferries(sim)).toHaveLength(1);
    expect(advise(sim).some((x) => x.title === 'A pier with no ferry')).toBe(false);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: b } }).ok).toBe(true);
    expect(ferries(sim)).toHaveLength(0);
  });

  it('goes round the ship at a seaport’s berth, not through it', () => {
    let lines = 0;
    for (const preset of ['coast', 'river', 'islands'] as const)
      for (const seed of ['port', 'f1', 'f4']) {
        const sim = newSim({ seed, preset, disasters: false });
        const port = seaportHere(sim);
        if (!port) continue;
        const along = { x: Math.cos(port.angle), z: Math.sin(port.angle) };
        const away = awayDir(port.angle, port.side);
        // Two piers up and down the shore from it, so the way between them goes past its berth.
        for (const d of [-230, 230]) {
          const c = { ...port, id: sim.state.nextId++, def: 'ferrypier' };
          c.x += along.x * d;
          c.z += along.z * d;
          for (let k = 0; k < 80 && !pierLanding(sim, c); k++) {
            const step = sim.terrain.heightAt(c.x, c.z) < 0.5 ? -4 : 4;
            c.x += away.x * step;
            c.z += away.z * step;
          }
          if (pierLanding(sim, c)) sim.state.civics.set(c.id, c);
        }
        const [way] = ferryWays(sim);
        if (!way) continue;
        lines++;
        const at = berth(sim, port)!;
        for (const p of way.path) {
          const [dx, dz] = [p.x - at.x, p.z - at.z];
          // A ship's middle lies 12 m out from the berth; it is 60 m from there to its bow and 9 to its side.
          const on = Math.max(0, Math.abs(dx * along.x + dz * along.z) - 60);
          const out = Math.max(0, Math.abs(dx * away.x + dz * away.z - 12) - 9);
          expect(Math.hypot(on, out), `${preset} ${seed}`).toBeGreaterThan(4);
        }
      }
    expect(lines).toBeGreaterThan(2);
  });

  it('goes under a bridge midway between its piers, square to it', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const town = riverTown(sim);
    // One pier either side of the bridge, on the same bank.
    const north = placeOnShore(sim, 'ferrypier', town.banks[1]!);
    const south = placeOnShore(sim, 'ferrypier', town.south);
    const [way] = ferryWays(sim);
    expect(way!.piers.map((p) => p.id).sort()).toEqual([north, south].sort());
    expect(shallowest(sim, way!.path)).toBeLessThanOrEqual(FERRY.depth);
    let under = 0;
    for (const id of town.bridge) {
      const curve = sim.net.curve(id);
      const half = sim.net.halfWidth(id);
      for (let i = 0; i + 1 < way!.path.length; i++) {
        const p = way!.path[i]!;
        const on = curve.project(p);
        if (on.d > half || on.s < 1 || on.s > curve.length - 1) continue;
        under++;
        // The road's piers stand 12, 36, 60 … metres along it.
        const off = Math.abs(((((on.s - 12) % 24) + 24) % 24) - 12);
        expect(off, `${on.s} m along`).toBeLessThan(1.5);
      }
    }
    expect(under).toBeGreaterThan(0);
  });

  it('a ferry takes cars off the bridge beside it, and the first one is news', () => {
    // Homes west, jobs east, and one narrow bridge between them.
    const sim = newSim({ seed: 'd', disasters: false });
    const town = riverTown(sim);
    sim.advance(5 * TICKS_PER_MONTH);
    sim.finishMatching();
    const control = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
    sim.collectFrame();
    const [first] = town.piers();
    const events: string[] = [];
    for (let m = 0; m < 2; m++) {
      sim.advance(TICKS_PER_MONTH);
      events.push(...(sim.collectFrame().events ?? []).map((e) => e.kind));
    }
    control.advance(2 * TICKS_PER_MONTH);
    const cars = (s: Sim) => town.bridge.reduce((n, id) => n + (s.state.traffic.get(id) ?? 0), 0);
    const [line] = ferries(sim);
    const riders = sim.state.transit.riders.get(line!.depot) ?? 0;
    expect(line!.stops).toContain(first);
    expect(cars(control)).toBeGreaterThan(1_500);
    expect(riders).toBeGreaterThan(300);
    expect(cars(sim)).toBeLessThan(cars(control) * 0.9);
    expect(events.filter((k) => k === 'ferryStarted')).toHaveLength(1);
    expect((sim.query({ type: 'water' }) as WaterReport).riders).toBe(riders);
    // The way it goes reaches the page, and it plays on the same from a save.
    expect(sim.transitData().lines.find((l) => l.mode === 'ferry')!.path).toEqual(line!.path);
    sim.finishMatching();
    const again = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
    expect(again.hash()).toBe(sim.hash());
    again.advance(TICKS_PER_MONTH);
    sim.advance(TICKS_PER_MONTH);
    expect(again.hash()).toBe(sim.hash());
  }, 60_000);

  it('one runs between two of a real map’s islands, and saves the bridge between them its cars', () => {
    const sim = newSim({ seed: 'isle72', preset: 'islands', disasters: false });
    const town = islandTown(sim);
    sim.advance(5 * TICKS_PER_MONTH);
    sim.finishMatching();
    const control = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
    const [a, b] = town.piers().map((id) => sim.state.civics.get(id)!) as [Civic, Civic];
    // Another island: no dry way from one pier to the other.
    const n = GRID_RES;
    const dry = (k: number) =>
      sim.terrain.heightAt(((k % n) + 0.5) * GRID_CELL, (Math.floor(k / n) + 0.5) * GRID_CELL) >=
      SHORE_HEIGHT;
    const cell = (c: Civic) => {
      // (A pier stands half in the water: the nearest dry cell behind it.)
      let best = -1;
      let bd = Infinity;
      for (let k = 0; k < n * n; k++) {
        if (!dry(k)) continue;
        const d = Math.hypot(((k % n) + 0.5) * GRID_CELL - c.x, (Math.floor(k / n) + 0.5) * GRID_CELL - c.z);
        if (d < bd) [best, bd] = [k, d];
      }
      return best;
    };
    const seen = new Set([cell(a)]);
    for (const k of seen)
      for (const o of [k % n ? k - 1 : -1, k % n < n - 1 ? k + 1 : -1, k - n, k + n])
        if (o >= 0 && o < n * n && dry(o)) seen.add(o);
    expect(seen.size).toBeGreaterThan(500);
    expect(seen.has(cell(b))).toBe(false);

    sim.collectFrame();
    sim.advance(2 * TICKS_PER_MONTH);
    control.advance(2 * TICKS_PER_MONTH);
    const [line] = ferries(sim);
    expect(line!.stops.slice().sort()).toEqual([a.id, b.id].sort());
    expect(shallowest(sim, line!.path!)).toBeLessThanOrEqual(FERRY.depth);
    expect(sim.collectFrame().events!.filter((e) => e.kind === 'ferryStarted')).toHaveLength(1);
    expect(sim.state.transit.riders.get(line!.depot)).toBeGreaterThan(300);
    const cars = (s: Sim) => town.bridge.reduce((sum, id) => sum + (s.state.traffic.get(id) ?? 0), 0);
    expect(cars(control)).toBeGreaterThan(1_000);
    expect(cars(sim)).toBeLessThan(cars(control) * 0.9);
    checkInvariants(sim);
  }, 60_000);
});

describe.skipIf(!lifeReady('water'))('a town saved before any of this', () => {
  it('takes a pier, a marina and a beach, and plays on the same from a save', () => {
    const save = decodeSave(readFileSync('Saves/legacy/v34-coast.citybloom'));
    const sim = Sim.fromSave(save);
    sim.testMode = true;
    expect('beach' in sim.state || 'shore' in sim.state).toBe(false);
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const shore = sandyRun(sim);
    expect(sim.dispatch(paint(shore, true, 24)).ok).toBe(true);
    // A road down to the water, and one along it for the shore's buildings to stand on.
    const at = shoreStreet(sim, shore);
    placeOnShore(sim, 'ferrypier', at[0]!);
    placeOnShore(sim, 'marina', at[1]!);
    sim.advance(TICKS_PER_MONTH);
    const again = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
    again.advance(TICKS_PER_MONTH);
    sim.advance(TICKS_PER_MONTH);
    expect(again.hash()).toBe(sim.hash());
    checkInvariants(sim);
  });
});

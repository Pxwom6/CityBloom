import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { watchFunding } from '../src/client/funding';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { makeDesign } from '../src/models/kit/design';
import { targetOf } from '../src/models/spec';
import { handmade } from '../src/render/assets/handmade';
import { BuildingRenderer } from '../src/render/buildings';
import { CivicRenderer } from '../src/render/civics';
import { buildingRuns, civicRuns, Surroundings, type Around } from '../src/render/running';
import type { BuildingData, CivicData } from '../src/sim/protocol';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { SpatialHash } from '../src/sim/world/spatial';

/**
 * What stands still, and when (src/render/running.ts): only by what the page was told already. How it comes to a
 * stand is in tests/turning.test.ts.
 */

const ALL = { power: true, wind: true };
const NONE = { power: false, wind: false };
const WIND_ONLY = { power: false, wind: true };

describe('a home, shop or factory', () => {
  const b = (o: Partial<BuildingData> = {}) => buildingRuns({ state: 1, flags: 0, fire: 0, ...o });
  it('runs while it is at work, and its machines only with power and a way to it', () => {
    expect(b()).toEqual(ALL);
    // Water, rubbish, sickness, smog: nothing to a machine.
    expect(b({ flags: 4 | 8 | 16 | 64 | 256 | 512 })).toEqual(ALL);
    // (A windmill needs no plug, nor anybody from over the hills.)
    expect(b({ flags: 2 })).toEqual(WIND_ONLY);
    expect(b({ flags: 1 })).toEqual(WIND_ONLY);
    for (const gone of [{ state: 2 }, { fire: 0.4 }, { flags: 32 }, { flags: 128 }, { flags: 1024 }])
      expect(b(gone), JSON.stringify(gone)).toEqual(NONE);
  });
});

describe('a city building', () => {
  const site = { def: 'wheel', stage: undefined, damage: 0, flooded: false, access: true };
  const fine: Around = { dark: false, cutOff: false, funding: 100, idle: false };
  const c = (o: Partial<typeof site> & { stage?: number } = {}, a: Partial<Around> = {}) =>
    civicRuns({ ...site, ...o } as CivicData, { ...fine, ...a });

  it('stands while it is built, repaired, under water, without a road, or switched off', () => {
    expect(c()).toEqual(ALL);
    for (const o of [{ stage: 0 }, { damage: 3 }, { flooded: true }, { access: false }])
      expect(c(o as never), JSON.stringify(o)).toEqual(NONE);
    expect(c({}, { funding: 0 })).toEqual(NONE);
    expect(c({ def: 'wind' }, { funding: 0 })).toEqual(NONE);
    expect(c({}, { funding: 50 })).toEqual(ALL);
  });

  it('stands without power, or with nobody to mind it, but the wind still turns what it turns', () => {
    for (const a of [{ dark: true }, { cutOff: true }, { idle: true }])
      expect(c({}, a), JSON.stringify(a)).toEqual(WIND_ONLY);
    // What makes power has it, and water goes on being pumped and cleaned in the dark (as in the simulation).
    for (const def of ['riverpump', 'treatment', 'wind']) expect(c({ def }, { dark: true })).toEqual(ALL);
  });

  it('knows of its street by its nearest neighbours', () => {
    const buildings = new Map<number, BuildingData>();
    const bldHash = new SpatialHash(32);
    const put = (id: number, x: number, flags: number, state = 1) => {
      buildings.set(id, { id, x, z: 0, flags, state } as BuildingData);
      bldHash.insert(id, { minX: x - 5, maxX: x + 5, minZ: -5, maxZ: 5 });
    };
    const stats = { utilities: { power: { supply: 9, demand: 9, served: 5, unserved: 5 } }, war: null };
    const round = new Surroundings({ buildings, bldHash, stats } as never);
    const wheel = { ...site, x: 0, z: 0 } as unknown as CivicData;
    // With nobody near, it is dark only where nobody at all has power.
    expect(round.of(wheel)).toEqual(fine);
    stats.utilities.power.served = 0;
    expect(round.of(wheel).dark).toBe(true);
    // (In a city with no house yet there is nobody to say so.)
    stats.utilities.power.unserved = 0;
    expect(round.of(wheel).dark).toBe(false);

    // Six lit houses in the next street don't light this one.
    for (let i = 0; i < 6; i++) put(10 + i, 20 + i * 8, 2);
    for (let i = 0; i < 6; i++) put(20 + i, 90 + i * 4, 0);
    expect(round.of(wheel)).toMatchObject({ dark: true, cutOff: false });
    // One neighbour with a fault isn't a power cut, and an empty house or a building site says nothing.
    for (let i = 0; i < 5; i++) put(10 + i, 20 + i * 8, i ? 0 : 2);
    put(15, 60, 2, 2);
    expect(round.of(wheel).dark).toBe(false);
    for (let i = 0; i < 6; i++) put(10 + i, 20 + i * 8, 1);
    expect(round.of(wheel)).toMatchObject({ dark: false, cutOff: true });
  });

  it('of the forces stands without a crew or power, by what the war room says', () => {
    const war = {
      funding: 80,
      staff: { jobs: 100, filled: 90 },
      power: { need: 40, served: 40 },
      atom: { fuelWait: null as string | null },
    };
    const stats = { utilities: { power: { supply: 9, demand: 9, served: 5, unserved: 0 } }, war };
    const round = new Surroundings({ buildings: new Map(), bldHash: new SpatialHash(32), stats } as never);
    const of = (def: string) => civicRuns({ ...site, def } as CivicData, round.of({ ...site, def, x: 0, z: 0 } as never)); // prettier-ignore
    expect(of('radar')).toEqual(ALL);
    war.staff.filled = 10;
    expect(of('radar')).toEqual(WIND_ONLY);
    war.staff.filled = 90;
    war.power.served = 5;
    expect(of('radar')).toEqual(WIND_ONLY);
    war.power.served = 40;
    // The tops stand while no fuel is made; the radar next to them doesn't mind.
    war.atom.fuelWait = 'The nuclear plant gives no power';
    expect(of('enrichment')).toEqual(WIND_ONLY);
    expect(of('radar')).toEqual(ALL);
    war.funding = 0;
    expect(of('radar')).toEqual(NONE);
  });
});

describe('the budget', () => {
  it('is read as a city opens and once a month, and never while an answer is out', async () => {
    const world = { stats: { tick: 100 } };
    let tell = () => {};
    let [asked, fail] = [0, false];
    const heard: unknown[] = [];
    const stop = watchFunding(
      { ...world, on: (_: string, l: () => void) => ((tell = l), () => (tell = () => {})) } as never,
      () => {
        asked++;
        return fail ? Promise.reject(new Error('gone')) : Promise.resolve({ funding: { power: asked } });
      },
      (f) => heard.push(f),
    );
    for (let i = 0; i < 5; i++) tell();
    expect(asked).toBe(1);
    await Promise.resolve();
    for (let i = 0; i < 5; i++) tell();
    expect(asked).toBe(1);
    expect(heard).toEqual([{ power: 1 }]);
    fail = true;
    world.stats.tick += TICKS_PER_MONTH;
    tell();
    await new Promise((r) => setTimeout(r));
    // (Not asked again at every frame.)
    for (let i = 0; i < 5; i++) tell();
    expect(asked).toBe(2);
    stop();
  });
});

describe('in a town of 20,000', () => {
  beforeAll(async () => {
    const made = (await loadRecipes(['clocktower', 'wind', 'treatment'])).map((r) => {
      const t = targetOf(r.id)!;
      return makeDesign(r, { kind: t.kind, def: t.def, design: t.design });
    });
    handmade.set(made);
  });
  afterAll(() => handmade.set([]));

  it('a power cut stops the great clock and leaves the washing pools and turbines; no money stops the turbines too', () => {
    const sim = Sim.fromSave(
      decodeSave(new Uint8Array(readFileSync('Saves/Town20k.citybloom'))) as Parameters<
        typeof Sim.fromSave
      >[0],
    );
    const world = new ClientWorld(sim.snapshot());
    const buildings = new BuildingRenderer(world, {} as never);
    const civics = new CivicRenderer(world, buildings.lodMaterials);
    civics.raise();
    const table = buildings.turns;
    const rows = (civics as unknown as { rows: Map<number, number> }).rows;
    const goes = (def: string, by: string): boolean[] =>
      [...world.civics.values()]
        .filter((c) => c.def === def)
        .flatMap((c) => {
          const model = civics.model(c);
          const i = model.turns!.findIndex((t) => t.by === by);
          return [table.row(rows.get(c.id)! + i)].map((r) => r.rate !== 0 && r.since <= 0);
        });
    const hours = (n: number) => {
      for (let i = 0; i < n * TICKS_PER_HOUR; i += 10) {
        sim.advance(10);
        world.applyFrame(sim.collectFrame());
        table.time.frame(sim.tick, 10 / 8, 1, 0);
        table.tell();
      }
    };
    const all = () => ({
      clock: goes('clocktower', 'hour'),
      pendulum: goes('clocktower', 'power'),
      pools: goes('treatment', 'power'),
      turbines: goes('wind', 'wind'),
    });
    hours(1);
    expect(all()).toEqual({
      clock: [true],
      pendulum: [true],
      pools: [true, true],
      turbines: Array(8).fill(true),
    });

    // Every other power plant gone: the houses round the clock go dark, and the clock with them.
    for (const c of [...sim.state.civics.values()])
      if (c.def === 'coal')
        expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } }).ok).toBe(true);
    hours(3);
    expect(sim.stats().utilities.power.unserved).toBeGreaterThan(300);
    expect(all()).toEqual({
      clock: [false],
      pendulum: [false],
      pools: [true, true],
      turbines: Array(8).fill(true),
    });

    // The department switched off, as the budget panel tells: its turbines stand, whatever the wind.
    civics.paid({ power: 0 });
    expect(all().turbines).toEqual(Array(8).fill(false));
    civics.paid({ power: 100 });
    expect(all().turbines).toEqual(Array(8).fill(true));
  }, 120_000);
});

import { describe, expect, it } from 'vitest';
import { FLASH_FLOOD, type WeatherKind } from '../src/data/climate';
import { checkInvariants } from '../src/sim/invariants';
import { decodeSave, encodeSave } from '../src/sim/saveBytes';
import { Sim } from '../src/sim/sim';
import { startDisaster } from '../src/sim/systems/disasters';
import { monthlyRates } from '../src/sim/systems/economy';
import { shoreValue, waterHour, waterVisitors, type WaterReport } from '../src/sim/systems/waterLeisure';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, ticksUntilHour } from '../src/sim/time';
import { drawnWater } from './drawnWater';
import { newSim } from './helpers';
import { sandyRun } from './lockstep/waterSection';
import { placeOnShore, riverTown } from './waterTown';

/** What a second look at the seaside found: each was seen in a city first. */

const sky = (sim: Sim, kind: WeatherKind, hours = 40) =>
  sim.dispatch({ type: 'cheat', cheat: 'weather', kind, strength: 1, hours });

/** The same city, saved and opened again. */
const again = (sim: Sim): Sim => Sim.fromSave(decodeSave(encodeSave(sim.save())));

/** A coast with a beach on a hot July noon. */
function beachTown() {
  const sim = newSim({ seed: 'port', preset: 'coast', disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  const shore = sandyRun(sim);
  sim.dispatch({ type: 'paintBeach', on: true, area: { kind: 'brush', points: shore, radius: 20 } });
  sim.state.tick = 4 * TICKS_PER_MONTH + ticksUntilHour(0, 12);
  sky(sim, 'heat');
  waterHour(sim);
  const mid = { x: shore[0]!.x, z: (shore[0]!.z + shore[1]!.z) / 2 };
  const report = () => sim.query({ type: 'water' }) as WaterReport;
  const said: string[] = [];
  const page = () => {
    const f = sim.collectFrame();
    said.push(...(f.events ?? []).map((e) => e.kind).filter((k) => /^beach/.test(k)));
    return f;
  };
  return { sim, shore, mid, report, page, said };
}

describe('a flood over the beach', () => {
  it('empties the sand it covers, on the card, in the count and on screen, till the water has gone down', () => {
    const { sim, mid, report, page, said } = beachTown();
    page();
    const n = report().open;
    expect(n).toBeGreaterThan(5);
    expect(report().visitors).toBeGreaterThan(0);
    expect(drawnWater(sim, mid, 200).life.stats.bathers).toBe(0); // (before its first frame)
    const drawn = () => {
      const w = drawnWater(sim, mid, 200);
      w.draw(sim.tick);
      return w.life.stats.bathers;
    };
    expect(drawn()).toBeGreaterThan(10);
    const worth = shoreValue(sim)!.slice();

    expect(startDisaster(sim, 'flood', mid, { size: 9, quick: true }).ok).toBe(true);
    sim.advance(FLASH_FLOOD.riseTicks + TICKS_PER_HOUR);
    expect(sim.state.weather.kind).toBe('heat');
    expect(report()).toMatchObject({ beach: n, open: 0, dirty: 0, flooded: n, crowd: 0, visitors: 0 });
    expect(waterVisitors(sim)).toBe(0);
    expect(sim.state.shore!.open).toBe(0);
    const view = page().beach!;
    expect([...new Set(view)].sort()).toEqual([0, 5]);
    expect(drawn()).toBe(0);
    // (A few hours under water are no reason to sell the house.)
    expect(shoreValue(sim)).toEqual(worth);
    // Opened again in the middle of it, it is the same.
    expect(again(sim).query({ type: 'water' })).toEqual(report());

    sim.advance(FLASH_FLOOD.holdTicks + FLASH_FLOOD.fallTicks + 2 * TICKS_PER_HOUR);
    expect(sim.state.disasters).toHaveLength(0);
    expect(report()).toMatchObject({ open: n, flooded: 0 });
    expect(page().beach!.filter((v) => v === 1)).toHaveLength(n);
    expect(said).toEqual([]);
    checkInvariants(sim);
  });

  it('leaves the dirt of the water under it for when it has gone', () => {
    const { sim, mid, page, said } = beachTown();
    sim.state.groundPollution.fill(0.6);
    waterHour(sim);
    page();
    expect(said).toEqual(['beachDirty']);
    startDisaster(sim, 'flood', mid, { size: 9, quick: true });
    for (let h = 0; h < 8; h++) {
      sim.advance(TICKS_PER_HOUR);
      sim.state.groundPollution.fill(0.6);
      page();
    }
    expect(sim.state.shore!.foul).toBe(true);
    expect(said).toEqual(['beachDirty']);
  });
});

describe('a beach shut for dirty water', () => {
  it('is drawn empty by a page that opens the city when half of it is clean again', () => {
    const { sim, mid, page } = beachTown();
    sim.state.groundPollution.fill(0.6);
    waterHour(sim);
    page();
    // Most of it cleaned: more than a fifth is dirty still, so nobody may go in yet.
    const cells = [...sim.state.beach!.keys()].filter((k) => sim.state.beach![k]);
    cells.sort((a, b) => a - b);
    const last = cells.slice(-Math.ceil(cells.length / 5));
    sim.state.groundPollution.fill(0);
    for (const k of last) sim.state.groundPollution[k] = 0.6;
    waterHour(sim);
    const { open, dirty } = sim.state.shore!;
    expect(open).toBeGreaterThan(0);
    expect(dirty / (open + dirty)).toBeGreaterThan(0.2);
    expect(dirty / (open + dirty)).toBeLessThan(0.5);
    expect(sim.state.shore!.foul).toBe(true);
    expect(waterVisitors(sim)).toBe(0);
    const opened = drawnWater(again(sim), mid, 200);
    opened.draw(sim.tick);
    expect(opened.life.stats.bathers).toBe(0);
    // (And is full again once it is opened.)
    sim.state.groundPollution.fill(0);
    waterHour(sim);
    const open2 = drawnWater(sim, mid, 200);
    open2.draw(sim.tick);
    expect(open2.life.stats.bathers).toBeGreaterThan(10);
  });
});

describe('a marina', () => {
  it('no road reaches earns nothing from its moorings, and its card counts nobody', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const { banks } = riverTown(sim);
    const marina = placeOnShore(sim, 'marina', banks[0]);
    sky(sim, 'clear', 60);
    sim.advance(TICKS_PER_HOUR);
    const leisure = () => sim.civicDetails(marina)!.leisure!;
    expect(monthlyRates(sim).moorings).toBeGreaterThan(0);
    expect(leisure().moorings).toBeGreaterThan(0);
    // Every road that joins its own street to the rest goes.
    const own = sim.state.civics.get(marina)!.access!.seg;
    for (const id of [...sim.state.net.segments.keys()])
      if (id !== own && id !== sim.state.highway.segment && sim.isSegmentConnected(own))
        sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
    expect(sim.isSegmentConnected(sim.state.civics.get(marina)!.access!.seg)).toBe(false);
    expect(waterVisitors(sim)).toBe(0);
    expect(leisure()).toMatchObject({ visitors: 0, moorings: 0 });
    expect(monthlyRates(sim).moorings).toBeUndefined();
  });
});

describe('ferries tied up for a storm', () => {
  it('stay in port when the ground is moved on the other side of the map', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const { piers, c } = riverTown(sim);
    piers();
    const w = drawnWater(sim, c, 600);
    const boats = () => w.life.ferries.map((f) => ({ x: f.x, z: f.z, speed: f.speed }));
    for (let i = 0; i < 40; i++) w.step(0.5);
    expect(boats().length).toBeGreaterThan(0);
    sky(sim, 'storm', 60);
    // (Long enough for the slowest to come in, and the clock then stands anywhere in a round trip.)
    for (let i = 0; i < 2000; i++) w.step(0.5);
    const lay = boats();
    expect(lay.every((b) => b.speed < 0.01)).toBe(true);
    const was = w.world.terrainVersion;
    const r = sim.dispatch({
      type: 'terraform',
      mode: 'raise',
      points: [{ x: 1900, z: 1900 }],
      radius: 40,
    });
    expect(r).toMatchObject({ ok: true });
    for (let i = 0; i < 40; i++) w.step(0.5);
    expect(w.world.terrainVersion).toBeGreaterThan(was);
    boats().forEach((b, k) => {
      expect(Math.hypot(b.x - lay[k]!.x, b.z - lay[k]!.z), `boat ${k}`).toBeLessThan(1);
    });
  });
});

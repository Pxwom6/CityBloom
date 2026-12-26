import { Group, PerspectiveCamera, type Mesh } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { FLASH_FLOOD, type WeatherKind } from '../src/data/climate';
import { BEACH } from '../src/data/waterLife';
import { GRID_CELL, GRID_RES, MAP_SIZE } from '../src/data/world';
import { checkInvariants } from '../src/sim/invariants';
import { decodeSave, encodeSave } from '../src/sim/saveBytes';
import { Sim } from '../src/sim/sim';
import { startDisaster } from '../src/sim/systems/disasters';
import { monthlyRates } from '../src/sim/systems/economy';
import {
  builtUpon,
  shoreValue,
  waterHour,
  waterVisitors,
  type WaterReport,
} from '../src/sim/systems/waterLeisure';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, ticksUntilHour } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import { ClientWorld } from '../src/client/world';
import { BrushCells } from '../src/render/beachBrush';
import { Calm } from '../src/render/calm';
import { PortRenderer } from '../src/render/ports';
import { SillyEffects } from '../src/render/silly';
import { worldLook } from '../src/render/weather';
import { drawnWater } from './drawnWater';
import { lakeTown } from './disasterTown';
import { connectPoint, newSim, road } from './helpers';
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

describe('sand under a street or a building', () => {
  it('is not laid nor paid for, and the brush says so before it is asked', () => {
    const sim = newSim({ seed: 'port', preset: 'coast', disasters: false });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    const shore = sandyRun(sim);
    const mid = { x: shore[0]!.x, z: (shore[0]!.z + shore[1]!.z) / 2 };
    const brush = (points: { x: number; z: number }[], radius: number) =>
      ({ type: 'paintBeach', on: true, area: { kind: 'brush', points, radius } }) as const;
    const bare = sim.preview(brush(shore, 20));
    // A street across it, along the water.
    road(sim, [
      { x: mid.x, z: mid.z + 10 },
      { x: mid.x, z: mid.z + 90 },
    ]);
    const world = new ClientWorld(sim.snapshot());
    const { net, bldHash, civHash, buildings, civics } = world;
    const taken = (k: number) => builtUpon({ net, bldHash, civHash, buildings, civics }, k);
    const r = sim.dispatch(brush(shore, 20));
    if (!r.ok || !bare.ok) throw new Error('no sand');
    expect(r.info!.cells).toBeLessThan(bare.info!.cells as number);
    expect(r.cost / (r.info!.cells as number)).toBe(BEACH.cost);
    // All that is paid for is beach, and the page's brush counts the same.
    expect(sim.query({ type: 'water' })).toMatchObject({ beach: r.info!.cells, open: r.info!.cells });
    const laid = [...sim.state.beach!.keys()].filter((k) => sim.state.beach![k]);
    expect(laid.some(taken)).toBe(false);
    const on = net.nearestSegment({ x: mid.x, z: mid.z + 40 }, 5)!;
    const p = net.curve(on.seg).pointAt(on.s);
    expect(taken(Math.floor(p.z / GRID_CELL) * GRID_RES + Math.floor(p.x / GRID_CELL))).toBe(true);
    // Nor is it marked as sand while the brush is out.
    const marks = new Group();
    new BrushCells(world, marks);
    const pos = (marks.children[0] as Mesh).geometry.getAttribute('position');
    for (let k = 0; k < pos.count; k++)
      expect(
        taken(Math.floor(pos.getZ(k) / GRID_CELL) * GRID_RES + Math.floor(pos.getX(k) / GRID_CELL)),
      ).toBe(false);
    // Nothing but street under the brush: it says why.
    const small = [...Array(12).keys()]
      .map((k) => sim.preview(brush([{ x: mid.x, z: mid.z + 5 + k * 6 }], BEACH.brush.min)))
      .filter((x) => !x.ok)
      .map((x) => (x.ok ? '' : x.reason));
    expect(small).toContain('A street or a building stands on that sand');
    checkInvariants(sim);
  });
});

describe('smoke that leaves one end of a beach for the other', () => {
  it('moves the people on the page too, though as much sand is open as before', () => {
    const { sim, page } = beachTown();
    const sand = [...sim.state.beach!.keys()].filter((k) => sim.state.beach![k]);
    const foul = (cells: number[]) => {
      sim.state.groundPollution.fill(0);
      for (const k of cells) sim.state.groundPollution[k] = 1;
      waterHour(sim);
    };
    foul([sand[0]!]);
    const before = page().beach!;
    const dirty = (view: Uint8Array) => sand.filter((k) => view[k] === 2);
    const n = dirty(before).length;
    expect(n).toBeGreaterThan(0);
    foul([sand[0]!]);
    expect(page().beach, 'nothing new, nothing said').toBeUndefined();
    const other = [...sand].reverse().find((k) => {
      foul([k]);
      return sim.state.shore!.dirty === n;
    })!;
    foul([sand[0]!]);
    page();
    foul([other]);
    const after = page().beach;
    expect(after && dirty(after)).toHaveLength(n);
    expect(dirty(after!)).not.toEqual(dirty(before));
  });
});

describe('a fire and a flood', () => {
  it('nothing burns on under the water, or catches fire there', () => {
    const play = (week?: number) => {
      const sim = newSim({ seed: 'b', preset: 'lakes', disasters: false });
      const { shore } = lakeTown(sim);
      sim.advance(TICKS_PER_MONTH * 2);
      const home = [...sim.state.buildings.values()]
        .filter((b) => b.state === BState.Active)
        .sort((a, b) => sim.terrain.heightAt(a.x, a.z) - sim.terrain.heightAt(b.x, b.z))[0]!;
      if (week) {
        const def = challengeFor(week);
        sim.state.options = { ...sim.state.options, challenge: def };
        sim.state.scenario = {
          id: def.id,
          start: 0,
          status: 'playing',
          stars: 0,
          end: -1,
          reason: '',
          held: [],
        };
      }
      // (Nobody comes to put it out.)
      for (const x of sim.state.civics.values()) if (x.def === 'firestation') x.damage = 1000;
      expect(startDisaster(sim, 'flood', shore, { size: 9, quick: true }).ok).toBe(true);
      sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id });
      expect(home.fire).toBeGreaterThan(0);
      let burnt = 0;
      for (let t = 0; t < 5 * TICKS_PER_HOUR && home.state === BState.Active; t++) {
        sim.advance(1);
        if (home.flooded && home.fire > 0) burnt++;
      }
      expect(home.flooded).toBeGreaterThan(0);
      sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id });
      return { burnt, fire: home.fire, listed: sim.state.burning.includes(home.id) };
    };
    expect(play()).toEqual({ burnt: 0, fire: 0, listed: false });
    // (In a challenge from before City Life it burns on, as its runs were recorded.)
    expect(play(LANDS_WEEK - 1).burnt).toBeGreaterThan(30);
  });
});

describe('a duck on its way when disasters are switched off', () => {
  it('stays away, as a flood does; one set loose from the menu comes all the same', () => {
    const sim = newSim({ disasters: true });
    const off = () => sim.dispatch({ type: 'setDisasters', on: false });
    const at = connectPoint(sim);
    sim.state.silly = { marks: [], coming: { kind: 'duck', ...at, at: sim.tick + 300 }, last: sim.tick };
    expect(off().ok).toBe(true);
    expect(sim.state.silly.coming).toBeUndefined();
    expect(sim.collectFrame().disasters?.silly?.coming).toBeUndefined();
    checkInvariants(sim);
    sim.advance(400);
    expect(sim.state.disasters).toEqual([]);
    expect(startDisaster(sim, 'duck', at).ok).toBe(true);
    expect(off().ok).toBe(true);
    expect(sim.state.silly.coming?.kind).toBe('duck');
    sim.advance(100);
    expect(sim.state.disasters.map((d) => d.kind)).toEqual(['duck']);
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

describe('the boats of a line whose pier is out of action', () => {
  it('go in and wait, and are off again when it is mended; bulldozed or moved, they are gone', () => {
    const sim = newSim({ seed: 'd', disasters: false });
    const { piers, c } = riverTown(sim);
    const [a] = piers();
    const w = drawnWater(sim, c, 600);
    const boats = () => w.life.ferries.map((f) => ({ x: f.x, z: f.z, speed: f.speed }));
    /** The clock on, frame by frame: the farthest any boat goes in one. */
    const sail = (ticks: number) => {
      let hop = 0;
      let was = boats();
      for (let i = 0; i < ticks * 2; i++) {
        w.step(0.5);
        const now = boats();
        expect(now.length).toBe(was.length);
        now.forEach((b, k) => (hop = Math.max(hop, Math.hypot(b.x - was[k]!.x, b.z - was[k]!.z))));
        was = now;
      }
      return hop;
    };
    w.step(0.5);
    // (Out on the water as it happens.)
    for (let i = 0; i < 4_000 && boats().some((b) => b.speed < 0.9); i++) w.step(0.5);
    const usual = sail(20);
    expect(usual).toBeGreaterThan(0.5);
    const pier = sim.state.civics.get(a!)!;
    pier.damage = 60;
    sim.civicStatusChanged(a!);
    expect(sail(900)).toBeLessThan(usual * 1.6);
    expect(sim.lines().filter((l) => l.mode === 'ferry')).toEqual([]);
    expect(boats().every((b) => b.speed < 0.01)).toBe(true);
    pier.damage = 0;
    sim.civicStatusChanged(a!);
    expect(sail(900)).toBeLessThan(usual * 1.6);
    expect(sim.lines().some((l) => l.mode === 'ferry')).toBe(true);
    let under = 0;
    for (let i = 0; i < 600; i++) {
      w.step(0.5);
      under = Math.max(under, ...boats().map((b) => b.speed));
    }
    expect(under).toBeGreaterThan(0.9);
    // No pier, no boats.
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: a! } }).ok).toBe(true);
    w.step(0.5);
    w.step(0.5);
    expect(boats()).toEqual([]);
  });
});

describe('planes and ships of a port that closes', () => {
  /** An airport or a seaport by itself, on a day with work for all its planes or ships. */
  const port = (def: 'airport' | 'seaport') => {
    const world = new ClientWorld(newSim().snapshot());
    world.heightAt = () => -9;
    const c = {
      ...{ id: 7, def, x: 1000, z: 1000, y: 2, angle: 0, side: 1 as const, access: true, fill: 0 },
    };
    world.civics.set(7, { ...c, out: 0, variant: 0, damage: 0, flooded: false, modules: [] });
    const busy = (yes: boolean) =>
      Object.assign(world.stats, {
        region: {
          shipLoads: yes ? 400 : 0,
          flows: { visitors: { air: yes ? 2_000 : 30, rail: 0, road: 0, sea: 0 } },
        },
      });
    busy(true);
    const ports = new PortRenderer(world);
    /** Runs the clock, and gives the longest hop in a frame of anything drawn before and after it, and vanishings. */
    const play = (from: number, ticks: number) => {
      let gone = 0;
      let landed = 0;
      let most = 0;
      let was = ports.shown.map((s) => ({ ...s }));
      for (let t = from; t < from + ticks; t++) {
        ports.update(t);
        const now = ports.shown.map((s) => ({ ...s }));
        const near = (a: { x: number; z: number }, all: { x: number; z: number }[]) =>
          Math.min(...all.map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
        // (Out at the end of its way it is a speck, far off: that is where it may go, and come.)
        const far = (p: { x: number; z: number }) => Math.hypot(p.x - 1000, p.z - 1000) > 1_100;
        gone += was.filter((a) => !far(a) && near(a, now) > 30).length;
        landed += now.filter((a) => !far(a) && near(a, was) > 30).length;
        most = Math.max(most, now.length);
        was = now;
      }
      return { gone, landed, most };
    };
    return { world, ports, busy, play, c: world.civics.get(7)! };
  };

  it('finish the way they are on, and no more set out for it', () => {
    for (const def of ['airport', 'seaport'] as const)
      for (const why of ['damage', 'flooded', 'access', 'a quiet day'] as const)
        for (const at of [100, 420, 900]) {
          const p = port(def);
          p.play(0, at);
          expect(p.ports.shown.length, `${def} at ${at}`).toBeGreaterThan(0);
          if (why === 'damage') p.c.damage = 40;
          else if (why === 'flooded') p.c.flooded = true;
          else if (why === 'access') p.c.access = false;
          else p.busy(false);
          expect(p.play(at, 1_440).gone, `${def}, ${why} at ${at}`).toBe(0);
          const after = p.play(at + 1_440, 1_440);
          // (A sleepy airport has a plane a day all the same.)
          expect(after.most, `${def}, ${why} at ${at}`).toBe(
            why === 'a quiet day' && def === 'airport' ? 1 : 0,
          );
          // Open again, they come in from afar.
          Object.assign(p.c, { damage: 0, flooded: false, access: true });
          p.busy(true);
          const back = p.play(at + 2_880, 2 * 1_440);
          expect(back.most).toBeGreaterThan(1);
          expect(back.landed).toBe(0);
        }
  });

  it('fly over the hills in their way, and as low as ever by the runway and over a plain', () => {
    const heights = (ground: (x: number, z: number) => number) => {
      const p = port('airport');
      p.world.heightAt = ground;
      const at = new Map<string, number>();
      let least = Infinity;
      let hop = 0;
      const was = new Map<number, number>();
      for (let t = 0; t < 1_200; t++) {
        p.ports.update(t);
        p.ports.shown.forEach(({ x, y, z }, k) => {
          at.set(`${t}:${k}`, y);
          if (x > 0 && z > 0 && x < MAP_SIZE && z < MAP_SIZE && Math.abs(x - 1_000) > 200)
            least = Math.min(least, y - ground(x, z));
          if (Math.abs((was.get(k) ?? y) - y) < 60) hop = Math.max(hop, Math.abs((was.get(k) ?? y) - y));
          was.set(k, y);
        });
      }
      return { at, least, hop };
    };
    const flat = heights(() => 2);
    const hills = heights(
      (x) => 2 + 60 * Math.exp(-(((x - 1_450) / 120) ** 2)) + 90 * Math.exp(-(((x - 350) / 150) ** 2)),
    );
    expect(flat.least).toBeGreaterThan(3);
    expect(hills.least).toBeGreaterThan(10);
    // Up and over: no jumps.
    expect(hills.hop).toBeLessThan(flat.hop + 3);
    // On the ground (and wherever there is no hill) nothing is any different.
    const same = [...flat.at].filter(([k, y]) => Math.abs(hills.at.get(k)! - y) < 1e-6).length;
    expect(same / flat.at.size).toBeGreaterThan(0.5);
  });

  it('are counted on its card, one ship as one, and no flights where nobody flies in', async () => {
    const { portCalls } = await import('../src/ui/Inspector');
    expect(portCalls({ kind: 'seaport', visitors: 211, loads: 98 })).toBe(' · 1 ship a day');
    expect(portCalls({ kind: 'seaport', visitors: 211, loads: 260 })).toBe(' · 2 ships a day');
    expect(portCalls({ kind: 'seaport', visitors: 0, loads: 0 })).toBe('');
    expect(portCalls({ kind: 'airport', visitors: 801, loads: 0 })).toMatch(/^9 a day/);
    expect(portCalls({ kind: 'airport', visitors: 0, loads: 0 })).toBe('None');
  });

  it('are none at a port that is closed as the city is opened, or that nobody comes to', () => {
    const p = port('airport');
    p.c.damage = 30;
    expect(p.play(5_000, 200).most).toBe(0);
    const cutOff = port('airport');
    cutOff.world.stats.region!.flows!.visitors.air = 0;
    expect(cutOff.play(5_000, 1_400).most).toBe(0);
  });
});

describe('a crop circle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lies on the ground as it is after a mayor has levelled the field', () => {
    // (A page with a pen that draws nothing.)
    const pen: unknown = new Proxy(() => pen, { get: () => pen, set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
    const sim = newSim({ disasters: false });
    const at = { x: 1_500, z: 1_500 };
    const mark = { k: 'circle' as const, ...at, a: 0, r: 20, from: sim.tick - 600, until: sim.tick + 90_000 };
    sim.state.silly = { marks: [mark] };
    const world = new ClientWorld(sim.snapshot());
    const show = new SillyEffects(world, new Calm());
    const frame = { time: 1, tick: sim.tick, distance: 300, night: 0, pxPerMetre: 900, mapOn: false };
    const draw = () => {
      frame.time += 0.02;
      show.update({ ...frame, camera: new PerspectiveCamera(), look: worldLook(world) });
      const mesh = show.group.getObjectByName('silly-circle') as Mesh;
      const p = mesh.geometry.getAttribute('position');
      let off = 0;
      for (let k = 0; k < p.count; k++)
        off = Math.max(off, Math.abs(p.getY(k) - 0.45 - Math.max(0, world.ground.h(p.getX(k), p.getZ(k)))));
      return off;
    };
    expect(draw()).toBeLessThan(0.01);
    for (let k = 0; k < 3; k++)
      expect(sim.dispatch({ type: 'terraform', mode: 'raise', points: [at], radius: 60 }).ok).toBe(true);
    world.applyFrame(sim.collectFrame());
    expect(draw()).toBeLessThan(0.01);
  });
});

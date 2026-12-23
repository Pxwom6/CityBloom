import { describe, expect, it } from 'vitest';
import { scatterPiers } from '../scripts/dev/ferries';
import { lifeReady } from '../src/data/cityLife';
import { FERRY_BEAM, FERRY_HALF } from '../src/render/assets/waterModels';
import {
  FERRY_LIES,
  FERRY_PACE,
  FerryRun,
  GiveWay,
  ferryDashes,
  hop,
  hopTicks,
  type FerryPose,
  type Ship,
} from '../src/render/ferryRun';
import { ferryWays } from '../src/sim/systems/ferries';
import { newSim } from './helpers';

/** Two boats pass this near, middle to middle (half of it each, m). */
const LEAST_ABREAST = 3.3;

/** How ferries are seen to move (City Life, feature 4), without a pixel of it. */
const pose = (): FerryPose => ({ x: 0, z: 0, heading: 0, speed: 0, leg: 0, d: 0, dir: 1 });

/** Every line of a few towns on each kind of water, as the page draws it. */
function runs(boats: number): { name: string; run: FerryRun; h: (x: number, z: number) => number }[] {
  const out: { name: string; run: FerryRun; h: (x: number, z: number) => number }[] = [];
  for (const preset of ['coast', 'river', 'lakes'] as const)
    for (const seed of ['f0', 'f2']) {
      const sim = newSim({ seed, preset });
      scatterPiers(sim, 5, seed);
      const h = (x: number, z: number) => sim.terrain.heightAt(x, z);
      for (const w of ferryWays(sim))
        out.push({ name: `${preset} ${seed}`, run: new FerryRun(w.path, w.dist, boats, h), h });
    }
  return out;
}

describe.skipIf(!lifeReady('water'))('a ferry on its way', () => {
  it('gathers way and eases in: from rest to rest, never faster than its pace', () => {
    for (const m of [30, 120, 900]) {
      const all = hopTicks(m);
      expect(hop(m, 0)).toEqual({ d: 0, speed: 0 });
      expect(hop(m, all)).toEqual({ d: m, speed: 0 });
      let last = 0;
      for (let t = 0; t <= all; t += 0.5) {
        const { d, speed } = hop(m, t);
        expect(d - last).toBeLessThanOrEqual(FERRY_PACE * 0.5 + 1e-9);
        expect(d).toBeGreaterThanOrEqual(last);
        expect(speed).toBeGreaterThanOrEqual(0);
        expect(speed).toBeLessThanOrEqual(1 + 1e-9);
        last = d;
      }
      expect(hop(m, all / 2).d).toBeCloseTo(m / 2, 6);
    }
  });

  it('keeps its hull in the water, turns on curves and never jumps', () => {
    for (const { name, run, h } of runs(1)) {
      const o = pose();
      const last = pose();
      run.at(0, 0, last);
      let lay = 0;
      for (let t = 0.5; t < run.period; t += 0.5) {
        run.at(0, t, o);
        const step = Math.hypot(o.x - last.x, o.z - last.z);
        // (The outside of a bend is a little further round than the middle of the way.)
        expect(step, `${name} at ${t}`).toBeLessThan(FERRY_PACE * 0.5 * 1.25);
        if (!o.speed) lay += 0.5;
        // (It is the same at both ends, so half a turn is no turn.)
        const turn = Math.abs(
          ((((o.heading - last.heading) % Math.PI) + 1.5 * Math.PI) % Math.PI) - Math.PI / 2,
        );
        expect((turn * 180) / Math.PI, `${name} at ${t}`).toBeLessThan(12);
        for (const [a, b] of [
          [FERRY_HALF - 2, 0],
          [2 - FERRY_HALF, 0],
          [0, FERRY_BEAM / 2],
          [0, -FERRY_BEAM / 2],
        ] as const) {
          const x = o.x + Math.cos(o.heading) * a + Math.sin(o.heading) * b;
          const z = o.z - Math.sin(o.heading) * a + Math.cos(o.heading) * b;
          expect(h(x, z), `${name} at ${t}: ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(-0.4);
        }
        Object.assign(last, o);
      }
      expect(lay).toBeGreaterThan(2 * run.legs.length * FERRY_LIES - 3);
    }
  });

  it('two that meet pass abreast, at a pier too', () => {
    let met = 0;
    for (const { name, run } of runs(3)) {
      if (run.boats < 2) continue;
      const a = pose();
      const b = pose();
      for (let t = 0; t < run.period / run.boats; t += 1)
        for (let k = 1; k < run.boats; k++) {
          run.at(0, t, a);
          run.at(k, t, b);
          if (Math.hypot(a.x - b.x, a.z - b.z) > 2 * FERRY_HALF + 4) continue;
          met++;
          // The gap between the two hulls' middle lines, end to end.
          let gap = Infinity;
          for (let u = -FERRY_HALF; u <= FERRY_HALF; u += 1)
            for (let v = -FERRY_HALF; v <= FERRY_HALF; v += 1)
              gap = Math.min(
                gap,
                Math.hypot(
                  a.x + Math.cos(a.heading) * u - b.x - Math.cos(b.heading) * v,
                  a.z - Math.sin(a.heading) * u - b.z + Math.sin(b.heading) * v,
                ),
              );
          expect(gap, `${name} at ${t}, boats 0 and ${k}`).toBeGreaterThan(FERRY_BEAM);
        }
    }
    expect(met).toBeGreaterThan(20);
  });

  it('gives way to a container ship, both ways along its line, and is on time again after', () => {
    const run = new FerryRun(
      [
        { x: 0, z: 0 },
        { x: 900, z: 0 },
      ],
      [0, 900],
      2,
      () => -9,
    );
    // Ships cross the line at right angles and on the slant, at every point of the boats' round.
    for (const vx of [0, 1.2])
      for (let from = 0; from < run.period; from += run.period / 24) {
        const way = new GiveWay();
        const o = pose();
        const ship: Ship = { x: 0, z: 0, heading: Math.atan2(3.6, vx), vx, vz: -3.6 };
        let near = Infinity;
        let step = 0;
        let latest = 0;
        const was = [pose(), pose()];
        for (let t = 0; t < 700; t += 0.5) {
          ship.x = 450 + vx * (t - 200);
          ship.z = -3.6 * (t - 200);
          way.step(run, from + t, 0.5, [ship]);
          latest = Math.max(latest, way.lag);
          for (let k = 0; k < 2; k++) {
            run.at(k, from + t - way.lag, o);
            // From the ferry's middle to the ship's hull.
            const v = Math.hypot(vx, 3.6);
            const [dx, dz] = [o.x - ship.x, o.z - ship.z];
            const on = Math.max(0, Math.abs((dx * vx - dz * 3.6) / v) - 60);
            const off = Math.max(0, Math.abs((dx * 3.6 + dz * vx) / v) - 9);
            near = Math.min(near, Math.hypot(on, off));
            if (t) step = Math.max(step, Math.hypot(o.x - was[k]!.x, o.z - was[k]!.z));
            Object.assign(was[k]!, o);
          }
        }
        expect(near, `ship slanting ${vx}, from ${from.toFixed(0)}`).toBeGreaterThan(9);
        // No boat ever jumps, and none is left behind its clock.
        expect(step).toBeLessThan(FERRY_PACE * 0.5 * 1.4);
        expect(latest).toBeLessThan(110);
        expect(way.lag).toBeLessThan(1);
      }
  });

  it('starts afresh when the clock jumps, and keeps to it with no ship about', () => {
    const [{ run }] = runs(2) as [ReturnType<typeof runs>[number]];
    const way = new GiveWay();
    way.lag = 30;
    way.step(run, 5_000, 1_440, []);
    expect(way.lag).toBe(0);
    for (let t = 0; t < 200; t++) way.step(run, 5_000 + t, 1, []);
    expect(way.lag).toBe(0);
  });

  it('lies in port through a storm, every boat at a pier of its own, and sails on after it', () => {
    const path = Array.from({ length: 61 }, (_, i) => ({ x: i * 8, z: 0 }));
    for (const boats of [1, 2])
      for (const from of [0, 17, 61, 140]) {
        const run = new FerryRun(path, [0, 480], boats, () => -9);
        const way = new GiveWay();
        const o = pose();
        const was = [pose(), pose()];
        let step = 0;
        const play = (at: number, ticks: number, stay: boolean) => {
          for (let t = 0; t < ticks; t += 0.5) {
            way.step(run, at + t, 0.5, [], stay);
            for (let k = 0; k < boats; k++) {
              run.at(k, at + t - way.lag, o);
              if (at + t > from) step = Math.max(step, Math.hypot(o.x - was[k]!.x, o.z - was[k]!.z));
              Object.assign(was[k]!, o);
            }
          }
        };
        play(from, 40, false);
        play(from + 40, 400, true);
        expect(way.lying).toBe(true);
        const piers = was.slice(0, boats).map((p) => (p.speed ? 'at sea' : Math.round(p.x / 480)));
        expect(piers).not.toContain('at sea');
        expect(new Set(piers).size).toBe(boats);
        const [lay] = was.map((p) => p.x);
        play(from + 440, 30, true);
        expect(was[0]!.x).toBeCloseTo(lay!, 3);
        play(from + 470, 60, false);
        expect(way.lying).toBe(false);
        expect(was.slice(0, boats).some((p) => p.speed > 0 || p.x !== lay)).toBe(true);
        // No boat jumped at any of it, and the line is on time again after a while.
        expect(step).toBeLessThan(FERRY_PACE * 0.5 * 1.36 + 0.3);
        play(from + 530, 3 * run.period, false);
        expect(way.lag).toBe(0);
      }
  });

  it('with more boats than piers, the rest lie at anchor off one, none in another’s way, and join in again', () => {
    const path = Array.from({ length: 151 }, (_, i) => ({ x: i * 8, z: 0 }));
    for (const boats of [3, 4, 5])
      for (const from of [0, 90, 333]) {
        const run = new FerryRun(path, [0, 1_200], boats, () => -9);
        expect(run.boats).toBe(boats);
        const way = new GiveWay();
        const o = pose();
        const was: { x: number; z: number }[] = [];
        let step = 0;
        let now = 0;
        const play = (at: number, ticks: number, stay: boolean) => {
          for (let t = 0; t < ticks; t += 0.5) {
            now = at + t;
            way.step(run, now, 0.5, [], stay);
            for (let k = 0; k < boats; k++) {
              way.at(run, k, now, o);
              if (was[k]) step = Math.max(step, Math.hypot(o.x - was[k]!.x, o.z - was[k]!.z));
              was[k] = { x: o.x, z: o.z };
            }
          }
        };
        const off = (p: { x: number }) => Math.min(p.x, 1_200 - p.x);
        const lying = () => {
          expect(was.filter((p) => off(p) < 20).length, 'at the piers').toBeGreaterThan(0);
          for (const p of was) expect(off(p), 'metres off a pier').toBeLessThan(180);
          for (const [i, p] of was.entries())
            for (const q of was.slice(i + 1))
              expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(2 * LEAST_ABREAST);
        };
        play(from, 40, false);
        play(from + 40, 2_400, true);
        expect(way.lying).toBe(true);
        lying();
        const lay = structuredClone(was);
        play(from + 2_440, 30, true);
        was.forEach((p, k) => expect(p.x).toBeCloseTo(lay[k]!.x, 1));
        // Off again when it is over: nobody jumps, and before long all are where the line's clock has them.
        play(from + 2_470, 4 * run.period, false);
        expect(step).toBeLessThan(FERRY_PACE * 0.5 * 1.36 + 0.3);
        expect(way.lag).toBe(0);
        was.forEach((p, k) => {
          run.at(k, now, o);
          expect(p.x).toBeCloseTo(o.x, 1);
        });
        // A city opened or fast-forwarded into the storm has them lying there at once.
        was.length = 0;
        const late = new GiveWay();
        late.step(run, 9_000, 1_440, [], true);
        for (let k = 0; k < boats; k++) {
          late.at(run, k, 9_000, o);
          was[k] = { x: o.x, z: o.z };
        }
        lying();
      }
  });

  it('is drawn in dashes along its way when its line is picked out', () => {
    const sim = newSim({ seed: 'f0', preset: 'river' });
    scatterPiers(sim, 3, 'f0');
    const path = ferryWays(sim)[0]!.path;
    const dashes = ferryDashes(path);
    expect(dashes.length).toBeGreaterThan(path.length / 2);
    expect(dashes.length).toBeLessThan(path.length * 0.75);
  });
});

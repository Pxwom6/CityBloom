/**
 * Planes and ships at their own pace (the polish round): container ships spun three-quarters of a turn
 * as they left the quay and tore off at 250 m/s, and planes crossed their 1.4 km approach in a second and
 * a half and blinked out at the end of the runway.
 */
import { describe, expect, it } from 'vitest';
import type { InstancedMesh } from 'three';
import type { ClientWorld } from '../src/client/world';
import { PortRenderer } from '../src/render/ports';
import {
  PLANE_ROUND,
  SEA,
  SHIP_ROUND,
  planeAt,
  planeLift,
  shipAt,
  shipCourse,
  type Placed,
} from '../src/render/portTracks';
import { SPEED_TICKS_PER_SECOND } from '../src/sim/time';

const PER_SECOND = SPEED_TICKS_PER_SECOND[1];
const spot = (): Placed => ({ x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 });
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));

describe('ships', () => {
  it('sail in and out at a ship’s pace, a quarter turn each way', () => {
    for (const bend of [40, 70, 130]) {
      let top = 0;
      let turn = 0;
      let last: Placed | null = null;
      for (let t = 0; t < SHIP_ROUND; t += 0.25) {
        const p = spot();
        if (!shipAt(t, bend, p)) {
          last = null;
          continue;
        }
        if (last) {
          top = Math.max(top, (Math.hypot(p.x - last.x, p.z - last.z) / 0.25) * PER_SECOND);
          turn += turned(last.h, p.h);
          // Always bow first.
          const d = Math.hypot(p.x - last.x, p.z - last.z);
          if (d > 0.05)
            expect((p.x - last.x) * Math.cos(p.h) - (p.z - last.z) * Math.sin(p.h)).toBeGreaterThan(d * 0.98);
        }
        last = p;
      }
      expect(top, 'metres a second').toBeLessThan(60);
      expect(turn).toBeCloseTo(Math.PI, 1);
    }
  });

  it('never spin at the quay, whichever way it faces, nor meet each other', () => {
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const world = {
        civics: new Map([[1, { id: 1, def: 'seaport', x: 500, y: 0, z: 500, angle, side: 1, modules: [] }]]),
        stats: { region: { shipLoads: 400, flows: { visitors: { air: 0 } } } },
        terrainVersion: 1,
        heightAt: () => -20,
        onCivics: () => () => undefined,
        net: { nearestSegment: () => null },
      } as unknown as ClientWorld;
      const r = new PortRenderer(world);
      const mesh = r.group.children.find((o) => o.name === 'ships') as InstancedMesh;
      const last: (number[] | null)[] = [null, null];
      let near = Infinity;
      let most = 0;
      for (let t = 0; t < SHIP_ROUND; t += 0.5) {
        r.update(t);
        const at = r.shown.filter((s) => s.kind === 'ship');
        if (at.length === 2) near = Math.min(near, Math.hypot(at[0]!.x - at[1]!.x, at[0]!.z - at[1]!.z));
        for (let i = 0; i < mesh.count; i++) {
          const a = mesh.instanceMatrix.array;
          const now = [a[i * 16]!, a[i * 16 + 2]!, a[i * 16 + 12]!, a[i * 16 + 14]!];
          const p = last[i];
          if (p && at.length === 2 && Math.hypot(now[2]! - p[2]!, now[3]! - p[3]!) < 20)
            most = Math.max(most, turned(Math.atan2(p[1]!, p[0]!), Math.atan2(now[1]!, now[0]!)));
          last[i] = now;
        }
      }
      expect(near, 'the nearest two ships came, m').toBeGreaterThan(80);
      expect(most, 'the most one turned in a sixteenth of a second').toBeLessThan(0.05);
    }
  });
});

describe('a ship’s way to its berth', () => {
  /** The course over this water, and the ship drawn at each moment of its round. */
  const sail = (h: (x: number, z: number) => number | null) => {
    const { bend, reach } = shipCourse(h);
    const seen: Placed[] = [];
    for (let t = 0; t < SHIP_ROUND; t += 2) {
      const p = spot();
      if (shipAt(t, bend, p, reach) && p.size > 0) seen.push(p);
    }
    return { bend, reach, seen };
  };
  const SEA_BED = -12;

  it('is a wide swing in from the open sea where there is one', () => {
    const { bend, reach, seen } = sail(() => SEA_BED);
    expect([bend, reach]).toEqual([130, SEA]);
    expect(Math.max(...seen.map((p) => p.z))).toBeGreaterThan(SEA - 20);
  });

  it('stops short of an island, and of the sides of an inlet', () => {
    const isle = (x: number, z: number) => (Math.hypot(x, z - 620) < 150 ? 4 : SEA_BED);
    const inlet = (x: number) => (Math.abs(x) > 95 ? 3 : SEA_BED);
    for (const h of [isle, inlet]) {
      const { seen, reach } = sail(h);
      expect(reach).toBeGreaterThan(300);
      for (const p of seen)
        for (const k of p.z > 13 ? [-40, 0, 40] : [0])
          expect(h(p.x + Math.cos(p.h) * k, p.z - Math.sin(p.h) * k)).toBeLessThan(0);
    }
  });

  it('on a pool it only comes and goes at the quay, all there while it lies alongside', () => {
    const { seen, reach } = sail((x, z) => (Math.hypot(x, z - 60) < 75 ? SEA_BED : 2));
    expect(reach).toBeLessThan(80);
    expect(seen.filter((p) => p.size > 0.55).length).toBeGreaterThan(200);
  });
});

describe('planes', () => {
  it('fly at a plane’s speed and come and go high up, far off', () => {
    let last: Placed | null = null;
    let top = 0;
    let stood = 0;
    for (let t = 0; t <= PLANE_ROUND; t += 0.25) {
      const p = spot();
      const on = planeAt(0, t, p);
      if (on && last) {
        const d = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z);
        top = Math.max(top, (d / 0.25) * PER_SECOND);
        if (d < 1e-6) stood += 0.25;
        expect(turned(last.h, p.h), `a turn at ${t}`).toBeLessThan(0.1);
      } else if (!!last !== on) expect((on ? p : last!).y, `coming or going at ${t}`).toBeGreaterThan(100);
      last = on ? { ...p } : null;
    }
    expect(top, 'metres a second').toBeLessThan(150);
    expect(stood, 'ticks at the gate').toBeGreaterThan(150);
  });

  it('keep clear of each other in the air and on the ground', () => {
    let near = Infinity;
    for (let t = 0; t < PLANE_ROUND; t += 0.5) {
      const at: Placed[] = [];
      for (let k = 0; k < 3; k++) {
        const p = spot();
        if (planeAt(k, (t + (k * PLANE_ROUND) / 3) % PLANE_ROUND, p)) at.push(p);
      }
      for (let i = 0; i < at.length; i++)
        for (let k = i + 1; k < at.length; k++)
          near = Math.min(near, Math.hypot(at[i]!.x - at[k]!.x, at[i]!.y - at[k]!.y, at[i]!.z - at[k]!.z));
    }
    expect(near, 'the nearest two planes came, m').toBeGreaterThan(24);
  });

  it('keep over the hills round an airport, and come down to its runway all the same', () => {
    // (A rock 43 m high 100 m out from the fence on the way in, and a long ridge on the way out.)
    const h = (x: number) => (x > 250 && x < 300 ? 43 : x < -400 && x > -700 ? 95 : 0);
    const lift = planeLift(h);
    const plain = planeLift(() => 0);
    expect(plain).toEqual({ down: 0, up: 0 });
    let last: Placed | null = null;
    for (let t = 0; t < PLANE_ROUND; t += 0.5) {
      const p = spot();
      const on = planeAt(0, t, p, lift);
      if (on) expect(p.y - h(p.x), `over the ground at ${p.x}`).toBeGreaterThan(0);
      if (on && Math.abs(p.x) < 150) {
        const q = spot();
        planeAt(0, t, q);
        expect(p).toEqual(q);
      }
      if (on && last) {
        expect(Math.abs(p.y - last.y), `up or down at ${p.x}`).toBeLessThan(4);
        expect(Math.abs(p.pitch), 'nose up or down').toBeLessThan(0.5);
      }
      last = on ? p : null;
    }
  });
});

describe('a port that closes', () => {
  const port = (def: 'airport' | 'seaport') => {
    const civic = { id: 1, def, x: 900, y: 0, z: 900, angle: 0, side: 1, modules: [], access: true };
    const c = { ...civic, damage: 0, flooded: false };
    const region = { shipLoads: 200, flows: { visitors: { air: 90 } } };
    const world = {
      civics: new Map([[1, c]]),
      stats: { region },
      terrainVersion: 1,
      heightAt: () => (def === 'seaport' ? -20 : 0),
      onCivics: () => () => undefined,
      net: { nearestSegment: () => null },
    } as unknown as ClientWorld;
    return { c, region, r: new PortRenderer(world) };
  };

  for (const [def, round] of [
    ['airport', PLANE_ROUND],
    ['seaport', SHIP_ROUND],
  ] as const)
    it(
      `sees off what is on its way, and nothing more comes to it: an ${def} out of action`.replace(
        'an s',
        'a s',
      ),
      () => {
        const { c, r } = port(def);
        const mesh = r.group.children.find(
          (o) => o.name === (def === 'airport' ? 'planes' : 'ships'),
        ) as InstancedMesh;
        const size = () => {
          const a = mesh.instanceMatrix.array;
          return mesh.count ? Math.hypot(a[0]!, a[1]!, a[2]!) : 0;
        };
        let t = 0;
        for (; t < 150; t += 0.5) r.update(t);
        expect(size()).toBeGreaterThan(0.9);
        c.damage = 18;
        let was = size();
        for (; t < round; t += 0.5) {
          r.update(t);
          // (Never gone from one frame to the next.)
          if (!size()) expect(was).toBeLessThan(0.2);
          was = size();
        }
        for (; t < 2 * round; t += 0.5) {
          r.update(t);
          expect(size(), `at ${t}`).toBe(0);
        }
        c.damage = 0;
        let seen = 0;
        for (; t < 3 * round + 200; t += 0.5) {
          r.update(t);
          if (size() > 0.9) seen++;
        }
        expect(seen, 'and they come again').toBeGreaterThan(100);
      },
    );

  it('and one with fewer to come lets a ship under way go its way', () => {
    const { region, r } = port('seaport');
    for (let t = 0; t < 300; t += 0.5) r.update(t);
    expect(r.counts.ships).toBe(1);
    region.shipLoads = 0;
    r.update(300.5);
    expect(r.counts.ships).toBe(1);
  });
});

/**
 * What flies and sails by night: red to the left and green to the right whichever way it goes, a white light that
 * winks as gently as the player asks, landing lights to land by, and a runway that shows where it is.
 */
import { describe, expect, it } from 'vitest';
import { BufferAttribute, Matrix4, Vector3 } from 'three';
import type { ClientWorld } from '../src/client/world';
import { Calm, WINK, winkAt } from '../src/render/calm';
import { UNIT_KINDS, unitModel } from '../src/render/assets/unitModels';
import {
  DRIVEN_LAMPS,
  FERRY_LAMPS,
  MOTOR_LAMPS,
  PLANE_LAMPS,
  SAIL_LAMPS,
  SHIP_LAMPS,
  unitLamps,
  type Lamp,
} from '../src/render/navLights';
import {
  PLANE_ROUND,
  SHIP_ROUND,
  planeAt,
  planeLit,
  runwayLamps,
  type Placed,
} from '../src/render/portTracks';
import { PortRenderer } from '../src/render/ports';
import { VehicleLights } from '../src/render/vehicleLights';
import { UNIT } from '../src/data/war';

interface Point {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
}
function points(l: VehicleLights): Point[] {
  const g = l.points.geometry;
  const at = g.getAttribute('position') as BufferAttribute;
  const c = g.getAttribute('color') as BufferAttribute;
  return Array.from({ length: l.count }, (_, i) => ({
    ...{ x: at.getX(i), y: at.getY(i), z: at.getZ(i) },
    ...{ r: c.getX(i), g: c.getY(i), b: c.getZ(i) },
  }));
}
const red = (p: Pick<Point, 'r' | 'g'>) => p.r > 0.3 && p.g < p.r * 0.3;
const green = (p: Pick<Point, 'r' | 'g'>) => p.g > 0.3 && p.r < p.g * 0.3;
const night = () => {
  const l = new VehicleLights();
  l.night = 1;
  l.begin();
  return l;
};

/** A town with an airport on flat ground, busy enough for three planes, and a seaport. */
const world = () =>
  ({
    civics: new Map(
      [
        { id: 1, def: 'airport', x: 900, y: 4, z: 500, angle: 0.4, side: 1, modules: [] },
        { id: 2, def: 'seaport', x: 300, y: 0, z: 1500, angle: 1.1, side: 1, modules: [] },
      ].map((c) => [c.id, c]),
    ),
    stats: { region: { shipLoads: 400, flows: { visitors: { air: 5000 } } } },
    ...{ terrainVersion: 1, roadsVersion: 1, heightAt: () => -20, onCivics: () => () => undefined },
    net: { nearestSegment: () => null },
  }) as unknown as ClientWorld;

describe('red to the left, green to the right', () => {
  const sets: [string, readonly Lamp[]][] = [
    ['plane', PLANE_LAMPS],
    ['ship', SHIP_LAMPS],
    ['ferry', FERRY_LAMPS],
    ['sailing boat', SAIL_LAMPS],
    ['motor boat', MOTOR_LAMPS],
    ['driven boat', DRIVEN_LAMPS],
  ];
  it.each(sets)('a %s, whichever way it goes', (_name, lamps) => {
    for (const heading of [0, 1.1, 2.9, -2]) {
      const m = new Matrix4().makeRotationY(heading).setPosition(100, 0, 200);
      for (const back of [false, true]) {
        const l = night();
        l.shine(lamps, m.elements, 0, { nav: 1 }, back);
        const go = back ? heading + Math.PI : heading;
        // Ahead is (cos, −sin); to its right is (sin, cos).
        const right = (p: Point) => (p.x - 100) * Math.sin(go) + (p.z - 200) * Math.cos(go);
        const all = points(l);
        expect(all.filter(red)).toHaveLength(1);
        expect(all.filter(green)).toHaveLength(1);
        expect(right(all.find(green)!)).toBeGreaterThan(0.2);
        expect(right(all.find(red)!)).toBeLessThan(-0.2);
      }
    }
  });

  const out = UNIT_KINDS.filter((k) => UNIT.get(k)!.domain !== 'land');
  it.each(out)('the forces’ %s, at the ends of its own shape', (kind) => {
    const u = unitModel(kind);
    const lamps = unitLamps(u, UNIT.get(kind)!.domain === 'sea');
    const [r, g] = [lamps.find((l) => red({ r: l.c[0], g: l.c[1] }))!, lamps.find((l) => green({ r: l.c[0], g: l.c[1] }))!]; // prettier-ignore
    // (Its front is −z: its right is +x.)
    expect(g.at[0]).toBeGreaterThan(0);
    expect(r.at[0]).toBeLessThan(0);
    let [x, y, z] = [0, 0, 0];
    for (let i = 0; i < u.positions.length; i += 3) {
      x = Math.max(x, Math.abs(u.positions[i]!));
      y = Math.max(y, u.positions[i + 1]!);
      z = Math.max(z, Math.abs(u.positions[i + 2]!));
    }
    for (const l of lamps) {
      expect(Math.abs(l.at[0])).toBeLessThan(x + 0.4);
      expect(l.at[1]).toBeLessThan(y + 0.5);
      expect(Math.abs(l.at[2])).toBeLessThan(z + 0.4);
    }
  });
});

describe('a light that winks', () => {
  it('is out most of the time, and never flashes as often as three times a second', () => {
    let lit = 0;
    let flashes = 0;
    let was = 0;
    for (let t = 0; t < 13; t += 0.01) {
      const k = winkAt(t, 1.3, false);
      if (k > 0) lit++;
      if (k > 0.5 && was === 0) flashes++;
      was = k;
    }
    expect(flashes).toBe(10);
    expect(lit / 1300).toBeLessThan((WINK / 1.3) * 1.1);
  });

  it('with flashes softened it swells and ebbs, and is never out', () => {
    let step = 0;
    let least = 1;
    for (let t = 0; t < 13; t += 0.02) {
      step = Math.max(step, Math.abs(winkAt(t + 0.02, 1.3, true) - winkAt(t, 1.3, true)));
      least = Math.min(least, winkAt(t, 1.3, true));
    }
    expect(least).toBeGreaterThan(0.2);
    expect(step).toBeLessThan(0.02);
  });

  it('and with less motion it just shines', () => {
    const calm = new Calm(() => true);
    const all = Array.from({ length: 50 }, (_, k) => calm.wink(k * 0.13, 1.3));
    expect(new Set(all).size).toBe(1);
    expect(all[0]).toBeGreaterThan(0.2);
  });
});

describe('a plane’s round', () => {
  it('lands and takes off by its landing lights, and stands dark at its gate', () => {
    const p: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
    for (let k = 0; k < 3; k++) {
      let gate = 0;
      const last = new Vector3();
      for (let t = 0; t < PLANE_ROUND; t++) {
        if (!planeAt(k, t, p)) continue;
        const lit = planeLit(k, t, {});
        const moved = last.distanceTo(new Vector3(p.x, p.y, p.z));
        last.set(p.x, p.y, p.z);
        const climbing = p.pitch > 0.08;
        if (p.y > 0.3 && !climbing) expect(lit.ahead, `landing at ${t}`).toBe(1);
        if (p.y > 0.3) expect(lit.wink, `in the air at ${t}`).toBe(1);
        if (p.y > 0.3 && p.y < 40) expect(lit.ahead).toBeGreaterThan(0.9);
        if (climbing && p.y > 150) expect(lit.ahead).toBe(0);
        if (moved === 0 && t > 0) {
          gate++;
          expect(lit, `at its gate at ${t}`).toEqual({ nav: 0, wink: 0, ahead: 0 });
          // (The last inch it rolls is neither.)
        } else if (moved > 0.1) expect(lit.nav, `under way at ${t}`).toBe(1);
      }
      expect(gate).toBeGreaterThan(200);
    }
  });
});

describe('an airport and a harbour after dark', () => {
  const round = (set: (l: VehicleLights) => void, look: (l: VehicleLights, r: PortRenderer) => void) => {
    const lights = new VehicleLights();
    set(lights);
    const r = new PortRenderer(world(), lights, new Calm(() => false));
    for (let t = 0; t < SHIP_ROUND; t += 10) {
      lights.begin();
      r.update(t, t / 8);
      lights.end();
      look(lights, r);
    }
  };

  it('by day no lamp is lit, and nothing of them is drawn', () => {
    round(
      (l) => (l.night = 0),
      (l) => {
        expect(l.count + l.pools.count).toBe(0);
        expect(l.points.visible || l.pools.mesh.visible).toBe(false);
      },
    );
  });

  it('the runway shows from one end to the other, and goes dark with the city', () => {
    const lamps = runwayLamps();
    // Both edges at every step, well clear of a plane on the middle line; green where it comes in, red at the end.
    const edge = lamps.filter((l) => l.at === 'edge');
    for (const l of edge) expect(edge.some((o) => o.x === l.x && Math.abs(o.z + l.z - 90) < 1e-6 && o !== l)).toBe(true); // prettier-ignore
    expect(Math.min(...edge.map((l) => Math.abs(l.z - 45)))).toBeGreaterThan(9);
    const p: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
    planeAt(0, 195, p);
    const side = Math.sign(p.x);
    expect(lamps.filter((l) => l.at === 'start').every((l) => Math.sign(l.x) === side)).toBe(true);
    expect(lamps.filter((l) => l.at === 'end').every((l) => Math.sign(l.x) === -side)).toBe(true);
    // Put out by the mayor, only what flies and sails is lit.
    let [on, off] = [0, 0];
    round(
      (l) => (l.night = 1),
      (l) => (on += l.count),
    );
    round(
      (l) => Object.assign(l, { night: 1, town: 0 }),
      (l) => (off += l.count),
    );
    expect(on - off).toBe(lamps.length * (SHIP_ROUND / 10));
  });

  it('every lamp of a plane is on the plane, and what its landing lights show is on the ground ahead of it', () => {
    let pools = 0;
    round(
      (l) => Object.assign(l, { night: 1, town: 0 }),
      (l, r) => {
        for (const p of points(l)) {
          const near = Math.min(...r.shown.map((s) => Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) - (s.kind === 'ship' ? 64 : 0))); // prettier-ignore
          expect(near).toBeLessThan(18);
        }
        pools = Math.max(pools, l.pools.count);
      },
    );
    expect(pools).toBeGreaterThan(8);
  });

  it('a phone draws no more light on the water than it is given', () => {
    let most = 0;
    round(
      (l) => {
        l.night = 1;
        l.pools.most = 5;
      },
      (l) => (most = Math.max(most, l.pools.count)),
    );
    expect(most).toBe(5);
  });
});

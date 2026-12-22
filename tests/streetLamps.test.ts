import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { JUNCTION } from '../src/data/balance';
import { ROAD_TYPES, type RoadTypeId } from '../src/data/roads';
import { RoadRenderer } from '../src/render/roads';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { StreetLightRenderer } from '../src/render/streetLights';
import type { Sim } from '../src/sim/sim';
import { Drawn, lawn, worldOf } from './drawn';
import { connectPoint, newSim, road } from './helpers';

const rich = (sim: Sim) => {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9e6 });
};

/** The posts' feet and the pools of light, as the renderer places them. */
function lamps(w: ClientWorld): { posts: Vector3[]; pools: Matrix4[]; roads: RoadRenderer } {
  const roads = new RoadRenderer(w);
  const r = new StreetLightRenderer(w, roads);
  r.update(1);
  const [posts, , pools] = r.group.children as InstancedMesh[];
  const at = (m: InstancedMesh, k: number) => {
    const out = new Matrix4();
    m.getMatrixAt(k, out);
    return out;
  };
  const all = Array.from({ length: r.count }, (_, k) => k);
  return {
    posts: all.map((k) => new Vector3().setFromMatrixPosition(at(posts!, k))),
    pools: all.map((k) => at(pools!, k)),
    roads,
  };
}

/** Lamps standing on asphalt that a car can drive on. */
function inTraffic({ posts, roads }: ReturnType<typeof lamps>): string[] {
  const asphalt = new Drawn(roads.group, (n) => n.startsWith('regional'));
  const isRoad = (t: { col: [number, number, number] }) =>
    (['street', 'avenue', 'motorway'] as RoadTypeId[]).some(
      (k) =>
        Math.abs(t.col[0] - ROAD_STYLES[k].asphalt.r) < 1e-4 &&
        Math.abs(t.col[2] - ROAD_STYLES[k].asphalt.b) < 1e-4,
    );
  return posts
    .filter((p) => asphalt.over(p.x, p.z, isRoad).length)
    .map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`);
}

describe('street lamps', () => {
  it('none stands in the junction where a street leaves an avenue at a sharp angle', () => {
    const sim = newSim({ seed: 'x' });
    rich(sim);
    road(
      sim,
      [
        { x: 100, z: 1300 },
        { x: 500, z: 1300 },
      ],
      'avenue',
    );
    road(
      sim,
      [
        { x: 300, z: 1300 },
        { x: 400, z: 1370 },
      ],
      'street',
    );
    const placed = lamps(worldOf(sim));
    expect(placed.posts.length).toBeGreaterThan(8);
    expect(inTraffic(placed)).toEqual([]);
  });

  it('nor in the lanes where a ramp leaves a highway', () => {
    const sim = newSim({ seed: 'x' });
    rich(sim);
    const z = connectPoint(sim).z + 300;
    road(
      sim,
      [
        { x: 124, z },
        { x: 784, z },
      ],
      'motorway',
    );
    road(
      sim,
      [
        { x: 454, z },
        { x: 494, z: z - 12 },
        { x: 514, z: z - 100 },
      ],
      'ramp',
    );
    const placed = lamps(worldOf(sim));
    expect(placed.posts.length).toBeGreaterThan(12);
    expect(inTraffic(placed)).toEqual([]);
  });

  it('each pool of light lies along a climbing street', () => {
    const sim = newSim({ seed: 'hill', preset: 'highlands' });
    rich(sim);
    const c = connectPoint(sim);
    road(sim, [c, { x: 560, z: 1030 }], 'avenue');
    road(
      sim,
      [
        { x: 560, z: 1030 },
        { x: 560, z: 1060 },
      ],
      'street',
    );
    road(
      sim,
      [
        { x: 560, z: 1060 },
        { x: 840, z: 1060 },
      ],
      'street',
    );
    const w = worldOf(sim);
    const { pools } = lamps(w);
    let steepest = 0;
    let slopes = 0;
    for (const m of pools) {
      const mid = new Vector3().setFromMatrixPosition(m);
      if (Math.abs(mid.z - 1060) > 5 || mid.x < 590 || mid.x > 810) continue;
      const rise = (lawn(w.heights, mid.x + 8, mid.z) - lawn(w.heights, mid.x - 8, mid.z)) / 16;
      steepest = Math.max(steepest, Math.abs(rise));
      slopes++;
      for (const end of [-8, 8]) {
        const p = new Vector3(end, 0, 0).applyMatrix4(m);
        const over = p.y - lawn(w.heights, p.x, p.z);
        // Above the asphalt (0.2 m over the ground) and not far off it, uphill and down.
        expect(over).toBeGreaterThan(0.2);
        expect(over).toBeLessThan(0.42 + 0.5);
      }
    }
    expect(slopes).toBeGreaterThan(4);
    expect(steepest).toBeGreaterThan(0.08);
  });

  it('no tree may stand on a roundabout or the footway round it', () => {
    const sim = newSim({ seed: 'x' });
    rich(sim);
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 760, z: c.z }], 'avenue');
    road(
      sim,
      [
        { x: c.x + 250, z: c.z - 200 },
        { x: c.x + 250, z: c.z + 420 },
      ],
      'street',
    );
    const r = sim.dispatch({ type: 'roundabout', at: { x: c.x + 250, z: c.z } });
    expect(r.ok).toBe(true);
    const w = worldOf(sim);
    const roads = new RoadRenderer(w);
    const node = [...w.netState.nodes.values()].find((n) => n.roundabout)!;
    const back = node.roundabout! + JUNCTION.ringWidth / 2 + ROAD_TYPES.avenue.sidewalk;
    for (let a = 0; a < 360; a += 5)
      for (const d of [back - 0.2, back - 2, node.roundabout!, 4])
        expect(
          roads.onRoad(
            node.x + Math.cos((a * Math.PI) / 180) * d,
            node.z + Math.sin((a * Math.PI) / 180) * d,
            1.5,
          ),
        ).toBe(true);
    // And one may just outside it, between the roads.
    const k = Math.SQRT1_2 * (back + 3);
    expect(roads.onRoad(node.x + k, node.z + k, 1.5)).toBe(false);
  });
});

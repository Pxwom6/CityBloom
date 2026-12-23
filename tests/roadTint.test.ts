/**
 * Colours laid over roads (the data maps, a district's, a line's) lie on the road as it is drawn, on a hillside
 * too: they were flat strips from kerb to kerb, half in the hill and half in the air.
 */
import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { ROAD_TYPES, isRail } from '../src/data/roads';
import { RoadTint, type RoadTintPiece } from '../src/render/roadTint';
import { streets } from './streets';

const HILL = new URL('./fixtures/streets/hill.citybloom', import.meta.url);
const DEMO = new URL('../public/demo.citybloom', import.meta.url);

describe('colours on the roads', () => {
  for (const [name, file, roads, uneven] of [
    ['a hill town', HILL, 8, 2],
    ['a town of avenues', DEMO, 40, 8],
  ] as const)
    it(`follow the ground on steep streets, over bends and at junctions in ${name}`, () => {
      const { world } = streets(file);
      const list: RoadTintPiece[] = [];
      let steep = 0;
      for (const seg of world.netState.segments.values()) {
        if (isRail(seg.type) || world.deckOf(seg.id)) continue;
        const curve = world.net.curve(seg.id);
        const half = ROAD_TYPES[seg.type].width / 2 + 0.5;
        const p = curve.pointAt(curve.length / 2);
        const t = curve.tangentAt(curve.length / 2);
        const side = (o: number) => world.ground.h(p.x + t.z * o, p.z - t.x * o);
        const mid = (world.ground.h(p.x, p.z) - (side(half) + side(-half)) / 2) * 2;
        if (Math.abs(mid) > 0.1 || Math.abs(side(half) - side(-half)) > 1) steep++;
        list.push({
          curve,
          v: list.length % 2 ? [0.2, 0.9] : [0.5, 0.5],
          half,
          ...(seg.oneway ? { dir: 1 } : {}),
        });
      }
      expect(list.length).toBeGreaterThan(roads);
      expect(steep, 'streets on uneven ground').toBeGreaterThan(uneven);
      const discs = [...world.netState.nodes.values()].map((n) => ({ x: n.x, z: n.z, r: 9, v: 0.5 }));
      const tint = new RoadTint(world.ground, 'traffic', 1);
      tint.show(list, 'traffic', discs);
      const pos = (tint.group.children[0] as Mesh).geometry.getAttribute('position');
      let [low, high] = [Infinity, -Infinity];
      const at = (x: number, y: number, z: number) => {
        const up = y - Math.max(0, world.ground.h(x, z));
        low = Math.min(low, up);
        high = Math.max(high, up);
      };
      for (let i = 0; i < pos.count; i += 3) {
        const v = [0, 1, 2].map((k) => [pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)] as const);
        const mean = (...w: number[]) =>
          at(
            ...([0, 1, 2].map((c) => w.reduce((s, x, k) => s + x * v[k]![c]!, 0)) as [
              number,
              number,
              number,
            ]),
          );
        for (const w of [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [0.5, 0.5, 0],
          [0, 0.5, 0.5],
          [1 / 3, 1 / 3, 1 / 3],
        ])
          mean(...w);
      }
      // Over the pavement (0.34 m), and never a hand's breadth off it.
      expect(low).toBeGreaterThan(0.39);
      expect(high).toBeLessThan(0.7);
    });
});

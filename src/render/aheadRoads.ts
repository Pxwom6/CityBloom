/**
 * This player's own roads in a shared city while the room has yet to answer (net-smooth, `client/ahead.ts`):
 * drawn as the road will be, on the ground as it lies now. The real one takes its place a moment later, with
 * its junctions and its earthworks.
 */
import { Group, Mesh, type Material } from 'three';
import type { RoadTypeId } from '../data/roads';
import type { AheadRoads, RoadPiece } from '../client/ahead';
import type { ClientWorld } from '../client/world';
import { Curve } from '../sim/geom';
import { GeoBuffer, mergeChunks } from './geoBuffer';
import { buildSegmentRibbon } from './roadMesh';
import { ROAD_STYLES } from './roadStyle';

export class AheadRoadLayer implements AheadRoads {
  readonly group = new Group();
  private meshes = new Map<number, Mesh>();

  constructor(
    private readonly world: ClientWorld,
    private readonly material: Material,
  ) {
    this.group.name = 'ahead-roads';
  }

  show(key: number, pieces: RoadPiece[], type: RoadTypeId): void {
    this.drop(key);
    const buf = new GeoBuffer(1024);
    const style = ROAD_STYLES[type];
    const { net } = this.world;
    // Up to the kerb of a road it joins, not over it.
    const trim = (p: { x: number; z: number }): number => {
      const hit = net.nearestSegment(p, 1.5);
      return hit ? net.halfWidth(hit.seg) : 0;
    };
    for (const p of pieces) {
      const curve = new Curve(p.a, p.c, p.b);
      const from = Math.min(trim(p.a), curve.length / 2);
      const to = Math.max(curve.length - trim(p.b), curve.length / 2);
      buildSegmentRibbon(buf, curve, style, from, to, this.world.ground);
    }
    if (!buf.n) return;
    const mesh = new Mesh(mergeChunks([buf.trimmed()]), this.material);
    mesh.receiveShadow = true;
    mesh.name = 'ahead-road';
    this.meshes.set(key, mesh);
    this.group.add(mesh);
  }

  drop(key: number): void {
    const mesh = this.meshes.get(key);
    if (!mesh) return;
    this.meshes.delete(key);
    this.group.remove(mesh);
    mesh.geometry.dispose();
  }
}

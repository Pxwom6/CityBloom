/**
 * Dev: which saves have a street bridge and a hilly street to stand on.
 * npx tsx scripts/dev/streetspots.ts save.citybloom …
 */
import { basename } from 'node:path';
import { ROAD_TYPES } from '../../src/data/roads';
import { streets } from '../../tests/streets';

for (const file of process.argv.slice(2)) {
  const { world } = streets(file);
  let [bridges, over, steepest, walks] = [0, 0, 0, 0];
  for (const seg of world.netState.segments.values()) {
    const type = ROAD_TYPES[seg.type];
    const curve = world.net.curve(seg.id);
    if (!type.sidewalk || !type.access || curve.length < 40) continue;
    walks++;
    const h = (s: number) => {
      const p = curve.pointAt(s);
      return { p, y: world.roadHeight(seg.id, s, p.x, p.z) };
    };
    const mid = h(curve.length / 2);
    const up = mid.y - world.ground.h(mid.p.x, mid.p.z);
    if (up > 1.5) bridges++;
    over = Math.max(over, up);
    steepest = Math.max(steepest, Math.abs(h(curve.length / 2 + 8).y - h(curve.length / 2 - 8).y) / 16);
  }
  console.log(
    `${basename(file).padEnd(28)} streets ${String(walks).padStart(4)}  bridges ${String(bridges).padStart(3)}  highest ${over.toFixed(1)} m  steepest ${(steepest * 100).toFixed(1)} %`,
  );
}

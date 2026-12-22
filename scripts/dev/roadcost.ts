// Dev (polish): what drawing a city's roads and zones costs: triangles, and the time to build them all
// again and to redraw one road (as while a player draws). Compare runs made turn about on a quiet Mac.
// Usage: npx tsx scripts/dev/roadcost.ts city.gz [more saves]
import { readFileSync } from 'node:fs';
import type { Group, Mesh } from 'three';
import { decodeSave } from '../../src/client/saves';
import { ClientWorld, type NetChanges } from '../../src/client/world';
import { RoadRenderer } from '../../src/render/roads';
import { ZoneRenderer } from '../../src/render/zones';
import { Sim } from '../../src/sim/sim';

const triangles = (g: Group, which: (name: string) => boolean) => {
  let n = 0;
  g.traverse((o) => {
    const pos = (o as Mesh).geometry?.getAttribute('position');
    if (pos && which(o.name)) n += pos.count / 3;
  });
  return n;
};
const cpu = (f: () => void) => {
  const a = process.cpuUsage();
  f();
  return process.cpuUsage(a).user / 1000;
};

for (const file of process.argv.slice(2)) {
  const world = new ClientWorld(Sim.fromSave(decodeSave(readFileSync(file))).snapshot());
  // The renderer's own listener for changes to the roads, to time one of them alone.
  let changed: (c: NetChanges) => void = () => {};
  const onNet = world.onNet.bind(world);
  world.onNet = (l) => {
    changed = l;
    return onNet(l);
  };
  const roads = new RoadRenderer(world);
  const st = world.netState;
  const ids = [...st.segments.keys()];
  const all = { segments: new Set(ids), nodes: new Set(st.nodes.keys()), blocks: new Set<number>() };
  const best = Math.min(...Array.from({ length: 12 }, () => cpu(() => changed(all))));
  const one: number[] = [];
  for (let rep = 0; rep < 5; rep++)
    for (const id of ids.filter((_, i) => i % 5 === rep)) {
      const s = st.segments.get(id)!;
      one.push(
        cpu(() => changed({ segments: new Set([id]), nodes: new Set([s.a, s.b]), blocks: new Set() })),
      );
    }
  one.sort((a, b) => a - b);
  const zones = new ZoneRenderer(world);
  const regional = (n: string) => n.startsWith('regional');
  console.log(
    `${file.split('/').pop()}: ${ids.length} roads, ${triangles(roads.group, (n) => !regional(n))} triangles, ` +
      `${triangles(roads.group, regional)} in the regional highway and railway, ${triangles(zones.group, () => true)} in zones; ` +
      `all built and merged again in ${best.toFixed(0)} ms, one in ${one[one.length >> 1]!.toFixed(1)} ms ` +
      `(95th ${one[Math.floor(one.length * 0.95)]!.toFixed(1)})`,
  );
}

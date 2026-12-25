/**
 * What it costs a player's worker to show their own work ahead of the room (net-smooth): the piece of the city
 * taken, the command tried on it and laid over a frame, on a saved city.
 *
 *   npx tsx scripts/dev/foreseecost.ts bench-results/city.gz
 */
import { readFileSync } from 'node:fs';
import type { Command } from '../../src/sim/commands';
import { AheadFrames } from '../../src/sim/aheadFrames';
import { decodeSave } from '../../src/sim/saveBytes';
import { Sim } from '../../src/sim/sim';

const file = process.argv[2] ?? 'bench-results/city.gz';
const sim = Sim.fromSave(decodeSave(new Uint8Array(readFileSync(file))));
sim.shared = true;
sim.collectFrame();
const s = sim.state;
console.log(`${s.buildings.size} buildings, ${s.net.segments.size} roads`);
const segs = [...s.net.segments.values()].filter((x) => x.type !== 'highway' && x.type !== 'mainline');
const mid = segs[Math.floor(segs.length / 2)]!;
const p = sim.net.curve(mid.id).pointAt(20);
const cmds: Record<string, Command> = {
  road: {
    type: 'buildRoad',
    road: 'street',
    points: [
      { x: p.x + 31, z: p.z - 90 },
      { x: p.x + 31, z: p.z + 90 },
    ],
  },
  upgrade: { type: 'upgradeRoad', seg: mid.id, road: mid.type === 'street' ? 'avenue' : 'street' },
  bulldoze: { type: 'bulldoze', target: { kind: 'segment', id: mid.id } },
  stop: { type: 'placeStop', x: p.x, z: p.z },
  ground: { type: 'terraform', mode: 'raise', points: [{ x: p.x + 60, z: p.z + 60 }], radius: 40 },
};
let ref = 1;
for (const [name, cmd] of Object.entries(cmds)) {
  const times: number[] = [];
  let seen = false;
  for (let k = 0; k < 12; k++) {
    const frames = new AheadFrames((e) => console.error(e));
    frames.add(ref++, cmd, 1);
    const frame = sim.collectFrame();
    const t0 = performance.now();
    seen = !!frames.lay(sim, frame).ahead;
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const [median, most] = [times[6]!, times[11]!].map((t) => t.toFixed(1));
  const why = sim.preview(cmd, 1);
  console.log(
    `${name.padEnd(9)} ${median} ms (most ${most}) ${seen ? '' : `not shown: ${why.ok ? '' : why.reason}`}`,
  );
}

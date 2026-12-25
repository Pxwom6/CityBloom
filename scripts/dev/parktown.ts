/**
 * A city with a theme park in it, for pictures and measurements (docs/plans/light-feet.md).
 *
 *   npx tsx scripts/dev/parktown.ts out.citybloom --in city.citybloom [--coasters noodle,dipper]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { PARK_INFO, READY_COASTERS } from '../../src/data/park';
import type { Command } from '../../src/sim/commands';
import { fineKey, frameOf, landKey, snapTo, type ParkThing } from '../../src/sim/park/plan';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_HOUR } from '../../src/sim/time';

const argv = process.argv.slice(2);
const flag = (name: string, d?: string) =>
  argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : d;
const [out, from] = [argv[0]!, flag('in')!];
const bytes = readFileSync(from);
const sim = Sim.fromSave(from.endsWith('.gz') ? JSON.parse(strFromU8(gunzipSync(bytes))) : decodeSave(bytes));
sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });

// The gate goes by whichever road has the most free ground behind it.
let best: { x: number; z: number; n: number } | null = null;
const { nodes, segments } = sim.state.net;
for (const s of segments.values()) {
  const [a, b] = [nodes.get(s.a)!, nodes.get(s.b)!];
  const { x, z } = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const n = { x: -(b.z - a.z) / l, z: (b.x - a.x) / l };
  for (const by of [-20, 20]) {
    const at = { x: x + n.x * by, z: z + n.z * by };
    const r = sim.preview({ type: 'buildPark', ...at });
    const free = r.ok ? (r.info!.squares as number[]).length : 0;
    if (free > (best?.n ?? 0)) best = { ...at, n: free };
  }
}
if (!best) throw new Error('no room for a park here');
const built = sim.dispatch({ type: 'buildPark', x: best.x, z: best.z });
if (!built.ok) throw new Error(built.reason);
for (let k = 0; k < 12; k++) {
  const squares: number[] = [];
  for (let j = 0; j < 20; j++) for (let i = -12; i < 12; i++) squares.push(landKey(i, j));
  if (!sim.dispatch({ type: 'paintPark', on: true, squares }).ok) break;
}
// A path straight back, and one across every so often.
const path: number[] = [];
for (let b = 0; b < 60; b++) for (const a of [-1, 0]) path.push(fineKey(a, b));
for (const b of [10, 30, 50]) for (let a = -40; a < 40; a++) path.push(fineKey(a, b));
for (const k of path) sim.dispatch({ type: 'paintPath', on: true, squares: [k] });

function put(kind: ParkThing['kind'], ready?: string): boolean {
  const info = READY_COASTERS.find((c) => c.id === ready);
  for (let v = 8; v < 260; v += 4)
    for (let u = 0; u < 160; u += 4)
      for (const side of [-1, 1]) {
        const at = snapTo({ kind, turn: 0, w: info?.w, d: info?.d }, u * side, v);
        const coaster = info ? { coaster: { ready: info.id } } : {};
        const cmd = { type: 'placeRide', kind, u: at.x, v: at.z, turn: 0, ...coaster } as Command;
        const dry = sim.preview(cmd);
        if (dry.ok && dry.info!.joined) return sim.dispatch(cmd).ok;
      }
  return false;
}
for (const c of flag('coasters', 'noodle,dipper')!.split(',')) console.log(c, put('coaster', c));
for (const p of PARK_INFO) console.log(p.id, put(p.id));
sim.advance(8 * TICKS_PER_HOUR);
const f = frameOf(sim.state.park)!;
console.log(`gate at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}; ${sim.state.park!.things.size} things, ${sim.stats().population} residents`); // prettier-ignore
const save = sim.save();
writeFileSync(out, out.endsWith('.gz') ? gzipSync(strToU8(JSON.stringify(save))) : encodeSave(save));

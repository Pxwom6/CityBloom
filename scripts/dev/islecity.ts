/**
 * A big city on the Islands whose other islands are joined by ferry and nothing else (City Life, "a ferry
 * joins"): avenues over every island with room for them, homes, shops, works and services of its own on each,
 * and piers between. Grown as `scripts/bench.ts --big` grows its city, then timed tick by tick with what each
 * system takes, and the finding of the ferries' ways afresh.
 *
 *   npx tsx scripts/dev/islecity.ts [months=30] [--seed s] [--pairs 2] [--save out.gz]
 *   npx tsx scripts/dev/islecity.ts --load out.gz [months=3]      (only the timing)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { GRID_RES, MAP_SIZE } from '../../src/data/world';
import { buildPier, crossings, fromRoads, landPieces, pierSites, placeOnRoads } from '../../src/sim/ai/isles';
import { Sim } from '../../src/sim/sim';
import { ferryPiers, ferryWays } from '../../src/sim/systems/ferries';
import { TICKS_PER_MONTH } from '../../src/sim/time';

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined);
const months = Number(args.find((a, i) => /^\d+$/.test(a) && !args[i - 1]?.startsWith('--')) ?? 30);
const pairs = Number(opt('pairs') ?? 2);
/** An island is built on from this many cells of 16 m. */
const LEAST = 350;
const SPACING = 110;

/** The seed with the most land to build on, of forty. */
function roomiest(): string {
  let best = 'isle0';
  let most = 0;
  for (let k = 0; k < 40; k++) {
    const { cells } = landPieces(Sim.create({ seed: `isle${k}`, preset: 'islands', sandbox: true }));
    const room = cells.filter((c) => c > LEAST).reduce((a, b) => a + b, 0);
    if (room > most && cells.filter((c) => c > LEAST).length > 2) [best, most] = [`isle${k}`, room];
  }
  return best;
}

function found(seed: string): Sim {
  const sim = Sim.create({ seed, preset: 'islands', sandbox: true, disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  const pieces = landPieces(sim);
  const pieceAt = (x: number, z: number) =>
    pieces.of[Math.floor(z / 16) * GRID_RES + Math.floor(x / 16)] ?? -1;
  const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const home = pieceAt(hw.x + 60, hw.z) >= 0 ? pieceAt(hw.x + 60, hw.z) : pieceAt(hw.x + 200, hw.z);
  const lay = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    sim.dispatch({ type: 'buildRoad', road: 'avenue', points: [a, b] }).ok;
  const x0 = hw.x + 40;
  lay({ x: hw.x, z: hw.z }, { x: x0, z: hw.z });
  const n = Math.floor((MAP_SIZE - 80 - x0) / SPACING);
  const z0 = hw.z - Math.floor((hw.z - 60) / SPACING) * SPACING;
  const rows = Math.floor((MAP_SIZE - 60 - z0) / SPACING);
  // Block by block, each edge only where both its ends are on one island and no water is between them.
  const dry = (a: { x: number; z: number }, b: { x: number; z: number }) => {
    const p = pieceAt(a.x, a.z);
    if (p < 0 || pieces.cells[p]! < LEAST) return false;
    for (let k = 0; k <= 10; k++)
      if (pieceAt(a.x + ((b.x - a.x) * k) / 10, a.z + ((b.z - a.z) * k) / 10) !== p) return false;
    return true;
  };
  const at = (i: number, j: number) => ({ x: x0 + i * SPACING, z: z0 + j * SPACING });
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      if (j < rows && dry(at(i, j), at(i, j + 1))) lay(at(i, j), at(i, j + 1));
      if (i < n && dry(at(i, j), at(i + 1, j))) lay(at(i, j), at(i + 1, j));
    }
  const roadsOn = (piece: number) =>
    [...sim.state.net.segments.values()]
      .filter((g) => g.type === 'avenue' || g.type === 'street')
      .filter((g) => {
        const c = sim.net.curve(g.id);
        const m = c.pointAt(c.length / 2);
        return pieceAt(m.x, m.z) === piece;
      })
      .map((g) => g.id);
  // The other islands, each from whichever is joined already, the largest first.
  const joined = [home];
  const others = pieces.cells
    .map((cells, piece) => ({ cells, piece }))
    .filter((p) => p.piece !== home && p.cells >= LEAST)
    .sort((a, b) => b.cells - a.cells);
  const sites = pierSites(sim, pieces);
  for (const { piece } of others) {
    let made = 0;
    const near = (s: { piece: number }) =>
      joined.includes(s.piece)
        ? fromRoads(sim, s as Parameters<typeof fromRoads>[1], roadsOn(s.piece))
        : Infinity;
    for (const { from, to } of crossings(sites, near, piece).slice(0, 40)) {
      if (made >= pairs) break;
      const here = buildPier(sim, from, roadsOn(from.piece));
      if (!here) continue;
      if (buildPier(sim, to, roadsOn(piece)) ?? buildPier(sim, to)) made++;
    }
    if (made) joined.push(piece);
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const c = { x: x0 + (i + 0.5) * SPACING, z: z0 + (j + 0.5) * SPACING };
      if (!joined.includes(pieceAt(c.x, c.z))) continue;
      const zone = i % 7 === 6 ? 'I' : (i + j) % 3 === 0 ? 'C' : 'R';
      sim.dispatch({ type: 'zone', zone, area: { kind: 'brush', points: [c], radius: SPACING * 0.75 } });
    }
  for (const piece of joined) {
    const roads = roadsOn(piece);
    const kit = (def: string, many: number, segs = roads) => {
      for (let k = 0; k < many; k++) if (placeOnRoads(sim, def, segs.slice(k % 7)) === null) break;
    };
    const blocks = Math.max(1, roads.length / 2);
    kit('nuclear', Math.ceil(blocks / 40), [...roads].reverse());
    kit('treatment', Math.ceil(blocks / 10), [...roads].reverse());
    kit('incinerator', Math.ceil(blocks / 24), [...roads].reverse());
    kit('pump', Math.ceil(blocks / 2));
    for (let k = 0; k < roads.length; k += 16)
      for (const def of ['firestation', 'police', 'clinic', 'primary', 'park_small', 'recycling'])
        kit(def, 1, roads.slice(k, k + 16));
    for (let k = 0; k < roads.length; k += 60)
      for (const def of ['hospital', 'highschool', 'park_large']) kit(def, 1, roads.slice(k, k + 60));
  }
  const ferryOnly = [...sim.state.net.segments.keys()].filter((id) => sim.ferryOnly(id)).length;
  console.log(
    `${seed}: ${joined.length} islands built on, ${sim.state.net.segments.size} roads (${ferryOnly} reached by ferry only), ${ferryPiers(sim, true).length} piers, lines of ${ferryWays(
      sim,
    )
      .map((w) => w.piers.length)
      .join(' and ')}`,
  );
  return sim;
}

/** Residents on roads only the boats join to the highway. */
function overTheWater(sim: Sim): number {
  let n = 0;
  for (const b of sim.state.buildings.values()) {
    const seg = sim.state.net.blocks.get(b.block)?.seg;
    if (b.zone === 1 && seg !== undefined && sim.ferryOnly(seg)) n += b.pop;
  }
  return n;
}

function time(sim: Sim, m: number): void {
  const by = new Map<string, { all: number; worst: number }>();
  sim.timer = (name, fn) => {
    const a = performance.now();
    fn();
    const d = performance.now() - a;
    const p = by.get(name) ?? { all: 0, worst: 0 };
    p.all += d;
    p.worst = Math.max(p.worst, d);
    by.set(name, p);
  };
  for (let k = 1; k <= m; k++) {
    const ms: number[] = [];
    by.clear();
    for (let t = 0; t < TICKS_PER_MONTH; t++) {
      const a = performance.now();
      sim.step();
      ms.push(performance.now() - a);
    }
    ms.sort((a, b) => a - b);
    const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
    const top = (key: 'all' | 'worst') =>
      [...by]
        .sort((a, b) => b[1][key] - a[1][key])
        .slice(0, 5)
        .map(([n, p]) => `${n} ${p[key].toFixed(key === 'all' ? 0 : 1)}`)
        .join(', ');
    console.log(
      `timed month ${k}: ${sim.state.totals.population} residents, ${overTheWater(sim)} of them by ferry only | tick avg ${avg.toFixed(3)} ms, p99 ${ms[Math.floor(ms.length * 0.99)]!.toFixed(2)}, worst ${ms.at(-1)!.toFixed(1)} | worst: ${top('worst')} | total: ${top('all')}`,
    );
  }
  sim.timer = null;
  const ways: number[] = [];
  for (let k = 0; k < 5; k++) {
    sim.terrainEdits++;
    const a = performance.now();
    ferryWays(sim);
    ways.push(performance.now() - a);
  }
  console.log(
    `the ways of ${ferryPiers(sim).length} piers, found afresh: ${ways.map((w) => w.toFixed(1)).join(', ')} ms`,
  );
}

const load = opt('load');
if (load) time(Sim.fromSave(JSON.parse(strFromU8(gunzipSync(readFileSync(load)))) as never), months);
else {
  const sim = found(opt('seed') ?? roomiest());
  for (let m = 1; m <= months; m++) {
    sim.advance(TICKS_PER_MONTH);
    if (m % 3 === 0)
      console.log(`m${m}: ${sim.state.totals.population} residents, ${overTheWater(sim)} by ferry`);
  }
  const save = opt('save');
  if (save) writeFileSync(save, gzipSync(strToU8(JSON.stringify(sim.save()))));
  time(sim, 3);
}

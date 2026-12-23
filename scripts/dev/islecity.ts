/**
 * A big city on the Islands whose other islands are joined by ferry and nothing else (City Life, "a ferry
 * joins"): avenues over every island with room for them, homes, shops, works and services of its own on each,
 * and piers between. Grown as `scripts/bench.ts --big` grows its city, then timed tick by tick with what each
 * system takes, and the finding of the ferries' ways afresh.
 *
 *   npx tsx scripts/dev/islecity.ts [months=30] [--seed s] [--pairs 2] [--save out.gz]
 *   npx tsx scripts/dev/islecity.ts --load out.gz [months=3]      (only the timing)
 *   npx tsx scripts/dev/islecity.ts --cut bench-results/city.gz [months=3] [--pairs 4]
 *
 * The Islands hold some 45,000 people however they are built on. For a city of 100,000 `--cut` takes the bench
 * city on its lakes, puts piers on both sides of the water and takes up every road that joins one side of town
 * to the other: what lies away from the highway is then reached by ferry and nothing else.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { CIVIC } from '../../src/data/civic';
import { GRID_RES, MAP_SIZE } from '../../src/data/world';
import {
  buildPier,
  crossings,
  fromRoads,
  landPieces,
  pierSites,
  placeOnRoads,
  type PierSite,
} from '../../src/sim/ai/isles';
import { Sim } from '../../src/sim/sim';
import { ferryPiers, ferryWays } from '../../src/sim/systems/ferries';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { roadsidePose } from '../../src/sim/world/civic';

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

/**
 * `m` months tick by tick, each month played `REPLAYS` times over from the same save: the sim does the same work
 * at the same tick every time, so the quickest of a tick's runs is what it takes, whatever else the machine is at.
 */
const REPLAYS = 4;
function time(sim: Sim, m: number, name = ''): Sim {
  for (let k = 1; k <= m; k++) {
    const save = structuredClone(sim.save());
    const ticks = new Float64Array(TICKS_PER_MONTH).fill(Infinity);
    const systems = new Map<string, Float64Array>();
    for (let r = 0; r < REPLAYS; r++) {
      sim = Sim.fromSave(structuredClone(save));
      // (The first hour after a load finds again what a running city has at hand: it isn't counted.)
      let at = 0;
      const now = new Map<string, number>();
      sim.timer = (system, fn) => {
        const a = performance.now();
        fn();
        now.set(system, (now.get(system) ?? 0) + performance.now() - a);
      };
      for (; at < TICKS_PER_MONTH; at++) {
        now.clear();
        const a = performance.now();
        sim.step();
        const d = performance.now() - a;
        if (at < 60) continue;
        ticks[at] = Math.min(ticks[at]!, d);
        for (const [n, v] of now) {
          let list = systems.get(n);
          if (!list) systems.set(n, (list = new Float64Array(TICKS_PER_MONTH).fill(Infinity)));
          list[at] = Math.min(list[at]!, v);
        }
      }
      sim.timer = null;
    }
    const list = [...ticks].filter((v) => v < Infinity).sort((a, b) => a - b);
    const sum = (l: ArrayLike<number>) => Array.from(l).reduce((a, v) => a + (v < Infinity ? v : 0), 0);
    const most = (l: ArrayLike<number>) =>
      Array.from(l).reduce((a, v) => (v < Infinity ? Math.max(a, v) : a), 0);
    const top = (f: (l: ArrayLike<number>) => number, digits: number) =>
      [...systems]
        .map(([n, l]) => [n, f(l)] as const)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([n, v]) => `${n} ${v.toFixed(digits)}`)
        .join(', ');
    console.log(
      `${name}month ${k}: ${sim.state.totals.population} residents, ${overTheWater(sim)} of them by ferry only | a tick ${(sum(list) / list.length).toFixed(3)} ms on average, p99 ${list[Math.floor(list.length * 0.99)]!.toFixed(2)}, worst ${list.at(-1)!.toFixed(1)} | worst: ${top(most, 1)} | total: ${top(sum, 0)}`,
    );
  }
  if (ferryPiers(sim).length < 2) return sim;
  const ways: number[] = [];
  for (let k = 0; k < 8; k++) {
    sim.terrainEdits++;
    const a = performance.now();
    ferryWays(sim);
    ways.push(performance.now() - a);
  }
  console.log(
    `the ways of ${ferryPiers(sim).length} piers, found afresh: ${ways.map((w) => w.toFixed(1)).join(', ')} ms`,
  );
  return sim;
}

/** Put `n` of a building down along these roads, where buildings stand if need be: they make way. */
function makeRoom(sim: Sim, def: string, n: number, roads: readonly number[]): number {
  const d = CIVIC.get(def)!;
  let made = 0;
  for (let k = 0; k < roads.length && made < n; k++) {
    // (Spread about, not one on top of the other.)
    const id = roads[(k * 7) % roads.length]!;
    if (!sim.state.net.segments.has(id)) continue;
    const len = sim.net.curve(id).length;
    if (len < d.w + 16) continue;
    for (const side of [1, -1] as const) {
      const pose = roadsidePose(sim.net, id, len / 2, side, d.d);
      const near = Math.hypot(d.w, d.d) / 2 + 12;
      if ([...sim.state.civics.values()].some((c) => Math.hypot(c.x - pose.x, c.z - pose.z) < near + 12))
        continue;
      for (const b of [...sim.state.buildings.values()])
        if (Math.hypot(b.x - pose.x, b.z - pose.z) < near)
          sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
      if (sim.dispatch({ type: 'placeBuilding', def, ...pose }).ok) {
        made++;
        break;
      }
    }
  }
  return made;
}

/**
 * The bench city with a good part of it left to its boats: the side of a line across the map that is away from
 * the highway, each side given power, drains, water and furnaces enough of its own (some blocks make way).
 */
function cutOff(file: string): Sim {
  const fresh = () => {
    const city = Sim.fromSave(JSON.parse(strFromU8(gunzipSync(readFileSync(file)))) as never);
    city.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    return city;
  };
  let sim = fresh();
  const mid = (id: number) => {
    const c = sim.net.curve(id);
    return c.pointAt(c.length / 2);
  };
  const streets = () =>
    [...sim.state.net.segments.values()].filter((g) => g.type === 'avenue' || g.type === 'street');
  const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
  /** The share of the town that lives past a line. */
  const homesOver = (far: (p: { x: number; z: number }) => number) => {
    let [over, all] = [0, 1];
    for (const h of sim.state.buildings.values())
      if (h.zone === 1) {
        all += h.pop;
        if (far(h) > 0) over += h.pop;
      }
    return over / all;
  };
  const all = pierSites(sim);
  const lines: { far: (p: { x: number; z: number }) => number; name: string; homes: number }[] = [];
  for (const axis of ['z', 'x'] as const)
    for (let at = MAP_SIZE * 0.25; at < MAP_SIZE * 0.8; at += 40) {
      // How far past the line, on the side away from the highway (m).
      const way = hw[axis] < at ? 1 : -1;
      const far = (p: { x: number; z: number }) => (p[axis] - at) * way;
      let homes = 0;
      for (const h of sim.state.buildings.values()) if (h.zone === 1 && far(h) > 0) homes += h.pop;
      lines.push({ far, name: `${axis} = ${Math.round(at)} m`, homes });
    }
  // The one that leaves nearest to a third of the town over there.
  const third = sim.state.totals.population / 3;
  lines.sort((a, b) => Math.abs(a.homes - third) - Math.abs(b.homes - third));
  for (const { far, name } of lines) {
    // (Whole again after a line that wouldn't do.)
    sim = fresh();
    const sites = all.map((s) => ({ ...s, piece: far(s.mid) < -30 ? 0 : far(s.mid) > 30 ? 1 : 2 }));
    const roadsOf = (side: number) =>
      streets()
        .map((g) => g.id)
        .filter((id) => (far(mid(id)) > 0 ? 1 : 0) === side);
    const near = (s: PierSite) => (s.piece === 0 ? fromRoads(sim, s, roadsOf(0)) : Infinity);
    const sides = crossings(sites, near, 1).filter((c) => fromRoads(sim, c.to, roadsOf(1)) < Infinity);
    let made = 0;
    for (const { from, to } of sides.slice(0, 200)) {
      if (made >= pairs) break;
      const here = buildPier(sim, from, roadsOf(0));
      if (here && buildPier(sim, to, roadsOf(1))) made++;
    }
    if (!made) continue;
    const { nodes, segments } = sim.state.net;
    const across = [...segments.values()].filter(
      (g) => far(nodes.get(g.a)!) > 0 !== far(nodes.get(g.b)!) > 0 && g.type !== 'highway',
    );
    for (const g of across) sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: g.id } });
    for (const side of [0, 1]) {
      const share = side ? homesOver(far) : 1 - homesOver(far);
      for (const [def, whole] of [
        ['nuclear', 5],
        ['treatment', 20],
        ['incinerator', 8],
        ['pump', 90],
      ] as const) {
        const there = [...sim.state.civics.values()].filter((c) => c.def === def && far(c) > 0 === !!side);
        const want = Math.ceil(whole * share) + 1 - there.length;
        const got = want > 0 ? makeRoom(sim, def, want, roadsOf(side)) : 0;
        if (want > 0) console.log(`  ${side ? 'over there' : 'at home'}: ${got} of ${want} more ${def}`);
      }
    }
    const only = streets().filter((g) => sim.ferryOnly(g.id)).length;
    console.log(
      `cut at ${name}: ${across.length} roads taken up, ${made} pairs of piers, ${only} of ${streets().length} streets by ferry only; ${overTheWater(sim)} of ${sim.state.totals.population} residents live there`,
    );
    if (overTheWater(sim) > 10_000) return sim;
  }
  throw new Error('nowhere to cut it with water between');
}

const load = opt('load');
const cut = opt('cut');
if (cut) {
  const m = months === 30 ? 2 : months;
  // As it is first, for comparison.
  time(Sim.fromSave(JSON.parse(strFromU8(gunzipSync(readFileSync(cut)))) as never), 1, 'whole, ');
  const sim = cutOff(cut);
  sim.advance(TICKS_PER_MONTH);
  time(sim, m, 'by ferry, ');
} else if (load) time(Sim.fromSave(JSON.parse(strFromU8(gunzipSync(readFileSync(load)))) as never), months);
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

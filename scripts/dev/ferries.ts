/**
 * Ferry ways on every kind of map (City Life, feature 4): piers set down round the water at random, the
 * lines worked out, and every metre of each way checked for depth, bends and bridges; with how long it took.
 *
 *   npx tsx scripts/dev/ferries.ts [piers=8] [seeds=6] [--svg out.svg --seed s --preset p]
 */
import { writeFileSync } from 'node:fs';
import { ALL_PRESETS, GRID_CELL, GRID_RES, MAP_SIZE, type MapPreset } from '../../src/data/world';
import { FERRY } from '../../src/data/waterLife';
import { Sim } from '../../src/sim/sim';
import { ferryWays, pierLanding } from '../../src/sim/systems/ferries';
import type { Civic } from '../../src/sim/world/civic';
import { Rng, seedFromString } from '../../src/sim/rng';

const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
const count = nums[0] ?? 8;
const seeds = nums[1] ?? 6;

/** `n` piers on the shore, each with its back to the water, put straight into the city (no roads). */
export function scatterPiers(sim: Sim, n: number, seed: string): Civic[] {
  const rng = new Rng(seedFromString(seed));
  const wd = sim.waterDist();
  const shore: number[] = [];
  for (let k = 0; k < GRID_RES * GRID_RES; k++) if (wd[k]! > 0 && wd[k]! <= GRID_CELL) shore.push(k);
  const out: Civic[] = [];
  for (let tries = 0; tries < 4000 && out.length < n && shore.length; tries++) {
    const k = shore[rng.int(shore.length)]!;
    const x = ((k % GRID_RES) + 0.5) * GRID_CELL;
    const z = (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL;
    if (x < 60 || z < 60 || x > MAP_SIZE - 60 || z > MAP_SIZE - 60) continue;
    const gx = sim.terrain.heightAt(x + 8, z) - sim.terrain.heightAt(x - 8, z);
    const gz = sim.terrain.heightAt(x, z + 8) - sim.terrain.heightAt(x, z - 8);
    // `awayDir(angle, 1)` is (sin a, −cos a): the way down the slope.
    const angle = Math.atan2(-gx, gz);
    const c = { id: 0, def: 'ferrypier', x, z, angle, side: 1 as const };
    if (!pierLanding(sim, c)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 160)) continue;
    const id = sim.state.nextId++;
    const civ = {
      ...c,
      id,
      y: 1,
      access: { seg: 0, s: 0 },
      damage: 0,
      flooded: false,
      modules: [],
    } as unknown as Civic;
    sim.state.civics.set(id, civ);
    out.push(civ);
  }
  return out;
}

function look(sim: Sim) {
  const t0 = performance.now();
  const ways = ferryWays(sim);
  const ms = performance.now() - t0;
  let worst = -Infinity;
  let bend = 0;
  let all = 0;
  for (const w of ways) {
    let metres = 0;
    for (let i = 0; i + 1 < w.path.length; i++) {
      const a = w.path[i]!;
      const b = w.path[i + 1]!;
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      metres += d;
      for (let k = 0; k <= 8; k++)
        worst = Math.max(
          worst,
          sim.terrain.heightAt(a.x + ((b.x - a.x) * k) / 8, a.z + ((b.z - a.z) * k) / 8),
        );
      const c = w.path[i + 2];
      // (At a pier it comes in and goes out the same way: that is no bend.)
      if (c && !w.dist.some((s) => Math.abs(s - metres) < 1)) {
        const t = Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x);
        bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(t), Math.cos(t))));
      }
    }
    all += metres;
  }
  return { ways, ms, worst, bend, metres: all };
}

if (process.argv[1]?.endsWith('ferries.ts')) {
  const only = opt('--preset') as MapPreset | undefined;
  for (const p of ALL_PRESETS) {
    if (only && p.id !== only) continue;
    for (let k = 0; k < seeds; k++) {
      const seed = opt('--seed') ?? `f${k}`;
      const sim = Sim.create({ seed, preset: p.id });
      const piers = scatterPiers(sim, count, seed);
      const r = look(sim);
      console.log(
        `${p.id.padEnd(9)} ${seed.padEnd(4)} piers ${piers.length} lines ${r.ways.length} (${r.ways.map((w) => w.piers.length).join('+')}) ${Math.round(r.metres)} m · highest ground ${r.worst.toFixed(2)} (≤ ${FERRY.depth}) · sharpest ${((r.bend * 180) / Math.PI).toFixed(0)}° · ${r.ms.toFixed(1)} ms`,
      );
      const svg = opt('--svg');
      if (svg) {
        const res = 256;
        let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_SIZE} ${MAP_SIZE}" width="1000" height="1000"><rect width="100%" height="100%" fill="#8fbf7a"/>`;
        const cell = MAP_SIZE / res;
        for (let j = 0; j < res; j++)
          for (let i = 0; i < res; i++) {
            const h = sim.terrain.heightAt((i + 0.5) * cell, (j + 0.5) * cell);
            if (h < 0.6)
              s += `<rect x="${i * cell}" y="${j * cell}" width="${cell + 0.5}" height="${cell + 0.5}" fill="${h <= FERRY.depth ? '#4f9fd0' : '#a7d7ea'}"/>`;
          }
        for (const w of r.ways)
          s += `<polyline fill="none" stroke="#c22" stroke-width="5" points="${w.path.map((q) => `${q.x},${q.z}`).join(' ')}"/>`;
        for (const c of piers) s += `<circle cx="${c.x}" cy="${c.z}" r="12" fill="#222"/>`;
        writeFileSync(svg, `${s}</svg>`);
        process.exit(0);
      }
    }
  }
}

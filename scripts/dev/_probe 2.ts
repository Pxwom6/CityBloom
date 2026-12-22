import { readFileSync } from 'node:fs';
import { decodeSave } from '/Users/leoconnor/Documents/Claude Projects/CityBloom-work/CityBloom/.claude/worktrees/agent-a8918eeddf21a7094/src/client/saves';
import { Sim } from '/Users/leoconnor/Documents/Claude Projects/CityBloom-work/CityBloom/.claude/worktrees/agent-a8918eeddf21a7094/src/sim/sim';
import { SHORE_HEIGHT } from '/Users/leoconnor/Documents/Claude Projects/CityBloom-work/CityBloom/.claude/worktrees/agent-a8918eeddf21a7094/src/data/world';
for (const f of ['Saves/Town20k.citybloom', 'Saves/legacy/v34-coast.citybloom', 'Saves/Ashton.citybloom']) {
  const sim = Sim.fromSave(decodeSave(readFileSync(f)));
  const b = [...sim.state.buildings.values()];
  const xs = b.map((x) => x.x);
  const zs = b.map((x) => x.z);
  console.log(f, sim.state.options.preset, sim.state.totals.population, 'x', Math.min(...xs) | 0, Math.max(...xs) | 0, 'z', Math.min(...zs) | 0, Math.max(...zs) | 0, sim.state.options.cityName, 'civics', [...new Set([...sim.state.civics.values()].map((c) => c.def))].join(' '));
  // a rough map: 32 x 32, # water, o buildings
  for (let j = 0; j < 32; j++) {
    let line = '';
    for (let i = 0; i < 32; i++) {
      const x = (i + 0.5) * 64;
      const z = (j + 0.5) * 64;
      const wet = sim.terrain.heightAt(x, z) < SHORE_HEIGHT;
      const n = b.filter((q) => Math.abs(q.x - x) < 32 && Math.abs(q.z - z) < 32).length;
      const road = [...sim.state.net.segments.keys()].some((id) => { const p = sim.net.curve(id).pointAt(sim.net.curve(id).length / 2); return Math.abs(p.x - x) < 32 && Math.abs(p.z - z) < 32; });
      line += n > 3 ? 'O' : n ? 'o' : road ? '+' : wet ? '~' : '.';
    }
    console.log(line);
  }
}

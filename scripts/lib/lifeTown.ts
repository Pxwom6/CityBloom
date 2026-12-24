import { CIVIC } from '../../src/data/civic';
import { FESTIVALS } from '../../src/data/festivals';
import { GRID_CELL, GRID_RES } from '../../src/data/world';
import type { Sim } from '../../src/sim/sim';
import type { Vec2 } from '../../src/sim/geom';
import { roadsidePose } from '../../src/sim/world/civic';
import { beachCells, beachUse } from '../../src/sim/systems/waterLeisure';
import { placeOnShore } from '../../tests/waterTown';

/** The middle of a town's buildings. */
export function middleOf(sim: Sim): Vec2 {
  const all = [...sim.state.buildings.values()];
  return {
    x: all.reduce((n, b) => n + b.x, 0) / Math.max(1, all.length),
    z: all.reduce((n, b) => n + b.z, 0) / Math.max(1, all.length),
  };
}

/** Put a building beside the nearest street to the middle of town that will take it, clearing what stands there. */
export function placeInTown(sim: Sim, def: string, roads: readonly string[]): number | null {
  const d = CIVIC.get(def)!;
  const mid = middleOf(sim);
  const segs = [...sim.state.net.segments.values()]
    .filter((s) => roads.includes(s.type) && sim.isSegmentConnected(s.id))
    .map((s) => {
      const p = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return { id: s.id, d: Math.hypot(p.x - mid.x, p.z - mid.z) };
    })
    .sort((a, b) => a.d - b.d);
  for (const { id } of segs) {
    const len = sim.net.curve(id).length;
    for (let s = d.w / 2 + 6; s < len - d.w / 2 - 6; s += 8)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, id, s, side, d.d);
        const put = () => sim.dispatch({ type: 'placeBuilding', def, ...pose });
        let r = put();
        if (!r.ok && /in the way/i.test(r.reason ?? '')) {
          for (const b of [...sim.state.buildings.values()])
            if (Math.hypot(b.x - pose.x, b.z - pose.z) < Math.hypot(d.w, d.d) / 2 + 14)
              sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
          r = put();
        }
        if (r.ok) return r.created![0]!;
      }
  }
  return null;
}

/**
 * A town made ready for all of City Life (`scripts/dev/lifeyears.ts`): a park and a plaza, a finished stadium with
 * the city behind its team, and the whole festival calendar chosen, every other one big. What stands already is
 * left as it is. `said`: what was done, in words.
 */
export function finishTown(sim: Sim): { said: string[]; sand: Vec2 | null; foul: () => number | null } {
  const said: string[] = [];
  if (sim.state.cityName === 'careful') sim.state.cityName = sim.state.options.cityName = 'Ashford';
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
  const stands = (def: string) => [...sim.state.civics.values()].some((c) => c.def === def);
  for (const [def, roads] of [
    ['park_large', ['street']],
    ['plaza', ['street']],
    ['stadium', ['avenue', 'boulevard', 'street']],
  ] as const) {
    if (stands(def)) continue;
    const id = placeInTown(sim, def, roads);
    const c = id === null ? null : sim.state.civics.get(id)!;
    if (c?.build) sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: c.id });
    said.push(c ? `${def} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}` : `${def}: no room`);
  }
  FESTIVALS.forEach((f, k) => {
    const r = sim.dispatch({ type: 'setFestival', festival: f.id, size: k % 2 ? 'small' : 'big' });
    if (!r.ok) said.push(`${f.name}: ${r.reason}`);
  });
  const club = sim.dispatch({ type: 'setClub', size: 'big' });
  if (!club.ok) said.push(`the team’s backing: ${club.reason}`);
  // (The middle of what is open: some of it may have been built over.)
  const open = beachUse(sim).open;
  const k = open[open.length >> 1];
  const sand: Vec2 | null =
    k === undefined
      ? null
      : { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL };
  said.push(
    `${sim.state.options.cityName}: ${sim.state.totals.population} residents, ${beachCells(sim.state.beach)} cells of beach, ` +
      `${sim.lines().filter((l) => l.mode === 'ferry').length} ferry lines`,
  );
  return {
    said,
    sand,
    /** A sewage outflow where the beach is, to shut it; its id. */
    foul: () => {
      if (!sand) return null;
      try {
        return placeOnShore(sim, 'outflow', sand, 500);
      } catch {
        return null;
      }
    },
  };
}

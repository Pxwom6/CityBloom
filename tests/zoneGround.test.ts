import { describe, expect, it } from 'vitest';
import { ZoneRenderer } from '../src/render/zones';
import { Drawn, lawn, onMap, pointsOn, worldOf } from './drawn';
import { connectPoint, newSim, road } from './helpers';

/** The zoned cells lie on the lawn on a hillside too, not half under it (`zones-swallowed`). */
describe('zones on a slope', () => {
  it('no part of a cell is under the lawn, in either look', () => {
    const sim = newSim({ seed: 'hill', preset: 'highlands' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5e6 });
    const c = connectPoint(sim);
    road(sim, [c, { x: 560, z: 1030 }], 'avenue');
    road(
      sim,
      [
        { x: 560, z: 1030 },
        { x: 840, z: 1000 },
      ],
      'street',
    );
    road(
      sim,
      [
        { x: 840, z: 1000 },
        { x: 960, z: 860 },
      ],
      'avenue',
    );
    const r = sim.dispatch({
      type: 'zone',
      zone: 'R',
      area: {
        kind: 'brush',
        points: [
          { x: 860, z: 980 },
          { x: 960, z: 860 },
        ],
        radius: 60,
      },
    });
    expect(r.ok).toBe(true);
    const w = worldOf(sim);
    const zones = new ZoneRenderer(w);
    const drawn = new Drawn(zones.group);
    let steepest = 0;
    const under: string[] = [];
    for (const t of drawn.tris) {
      steepest = Math.max(steepest, Math.hypot(t.n[0], t.n[2]) / t.n[1]);
      for (const [x, y, z] of pointsOn(t))
        if (onMap(x, z) && y < lawn(w.heights, x, z) + 0.02)
          under.push(`${x.toFixed(1)},${z.toFixed(1)}: ${(lawn(w.heights, x, z) - y).toFixed(2)}`);
    }
    expect(drawn.tris.length).toBeGreaterThan(400);
    expect(steepest).toBeGreaterThan(0.15);
    expect(under).toEqual([]);
  });
});

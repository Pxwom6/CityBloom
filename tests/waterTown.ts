import type { Sim } from '../src/sim/sim';
import type { Vec2 } from '../src/sim/geom';
import { SHORE_HEIGHT } from '../src/data/world';
import { connectPoint, placeAlong, road, roadsidePose } from './helpers';
import { CIVIC } from '../src/data/civic';
import { DMath } from '../src/sim/dmath';

/** The river's two banks at `z` (x of the west one and the east one), east of the highway. */
export function banks(sim: Sim, z: number): { west: number; east: number } {
  let west = -1;
  for (let x = 40; x < 2040; x += 2) {
    const wet = sim.terrain.heightAt(x, z) < SHORE_HEIGHT;
    if (wet && west < 0) west = x;
    if (!wet && west >= 0) return { west, east: x };
  }
  return { west, east: 2048 };
}

/** Put one of the shore's buildings as near `at` as it will go, on any road there; its id. */
export function placeOnShore(sim: Sim, def: string, at: Vec2, reach = 260): number {
  const d = CIVIC.get(def)!;
  const spots: { d: number; pose: ReturnType<typeof roadsidePose> }[] = [];
  for (const seg of sim.state.net.segments.values()) {
    const curve = sim.net.curve(seg.id);
    for (let s = 4; s < curve.length; s += 4)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim, seg.id, s, side, d.d);
        const far = DMath.hypot(pose.x - at.x, pose.z - at.z);
        if (far < reach) spots.push({ d: far, pose });
      }
  }
  spots.sort((a, b) => a.d - b.d);
  let why = 'no road near';
  for (const { pose } of spots) {
    const cmd = { type: 'placeBuilding' as const, def, ...pose };
    const r = sim.preview(cmd);
    if (r.ok) {
      const done = sim.dispatch(cmd);
      if (done.ok) return done.created![0]!;
    } else why = r.reason;
  }
  throw new Error(`no room for ${def} on the shore: ${why}`);
}

/**
 * A town on both banks of a river (seed `d`): homes on the west one, jobs on the east one, and a single
 * narrow bridge between them. Streets run along both banks, where piers can go.
 */
export function riverTown(sim: Sim): {
  c: Vec2;
  bridge: number[];
  /** A spot by each bank north of the bridge, and one by the west bank south of it. */
  banks: [Vec2, Vec2];
  south: Vec2;
  piers: () => number[];
} {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  const c = connectPoint(sim);
  const z = c.z;
  const { west, east } = banks(sim, z);
  const W = west - 80;
  const E = east + 80;
  road(sim, [c, { x: W, z }], 'avenue');
  const bridge = road(
    sim,
    [
      { x: W, z },
      { x: E, z },
    ],
    'street',
  ).created!;
  road(
    sim,
    [
      { x: E, z },
      { x: E + 230, z },
    ],
    'avenue',
  );
  // Homes along streets back from the west bank, work along streets back from the east one.
  for (const x of [W - 230, W - 170, W - 110, W - 50])
    road(
      sim,
      [
        { x, z: z - 200 },
        { x, z: z + 200 },
      ],
      'street',
    );
  for (const x of [E + 50, E + 110, E + 170])
    road(
      sim,
      [
        { x, z: z - 230 },
        { x, z: z + 150 },
      ],
      'street',
    );
  // The two banks' own streets, a pier's length back from the water.
  const bank = (side: 'west' | 'east', back: number, from: number, to: number) => {
    const pts: Vec2[] = [];
    for (let dz = from; dz <= to; dz += 60) {
      const b = banks(sim, z + dz);
      pts.push({ x: side === 'west' ? b.west - back : b.east + back, z: z + dz });
    }
    for (let i = 0; i + 1 < pts.length; i++) road(sim, [pts[i]!, pts[i + 1]!], 'street');
    return pts;
  };
  const w = bank('west', 26, -200, -80);
  const e = bank('east', 26, -200, -80);
  const s = bank('west', 26, 100, 220);
  road(sim, [s[1]!, { x: W - 50, z: z + 160 }], 'street');
  road(sim, [w[0]!, { x: W - 50, z: z - 200 }], 'street');
  road(sim, [e[0]!, { x: E + 50, z: z - 200 }], 'street');
  const brush = (zone: 'R' | 'C' | 'I', a: Vec2, b: Vec2, radius: number) =>
    sim.dispatch({ type: 'zone', zone, area: { kind: 'brush', points: [a, b], radius } });
  brush('R', { x: W - 250, z: z - 110 }, { x: W - 60, z: z - 110 }, 80);
  brush('R', { x: W - 250, z: z + 110 }, { x: W - 60, z: z + 110 }, 80);
  brush('C', { x: E + 20, z: z - 60 }, { x: E + 200, z: z - 60 }, 50);
  brush('I', { x: E + 40, z: z - 170 }, { x: E + 200, z: z - 170 }, 60);
  brush('I', { x: E + 40, z: z + 90 }, { x: E + 200, z: z + 90 }, 60);
  // What is dirty goes well away from the pumps.
  const utility = (x0: number, x1: number, defs: string[]) => {
    const segs = road(
      sim,
      [
        { x: x0, z: z - 70 },
        { x: x1, z: z - 70 },
      ],
      'street',
    ).created!;
    road(
      sim,
      [
        { x: x0, z: z - 70 },
        { x: x0, z },
      ],
      'street',
    );
    for (const def of defs) placeSomewhere(sim, def, segs);
  };
  utility(W - 960, W - 700, ['coal', 'coal', 'treatment', 'landfill']);
  utility(W - 520, W - 290, ['pump', 'pump', 'pump', 'firestation', 'police', 'clinic', 'primary']);
  return {
    c,
    bridge,
    banks: [w[1]!, e[1]!],
    south: s[1]!,
    piers: () => [placeOnShore(sim, 'ferrypier', w[1]!), placeOnShore(sim, 'ferrypier', e[1]!)],
  };
}

function placeSomewhere(sim: Sim, def: string, segs: number[]): void {
  for (const id of segs)
    try {
      placeAlong(sim, def, id);
      return;
    } catch {
      /* the next */
    }
  throw new Error(`no room for ${def}`);
}

/**
 * A street along the land side of a beach on a coast map, joined to the highway: two spots on it, where the
 * shore's buildings can go.
 */
export function shoreStreet(sim: Sim, shore: Vec2[]): [Vec2, Vec2] {
  const [a, b] = shore as [Vec2, Vec2];
  const along = (z: number): Vec2 => ({ x: banks(sim, z).west - 24, z });
  const z = Math.max(260, Math.min(1780, (a.z + b.z) / 2));
  const from = along(z - 90);
  const to = along(z + 90);
  const mid = along(z);
  road(sim, [from, mid], 'street');
  road(sim, [mid, to], 'street');
  // Back inland to the first street that will take it.
  const segs = [...sim.state.net.segments.values()]
    .filter((g) => g.type !== 'highway' && g.type !== 'mainline' && g.type !== 'rail')
    .map((g) => sim.net.curve(g.id).project(mid))
    .filter((h) => h.d > 80)
    .sort((p, q) => p.d - q.d);
  for (const h of segs)
    if (sim.dispatch({ type: 'buildRoad', road: 'street', points: [mid, { x: h.x, z: h.z }] }).ok)
      return [from, to];
  throw new Error('no way back from the shore');
}

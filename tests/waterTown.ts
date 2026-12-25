import type { Sim } from '../src/sim/sim';
import type { Vec2 } from '../src/sim/geom';
import { SHORE_HEIGHT } from '../src/data/world';
import { deadEnds } from '../src/sim/world/civic';
import { connectPoint, placeAlong, road, roadsidePose } from './helpers';
import { CIVIC } from '../src/data/civic';
import { DMath } from '../src/sim/dmath';

/** The river's two banks at `z` (x of the west one and the east one), east of the highway (or of `from`). */
export function banks(sim: Sim, z: number, from = 40): { west: number; east: number } {
  let west = -1;
  for (let x = from; x < 2040; x += 2) {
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
    // (Works on a bank go on where a street ends at the water, too.)
    for (const { pose } of d.bank ? deadEnds(sim.net, seg.id, d.d) : []) {
      const far = DMath.hypot(pose.x - at.x, pose.z - at.z);
      if (far < reach) spots.push({ d: far, pose });
    }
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

/**
 * A town on two of the islands (City Life's preset, seed `isle1` and others): homes on the highway's own, work on
 * the next one over, and one narrow bridge across the strait between them, with a street along the shore of each
 * where a pier can go. What an island has no room for is left out.
 */
export function islandTown(sim: Sim): { bridge: number[]; piers: () => number[] } {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  const c = connectPoint(sim);
  const lay = (a: Vec2, b: Vec2, type: 'street' | 'avenue' = 'street'): number[] => {
    const r = sim.dispatch({ type: 'buildRoad', road: type, points: [a, b] });
    return r.ok ? (r.created ?? []) : [];
  };
  // Where the strait is narrow enough for one span of a bridge, nearest the highway's own line.
  const over = (z: number) => {
    const b = banks(sim, z, 420);
    const pts = [
      { x: b.west - 80, z },
      { x: b.east + 80, z },
    ];
    const room = b.west > 0 && b.east < 1_700 && b.west > 620;
    return room && sim.preview({ type: 'buildRoad', road: 'street', points: pts }).ok ? pts : null;
  };
  let at: Vec2[] | null = null;
  for (let k = 0; k < 40 && !at; k++) at = over(c.z + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 20);
  if (!at) throw new Error('no strait to cross');
  const [w, e] = at as [Vec2, Vec2];
  lay(c, { x: w.x, z: c.z }, 'avenue');
  if (Math.abs(w.z - c.z) > 1) lay({ x: w.x, z: c.z }, w, 'avenue');
  const bridge = lay(w, e);
  lay(e, { x: e.x + 260, z: e.z }, 'avenue');
  // Streets to live on, back from one shore, and to work on, back from the other.
  for (const [x0, way, z] of [
    [w.x, -1, c.z],
    [e.x, 1, e.z],
  ] as const)
    for (const d of [50, 110, 170, 230])
      for (const [a, b] of [
        [z, z - 190],
        [z, z + 190],
      ] as const)
        lay({ x: x0 + way * d, z: a }, { x: x0 + way * d, z: b });
  for (const dz of [-150, -75, 75, 150]) {
    lay({ x: w.x - 230, z: c.z + dz }, { x: w.x - 50, z: c.z + dz });
    lay({ x: e.x + 50, z: e.z + dz }, { x: e.x + 230, z: e.z + dz });
  }
  const zone = (z: 'R' | 'C' | 'I', a: Vec2, b: Vec2, radius: number) =>
    sim.dispatch({ type: 'zone', zone: z, area: { kind: 'brush', points: [a, b], radius } });
  for (const dz of [-110, 110]) {
    zone('R', { x: w.x - 240, z: c.z + dz }, { x: w.x - 40, z: c.z + dz }, 80);
    zone(dz < 0 ? 'C' : 'I', { x: e.x + 40, z: e.z + dz }, { x: e.x + 230, z: e.z + dz }, 70);
  }
  // A street along each shore, a pier's length back from the water, joined to the nearest that will have it.
  const front = (side: 'west' | 'east', z0: number): Vec2 | null => {
    const pts: Vec2[] = [];
    for (let dz = -240; dz <= 240; dz += 40) {
      const b = banks(sim, z0 + dz, 420);
      const x = side === 'west' ? b.west - 27 : b.east + 27;
      const near = side === 'west' ? w.x : e.x;
      if (b.west > 0 && Math.abs(x - near) < 170 && Math.abs(dz) > 50) pts.push({ x, z: z0 + dz });
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      if (pts[i + 1]!.z - pts[i]!.z > 41 || !lay(pts[i]!, pts[i + 1]!).length) continue;
      const mid = { x: (pts[i]!.x + pts[i + 1]!.x) / 2, z: (pts[i]!.z + pts[i + 1]!.z) / 2 };
      for (const p of [pts[i]!, pts[i + 1]!])
        for (const s of [...sim.state.net.segments.values()]) {
          if (s.type === 'highway' || s.type === 'mainline' || !sim.isSegmentConnected(s.id)) continue;
          const h = sim.net.curve(s.id).project(p);
          if (h.d > 30 && h.d < 260 && lay(p, { x: h.x, z: h.z }).length) return mid;
        }
    }
    return null;
  };
  const shores = [front('west', w.z), front('east', e.z)];
  // The dirty end by the highway, and the rest between it and the homes.
  const by = (def: string, x: number) => {
    const d = CIVIC.get(def)!;
    for (let k = 0; k < 60; k++)
      for (const side of [1, -1] as const) {
        const hit = sim.net.nearestSegment({ x: x + (k % 2 ? 1 : -1) * k * 8, z: c.z }, 12);
        if (!hit || sim.state.net.segments.get(hit.seg)!.type !== 'avenue') continue;
        const pose = roadsidePose(sim, hit.seg, hit.s, side, d.d);
        if (sim.dispatch({ type: 'placeBuilding', def, ...pose }).ok) return;
      }
  };
  for (const def of ['coal', 'landfill', 'treatment']) by(def, 260);
  for (const def of ['pump', 'pump', 'pump', 'pump', 'firestation', 'police', 'clinic', 'primary'])
    by(def, w.x - 420);
  return {
    bridge,
    piers: () =>
      shores.map((s) => {
        if (!s) throw new Error('no street on the shore');
        return placeOnShore(sim, 'ferrypier', s, 200);
      }),
  };
}

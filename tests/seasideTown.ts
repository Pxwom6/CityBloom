import type { Command } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import { Sim } from '../src/sim/sim';
import { placeOnRoads } from '../src/sim/ai/isles';
import { ferryTown, type FerryTown } from './ferryTown';
import { buildTown, connectPoint, road, serveTown } from './helpers';
import { placeInTown } from './lifeTown';
import { placeOnShore } from './waterTown';

/**
 * The town of City Life's own playthrough (`e2e/life-finale.spec.ts`): on the Islands, streets from the highway
 * down to a promenade over the south beach, and an island across the water that only a ferry goes to. It is laid
 * here first, by the same sim on the same map, so the page knows what to build where.
 */
export const SEASIDE = { seed: 'cove41', preset: 'islands' as const };

export interface SeasideTown extends Pick<FerryTown, 'sites' | 'over' | 'figures'> {
  sim: Sim;
  /** The first town (its avenue comes first), the island, and what comes later: a square, a stadium, the shore's own. */
  laid: { home: Command[]; isle: Command[]; later: Command[] };
  avenue: [Vec2, Vec2];
  /** Strokes of the beach brush, along the promenade's sand. */
  sand: Vec2[];
}

/** The promenade, west to east, over the sand. */
const FRONT: readonly [number, number][] = [
  [232, 292],
  [330, 368],
  [430, 424],
  [520, 446],
  [656, 420],
];

/** How far east the avenue goes. */
const AVENUE = 900;

function firstTown(sim: Sim): void {
  const c = connectPoint(sim);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 3_000_000 });
  const at = (x: number, dz: number): Vec2 => ({ x, z: c.z + dz });
  road(sim, [c, at(AVENUE, 0)], 'avenue');
  const front = FRONT.map(([x, dz]) => at(x, dz));
  for (let i = 0; i + 1 < front.length; i++) road(sim, [front[i]!, front[i + 1]!]);
  for (const [x, from, to] of [
    [168, -180, 170],
    [264, -180, 316.8],
    [360, -180, 384.8],
    [456, -180, 430.4],
    [560, -180, 438.4],
    [656, -180, 420],
    [764, -180, 90],
    [872, -180, 90],
  ] as const)
    road(sim, [at(x, from), at(x, to)]);
  for (const [dz, from, to] of [
    [-100, 168, 872],
    [90, 168, 872],
    [190, 264, 656],
    [290, 264, 656],
  ] as const)
    road(sim, [at(from, dz), at(to, dz)]);
  const zone = (zone: 'R' | 'C' | 'I', from: Vec2, to: Vec2, radius: number) =>
    sim.dispatch({ type: 'zone', zone, area: { kind: 'brush', points: [from, to], radius } });
  zone('R', at(130, -110), at(560, -110), 90);
  zone('R', at(130, 90), at(600, 90), 80);
  zone('R', at(280, 200), at(640, 250), 70);
  zone('R', at(440, 330), at(640, 350), 60);
  zone('C', at(110, 0), at(640, 0), 26);
  zone('C', at(330, 340), at(470, 410), 24);
  zone('I', at(740, -90), at(890, -90), 90);
  zone('I', at(740, 60), at(890, 60), 60);
  // (Power and water for five thousand; the ferry's town adds the first of everything else.)
  for (const [def, x, dz] of [
    ['coal', 880, -160],
    ['coal', 880, 40],
    ['pump', 200, -170],
    ['pump', 300, -170],
    ['pump', 400, -170],
    ['pump', 500, -170],
    ['pump', 460, 330],
    ['pump', 168, 130],
    ['pump', 264, 250],
    ['pump', 360, 260],
    ['landfill', 850, 90],
    ['landfill', 860, 60],
    ['firestation', 600, 90],
    ['firestation', 300, 190],
    ['clinic', 420, 190],
    ['clinic', 300, -100],
    ['clinic', 600, 290],
    ['primary', 420, -100],
    ['primary', 460, 290],
    ['police', 560, -100],
    ['treatment', 850, 90],
    ['treatment', 890, -100],
  ] as const)
    if (placeInTown(sim, def, at(x, dz)) === null) throw new Error(`no room for ${def}`);
}

export function seasideTown(): SeasideTown {
  const sim = Sim.create({ ...SEASIDE, disasters: false });
  sim.testMode = true;
  const town = ferryTown(sim, { first: firstTown, wide: 150 });
  const c = connectPoint(sim);
  // (Over the water nothing comes by wire or pipe: enough of its own for two thousand.)
  const own = sim.log.length;
  for (const def of ['pump', 'pump', 'pump', ...Array<string>(14).fill('wind'), 'treatment', 'clinic'])
    if (placeOnRoads(sim, def, [...town.isle].reverse()) === null) throw new Error(`no room for ${def}`);
  const isle = [...town.laid.isle, ...sim.log.slice(own).map((l) => l.cmd)];
  const from = sim.log.length;
  const want = (id: number | null, what: string) => {
    if (id === null) throw new Error(`no room for the ${what}`);
  };
  want(placeInTown(sim, 'plaza', { x: 395, z: c.z + 400 }), 'plaza');
  want(placeInTown(sim, 'park_small', { x: 210, z: c.z - 100 }), 'park');
  want(placeInTown(sim, 'stadium', { x: 720, z: c.z + 240 }), 'stadium');
  placeOnShore(sim, 'marina', { x: 600, z: c.z + 450 }, 260);
  placeOnShore(sim, 'fishingpier', { x: 260, z: c.z + 340 }, 260);
  const later = sim.log.slice(from).map((l) => l.cmd);
  return {
    sim,
    sites: town.sites,
    over: town.over,
    figures: town.figures,
    laid: { home: town.laid.home, isle, later },
    avenue: [c, { x: AVENUE, z: c.z }],
    sand: FRONT.map(([x, dz]) => ({ x: x - 18, z: c.z + dz + 40 })),
  };
}

/**
 * The playthrough's second town, in the Desert: a first grid on the way from the highway to the river, served, with
 * a pump on the river's bank. The dry riverbeds a flash flood comes down join the river across from it.
 */
export const DUSTWATER = { seed: 'dust137', preset: 'desert' as const };

export function desertTown(): { sim: Sim; laid: Command[]; end: Vec2 } {
  const sim = Sim.create(DUSTWATER);
  sim.testMode = true;
  buildTown(sim);
  serveTown(sim);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
  const c = connectPoint(sim);
  const end = { x: 544, z: c.z };
  road(sim, [{ x: 504, z: c.z }, end]);
  road(sim, [end, { x: 524, z: c.z + 90 }]);
  placeOnShore(sim, 'riverpump', { x: 590, z: c.z }, 200);
  return { sim, laid: sim.log.map((l) => l.cmd), end };
}

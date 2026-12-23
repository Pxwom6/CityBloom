import { ROAD_TYPES } from '../src/data/roads';
import { ZONE_C, ZONE_I, ZONE_R } from '../src/data/zones';
import type { Command } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import {
  buildPier,
  crossings,
  firstStreets,
  fromRoads,
  inland,
  landPieces,
  pierSites,
  placeOnRoads,
  type PierSite,
} from '../src/sim/ai/isles';
import { DMath } from '../src/sim/dmath';
import { BState, type Building } from '../src/sim/world/buildings';
import { buildTown, connectPoint, placeAlong } from './helpers';

/** What the place over the water is like now. */
export interface IsleFigures {
  pop: number;
  workers: number;
  employed: number;
  /** Jobs filled, and those there are. */
  jobs: number;
  cap: number;
  mood: number;
  /** Seconds, and the share of shopping done, on average. */
  commute: number;
  shop: number;
  empty: number;
  buildings: number;
  /** Is a building over there? */
  on: (b: Building) => boolean;
}

export interface FerryTown {
  /** The highway's town: its avenue and streets. */
  home: number[];
  /** The roads over the water. */
  isle: number[];
  piers: [number, number];
  sites: [PierSite, PierSite];
  /** Metres of water between them. */
  over: number;
  figures: () => IsleFigures;
  /** The same in a copy of the city. */
  figuresOf: (sim: Sim) => IsleFigures;
  /** What was laid, for a page to lay the same: the town by the highway, then everything for the island. */
  laid: { home: Command[]; isle: Command[] };
  /** A place on the highway's shore for one more pier, a little way from the first. */
  spare: (sim: Sim) => PierSite | undefined;
}

/**
 * An islands city (feature 4, a ferry joins): a serviced first town by the highway and, on another island, streets
 * with homes, shops and utilities of its own, joined to it by a ferry and nothing else.
 */
export function ferryTown(
  sim: Sim,
  opts: {
    industry?: boolean;
    piers?: boolean;
    deep?: number;
    first?: (sim: Sim) => void;
    wide?: number;
  } = {},
): FerryTown {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  const c = connectPoint(sim);
  if (opts.first) opts.first(sim);
  else buildTown(sim);
  const roadsOn = (piece: number) =>
    [...sim.state.net.segments.values()]
      .filter((g) => ROAD_TYPES[g.type].access)
      .filter((g) => {
        const at = sim.net.curve(g.id).pointAt(sim.net.curve(g.id).length / 2);
        return pieces.of[k(at.x, at.z)] === piece;
      })
      .map((g) => g.id);
  const pieces = landPieces(sim);
  const k = (x: number, z: number) => Math.floor(z / 16) * 128 + Math.floor(x / 16);
  const own = pieces.of[k(c.x + 200, c.z)]!;
  const home = roadsOn(own);
  const [, ...streets] = home;
  for (const def of ['pump', 'pump', 'primary', 'clinic', 'police', 'firestation'])
    placeSomewhere(sim, def, home);
  for (const def of ['landfill', 'septic', 'septic', 'septic', 'wind', 'wind', 'wind', 'wind'])
    placeSomewhere(sim, def, [...streets].reverse());
  const sites = pierSites(sim, pieces);
  const homeLaid = sim.log.map((l) => l.cmd);
  const near = (s: PierSite) => (s.piece === own ? fromRoads(sim, s, home) : Infinity);
  // The largest other islands first, each by its shortest crossing.
  const isles = pieces.cells
    .map((cells, piece) => ({ piece, cells }))
    .filter((p) => p.piece !== own && p.cells > 400)
    .sort((a, b) => b.cells - a.cells);
  for (const { piece } of isles)
    for (const { from, to } of crossings(sites, near, piece)
      .filter(({ from, to }) => apart(from.landing, to.landing) >= (opts.wide ?? 0))
      .slice(0, 30)) {
      const from0 = sim.log.length;
      const here = buildPier(sim, from, roadsOn(own));
      if (!here) continue;
      const there = buildPier(sim, to);
      if (there) firstStreets(sim, to, opts.deep);
      if (!there || roadsOn(piece).length < 9) {
        for (const id of [here.pier, ...(there ? [there.pier] : [])])
          sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } });
        for (const id of [...here.segs, ...roadsOn(piece)])
          sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
        continue;
      }
      settle(sim, to, roadsOn(piece), opts.industry ?? false, opts.deep ?? 400);
      if (opts.piers === false)
        for (const id of [here.pier, there.pier])
          sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } });
      const isleLaid = sim.log.slice(from0).map((l) => l.cmd);
      const way = sim.transitData().lines.find((l) => l.mode === 'ferry');
      return {
        home: roadsOn(own),
        isle: roadsOn(piece),
        piers: [here.pier, there.pier],
        sites: [from, to],
        over: way?.stopDist.at(-1) ?? 0,
        laid: { home: homeLaid, isle: isleLaid },
        figures: () => figures(sim, roadsOn(piece)),
        figuresOf: (other) => figures(other, roadsOn(piece)),
        spare: (other) =>
          sites
            .filter((s) => s.piece === own && DMath.hypot(s.mid.x - from.mid.x, s.mid.z - from.mid.z) > 90)
            .map((s) => ({ s, d: fromRoads(other, s, home) }))
            .filter((x) => x.d < Infinity)
            .sort((p, q) => p.d - q.d)[0]?.s,
      };
    }
  throw new Error('no island a ferry can reach');
}

const apart = (a: Vec2, b: Vec2) => DMath.hypot(a.x - b.x, a.z - b.z);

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

/** Homes and shops along the island's streets, and power, water and drains of its own at the far end. */
function settle(sim: Sim, site: PierSite, isle: number[], industry: boolean, deep: number): void {
  const far = [...isle].reverse();
  // (The pumps where an island keeps its fresh water, under its middle, and not beside what fouls the ground.)
  const wet = (id: number) => {
    const m = sim.net.curve(id).pointAt(sim.net.curve(id).length / 2);
    return sim.terrain.groundwater[Math.floor(m.z / 16) * 128 + Math.floor(m.x / 16)]!;
  };
  const best = isle.slice(0, -3).sort((a, b) => wet(b) - wet(a) || a - b);
  for (let k = 0; k < 2; k++)
    if (placeOnRoads(sim, 'pump', best) === null) throw new Error('no room for a pump over there');
  for (const def of [
    'wind',
    'wind',
    'septic',
    'septic',
    'landfill',
    'firestation',
    'clinic',
    'police',
    'primary',
  ])
    if (placeOnRoads(sim, def, far) === null) throw new Error(`no room for ${def} over there`);
  const { u } = inland(sim, site, deep);
  const across = { x: -u.z, z: u.x };
  const p = (d: number, k: number) => ({
    x: site.mid.x + u.x * d + across.x * k,
    z: site.mid.z + u.z * d + across.z * k,
  });
  const zone = (z: 'R' | 'C' | 'I', a: [number, number], b: [number, number], radius: number) =>
    sim.dispatch({ type: 'zone', zone: z, area: { kind: 'brush', points: [p(...a), p(...b)], radius } });
  for (const k of [-140, -80, 80, 140]) zone('R', [30, k], [deep + 20, k], 50);
  zone('C', [10, 0], [160, 0], 24);
  if (industry) for (const k of [-120, 120]) zone('I', [300, k], [420, k], 70);
}

function figures(sim: Sim, isle: number[]): IsleFigures {
  const on = new Set(isle);
  const f: IsleFigures = {
    pop: 0,
    workers: 0,
    employed: 0,
    jobs: 0,
    cap: 0,
    mood: 0,
    commute: 0,
    shop: 0,
    empty: 0,
    buildings: 0,
    on: (b) => on.has(sim.state.net.blocks.get(b.block)?.seg ?? 0),
  };
  let homes = 0;
  for (const b of sim.state.buildings.values()) {
    if (!f.on(b)) continue;
    f.buildings++;
    if (b.state === BState.Abandoned) f.empty++;
    if (b.state !== BState.Active) continue;
    if (b.zone === ZONE_R) {
      f.pop += b.pop;
      f.workers += b.seekers;
      f.employed += b.employed;
      f.mood += b.happiness * b.pop;
      f.commute += b.commute * b.employed;
      f.shop += b.shop * b.pop;
      homes += b.pop;
    } else if (b.zone === ZONE_C || b.zone === ZONE_I) {
      f.jobs += b.pop;
      f.cap += b.cap;
    }
  }
  f.mood /= Math.max(1, homes);
  f.shop /= Math.max(1, homes);
  f.commute /= Math.max(1, f.employed);
  return f;
}

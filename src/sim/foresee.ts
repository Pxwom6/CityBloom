/**
 * What a player has just done in a shared city, worked out before the room has ordered it (net-smooth, part
 * two): a road cut into the avenue it crosses, with its trees felled and its ground levelled; a street made
 * wider and what it takes with it; a stop, a moved school, a hill dug away; an undo. The page shows it at the
 * press, and the city's own version takes its place when the room's word comes.
 *
 * It is found by trying the commands on **a piece of the city**: copies of what stands near by, with a sim of
 * their own that runs the game's own rules on them (`Sim.ofPiece`). Nothing of the city itself is handed over,
 * only copies, so whatever comes of the piece, the city every player shares is the same to the last bit
 * (tests/foresee.test.ts holds it to that). Pure and deterministic like the rest of `src/sim`, though nothing
 * depends on it: a picture that turns out wrong is put right by the city's next frame (`aheadFrames.ts`).
 */
import { HEIGHT_RES, HEIGHT_STEP, GRID_CELL, GRID_RES } from '../data/world';
import { idsFor } from './ahead';
import type { Command, CommandResult } from './commands';
import { Curve, type Vec2 } from './geom';
import {
  frameOf,
  LAND_M,
  landAt,
  parkBox,
  siteOf,
  siteOfRing,
  toWorld,
  type ParkFrame,
  type ParkThing,
} from './park/plan';
import type { Change, Edit } from './history';
import type {
  BlockData,
  BuildingData,
  CityStats,
  CivicData,
  DistrictData,
  NodeData,
  ParkData,
  SegmentData,
} from './protocol';
import { Sim } from './sim';
import type { SimState } from './state';
import type { BusStop } from './systems/transit';
import type { Box } from './world/spatial';

/** How far round a command the city is copied (metres): past the lots of the next street over. */
const REACH = 130;

/** A command this player has sent and the room has not answered. */
export interface Waiting {
  ref: number;
  cmd: Command;
  /** Whose it is, when it isn't the player's own (their machine is late: `AheadFrames.theirs`). */
  by?: number;
}

/** What the city would be there: each thing as it would stand, or null where it would be gone. */
export interface Part {
  nodes: Map<number, NodeData | null>;
  segments: Map<number, SegmentData | null>;
  blocks: Map<number, BlockData | null>;
  buildings: Map<number, BuildingData | null>;
  civics: Map<number, CivicData | null>;
  stops: Map<number, BusStop | null>;
  /** Tree density by raster cell; height and earthworks by sample. */
  trees: Map<number, number>;
  terrain: Map<number, readonly [number, number]>;
  /** Roads cut in two, in order: which became which halves, and how long the first is (bus lines run on). */
  cuts: { was: number; first: number; second: number; at: number }[];
  districts: DistrictData | null;
  /** Undefined: the beach stays as it is. */
  beach?: Uint8Array | null;
  /** Undefined: the theme park stays as it is. */
  park?: ParkData | null;
}

export interface Foreseen {
  part: Part;
  /** Which of the commands are in it, each with what the city would say. */
  seen: [ref: number, result: CommandResult][];
  /** What they cost together (less than nothing: money back). */
  cost: number;
  /** What the undo button would then take back. */
  undo: string | null;
  /** What of the city the piece was made from: news of these means working it out again. */
  from: Near;
}

export interface Near {
  segments: ReadonlySet<number>;
  nodes: ReadonlySet<number>;
  blocks: ReadonlySet<number>;
  buildings: ReadonlySet<number>;
  civics: ReadonlySet<number>;
}

const around = (p: Vec2, r: number): Box => ({
  minX: p.x - r,
  minZ: p.z - r,
  maxX: p.x + r,
  maxZ: p.z + r,
});

const over = (points: readonly Vec2[], r: number): Box => {
  const b = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (const p of points) {
    b.minX = Math.min(b.minX, p.x - r);
    b.minZ = Math.min(b.minZ, p.z - r);
    b.maxX = Math.max(b.maxX, p.x + r);
    b.maxZ = Math.max(b.maxZ, p.z + r);
  }
  return b;
};

/** Boxes along a line of points, so a long road doesn't take in the whole town it goes round. */
const along = (points: readonly Vec2[], r: number): Box[] =>
  points.length < 2
    ? points.map((p) => around(p, r))
    : points.slice(1).map((p, k) => over([points[k]!, p], r));

/** Where a command acts. */
function where(city: Sim, cmd: Command): Box[] {
  const s = city.state;
  const segment = (id: number): Box[] => (s.net.segments.has(id) ? [city.net.curve(id).bbox(REACH)] : []);
  const building = (id: number): Box[] => {
    const b = s.buildings.get(id) ?? s.civics.get(id);
    return b ? [around(b, REACH)] : [];
  };
  switch (cmd.type) {
    case 'buildRoad':
      return along(cmd.points, REACH);
    case 'upgradeRoad':
    case 'setOneWay':
    case 'setTram':
      return segment(cmd.seg);
    case 'roundabout': {
      const n = cmd.at ?? (cmd.node !== undefined ? s.net.nodes.get(cmd.node) : undefined);
      return n ? [around(n, REACH)] : [];
    }
    case 'removeRoundabout': {
      const n = s.net.nodes.get(cmd.node);
      return n ? [around(n, REACH)] : [];
    }
    case 'bulldoze': {
      const t = cmd.target;
      if (t.kind === 'segment') return segment(t.id);
      if (t.kind !== 'stop') return building(t.id);
      const st = s.transit.stops.get(t.id);
      return st ? [around(st, REACH)] : [];
    }
    case 'zone':
      return cmd.area.kind === 'segment'
        ? segment(cmd.area.id)
        : along(cmd.area.points, cmd.area.radius + REACH);
    case 'placeBuilding':
      return [around(cmd, REACH * 1.5)];
    case 'moveBuilding':
      return [...building(cmd.id), around(cmd, REACH * 1.5)];
    case 'setLook':
      return building(cmd.civic);
    case 'placeStop':
      return [around(cmd, REACH)];
    case 'terraform':
      return along(cmd.points, cmd.radius + REACH);
    case 'buildPark':
      return [around(cmd, REACH * 1.5)];
    case 'paintPark':
      return field(s);
    case 'placeRide':
    case 'moveRide':
    case 'setCoaster':
    case 'removeRide': {
      const f = frameOf(s.park);
      const t = 'id' in cmd ? s.park?.things.get(cmd.id) : undefined;
      const at: { u: number; v: number }[] = [...(t ? [t] : []), ...('u' in cmd ? [cmd] : [])];
      const wish = cmd.type === 'setCoaster' ? cmd : cmd.type === 'placeRide' ? cmd.coaster : undefined;
      const [w, d] = t ? siteOf(t) : [40, 40];
      const site = wish?.ring ? siteOfRing(wish.ring) : { w, d };
      const r = Math.max(w + d, site.w + site.d) / 2;
      return f ? at.map((p) => around(toWorld(f, p.u, p.v), r + REACH)) : [];
    }
    default:
      // (Districts, paint, the beach and the park's paths are rasters, copied whole.)
      return [];
  }
}

/** The theme park's field, and round it. */
function field(s: SimState): Box[] {
  const b = s.park ? parkBox(s.park, REACH) : null;
  return b ? [b] : [];
}

/** Where an undone (or redone) action was, and what of the city it goes back to. */
function whereEdit(city: Sim, edit: Edit, out: Box[], also: Gather): void {
  const s = city.state;
  const samples: Box[] = [];
  const add = (x: number, z: number) => {
    const near = samples.find(
      (b) => x > b.minX - 60 && x < b.maxX + 60 && z > b.minZ - 60 && z < b.maxZ + 60,
    );
    if (!near) return void samples.push({ minX: x, minZ: z, maxX: x, maxZ: z });
    near.minX = Math.min(near.minX, x);
    near.minZ = Math.min(near.minZ, z);
    near.maxX = Math.max(near.maxX, x);
    near.maxZ = Math.max(near.maxZ, z);
  };
  /** The thing as it stands, or as the edit remembers it. */
  const known = (ch: Change, now: unknown): Record<string, unknown> | null => {
    if (now) return now as Record<string, unknown>;
    if (ch.f !== undefined) return null;
    const was = ch.a ?? ch.b;
    return typeof was === 'string' ? (JSON.parse(was) as Record<string, unknown>) : null;
  };
  // A park that is undone, or comes back: where its gate says it is.
  let f: ParkFrame | null = frameOf(s.park);
  let land = false;
  for (const ch of edit.changes)
    if (ch.c === 'rides') f ??= (known(ch, null) as ParkThing | null)?.at ?? null;
  for (const ch of edit.changes) {
    if (f && ch.c === 'rides') {
      const t = known(ch, s.park?.things.get(ch.id!)) as ParkThing | null;
      if (t && typeof t.u === 'number') {
        const p = toWorld(f, t.u, t.v);
        add(p.x, p.z);
      }
    } else if (f && ch.c === 'parkLand') {
      land = true;
      const [i, j] = landAt(ch.i!);
      const p = toWorld(f, (i + 0.5) * LAND_M, (j + 0.5) * LAND_M);
      add(p.x, p.z);
    } else if (ch.c === 'terrainDelta')
      add((ch.i! % HEIGHT_RES) * HEIGHT_STEP, Math.floor(ch.i! / HEIGHT_RES) * HEIGHT_STEP);
    else if (ch.c === 'trees') add((ch.i! % GRID_RES) * GRID_CELL, Math.floor(ch.i! / GRID_RES) * GRID_CELL);
    else if (ch.c === 'segments') {
      also.segment(ch.id!);
      // A road that comes back runs between junctions that may have stayed.
      const road = known(ch, s.net.segments.get(ch.id!));
      for (const id of [road?.a, road?.b]) {
        const n = typeof id === 'number' ? s.net.nodes.get(id) : undefined;
        if (!n) continue;
        also.nodes.add(n.id);
        add(n.x, n.z);
      }
    } else if (ch.c === 'blocks') {
      const b = s.net.blocks.get(ch.id!);
      if (b) also.segment(b.seg);
    } else if (ch.c === 'nodes' || ch.c === 'buildings' || ch.c === 'civics' || ch.c === 'stops') {
      const map: ReadonlyMap<number, unknown> =
        ch.c === 'nodes' ? s.net.nodes : ch.c === 'stops' ? s.transit.stops : s[ch.c];
      const at = known(ch, map.get(ch.id!));
      if (at && typeof at.x === 'number' && typeof at.z === 'number') add(at.x, at.z);
      if (ch.c === 'buildings') also.building(ch.id!);
      if (ch.c === 'civics') also.civics.add(ch.id!);
    }
  }
  for (const b of samples) out.push(over([v(b.minX, b.minZ), v(b.maxX, b.maxZ)], REACH));
  // (The lots all round the field are looked at again.)
  if (land) out.push(...field(s));
}

const v = (x: number, z: number): Vec2 => ({ x, z });

/** Which things of the city go into the piece. */
class Gather {
  readonly segments = new Set<number>();
  readonly nodes = new Set<number>();
  readonly blocks = new Set<number>();
  readonly buildings = new Set<number>();
  readonly civics = new Set<number>();

  constructor(private readonly city: Sim) {}

  /** A road, with its ends, its lots and what stands on them. */
  segment(id: number): void {
    const { net } = this.city.state;
    const seg = net.segments.get(id);
    if (!seg || this.segments.has(id)) return;
    this.segments.add(id);
    this.nodes.add(seg.a).add(seg.b);
    for (const bid of [seg.left, seg.right]) {
      const b = bid ? net.blocks.get(bid) : undefined;
      if (!b) continue;
      this.blocks.add(bid);
      for (const x of b.bld) if (x) this.buildings.add(x);
    }
  }

  /** A house, with the road whose lots it stands on. */
  building(id: number): void {
    const b = this.city.state.buildings.get(id);
    if (!b) return;
    this.buildings.add(id);
    const block = this.city.state.net.blocks.get(b.block);
    if (block) this.segment(block.seg);
  }

  /** Everything in a box, and the roads that meet those in it. */
  box(box: Box): void {
    const { net } = this.city;
    const s = this.city.state;
    for (const id of net.segHash.query(box)) {
      this.segment(id);
      const seg = s.net.segments.get(id)!;
      for (const n of [seg.a, seg.b]) for (const other of net.segmentsAt(n)) this.segment(other);
    }
    for (const id of this.city.bldHash.query(box)) this.building(id);
    for (const id of this.city.civHash.query(box)) this.civics.add(id);
  }

  /** The rest that must be there: the way in from outside, and the roads the buildings are on. */
  round(): void {
    const s = this.city.state;
    for (const r of [s.highway, s.railway]) if (r) this.segment(r.segment);
    for (const id of this.civics) {
      const c = s.civics.get(id);
      if (!c) this.civics.delete(id);
      else if (c.access) this.segment(c.access.seg);
    }
    // (A building whose road came in on that round, too.)
    for (const c of s.civics.values()) if (c.access && this.segments.has(c.access.seg)) this.civics.add(c.id);
  }
}

/** Copies of these entries, in the order of their ids. */
function copies<T>(map: ReadonlyMap<number, T>, ids: Iterable<number>): Map<number, T> {
  const out = new Map<number, T>();
  for (const id of [...ids].sort((a, b) => a - b)) {
    const x = map.get(id);
    if (x !== undefined) out.set(id, structuredClone(x));
  }
  return out;
}

/** The state of a piece of the city: copies, every one, so nothing done to it reaches the city. */
function copyOf(s: SimState, g: Gather): SimState {
  const {
    // What is large, or runs by itself: only what of it the piece needs.
    net,
    buildings,
    civics,
    vehicles: _v,
    incidents: _i,
    burning: _b,
    traffic: _t,
    transit,
    roadDamage,
    builtBy,
    trees,
    terrainDelta,
    landValue,
    groundPollution,
    crime,
    airPollution,
    districtCells,
    beach,
    map: _m,
    ...rest
  } = s;
  const has = <T>(m: ReadonlyMap<number, T>, on: (id: number, x: T) => boolean): Map<number, T> =>
    new Map([...m].filter(([id, x]) => on(id, x)).map(([id, x]) => [id, structuredClone(x)]));
  return {
    ...structuredClone(rest),
    net: {
      nodes: copies(net.nodes, g.nodes),
      segments: copies(net.segments, g.segments),
      blocks: copies(net.blocks, g.blocks),
    },
    buildings: copies(buildings, g.buildings),
    // All of them: of some there may be only one in the city.
    civics: copies(civics, civics.keys()),
    vehicles: new Map(),
    incidents: new Map(),
    burning: [],
    traffic: new Map(),
    transit: {
      ...structuredClone({ ...transit, stops: undefined }),
      stops: has(transit.stops, (_id, st) => g.segments.has(st.seg)),
    },
    roadDamage: has(roadDamage, (id) => g.segments.has(id)),
    builtBy: has(
      builtBy,
      (id) =>
        g.segments.has(id) ||
        g.nodes.has(id) ||
        civics.has(id) ||
        transit.stops.has(id) ||
        s.districts.has(id),
    ),
    trees: trees.slice(),
    terrainDelta: terrainDelta.slice(),
    landValue: landValue.slice(),
    groundPollution: groundPollution.slice(),
    crime: crime.slice(),
    airPollution: airPollution.slice(),
    districtCells: districtCells.slice(),
    ...(beach ? { beach: beach.slice() } : {}),
    // (Only the map editor paints a map, and it isn't shared.)
    map: null,
  };
}

/** The last few of a list, copied, without the order entries stood in (only a whole city has that). */
const lastOf = (edits: readonly Edit[], n: number): Edit[] =>
  n ? edits.slice(-n).map((e) => ({ ...structuredClone({ ...e, orders: [] }) })) : [];

/** A piece of the city round these commands, ready to try them on. */
function pieceFor(city: Sim, cmds: readonly Command[], by: number): { sim: Sim; from: Near; steps: number } {
  const g = new Gather(city);
  const boxes = cmds.flatMap((c) => where(city, c));
  // As many steps back (and forward) as are asked for may be the city's own, from before any of these.
  const steps = cmds.filter((c) => c.type === 'undo' || c.type === 'redo').length;
  const h = steps ? city.historyOf(by) : { undo: [], redo: [] };
  const [undo, redo] = [lastOf(h.undo, steps), lastOf(h.redo, steps)];
  for (const e of [...undo, ...redo]) whereEdit(city, e, boxes, g);
  for (const b of boxes) g.box(b);
  g.round();
  const sim = Sim.ofPiece(copyOf(city.state, g), city.terrain.copy());
  sim.shared = true;
  sim.viewer = by;
  sim.rules = structuredClone(city.rules);
  if (steps) Object.assign(sim.historyOf(by), { undo, redo });
  return { sim, from: g, steps: undo.length };
}

/** What the city says of a command once those waiting are done (a street built beside one on its way). */
export function previewAfter(
  city: Sim,
  waiting: readonly Waiting[],
  cmd: Command,
  by: number,
): CommandResult {
  const { sim } = pieceFor(city, [...waiting.map((w) => w.cmd), cmd], by);
  for (const w of waiting) {
    sim.state.nextId = idsFor(w.ref);
    sim.dispatch(w.cmd, w.by ?? by);
  }
  return sim.preview(cmd, by);
}

const PARKS: ReadonlySet<Command['type']> = new Set<Command['type']>([
  ...(['buildPark', 'paintPark', 'paintPath', 'placeRide', 'moveRide', 'setCoaster', 'removeRide'] as const),
]);

/** Do two of these meet, or come near enough to matter to each other? */
export function meet(city: Sim, waiting: readonly Waiting[], cmd: Command): boolean {
  // (A park only on its way is nowhere yet: whatever goes into it is about that one.)
  if (PARKS.has(cmd.type) && waiting.some((w) => PARKS.has(w.cmd.type))) return true;
  const theirs = waiting.flatMap((w) =>
    w.cmd.type === 'undo' || w.cmd.type === 'redo' ? [] : where(city, w.cmd),
  );
  const mine = where(city, cmd);
  return mine.some((a) =>
    theirs.some((b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ),
  );
}

/** Try the commands waiting, in order, on a piece of the city; null when none of them comes to anything. */
export function foresee(
  city: Sim,
  waiting: readonly Waiting[],
  by: number,
  stats: CityStats,
): Foreseen | null {
  if (!waiting.length) return null;
  const { sim, from, steps } = pieceFor(
    city,
    waiting.map((w) => w.cmd),
    by,
  );
  const cuts: Part['cuts'] = [];
  sim.onSplit = (was, first, second) => {
    const [a, b] = [sim.state.net.nodes.get(first.a)!, sim.state.net.nodes.get(first.b)!];
    cuts.push({
      was: was.id,
      first: first.id,
      second: second.id,
      at: new Curve(a, v(first.cx, first.cz), b).length,
    });
  };
  const seen: Foreseen['seen'] = [];
  let cost = 0;
  for (const w of waiting) {
    sim.state.nextId = idsFor(w.ref);
    const r = sim.dispatch(w.cmd, w.by ?? by);
    if (!r.ok) continue;
    seen.push([w.ref, r]);
    cost += r.cost;
  }
  if (!seen.length) return null;
  // (The piece knows the last few steps only: past those it is the city's own again.)
  const mine = sim.historyOf(by).undo;
  const theirs = city.historyOf(by).undo;
  const top = mine.at(-1) ?? theirs[theirs.length - steps - 1];
  return { part: partOf(city, sim, from, cuts, stats), seen, cost, undo: top?.label ?? null, from };
}

/** What has come of the piece, against the city it was copied from. */
function partOf(city: Sim, piece: Sim, from: Near, cuts: Part['cuts'], stats: CityStats): Part {
  const now = city.state;
  const frame = piece.pieceFrame(stats);
  const part: Part = {
    nodes: new Map(),
    segments: new Map(),
    blocks: new Map(),
    buildings: new Map(),
    civics: new Map(),
    stops: new Map(),
    trees: new Map(),
    terrain: new Map(),
    cuts,
    districts: frame.districts ?? null,
    ...(frame.beach !== undefined ? { beach: frame.beach } : {}),
    ...(frame.park !== undefined ? { park: frame.park } : {}),
  };
  const lay = <T extends { id: number }>(
    into: Map<number, T | null>,
    real: ReadonlyMap<number, unknown>,
    upserts: readonly T[] = [],
    removed: readonly number[] = [],
  ) => {
    for (const id of removed) if (real.has(id)) into.set(id, null);
    for (const x of upserts) into.set(x.id, x);
  };
  const n = frame.net;
  // (A new street's name comes of its number, which only the city gives out: until then it has none. One that
  // goes on from a street in the piece has that street's; the piece knows of no others.)
  const names = new Set([...from.segments].map((id) => now.net.segments.get(id)?.name));
  const roads = n?.segments.map((s) => (now.net.segments.has(s.id) || names.has(s.name) ? s : unnamed(s)));
  lay(part.nodes, now.net.nodes, n?.nodes, n?.removedNodes);
  lay(part.segments, now.net.segments, roads, n?.removedSegments);
  lay(part.blocks, now.net.blocks, n?.blocks, n?.removedBlocks);
  lay(
    part.buildings,
    now.buildings,
    // (Whether it can be reached from the highway is the whole city's to say.)
    frame.buildings?.upserts.map((b) => {
      const real = now.buildings.get(b.id);
      return { ...b, flags: real ? city.buildingFlags(real) : b.flags & ~1 };
    }),
    frame.buildings?.removed,
  );
  lay(
    part.civics,
    now.civics,
    // (One whose road isn't in the piece only seems to have lost it.)
    frame.civics?.upserts.filter((c) => from.civics.has(c.id) || !now.civics.has(c.id)),
    frame.civics?.removed,
  );
  for (const [id, st] of piece.state.transit.stops) {
    const real = now.transit.stops.get(id);
    if (!real || real.seg !== st.seg || real.s !== st.s) part.stops.set(id, { ...st });
  }
  for (const [id, st] of now.transit.stops)
    if (from.segments.has(st.seg) && !piece.state.transit.stops.has(id)) part.stops.set(id, null);
  frame.trees?.idx.forEach((i, k) => part.trees.set(i, frame.trees!.val[k]!));
  frame.terrain?.idx.forEach((i, k) => part.terrain.set(i, [frame.terrain!.h[k]!, frame.terrain!.d[k]!]));
  return part;
}

function unnamed(s: SegmentData): SegmentData {
  const { name: _name, ...rest } = s;
  return rest;
}

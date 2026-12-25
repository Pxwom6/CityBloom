import {
  COASTER_FIRST,
  COASTER_LAST,
  COASTER_LOOK_IDS,
  PARK,
  PARK_NAMES,
  PARK_THING,
  READY_COASTERS,
  type CoasterLookId,
  type ParkKind,
} from '../../data/park';
import { GRADING, ROAD_TYPES } from '../../data/roads';
import { GRID_CELL, GRID_RES, MAP_SIZE, SHORE_HEIGHT } from '../../data/world';
import { fail, ok, type CommandResult } from '../commands';
import { DMath, formatInt } from '../dmath';
import { pointRectDistance, rectsOverlap, type ORect, type Vec2 } from '../geom';
import { comers, funOf, queueAt, skyShare, takesOf, worthOf } from '../park/crowd';
import {
  billOf,
  boxOf,
  coasterOf,
  FINE_SIZE,
  fineAt,
  fineOf,
  firstPath,
  FINE_M,
  frameOf,
  gateOf,
  infoOf,
  inPark,
  isJoined,
  LAND_M,
  LAND_SIZE,
  landAt,
  landKey,
  landOf,
  parkBox,
  pathFits,
  pathsWith,
  reachedPaths,
  rectOf,
  siteOfRing,
  standing,
  toWorld,
  whole,
  whyNot,
  type ParkFrame,
  type ParkThing,
  type Turn,
} from '../park/plan';
import { readRing, type Ring } from '../park/ring';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import { TICKS_PER_MONTH } from '../time';
import { clearTreesUnder, footprint as zonedFootprint, type Building } from '../world/buildings';
import { civicRect } from '../world/civic';
import { planPad, reshapeGround, type EarthPlan } from '../world/earthworks';
import { fundingPct } from './economy';
import { falloutRefusal } from './fallout';
import { challengeDef } from './scenario';

/**
 * The theme park (docs/plans/theme-park.md): a gate on a road, a fenced field behind it, and what the player puts in.
 * Where things may stand is `src/sim/park/plan.ts`, who comes `src/sim/park/crowd.ts`. Here is what a player does to it,
 * what it is like each hour, and what the other systems ask of it: the visitors (`specialisations.ts`), the money
 * (`economy.ts`), the neighbours' mood (`happiness.ts`), and whatever wants to be built where it is.
 *
 * It is absent (`SimState.park`) until a gate is built, and gone with the gate: a city without one plays, saves and
 * hashes to the byte as before.
 */
export interface ParkState {
  /** The gate, the rides, the stalls and the coasters, by id. */
  things: Map<number, ParkThing>;
  /** The field: a byte for each 16 m square of its window (`landKey`). */
  land: Uint8Array;
  /** Its paths: a byte for each 4 m square (`fineKey`). */
  paths: Uint8Array;
  /** The tick its first guests came. */
  opened?: number;
  now: ParkNow;
}

/** What it was like at the last hour. Whole numbers but for `fun`. */
export interface ParkNow {
  /** Guests a day in this hour's weather; what they pay a month (a day in the park) at the gate and at the stalls. */
  guests: number;
  tickets: number;
  stalls: number;
  /** Rides, stalls and coasters open to them, and the fun of it all. */
  open: number;
  fun: number;
}
const NOBODY: ParkNow = { guests: 0, tickets: 0, stalls: 0, open: 0, fun: 0 };

export const emptyPark = (): ParkState => ({
  things: new Map(),
  land: new Uint8Array(LAND_SIZE),
  paths: new Uint8Array(FINE_SIZE),
  now: { ...NOBODY },
});

/** Why there is no theme park to be had here, or null. */
export function parkForbids(sim: Sim): string | null {
  // (It came after them all: their goals, stars and boards were made without it.)
  if (challengeDef(sim)) return 'No theme park in this challenge';
  if (sim.state.scenario?.status === 'playing') return 'No theme park in this scenario';
  if (sim.state.options.match) return 'No theme park in a quick match';
  if (sim.state.options.editor) return 'Parks are for cities, not for maps';
  return null;
}

// ---------------------------------------------------------------- the ground it is on

const corners = (f: ParkFrame, i: number, j: number): Vec2[] =>
  [0, 0.5, 1].flatMap((a) => [0, 0.5, 1].map((b) => toWorld(f, (i + a) * LAND_M, (j + b) * LAND_M)));

/** Can this square of ground be the park's? Whose houses would have to go? */
function ground(sim: Sim, f: ParkFrame, k: number): { why: string } | { doomed: number[] } {
  const [i, j] = landAt(k);
  let [lo, hi] = [Infinity, -Infinity];
  for (const p of corners(f, i, j)) {
    if (p.x < 4 || p.z < 4 || p.x > MAP_SIZE - 4 || p.z > MAP_SIZE - 4)
      return { why: 'That is outside the city limits' };
    const h = sim.terrain.heightAt(p.x, p.z);
    if (h < SHORE_HEIGHT + 0.2) return { why: 'That is water' };
    [lo, hi] = [Math.min(lo, h), Math.max(hi, h)];
  }
  if (hi - lo > PARK.steep) return { why: 'Too steep there: level it with the terrain tool first' };
  const { rect, at } = squareOf(f, k);
  const closed = sim.state.fallout ? falloutRefusal(sim, at.x, at.z) : null;
  if (closed) return { why: closed };
  const why = cityThere(sim, f, k);
  if (why) return { why };
  const doomed: number[] = [];
  for (const id of sim.bldHash.queryPoint(at.x, at.z, LAND_M + 40)) {
    const b = sim.state.buildings.get(id);
    if (b && rectsOverlap(rect, zonedFootprint(b, 0.5))) doomed.push(id);
  }
  return { doomed };
}

const squareOf = (f: ParkFrame, k: number): { rect: ORect; at: Vec2 } => {
  const [i, j] = landAt(k);
  const at = toWorld(f, (i + 0.5) * LAND_M, (j + 0.5) * LAND_M);
  return { at, rect: { ...at, hw: LAND_M / 2 - 0.3, hd: LAND_M / 2 - 0.3, angle: f.angle } };
};

/** What of the city's stands on this square of ground, and stays there: a road, a building of its own, the beach. */
export function cityThere(sim: Sim, f: ParkFrame, k: number): string | null {
  const [i, j] = landAt(k);
  const { rect, at } = squareOf(f, k);
  for (const id of sim.net.segHash.queryPoint(at.x, at.z, LAND_M + 16)) {
    const c = sim.net.curve(id);
    const wide = sim.net.halfWidth(id);
    for (let n = 0; n < c.xs.length; n++)
      if (pointRectDistance({ x: c.xs[n]!, z: c.zs[n]! }, rect) < wide) return 'A road is in the way';
  }
  for (const id of sim.civHash.queryPoint(at.x, at.z, LAND_M + 80)) {
    const c = sim.state.civics.get(id);
    if (c && rectsOverlap(rect, civicRect(c, 0.3))) return 'A city building is in the way';
  }
  const beach = sim.state.beach;
  if (beach)
    for (const p of corners(f, i, j)) {
      const cell = Math.floor(p.z / GRID_CELL) * GRID_RES + Math.floor(p.x / GRID_CELL);
      if (beach[cell]) return 'The beach is there';
    }
  return null;
}

/** What has to be true of the road a gate stands at, and where exactly it stands: the middle of its front, by the road's edge. */
export function gateAt(sim: Sim, x: number, z: number): (ParkFrame & { seg: number }) | null {
  const hit = sim.net.nearestSegment({ x, z }, 40, (id) => ROAD_TYPES[sim.net.segment(id).type].access);
  if (!hit) return null;
  const curve = sim.net.curve(hit.seg);
  const t = curve.tangentAt(hit.s);
  const side = (x - hit.x) * t.z - (z - hit.z) * t.x >= 0 ? 1 : -1;
  const away = { x: t.z * side, z: -t.x * side };
  const off = sim.net.halfWidth(hit.seg) + 0.5;
  return {
    x: hit.x + away.x * off,
    z: hit.z + away.z * off,
    // (The way back from the road is a quarter turn on from the way along it.)
    angle: DMath.atan2(-away.x, away.z),
    seg: hit.seg,
  };
}

/** The road its gate is on, if it is on one: none left, or none that reaches the highway, and nobody can come. */
function gateRoad(sim: Sim, f: ParkFrame): { seg: number; reaches: boolean } | null {
  const hit = sim.net.nearestSegment(
    { x: f.x, z: f.z },
    24,
    (id) => ROAD_TYPES[sim.net.segment(id).type].access,
  );
  if (!hit || hit.d > sim.net.halfWidth(hit.seg) + 4) return null;
  return { seg: hit.seg, reaches: sim.isSegmentConnected(hit.seg) };
}

/** A level place for something new. What stands beside it keeps the ground it has. */
function levelled(sim: Sim, f: ParkFrame, t: ParkThing): { y: number; pad: EarthPlan | null; why?: string } {
  const rect = rectOf(f, t);
  const h = (u: number, v: number) => {
    const [c, s] = [DMath.cos(rect.angle), DMath.sin(rect.angle)];
    return sim.terrain.heightAt(rect.x + u * c - v * s, rect.z + u * s + v * c);
  };
  let [lo, hi, sum, n] = [Infinity, -Infinity, 0, 0];
  const nu = Math.max(1, Math.ceil(rect.hw / 6));
  const nv = Math.max(1, Math.ceil(rect.hd / 6));
  for (let j = -nv; j <= nv; j++)
    for (let i = -nu; i <= nu; i++) {
      const y = h((i / nu) * rect.hw, (j / nv) * rect.hd);
      [lo, hi, sum, n] = [Math.min(lo, y), Math.max(hi, y), sum + y, n + 1];
    }
  if (hi - lo > GRADING.padMax) return { y: hi, pad: null, why: 'Too steep there for that' };
  if (hi - lo <= 0.4) return { y: hi, pad: null };
  // Beside something that stands already it is as high as that, so that nobody meets a step.
  const near = [...sim.state.park!.things.values()].filter((o) => {
    if (o.id === t.id || o.kind === 'coaster') return false;
    const [a, b] = [boxOf(o), boxOf(t)];
    return a.u0 <= b.u1 + 8 && b.u0 <= a.u1 + 8 && a.v0 <= b.v1 + 8 && b.v0 <= a.v1 + 8;
  });
  const y = Math.min(hi, Math.max(lo, near.length ? near[0]!.y : sum / n));
  const keep = [...sim.state.park!.things.values()]
    .filter((o) => o.id !== t.id && o.kind !== 'coaster')
    .map((o) => rectOf(f, o));
  return {
    y,
    pad: planPad(
      sim.terrain,
      sim.net,
      rect,
      y,
      (px, pz) => keep.some((r) => pointRectDistance({ x: px, z: pz }, r) < 2) || !clearOf(sim, px, pz),
    ),
  };
}

/** Is a spot clear of the city's own buildings, so that its ground may be moved? */
function clearOf(sim: Sim, x: number, z: number): boolean {
  const p = { x, z };
  for (const id of sim.bldHash.queryPoint(x, z, 3))
    if (pointRectDistance(p, zonedFootprint(sim.state.buildings.get(id)!)) < 2) return false;
  for (const id of sim.civHash.queryPoint(x, z, 3))
    if (pointRectDistance(p, civicRect(sim.state.civics.get(id)!)) < 2) return false;
  return true;
}

const poor = (sim: Sim, cost: number) => !sim.state.options.sandbox && sim.state.treasury < cost;

// ---------------------------------------------------------------- the gate and the field

/** A new park: its gate by the road here, and as much of the first field as there is room for. */
export function buildPark(sim: Sim, at: Vec2, dryRun: boolean): CommandResult {
  const s = sim.state;
  const no = parkForbids(sim);
  if (no) return fail(no);
  if (s.park) return fail('The city has its theme park already', { at });
  if (!sim.isUnlocked(PARK.unlockPopulation))
    return fail(`Unlocks at ${formatInt(PARK.unlockPopulation)} residents`, { at });
  const spot = gateAt(sim, at.x, at.z);
  if (!spot) return fail('Its gate goes by a road', { at });
  const f: ParkFrame = { x: spot.x, z: spot.z, angle: spot.angle };
  const land = new Uint8Array(LAND_SIZE);
  const doomed = new Set<number>();
  const [wide, deep] = PARK.first;
  let why = '';
  const lost = new Map<number, number[]>();
  for (let j = 0; j < deep; j++)
    for (let i = -wide / 2; i < wide / 2; i++) {
      const k = landKey(i, j);
      const g = ground(sim, f, k);
      if ('why' in g) why ||= g.why;
      else {
        land[k] = 1;
        lost.set(k, g.doomed);
      }
    }
  const joined = whole(land);
  for (let k = 0; k < LAND_SIZE; k++) if (!joined.has(k)) land[k] = 0;
  for (const k of joined) for (const id of lost.get(k)!) doomed.add(id);
  const squares = [...joined].sort((a, b) => a - b);
  const info = { at: f, squares, demolish: doomed.size };
  if (!land[landKey(-1, 0)] || !land[landKey(0, 0)] || joined.size < PARK.least)
    return fail(why || 'Not enough room for a park here', { at, info });
  if (poor(sim, PARK.cost)) return fail('Not enough money', { at, info });
  if (dryRun) return ok(PARK.cost, { info });
  const park = (s.park = emptyPark());
  park.land.set(land);
  const gate: ParkThing = {
    id: s.nextId++,
    kind: 'gate',
    u: 0,
    v: 2,
    turn: 0,
    y: 0,
    cost: PARK.cost,
    born: s.tick,
    at: f,
    price: PARK.price.first,
    open: true,
    name: sim.rng.world.int(PARK_NAMES.length),
  };
  park.things.set(gate.id, gate);
  for (const id of [...doomed].sort((a, b) => a - b)) sim.removeBuilding(id);
  sim.spend(PARK.cost, 'construction');
  // (Its own ground is in the price.)
  settle(sim, f, gate, true);
  for (const k of firstPath(park.land)) park.paths[k] = 1;
  clearPaths(sim, f, park.paths);
  sim.parkChanged(true);
  return ok(PARK.cost, { created: [gate.id], info });
}

/** Sets something on its ground, made level for it, the trees gone from under it. */
function settle(sim: Sim, f: ParkFrame, t: ParkThing, free = false): void {
  const { y, pad } = levelled(sim, f, t);
  t.y = y;
  if (pad?.idx.length) {
    reshapeGround(sim, pad.idx, pad.to);
    sim.net.revalidate(pad.box!);
    if (pad.cost && !free) sim.spend(pad.cost, 'construction');
  }
  if (t.kind !== 'coaster') clearTreesUnder(sim, rectOf(f, t));
  else
    for (const b of underTrack(t))
      clearTreesUnder(sim, { ...toWorld(f, b.x, b.z), hw: 4, hd: 4, angle: f.angle });
}

/** Points along a coaster's track, near enough together that no tree is left standing through it. */
function underTrack(t: ParkThing): Vec2[] {
  const { track } = coasterOf(t.ring!);
  const out: Vec2[] = [];
  for (let i = 0; i < track.n; i += 8) {
    const [x, z] = [track.at[i * 3]!, track.at[i * 3 + 2]!];
    const [a, b] = t.turn === 0 ? [x, z] : t.turn === 1 ? [-z, x] : t.turn === 2 ? [-x, -z] : [z, -x];
    out.push({ x: t.u + a, z: t.v + b });
  }
  return out;
}

function clearPaths(
  sim: Sim,
  f: ParkFrame,
  paths: ArrayLike<number> | readonly number[],
  keys?: readonly number[],
): void {
  const one = (k: number) => {
    const [a, b] = fineAt(k);
    const at = toWorld(f, (a + 0.5) * FINE_M, (b + 0.5) * FINE_M);
    clearTreesUnder(sim, { ...at, hw: FINE_M / 2 + 1, hd: FINE_M / 2 + 1, angle: f.angle });
  };
  if (keys) for (const k of keys) one(k);
  else for (let k = 0; k < paths.length; k++) if (paths[k]) one(k);
}

/** The field made bigger, or smaller, by these squares of 16 m. */
export function paintPark(sim: Sim, on: boolean, squares: readonly number[], dryRun: boolean): CommandResult {
  const s = sim.state;
  const { park } = s;
  const f = frameOf(park);
  if (!park || !f) return fail('There is no theme park here yet');
  const at = (k: number) => {
    const [i, j] = landAt(k);
    return toWorld(f, (i + 0.5) * LAND_M, (j + 0.5) * LAND_M);
  };
  const land = park.land.slice();
  if (!on) {
    const used = new Set<number>();
    for (const k of standing(park).keys()) used.add(landOf(k));
    for (const t of park.things.values())
      if (t.kind === 'coaster') for (const p of underTrack(t)) used.add(landOf(fineOf(p.x, p.z)));
    const gone = squares.filter((k) => land[k]);
    if (!gone.length) return fail('That is not in the park');
    const free = gone.filter((k) => !used.has(k) && k !== landKey(-1, 0) && k !== landKey(0, 0));
    if (!free.length) return fail('Something stands there: move it first', { at: at(gone[0]!) });
    for (const k of free) land[k] = 0;
    const left = whole(land);
    for (let k = 0; k < LAND_SIZE; k++)
      if (land[k] && !left.has(k)) return fail('That would cut the park in two', { at: at(free[0]!) });
    const info = { squares: free.length };
    if (dryRun) return ok(0, { info });
    park.land = land;
    for (let k = 0; k < FINE_SIZE; k++) if (park.paths[k] && !land[landOf(k)]) park.paths[k] = 0;
    sim.parkChanged(true);
    return ok(0, { info });
  }
  const doomed = new Map<number, number[]>();
  let why = '';
  for (const k of squares) {
    if (land[k]) continue;
    const g = ground(sim, f, k);
    if ('why' in g) why ||= g.why;
    else doomed.set(k, g.doomed);
  }
  if (!doomed.size) return fail(why || 'That is the park already', { at: at(squares[0]!) });
  for (const k of doomed.keys()) land[k] = 1;
  // (Only what hangs together with the rest: a square on its own has no way in.)
  const joined = whole(land);
  const mine = [...doomed.keys()].filter((k) => joined.has(k)).sort((a, b) => a - b);
  if (!mine.length) return fail('Start from the fence: the park is one field', { at: at(squares[0]!) });
  if (joined.size > PARK.squares) return fail('That is as big as a theme park gets', { at: at(mine[0]!) });
  const cost = mine.length * PARK.square;
  const homes = new Set(mine.flatMap((k) => doomed.get(k)!));
  const info = { squares: mine.length, demolish: homes.size };
  if (poor(sim, cost)) return fail('Not enough money', { at: at(mine[0]!), info });
  if (dryRun) return ok(cost, { info });
  for (const k of mine) park.land[k] = 1;
  for (const id of [...homes].sort((a, b) => a - b)) sim.removeBuilding(id);
  sim.spend(cost, 'construction');
  sim.parkChanged(true);
  return ok(cost, { info });
}

/** A path laid over these squares of 4 m, or taken up. */
export function paintPath(sim: Sim, on: boolean, squares: readonly number[], dryRun: boolean): CommandResult {
  const { park } = sim.state;
  const f = frameOf(park);
  if (!park || !f) return fail('There is no theme park here yet');
  const others = standing(park);
  const mine = squares.filter((k) => (on ? !park.paths[k] && pathFits(park, k, others) : park.paths[k]));
  if (!mine.length)
    return fail(
      on
        ? squares.some((k) => park.paths[k])
          ? 'There is a path already'
          : 'Paths go on the grass inside the fence'
        : 'No path there',
    );
  const cost = on ? mine.length * PARK.path : 0;
  if (poor(sim, cost)) return fail('Not enough money');
  const info = { squares: mine.length };
  if (dryRun) return ok(cost, { info });
  for (const k of mine) park.paths[k] = on ? 1 : 0;
  if (on) {
    sim.spend(cost, 'construction');
    clearPaths(sim, f, park.paths, mine);
  }
  sim.parkChanged();
  return ok(cost, { info });
}

// ---------------------------------------------------------------- what stands in it

/** The coaster a command asks for: one of the three, or a ring of the player's own; and what it is called and wears. */
export interface CoasterWish {
  ready?: CoasterLookId;
  ring?: Ring;
  look?: CoasterLookId;
  called?: [number, number];
}

/** Everything that follows from a ring (never taken from anybody's word). */
function dressed(
  wish: CoasterWish,
): Pick<ParkThing, 'ring' | 'look' | 'called' | 'w' | 'd' | 'cost' | 'fun' | 'upkeep' | 'score'> | string {
  const ready = READY_COASTERS.find((r) => r.id === wish.ready);
  // (Read as a stranger's either way: what is built is what a save of it will bring back.)
  const ring = readRing(ready ? ready.ring : wish.ring);
  if (!ring) return 'That is no coaster';
  const { say } = coasterOf(ring);
  if (say) return say;
  const site = ready ? { w: ready.w, d: ready.d } : siteOfRing(ring);
  return {
    ring,
    look: wish.look ?? ready?.id ?? 'noodle',
    called: wish.called ?? ready?.called ?? [0, 0],
    ...site,
    ...billOf(ring),
  };
}

/** A ride, a stall, a bench or a whole coaster, put down in the park; its path comes by itself. */
export function placeRide(
  sim: Sim,
  cmd: { kind: ParkKind | 'coaster'; u: number; v: number; turn: Turn; coaster?: CoasterWish },
  dryRun: boolean,
): CommandResult {
  const s = sim.state;
  const { park } = s;
  const f = frameOf(park);
  if (!park || !f) return fail('A park starts with its gate: build that first');
  const info = PARK_THING.get(cmd.kind);
  const made = cmd.kind === 'coaster' ? dressed(cmd.coaster ?? {}) : null;
  if (typeof made === 'string') return fail(made);
  if (!made && !info) return fail('No such ride');
  const t: ParkThing = {
    id: 0,
    kind: cmd.kind,
    u: cmd.u,
    v: cmd.v,
    turn: cmd.turn,
    y: 0,
    born: s.tick,
    ...(made ?? { cost: info!.cost }),
    ...(made ? { rev: 0 } : {}),
  };
  const at = toWorld(f, t.u, t.v);
  const no = whyNot(park, t);
  if (no) return fail(no, { at });
  if (park.things.size > PARK.things) return fail(`${PARK.things} things: the park is full`, { at });
  if (made && [...park.things.values()].filter((o) => o.kind === 'coaster').length >= PARK.coasters)
    return fail(`${PARK.coasters} coasters are as many as a park can take`, { at });
  const flat = levelled(sim, f, t);
  if (flat.why) return fail(flat.why, { at });
  const way = pathsWith(park, t);
  const cost = t.cost + (flat.pad?.cost ?? 0) + way.laid.length * PARK.path;
  const say = {
    way: way.laid,
    joined: way.joined,
    cut: way.cut,
    fun: t.fun ?? info!.fun,
    earth: flat.pad?.cost ?? 0,
  };
  if (poor(sim, cost)) return fail('Not enough money', { at, info: say });
  if (dryRun) return ok(cost, { info: say });
  t.id = s.nextId++;
  place(sim, f, t, way);
  sim.spend(t.cost + way.laid.length * PARK.path, 'construction');
  return ok(cost, { created: [t.id], info: say });
}

function place(sim: Sim, f: ParkFrame, t: ParkThing, way: ReturnType<typeof pathsWith>): void {
  const park = sim.state.park!;
  park.things.set(t.id, t);
  settle(sim, f, t);
  park.paths = way.paths;
  clearPaths(sim, f, way.paths, way.laid);
  sim.parkChanged();
}

/** Put somewhere else in the park. Free, but for the ground: trying things out is the fun of it. */
export function moveRide(
  sim: Sim,
  cmd: { id: number; u: number; v: number; turn: Turn },
  dryRun: boolean,
): CommandResult {
  const { park } = sim.state;
  const f = frameOf(park);
  const t = park?.things.get(cmd.id);
  if (!park || !f || !t) return fail('Nothing to move');
  if (t.kind === 'gate') return fail('The gate stays by its road');
  if (cmd.u === t.u && cmd.v === t.v && cmd.turn === t.turn) return fail('It is already here');
  const to: ParkThing = { ...t, u: cmd.u, v: cmd.v, turn: cmd.turn };
  const at = toWorld(f, to.u, to.v);
  const no = whyNot(park, to, t.id);
  if (no) return fail(no, { at });
  const flat = levelled(sim, f, to);
  if (flat.why) return fail(flat.why, { at });
  const way = pathsWith(park, to);
  const cost = (flat.pad?.cost ?? 0) + way.laid.length * PARK.path;
  const say = { way: way.laid, joined: way.joined, cut: way.cut, earth: flat.pad?.cost ?? 0 };
  if (poor(sim, cost)) return fail('Not enough money', { at, info: say });
  if (dryRun) return ok(cost, { info: say });
  place(sim, f, to, way);
  if (way.laid.length) sim.spend(way.laid.length * PARK.path, 'construction');
  return ok(cost, { info: say });
}

/** What comes back for a thing: all of it while its first month lasts, half after. */
export const parkRefund = (t: ParkThing, tick: number): number =>
  Math.floor(t.born / TICKS_PER_MONTH) === Math.floor(tick / TICKS_PER_MONTH)
    ? t.cost
    : Math.round(t.cost * PARK.refund);

/** Taken away; with the gate goes the whole park. */
export function removeRide(sim: Sim, id: number, dryRun: boolean): CommandResult {
  const s = sim.state;
  const { park } = s;
  const t = park?.things.get(id);
  if (!park || !t) return fail('Nothing to take away');
  const all = t.kind === 'gate' ? [...park.things.values()] : [t];
  const refund = all.reduce((n, o) => n + parkRefund(o, s.tick), 0);
  const info = { refund, things: all.length - 1 };
  if (dryRun) return ok(-refund, { info });
  sim.earn(refund, 'refunds');
  if (t.kind === 'gate') {
    const box = parkBox(park, 40);
    delete s.park;
    sim.parkChanged();
    if (box) sim.net.revalidate(box);
  } else {
    park.things.delete(id);
    sim.parkChanged();
  }
  return ok(-refund, { info });
}

/** The price at the gate, whether it is open, and what it is called. */
export function setPark(
  sim: Sim,
  cmd: { price?: number; open?: boolean; name?: number },
  dryRun: boolean,
): CommandResult {
  const gate = gateOf(sim.state.park);
  if (!gate) return fail('There is no theme park here yet');
  if (dryRun) return ok(0);
  if (cmd.price !== undefined) gate.price = cmd.price;
  if (cmd.open !== undefined) gate.open = cmd.open;
  if (cmd.name !== undefined) gate.name = cmd.name;
  sim.parkChanged();
  parkHour(sim);
  return ok(0);
}

/** Another ring, other colours or another name for a coaster that stands; `rev` is the one it was changed from. */
export function setCoaster(
  sim: Sim,
  cmd: { id: number; rev: number } & CoasterWish,
  dryRun: boolean,
): CommandResult {
  const { park } = sim.state;
  const f = frameOf(park);
  const t = park?.things.get(cmd.id);
  if (!park || !f || t?.kind !== 'coaster') return fail('That is no coaster');
  if ((t.rev ?? 0) !== cmd.rev)
    return fail('Somebody has just changed this one: look at theirs, or build yours beside it');
  const to: ParkThing = { ...t, rev: cmd.rev + 1 };
  if (cmd.look) to.look = cmd.look;
  if (cmd.called) to.called = cmd.called;
  const bare = !cmd.ring && !cmd.ready;
  let cost = 0;
  if (!bare) {
    const made = dressed({ ...cmd, look: to.look, called: to.called });
    if (typeof made === 'string') return fail(made);
    Object.assign(to, made);
    cost = to.cost - parkRefund(t, sim.state.tick);
    const no = whyNot(park, to, t.id);
    if (no) return fail(no, { at: toWorld(f, t.u, t.v) });
    const flat = levelled(sim, f, to);
    if (flat.why) return fail(flat.why);
    const way = pathsWith(park, to);
    const more = (flat.pad?.cost ?? 0) + way.laid.length * PARK.path;
    if (poor(sim, cost + more)) return fail('Not enough money');
    const info = { fun: to.fun, score: to.score, way: way.laid, joined: way.joined };
    if (dryRun) return ok(cost + more, { info });
    to.born = sim.state.tick;
    place(sim, f, to, way);
    if (way.laid.length) sim.spend(way.laid.length * PARK.path, 'construction');
    if (cost > 0) sim.spend(cost, 'construction');
    else if (cost < 0) sim.earn(-cost, 'refunds');
    return ok(cost + more, { info });
  }
  if (dryRun) return ok(0);
  park.things.set(t.id, to);
  sim.parkChanged();
  return ok(cost);
}

// ---------------------------------------------------------------- the hour, and what others ask

export interface ParkLook {
  gate: ParkThing;
  /** Its gate is on a road people can reach it by, on ground that is safe. */
  reached: boolean;
  /** What guests can get to, and what they can't. */
  open: ParkThing[];
  lone: ParkThing[];
}

export function parkLook(sim: Sim): ParkLook | null {
  const { park } = sim.state;
  const gate = gateOf(park);
  if (!park || !gate) return null;
  const f = gate.at!;
  const road = gateRoad(sim, f);
  const paths = reachedPaths(park);
  const open: ParkThing[] = [];
  const lone: ParkThing[] = [];
  for (const t of [...park.things.values()].sort((a, b) => a.id - b.id))
    if (t.kind !== 'gate') (infoOf(t)?.what === 'bit' || isJoined(t, paths) ? open : lone).push(t);
  const safe = !sim.state.fallout || !falloutRefusal(sim, f.x, f.z);
  return { gate, reached: !!road?.reaches && safe, open, lone };
}

/** Every game hour in a city with a theme park. */
export function parkHour(sim: Sim): void {
  const { park } = sim.state;
  const look = parkLook(sim);
  if (!park || !look) return;
  const { gate, open } = look;
  const shut = !gate.open || !look.reached;
  const came = shut
    ? { guests: 0, tickets: 0, stalls: 0 }
    : comers(open, {
        price: gate.price ?? 0,
        population: sim.state.totals.population,
        sky: skyShare(sim.state.weather),
        care: sim.fundingEff('parks'),
      });
  park.now = { ...came, open: shut ? 0 : open.length, fun: funOf(open) };
  if (park.opened === undefined && came.guests > 0) {
    park.opened = sim.state.tick;
    sim.events.push({
      kind: 'parkOpened',
      id: gate.id,
      info: { x: Math.round(gate.at!.x), z: Math.round(gate.at!.z) },
    });
  }
}

/** Those of its guests from out of town (`specialisationsHour`). */
export const parkVisitors = (sim: Sim): number => (sim.state.park?.now.guests ?? 0) * PARK.tourists;

/** What they pay a month, at the gate and at the stalls (`monthlyRates`). */
export const parkTakings = (sim: Sim): number => {
  const n = sim.state.park?.now;
  return n ? n.tickets + n.stalls : 0;
};

/** What it costs a month before the parks' funding and the city's size come into it. */
export function parkUpkeep(s: SimState): number {
  const { park } = s;
  if (!park) return 0;
  let n: number = PARK.upkeep;
  for (const v of park.land) if (v) n += PARK.squareUpkeep;
  for (const t of park.things.values())
    n += t.kind === 'gate' ? 0 : t.kind === 'coaster' ? (t.upkeep ?? 0) : infoOf(t)!.upkeep;
  return n * (gateOf(park)?.open === false ? PARK.shut : 1);
}

/** The lift to a home's mood from a park near it (`happinessFactors`), or 0. */
export function parkMood(sim: Sim, b: Pick<Building, 'x' | 'z'>): number {
  const { park } = sim.state;
  const f = frameOf(park);
  if (!park || !f || !park.now.guests) return 0;
  const { reach, most, fun } = PARK.mood;
  const near = 1 - DMath.hypot(b.x - f.x, b.z - f.z) / reach;
  return near > 0 ? most * Math.min(1, near * 1.5) * Math.min(1, park.now.fun / fun) : 0;
}

/** Is a spot in the park, or this near it? Whatever wants to be built there asks. */
export const parkHere = (sim: Sim, x: number, z: number, by = 0): boolean =>
  !!sim.state.park && inPark(sim.state.park, x, z, by);
export const PARK_THERE = 'The theme park is there';

/** Everything in it stands on the ground again after that has moved: by an undo of what levelled it. */
export function parkSettles(sim: Sim): void {
  const { park } = sim.state;
  const f = frameOf(park);
  if (!park || !f) return;
  let moved = false;
  for (const t of park.things.values()) {
    const at = toWorld(f, t.u, t.v);
    const y = sim.terrain.heightAt(at.x, at.z);
    // (A coaster and its field stay as they are unless the ground is quite another.)
    if (Math.abs(y - t.y) < 0.5) continue;
    t.y = y;
    moved = true;
  }
  if (moved) sim.parkChanged();
}

// ---------------------------------------------------------------- for the page

export interface ParkReport {
  /** Why nobody comes, if nobody does. */
  why: 'shut' | 'road' | 'rides' | null;
  now: ParkNow;
  /** Guests on a fine day at this price, and what the weather lets out of them. */
  fine: number;
  sky: number;
  worth: number;
  /** What the parks' funding does for it, and what it costs a month as things are. */
  care: number;
  upkeep: number;
  population: number;
  tourists: number;
  things: { id: number; joined: boolean; minutes: number; refund: number }[];
  /** Months since its first guests, or null. */
  months: number | null;
}

export function parkReport(sim: Sim): ParkReport | null {
  const look = parkLook(sim);
  const { park } = sim.state;
  if (!look || !park) return null;
  const { gate, open, lone } = look;
  const care = sim.fundingEff('parks');
  const { population } = sim.state.totals;
  const sky = skyShare(sim.state.weather);
  const fine = comers(open, { price: gate.price ?? 0, population, sky: 1, care }).guests;
  return {
    why: !gate.open ? 'shut' : !look.reached ? 'road' : !open.some((t) => takesOf(t) > 0) ? 'rides' : null,
    now: { ...park.now },
    fine,
    sky,
    worth: Math.round(worthOf(funOf(open))),
    care,
    upkeep: Math.round(
      parkUpkeep(sim.state) * (fundingPct(sim.state.economy, 'parks') / 100) * sim.upkeepScale(),
    ),
    population,
    tourists: Math.round(parkVisitors(sim)),
    things: [...open, ...lone].map((t) => ({
      id: t.id,
      joined: open.includes(t),
      minutes: open.includes(t) ? queueAt(t, open, park.now.guests) : 0,
      refund: parkRefund(t, sim.state.tick),
    })),
    months: park.opened === undefined ? null : Math.floor((sim.state.tick - park.opened) / TICKS_PER_MONTH),
  };
}

// ---------------------------------------------------------------- saved, and from strangers

const int = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
export const isCalled = (v: unknown): v is [number, number] =>
  Array.isArray(v) &&
  v.length === 2 &&
  int(v[0], 0, COASTER_FIRST.length - 1) &&
  int(v[1], 0, COASTER_LAST.length - 1);
export const isLook = (v: unknown): v is CoasterLookId =>
  (COASTER_LOOK_IDS as readonly unknown[]).includes(v);

/** A thing as a save has it, brought into range; null when it is none. */
function readThing(v: unknown): ParkThing | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as ParkThing;
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!int(o.id, 1, 1e9) || !num(o.y) || Math.abs(o.y) > 1000 || !int(o.turn, 0, 3)) return null;
  if (!int(o.u, -256, 256) || !int(o.v, 0, 512) || !num(o.cost) || o.cost < 0 || !int(o.born, 0, 1e9))
    return null;
  const base = { id: o.id, u: o.u, v: o.v, turn: o.turn, y: o.y, born: o.born };
  if (o.kind === 'gate') {
    const at = o.at;
    if (!at || ![at.x, at.z, at.angle].every(num)) return null;
    if (at.x < 0 || at.z < 0 || at.x > MAP_SIZE || at.z > MAP_SIZE) return null;
    return {
      ...base,
      kind: 'gate',
      cost: PARK.cost,
      at: { x: at.x, z: at.z, angle: at.angle },
      price: int(o.price, PARK.price.least, PARK.price.most) ? o.price : PARK.price.first,
      open: o.open !== false,
      name: int(o.name, 0, PARK_NAMES.length - 1) ? o.name : 0,
    };
  }
  if (o.kind === 'coaster') {
    const ring = readRing(o.ring);
    if (!ring || coasterOf(ring).say) return null;
    const least = siteOfRing(ring);
    return {
      ...base,
      kind: 'coaster',
      ring,
      look: isLook(o.look) ? o.look : 'noodle',
      called: isCalled(o.called) ? o.called : [0, 0],
      rev: int(o.rev, 0, 1e9) ? o.rev : 0,
      w: int(o.w, 8, 512) ? o.w : least.w,
      d: int(o.d, 8, 512) ? o.d : least.d,
      ...billOf(ring),
    };
  }
  const info = PARK_THING.get(o.kind);
  return info ? { ...base, kind: info.id, cost: info.cost } : null;
}

/** A save's own park, or nothing if it isn't one (`repairState`). */
export function repairPark(v: unknown): ParkState | undefined {
  const o = v as ParkState | null;
  if (!o || typeof o !== 'object' || !(o.things instanceof Map)) return undefined;
  if (!(o.land instanceof Uint8Array && o.land.length === LAND_SIZE)) return undefined;
  if (!(o.paths instanceof Uint8Array && o.paths.length === FINE_SIZE)) return undefined;
  const park = emptyPark();
  for (let k = 0; k < LAND_SIZE; k++) park.land[k] = o.land[k] ? 1 : 0;
  for (let k = 0; k < FINE_SIZE; k++) park.paths[k] = o.paths[k] && park.land[landOf(k)] ? 1 : 0;
  let gates = 0;
  let coasters = 0;
  for (const [id, raw] of o.things) {
    const t = readThing(raw);
    if (!t || t.id !== id || park.things.size > PARK.things) continue;
    if (t.kind === 'gate' && gates++) continue;
    if (t.kind === 'coaster' && coasters++ >= PARK.coasters) continue;
    park.things.set(id, t);
  }
  if (!gates) return undefined;
  const n = o.now;
  if (n && [n.guests, n.tickets, n.stalls, n.open].every((x) => int(x, 0, 1e9)) && Number.isFinite(n.fun))
    park.now = { guests: n.guests, tickets: n.tickets, stalls: n.stalls, open: n.open, fun: n.fun };
  if (int(o.opened, 0, 1e9)) park.opened = o.opened;
  return park;
}

/** Squares a command names, from anybody: whole numbers in the window, each once, or null. */
export function readSquares(v: unknown, size: number, most: number): number[] | null {
  if (!Array.isArray(v) || !v.length || v.length > most || !v.every((k) => int(k, 0, size - 1))) return null;
  return [...new Set(v as number[])].sort((a, b) => a - b);
}

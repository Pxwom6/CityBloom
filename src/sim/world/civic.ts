import { parkUnder } from '../park/plan';
import { PARK_THERE, parkHere } from '../systems/themePark';
import { atomKeeps } from '../systems/atom';
import { baseKeepsSuper } from '../systems/war';
import { lifeForbids, scenarioForbids } from '../systems/scenario';
import {
  placementPrice,
  projectBlocked,
  stageClock,
  warProject,
  type ProjectBuild,
} from '../systems/projects';
import { MODULE } from '../../data/modules';
import { CIVIC, MOVE, SPECIALISATION, UTILITIES, type CivicDef } from '../../data/civic';
import { GRADING, ROAD_RULES, ROAD_TYPES, isRail, roadHalfWidth } from '../../data/roads';
import { DIG } from '../../data/dig';
import { MAP_SIZE, SHORE_HEIGHT, GRID_CELL, GRID_RES } from '../../data/world';
import { fail, ok, type CommandResult } from '../commands';
import { pointRectDistance, rectsOverlap, type ORect, type Vec2 } from '../geom';
import type { Sim } from '../sim';
import { clearTreesUnder, footprint as zonedFootprint } from './buildings';
import { sendHome } from '../systems/vehicles';
import { planPad, reshapeGround, seatHeight, settledHeight, type EarthPlan } from './earthworks';
import { keyBlock, keyIdx } from './network';
import { ringOuter } from './roundabout';
import { JUNCTION, RAIL } from '../../data/balance';
import { defOn, type LandKind } from '../../data/lands';
import { FERRY } from '../../data/waterLife';
import { DMath, formatInt } from '../dmath';
import { standsDown } from '../systems/diplomacy';
import { civicLock } from '../systems/research';
import { falloutRefusal } from '../systems/fallout';
import { pierWouldJoin } from '../systems/ferries';
import { pumpWouldGive } from '../systems/utilities';
import { ZOO } from '../../data/zoo';
import { isZoo, joinedPieces, touches } from './zooPlan';
import { digLock, newDig, type Dig } from '../systems/dig';
import { homeForbids, homeIn, newHome, type Home } from '../systems/home';
import { needsRoad } from '../systems/highStreet';

/** A player-placed civic building (utility, service, park, landmark). */
export interface Civic {
  id: number;
  def: string;
  x: number;
  z: number;
  y: number;
  /** Road tangent angle; the front faces the road (same convention as zoned buildings). */
  angle: number;
  side: 1 | -1;
  access: { seg: number; s: number } | null;
  /** Garbage stored (landfill) and processed today (recycling, incinerator). */
  stored: number;
  processedToday: number;
  /** Garbage processed during the previous day (drives incinerator power). */
  lastDay: number;
  /** Vehicles currently out. */
  out: number;
  cost: number;
  born: number;
  variant: number;
  /** Hours until disaster damage is repaired (offline until then), and under flood water now. */
  damage: number;
  /** Knocked out in a battle (M35): a wreck until repaired. Absent otherwise. */
  wrecked?: true;
  /**
   * A power plant a raid hit: part of it still runs while the rest is repaired (`WAR_DAMAGE.plantOutput`),
   * so that one raid doesn't black out a town. Damage of any other kind closes it, and clears this.
   */
  limping?: true;
  flooded: boolean;
  /** Add-on modules installed (M10); a repeatable one appears once per copy. */
  modules: string[];
  /** Garbage facilities: what their trucks brought back today and the day before (playtest fixes). */
  collection?: { today: CollectionDay; last: CollectionDay };
  /** Big projects (M17): the construction in hand; absent once finished (and for everything else). */
  build?: ProjectBuild;
  /**
   * Military buildings (M34): the share of their posts filled at the last matching round, and of
   * their power need served at the last utilities pass. Absent on every other building.
   */
  staff?: number;
  powered?: number;
  /**
   * A player's own model for it (M46): the model's hash (16 hex digits). The sim never sees the model:
   * the building is the same building whatever it looks like. Absent: the game's own look.
   */
  look?: string;
  /**
   * The star of an enclosure at the zoo (`ZOO_NAMES`), once a player has chosen another name for it than the one
   * it came with. Absent on every other building.
   */
  star?: string;
  /** Something under the hill (docs/plans/the-dig.md): how far the pit is dug, and what is in it. Absent on every other. */
  dig?: Dig;
  /** The mayor's house (docs/plans/mayors-house.md): what is done to it and what is in it. Absent on every other. */
  home?: Home;
}

/** A day of garbage collection at one facility: units unloaded, rounds finished, their minutes and stops. */
export interface CollectionDay {
  units: number;
  rounds: number;
  ticks: number;
  stops: number;
}

/** Garbage trucks a facility has with its extra trucks (before funding). */
export function civicTrucks(c: Civic): number {
  return (civicDef(c).garbage?.trucks ?? 0) + c.modules.reduce((a, m) => a + (MODULE.get(m)?.trucks ?? 0), 0);
}

/** Vehicles, seats or beds, and buses a building has with its modules (before funding). */
export function civicVehicles(c: Civic): number {
  return (
    (civicDef(c).service?.vehicles ?? 0) + c.modules.reduce((a, m) => a + (MODULE.get(m)?.vehicles ?? 0), 0)
  );
}
export function civicCapacity(c: Civic): number {
  return (
    (civicDef(c).service?.capacity ?? 0) + c.modules.reduce((a, m) => a + (MODULE.get(m)?.capacity ?? 0), 0)
  );
}
export function civicBuses(c: Civic): number {
  return (civicDef(c).transit?.buses ?? 0) + c.modules.reduce((a, m) => a + (MODULE.get(m)?.buses ?? 0), 0);
}
/** Monthly upkeep at 100 % funding, modules included. */
export function civicUpkeep(c: Civic): number {
  // A project costs its stages while it's built, and upkeep only once it opens.
  if (c.build) return 0;
  return civicDef(c).upkeep + c.modules.reduce((a, m) => a + (MODULE.get(m)?.upkeep ?? 0), 0);
}

/** Add a module to a civic building. */
export function addModule(sim: Sim, civicId: number, moduleId: string, dryRun: boolean): CommandResult {
  const c = sim.state.civics.get(civicId);
  const m = MODULE.get(moduleId);
  if (!c || !m) return { ok: false, reason: 'Nothing to add that to' };
  if (!m.for.includes(c.def)) return { ok: false, reason: "That module doesn't fit this building" };
  const have = c.modules.filter((x) => x === m.id).length;
  if (have >= (m.max ?? 1)) return { ok: false, reason: m.max ? `Already has ${m.max}` : 'Already added' };
  if (!sim.isUnlocked(m.unlockPopulation))
    return { ok: false, reason: `Unlocks at ${formatInt(m.unlockPopulation)} residents` };
  if (!sim.state.options.sandbox && sim.state.treasury < m.cost)
    return { ok: false, reason: 'Not enough money' };
  if (dryRun) return { ok: true, cost: m.cost };
  sim.spend(m.cost, 'construction');
  c.modules = [...c.modules, m.id];
  c.cost += m.cost;
  sim.civicStatusChanged(c.id);
  return { ok: true, cost: m.cost };
}

/** Mean richness (0–1) of an ore or oil deposit under a footprint. */
export function resourceRichness(sim: Sim, kind: 'ore' | 'oil', r: ORect): number {
  const raster = kind === 'ore' ? sim.terrain.ore : sim.terrain.oil;
  const c = DMath.cos(r.angle);
  const s = DMath.sin(r.angle);
  let sum = 0;
  let n = 0;
  for (let u = -1; u <= 1; u += 0.5)
    for (let v = -1; v <= 1; v += 0.5) {
      const x = r.x + u * r.hw * c - v * r.hd * s;
      const z = r.z + u * r.hw * s + v * r.hd * c;
      const i = Math.min(GRID_RES - 1, Math.max(0, Math.floor(x / GRID_CELL)));
      const j = Math.min(GRID_RES - 1, Math.max(0, Math.floor(z / GRID_CELL)));
      sum += raster[j * GRID_RES + i]! / 255;
      n++;
    }
  return sum / n;
}

/** A civic building works unless it's damaged or flooded. */
export function civicOnline(c: Civic): boolean {
  return c.damage <= 0 && !c.flooded && !c.build;
}

export function civicDef(c: Civic): CivicDef {
  return CIVIC.get(c.def)!;
}

export function civicRect(c: { x: number; z: number; angle: number; def: string }, shrink = 0): ORect {
  const d = CIVIC.get(c.def)!;
  return { x: c.x, z: c.z, hw: d.w / 2 - shrink, hd: d.d / 2 - shrink, angle: c.angle };
}

/** Unit vector from the road towards the back of the lot. */
export function awayDir(angle: number, side: 1 | -1): Vec2 {
  // Left normal of the tangent (cos a, sin a) is (sin a, −cos a); `side` picks the road side.
  return { x: DMath.sin(angle) * side, z: -DMath.cos(angle) * side };
}

/** Middle of the front edge (the side facing the road). */
export function frontPoint(c: { x: number; z: number; angle: number; side: 1 | -1; def: string }): Vec2 {
  const d = CIVIC.get(c.def)!;
  const a = awayDir(c.angle, c.side);
  return { x: c.x - a.x * (d.d / 2), z: c.z - a.z * (d.d / 2) };
}

/**
 * The railway along the back of a building (a rail freight terminal's siding, M20), if one runs
 * within RAIL.sidingReach of it.
 */
export function railSiding(
  sim: Sim,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
): { seg: number; s: number; x: number; z: number } | null {
  const d = CIVIC.get(c.def);
  if (!d) return null;
  const away = awayDir(c.angle, c.side);
  const back = { x: c.x + away.x * (d.d / 2), z: c.z + away.z * (d.d / 2) };
  const hit = sim.net.nearestSegment(back, RAIL.sidingReach + 12, (id) => isRail(sim.net.segment(id).type));
  if (!hit || hit.d > RAIL.sidingReach + sim.net.halfWidth(hit.seg)) return null;
  return { seg: hit.seg, s: hit.s, x: hit.x, z: hit.z };
}

/** A building's name inside a sentence: lower case, but an abbreviation keeps its capitals ("military HQ"). */
export function lowerName(name: string): string {
  return name
    .split(' ')
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()))
    .join(' ');
}

/** Water deep enough for ships (m below the shore). */
export const BERTH_DEPTH = -6;

/**
 * A seaport's berth (M23): the nearest deep water within 60 m of its back edge, sampled across its
 * width, or null. Ships dock there.
 */
export function berth(
  sim: Sim,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
  search: Search = SEAPORT_BERTH,
): { x: number; z: number } | null {
  return berthOn((x, z) => sim.terrain.heightAt(x, z), c, search);
}

type Search = { from: number; to: number; step: number; depth: number; across?: readonly number[] };

/** The same over any ground, for the page, whose ships must lie where the sim says there is water for them. */
export function berthOn(
  heightAt: (x: number, z: number) => number,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
  search: Search = SEAPORT_BERTH,
): { x: number; z: number } | null {
  const d = CIVIC.get(c.def);
  if (!d) return null;
  const away = awayDir(c.angle, c.side);
  const along = { x: DMath.cos(c.angle), z: DMath.sin(c.angle) };
  for (let dist = search.from; dist <= search.to; dist += search.step)
    for (const u of search.across ?? [0, -0.35, 0.35]) {
      const x = c.x + away.x * (d.d / 2 + dist) + along.x * d.w * u;
      const z = c.z + away.z * (d.d / 2 + dist) + along.z * d.w * u;
      if (heightAt(x, z) <= search.depth) return { x, z };
    }
  return null;
}

/** Has a building on a bank (`CivicDef.bank`) the water right behind it? */
export const backsOnWater = (
  heightAt: (x: number, z: number) => number,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
): boolean => !!berthOn(heightAt, c, WATERFRONT.bank);

/**
 * Has a leisure pier water where it needs it? A fishing pier's deck ends 12 m past its back edge, and a marina's two
 * jetties run out from either side of its own; asked only for deep water somewhere off its back, one in twenty-five
 * fishing piers stood out over a meadow, and marinas had one jetty in a field.
 */
function wetWhereItMatters(
  heightAt: (x: number, z: number) => number,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
  kind: 'marina' | 'fishingpier',
): boolean {
  const { pier } = WATERFRONT;
  if (kind === 'fishingpier') return !!berthOn(heightAt, c, { ...pier, to: 12, across: [0] });
  return [-0.28, 0.28].every((u) => berthOn(heightAt, c, { ...pier, across: [u] }));
}

/** Has a pier, or works on a bank, the water behind it that it can't do without? */
export function hasItsWater(
  heightAt: (x: number, z: number) => number,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
): boolean {
  const def = CIVIC.get(c.def)!;
  if (def.bank) return backsOnWater(heightAt, c);
  return (
    !!berthOn(heightAt, c, WATERFRONT.pier) &&
    (!def.leisure || wetWhereItMatters(heightAt, c, def.leisure.kind))
  );
}

/** Where a seaport's ships berth: deep water 10–60 m behind it (M23). */
const SEAPORT_BERTH = { from: 10, to: 60, step: 10, depth: BERTH_DEPTH };

/**
 * Waterfront military sites (M34): a naval yard's quay needs deep water right behind it (its
 * warships berth at the quay), a coastal gun its back at the water's edge.
 */
export const WATERFRONT = {
  deep: { from: 0, to: 24, step: 4, depth: BERTH_DEPTH },
  shore: { from: -2, to: 12, step: 2, depth: SHORE_HEIGHT - 0.5 },
  /** A ferry pier or a marina (City Life): water for a small boat at its far end. */
  pier: { from: 0, to: 24, step: 4, depth: FERRY.depth },
  /** Works on a bank: water, however shallow, at the middle of the back edge or a few steps off it. */
  bank: { from: -4, to: 12, step: 4, depth: SHORE_HEIGHT - 0.1, across: [0] },
};

/** Does the water run on from a berth, straight for 400 m or off the map? (A pool in the desert is deep, and 150 m across.) */
function openWater(sim: Sim, at: Vec2): boolean {
  const off = (v: number) => v < 0 || v > MAP_SIZE;
  for (let k = 0; k < 16; k++) {
    const [c, s] = [DMath.cos((k * Math.PI) / 8), DMath.sin((k * Math.PI) / 8)];
    for (let d = 20; ; d += 20) {
      const [x, z] = [at.x + c * d, at.z + s * d];
      if (d > 400 || off(x) || off(z)) return true;
      if (sim.terrain.heightAt(x, z) > BERTH_DEPTH / 2) break;
    }
  }
  return false;
}

/** On Lakelands, River Valley and Highlands: looking for a deeper lake there would never end. */
const NO_DEEP_WATER = 'No water on this map is deep enough for ships: they need the sea';

/** Why a harbour (or a coastal gun) can't stand where more of it than its quay would be in the water. */
const quayOnLand = (sim: Sim, def: CivicDef): string =>
  def.waterfront !== 'shore' && !sim.hasDeepWater()
    ? NO_DEEP_WATER
    : `Only its back edge goes in the water: lay its road about ${Math.round(def.d / 10) * 10} m back from the shore`;

/** Why a pier's back has no water for a boat (City Life), in plain words. */
function noBerth(sim: Sim, c: { x: number; z: number; angle: number; side: 1 | -1; def: string }): string {
  const { to, step } = WATERFRONT.pier;
  const wet = berth(sim, c, { from: 0, to, step, depth: SHORE_HEIGHT - 0.1 });
  if (wet) return 'Too shallow for a boat: try a shore with deep, dark water close by';
  return 'Too far from the water: run a road down to the shore and it goes on at the end';
}

/** How far from the middle of a road a building stands that was put beside the widest there is. */
const WIDEST_KERB =
  Math.max(...Object.values(ROAD_TYPES).map((t) => (t.access ? roadHalfWidth(t.id) : 0))) + 1;

/**
 * Nearest road the front edge touches (within its corridor plus a few metres). One that is `standing` keeps the road
 * it was built beside when that is narrowed: an avenue made a street drew its kerb 4 m in, just out of reach, and
 * every school, pump and power station along it was cut off without a word.
 */
export function findAccess(
  sim: Sim,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
  standing = false,
): { seg: number; s: number } | null {
  // (Nothing with engines or lorries of its own opens on the High Street. What stands there already keeps the road it has.)
  if (sim.state.highStreet && needsRoad(CIVIC.get(c.def)!)) {
    const at = roadAt(sim, c, standing, true);
    if (at || !standing) return at;
  }
  return roadAt(sim, c, standing, false);
}

function roadAt(
  sim: Sim,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
  standing: boolean,
  /** Never the High Street. */
  shy: boolean,
): { seg: number; s: number } | null {
  const f = frontPoint(c);
  // Stations face their railway (M20); everything else faces a road.
  const rail = CIVIC.get(c.def)?.track === 'rail';
  const faces = (id: number) =>
    rail
      ? isRail(sim.net.segment(id).type)
      : ROAD_TYPES[sim.net.segment(id).type].access && !(shy && sim.net.segment(id).high);
  // (Something under the hill may lie behind the houses, a path away: `digSpot`.)
  const path = CIVIC.get(c.def)?.dig ? DIG.path : 0;
  const reach = (id: number) => sim.net.halfWidth(id) + Math.max(4, path);
  const hit = sim.net.nearestSegment(f, Math.max(24, path + 12), faces);
  if (!hit) return null;
  if (hit.d <= reach(hit.seg)) return { seg: hit.seg, s: hit.s };
  // (Near a corner the closest middle line may be a narrow side street's, and the front on a boulevard's kerb.)
  const kerb = lifeForbids(sim)
    ? null
    : sim.net.nearestSegment(f, 24, (id) => faces(id) && sim.net.curve(id).project(f).d <= reach(id));
  if (kerb) return { seg: kerb.seg, s: kerb.s };
  return standing && !rail && hit.d <= WIDEST_KERB ? { seg: hit.seg, s: hit.s } : null;
}

/** How high the ground is where a pier meets its road (City Life), or null if no road there is on dry land. */
function pierRoad(
  sim: Sim,
  c: { x: number; z: number; angle: number; side: 1 | -1; def: string },
): number | null {
  const access = findAccess(sim, c);
  if (!access) return null;
  const p = sim.net.curve(access.seg).pointAt(access.s);
  const h = sim.terrain.heightAt(p.x, p.z);
  // (A bridge's ramp climbs away from the shore: beside one the pier stood up to 5 m under its own road.)
  if (sim.roadHeightAt(access.seg, access.s, p.x, p.z) > h + 1.5) return null;
  return h >= SHORE_HEIGHT ? h : null;
}

/**
 * The height a civic building stands at when the ground near it has moved. A pier on piles (or works on a bank) goes by its dry end, or by
 * its road where all of it is over the water: seated on the river bed, as anything else is on its ground, it went under
 * when a side street was built beside it.
 */
export function civicSeat(sim: Sim, c: Civic): number {
  const h = (x: number, z: number) => sim.terrain.heightAt(x, z);
  const def = civicDef(c);
  const dry = seatHeight(h, civicRect(c), true);
  if (def.waterfront !== 'pier' && !def.bank) return dry;
  return dry >= SHORE_HEIGHT ? dry : (pierRoad(sim, c) ?? c.y);
}

/** Is there water anywhere under a building (or, for one with a quay at its back, under its front half)? */
function wetWithin(sim: Sim, r: ORect, quay: number): boolean {
  const [c, s] = [DMath.cos(r.angle), DMath.sin(r.angle)];
  const steps = (half: number) => Math.max(1, Math.ceil(half / GRID_CELL));
  const [nu, nv] = [steps(r.hw), steps(r.hd)];
  for (let j = -nv; j <= nv; j++) {
    if (quay && j * quay >= 0) continue;
    for (let i = -nu; i <= nu; i++) {
      const [u, v] = [(i / nu) * r.hw, (j / nv) * r.hd];
      if (sim.terrain.heightAt(r.x + u * c - v * s, r.z + u * s + v * c) < SHORE_HEIGHT) return true;
    }
  }
  return false;
}

export interface PlacementCheck {
  ok: boolean;
  reason?: string;
  demolish: number[];
  access: { seg: number; s: number } | null;
  y: number;
  /** Earthworks for a level pad on uneven ground (M13), or null. */
  pad: EarthPlan | null;
}

export function checkPlacement(
  sim: Sim,
  defId: string,
  x: number,
  z: number,
  angle: number,
  side: 1 | -1,
  ignoreCivic = 0,
  /** What it costs here (a move's fee rather than the building's price). */
  price?: number,
): PlacementCheck {
  const def = CIVIC.get(defId);
  const res: PlacementCheck = { ok: false, demolish: [], access: null, y: 0, pad: null };
  if (!def) return { ...res, reason: 'Unknown building' };
  // The regional rail link is laid with its track on the west edge (buildRailLink), and stays put.
  if (def.railLink) return { ...res, reason: 'The regional rail link goes on the west edge with its track' };
  // A scenario's limits (M18) come first: no spot would do.
  const forbidden = ignoreCivic ? null : scenarioForbids(sim, { civic: def.id, at: [{ x, z }] });
  if (forbidden) return { ...res, reason: forbidden };
  // Something under the hill: one a city, and its hall only over it.
  if (def.dig && !ignoreCivic) {
    const lock = digLock(sim, def.id);
    if (lock) return { ...res, reason: lock };
  }
  if (def.home && !ignoreCivic) {
    const no = homeForbids(sim) ?? (homeIn(sim.state) ? 'The mayor has a house already' : null);
    if (no) return { ...res, reason: no };
  }
  // Military buildings (M34) only where war is on: rival neighbours, or a region at war.
  if (def.military && !sim.state.war)
    return { ...res, reason: 'Military buildings need war on: found a city with rival neighbours' };
  if (![x, z, angle].every(Number.isFinite)) return { ...res, reason: 'Invalid position' };
  // Research (M37): the buildings it unlocks, superweapons the region's rules allow, the labs' limit.
  if (def.military && !ignoreCivic) {
    const lock = civicLock(sim, def.id);
    if (lock) return { ...res, reason: lock };
  }
  // A treaty's demilitarised zone (M36) keeps military buildings back from that border.
  if (def.military && standsDown(sim, x, z))
    return { ...res, reason: 'A treaty keeps military buildings out of the zone by that border' };
  const rect: ORect = { x, z, hw: def.w / 2, hd: def.d / 2, angle };
  const c = DMath.cos(angle);
  const s = DMath.sin(angle);
  const pts: (Vec2 & { v: number })[] = [{ x, z, v: 0 }];
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ] as const) {
    pts.push({ x: x + u * rect.hw * c - v * rect.hd * s, z: z + u * rect.hw * s + v * rect.hd * c, v });
  }
  // A seaport's quay (M23) stands out over the water on piles: its back edge may be in the sea, and
  // it's built up over a sloping shore.
  // A naval yard's quay and a coastal gun's sea wall (M34) stand in the water the same way.
  const quay = def.seaport || def.waterfront ? -side : 0;
  // City Life's piers stand on piles all the way out: only the road they start from must be on the shore.
  const pier = def.waterfront === 'pier';
  // So do works on a bank, as far as they need to.
  const bank = !!def.bank && !lifeForbids(sim);
  const from = pier || bank ? pierRoad(sim, { x, z, angle, side, def: defId }) : null;
  if (pier && from === null)
    return { ...res, reason: 'Must start from a road on the shore: run one down to the water' };
  if (bank && from === null) return { ...res, reason: 'Must face a road on the shore' };
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    if (p.x < 4 || p.z < 4 || p.x > MAP_SIZE - 4 || p.z > MAP_SIZE - 4)
      return { ...res, reason: 'Outside the city limits' };
    const h = sim.terrain.heightAt(p.x, p.z);
    if (quay && p.v === quay) continue;
    if ((pier || bank) && h < SHORE_HEIGHT) continue;
    if (h < SHORE_HEIGHT) return { ...res, reason: quay ? quayOnLand(sim, def) : "Can't build on water" };
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  // (Nine points of an airport are 150 m apart, and a river ran through between them. A quay's half may be wet.)
  if (!pier && !bank && !lifeForbids(sim) && wetWithin(sim, rect, quay))
    return { ...res, reason: "Can't build on water" };
  // (All of it over the water: it stands as high as the road it starts from.)
  if (from !== null && lo > hi) lo = hi = from;
  if (hi - lo > GRADING.padMax * (def.seaport || def.waterfront ? 2 : 1))
    return { ...res, reason: 'Ground is too steep' };
  // Ground that fallout has closed (M40): the worst point of the footprint decides.
  const closed = sim.state.fallout
    ? falloutRefusal(
        sim,
        x,
        z,
        pts.map((p): [number, number] => [p.x, p.z]),
      )
    : null;
  if (closed) return { ...res, reason: closed };
  res.y = hi;
  if (def.nearWater !== undefined && !bank) {
    const i = Math.min(GRID_RES - 1, Math.max(0, Math.floor(x / GRID_CELL)));
    const j = Math.min(GRID_RES - 1, Math.max(0, Math.floor(z / GRID_CELL)));
    const wd = sim.waterDist()[j * GRID_RES + i]!;
    if (wd > def.nearWater + Math.max(def.w, def.d) / 2)
      return { ...res, reason: 'Must be next to a river, lake or the sea' };
  }
  if (def.unique)
    for (const o of sim.state.civics.values())
      if (o.def === def.id && o.id !== ignoreCivic)
        return {
          ...res,
          reason: `The city already has ${/^[aeiou]/i.test(def.name) ? 'an' : 'a'} ${def.name.toLowerCase()}`,
        };
  if (def.requires && ![...sim.state.civics.values()].some((o) => o.def === def.requires))
    return { ...res, reason: `Needs a ${lowerName(CIVIC.get(def.requires)?.name ?? def.requires)} first` };
  if (def.resource && resourceRichness(sim, def.resource.kind, rect) < SPECIALISATION.minRichness)
    return {
      ...res,
      reason: `Must stand on ${def.resource.kind === 'ore' ? 'an ore deposit' : 'an oil field'} (see the resources map)`,
    };
  // Roads crossing the footprint.
  const shrunk: ORect = { ...rect, hw: rect.hw - 0.5, hd: rect.hd - 0.5 };
  const rad = DMath.hypot(rect.hw, rect.hd);
  for (const sid of sim.net.segHash.queryPoint(x, z, rad + 16)) {
    const curve = sim.net.curve(sid);
    const hw = sim.net.halfWidth(sid);
    for (let i = 0; i < curve.xs.length; i++) {
      if (pointRectDistance({ x: curve.xs[i]!, z: curve.zs[i]! }, shrunk) < hw)
        return { ...res, reason: 'Overlaps a road' };
    }
  }
  // (The ring of a roundabout is a road too, but belongs to its junction. Buildings already on one stay there.)
  const ring = rad + ringOuter(JUNCTION.maxRadius);
  const rings = lifeForbids(sim)
    ? []
    : sim.net.nodesIn({ minX: x - ring, minZ: z - ring, maxX: x + ring, maxZ: z + ring });
  for (const n of rings)
    if (n.roundabout && pointRectDistance(n, shrunk) < ringOuter(n.roundabout))
      return { ...res, reason: 'Overlaps a road' };
  // Other civic buildings.
  for (const id of sim.civHash.queryPoint(x, z, rad + 80)) {
    if (id === ignoreCivic) continue;
    const other = sim.state.civics.get(id)!;
    if (rectsOverlap(shrunk, civicRect(other))) return { ...res, reason: 'Overlaps another building' };
  }
  if (sim.state.park && parkUnder(sim.state.park, shrunk)) return { ...res, reason: PARK_THERE };
  res.access = findAccess(sim, { x, z, angle, side, def: defId });
  // A piece of a zoo joins on to the gate, or to a piece that does, and stands as high as that: it needs no road.
  const zoo =
    def.zoo && def.zoo.part !== 'gate' ? joinsZoo(sim, { def: defId, x, z, angle, side }, ignoreCivic) : null;
  if (zoo?.reason) return { ...res, reason: zoo.reason };
  if (!zoo && !res.access)
    return {
      ...res,
      reason:
        def.track === 'rail'
          ? 'Must face a railway'
          : roadAt(sim, { x, z, angle, side, def: defId }, false, false)
            ? 'Nobody drives out onto the High Street: put it on another road'
            : 'Must face a road',
    };
  // Trains call at its platform, or its siding: not at the foot of a viaduct, far below them.
  const track =
    def.track === 'rail'
      ? res.access
      : def.railFreight
        ? railSiding(sim, { x, z, angle, side, def: defId })
        : null;
  if (track && !lifeForbids(sim)) {
    const p = sim.net.curve(track.seg).pointAt(track.s);
    if (sim.roadHeightAt(track.seg, track.s, p.x, p.z) > res.y + 3)
      return {
        ...res,
        reason: 'The railway is up on a viaduct here: build where the track is on the ground',
      };
  }
  // A tram depot's trams leave along the tracked road it faces (M20).
  if (def.tram && !(res.access && sim.net.segment(res.access.seg).tram))
    return { ...res, reason: 'Must face a road with tram track' };
  // A rail freight terminal needs its railway along the back (M20).
  if (def.railFreight && !railSiding(sim, { x, z, angle, side, def: defId }))
    return {
      ...res,
      reason: `Needs a railway along its back (within ${RAIL.sidingReach} m) to load trains`,
    };
  // A seaport needs deep water along its back for the ships (M23).
  if (def.seaport && !berth(sim, { x, z, angle, side, def: defId }))
    return {
      ...res,
      reason: sim.hasDeepWater()
        ? 'Needs deep water along its back for the ships (the sea or a deep lake)'
        : NO_DEEP_WATER,
    };
  if (def.seaport && !lifeForbids(sim) && !openWater(sim, berth(sim, { x, z, angle, side, def: defId })!))
    return { ...res, reason: 'The water here is closed in: the ships need a way out to the sea' };
  // A naval yard's quay stands in deep water, and a coastal gun's back is at the water's edge (M34).
  if (def.waterfront === 'deep' && !berth(sim, { x, z, angle, side, def: defId }, WATERFRONT.deep))
    return {
      ...res,
      reason: sim.hasDeepWater()
        ? 'Needs deep water along its back for the warships (the sea or a deep lake)'
        : NO_DEEP_WATER,
    };
  if (def.waterfront === 'shore' && !berth(sim, { x, z, angle, side, def: defId }, WATERFRONT.shore))
    return { ...res, reason: 'Must stand on the shore with its back to the water' };
  if (def.waterfront === 'pier' && !berth(sim, { x, z, angle, side, def: defId }, WATERFRONT.pier))
    return { ...res, reason: noBerth(sim, { x, z, angle, side, def: defId }) };
  if (def.leisure?.kind === 'marina' || def.leisure?.kind === 'fishingpier')
    if (
      !wetWhereItMatters(
        (px, pz) => sim.terrain.heightAt(px, pz),
        { x, z, angle, side, def: defId },
        def.leisure.kind,
      )
    )
      return {
        ...res,
        reason:
          def.leisure.kind === 'marina'
            ? 'Needs water off both its sides for the jetties: try a straighter shore'
            : 'Its far end must stand over the water: try closer to the shore',
      };
  // A river pump's wheel and an outflow's pipe are at the back, and go in the water.
  if (bank && !backsOnWater((px, pz) => sim.terrain.heightAt(px, pz), { x, z, angle, side, def: defId }))
    return {
      ...res,
      reason:
        'Must have its back to a river, a lake or the sea: beside a road along the shore, or where a road ends at it',
    };
  // Zoned buildings in the way are demolished.
  for (const id of sim.bldHash.queryPoint(x, z, rad + 40)) {
    const b = sim.state.buildings.get(id)!;
    if (rectsOverlap(shrunk, zonedFootprint(b, 0.5))) res.demolish.push(id);
  }
  const opens = sim.defHere(def).unlockPopulation;
  if (!ignoreCivic && !sim.isUnlocked(opens))
    return { ...res, reason: `Unlocks at ${formatInt(opens)} residents` };
  if (def.project && !ignoreCivic) {
    const why = projectBlocked(sim, def);
    if (why) return { ...res, reason: why };
  }
  // The shared region's great work (M32): its host builds it once the region has paid for it.
  if (def.regionProject && !ignoreCivic) {
    const p = sim.state.region.project;
    if (!p) return { ...res, reason: 'Only a city in a shared region can host its great work' };
    if (!p.funded) return { ...res, reason: 'The region hasn’t paid for it yet' };
    if (!p.host) return { ...res, reason: 'Another city in the region hosts it' };
    if (p.built || [...sim.state.civics.values()].some((c) => civicDef(c).regionProject))
      return { ...res, reason: 'It stands already' };
  }
  // Uneven ground: level a pad at the height where the building meets its road (M13).
  // (A zoo's ground is always made level with the rest of it, a hand's breadth or a hillside.)
  if (zoo) res.y = zoo.y;
  if (zoo || hi - lo > GRADING.padFrom) {
    const away = awayDir(angle, side);
    const front = sim.terrain.heightAt(x - away.x * rect.hd, z - away.z * rect.hd);
    res.y = zoo?.y ?? Math.min(hi, Math.max(lo, front));
    const doomed = new Set(res.demolish);
    const keep = (px: number, pz: number): boolean => {
      const p = { x: px, z: pz };
      for (const id of sim.bldHash.queryPoint(px, pz, 3))
        if (!doomed.has(id) && pointRectDistance(p, zonedFootprint(sim.state.buildings.get(id)!)) < 2)
          return true;
      for (const id of sim.civHash.queryPoint(px, pz, 3))
        if (id !== ignoreCivic && pointRectDistance(p, civicRect(sim.state.civics.get(id)!)) < 2) return true;
      return parkHere(sim, px, pz, 2);
    };
    res.pad = planPad(sim.terrain, sim.net, rect, res.y, keep, !!lifeForbids(sim));
  }
  if (
    !sim.state.options.sandbox &&
    sim.state.treasury < (price ?? placementPrice(sim.defHere(def))) + (res.pad?.cost ?? 0)
  )
    return { ...res, reason: 'Not enough money' };
  res.ok = true;
  return res;
}

/**
 * What a piece of a zoo would join on to, and how high that stands; or why it can't go there. The zoo is one level
 * place, so that whoever walks about in it never meets a step.
 */
function joinsZoo(
  sim: Sim,
  piece: { def: string; x: number; z: number; angle: number; side: 1 | -1 },
  ignore: number,
): { y: number; reason?: string } {
  const pieces = [...sim.state.civics.values()].filter((c) => c.id !== ignore && isZoo(c.def));
  const joined = [...joinedPieces(pieces).values()];
  if (!joined.length) return { y: 0, reason: 'A zoo starts with its gate: build that first' };
  if (!joined.some((c) => touches(c, piece)))
    return { y: 0, reason: 'It goes right beside your zoo, square to it' };
  if (CIVIC.get(piece.def)?.zoo?.part === 'pen') {
    const pens = pieces.filter((c) => CIVIC.get(c.def)?.zoo?.part === 'pen').length;
    if (pens >= ZOO.most) return { y: 0, reason: `${ZOO.most} enclosures: that is as big as a zoo gets` };
  }
  return { y: joined[0]!.y };
}

/**
 * How many zoned buildings a civic building would clear on a site that will do, for its preview, as building it judges
 * them: any whose lot it stands on, not only those whose walls it would touch, and those whose lots are too steep once
 * the ground is levelled for it (tried on the lots for a moment, and put back, as a road's upgrade is).
 */
function clears(sim: Sim, site: Site, chk: PlacementCheck): number {
  const { net, terrain: t } = sim;
  const out = new Set(chk.demolish);
  const rect = civicRect(site, 0.3);
  const r = DMath.hypot(rect.hw, rect.hd);
  const box = { minX: site.x - r, minZ: site.z - r, maxX: site.x + r, maxZ: site.z + r };
  for (const k of net.cellHash.query(box)) {
    const bld = net.st.blocks.get(keyBlock(k))!.bld[keyIdx(k)];
    if (bld && !out.has(bld) && rectsOverlap(net.cellRect(keyBlock(k), keyIdx(k)), rect)) out.add(bld);
  }
  const pad = chk.pad;
  if (pad?.box) {
    const was = pad.idx.map((i) => t.heights[i]!);
    try {
      pad.idx.forEach((i, n) => (t.heights[i] = settledHeight(t.base[i]!, pad.to[n]!)));
      for (const id of net.revalidate(pad.box, true)) out.add(id);
    } finally {
      pad.idx.forEach((i, n) => (t.heights[i] = was[n]!));
    }
  }
  return out.size;
}

/**
 * A preview's facts, with what a pump would give there (its output follows the ground water), how many piers a
 * ferry pier's boats would reach, and what an oil well would earn (City Life).
 */
function withOutput<T extends object>(
  sim: Sim,
  site: Site,
  def: CivicDef,
  info: T,
  access: Civic['access'],
  /** The building being moved here, if one is: it doesn't count itself where it stands now. */
  moving?: number,
): T {
  const gives = pumpWouldGive(sim, def, site.x, site.z);
  if (def.ferry) return { ...info, ...pierWouldJoin(sim, site, access?.seg ?? null, moving) };
  // What a well or a mine would bring in a month: on the edge of a field it is hardly worth its upkeep, and the
  // first one a player of the desert built went there.
  const r = sim.land && sim.defHere(def).resource;
  if (r) {
    const eff = Math.min(1.25, sim.fundingEff('trade'));
    const rich = resourceRichness(sim, r.kind, {
      x: site.x,
      z: site.z,
      hw: def.w / 2,
      hd: def.d / 2,
      angle: site.angle,
    });
    return { ...info, sells: Math.round(r.perDay * rich * eff * r.price) };
  }
  if (!gives) return info;
  // (In the desert the old well is a small patch, and a first town's works go up beside it. On the other lands its one
  // road has the factories, the tanks and the pump on it: told here, nobody pays for a pump of dirty water.)
  const foul = sim.groundPollutionAt(site.x, site.z) > UTILITIES.pollutedPumpThreshold;
  return { ...info, gives, ...(foul ? { foul } : {}) };
}
type Site = { x: number; z: number; angle: number; side: 1 | -1; def: string };

export function placeCivic(
  sim: Sim,
  defId: string,
  x: number,
  z: number,
  angle: number,
  side: 1 | -1,
  dryRun: boolean,
): CommandResult {
  const chk = checkPlacement(sim, defId, x, z, angle, side);
  const def = CIVIC.get(defId);
  const earth = chk.pad ? { volume: chk.pad.volume, cost: chk.pad.cost } : null;
  const info = { demolish: chk.demolish.length, access: !!chk.access, earth };
  if (!chk.ok || !def) return fail(chk.reason ?? 'Invalid placement', { at: { x, z }, info });
  const price = placementPrice(sim.defHere(def));
  const total = price + (earth?.cost ?? 0);
  if (dryRun) {
    const site = { x, z, angle, side, def: defId };
    info.demolish = clears(sim, site, chk);
    // (How high it will stand: a shared city's page puts it up before the answer comes.)
    return ok(total, { info: { ...withOutput(sim, site, def, info, chk.access), y: chk.y } });
  }
  const s = sim.state;
  const civ: Civic = {
    id: s.nextId++,
    def: defId,
    x,
    z,
    y: chk.y,
    angle,
    side,
    access: chk.access,
    stored: 0,
    processedToday: 0,
    lastDay: 0,
    out: 0,
    cost: price,
    born: s.tick,
    variant: sim.rng.world.int(1 << 16),
    damage: 0,
    flooded: false,
    modules: [],
  };
  // A big project starts on its first stage (M17); a war project's on the war clock too (M37).
  if (def.project)
    civ.build = {
      stage: 0,
      months: 0,
      waiting: false,
      ...(warProject(def) && s.war ? { clock: stageClock(sim) } : {}),
    };
  if (def.dig) civ.dig = newDig(sim);
  if (def.home) civ.home = newHome();
  for (const id of chk.demolish) sim.removeBuilding(id);
  sim.addCivic(civ);
  sim.spend(price, def.project || def.dig ? 'projects' : 'construction');
  if (earth?.cost) sim.spend(earth.cost, 'construction');
  if (chk.pad?.idx.length) {
    reshapeGround(sim, chk.pad.idx, chk.pad.to);
    sim.net.revalidate(chk.pad.box!);
  }
  clearTreesUnder(sim, civicRect(civ, 0));
  return ok(total, { created: [civ.id], info });
}

/**
 * What moving a civic building costs, before any earthworks for its new site (M14): a tenth of its
 * price. A big project has no price of its own: it is all its stages together.
 */
export function moveFee(defId: string, land?: LandKind): number {
  const def = defOn(land, CIVIC.get(defId)!);
  const price = def.cost + (def.project?.stages.reduce((a, s) => a + s.cost, 0) ?? 0);
  return Math.max(MOVE.minFee, Math.round(price * MOVE.share));
}

/**
 * Pick up a civic building and put it down elsewhere (M14): it keeps its add-ons, stock and
 * everything else, and faces its new road. The same placement rules apply as for a new one.
 */
export function moveCivic(
  sim: Sim,
  id: number,
  x: number,
  z: number,
  angle: number,
  side: 1 | -1,
  dryRun: boolean,
): CommandResult {
  const c = sim.state.civics.get(id);
  if (!c) return fail('Nothing to move');
  if (DMath.hypot(x - c.x, z - c.z) < 1 && Math.abs(angle - c.angle) < 1e-3 && side === c.side)
    return fail('It is already here');
  if (civicDef(c).dig === 'pit') return fail('You can’t move a hole. We tried');
  // The gate would leave its zoo behind.
  if (
    civicDef(c).zoo?.part === 'gate' &&
    joinedPieces([...sim.state.civics.values()].filter((o) => isZoo(o.def))).size > 1
  )
    return fail('The gate stays with its zoo: move or bulldoze the enclosures first');
  const fee = moveFee(c.def, sim.land);
  const chk = checkPlacement(sim, c.def, x, z, angle, side, id, fee);
  const earth = chk.pad ? { volume: chk.pad.volume, cost: chk.pad.cost } : null;
  const info = { demolish: chk.demolish.length, access: !!chk.access, earth, fee };
  if (!chk.ok) return fail(chk.reason ?? 'Invalid placement', { at: { x, z }, info });
  const total = fee + (earth?.cost ?? 0);
  if (dryRun) {
    const site = { x, z, angle, side, def: c.def };
    info.demolish = clears(sim, site, chk);
    return ok(total, { info: withOutput(sim, site, civicDef(c), info, chk.access, id) });
  }
  for (const bid of chk.demolish) sim.removeBuilding(bid);
  sim.relocateCivic(c, { x, z, angle, side, y: chk.y, access: chk.access });
  // Vehicles on their way back head for the new site; those still out find it when they turn home.
  for (const v of [...sim.state.vehicles.values()]) if (v.home === id && v.phase === 'back') sendHome(sim, v);
  sim.spend(total, 'construction');
  if (chk.pad?.idx.length) {
    reshapeGround(sim, chk.pad.idx, chk.pad.to);
    sim.net.revalidate(chk.pad.box!);
  }
  clearTreesUnder(sim, civicRect(c, 0));
  return ok(total, { info });
}

/**
 * What bulldozing a civic building pays back: a share of what it cost, the road rules' unless the
 * building says otherwise (M40: the atom bomb's two buildings pay nothing). The one place the share
 * is chosen, so the bulldozer, its preview and the inspector's button and confirmation all agree.
 */
export function civicRefund(c: Civic, refundShare?: number): number {
  return Math.round(c.cost * (refundShare ?? civicDef(c).refundShare ?? ROAD_RULES.bulldozeRefund));
}

export function bulldozeCivic(sim: Sim, id: number, dryRun: boolean, refundShare?: number): CommandResult {
  const c = sim.state.civics.get(id);
  if (!c) return fail('Nothing to bulldoze');
  if (civicDef(c).railLink) return fail('The regional rail link stays: it belongs to the regional railway');
  // A base keeping a superweapon (M37): never lost, so it's stood down first.
  const keeps = baseKeepsSuper(sim, id) ?? atomKeeps(sim, c);
  if (keeps) return fail(keeps);
  const refund = civicRefund(c, refundShare);
  if (dryRun) return ok(-refund, { info: { refund, buildings: [] } });
  sim.removeCivic(id);
  sim.earn(refund, 'refunds');
  return ok(-refund, { info: { refund, buildings: [] } });
}

/**
 * Centre, angle and side for a building of depth `d` that carries on where a road ends (City Life's piers: a
 * street run down to the shore, and the pier straight on out). `end` is 0 for the segment's first end, 1 for its
 * last.
 */
export function roadEndPose(
  net: {
    curve(id: number): { pointAt(s: number): Vec2; tangentAt(s: number): Vec2; length: number };
    halfWidth(id: number): number;
  },
  segId: number,
  end: 0 | 1,
  d: number,
): { x: number; z: number; angle: number; side: 1 | -1 } {
  const curve = net.curve(segId);
  const p = curve.pointAt(end ? curve.length : 0);
  const t = curve.tangentAt(end ? curve.length : 0);
  const out = end ? t : { x: -t.x, z: -t.z };
  const off = net.halfWidth(segId) + d / 2 + 0.5;
  // (`awayDir` of this angle, on side 1, is `out`.)
  return { x: p.x + out.x * off, z: p.z + out.z * off, angle: DMath.atan2(out.x, -out.z), side: 1 };
}

/** Where a building of depth `d` would carry on past each end of a road that nothing else joins (`end`: 0 or 1). */
export function deadEnds(
  net: Parameters<typeof roadEndPose>[0] & {
    segment(id: number): { a: number; b: number };
    segmentsAt(node: number): readonly number[];
  },
  segId: number,
  d: number,
): { end: 0 | 1; pose: ReturnType<typeof roadEndPose> }[] {
  const { a, b } = net.segment(segId);
  return ([0, 1] as const)
    .filter((end) => net.segmentsAt(end ? b : a).length === 1)
    .map((end) => ({ end, pose: roadEndPose(net, segId, end, d) }));
}

/** Centre, angle and side for a civic building of depth `d` standing beside a segment at arc length s. */
export function roadsidePose(
  net: {
    curve(id: number): { pointAt(s: number): Vec2; tangentAt(s: number): Vec2; length: number };
    halfWidth(id: number): number;
  },
  segId: number,
  s: number,
  side: 1 | -1,
  d: number,
): { x: number; z: number; angle: number; side: 1 | -1 } {
  const curve = net.curve(segId);
  const p = curve.pointAt(s);
  const t = curve.tangentAt(s);
  const hw = net.halfWidth(segId);
  const away = { x: t.z * side, z: -t.x * side };
  const off = hw + d / 2 + 0.5;
  return { x: p.x + away.x * off, z: p.z + away.z * off, angle: DMath.atan2(t.z, t.x), side };
}

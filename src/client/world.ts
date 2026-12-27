import { STAND_IN } from '../sim/ahead';
import { TerrainGen, sampleHeights } from '../sim/terrain/generate';
import type {
  BuildingData,
  CityStats,
  CivicData,
  FrameDiff,
  NetDiff,
  ParkData,
  Snapshot,
  TrafficData,
  TransitData,
  TripHome,
  VehicleData,
  DisasterData,
  DistrictData,
  ForceData,
} from '../sim/protocol';
import { TICKS_PER_HOUR } from '../sim/time';
import { Network, type NetworkState, type RoadSegment, type ZoneBlock } from '../sim/world/network';
import { SpatialHash, type Box } from '../sim/world/spatial';
import type { Curve, ORect } from '../sim/geom';
import type { ParkLayout } from '../sim/park/plan';
import { roadIslands, type RoadIsland } from '../sim/world/islands';
import { RoadGraph } from '../sim/systems/graph';
import type { Nowhere } from '../sim/systems/highWays';
import { CIVIC } from '../data/civic';
import type { LandKind } from '../data/lands';
import type { DressChoice } from '../data/dress';
import type { PaintId } from '../data/paints';
import { deckAt, deckProfile, viaductDeck, type DeckProfile } from '../sim/world/bridge';
import { ROAD_TYPES, isRail, type RoadTypeId } from '../data/roads';
import { TRAFFIC, JUNCTION } from '../data/balance';
import type { TripSample } from '../sim/systems/traffic';
import type { GameOptions } from '../sim/state';
import type { BattleFrame } from '../sim/battle/types';
import { GRID_CELL, GRID_RES, HEIGHT_RES, HEIGHT_STEP, MAP_SIZE, SHORE_HEIGHT } from '../data/world';
import { DrawnGround, FINE_SHORE } from './drawnGround';
import { LandBeyond } from './landBeyond';
import { drawnFoot, drawnSeat } from './lotGround';

type Listener = () => void;

export interface NetChanges {
  segments: Set<number>;
  nodes: Set<number>;
  blocks: Set<number>;
}

/**
 * Read-only mirror of the sim state that rendering and UI need, updated from worker frames.
 * Nothing here mutates the simulation; all changes go through commands.
 */
/** A railway segment type (M20). */
const NO_ROADS: ReadonlySet<number> = new Set();
const SOMEWHERE = [false, false] as const;

const isRailType = (t: RoadTypeId | undefined): boolean => !!t && isRail(t);

/** Stand-ins for what a player has on its way to the room are numbered from here: nothing to pick or ask about. */
export { STAND_IN };

export class ClientWorld {
  readonly options: GameOptions;
  readonly gen: TerrainGen;
  readonly heights: Float32Array;
  /** The ground exactly as it is drawn: what lies or stands on it on screen asks here. */
  readonly ground: DrawnGround;
  /** Earthworks (M13): each height sample's change from the generated terrain. */
  readonly terrainDelta: Float32Array;
  /** Bumped whenever earthworks change the ground. */
  terrainVersion = 0;
  private terrainListeners: ((box: Box) => void)[] = [];
  readonly trees: Uint8Array;
  readonly groundwater: Uint8Array;
  readonly ore: Uint8Array;
  readonly oil: Uint8Array;
  stats: CityStats;
  readonly netState: NetworkState;
  /** Geometry-only view of the road network (curves, adjacency, cells, spatial queries). */
  readonly net: Network;
  readonly highway: Snapshot['highway'];
  /**
   * The regional railway's link at the west edge (M20), if it fitted; a city without one can lay
   * one later (Phase 2 review), and undo can take it away.
   */
  railway: Snapshot['railway'];
  private railwayListeners: (() => void)[] = [];
  private netListeners: ((c: NetChanges) => void)[] = [];
  readonly buildings = new Map<number, BuildingData>();
  /** Spatial index of building footprints (by bounding circle). */
  readonly bldHash = new SpatialHash(32);
  /** Goes up whenever a building comes, goes or changes. */
  buildingsVersion = 0;
  private buildingListeners: ((changed: number[], removed: number[]) => void)[] = [];
  readonly civics = new Map<number, CivicData>();
  /** Tree grid cells changed since the tree renderer last looked (it takes and clears them). */
  readonly treeChanges = new Set<number>();
  /** Civic footprints by place, for `civicAt` (tree placement asks it for every tree). */
  readonly civHash = new SpatialHash(64);
  private civicListeners: ((changed: number[], removed: number[]) => void)[] = [];
  /** Active service vehicles and the tick they were reported at (the renderer extrapolates). */
  vehicles: VehicleData[] = [];
  vehiclesTick = 0;
  /** Bumped whenever the road network changes, zone blocks included. */
  netVersion = 0;
  /**
   * Bumped only when roads or junctions change (PR #14 review): most network updates touch only
   * zone blocks, as lots fill and empty.
   */
  roadsVersion = 0;
  /** Daily traffic per segment and sampled trips (updated every assignment round). */
  traffic = new Map<number, number>();
  trips: TripSample[] = [];
  /** The homes they set out from, as that round found them. */
  tripHomes = new Map<number, TripHome>();
  /** Bumped whenever traffic data arrives. */
  trafficVersion = 0;
  /** Bus stops and lines. */
  stops = new Map<number, TransitData['stops'][number]>();
  lines: TransitData['lines'] = [];
  /** Riders a day at each stop or station (M20). */
  stopUse = new Map<number, number>();
  /** Terminals loading freight trains and their track from the regional link (M20). */
  freight: TransitData['freight'] = [];
  transitVersion = 0;
  /** Disasters under way, damaged and flooded roads, craters (bumped version on change). */
  disasters: DisasterData = { active: [], damaged: [], flooded: [], craters: [] };
  disastersVersion = 0;
  /**
   * The city's forces (M34): every unit and the training at each base, and the tick they came at
   * (training bars extrapolate from it). Null with war off.
   */
  forces: ForceData | null = null;
  forcesTick = 0;
  forcesVersion = 0;
  /**
   * A battle in the city (M35): the latest frame and the one before (units are drawn between them
   * as the display clock moves), and the ticks they came at. Null when none is on.
   */
  battle: BattleFrame | null = null;
  battlePrev: BattleFrame | null = null;
  battleTick = 0;
  battleVersion = 0;
  /** Recent sim events (built, abandoned, ...) for notifications and sounds. */
  events: { kind: string; id: number; info?: Record<string, number | string> }[] = [];
  /** Fractional tick, advanced smoothly between frames for lighting. */
  displayTick: number;
  private listeners = new Map<string, Set<Listener>>();

  /** Which of City Life's lands the city stands on, if either: their buildings have terms of their own (`defOn`). */
  get land(): LandKind | undefined {
    return this.gen.params.land?.kind;
  }

  /** The country round the map, which the page may have begun on before the city was here. */
  readonly beyond: LandBeyond;

  constructor(snap: Snapshot, begun?: LandBeyond | null) {
    this.options = snap.options;
    this.beyond = begun?.isOf(snap.terrainParams)
      ? begun.want()
      : new LandBeyond(new TerrainGen(snap.terrainParams));
    // (The one generator for both: the browser is twice as slow at two that hold their numbers differently.)
    this.gen = this.beyond.gen;
    this.heights = snap.heights;
    const land = this.gen.params.land?.kind;
    this.ground = new DrawnGround(
      this.heights,
      (x, z, k) => this.heightAt(x, z, k),
      land ? FINE_SHORE.reach[land] : 0,
    );
    this.terrainDelta = snap.terrainDelta ?? new Float32Array(snap.heights.length);
    this.trees = snap.trees;
    this.groundwater = snap.groundwater;
    this.ore = snap.ore;
    this.oil = snap.oil;
    this.stats = snap.stats;
    this.displayTick = snap.stats.tick;
    this.highway = snap.highway;
    this.railway = snap.railway;
    this.netState = { nodes: new Map(), segments: new Map(), blocks: new Map() };
    for (const n of snap.net.nodes) this.netState.nodes.set(n.id, { ...n });
    for (const sg of snap.net.segments) this.netState.segments.set(sg.id, { ...sg });
    for (const b of snap.net.blocks) this.netState.blocks.set(b.id, { ...b });
    this.net = new Network(this.netState, null, null);
    for (const b of snap.buildings) this.setBuilding(b);
    for (const c of snap.civics) this.setCivic(c);
    this.vehicles = snap.vehicles;
    this.vehiclesTick = snap.stats.tick;
    this.setTraffic(snap.traffic);
    this.setTransit(snap.transit);
    this.setDisasters(snap.disasters);
    this.setDistricts(snap.districts);
    this.beach = snap.beach ?? null;
    this.setPark(snap.park);
    this.forces = snap.forces ?? null;
    this.forcesTick = snap.stats.tick;
  }

  /** Units based at a building (M34). */
  unitsAt(base: number): ForceData['units'] {
    return this.forces?.units.filter((u) => u.base === base) ?? [];
  }

  /** Training at a building, oldest (the one in progress) first (M34). */
  ordersAt(base: number): ForceData['orders'] {
    return this.forces?.orders.filter((o) => o.base === base) ?? [];
  }

  /** How far along a unit in training is (0–1), carried on from the last roster at its rate. */
  orderProgress(o: ForceData['orders'][number]): number {
    const hours = (this.displayTick - this.forcesTick) / TICKS_PER_HOUR;
    return Math.max(0, Math.min(1, (o.done + o.rate * Math.max(0, hours)) / o.hours));
  }

  /** Bumped whenever snow on any road changes (M22); segments carry `snow`. */
  roadSnowVersion = 0;

  /** Districts (M21): each by id, and the district of every raster cell (0: none). */
  districts = new Map<number, DistrictData['list'][number]>();
  districtCells: Uint8Array = new Uint8Array(GRID_RES * GRID_RES);
  districtsVersion = 0;

  private setDistricts(d: DistrictData): void {
    this.districts = new Map(d.list.map((x) => [x.id, x]));
    this.districtCells = d.cells;
    this.paint = d.paint ?? null;
    this.dress = d.dress ?? null;
    this.districtsVersion++;
  }

  /** The paint the whole city wears (src/data/paints.ts), or null: as built. */
  paint: PaintId | null = null;
  /** What the whole city is dressed up with (src/data/dress.ts), or null: nothing. */
  dress: DressChoice | null = null;

  /** The beach's raster cells (City Life; 1: open, 2: closed by dirty water, 3: built over), or null without one. */
  beach: Uint8Array | null = null;
  beachVersion = 0;

  /** The theme park as it stands (docs/plans/theme-park.md), or null without one. */
  park: ParkLayout | null = null;
  parkVersion = 0;

  private setPark(p: ParkData | null | undefined): void {
    const was = this.park?.things;
    for (const t of p?.things ?? []) {
      // (A coaster that is as it was keeps its ring, and all that was worked out from it.)
      const old = was?.get(t.id)?.ring;
      if (t.ring && old && JSON.stringify(old) === JSON.stringify(t.ring)) t.ring = old;
    }
    this.park = p ? { ...p, things: new Map(p.things.map((t) => [t.id, t])) } : null;
    this.parkVersion++;
  }

  /** The beach's cell at a point (City Life), or null where there is no beach. */
  beachAt(x: number, z: number): number | null {
    const i = Math.floor(x / GRID_CELL);
    const j = Math.floor(z / GRID_CELL);
    if (!this.beach || i < 0 || j < 0 || i >= GRID_RES || j >= GRID_RES) return null;
    if (this.beach[j * GRID_RES + i]) return j * GRID_RES + i;
    // The sand below the height the sim builds from is no cell of it (`SHORE_HEIGHT`), and on the islands that
    // is most of a beach to look at: it is part of the nearest stretch.
    const y = this.ground.h(x, z);
    if (y <= 0 || y > SHORE_HEIGHT) return null;
    let best: number | null = null;
    let near = 80;
    for (let b = Math.max(0, j - 5); b <= Math.min(GRID_RES - 1, j + 5); b++)
      for (let a = Math.max(0, i - 5); a <= Math.min(GRID_RES - 1, i + 5); a++) {
        const d = Math.hypot((a + 0.5) * GRID_CELL - x, (b + 0.5) * GRID_CELL - z);
        if (d >= near || !this.beach[b * GRID_RES + a]) continue;
        near = d;
        best = b * GRID_RES + a;
      }
    return best;
  }

  /** The district at a point (0: none). */
  districtAt(x: number, z: number): number {
    const i = Math.floor(x / GRID_CELL);
    const j = Math.floor(z / GRID_CELL);
    if (i < 0 || j < 0 || i >= GRID_RES || j >= GRID_RES) return 0;
    return this.districtCells[j * GRID_RES + i]!;
  }

  private setDisasters(d: DisasterData): void {
    this.disasters = d;
    this.disastersVersion++;
  }

  private setTransit(t: TransitData): void {
    this.stops = new Map(t.stops.map((x) => [x.id, x]));
    this.lines = t.lines;
    this.stopUse = new Map(t.use);
    this.freight = t.freight;
    if (JSON.stringify(t.joined.map((j) => j.seg)) !== JSON.stringify(this.joined.map((j) => j.seg)))
      this.islandMemo = null;
    this.joined = t.joined;
    this.transitVersion++;
  }

  /** Bus stop within `r` metres of (x, z). */
  stopAt(x: number, z: number, r = 7): TransitData['stops'][number] | null {
    let best: TransitData['stops'][number] | null = null;
    let bd = r;
    for (const st of this.stops.values()) {
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < bd) {
        bd = d;
        best = st;
      }
    }
    return best;
  }

  private setTraffic(t: TrafficData): void {
    this.traffic = new Map(t.vol);
    this.trips = t.trips;
    this.tripHomes = new Map(t.homes.map((h) => [h.id, h]));
    this.capScale = t.capScale;
    this.trafficVersion++;
  }

  private deckCache = new Map<number, DeckProfile | null>();

  /**
   * Bridge deck profile of a segment, or null on dry land: the sim's own, but where it is only a step
   * above the ground (or on it) it is let down out of sight, so the road is drawn on the ground there.
   * Kept level right across and every 4 m along, it came out up to a hand off the ground, and left a slit
   * between the road and the junction it runs into, which lies on the ground.
   */
  deck(segId: number): DeckProfile | null {
    let d = this.deckCache.get(segId);
    if (d === undefined) {
      const seg = this.netState.segments.get(segId);
      d = !seg
        ? null
        : seg.deck
          ? viaductDeck(seg.deck, this.net.curve(segId), (x, z) => this.heightAt(x, z))
          : deckProfile(this.net.curve(segId), (x, z) => this.heightAt(x, z), ROAD_TYPES[seg.type].maxGrade);
      if (d) this.landDeck(d, this.net.curve(segId));
      this.deckCache.set(segId, d);
    }
    return d;
  }

  private landDeck(d: DeckProfile, curve: Curve): void {
    const step = 0.4;
    for (let i = 0; i < d.h.length; i++) {
      const p = curve.pointAt(Math.min(curve.length, i * d.step));
      const gap = d.h[i]! - Math.max(0, this.ground.h(p.x, p.z));
      // Level with its own height at a step above the ground, and a step under the ground at it.
      if (gap < step) d.h[i]! += gap - step;
    }
  }

  /**
   * Height of the ground under a road's surface at arc length s along it (the deck on bridges), as
   * it is drawn, so what stands on the road stands on its asphalt.
   */
  roadHeight(segId: number, s: number, x: number, z: number): number {
    const g = Math.max(0, this.ground.h(x, z));
    const d = this.deck(segId);
    return d ? Math.max(g, deckAt(d, s)) : g;
  }

  /** Its deck's height at arc length s, for what is laid along a road; undefined for one on the ground. */
  deckOf(segId: number): ((s: number) => number) | undefined {
    const d = this.deck(segId);
    return d ? (s) => deckAt(d, s) : undefined;
  }

  /** Volume over capacity on a segment at `share` of the rush-hour peak (mirrors the sim). */
  segVC(segId: number, share: number): number {
    const seg = this.netState.segments.get(segId);
    if (!seg) return 0;
    return ((this.traffic.get(segId) ?? 0) * TRAFFIC.peakShare * share) / this.segCapacity(segId);
  }

  /** Cars per hour a road passes (mirrors the sim, one-way roads included). */
  segCapacity(segId: number): number {
    const seg = this.netState.segments.get(segId);
    if (!seg) return 1;
    return ROAD_TYPES[seg.type].capacity * this.capScale * (seg.oneway ? TRAFFIC.oneWayCapacity : 1);
  }

  private islandMemo: {
    version: number;
    list: RoadIsland[];
    of: Map<number, number>;
    over: Map<number, number>;
  } | null = null;
  /** The stretches of road only a ferry joins to the highway (City Life), as the sim has them. */
  joined: TransitData['joined'] = [];

  /**
   * Roads that can't reach the highway (P1), as the sim works them out (the same graph, without
   * closures), with each cut-off road's island; worked out once per change to the roads, or to what
   * ferries join (City Life: `over` has the roads that reach it only by boat).
   */
  roadIslands(): NonNullable<ClientWorld['islandMemo']> {
    if (this.islandMemo?.version !== this.roadsVersion) {
      const graph = new RoadGraph(this.net);
      const joined = new Map<number, number>();
      for (const j of this.joined) {
        const seg = this.netState.segments.get(j.seg);
        if (seg) joined.set(graph.componentOfNode(seg.a), j.seg);
      }
      const list = roadIslands(this.net, graph, this.highway.connect, joined);
      const of = new Map<number, number>();
      list.forEach((isl, i) => isl.segs.forEach((id) => of.set(id, i)));
      const over = new Map<number, number>();
      if (joined.size)
        for (const seg of this.netState.segments.values()) {
          const j = joined.get(graph.componentOfNode(seg.a));
          if (j !== undefined && ROAD_TYPES[seg.type].access) over.set(seg.id, j);
        }
      this.islandMemo = { version: this.roadsVersion, list, of, over };
    }
    return this.islandMemo;
  }

  private shutMemo: { key: string; shut: ReadonlySet<number>; nowhere: Nowhere | null } | null = null;

  /**
   * The pieces of road no car drives along now: the High Street from its second step, as long as there is a way round it
   * (`src/sim/systems/highWays.ts`), worked out by the sim's own rule from the roads as they are.
   */
  closedToCars(): ReadonlySet<number> {
    const { damaged, flooded } = this.disasters;
    const key = `${this.roadsVersion}/${damaged.join()}/${flooded.join()}`;
    if (this.shutMemo?.key !== key) {
      const any = [...this.netState.segments.values()].some((s) => s.high === 2);
      const blocked = new Set([...damaged, ...flooded]);
      const graph = any ? new RoadGraph(this.net, blocked, 'road', this.highway.connect) : null;
      this.shutMemo = { key, shut: graph?.high?.shut ?? NO_ROADS, nowhere: graph?.high?.nowhere ?? null };
    }
    return this.shutMemo.shut;
  }

  /** Does this piece of the closed street lead nowhere at its start, and at its end? Engines turn round there. */
  leadsNowhere(seg: number): readonly [boolean, boolean] {
    this.closedToCars();
    return this.shutMemo?.nowhere?.get(seg) ?? SOMEWHERE;
  }

  /** The road a civic building faces, or null. */
  roadBy(civic: number): number | null {
    const c = this.civics.get(civic);
    const def = c && CIVIC.get(c.def);
    if (!c || !def) return null;
    const hit = this.net.nearestSegment(c, def.d + 12, (s) => ROAD_TYPES[this.net.segment(s).type].access);
    return hit?.seg ?? null;
  }

  /** How it stands with the boats to a road only a ferry joins to the highway (City Life), or null. */
  boatsTo(segId: number): TransitData['joined'][number] | null {
    const j = this.roadIslands().over.get(segId);
    return (j !== undefined && this.joined.find((x) => x.seg === j)) || null;
  }

  /** What kind of junction a node is (mirrors junctionKind in the sim, M19). */
  junctionKind(nodeId: number): 'none' | 'plain' | 'roundabout' | 'crossing' {
    const node = this.netState.nodes.get(nodeId);
    if (!node) return 'none';
    if (node.roundabout) return 'roundabout';
    const segs = this.net.segmentsAt(nodeId);
    const rail = segs.filter((id) => isRailType(this.netState.segments.get(id)?.type)).length;
    if (rail) return rail < segs.length ? 'crossing' : 'none';
    if (segs.length < 3) return 'none';
    if (segs.some((id) => this.netState.segments.get(id)?.type === 'motorway')) return 'none';
    return 'plain';
  }

  private worstJunction = { version: -1, vc: 0 };

  /** The busiest plain junction's load at the rush hour (for the roundabout tip), cached. */
  worstJunctionVC(): number {
    if (this.worstJunction.version !== this.trafficVersion) {
      let worst = 0;
      for (const id of this.netState.nodes.keys())
        if (this.junctionKind(id) === 'plain') worst = Math.max(worst, this.junctionVC(id, 1));
      this.worstJunction = { version: this.trafficVersion, vc: worst };
    }
    return this.worstJunction.vc;
  }

  /** A junction's volume over capacity at `share` of the rush hour (mirrors the sim, M19). */
  junctionVC(nodeId: number, share: number): number {
    const kind = this.junctionKind(nodeId);
    if (kind === 'none') return 0;
    let cap = 0;
    let vol = 0;
    for (const id of this.net.segmentsAt(nodeId)) {
      if (isRailType(this.netState.segments.get(id)?.type)) continue;
      cap += this.segCapacity(id);
      vol += this.traffic.get(id) ?? 0;
    }
    const share2 =
      kind === 'roundabout'
        ? JUNCTION.roundaboutShare
        : kind === 'crossing'
          ? JUNCTION.crossingShare
          : JUNCTION.plainShare;
    return ((vol / 2) * TRAFFIC.peakShare * share) / ((cap / 2) * share2);
  }

  /** Capacity factor from road maintenance funding (sent with the traffic). */
  capScale = 1;

  onCivics(l: (changed: number[], removed: number[]) => void): () => void {
    this.civicListeners.push(l);
    return () => {
      this.civicListeners = this.civicListeners.filter((x) => x !== l);
    };
  }

  /** Civic building whose footprint contains (x, z). */
  /** The city building at a spot, or (`share` under 1) only where its middle is: a clock tower's square isn't tall. */
  civicAt(x: number, z: number, share = 1): CivicData | null {
    for (const id of this.civHash.queryPoint(x, z, 0)) {
      if (id >= STAND_IN) continue;
      const c = this.civics.get(id)!;
      const d = CIVIC.get(c.def);
      if (!d) continue;
      const ca = Math.cos(c.angle);
      const sa = Math.sin(c.angle);
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * ca + dz * sa;
      const lz = -dx * sa + dz * ca;
      if (Math.abs(lx) <= (d.w / 2) * share && Math.abs(lz) <= (d.d / 2) * share) return c;
    }
    return null;
  }

  /** A building's lot, and a civic building's site. */
  private lot(b: BuildingData): ORect {
    return { x: b.x, z: b.z, hw: b.w * 4, hd: b.d * 4, angle: b.angle };
  }
  private site(c: CivicData): ORect {
    const d = CIVIC.get(c.def);
    return { x: c.x, z: c.z, hw: (d?.w ?? 8) / 2, hd: (d?.d ?? 8) / 2, angle: c.angle };
  }

  /** How far down a building's base goes, from its own height, to reach the drawn ground all round it. */
  buildingFoot(b: BuildingData): number {
    return drawnFoot(this.ground, this.lot(b), b.y);
  }
  civicFoot(c: CivicData): number {
    return drawnFoot(this.ground, this.site(c), c.y);
  }

  /** The same thing, raised to `y` where the lawn as it is drawn would come up through its lot. */
  private seated<T extends { y: number }>(o: T, r: ORect): T {
    const y = drawnSeat(this.ground, r, o.y);
    return y > o.y ? { ...o, y } : o;
  }

  private setCivic(c: CivicData): void {
    this.civics.set(c.id, this.seated(c, this.site(c)));
    const d = CIVIC.get(c.def);
    const r = d ? Math.hypot(d.w, d.d) / 2 : 0;
    this.civHash.insert(c.id, { minX: c.x - r, minZ: c.z - r, maxX: c.x + r, maxZ: c.z + r });
  }

  private setBuilding(b: BuildingData): void {
    this.buildingsVersion++;
    this.buildings.set(b.id, this.seated(b, this.lot(b)));
    const r = Math.hypot(b.w * 4, b.d * 4);
    this.bldHash.insert(b.id, { minX: b.x - r, minZ: b.z - r, maxX: b.x + r, maxZ: b.z + r });
  }

  /** Building whose lot contains (x, z), if any. */
  buildingAt(x: number, z: number, margin = 0): BuildingData | null {
    for (const id of this.bldHash.queryPoint(x, z, 1)) {
      const b = this.buildings.get(id)!;
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * c + dz * s;
      const lz = -dx * s + dz * c;
      if (Math.abs(lx) <= b.w * 4 + margin && Math.abs(lz) <= b.d * 4 + margin) return b;
    }
    return null;
  }

  onBuildings(l: (changed: number[], removed: number[]) => void): () => void {
    this.buildingListeners.push(l);
    return () => {
      this.buildingListeners = this.buildingListeners.filter((x) => x !== l);
    };
  }

  /** Subscribe to network changes (ids of touched segments, nodes and blocks, including removals). */
  onNet(l: (c: NetChanges) => void): () => void {
    this.netListeners.push(l);
    return () => {
      this.netListeners = this.netListeners.filter((x) => x !== l);
    };
  }

  private applyNet(d: NetDiff): void {
    this.netVersion++;
    const st = this.netState;
    const net = this.net;
    const ch: NetChanges = { segments: new Set(), nodes: new Set(), blocks: new Set() };
    for (const id of d.removedBlocks) {
      const b = st.blocks.get(id);
      if (!b) continue;
      net.unindexBlock(b);
      st.blocks.delete(id);
      ch.blocks.add(id);
    }
    const reindexBlocksOf = new Set<number>();
    for (const id of d.removedSegments) {
      const sg = st.segments.get(id);
      if (!sg) continue;
      net.unindexSegment(sg);
      st.segments.delete(id);
      ch.segments.add(id);
      ch.nodes.add(sg.a);
      ch.nodes.add(sg.b);
    }
    // (Gone before the new ones come: an undo gives its numbers back, so a page catching up over an undone street and
    // the next one drawn is told of one corner's end and another's start under the same number.)
    for (const id of d.removedNodes) {
      st.nodes.delete(id);
      net.adj.delete(id);
      ch.nodes.add(id);
    }
    for (const n of d.nodes) {
      st.nodes.set(n.id, { ...n });
      if (!net.adj.has(n.id)) net.adj.set(n.id, []);
      ch.nodes.add(n.id);
    }
    for (const sgData of d.segments) {
      const old = st.segments.get(sgData.id);
      if (old) {
        net.unindexSegment(old);
        if (old.type !== sgData.type) reindexBlocksOf.add(sgData.id);
      }
      this.deckCache.delete(sgData.id);
      const sg: RoadSegment = { ...sgData };
      st.segments.set(sg.id, sg);
      net.indexSegment(sg);
      ch.segments.add(sg.id);
      ch.nodes.add(sg.a);
      ch.nodes.add(sg.b);
    }
    for (const bd of d.blocks) {
      const old = st.blocks.get(bd.id);
      const sameGeo =
        old &&
        old.seg === bd.seg &&
        old.side === bd.side &&
        old.s0 === bd.s0 &&
        old.cols === bd.cols &&
        !reindexBlocksOf.has(bd.seg);
      const b: ZoneBlock = { ...bd };
      if (sameGeo) {
        old.zone = b.zone;
        old.valid = b.valid;
        old.bld = b.bld;
      } else {
        if (old) net.unindexBlock(old);
        st.blocks.set(b.id, b);
        net.indexBlock(b);
      }
      ch.blocks.add(b.id);
    }
    for (const segId of reindexBlocksOf) {
      const sg = st.segments.get(segId);
      if (!sg) continue;
      for (const bid of [sg.left, sg.right]) {
        const b = bid ? st.blocks.get(bid) : undefined;
        if (!b) continue;
        net.unindexBlock(b);
        net.indexBlock(b);
        ch.blocks.add(bid);
      }
    }
    if (ch.segments.size || ch.nodes.size) this.roadsVersion++;
    for (const l of this.netListeners) l(ch);
    this.emit('net');
  }

  /** Terrain height anywhere: the sim grid inside the map, the generator outside (`k`: a point of the scenery's grid). */
  heightAt(x: number, z: number, k?: number): number {
    if (x >= 0 && z >= 0 && x <= MAP_SIZE && z <= MAP_SIZE) return sampleHeights(this.heights, x, z);
    const g = k === undefined ? this.gen.height(x, z) : this.beyond.height(k);
    const { custom, land } = this.gen.params;
    if (!custom && land?.kind !== 'islands') return g;
    // A custom map (M24): what the player changed at its edge carries on outward, less and less, over the
    // generated scenery. (The edge itself did, so where nothing was changed an island that ran off the map was
    // smeared straight out for 400 m.) The islands' neighbours beyond the map stop dead at the city limit on one
    // map in nine, a beach 12 m high cut with a ruler: the same way they come down to the water there.
    const ex = Math.max(0, Math.min(MAP_SIZE, x));
    const ez = Math.max(0, Math.min(MAP_SIZE, z));
    const t = Math.hypot(x - ex, z - ez) / (custom ? 400 : 130);
    if (t >= 1) return g;
    const past = (v: number, e: number) => e + Math.sign(v - e) * 0.01;
    const changed = sampleHeights(this.heights, ex, ez) - this.gen.height(past(x, ex), past(z, ez));
    return g + changed * (1 - t * t * (3 - 2 * t));
  }

  /** The regional rail link was laid or taken away (Phase 2 review). */
  onRailway(l: () => void): () => void {
    this.railwayListeners.push(l);
    return () => {
      this.railwayListeners = this.railwayListeners.filter((x) => x !== l);
    };
  }

  /** Earthworks changed the ground in `box` (M13): terrain, roads, zones and trees follow it. */
  onTerrain(l: (box: Box) => void): () => void {
    this.terrainListeners.push(l);
    return () => {
      this.terrainListeners = this.terrainListeners.filter((x) => x !== l);
    };
  }

  private applyTerrain(t: NonNullable<FrameDiff['terrain']>): void {
    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (let k = 0; k < t.idx.length; k++) {
      const i = t.idx[k]!;
      this.heights[i] = t.h[k]!;
      this.terrainDelta[i] = t.d[k]!;
      const x = (i % HEIGHT_RES) * HEIGHT_STEP;
      const z = Math.floor(i / HEIGHT_RES) * HEIGHT_STEP;
      minX = Math.min(minX, x);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxZ = Math.max(maxZ, z);
    }
    // Everything drawn on the ground within a sample spacing of a changed sample moved with it.
    const box = {
      minX: minX - HEIGHT_STEP,
      minZ: minZ - HEIGHT_STEP,
      maxX: maxX + HEIGHT_STEP,
      maxZ: maxZ + HEIGHT_STEP,
    };
    for (const id of this.net.segHash.query(box)) this.deckCache.delete(id);
    this.terrainVersion++;
    for (const l of this.terrainListeners) l(box);
    this.emit('terrain');
  }

  applyFrame(diff: FrameDiff): void {
    this.stats = diff.stats;
    // Ground first, so roads and buildings arriving in the same frame are laid on it.
    if (diff.terrain) this.applyTerrain(diff.terrain);
    const link = diff.stats.railwayLink ?? null;
    const moved = link?.segment !== this.railway?.segment;
    if (moved) this.railway = link;
    if (diff.net) this.applyNet(diff.net);
    if (moved) for (const l of this.railwayListeners) l();
    if (diff.buildings) {
      this.buildingsVersion++;
      for (const id of diff.buildings.removed) {
        this.buildings.delete(id);
        this.bldHash.remove(id);
      }
      for (const b of diff.buildings.upserts) this.setBuilding(b);
      const changed = diff.buildings.upserts.map((b) => b.id);
      for (const l of this.buildingListeners) l(changed, diff.buildings.removed);
      this.emit('buildings');
    }
    if (diff.civics) {
      for (const id of diff.civics.removed) {
        this.civics.delete(id);
        this.civHash.remove(id);
      }
      for (const c of diff.civics.upserts) this.setCivic(c);
      const changed = diff.civics.upserts.map((c) => c.id);
      for (const l of this.civicListeners) l(changed, diff.civics.removed);
      this.emit('civics');
    }
    if (diff.vehicles) {
      this.vehicles = diff.vehicles;
      this.vehiclesTick = diff.tick;
    }
    if (diff.battle !== undefined) {
      if (diff.battle) {
        this.battlePrev = this.battle?.id === diff.battle.id ? this.battle : null;
        this.battle = diff.battle;
        this.battleTick = diff.tick;
      } else {
        this.battle = null;
        this.battlePrev = null;
      }
      this.battleVersion++;
      this.emit('battle');
    }
    if (diff.forces) {
      this.forces = diff.forces;
      this.forcesTick = diff.tick;
      this.forcesVersion++;
      this.emit('forces');
    } else if (!diff.stats.war && this.forces) {
      // War switched off (a region's rules): the roster goes.
      this.forces = null;
      this.forcesVersion++;
      this.emit('forces');
    }
    if (diff.traffic) {
      this.setTraffic(diff.traffic);
      this.emit('traffic');
    }
    if (diff.transit) {
      this.setTransit(diff.transit);
      this.emit('transit');
    }
    if (diff.districts) this.setDistricts(diff.districts);
    if (diff.beach !== undefined) {
      this.beach = diff.beach;
      this.beachVersion++;
      this.emit('beach');
    }
    if (diff.park !== undefined) {
      this.setPark(diff.park);
      this.emit('park');
    }
    if (diff.roadSnow) {
      for (const [id, v] of diff.roadSnow) {
        const seg = this.netState.segments.get(id);
        if (!seg) continue;
        if (v > 0) seg.snow = v;
        else delete seg.snow;
      }
      this.roadSnowVersion++;
    }
    if (diff.disasters) {
      this.setDisasters(diff.disasters);
      this.emit('disasters');
    }
    if (diff.events) {
      this.events = diff.events;
      this.emit('events');
    }
    if (diff.trees) {
      for (let k = 0; k < diff.trees.idx.length; k++) this.trees[diff.trees.idx[k]!] = diff.trees.val[k]!;
      for (const i of diff.trees.idx) this.treeChanges.add(i);
      this.emit('trees');
    }
    this.emit('stats');
  }

  on(topic: string, l: Listener): () => void {
    let set = this.listeners.get(topic);
    if (!set) this.listeners.set(topic, (set = new Set()));
    set.add(l);
    return () => set.delete(l);
  }

  emit(topic: string): void {
    this.listeners.get(topic)?.forEach((l) => l());
  }
}

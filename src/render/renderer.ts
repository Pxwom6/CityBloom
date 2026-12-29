import {
  ACESFilmicToneMapping,
  AgXToneMapping,
  Group,
  NeutralToneMapping,
  NoToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { ClientWorld } from '../client/world';
import { PresenceLayer } from './presence';
import { CIVIC } from '../data/civic';
import { CELL } from '../data/zones';
import { hourOfDay } from '../sim/time';
import { windAngle } from '../sim/systems/pollution';
import { CameraController, type CameraPose } from './camera';
import { insideBulk, modelBulk } from './bulk';
import { Calm } from './calm';
import { seasonNow } from './dress';
import { fogRange } from './fog';
import { Lighting } from './lighting';
import { TerrainRenderer } from './terrain';
import { LAND_LOOK, landSeason } from './landLook';
import { TreeRenderer, lotTree, type Placement } from './trees';
import { WaterRenderer } from './water';
import { AheadRoadLayer } from './aheadRoads';
import { RoadRenderer } from './roads';
import { ZoneRenderer } from './zones';
import { GhostRenderer } from './ghost';
import { BuildingRenderer, buildingYaw } from './buildings';
import { atRest } from './atRest';
import type { Drawn } from './shaders';
import { SPARE, View } from './lodChunks';
import { BState } from '../sim/world/buildings';
import type { Looks } from './buildingLooks';
import type { ModelData } from './assets/builder';
import { CivicRenderer } from './civics';
import { VehicleRenderer } from './vehicles';
import { IconRenderer } from './icons';
import { GarbageProps } from './props';
import { EffectsRenderer } from './effects';
import { RoadTint } from './roadTint';
import { TrafficRenderer } from './traffic';
import { RoadFlow } from './roadFlow';
import { VehicleLights } from './vehicleLights';
import { TransitRenderer } from './transit';
import { PortRenderer } from './ports';
import type { UnitQuality } from './units';
import type { Quality } from '../client/settings';
import { BattleStreets, type Fighter } from './battleStreets';
import type { AtomStats } from './atom';
import type { WarPicture, WarPlaces } from './warPicture';
import { LifeRenderer } from './life';
import { PARK_PART } from './parkShow';
import { CrossingRenderer } from './crossings';
import { RailVehicleRenderer } from './railVehicles';
import { StreetLightRenderer } from './streetLights';
import { inSight } from './sight';
import { StreetProps } from './streetProps';
import { smoothstep } from '../sim/terrain/noise';
import { PedestrianRenderer } from './pedestrians';
import { TiltShift } from './tiltShift';
import { PhotoLens, type PhotoLook } from './photo';
import { PostPipeline, type PostSettings } from './post';
import { castNearOnly } from './sunShadow';
import { DisasterRenderer } from './disasters';
import { SillyShow, parkingSpot } from './sillyShow';
import { DigShow } from './digShow';
import { HomeShow } from './homeShow';
import { HighShow } from './highShow';
import { breeze } from './turning';
import { frameLook, photoWeather, WeatherRenderer, worldLook, type WeatherLook } from './weather';
import type { ClimateId, Season, WeatherKind } from '../data/climate';

export interface RenderStats {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  trees: number;
  icons: number;
  vehicles: number;
  fires: number;
  cars: number;
  /** Milliseconds per frame the visible cars take to move (M19). */
  trafficMs: number;
  walkers: number;
  /** Street lamps placed, and how dark it is (0 day … 1 night). */
  lamps: number;
  night: number;
  /** Disaster effects on screen: dust bursts so far, funnels, flood sheets, falling meteors, craters, closed roads. */
  disasters: {
    dust: number;
    funnels: number;
    floods: number;
    meteors: number;
    craters: number;
    closures: number;
  };
  buses: number;
  /** Trams, passenger trains and freight trains drawn (M20). */
  rail: { tram: number; train: number; freight: number };
  /** Planes and ships drawn (M23). */
  ports: { planes: number; ships: number };
  /** The city's units drawn close up, far off and as dots (M34). */
  units: { near: number; far: number; dots: number };
  smoke: number;
  /** The atom bomb's effects (M40): the cloud's draw calls, triangles and puffs, and what else shows. */
  atom: AtomStats;
}

/** Photo mode's view (M16): the lens, time of day, field of view and whether zones show. */
export interface PhotoView extends PhotoLook {
  /** Hour to light the scene at, or null for the city's own clock. */
  hour: number | null;
  /** Season and weather to show (M22), or null for the city's own. */
  season: Season | null;
  weather: WeatherKind | null;
  /** Vertical field of view, degrees. */
  fov: number;
  zones: boolean;
}

/** Normal vertical field of view, degrees. */
export const DEFAULT_FOV = 45;

/** Owns the Three.js scene. Reads ClientWorld; never mutates the simulation. */
/** The tallest roofs above the ground (m): the sky needle's is 130 m. */
const SHADOW_TOP = 140;

/**
 * How far (px) from a tap something small may be and still be what the finger meant: a tap on bare
 * ground looks this far round for a building, a vehicle or a road (a mouse points exactly).
 */
export const FINGER_REACH = 24;

/** What war adds to the figures while there is none of it. */
const NO_UNITS = { near: 0, far: 0, dots: 0 };
const NO_BOMB: AtomStats = {
  calls: 0,
  triangles: 0,
  puffs: 0,
  missile: false,
  hatch: 0,
  flash: 0,
  tint: false,
  inbound: false,
  outbound: false,
  following: false,
};
const NO_FIGHTERS: readonly Fighter[] = [];

/** Where a lot or site is, and how far it reaches. */
interface Ground {
  x: number;
  z: number;
  r: number;
}
const siteOf = (c: { x: number; z: number; def: string }): Ground => {
  const d = CIVIC.get(c.def);
  return { x: c.x, z: c.z, r: d ? Math.hypot(d.w, d.d) / 2 : 0 };
};
const lotOf = (b: { x: number; z: number; w: number; d: number }): Ground => ({
  x: b.x,
  z: b.z,
  r: (Math.hypot(b.w, b.d) * CELL) / 2,
});

/** Pixels to a CSS pixel while nothing of the city is seen (`GameRenderer.rest`). */
const RESTING = 0.05;

/** How the city is drawn from down in the street. */
export interface StreetLook {
  /** ms a frame for putting blocks of buildings together (`LodChunks.slice`). */
  slice: number;
  /** The share of the usual distance seen through the haze. */
  haze: number;
  /** How far shadows reach (m). */
  shadows: number;
  /** The lamps of what the player drives, after dark. */
  lamps?: (lights: VehicleLights) => void;
}

export class GameRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly scene = new Scene();
  /** Somewhere else that the camera is in, drawn in place of the city: the inside of a haunted house (src/seat). */
  stage: Scene | null = null;
  readonly camera = new PerspectiveCamera(45, 1, 1, 14000);
  readonly controller: CameraController;
  readonly lighting: Lighting;
  readonly terrain: TerrainRenderer;
  readonly water: WaterRenderer;
  readonly trees: TreeRenderer;
  readonly roads: RoadRenderer;
  /** This player's own roads on their way to the room (a shared city). */
  readonly aheadRoads: AheadRoadLayer;
  readonly zones: ZoneRenderer;
  readonly ghost: GhostRenderer;
  /** The other players' cursors, ghosts and pings in a shared city (M31). */
  readonly presence: PresenceLayer;
  readonly buildings: BuildingRenderer;
  readonly civics: CivicRenderer;
  readonly vehicles: VehicleRenderer;
  readonly icons: IconRenderer;
  readonly garbage: GarbageProps;
  readonly effects: EffectsRenderer;
  readonly traffic: TrafficRenderer;
  /** The lights of everything that moves, after dark. */
  readonly vehicleLights = new VehicleLights();
  /** Milliseconds per frame the visible cars take to move (smoothed). */
  trafficMs = 0;
  readonly transit: TransitRenderer;
  /** Trams and trains (M20). */
  readonly railVehicles: RailVehicleRenderer;
  readonly crossings: CrossingRenderer;
  readonly ports: PortRenderer;
  /** The forces, battles, superweapons and the bomb (M34 on): null until there is war (`bringWar`). */
  war: WarPicture | null = null;
  private readonly warPlaces: WarPlaces = {
    units: new Group(),
    battle: new Group(),
    supers: new Group(),
    atom: new Group(),
  };
  private unitQuality: UnitQuality | null = null;
  /** A bomb has landed, or the dome has stopped one: its sounds are the page's to play (set by the game). */
  onBlast: ((stopped: boolean) => void) | null = null;
  /** Streets the town has cleared for a battle, and how near a car comes to one of its units. */
  readonly battleStreets: BattleStreets;
  /** City Life: festivals and life on the water. */
  readonly life: LifeRenderer;
  readonly streetLights: StreetLightRenderer;
  /** Benches, bins and planters along the pavements (M27). */
  readonly streetProps: StreetProps;
  readonly pedestrians: PedestrianRenderer;
  readonly tiltShift = new TiltShift();
  readonly lens = new PhotoLens();
  /** Photo mode's view while it's on (M16). */
  photo: PhotoView | null = null;
  /** Helpers hidden for photo mode, and whether each was showing. */
  private hidden: { obj: { visible: boolean }; was: boolean }[] = [];
  readonly disasters: DisasterRenderer;
  /** The flying saucer and the giant duck. */
  readonly silly: SillyShow;
  /** Something under the hill. */
  readonly dig: DigShow;
  /** What moves about the mayor's house (docs/plans/mayors-house.md). */
  readonly home: HomeShow;
  /** The High Street. */
  readonly high: HighShow;
  /** The streets closed to cars for good, as the traffic was last told. */
  private walked: ReadonlySet<number> = new Set();
  readonly weather: WeatherRenderer;
  /** How much the picture may shake and flash: the disasters, the weather and the bomb all ask it. */
  readonly calm = new Calm();
  /** A look to show instead of the city's own weather (photo mode, dev scenes); null for the city's. */
  weatherOverride: Partial<WeatherLook> | null = null;
  /** Tilt-shift blur when zoomed in (a player setting). */
  tiltShiftOn = false;
  /** Draw-distance setting: scales how far the fog sits. */
  fogScale = 1;
  /** Route of the selected car. */
  readonly routeTint: RoadTint;
  /** Road ribbons for the service coverage data maps. */
  readonly coverageMap: RoadTint;
  private time = 0;
  private tmpSize = new Vector2();
  private treePoints: { x: number; z: number }[] = [];
  private treeRebuildAt = 0;
  lastStats: RenderStats = {
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    trees: 0,
    icons: 0,
    vehicles: 0,
    fires: 0,
    cars: 0,
    trafficMs: 0,
    walkers: 0,
    lamps: 0,
    night: 0,
    disasters: { dust: 0, funnels: 0, floods: 0, meteors: 0, craters: 0, closures: 0 },
    buses: 0,
    rail: { tram: 0, train: 0, freight: 0 },
    ports: { planes: 0, ships: 0 },
    units: { ...NO_UNITS },
    smoke: 0,
    atom: { ...NO_BOMB },
  };

  /**
   * The land, the roads and all that is on them: more than half of the work of a scene. The city's buildings
   * come last, with `raise`, so that the kit's are made by the workers underneath it.
   */
  constructor(
    /** three's own, on the page's canvas (`takeChip`). */
    readonly renderer: WebGLRenderer,
    readonly world: ClientWorld,
    /** The looks its buildings wear, when they are chosen already (the page brings their models first). */
    looks?: Looks,
  ) {
    const canvas = (this.canvas = renderer.domElement);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    // Neutral keeps a toy's colours true (ACES took brick to near black in shade; M26).
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    // PCF is soft-filtered in this three.js (PCFSoftShadowMap is deprecated and falls back to it).
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    // (Asked for shaders ahead of their picture, three throws where the chip is taken away just then: a city never opened
    // for it. They are made when it has come back.)
    const compile = this.renderer.compile.bind(this.renderer);
    this.renderer.compile = (...of) => {
      try {
        if (!this.gone) return compile(...of);
      } catch (e) {
        if (!this.gone) throw e;
      }
      return new Set();
    };

    this.lighting = new Lighting(this.scene);
    // Seasons and weather (M22): shared uniforms for the ground, roads, buildings and trees.
    this.weather = new WeatherRenderer(world, this.calm);
    this.scene.add(this.weather.points);
    this.terrain = new TerrainRenderer(world);
    this.terrain.weather = this.weather.uniforms;
    this.scene.add(this.terrain.group);
    this.water = new WaterRenderer(this.terrain.uniforms);
    this.scene.add(this.water.mesh);
    this.roads = new RoadRenderer(world);
    this.roads.useWeather(this.weather.uniforms);
    this.scene.add(this.roads.group);
    this.aheadRoads = new AheadRoadLayer(world, this.roads.material);
    this.scene.add(this.aheadRoads.group);
    this.zones = new ZoneRenderer(world);
    this.scene.add(this.zones.group);
    this.buildings = new BuildingRenderer(world, this.terrain.uniforms, this.weather.uniforms, looks);
    this.scene.add(this.buildings.group);
    this.civics = new CivicRenderer(world, this.buildings.lodMaterials);
    this.scene.add(this.civics.group);
    // Everything on the roads moves by one set of rules (render/roadFlow.ts).
    const flow = new RoadFlow(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z));
    this.vehicles = new VehicleRenderer(world, flow, this.vehicleLights);
    this.scene.add(this.vehicles.group);
    this.icons = new IconRenderer(world);
    this.scene.add(this.icons.points);
    this.garbage = new GarbageProps(world);
    this.scene.add(this.garbage.mesh);
    this.effects = new EffectsRenderer(world, this.vehicles, this.buildings.heights, this.civics.heights);
    this.effects.models = {
      civic: (c) => this.civics.model(c),
      building: (b) => this.buildings.model(b),
    };
    this.scene.add(this.effects.group);
    this.coverageMap = new RoadTint(world.ground, 'diverging', 0.85);
    this.scene.add(this.coverageMap.group);
    this.traffic = new TrafficRenderer(world, flow.shape.heightOn, flow, this.vehicleLights);
    this.traffic.group.add(this.vehicleLights.points);
    this.scene.add(this.traffic.group);
    this.pedestrians = new PedestrianRenderer(world, flow.shape.heightOn, flow);
    this.scene.add(this.pedestrians.group);
    this.disasters = new DisasterRenderer(world, this.calm);
    this.scene.add(this.disasters.group);
    this.transit = new TransitRenderer(world, flow.shape.heightOn, flow, this.vehicleLights);
    this.scene.add(this.transit.group);
    this.railVehicles = new RailVehicleRenderer(world, flow.shape.heightOn, flow, this.vehicleLights);
    this.scene.add(this.railVehicles.group);
    // Level-crossing barriers come down while a train is near, and the road waits (Phase 2 review).
    this.crossings = new CrossingRenderer(this.roads);
    this.railVehicles.group.add(this.crossings.mesh);
    flow.closedCrossings = this.railVehicles.closed;
    flow.barrierDown = (node) => this.crossings.downShare(node);
    flow.trainEta = this.railVehicles.eta;
    this.ports = new PortRenderer(world, this.vehicleLights, this.calm);
    this.scene.add(this.ports.group);
    const { units, battle, supers, atom } = this.warPlaces;
    this.scene.add(units);
    this.battleStreets = new BattleStreets(function* (x, z, r) {
      for (const id of world.net.segHash.queryPoint(x, z, r))
        if (world.net.curve(id).project({ x, z }).d <= r) yield id;
    });
    this.traffic.clearance = this.battleStreets.carShare;
    this.scene.add(battle, supers, atom);
    this.life = new LifeRenderer(
      world,
      this.calm,
      this.weather.uniforms,
      { materials: this.buildings.lodMaterials, range: () => this.buildings.range },
      this.vehicleLights,
    );
    this.scene.add(this.life.group);
    this.silly = new SillyShow(world, this.calm);
    this.scene.add(this.silly.group);
    this.dig = new DigShow(world, { terrain: this.terrain, civics: this.civics });
    this.scene.add(this.dig.group);
    this.home = new HomeShow(world);
    this.scene.add(this.home.group);
    this.high = new HighShow(world, { roads: this.roads, traffic: this.traffic, calm: this.calm });
    this.scene.add(this.high.group);
    this.silly.town = {
      highest: (x, z, r) => {
        let top = world.ground.h(x, z);
        for (const id of world.bldHash.queryPoint(x, z, r)) {
          const b = world.buildings.get(id);
          if (b) top = Math.max(top, b.y + (this.buildings.heights.get(id) ?? 8));
        }
        for (const id of world.civHash.queryPoint(x, z, r)) {
          const c = world.civics.get(id);
          if (c) top = Math.max(top, c.y + (this.civics.heights.get(id) ?? 8));
        }
        return top;
      },
      roof: (id) => {
        const b = world.buildings.get(id);
        if (!b) return null;
        const [c, s] = [Math.cos(buildingYaw(b)), Math.sin(buildingYaw(b))];
        const p = parkingSpot(this.buildings.model(b), b.w * CELL, b.d * CELL);
        return { x: b.x + p.x * c + p.z * s, y: b.y + p.y, z: b.z - p.x * s + p.z * c };
      },
      model: (id) => {
        const b = world.buildings.get(id);
        // (As it stood: what is left of one on its way up is rubble already.)
        return b ? this.buildings.model({ ...b, state: BState.Active }) : null;
      },
    };
    this.life.festivals.flow = flow;
    this.life.festivals.trees = (id) => {
      const c = world.civics.get(id);
      const t = c && this.civics.model(c).trees;
      if (!c || !t) return [];
      const [cos, sin] = [Math.cos(buildingYaw(c)), Math.sin(buildingYaw(c))];
      const out: Placement[] = [];
      for (let i = 0; i < t.length; i += 3)
        out.push(
          lotTree(c.x + t[i]! * cos + t[i + 2]! * sin, c.y + t[i + 1]!, c.z - t[i]! * sin + t[i + 2]! * cos),
        );
      return out;
    };
    this.streetLights = new StreetLightRenderer(world, this.roads);
    this.scene.add(this.streetLights.group);
    this.streetProps = new StreetProps(world, this.roads);
    this.scene.add(this.streetProps.group);
    this.routeTint = new RoadTint(world.ground, 'sequential', 0.7);
    this.scene.add(this.routeTint.group);
    this.ghost = new GhostRenderer((x, z) => world.heightAt(x, z), world.ground);
    this.scene.add(this.ghost.group);
    this.presence = new PresenceLayer((x, z) => world.heightAt(x, z), canvas);
    this.scene.add(this.presence.group);
    this.trees = new TreeRenderer(world);
    this.trees.weather = this.weather.uniforms;
    this.trees.blocked = (x, z) =>
      this.roads.onRoad(x, z, 1.5) ||
      this.onBuilding(x, z) ||
      this.world.civicAt(x, z) !== null ||
      this.life.park.bare(x, z);
    const cut = () => {
      const at = this.life.park.cut();
      if (at) this.trees.again(at.x, at.z, at.reach);
    };
    world.on('park', cut);
    PARK_PART.watch(cut);
    // Garden trees: a hand-made model's tree_spots, planted with the game's own seasonal trees.
    this.trees.lotTrees = (minX, minZ, maxX, maxZ) => {
      const out: Placement[] = [];
      const plant = (m: ModelData, o: { x: number; y: number; z: number; angle: number; side: number }) => {
        const t = m.trees;
        if (!t?.length) return;
        const yaw = buildingYaw(o);
        const c = Math.cos(yaw);
        const s = Math.sin(yaw);
        for (let i = 0; i < t.length; i += 3) {
          const x = o.x + t[i]! * c + t[i + 2]! * s;
          const z = o.z - t[i]! * s + t[i + 2]! * c;
          if (x >= minX && x < maxX && z >= minZ && z < maxZ) out.push(lotTree(x, o.y + t[i + 1]!, z));
        }
      };
      const pad = 40;
      for (const id of world.bldHash.query({
        minX: minX - pad,
        minZ: minZ - pad,
        maxX: maxX + pad,
        maxZ: maxZ + pad,
      })) {
        const b = world.buildings.get(id);
        if (b && (b.state === 1 || b.state === 2)) plant(this.buildings.model(b), b);
      }
      for (const c of world.civics.values()) {
        if (c.x < minX - 200 || c.x > maxX + 200 || c.z < minZ - 200 || c.z > maxZ + 200) continue;
        plant(this.civics.model(c), c);
      }
      return out;
    };
    this.scene.add(this.trees.group);
    this.scene.matrixAutoUpdate = false;
    for (const it of [this.terrain, this.roads, this.zones, this.buildings, this.civics, this.trees])
      atRest(it.group);
    for (const it of [this.streetProps, this.streetLights]) atRest(it.group);
    // Small things cast in the near shadow cascade only (M26). Meshes added later (more cars)
    // are marked as they come, below.
    this.nearShadowsOnly = [
      this.vehicles.group,
      this.traffic.group,
      this.pedestrians.group,
      this.transit.group,
      this.railVehicles.group,
      this.ports.group,
      units,
      this.life.water.group,
      this.streetLights.group,
      this.streetProps.group,
      this.garbage.mesh,
      this.life.group,
    ];
    // Names for debugging (the test API's render breakdown).
    const named: [{ name: string }, string][] = [
      [this.terrain.group, 'terrain'],
      [this.water.mesh, 'water'],
      [this.roads.group, 'roads'],
      [this.zones.group, 'zones'],
      [this.buildings.group, 'buildings'],
      [this.civics.group, 'civics'],
      [this.vehicles.group, 'vehicles'],
      [this.icons.points, 'icons'],
      [this.garbage.mesh, 'garbage'],
      [this.effects.group, 'effects'],
      [this.coverageMap.group, 'coverageMap'],
      [this.traffic.group, 'traffic'],
      [this.pedestrians.group, 'pedestrians'],
      [this.disasters.group, 'disasters'],
      [this.transit.group, 'transit'],
      [this.railVehicles.group, 'railVehicles'],
      [this.ports.group, 'ports'],
      [units, 'units'],
      [battle, 'battle'],
      [supers, 'supers'],
      [atom, 'atom'],
      [this.life.group, 'life'],
      [this.silly.group, 'silly'],
      [this.dig.group, 'dig'],
      [this.home.group, 'home'],
      [this.high.group, 'high'],
      [this.streetLights.group, 'streetLights'],
      [this.streetProps.group, 'streetProps'],
      [this.routeTint.group, 'routeTint'],
      [this.ghost.group, 'ghost'],
      [this.trees.group, 'trees'],
    ];
    for (const [o, name] of named) o.name = name;
    // Trees by buildings (the forest's under them, a hand-made model's garden trees): every
    // tree region the lot or site touches is rebuilt when it changes, moves or goes.
    const touch = (at: Ground) => this.touchTrees(at);
    const sites = new Map<number, { x: number; z: number; r: number }>();
    for (const c of world.civics.values()) sites.set(c.id, siteOf(c));
    world.onCivics((changed, removed) => {
      for (const id of changed) {
        const c = world.civics.get(id);
        if (!c) continue;
        // Moved: where it stood, too.
        const was = sites.get(id);
        if (was && (was.x !== c.x || was.z !== c.z)) touch(was);
        const now = siteOf(c);
        sites.set(id, now);
        touch(now);
      }
      for (const id of removed) {
        const was = sites.get(id);
        if (was) touch(was);
        sites.delete(id);
      }
    });
    const lots = new Map<number, { x: number; z: number; r: number }>();
    for (const b of world.buildings.values()) lots.set(b.id, lotOf(b));
    world.onBuildings((changed, removed) => {
      for (const id of changed) {
        const b = world.buildings.get(id);
        if (!b) continue;
        // Moved (an upgrade onto a smaller lot): where it stood, too.
        const was = lots.get(id);
        if (was && (was.x !== b.x || was.z !== b.z)) touch(was);
        const now = lotOf(b);
        lots.set(id, now);
        touch(now);
      }
      // A building that goes takes its garden trees with it.
      for (const id of removed) {
        const at = lots.get(id);
        if (at) touch(at);
        lots.delete(id);
      }
    });
    // Another model on a building the city changed nothing about (a player's own or a war one that has come, a
    // neighbour's look): its garden trees go with it.
    this.buildings.onRedrawn = (b) => touch(lotOf(b));
    this.civics.onRedrawn = (c) => touch(siteOf(c));
    world.onNet((c) => {
      if (c.segments.size) this.terrain.roadsChanged(c.segments);
    });
    world.onNet((c) => {
      const pts: { x: number; z: number }[] = [];
      for (const id of c.segments) {
        const s = world.netState.segments.get(id);
        if (!s) continue;
        const a = world.netState.nodes.get(s.a);
        const b = world.netState.nodes.get(s.b);
        if (a) pts.push(a);
        if (b) pts.push(b);
        pts.push({ x: s.cx, z: s.cz });
      }
      for (const id of c.nodes) {
        const n = world.netState.nodes.get(id);
        if (n) pts.push(n);
      }
      if (pts.length) this.trees.rebuildAround(pts, true);
    });
    // Earthworks (M13): everything laid on the ground follows it.
    world.onTerrain((box) => {
      this.terrain.refresh(box);
      this.roads.refresh(box);
      this.zones.refresh(box);
      this.streetProps.refresh(box);
      this.trees.rebuildBox(box);
    });

    this.controller = new CameraController(this.camera, canvas, (x, z) => world.heightAt(x, z));
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // A phone may take the GPU's context away under memory pressure (M49). three.js brings back what
    // it still holds; the meshes whose arrays were let go after upload (release.ts) are built again.
    canvas.addEventListener('webglcontextlost', () => (this.blind = true));
    canvas.addEventListener('webglcontextrestored', () => {
      this.blind = false;
      this.asked.clear();
      this.redrawReleased();
    });
  }

  /** Put up the city's buildings, and plant the trees among them: their models are here. */
  raise(): void {
    this.buildings.raise();
    this.civics.raise();
    this.trees.rebuildAll();
  }

  /** The GPU's context has been taken away, and nothing can be drawn until it is given back. */
  blind = false;
  /** The same at once, before the page has been told. */
  private get gone(): boolean {
    return this.renderer.getContext().isContextLost();
  }

  /** Times the GPU's context came back (M49; tests). */
  contextRestores = 0;

  /** Build again every mesh whose arrays were let go once uploaded (the context came back, M49). */
  redrawReleased(): void {
    this.contextRestores++;
    this.buildings.redrawAll();
    this.civics.chunks.reset();
    this.life.park.redraw();
    this.roads.redrawAll();
    this.shadowAt = -1;
  }

  /** Car, zoned or civic building under a screen position. */
  pick(
    clientX: number,
    clientY: number,
  ): {
    kind: 'building' | 'civic' | 'car' | 'walker' | 'road' | 'stop' | 'beach' | 'park';
    id: number;
  } | null {
    const ground = this.controller.screenToGround(clientX, clientY);
    // (What is out in the street is picked by the ground it is on: not through the tower in front of it.)
    const heights = { buildings: this.buildings.heights, civics: this.civics.heights };
    if (ground && inSight(this.world, heights, this.camera.position, ground)) {
      const walker = this.pedestrians.walkerAt(ground.x, ground.z, 1.4);
      if (walker) return { kind: 'walker', id: walker.id };
      const car = this.traffic.carAt(ground.x, ground.z, 3.5);
      if (car) return { kind: 'car', id: car.id };
      // Bus and tram stops (M20), for their line.
      const stop = this.transit.stopAt(ground.x, ground.z);
      if (stop !== null) return { kind: 'stop', id: stop };
    }
    const cam = this.camera.position;
    const end = ground ?? cam.clone().add(new Vector3(0, -1, 0));
    const dir = end.clone().sub(cam);
    const len = dir.length();
    dir.normalize();
    for (let t = 0; t <= len + 1; t += 1.5) {
      const x = cam.x + dir.x * t;
      const y = cam.y + dir.y * t;
      const z = cam.z + dir.z * t;
      const c = this.world.civicAt(x, z);
      if (c && y <= c.y + this.civics.topAt(c, x, z) + 0.5) return { kind: 'civic', id: c.id };
      const b = this.world.buildingAt(x, z, -0.5);
      if (b && y <= b.y + (this.buildings.heights.get(b.id) ?? 5) + 0.5)
        return { kind: 'building', id: b.id };
      const p = this.life.park.at(x, y, z);
      if (p !== null) return { kind: 'park', id: p };
    }
    // Roads (M19): the one under the cursor, for its traffic and one-way and junction controls.
    if (ground) {
      const net = this.world.net;
      const hit = net.nearestSegment(ground, 20);
      if (hit && hit.d <= net.halfWidth(hit.seg) + 1) return { kind: 'road', id: hit.seg };
      const sand = this.world.beachAt(ground.x, ground.z);
      if (sand !== null) return { kind: 'beach', id: sand };
    }
    return null;
  }

  /**
   * What a finger's tap at a screen position means: what is under it, or, on bare ground, the
   * nearest thing within `reach` px (a finger is wider than the small things it taps; a building
   * or a vehicle before a road).
   */
  pickNear(clientX: number, clientY: number, reach = FINGER_REACH): ReturnType<GameRenderer['pick']> {
    const exact = this.pick(clientX, clientY);
    if (exact) return exact;
    let road: ReturnType<GameRenderer['pick']> = null;
    for (const r of [reach / 2, reach])
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const hit = this.pick(clientX + Math.cos(a) * r, clientY + Math.sin(a) * r);
        if (hit && hit.kind !== 'road') return hit;
        road ??= hit;
      }
    return road;
  }

  /** Building under a screen position: marches the view ray and tests lot boxes by height. */
  pickBuilding(clientX: number, clientY: number): number | null {
    const ground = this.controller.screenToGround(clientX, clientY);
    const cam = this.camera.position;
    const end = ground ?? cam.clone().add(new Vector3(0, -1, 0));
    const dir = end.clone().sub(cam);
    const len = dir.length();
    dir.normalize();
    for (let t = 0; t <= len + 1; t += 1.5) {
      const x = cam.x + dir.x * t;
      const y = cam.y + dir.y * t;
      const z = cam.z + dir.z * t;
      const b = this.world.buildingAt(x, z, -0.5);
      if (b && y <= b.y + (this.buildings.heights.get(b.id) ?? 5) + 0.5) return b.id;
    }
    return null;
  }

  /**
   * Is a building in front of the ground at a place on the screen (-1 to 1 across and up)? For the
   * street names, which are chosen a few times a second: coarser than a pick, and it reads no layout.
   */
  buildingOver(nx: number, ny: number): boolean {
    const cam = this.camera.position;
    const dir = new Vector3(nx, ny, 0.5).unproject(this.camera).sub(cam).normalize();
    if (dir.y > -0.01) return false;
    for (let t = 2; t < 2000; t += 2) {
      const x = cam.x + dir.x * t;
      const y = cam.y + dir.y * t;
      const z = cam.z + dir.z * t;
      if (y <= this.world.heightAt(x, z)) return false;
      const c = this.world.civicAt(x, z);
      if (c && insideBulk(modelBulk(this.civics.model(c)), c, buildingYaw(c), x, y, z)) return true;
      const b = this.world.buildingAt(x, z);
      if (b && insideBulk(modelBulk(this.buildings.model(b)), b, buildingYaw(b), x, y, z)) return true;
    }
    return false;
  }

  /** Is (x, z) inside a building lot? Keeps trees off lots. */
  onBuilding(x: number, z: number): boolean {
    return this.world.buildingAt(x, z, 1) !== null;
  }

  /** The quality's pixel ratio and its cap on the drawing buffer's pixels (M49). */
  private wantedRatio = 1;
  private maxPixels = Infinity;

  /** The pixel ratio to draw at: the quality's, at most the screen's, within `maxPixels`. */
  private pixelRatioNow(): number {
    // A photo being saved at a few times the screen's resolution (M16) keeps its own while it's drawn.
    if (this.captureRatio !== null) return this.captureRatio;
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const cap = Number.isFinite(this.maxPixels) ? Math.sqrt(this.maxPixels / Math.max(1, w * h)) : Infinity;
    // Rounded so a resize by a pixel or two doesn't rebuild the post targets.
    const wanted = this.resting ? RESTING : (this.streetRatio ?? this.wantedRatio);
    return Math.round(Math.min(window.devicePixelRatio || 1, wanted, cap) * 100) / 100;
  }

  resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    // Turning a phone changes nothing in pixels, but a tablet's window may grow past the cap.
    const ratio = this.pixelRatioNow();
    if (this.renderer.getPixelRatio() !== ratio) this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** The trees on and round a lot or site are planted again. */
  private touchTrees(at: Ground): void {
    for (const [dx, dz] of [
      [0, 0],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      this.treePoints.push({ x: at.x + dx * at.r, z: at.z + dz * at.r });
  }

  /**
   * Kit buildings were made that something here stood waiting for: it is drawn again, garden trees and all.
   * `all`: some can't be made at all, so every building chooses its look again.
   */
  modelsCame(all = false): void {
    this.buildings.modelsCame(all);
    this.civics.modelsCame(all);
  }

  /** Build every building mesh the view needs now, rather than a chunk a frame (tests, screenshots). */
  flushBuildings(): void {
    this.buildings.flushAll();
    this.civics.update(this.camera.position, this.buildings.range, true);
    // Garden trees of buildings just built, too (normally planted within half a second).
    if (this.treePoints.length) this.trees.rebuildAround(this.treePoints);
    this.treePoints = [];
    this.trees.flushPending();
  }

  setShadows(on: boolean): void {
    this.shadowAt = -1;
    this.renderer.shadowMap.enabled = on;
    this.lighting.sun.castShadow = on;
  }

  get shadowsOn(): boolean {
    return this.renderer.shadowMap.enabled;
  }

  /** Graphics settings: resolution, shadows and their detail, draw distance, crowd sizes. */
  applyGraphics(g: {
    pixelRatio: number;
    maxPixels: number;
    trees: number;
    water: 0 | 1;
    effects: number;
    lodGap: number;
    lodDistance: number;
    shadows: boolean;
    shadowMap: number;
    fogScale: number;
    treeDetail: number;
    crowd: number;
    post: PostSettings;
    cascades: 1 | 2;
    ground: 0 | 1;
    closeShadowHz: number;
    units: UnitQuality;
    quality: Quality;
  }): void {
    this.closeShadowEvery = g.closeShadowHz > 0 ? 1 / g.closeShadowHz : 0;
    this.groundDetail = g.ground;
    this.lighting.shadow.splitRatio = g.cascades === 2 ? 2.2 : Infinity;
    this.post.settings = { ...(this.postOverride ?? g.post) };
    this.wantedRatio = g.pixelRatio;
    this.maxPixels = g.maxPixels;
    const ratio = this.pixelRatioNow();
    if (this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.resize();
    }
    // Phone (M49): half the trees, one gentle swell on the water, fewer smoke puffs, stale chunks
    // built again less often.
    if (this.trees.density !== g.trees) {
      this.trees.density = g.trees;
      this.trees.rebuildAll();
    }
    this.water.simple = g.water === 0;
    this.effects.scale = g.effects;
    this.buildings.chunks.gapScale = g.lodGap;
    // A slow device builds stale chunks and tree regions a few times a second, not every frame.
    this.buildings.chunks.staleEvery = g.lodGap > 1 ? 200 : 0;
    for (const c of [this.buildings.chunks, this.civics.chunks]) c.spare = g.lodGap > 1 ? SPARE : Infinity;
    this.trees.regionsAFrame = g.lodGap > 1 ? 1 : 2;
    this.buildings.siteEvery = g.lodGap > 1 ? 250 : 0;
    this.setShadows(g.shadows);
    const shadow = this.lighting.shadow;
    if (shadow.mapSize.x !== g.shadowMap) {
      shadow.mapSize.set(g.shadowMap, g.shadowMap);
      shadow.map?.dispose();
      shadow.map = null;
      this.shadowAt = -1;
    }
    this.fogScale = g.fogScale;
    // Coarser pixels show less: the levels of detail hand over sooner (High at 2× is the full range).
    this.buildings.lodScale = Math.max(0.45, Math.pow(ratio / 2, 0.7)) * g.lodDistance;
    this.trees.lodDistance = g.treeDetail;
    this.pedestrians.crowd = g.crowd;
    this.weather.drops = Math.round(9000 * g.crowd);
    this.traffic.maxCars = Math.round(360 * g.crowd);
    this.unitQuality = g.units;
    if (this.war) this.war.quality = g.units;
    this.life.setQuality(g.quality);
    this.dig.setQuality(g.quality);
    this.home.setQuality(g.quality);
    this.high.setQuality(g.quality);
    // (Two triangles each, in one draw: a phone has enough for every boat it draws, and no more.)
    this.vehicleLights.pools.most = g.quality === 'phone' || g.quality === 'low' ? 64 : 256;
  }

  /**
   * Photo mode on or off (M16): hides what isn't part of the city (problem icons, the tool ghost and
   * selection, route and coverage ribbons, the other players' cursors), and lets the camera come lower and closer.
   */
  setPhoto(view: PhotoView | null): void {
    if (view && !this.photo) this.hideMarks(true);
    else if (!view && this.photo) {
      this.hideMarks(false);
      this.camera.fov = DEFAULT_FOV;
      this.lens.dispose();
    }
    // (The mates' cursors, names and what is in their hands.)
    this.presence.shown = !view;
    this.photo = view;
    this.controller.photo = !!view;
  }

  /** What is drawn over the city but isn't part of it: gone, or back as it was. */
  private hideMarks(away: boolean): void {
    if (away) {
      this.hidden = [
        this.icons.points,
        this.ghost.group,
        this.routeTint.group,
        this.coverageMap.group,
        this.zones.group,
        ...this.life.festivals.signs,
        ...this.life.water.marks,
      ].map((obj) => ({ obj, was: obj.visible }));
      for (const h of this.hidden) h.obj.visible = false;
    } else {
      for (const h of this.hidden) h.obj.visible = h.was;
      this.hidden = [];
    }
  }

  /** Down in the street (src/street): how the city is drawn from there, or null up here. */
  private street: StreetLook | null = null;
  /** Whoever else has lamps to light after dark (friends' cars down in the street). */
  readonly lampsToo = new Set<(lights: VehicleLights) => void>();

  /**
   * The player goes down into the street, or comes back up: the map's marks go, blocks are put together a slice
   * a frame as they come near, the haze is nearer and shadows are for what is close by.
   */
  setStreet(look: StreetLook | null): void {
    if (!look === !this.street) {
      this.street = look;
      return;
    }
    this.street = look;
    this.hideMarks(!!look);
    this.lighting.closeUp(!!look);
    this.weather.street = !!look;
    this.terrain.inSquares(!!look);
    const { view } = this;
    this.traffic.view = look && { eye: this.camera.position, sees: (x, y, z, r) => view.sees(x, y, z, r) };
    for (const c of [this.buildings.chunks, this.civics.chunks]) c.slice = look?.slice ?? 0;
    if (!look) this.camera.fov = DEFAULT_FOV;
    this.sharpness(null);
  }

  /**
   * Nothing of the city is seen (the player is in a room, which fills the screen): it goes on, but isn't drawn, and
   * what the picture is made in is given back meanwhile. `frame` draws nothing until this is off again.
   */
  rest(on: boolean): void {
    if (this.resting === on) return;
    this.resting = on;
    if (on) this.post.dispose();
    this.resize();
  }
  resting = false;

  /** Once the city has been drawn so many times more; a page out of sight, which draws nothing, isn't waited for. */
  drawn(frames: number): Promise<void> {
    return new Promise((done) => {
      const one = { left: frames, done };
      this.waiting.push(one);
      setTimeout(() => {
        this.waiting = this.waiting.filter((w) => w !== one);
        done();
      }, 900);
    });
  }
  private waiting: { left: number; done: () => void }[] = [];

  /** Pixels to a CSS pixel in the street, as fine as the device keeps up with; null: the quality's own. */
  sharpness(ratio: number | null): void {
    if (this.streetRatio === ratio) return;
    this.streetRatio = ratio;
    this.resize();
  }
  private streetRatio: number | null = null;

  /** Scene groups hidden in photo mode (tests check nothing of the interface is drawn). */
  get photoHidden(): string[] {
    return this.photo
      ? ['icons', 'ghost', 'routeTint', 'coverageMap', ...(this.photo.zones ? [] : ['zones'])]
      : [];
  }

  /**
   * The view as a PNG at `scale` times the screen's resolution (M16): the frame is drawn again at
   * that size and read straight from the canvas, so nothing of the interface can be in it.
   */
  capture(scale: number): { blob: Promise<Blob | null>; width: number; height: number } {
    const prev = this.renderer.getPixelRatio();
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const gl = this.renderer.getContext();
    const maxSide = Math.min(
      this.renderer.capabilities.maxTextureSize,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,
    );
    // Up to `scale` × the screen's pixels, within what the GPU can hold (and ~36 MP).
    let ratio = (window.devicePixelRatio || 1) * scale;
    ratio = Math.min(ratio, maxSide / Math.max(w, h), Math.sqrt(36e6 / (w * h)));
    // (`resize` keeps the phone preset's cap on the pixel ratio since M49: the photo's ratio holds over it.)
    this.captureRatio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.resize();
    this.frame(0);
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    // toBlob copies the canvas as it is now, so the size can go back straight away.
    const blob = new Promise<Blob | null>((res) => this.canvas.toBlob(res, 'image/png'));
    this.captureRatio = null;
    this.renderer.setPixelRatio(prev);
    this.resize();
    return { blob, width: size.x, height: size.y };
  }

  /**
   * One frame from another camera, for the timelapse (M45): drawn through the ordinary pipeline from
   * `pose` at the frame's own shape (`w` × `h`, whatever the screen's), with the interface's marks
   * hidden as photo mode hides them, copied into `into`, and the player's camera put back before the
   * frame they see is drawn. Nothing is resized (the post pipeline's targets stay as they are).
   */
  captureView(
    pose: CameraPose,
    into: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
    hour: number | null = null,
  ): void {
    let back: (() => void) | null = null;
    const hide = new Set(['icons', 'ghost', 'routeTint', 'coverageMap', 'zones']);
    const was = [
      ...this.scene.children.filter((k) => hide.has(k.name) || k === this.presence.group),
      ...this.life.festivals.signs,
      ...this.life.water.marks,
    ].map((k) => [k, k.visible] as const);
    for (const [k] of was) k.visible = false;
    const overlay = this.terrain.uniforms.uOverlayOn.value;
    this.terrain.uniforms.uOverlayOn.value = 0;
    const aspect = this.camera.aspect;
    this.hourOverride = hour;
    try {
      back = this.controller.lend(pose);
      // Drawn at the frame's shape across the whole canvas, then copied at that shape: on a phone held
      // upright the picture is squeezed into the canvas and comes out right in the copy.
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      // Shadows fitted to this view (and again to the player's on their next frame).
      this.shadowAt = -Infinity;
      if (this.war) this.war.atom.capturing = true;
      this.frame(0);
      into.drawImage(this.canvas, 0, 0, this.canvas.width, this.canvas.height, 0, 0, w, h);
    } finally {
      if (this.war) this.war.atom.capturing = false;
      this.hourOverride = null;
      this.shadowAt = -Infinity;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      back?.();
      for (const [k, v] of was) k.visible = v;
      this.terrain.uniforms.uOverlayOn.value = overlay;
    }
  }

  /** War has come to this city, and what draws it is here. */
  bringWar(Picture: typeof WarPicture): void {
    if (this.war) return;
    this.war = new Picture(this.world, this.terrain, this.calm, this.warPlaces, this.vehicleLights);
    if (this.unitQuality) this.war.quality = this.unitQuality;
    this.war.atom.onBlast = (stopped) => this.onBlast?.(stopped);
  }

  /** A photo's pixel ratio while it is drawn (M16), over the screen's capped one. */
  private captureRatio: number | null = null;
  /** An hour to light the frame at instead of the city's (the timelapse's frames are all by day). */
  private hourOverride: number | null = null;
  /** Dev pictures: the hour to light the scene at, whatever the clock says (the map editor's stands still). */
  studioHour: number | null = null;
  /** What the frame's camera sees: buildings in the picture are built first. */
  private view = new View();
  /** When the shadow maps were last drawn (s of frame time). */
  private shadowAt = -1;
  /** Seconds between shadow map redraws close up (0: every frame; the graphics quality's). */
  closeShadowEvery = 0;
  /** Groups whose meshes cast in the near shadow cascade only (marked once each). */
  private nearShadowsOnly: Object3D[] = [];
  /** The country's fields, hedgerows and paths and the street furniture (M27): 0 off, 1 on. */
  groundDetail: 0 | 1 = 1;
  private nearMarked = new WeakSet<Object3D>();
  /** Dev: post settings to keep whatever the graphics settings say (test API `setPost`). */
  postOverride: PostSettings | null = null;
  /** How far shadows reach into the view, in camera distances, and at least (m) (M26). */
  shadowReach = 3.2;
  shadowFloor = 500;
  /** Dev: a tone mapping and exposure to try (test API `setTone`). */
  toneOverride: { mapping: 'aces' | 'neutral' | 'agx' | 'none'; exposure: number } | null = null;
  /** The frame after the scene is drawn: ambient occlusion, glow at night, tone mapping (M26). */
  readonly post = new PostPipeline();
  /** Photo mode's lens reads the finished frame from here when the post pipeline runs. */
  private lensInput: WebGLRenderTarget | null = null;

  /** The land's own light, water and seasons (City Life), by its climate: the map editor can change that. */
  private wearLand(look: WeatherLook): void {
    const climate = this.world.stats.weather.climate;
    const land = LAND_LOOK[climate];
    if (climate !== this.landClimate) {
      this.landClimate = climate;
      this.lighting.land = land.light;
      this.water.setLand(land.water);
    }
    if (land.seasons) look.season = landSeason(land, look.season, look.winter);
  }
  private landClimate: ClimateId | null = null;

  /** Wheels, sails, hands and flags, at the display clock's time and in the weather on show (render/turning.ts). */
  private turnBuildings(dt: number, windWay: number, hour?: number): void {
    const { turns } = this.buildings;
    const { kind, strength } = this.weather.look;
    const tick = this.world.displayTick;
    turns.time.frame(tick, dt, breeze(kind, strength, tick), windWay, this.calm.rest, hour);
    turns.tell();
  }

  /**
   * The shaders the first picture is drawn with, asked for together while the city's blocks are put together. three
   * asks for one, holds the page still until the chip has it, and only then asks for the next, 25 times over.
   */
  private readonly asked = new Set<string>();
  askForShaders(): void {
    const list: Drawn[] = [];
    this.scene.traverseVisible((o: Drawn) => {
      // (What has no shape yet, or none of it to show, is asked for when it has.)
      const g = o.geometry;
      if (!g?.attributes.position || !g.drawRange.count || !o.material || o.count === 0) return;
      const kind = [...[o.material].flat().map((m) => m.uuid), !!o.isInstancedMesh, !!o.instanceColor].join();
      if (this.asked.has(kind)) return;
      this.asked.add(kind);
      list.push(o);
    });
    const all = new Object3D();
    all.traverse = (fn) => list.forEach(fn);
    this.renderer.compile(all, this.camera, this.scene);
  }

  frame(dt: number): void {
    this.time += dt;
    const p = this.photo;
    if (p) {
      this.camera.fov = p.fov;
      this.zones.group.visible = p.zones;
    }
    this.calm.frame(this.world.displayTick);
    this.controller.update(dt);
    // Data maps are read in flat daylight, whatever the time; photo mode can pick its own hour.
    const hour =
      this.terrain.uniforms.uOverlayOn.value > 0.5
        ? 13
        : (p?.hour ?? this.hourOverride ?? this.studioHour ?? hourOfDay(this.world.displayTick));
    const l = this.lighting;
    const bufH0 = this.renderer.getDrawingBufferSize(this.tmpSize).y;
    const pxm = bufH0 / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    // Data maps are read in clear weather too.
    const mapOn = this.terrain.uniforms.uOverlayOn.value > 0.5;
    const base = worldLook(this.world);
    const look = frameLook(base, this.weatherOverride, p ? photoWeather(p, base) : null, mapOn);
    this.wearLand(look);
    const windWay = windAngle(this.world.options.seed, this.world.displayTick);
    this.weather.update(
      dt,
      this.time,
      look,
      this.controller.target,
      this.controller.current.distance,
      pxm,
      this.camera.position,
    );
    this.turnBuildings(dt, windWay, p?.hour ?? this.hourOverride ?? undefined);
    l.update(hour);
    l.groundBounce(this.weather.look.season, this.weather.look.snow);
    l.applyWeather(this.weather);
    l.farLowSun(this.controller.current.distance);
    // Shadows reach a few camera distances into the view, over the ground there (M26).
    const dist = this.controller.current.distance;
    const t = this.controller.target;
    let lo = Infinity;
    let hi = -Infinity;
    const span = dist * 1.6 + 100;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const h = this.world.heightAt(t.x + (i / 3) * span, t.z + (j / 3) * span);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    l.follow(
      this.camera.position,
      this.camera.far,
      lo - 4,
      hi + SHADOW_TOP,
      this.street?.shadows ?? Math.max(this.shadowFloor, dist * this.shadowReach),
    );
    // The shadow maps from far off barely change between frames: drawn again 30 times a second
    // there, 60 at middle distance, close up every frame at High and 60 times a second at Medium
    // (M26; M28, the cost switch for Medium's street level).
    const every = dist > 1500 ? 1 / 30 : dist > 600 ? 1 / 60 : this.closeShadowEvery;
    l.shadow.autoUpdate = false;
    if (this.time - this.shadowAt >= every || this.time < this.shadowAt) {
      l.shadow.needsUpdate = true;
      this.shadowAt = this.time;
    }
    for (const g of this.nearShadowsOnly)
      g.traverse((o) => {
        if (this.nearMarked.has(o)) return;
        this.nearMarked.add(o);
        castNearOnly(o, l.shadow);
      });
    // Fog, rain and snow close the view in; heat hazes the distance (M22).
    const reach = this.fogScale * (this.street?.haze ?? 1);
    const fog = fogRange(dist, reach, this.weather.fog, this.weather.haze);
    l.fog.near = fog.near;
    l.fog.far = fog.far;
    this.renderer.toneMappingExposure = l.exposure(dist) * (1 - 0.12 * this.weather.overcast);
    const tone = this.toneOverride;
    if (tone) {
      this.renderer.toneMapping = {
        aces: ACESFilmicToneMapping,
        neutral: NeutralToneMapping,
        agx: AgXToneMapping,
        none: NoToneMapping,
      }[tone.mapping];
      this.renderer.toneMappingExposure *= tone.exposure;
    }
    this.terrain.update(this.time, !!this.photo, this.renderer.getPixelRatio());
    this.zones.light(l.light);
    // Blacked out by a friend's tower (M37): the city's windows go dark, but for a few candles.
    // (And put out by its mayor, to send a flying saucer away: the street lamps too.)
    const out = this.silly.lights;
    const dark = (this.world.stats.war?.supers?.blackout ? 0.15 : 1) * out;
    const view = this.view.from(this.camera);
    this.buildings.paintwork.season = seasonNow(this.world);
    this.buildings.update(l.night * dark, this.camera.position, view);
    this.civics.update(this.camera.position, this.buildings.range, false, view);
    this.vehicleLights.night = l.night;
    this.vehicleLights.town = dark;
    this.vehicleLights.begin(this.time);
    this.street?.lamps?.(this.vehicleLights);
    for (const lit of this.lampsToo) lit(this.vehicleLights);
    const t0 = performance.now();
    this.vehicles.update(this.world.displayTick);
    this.traffic.update(this.world.displayTick);
    // What everything on the roads costs (M19: following and giving way), smoothed. Whoever comes
    // first at a tick moves them all.
    this.trafficMs = this.trafficMs * 0.9 + (performance.now() - t0) * 0.1;
    this.pedestrians.update(this.world.displayTick, this.controller.current);
    this.streetLights.update(l.night * out, this.controller.current.distance);
    this.transit.update(this.world.displayTick);
    this.railVehicles.update(this.world.displayTick);
    this.crossings.update(this.world.displayTick, this.railVehicles.closed);
    this.ports.update(this.world.displayTick, this.time);
    this.war?.units.update(this.world.displayTick, this.camera.position, l.night, this.time);
    // The town clears the streets where a battle is being fought.
    const cleared = this.battleStreets.update(this.war?.units.field ?? NO_FIGHTERS, this.world.displayTick);
    if (cleared) this.pedestrians.closedStreets = this.battleStreets.streets;
    // City Life: a street is closed for a festival or a match too, and people walk there from home. And the High
    // Street is closed to cars for good.
    const { festivals } = this.life;
    const walked = this.world.closedToCars();
    if (festivals.takeStreetsMoved() || cleared || walked !== this.walked) {
      const paved = walked === this.walked ? undefined : walked;
      this.walked = walked;
      const closed = festivals.closedWith(this.battleStreets.streets);
      this.traffic.flow.closeStreets(walked.size ? new Set([...closed, ...walked]) : closed, paved);
    }
    this.pedestrians.guests = festivals.guests;
    this.icons.update(this.time, this.buildings.heights, this.civics.heights);
    this.garbage.update();
    // Small things out of both passes from where they'd be specks (M26): piles of bags a metre
    // high, and the shadows of lamp posts.
    this.garbage.mesh.visible = dist < 1400;
    this.garbage.mesh.castShadow = dist < 500;
    this.streetLights.postShadows = dist < 450;
    this.streetProps.update(dist, this.groundDetail > 0);
    // The country's fields and paths fade out on the way to the whole-city view, where they'd be
    // a few per cent of shading for a millisecond of the GPU's time (M27).
    this.terrain.uniforms.uGroundDetail.value = this.groundDetail * (1 - smoothstep(1600, 2400, dist));
    const bufH = this.renderer.getDrawingBufferSize(this.tmpSize).y;
    this.vehicleLights.setScale(bufH / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    const pxPerMetre = bufH / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    // Smoke, dust and flood water aren't lights: they take the light of the hour (M26).
    const smokeLight = 0.35 + 0.65 * l.light;
    this.effects.update(this.time, pxPerMetre, windWay, smokeLight);
    this.disasters.update(dt, this.world.displayTick, pxPerMetre, smokeLight);
    this.war?.battle.update(this.time, pxPerMetre, smokeLight);
    this.war?.supers.update(this.time);
    this.war?.atom.update(this.time, this.world.displayTick, this.camera, l, this.controller, windWay);
    this.life.water.ships = this.ports.sailing;
    const frame = {
      time: this.time,
      tick: this.world.displayTick,
      camera: this.camera,
      distance: dist,
      night: l.night,
      pxPerMetre,
      look: this.weather.look,
      mapOn,
    };
    this.life.update(frame);
    this.silly.update(frame);
    this.dig.update(frame);
    this.home.update(frame);
    this.high.update(frame);
    // (On the roads and the rails, in the air and on the water: that is all of them.)
    this.vehicleLights.end();
    // The bomb's flash brightens the whole frame for a moment (M40), and its blast shakes the camera.
    if (this.war) this.renderer.toneMappingExposure *= 1 + 2.4 * this.war.atom.flash;
    this.camera.position.add(this.disasters.shake);
    if (this.war) this.camera.position.add(this.war.atom.shake);
    // Trees under new buildings: rebuilt at most twice a second.
    if (this.treePoints.length && this.time - this.treeRebuildAt > 0.5) {
      this.treeRebuildAt = this.time;
      this.trees.rebuildAround(this.treePoints);
      this.treePoints = [];
    }
    this.trees.update();
    this.trees.updateLod(this.camera.position.x, this.camera.position.y, this.camera.position.z);
    this.water.update(this.time);
    this.water.setLight(l, this.weather.overcast, pxPerMetre);
    if (this.resting || this.gone) return;
    // (The first picture: what has come into it since.)
    if (!this.lastStats.calls) this.askForShaders();

    this.renderer.info.reset();
    // Photo mode draws through its lens when it has anything to do.
    const lensOn = p && (p.dof > 0 || p.tiltShift > 0 || p.grade !== 'natural');
    // Occlusion where things meet, strong close up and gone by the whole-city view; its reach
    // grows with the view. Glow at night.
    const d = this.controller.current.distance;
    // (In a haunted house, say: as dark in there at noon as at midnight.)
    const { stage } = this;
    const scene = stage ?? this.scene;
    if (stage) this.renderer.toneMappingExposure = 1;
    const post = {
      ao: 1 - Math.min(1, Math.max(0, (d / this.post.settings.aoFar - 0.42) / 0.58)),
      aoRadius: Math.min(7, Math.max(1.4, d * 0.012)),
      // Stronger from far off, where a lit window is a pixel and the glow is what makes it twinkle.
      glow: stage ? 0 : l.night * (1 + 0.8 * Math.min(1, Math.max(0, (d - 500) / 1500))),
      fog,
    };
    // Through the post pipeline only when an effect is on now; otherwise straight to the screen,
    // which looks the same (both tone-map in the materials) and costs less (M26).
    const occlusion = this.post.settings.aoSamples > 0 && post.ao > 0.01;
    const glow = this.post.settings.glow && post.glow > 0.01;
    if (lensOn) {
      const size = this.renderer.getDrawingBufferSize(this.tmpSize);
      if (!this.lensInput || this.lensInput.width !== size.x || this.lensInput.height !== size.y) {
        this.lensInput?.dispose();
        this.lensInput = new WebGLRenderTarget(size.x, size.y, { depthBuffer: false });
      }
      this.post.render(this.renderer, scene, this.camera, post, this.lensInput);
      this.lens.renderFrom(this.renderer, this.lensInput.texture, this.post.depth!, this.camera, p, true);
    } else if (occlusion) this.post.render(this.renderer, scene, this.camera, post);
    else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, this.camera);
      // Glow alone (night, from far off): laid over the finished screen.
      if (glow) this.post.glowOver(this.renderer, post.glow);
    }
    const info = this.renderer.info;
    const stats = { calls: info.render.calls, triangles: info.render.triangles };
    if (this.tiltShiftOn && !p) {
      const d = this.controller.current.distance;
      this.tiltShift.apply(this.renderer, Math.min(1, Math.max(0, (520 - d) / 380)));
    }
    this.lastStats = {
      calls: stats.calls,
      triangles: stats.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      trees: this.trees.instanceCount,
      icons: this.icons.count,
      vehicles: this.vehicles.positions.size,
      fires: this.effects.fires,
      cars: this.traffic.count,
      trafficMs: Math.round(this.trafficMs * 100) / 100,
      walkers: this.pedestrians.count,
      lamps: this.streetLights.count,
      night: this.lighting.night,
      disasters: { ...this.disasters.stats },
      buses: this.transit.busCount,
      rail: { ...this.railVehicles.counts },
      ports: { ...this.ports.counts },
      units: { ...(this.war?.units.counts ?? NO_UNITS) },
      smoke: this.effects.smokeParticles,
      atom: { ...(this.war?.atom.stats ?? NO_BOMB) },
    };
    for (const w of this.waiting) if (--w.left <= 0) w.done();
    this.waiting = this.waiting.filter((w) => w.left > 0);
  }
}

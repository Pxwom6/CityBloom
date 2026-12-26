/**
 * Life on the water on screen (City Life, feature 4; docs/plans/city-life-parts.md): ferries along their
 * lines' `path`, the beach's sand, parasols and swimmers, the marina's boats, anglers, sails in the bay and
 * ducks. The city's own come from its lines, its civic buildings and `ClientWorld.beach`; the sails, the odd
 * rowing boat and the ducks are scenery, on any water with room for them. Nothing here is the sim's.
 *
 * Every kind of thing is one instanced mesh: a draw call each, and none for what isn't there.
 */
import { Color, Group, type BufferGeometry, type Object3D } from 'three';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { BEACH, MOORINGS } from '../data/waterLife';
import { GRID_CELL, GRID_RES, MAP_SIZE, SHORE_HEIGHT } from '../data/world';
import { pierBerth, type Site } from '../sim/systems/ferries';
import { windAngle } from '../sim/systems/pollution';
import { beachCrowd, shoreCrowd } from '../sim/systems/waterLeisure';
import type { CivicData } from '../sim/protocol';
import { hourOfDay } from '../sim/time';
import { pointRectDistance, type ORect } from '../sim/geom';
import {
  FERRY_HALF,
  angler,
  bather,
  beachFlag,
  beachHut,
  duck,
  ferryBoat,
  finger,
  gangway,
  lifeguard,
  motorBoat,
  parasol,
  passenger,
  pontoon,
  rowingBoat,
  sailingBoat,
  sandcastle,
  sitter,
  sunbather,
  swimmer,
} from './assets/waterModels';
import { BrushCells } from './beachBrush';
import { SandMesh, layBeach, type BeachCell, type BeachThing } from './beachScene';
import { buildingYaw } from './buildings';
import { FerryRun, GiveWay, levelFor, type FerryPose, type Ship } from './ferryRun';
import type { LifeFrame } from './life';
import type { WeatherUniforms } from './weather';
import {
  FERRY_LAMPS,
  MOORED_LAMPS,
  MOTOR_LAMPS,
  ROW_LAMPS,
  SAIL_LAMPS,
  STAGE_LAMPS,
  WARM,
  type Lamp,
  type Lit,
} from './navLights';
import { VehicleLights } from './vehicleLights';
import { Flock, Wakes, propMaterial, swell } from './waterProps';

/** What each kind may cost at a quality; 0 is off. (Ferries are always drawn: they are the city's.) */
export interface WaterQuality {
  /** People and parasols on the sand, swimmers and little boats, and ducks. */
  bathers: number;
  boats: number;
  ducks: number;
}
export const WATER_QUALITY: Record<Quality, WaterQuality> = {
  phone: { bathers: 60, boats: 12, ducks: 0 },
  low: { bathers: 80, boats: 14, ducks: 0 },
  medium: { bathers: 260, boats: 34, ducks: 16 },
  high: { bathers: 480, boats: 56, ducks: 32 },
};

/** What it drew last frame (the test API's `getWaterLife().drawn`). */
export interface WaterLifeStats {
  ferries: number;
  bathers: number;
  boats: number;
  ducks: number;
  /** Its own work a frame (ms), smoothed. */
  ms: number;
}

/** A boat's lamps are all on, or it is day. */
const LIT: Lit = { nav: 1, deck: 1 };
/** From how far off (the camera's distance, m) the small things are too small to draw. */
const FAR = { shadows: 450, people: 900, parasols: 2_600, ducks: 420, piers: 3_200 };

const C = (h: string) => new Color(h);
const WHITE = C('#ffffff');
const FLAG = { open: C('#3aa76d'), rough: C('#f0c23a'), closed: C('#d5382c') };
const HULLS = ['#f2f4f5', '#2b4a6f', '#c9423a', '#1f9e8f', '#e8b53a', '#f2f4f5', '#4a6fa5'].map(C);
const SAILS = ['#ffffff', '#fdf6e3', '#f26b5e', '#ffffff', '#5aa9d6', '#f7c948', '#ffffff'].map(C);
const COATS = ['#c94c4c', '#3f6fb5', '#e8c547', '#4f9a6a', '#e07b39', '#5a6470', '#f2f2ef'].map(C);
const DUCKS = ['#2f6b46', '#2f6b46', '#7d6248', '#f4f2ea'].map(C);

/** Round and round a patch of open water: sails on the big ones, somebody rowing on a small one. */
interface Course {
  kind: 'sail' | 'motor' | 'row';
  x: number;
  z: number;
  r: number;
  boats: number;
  /** Which way round, and a number of its own. */
  dir: 1 | -1;
  own: number;
}

interface Mooring {
  x: number;
  z: number;
  yaw: number;
  sail: boolean;
  color: Color;
  own: number;
}

interface Gangway {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  long: number;
  /** Times as wide as one to a pontoon. */
  wide?: number;
}

/** The parts of the shore's buildings that float, and who stands on them. */
interface ShoreSite {
  stages: { x: number; z: number; yaw: number }[];
  gangways: Gangway[];
  fingers: { x: number; z: number; yaw: number; long: number }[];
  moorings: Mooring[];
  anglers: { x: number; y: number; z: number; yaw: number; own: number }[];
  waiting: { x: number; y: number; z: number; yaw: number; own: number }[];
}

const hash = (a: number, b = 0): number => {
  let h = Math.imul(a + 7, 0x9e3779b1) ^ Math.imul(b + 3, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** How far round its course a boat is (rad) to where: the round bulges and narrows a little. */
function onCourse(c: Pick<Course, 'x' | 'z' | 'r' | 'own'>, a: number, out: { x: number; z: number }): void {
  const r = c.r * (0.84 + 0.16 * Math.sin(a * 2 + c.own * 9));
  out.x = c.x + Math.cos(a) * r;
  out.z = c.z + Math.sin(a) * r;
}

/**
 * The jetty from a street's end out to a building that carries on from it where the water has already begun: a
 * site begins the road's half width past its end. Null where the ground between them is dry.
 */
export function jettyTo(
  w: Pick<ClientWorld, 'net' | 'heightAt'>,
  c: Pick<CivicData, 'def' | 'x' | 'y' | 'z' | 'angle' | 'side'>,
): Gangway | null {
  const out = buildingYaw(c) - Math.PI / 2;
  const away = { x: Math.cos(out), z: -Math.sin(out) };
  const back = CIVIC.get(c.def)!.d / 2 - 0.3;
  const front = { x: c.x - away.x * back, z: c.z - away.z * back };
  const near = w.net.nearestSegment(front, 16);
  if (!near || (near.s > 0.5 && near.s < w.net.curve(near.seg).length - 0.5)) return null;
  const long = Math.hypot(front.x - near.x, front.z - near.z);
  const halfway = w.heightAt((front.x + near.x) / 2, (front.z + near.z) / 2);
  if (long < 1.5 || halfway >= SHORE_HEIGHT) return null;
  const yaw = Math.atan2(-(front.z - near.z), front.x - near.x);
  return { x: near.x, y: c.y + 0.05, z: near.z, yaw, pitch: 0, long, wide: 2 };
}

export class WaterLifeRenderer {
  readonly group = new Group();
  readonly stats: WaterLifeStats = { ferries: 0, bathers: 0, boats: 0, ducks: 0, ms: 0 };
  quality: WaterQuality = WATER_QUALITY.high;
  /** Each ferry drawn last frame, for the test API and the pictures. */
  readonly ferries: (FerryPose & { line: number })[] = [];

  private readonly glow = { value: 0 };
  private readonly mat = propMaterial(this.glow);
  private flocks!: ReturnType<WaterLifeRenderer['build']>;
  /** The meshes put together afresh every frame: all but the beach's still things. */
  private lively: Flock[] = [];
  private readonly sand: SandMesh;
  private readonly wakes = new Wakes();

  private runs: {
    run: FerryRun;
    key: string;
    ground: number;
    line: number;
    way: GiveWay;
    piers: { id: number; x: number; z: number }[];
    /** Out of service, a pier of it under water or in need of repair: its boats lie in port. */
    shut: boolean;
  }[] = [];
  /** Container ships under way (set by the renderer, from the ports'): the ferries keep out of theirs. */
  ships: readonly Ship[] = [];
  private ferryTick = 0;
  private transit = -1;
  private beachKey = '';
  private cells: BeachCell[] = [];
  /** The beach's cells nearest the view first, and where the view was when they were sorted. */
  private order: { cell: BeachCell; d: number }[] = [];
  private sortedAt = { x: Infinity, z: Infinity };
  /** How full the beach looks: people come and go, they don't appear and vanish. */
  private crowd = -1;
  /** Dirty water has emptied all of it, the clean stretches too. */
  private foul = false;
  private lastTime = 0;
  private lastTick = 0;
  private sites = new Map<number, ShoreSite>();
  private sitesKey = '';
  private civicsDirty = true;
  /** What stands on the shore, and where. */
  private shoreKey = '';
  /** Times a line's way or a building on the shore has changed. */
  private changes = 0;
  /** The buildings on the beach or right by it, and where they stand (`bySand`). */
  private onSand = new Map<number, string>();
  /** One of those has come, moved or gone since the beach's things were put down. */
  private sandDirty = false;
  /** Times they have been put down. */
  private laid = 0;
  private courses: Course[] = [];
  private coursesKey = '';
  private coursesAt = -10;
  private ponds: { x: number; z: number; n: number; own: number }[] = [];
  private pondsAt = { x: Infinity, z: Infinity, version: -1 };
  /** Where the beach brush may paint, while it is out. */
  private brush: BrushCells | null = null;

  constructor(
    protected readonly world: ClientWorld,
    weather: WeatherUniforms,
    /** Everyone's lights after dark: the boats' are among them. */
    private readonly lights = new VehicleLights(),
  ) {
    this.sand = new SandMesh(weather);
    this.group.name = 'waterLife';
    world.onCivics((changed, removed) => {
      this.civicsDirty = true;
      this.besideSand(changed, removed);
    });
    world.onBuildings((changed, removed) => this.besideSand(changed, removed));
  }

  /** Its meshes, made the first time there is something to draw. */
  private build() {
    const f = (name: string, geo: BufferGeometry, max: number, shadow = true) => {
      const flock = new Flock(`water-${name}`, geo, this.mat, max, shadow);
      this.group.add(flock.mesh);
      return flock;
    };
    this.group.add(this.sand.mesh, this.wakes.mesh);
    return {
      // (Nothing afloat casts a shadow: it fell on the sea bed, and looked like a wreck down there.)
      ferry: f('ferry', ferryBoat(), 48, false),
      stage: f('stage', pontoon(), 48, false),
      gangway: f('gangway', gangway(), 96, false),
      finger: f('finger', finger(), 32, false),
      sail: f('sail', sailingBoat(true, 1), 48, false),
      sail2: f('sail2', sailingBoat(true, -1), 48, false),
      moored: f('moored', sailingBoat(false, 1), 96, false),
      motor: f('motor', motorBoat(), 96, false),
      row: f('row', rowingBoat(), 16, false),
      parasol: f('parasol', parasol(), 480),
      sunbather: f('sunbather', sunbather(), 480, false),
      sitter: f('sitter', sitter(), 480, false),
      bather: f('bather', bather(), 480, false),
      swimmer: f('swimmer', swimmer(false), 320, false),
      ring: f('ring', swimmer(true), 240, false),
      castle: f('castle', sandcastle(), 240, false),
      hut: f('hut', beachHut(), 240),
      lifeguard: f('lifeguard', lifeguard(), 48),
      flag: f('flag', beachFlag(), 48, false),
      angler: f('angler', angler(), 64, false),
      passenger: f('passenger', passenger(), 160, false),
      duck: f('duck', duck(), 96, false),
    };
  }

  // -------------------------------------------------------------- what there is

  /** The lines' boats, when a line has changed. */
  private refreshLines(): void {
    const w = this.world;
    if (this.transit === w.transitVersion) return;
    this.transit = w.transitVersion;
    const had = new Map(this.runs.map((r) => [r.key, r]));
    const all = () => this.runs.map((r) => `${r.key}|${r.ground}`).join();
    const before = all();
    this.runs = [];
    const served = new Set<number>();
    for (const l of w.lines) {
      if (l.mode !== 'ferry' || !l.path || l.path.length < 2) continue;
      for (const id of l.stops) served.add(id);
      const mid = l.path[l.path.length >> 1]!;
      const key = `${l.stops.join()}|${l.path.length}|${mid.x},${mid.z}|${l.stopDist.join()}|${l.buses}`;
      const was = had.get(key);
      const ground = w.terrainVersion;
      const run =
        was?.ground === ground
          ? was.run
          : new FerryRun(l.path, l.stopDist, l.buses, (x, z) => w.heightAt(x, z));
      // (The ground has moved somewhere: the way is the same, and so are its boats' delays. Those tied up for a
      // storm had put to sea in it because a street was laid on a hillside a mile off.)
      const way = was && was.run.boats === run.boats ? was.way : new GiveWay();
      const piers = l.stops.flatMap((id) => {
        const c = w.civics.get(id);
        return c ? [{ id, x: c.x, z: c.z }] : [];
      });
      if (run.legs.length) this.runs.push({ run, key, ground, line: l.depot, way, piers, shut: false });
      had.delete(key);
    }
    // A line stops when a flood covers one of its piers: the boats go in and wait. (They had been gone from the
    // middle of the river.)
    for (const r of had.values()) {
      const stand = r.piers.map((p) => {
        const c = w.civics.get(p.id);
        return c && !served.has(p.id) && c.x === p.x && c.z === p.z ? c : null;
      });
      if (stand.every((c) => c) && stand.some((c) => c!.damage || c!.flooded))
        this.runs.push({ ...r, shut: true });
    }
    if (all() !== before) this.changes++;
  }

  /** What floats off the shore's buildings, when one of them or the ground has changed. */
  private refreshSites(): void {
    const w = this.world;
    // (The roads too: a jetty runs from a street's end.)
    const key = `${w.terrainVersion}/${w.roadsVersion}`;
    if (!this.civicsDirty && key === this.sitesKey) return;
    this.civicsDirty = false;
    this.sitesKey = key;
    let shore = '';
    this.sites.clear();
    for (const c of w.civics.values()) {
      const def = CIVIC.get(c.def);
      if (def?.waterfront || def?.seaport) shore += `${c.id}@${c.x},${c.z} `;
      if (def?.ferry) this.sites.set(c.id, this.pierSite(c));
      else if (def?.leisure?.kind === 'marina') this.sites.set(c.id, this.marinaSite(c));
      else if (def?.leisure?.kind === 'fishingpier') this.sites.set(c.id, this.fishingSite(c));
      if (!def?.waterfront && !def?.bank) continue;
      const jetty = jettyTo(w, c);
      if (!jetty) continue;
      const site = this.sites.get(c.id) ?? WaterLifeRenderer.empty();
      site.gangways.push(jetty);
      this.sites.set(c.id, site);
    }
    // (One moved too: the sails went on round and round through it.)
    if (shore !== this.shoreKey) this.changes++;
    this.shoreKey = shore;
  }

  /** A building's own space to the world's: x along the road, z back from it, out over the water. */
  private place(c: CivicData): {
    at: (x: number, z: number) => { x: number; z: number };
    out: number;
    yaw: number;
  } {
    const yaw = buildingYaw(c);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return {
      at: (x, z) => ({ x: c.x + x * cos + z * sin, z: c.z - x * sin + z * cos }),
      // (+x of a thing laid out from the shore points out to sea.)
      out: yaw - Math.PI / 2,
      yaw,
    };
  }

  private static empty(): ShoreSite {
    return { stages: [], gangways: [], fingers: [], moorings: [], anglers: [], waiting: [] };
  }

  /** A gangway from a deck at height `y` down to a stage `long` metres out: level over the bank, then down. */
  private slope(from: { x: number; z: number }, y: number, yaw: number, long: number, to: number) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const flat = levelFor((d) => this.world.ground.h(from.x + cos * d, from.z - sin * d), y, to, long);
    const drop = to - y;
    const rest = long - flat;
    const out = [
      {
        x: from.x + cos * flat,
        y,
        z: from.z - sin * flat,
        yaw,
        pitch: Math.atan2(drop, rest),
        long: Math.hypot(rest, drop),
      },
    ];
    if (flat) out.push({ x: from.x, y, z: from.z, yaw, pitch: 0, long: flat });
    return out;
  }

  private pierSite(c: CivicData): ShoreSite {
    const site = WaterLifeRenderer.empty();
    const w = this.world;
    const D = CIVIC.get(c.def)!.d;
    const { at, out } = this.place(c);
    const deck = c.y + 0.06;
    const berth = pierBerth((x, z) => w.heightAt(x, z), c as Site);
    if (berth) {
      // The stage's outer edge is where a boat's bow comes to.
      const end = at(0, D / 2);
      const away = { x: Math.cos(out), z: -Math.sin(out) };
      const aside = (berth.landing.x - end.x) * -away.z + (berth.landing.z - end.z) * away.x;
      const reach = (berth.landing.x - end.x) * away.x + (berth.landing.z - end.z) * away.z;
      const mid = Math.max(3.2, reach + berth.lie - FERRY_HALF - 3.3);
      const x = end.x + away.x * mid - away.z * aside;
      const z = end.z + away.z * mid + away.x * aside;
      site.stages.push({ x, z, yaw: out });
      const gap = mid - 2.6;
      if (gap > 0.4) {
        const root = { x: end.x - away.x * 0.3 - away.z * aside, z: end.z - away.z * 0.3 + away.x * aside };
        site.gangways.push(...this.slope(root, deck, out, gap + 0.3, 0.74));
      }
      // Who is waiting: on the stage, and under the roof on the pier.
      for (let k = 0; k < 4; k++) {
        const u = (hash(c.id, k) - 0.5) * 11;
        const v = -1.6 + hash(c.id, k + 20) * 2.6;
        site.waiting.push({
          x: x + away.x * v - away.z * u,
          y: 0.72,
          z: z + away.z * v + away.x * u,
          yaw: out + (hash(c.id, k + 40) - 0.5) * 2,
          own: hash(c.id, k + 60),
        });
      }
    }
    for (let k = 0; k < 6; k++) {
      const p = at((hash(c.id, k + 80) - 0.5) * 8, D / 2 - 1.5 - hash(c.id, k + 100) * 8);
      site.waiting.push({
        ...p,
        y: deck,
        yaw: out + (hash(c.id, k + 120) - 0.5) * 4,
        own: hash(c.id, k + 140),
      });
    }
    return site;
  }

  /**
   * What else stands in the water near a marina, as far out as it goes (a fishing pier's deck, a ferry pier's stage
   * and the boat at it), and whether it is a marina facing this one. On a river the jetties of one ran on through the
   * pier on the other bank, with a boat moored in its shelter, or joined the jetties of another there.
   */
  private offShore(c: CivicData): { lot: ORect; facing: boolean }[] {
    const own = this.place(c).out;
    const found: { lot: ORect; facing: boolean }[] = [];
    for (const o of this.world.civics.values()) {
      const def = CIVIC.get(o.def);
      if (o.id === c.id || !def || !(def.waterfront || def.bank || def.seaport)) continue;
      if (Math.hypot(o.x - c.x, o.z - c.z) > 100 + def.w / 2 + def.d / 2) continue;
      const { out } = this.place(o);
      const more = def.leisure?.kind === 'fishingpier' ? 12 : def.ferry ? 16 : 0;
      found.push({
        lot: {
          x: o.x + (Math.cos(out) * more) / 2,
          z: o.z - (Math.sin(out) * more) / 2,
          hw: def.w / 2,
          hd: (def.d + more) / 2,
          angle: o.angle,
        },
        facing: def.leisure?.kind === 'marina' && Math.cos(out - own) < 0,
      });
    }
    return found;
  }

  private marinaSite(c: CivicData): ShoreSite {
    const site = WaterLifeRenderer.empty();
    const w = this.world;
    const D = CIVIC.get(c.def)!.d;
    const { at, out, yaw } = this.place(c);
    const edge = D / 2 - 6;
    const h = (x: number, z: number) => {
      const p = at(x, z);
      return w.ground.h(p.x, p.z);
    };
    const others = this.offShore(c);
    // Room for a jetty there: clear of what else stands in the water, and no nearer a marina opposite than its own.
    const free = (x: number, z: number) =>
      others.every((o) => pointRectDistance(at(x, z), o.lot) > (o.facing ? z - D / 2 + 4 : 6));
    let n = 0;
    for (const x of [-13.4, 13.4]) {
      // The finger begins where there is water under it, at the end of a gangway.
      let from = edge + 5;
      while (from < edge + 34 && h(x, from) > -0.7) from += 1;
      let long = 0;
      while (long < D / 2 + 34 - from && free(x, from + long + 1)) long += 1;
      if (long < 6) continue;
      const root = at(x, edge - 0.2);
      site.gangways.push(...this.slope(root, c.y + 0.06, out, from - edge + 0.4, 0.52));
      site.fingers.push({ ...at(x, from), yaw: out, long });
      for (const s of [-1, 1])
        for (let z = from + 2.6; z < from + long - 1.5; z += 4.1) {
          const own = hash(c.id, n++);
          const off = s * (1.1 + 4.6);
          if (h(x + off, z) > -0.7 || h(x + off * 1.7, z) > -0.5) continue;
          const p = at(x + off, z);
          if (others.some((o) => pointRectDistance(p, o.lot) < 4.6)) continue;
          // Bow to the finger.
          const sail = hash(c.id, n + 300) < 0.62;
          site.moorings.push({
            ...p,
            yaw: yaw + (s > 0 ? Math.PI : 0),
            sail,
            color: HULLS[Math.floor(own * HULLS.length)]!,
            own: hash(c.id, n + 600),
          });
        }
    }
    return site;
  }

  private fishingSite(c: CivicData): ShoreSite {
    const site = WaterLifeRenderer.empty();
    const D = CIVIC.get(c.def)!.d;
    const { at, out } = this.place(c);
    const end = D / 2 + 12;
    const y = c.y + 0.06;
    for (let k = 0; k < 10; k++) {
      const own = hash(c.id, k);
      const s = k % 2 ? 1 : -1;
      // Down both sides of the pier, and three along its end.
      if (k < 7) {
        const p = at(s * 1.75, -D / 2 + 13 + k * 3.2 + own * 1.4);
        site.anglers.push({ ...p, y, yaw: out - (s * Math.PI) / 2, own });
      } else {
        const p = at((k - 8) * 3.1 + (own - 0.5), end - 0.55);
        site.anglers.push({ ...p, y, yaw: out + (own - 0.5) * 0.5, own });
      }
    }
    return site;
  }

  /**
   * Where there is room to go round in circles: the widest open water first, clear of the ferries' ways and
   * the ports. The bay and the sea past the city limit take sails, a river or a lake somebody rowing.
   */
  private refreshCourses(time: number): void {
    const w = this.world;
    const key = `${w.terrainVersion}/${w.roadsVersion}/${this.changes}`;
    // (Roads and ground change many times a minute while a player builds.)
    if (key === this.coursesKey || (time - this.coursesAt < 1.5 && this.coursesKey)) return;
    this.coursesKey = key;
    this.coursesAt = time;
    this.courses = [];
    const cell = 32;
    const from = -256;
    const n = Math.ceil((MAP_SIZE + 2 * -from) / cell);
    const room = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
        room[j * n + i] = !edge && w.ground.h(from + i * cell, from + j * cell) < -2.2 ? 1e6 : 0;
      }
    // Keep off the ways boats and ships go, and what stands in the water.
    const block = (x: number, z: number, r: number) => {
      const i0 = Math.max(0, Math.ceil((x - r - from) / cell));
      const i1 = Math.min(n - 1, Math.floor((x + r - from) / cell));
      const j0 = Math.max(0, Math.ceil((z - r - from) / cell));
      const j1 = Math.min(n - 1, Math.floor((z + r - from) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) room[j * n + i] = 0;
    };
    for (const { run } of this.runs)
      for (const l of run.legs) for (let i = 0; i < l.xs.length; i += 2) block(l.xs[i]!, l.zs[i]!, 26);
    for (const c of w.civics.values()) {
      const def = CIVIC.get(c.def);
      if (def?.seaport || def?.waterfront === 'deep') {
        // The ships' way in and out, as wide as they swing.
        const { out } = this.place(c);
        for (let d = 0; d <= (def.seaport ? 1_000 : 200); d += 100)
          block(c.x + Math.cos(out) * d, c.z - Math.sin(out) * d, d ? 160 : 200);
      } else if (def?.waterfront) block(c.x, c.z, 74);
    }
    for (const seg of w.netState.segments.keys()) {
      if (!w.deck(seg)) continue;
      const curve = w.net.curve(seg);
      for (let s = 0; s <= curve.length; s += 16) {
        const p = curve.pointAt(s);
        if (w.ground.h(p.x, p.z) < 0) block(p.x, p.z, 24);
      }
    }
    for (const [i0, i1, di] of [
      [1, n - 1, 1],
      [n - 2, 0, -1],
    ] as const)
      for (let j = i0; j !== i1; j += di)
        for (let i = i0; i !== i1; i += di) {
          const k = j * n + i;
          if (!room[k]) continue;
          const near = Math.min(
            room[k - di]! + cell,
            room[k - di * n]! + cell,
            room[k - di * (n + 1)]! + cell * 1.41,
            room[k - di * (n - 1)]! + cell * 1.41,
          );
          room[k] = Math.min(room[k]!, near);
        }
    const marinas = [...this.sites].filter(([, s]) => s.fingers.length).map(([id]) => w.civics.get(id)!);
    const most = marinas.length ? 7 : 4;
    for (let k = 0; k < most; k++) {
      let best = -1;
      let score = 0;
      for (let c = 0; c < room.length; c++) {
        const r = Math.min(150, room[c]!);
        if (r < 34) continue;
        const x = from + (c % n) * cell;
        const z = from + Math.floor(c / n) * cell;
        // Near the marina if there is one, and near the city rather than out past its limit.
        let far = Math.max(0, -x, x - MAP_SIZE, -z, z - MAP_SIZE) * 0.35;
        for (const m of marinas) far += Math.min(400, Math.hypot(m.x - x, m.z - z)) * (0.12 / marinas.length);
        const s = r - far + hash(c, k) * 14;
        if (s > score) {
          score = s;
          best = c;
        }
      }
      if (best < 0) break;
      const x = from + (best % n) * cell;
      const z = from + Math.floor(best / n) * cell;
      const own = hash(best, 5);
      let r = Math.min(150, room[best]!) - 14;
      const round = (): Course => {
        const kind = r < 46 ? 'row' : marinas.length && k % 3 === 2 ? 'motor' : 'sail';
        return {
          kind,
          x,
          z,
          r: kind === 'row' ? r * 0.8 : r * 0.92,
          boats:
            kind === 'row'
              ? 1
              : kind === 'motor'
                ? 2
                : Math.max(1, Math.min(4, Math.round((r * Math.PI * 2) / 170))),
          dir: own < 0.5 ? 1 : -1,
          own,
        };
      };
      // (The room is measured from point to point, and a bank may come in between them: drawn in until it is
      // afloat all the way round.)
      let course = round();
      while (r > 18 && !this.afloat(course)) {
        r *= 0.9;
        course = round();
      }
      if (r > 18) this.courses.push(course);
      // Nobody else in this one, nor right up against it.
      for (let c = 0; c < room.length; c++) {
        const d = Math.hypot(from + (c % n) * cell - x, from + Math.floor(c / n) * cell - z) - r - 10;
        if (d < room[c]!) room[c] = Math.max(0, d);
      }
    }
  }

  /** Is there water under a boat's keel all the way round a course? */
  private afloat(c: Course): boolean {
    const p = { x: 0, z: 0 };
    const steps = Math.ceil((c.r * Math.PI * 2) / 4);
    for (let i = 0; i < steps; i++) {
      onCourse(c, (i / steps) * Math.PI * 2, p);
      if (this.world.ground.h(p.x, p.z) > -1) return false;
    }
    return true;
  }

  /** Ducks on quiet water near the view: a pair or a family wherever the shore is close. */
  private refreshPonds(x: number, z: number): void {
    const w = this.world;
    const p = this.pondsAt;
    if (Math.hypot(p.x - x, p.z - z) < 24 && p.version === w.terrainVersion) return;
    this.pondsAt = { x, z, version: w.terrainVersion };
    this.ponds = [];
    const cell = 44;
    const R = 7;
    const ci = Math.floor(x / cell);
    const cj = Math.floor(z / cell);
    for (let dj = -R; dj <= R; dj++)
      for (let di = -R; di <= R; di++) {
        const key = (ci + di) * 7919 + (cj + dj);
        if (hash(key, 1) > 0.42) continue;
        const px = (ci + di + 0.15 + 0.7 * hash(key, 2)) * cell;
        const pz = (cj + dj + 0.15 + 0.7 * hash(key, 3)) * cell;
        const h = w.ground.h(px, pz);
        if (h > -0.5 || h < -5) continue;
        let shore = false;
        for (let a = 0; a < 8 && !shore; a++)
          shore = w.ground.h(px + Math.cos(a * 0.785) * 26, pz + Math.sin(a * 0.785) * 26) > 0.3;
        if (!shore || w.civicAt(px, pz)) continue;
        if (
          this.runs.some(({ run }) =>
            run.legs.some((l) => l.xs.some((lx, i) => Math.hypot(lx - px, l.zs[i]! - pz) < 16)),
          )
        )
          continue;
        this.ponds.push({ x: px, z: pz, n: 2 + Math.floor(hash(key, 4) * 5), own: hash(key, 5) });
      }
    this.ponds.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  }

  /** Where a building stands if that is on the painted sand or as near as its things may lie, or ''. */
  private bySand(id: number): string {
    const { beach, civics, buildings } = this.world;
    const c = civics.get(id);
    const b = c ? undefined : buildings.get(id);
    const at = c ?? b;
    if (!beach || !at) return '';
    const def = c && CIVIC.get(c.def);
    const [w, d] = def ? [def.w, def.d] : b ? [b.w * 8, b.d * 8] : [0, 0];
    const r = Math.hypot(w, d) / 2 + 3 * GRID_CELL;
    const cell = (v: number) => Math.max(0, Math.min(GRID_RES - 1, Math.floor(v / GRID_CELL)));
    for (let j = cell(at.z - r); j <= cell(at.z + r); j++)
      for (let i = cell(at.x - r); i <= cell(at.x + r); i++)
        if (beach[j * GRID_RES + i]) return `${at.x},${at.z},${at.angle},${w},${d}`;
    return '';
  }

  /**
   * Buildings have changed: if one by the sand is new, has moved or is gone, the beach's things are put down again
   * clear of it. (They kept clear of what stood there first: a marina or a house built after had parasols in it.)
   */
  private besideSand(changed: number[], removed: number[]): void {
    if (!this.world.beach) return;
    for (const id of removed) if (this.onSand.delete(id)) this.sandDirty = true;
    for (const id of changed) {
      const where = this.bySand(id);
      if (where === (this.onSand.get(id) ?? '')) continue;
      if (where) this.onSand.set(id, where);
      else this.onSand.delete(id);
      this.sandDirty = true;
    }
  }

  // -------------------------------------------------------------- the frame

  update(f: LifeFrame): void {
    const t0 = performance.now();
    this.refreshLines();
    this.refreshSites();
    this.refreshCourses(f.time);
    const w = this.world;
    const beachKey = w.beach ? `${w.beachVersion}/${w.terrainVersion}/${w.roadsVersion}` : '';
    if (!this.flocks) {
      this.flocks = this.build();
      const still = new Set(this.still());
      this.lively = Object.values(this.flocks).filter((k) => !still.has(k));
    }
    const target = this.target(f);
    if (beachKey !== this.beachKey) {
      this.beachKey = beachKey;
      this.foul = beachFoul(w.beach, this.foul);
      this.sand.lay(w);
      this.onSand.clear();
      if (w.beach)
        for (const id of [...w.civics.keys(), ...w.buildings.keys()]) {
          const where = this.bySand(id);
          if (where) this.onSand.set(id, where);
        }
      this.sandDirty = true;
    }
    if (this.sandDirty) {
      this.sandDirty = false;
      this.cells = layBeach(w);
      this.sortedAt.x = Infinity;
      this.laid++;
    }
    this.brush?.update(f.distance);
    this.glow.value = clamp01((f.night - 0.25) / 0.4);
    const dt = Math.max(0, Math.min(0.5, f.time - this.lastTime));
    this.lastTime = f.time;
    for (const k of this.lively) k.begin();
    this.wakes.begin(f.time, f.night);
    const hour = hourOfDay(f.tick);
    const sky = { kind: f.look.kind, strength: f.look.strength, temp: w.stats.weather.temp };
    this.drawFerries(f);
    this.drawSites(f, sky, hour);
    this.drawBoats(f, sky, hour);
    this.drawBeach(f, sky, hour, dt, target);
    this.drawDucks(f, target);
    this.lastTick = f.tick;
    this.wakes.end();
    for (const k of this.lively) k.end();
    this.stats.ms = this.stats.ms * 0.95 + (performance.now() - t0) * 0.05;
  }

  /** The point on the water's level the camera looks at. */
  private target(f: LifeFrame): { x: number; z: number } {
    const e = f.camera.matrixWorld.elements;
    const p = f.camera.position;
    // (The camera looks down its own −z.)
    return { x: p.x - e[8]! * f.distance, z: p.z - e[10]! * f.distance };
  }

  /** The lamps of the boat a flock has just put down. */
  private lamps(k: Flock, lamps: readonly Lamp[], turned = false): void {
    this.lights.shine(lamps, k.mesh.instanceMatrix.array, (k.n - 1) * 16, LIT, turned);
  }

  private static pose: FerryPose = { x: 0, z: 0, heading: 0, speed: 0, leg: 0, d: 0, dir: 1 };

  private drawFerries(f: LifeFrame): void {
    this.ferries.length = 0;
    const o = WaterLifeRenderer.pose;
    const dt = f.tick - this.ferryTick;
    this.ferryTick = f.tick;
    const storm = this.world.stats.weather.kind === 'storm';
    for (const { run, line, way, shut } of this.runs) {
      // (They sail in anything but a storm, as the sim has it: `boatsStayIn`.)
      way.step(run, f.tick, dt, this.ships, storm || shut);
      for (let k = 0; k < run.boats; k++) {
        way.at(run, k, f.tick, o);
        this.ferries.push({ ...o, line });
        const [y, roll, pitch] = swell(o.x, o.z, o.heading, f.time, 0.7);
        const { ferry } = this.flocks;
        if (ferry.add(o.x, y, o.z, o.heading, 1, WHITE, roll, pitch) && this.lights.lit > 0) {
          this.lamps(ferry, FERRY_LAMPS, o.dir < 0);
          const [u, v] = [Math.cos(o.heading) * 10, -Math.sin(o.heading) * 10];
          this.lights.pools.pool(o.x, 0, o.z, u, v, 6, WARM, 0.26 * this.lights.lit, true);
        }
        const { leg, d, dir } = o;
        const L = run.legs[leg]!.length;
        this.wakes.add(
          (m, out) => run.lane(leg, Math.max(0, Math.min(L, d - dir * (FERRY_HALF - 1.5 + m))), dir, out),
          46,
          4.6,
          // (None before it has gone its own length: the ribbon would bunch up at the pier.)
          o.speed * clamp01(((dir > 0 ? d : L - d) - 4) / 30),
        );
      }
    }
    this.stats.ferries = this.ferries.length;
  }

  private drawSites(f: LifeFrame, sky: Parameters<typeof beachCrowd>[0], hour: number): void {
    if (f.distance > FAR.piers) return;
    const near = f.distance < FAR.people;
    const k = this.flocks;
    const wait = clamp01(Math.min((hour - 5.5) / 2, (22.5 - hour) / 2)) * (sky.kind === 'storm' ? 0.2 : 1);
    const fish = shoreCrowd('fishingpier', sky, hour);
    for (const s of this.sites.values()) {
      for (const p of s.stages)
        if (k.stage.add(p.x, 0.03 * Math.sin(f.time * 0.8 + p.x), p.z, p.yaw))
          this.lamps(k.stage, STAGE_LAMPS);
      for (const g of s.gangways)
        k.gangway.add(g.x, g.y, g.z, g.yaw, [g.long, 1, g.wide ?? 1], WHITE, 0, g.pitch);
      for (const g of s.fingers)
        k.finger.add(g.x, 0.02 * Math.sin(f.time * 0.7 + g.z), g.z, g.yaw, [g.long, 1, 1]);
      if (!near) continue;
      for (const a of s.anglers)
        if (a.own < fish)
          k.angler.add(
            a.x,
            a.y,
            a.z,
            a.yaw,
            1,
            COATS[Math.floor(a.own * 97) % COATS.length],
            0,
            0.02 * Math.sin(f.time * 0.5 + a.own * 40),
          );
      for (const a of s.waiting)
        if (a.own < wait * 0.9)
          k.passenger.add(a.x, a.y, a.z, a.yaw, 1, COATS[Math.floor(a.own * 89) % COATS.length]);
    }
  }

  /** The marina's boats at their moorings, and those out for the day. */
  private drawBoats(f: LifeFrame, sky: Parameters<typeof beachCrowd>[0], hour: number): void {
    const k = this.flocks;
    const w = this.world;
    // Out on the water: by day, in anything short of a storm; fewer in winter and in the rain.
    const day = clamp01(Math.min((hour - 6.5) / 1.5, (20.5 - hour) / 1.5));
    const warm = clamp01((sky.temp + 2) / 16);
    const out =
      sky.kind === 'storm' || sky.kind === 'snow'
        ? 0
        : day * (0.35 + 0.65 * warm) * (sky.kind === 'rain' ? 0.5 : 1);
    const wind = windAngle(w.options.seed, f.tick);
    const blow = 0.55 + 0.45 * (sky.kind === 'clear' ? 0.4 : 0.8);
    let boats = 0;
    const sails = Math.ceil(this.quality.boats * 0.45);
    for (const c of this.courses)
      for (let b = 0; b < c.boats && boats < sails; b++) {
        const own = hash(b, Math.floor(c.own * 1e6));
        const grow = clamp01((out - own * 0.8) / 0.1);
        if (grow <= 0) continue;
        const pace = (c.kind === 'motor' ? 1.7 : c.kind === 'sail' ? 0.62 : 0.2) * (0.92 + 0.16 * c.own);
        const at = (m: number, p: { x: number; z: number }) => {
          // (`m` metres back along its round.)
          onCourse(c, c.dir * ((f.tick * pace - m) / c.r) + (b / c.boats) * Math.PI * 2 + c.own * 6, p);
        };
        const p = { x: 0, z: 0 };
        const q = { x: 0, z: 0 };
        at(-2.5, p);
        at(2.5, q);
        const heading = Math.atan2(-(p.z - q.z), p.x - q.x);
        at(0, p);
        const [y, roll, pitch] = swell(p.x, p.z, heading, f.time, 1);
        if (c.kind === 'sail') {
          // The wind on its side heels it over, and fills the sail to leeward.
          const side = Math.cos(wind) * Math.sin(heading) + Math.sin(wind) * Math.cos(heading);
          const boat = side >= 0 ? k.sail : k.sail2;
          const put = boat.add(
            p.x,
            y,
            p.z,
            heading,
            grow * 1.05,
            SAILS[Math.floor(own * 91) % SAILS.length],
            roll + side * 0.24 * blow,
            pitch,
          );
          if (put) this.lamps(boat, SAIL_LAMPS);
          this.wakes.add((m, o) => at(3 + m, o), 16, 1.5, 0.45 * grow);
        } else if (c.kind === 'motor') {
          const put = k.motor.add(
            p.x,
            y + 0.12,
            p.z,
            heading,
            grow,
            HULLS[Math.floor(own * 83) % HULLS.length],
            roll - c.dir * 0.08,
            pitch + 0.09,
          );
          if (put) this.lamps(k.motor, MOTOR_LAMPS);
          this.wakes.add((m, o) => at(2 + m, o), 34, 2.2, 0.9 * grow);
        } else {
          const put = k.row.add(
            p.x,
            y,
            p.z,
            heading,
            grow,
            HULLS[1 + (Math.floor(own * 79) % 5)],
            roll,
            pitch + 0.02 * Math.sin(f.tick * 0.45),
          );
          if (put) this.lamps(k.row, ROW_LAMPS);
          this.wakes.add((m, o) => at(1.6 + m, o), 7, 0.8, 0.22 * grow);
        }
        boats++;
      }
    const left = this.quality.boats - boats;
    // At their moorings: more of them taken in summer, and those out sailing gone from theirs.
    const taken = MOORINGS.taken[(['spring', 'summer', 'autumn', 'winter'] as const)[seasonOf(f)]!];
    if (f.distance < FAR.piers && left > 0) {
      const moored = [...this.sites.values()].flatMap((s) => s.moorings.filter((m) => m.own < taken));
      // (Too many to draw them all: every second or third, so no finger stands empty.)
      const every = Math.max(1, moored.length / left);
      for (let i = 0; i < moored.length; i += every) {
        const m = moored[Math.floor(i)]!;
        const [y, roll, pitch] = swell(m.x, m.z, m.yaw, f.time, 1.25);
        const boat = m.sail ? k.moored : k.motor;
        // (On every third sailing boat somebody is still up.)
        if (boat.add(m.x, y, m.z, m.yaw, 1, m.color, roll, pitch) && m.sail && (m.own * 53) % 1 < 0.34)
          this.lamps(boat, MOORED_LAMPS);
        boats++;
      }
    }
    this.stats.boats = boats;
  }

  private drawBeach(
    f: LifeFrame,
    sky: Parameters<typeof beachCrowd>[0],
    hour: number,
    dt: number,
    target: { x: number; z: number },
  ): void {
    this.sand.show(!!this.cells.length && !f.mapOn);
    const k = this.flocks;
    if (!this.cells.length) {
      this.stats.bathers = 0;
      if (this.layout) for (const x of this.still()) x.clear();
      this.layout = '';
      this.moving = [];
      return;
    }
    // People pack up over a few seconds when the rain comes, and drift back when it stops.
    const want = this.foul ? 0 : beachCrowd(sky, hour);
    // (The clock put on by hours, not run: nobody is seen to come or go.)
    if (this.crowd < 0 || Math.abs(f.tick - this.lastTick) > 60) this.crowd = want;
    else this.crowd += Math.max(-0.3 * dt, Math.min(0.2 * dt, want - this.crowd));
    const s = this.sortedAt;
    if (Math.hypot(s.x - target.x, s.z - target.z) > 24) {
      this.sortedAt = { ...target };
      this.order = this.cells
        .map((cell) => ({ cell, d: Math.hypot(cell.x - target.x, cell.z - target.z) }))
        .sort((a, b) => a.d - b.d);
    }
    // From far off their shadows are specks, and still a draw call each for every cascade.
    for (const x of [k.parasol, k.hut, k.lifeguard]) x.mesh.castShadow = f.distance < FAR.shadows;
    // What only stands or lies there is put down again when something about it changes, not every frame.
    const near = f.distance < FAR.people;
    const rough = sky.kind === 'storm' || (sky.kind === 'rain' && sky.strength > 0.6);
    const at = this.sortedAt;
    const layout = `${this.laid}|${at.x},${at.z}|${this.crowd.toFixed(4)}|${near}${rough}${f.distance > FAR.parasols}|${this.quality.bathers}`;
    if (layout !== this.layout) {
      this.layout = layout;
      this.layOut(near, rough, f.distance > FAR.parasols);
    }
    for (const { t, grow } of this.moving) {
      const a = f.time * 0.35 + t.own * 40;
      if (t.kind === 'swimmer' || t.kind === 'ring') {
        // Round and about in the shallows, the rings hardly at all.
        const ring = t.kind === 'ring';
        const r = ring ? 0.7 : 2.4;
        const x = t.x + Math.cos(a * 0.6) * r;
        const z = t.z + Math.sin(a * 0.6) * r;
        const y = 0.04 * Math.sin(f.time * 1.3 + t.own * 30) - (1 - grow) * 0.7;
        (ring ? k.ring : k.swimmer).add(x, y, z, ring ? a * 0.4 : -a * 0.6 - Math.PI / 2, 1, t.color);
      } else {
        // On their feet: a step this way and that, and the odd jump.
        const x = t.x + Math.sin(a * 0.9) * 0.7;
        const z = t.z + Math.cos(a * 0.7) * 0.7;
        const jump = Math.max(0, Math.sin(f.time * 2.1 + t.own * 50) - 0.82) * 1.6;
        k.bather.add(x, t.y + jump, z, t.yaw + Math.sin(a) * 0.5, t.size * grow, t.color);
      }
    }
  }

  /** The beach's things that keep still, and the meshes they are in. */
  private layout = '';
  private moving: { t: BeachThing; grow: number }[] = [];
  private still(): Flock[] {
    const k = this.flocks;
    return [k.parasol, k.hut, k.lifeguard, k.flag, k.sunbather, k.sitter, k.castle];
  }

  /** Put the beach's things down, those nearest the view first: as many as the quality allows. */
  private layOut(near: boolean, rough: boolean, none: boolean): void {
    const k = this.flocks;
    let people = this.quality.bathers;
    let parasols = Math.round(this.quality.bathers * 0.55);
    let huts = Math.round(24 + this.quality.bathers * 0.2);
    this.moving = [];
    for (const x of this.still()) x.begin();
    for (const { cell } of none ? [] : this.order) {
      const crowd = cell.dirty ? 0 : this.crowd;
      for (const t of cell.things) {
        if (t.kind === 'hut') {
          if (huts-- > 0) k.hut.add(t.x, t.y, t.z, t.yaw, 1, t.color);
          continue;
        }
        if (t.kind === 'lifeguard') {
          k.lifeguard.add(t.x, t.y, t.z, t.yaw);
          k.flag.add(t.x, t.y, t.z, t.yaw, 1, cell.dirty ? FLAG.closed : rough ? FLAG.rough : FLAG.open);
          continue;
        }
        const grow = clamp01((crowd - t.from) / 0.035);
        if (grow <= 0) continue;
        if (t.kind === 'parasol') {
          if (parasols-- > 0)
            k.parasol.add(t.x, t.y, t.z, t.yaw, [grow, 0.35 + 0.65 * grow, grow], t.color, 0.1, 0.06);
          continue;
        }
        if (!near || people <= 0) continue;
        people--;
        if (t.kind === 'sunbather' || t.kind === 'sitter' || t.kind === 'castle')
          k[t.kind].add(t.x, t.y + 0.04, t.z, t.yaw, t.size * grow, t.color);
        else this.moving.push({ t, grow });
      }
    }
    for (const x of this.still()) x.end();
    this.stats.bathers = this.quality.bathers - people;
  }

  private drawDucks(f: LifeFrame, target: { x: number; z: number }): void {
    this.stats.ducks = 0;
    if (!this.quality.ducks || f.distance > FAR.ducks) return;
    this.refreshPonds(target.x, target.z);
    let left = this.quality.ducks;
    for (const p of this.ponds) {
      const a = (f.time * 0.05 + p.own * 7) * (p.own < 0.5 ? 1 : -1);
      const cx = p.x + Math.cos(a) * 3.2;
      const cz = p.z + Math.sin(a) * 3.2;
      const heading = Math.atan2(-Math.cos(a), -Math.sin(a)) + (p.own < 0.5 ? 0 : Math.PI);
      for (let k = 0; k < p.n && left > 0; k++, left--) {
        // The rest in a loose line behind the first.
        const back = k ? 0.9 + k * 0.62 : 0;
        const side = k ? (k % 2 ? 0.5 : -0.5) : 0;
        const x = cx - Math.cos(heading) * back + Math.sin(heading) * side;
        const z = cz + Math.sin(heading) * back + Math.cos(heading) * side;
        const y = 0.025 * Math.sin(f.time * 2 + k * 1.7 + p.own * 9);
        const colour = k === 0 ? 0 : 2 + (k % 5 === 4 ? 1 : 0);
        this.flocks.duck.add(
          x,
          y,
          z,
          heading + 0.15 * Math.sin(f.time * 0.6 + k),
          k > 2 ? 0.75 : 1,
          DUCKS[colour],
          0,
          0.04 * Math.sin(f.time * 1.6 + k),
        );
        this.stats.ducks++;
      }
      if (left <= 0) break;
    }
  }

  // -------------------------------------------------------------- the brush

  /** The brush's squares while it is out: no part of the city, so of no picture of it. */
  get marks(): Object3D[] {
    return this.group.children.filter((c) => c.name === 'beach-brush');
  }

  /** Show where a beach could go, and what the brush would take (null: put it away). */
  showBrush(b: { cells: ReadonlySet<number>; on: boolean } | null): void {
    if (!b) {
      this.brush?.dispose(this.group);
      this.brush = null;
      return;
    }
    this.brush ??= new BrushCells(this.world, this.group);
    this.brush.set(b.cells, b.on, this.world.beach);
  }
}

/**
 * Has dirty water emptied the beach? As the sim has it (`waterHour`): once half of it is closed, until no more
 * than a fifth is.
 */
export function beachFoul(beach: Uint8Array | null, was: boolean): boolean {
  let open = 0;
  let dirty = 0;
  for (const v of beach ?? []) {
    // (Clean and closed all the same: the city says so, whatever this page has seen of it.)
    if (v === 4) return true;
    if (v === 1) open++;
    else if (v === 2) dirty++;
  }
  const share = dirty / Math.max(1, open + dirty);
  return share >= BEACH.closes || (was && share > BEACH.opens);
}

/** The season most of the look is in (0 spring … 3 winter). */
function seasonOf(f: LifeFrame): number {
  const s = f.look.season;
  return s.indexOf(Math.max(...s));
}

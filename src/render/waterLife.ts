/**
 * Life on the water on screen (City Life, feature 4; docs/plans/city-life-parts.md): ferries along their
 * lines' `path`, the beach's sand, parasols and swimmers, the marina's boats, anglers, sails in the bay and
 * ducks. The city's own come from its lines, its civic buildings and `ClientWorld.beach`; the sails, the odd
 * rowing boat and the ducks are scenery, on any water with room for them. Nothing here is the sim's.
 *
 * Every kind of thing is one instanced mesh: a draw call each, and none for what isn't there.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { MOORINGS } from '../data/waterLife';
import { GRID_CELL, GRID_RES, MAP_SIZE } from '../data/world';
import { pierBerth, type Site } from '../sim/systems/ferries';
import { windAngle } from '../sim/systems/pollution';
import { beachCrowd, sandyAt, shoreCrowd } from '../sim/systems/waterLeisure';
import type { CivicData } from '../sim/protocol';
import { hourOfDay } from '../sim/time';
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
import { SandMesh, layBeach, type BeachCell, type BeachKind } from './beachScene';
import { buildingYaw } from './buildings';
import { FerryRun, type FerryPose } from './ferryRun';
import { uploadInstances } from './geom';
import type { LifeFrame } from './life';
import { WATER_ORDER } from './water';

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
}

/** From how far off (the camera's distance, m) the small things are too small to draw. */
const FAR = { people: 900, parasols: 2_600, ducks: 420, piers: 3_200 };

const C = (h: string) => new Color(h);
const WHITE = C('#ffffff');
const FLAG = { open: C('#3aa76d'), rough: C('#f0c23a'), closed: C('#d5382c') };
const HULLS = ['#f2f4f5', '#2b4a6f', '#c9423a', '#1f9e8f', '#e8b53a', '#f2f4f5', '#4a6fa5'].map(C);
const SAILS = ['#ffffff', '#fdf6e3', '#f26b5e', '#ffffff', '#5aa9d6', '#f7c948', '#ffffff'].map(C);
const COATS = ['#c94c4c', '#3f6fb5', '#e8c547', '#4f9a6a', '#e07b39', '#5a6470', '#f2f2ef'].map(C);
const DUCKS = ['#2f6b46', '#2f6b46', '#7d6248', '#f4f2ea'].map(C);

/**
 * The material of everything here: a part's own colour, or with `aPart` the instance's (1), one of a few
 * skin tones the instance's colour picks (2), or a window that glows after dark (3).
 */
function propMaterial(glow: { value: number }): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;\nvarying float vLit;')
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
        vLit = step(2.5, aPart);
        #ifdef USE_INSTANCING_COLOR
          if (aPart > 0.5 && aPart < 1.5) vColor.rgb *= instanceColor.rgb;
          if (aPart > 1.5 && aPart < 2.5) {
            float who = fract(dot(instanceColor.rgb, vec3(17.31, 41.17, 29.93)) + instanceMatrix[3].x * 0.137);
            vColor.rgb *= mix(mix(vec3(0.24, 0.13, 0.08), vec3(0.52, 0.3, 0.18), smoothstep(0.0, 0.5, who)),
                              vec3(0.8, 0.54, 0.38), smoothstep(0.35, 0.8, who));
          }
        #endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLit;\nuniform float uGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vLit * uGlow * (vec3(1.0, 0.82, 0.5) * 0.55 + diffuseColor.rgb * 0.5);`,
      );
  };
  mat.customProgramCacheKey = () => 'water-life';
  return mat;
}

/** One kind of thing, drawn all together. */
class Flock {
  readonly mesh: InstancedMesh;
  private static m = new Matrix4();
  private static q = new Quaternion();
  private static e = new Euler(0, 0, 0, 'YZX');
  private static p = new Vector3();
  private static s = new Vector3();
  n = 0;

  constructor(
    name: string,
    geo: BufferGeometry,
    mat: MeshLambertMaterial,
    readonly max: number,
    shadow = true,
  ) {
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.setColorAt(0, WHITE);
    this.mesh.instanceColor!.setUsage(DynamicDrawUsage);
    this.mesh.name = name;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = shadow;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  begin(): void {
    this.n = 0;
  }

  /** Put one down: `yaw` turns it from +x towards −z, `roll` leans it to its right, `pitch` lifts its bow. */
  add(
    x: number,
    y: number,
    z: number,
    yaw: number,
    size: number | readonly [number, number, number] = 1,
    color: Color = WHITE,
    roll = 0,
    pitch = 0,
  ): boolean {
    if (this.n >= this.max) return false;
    Flock.e.set(roll, yaw, pitch);
    Flock.q.setFromEuler(Flock.e);
    Flock.p.set(x, y, z);
    if (typeof size === 'number') Flock.s.setScalar(Math.max(0.001, size));
    else Flock.s.set(size[0], size[1], size[2]);
    this.mesh.setMatrixAt(this.n, Flock.m.compose(Flock.p, Flock.q, Flock.s));
    this.mesh.setColorAt(this.n++, color);
    return true;
  }

  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    uploadInstances(this.mesh);
  }
}

/** The foam behind whatever moves: ribbons over the water, one buffer for them all. */
class Wakes {
  readonly mesh: Mesh;
  private static readonly RIBS = 13;
  private static readonly MAX = 40;
  private pos: BufferAttribute;
  private foam: BufferAttribute;
  private readonly light = { value: 1 };
  private readonly time = { value: 0 };
  private n = 0;

  constructor() {
    const verts = Wakes.MAX * Wakes.RIBS * 2;
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(
      DynamicDrawUsage,
    ) as BufferAttribute;
    this.foam = new BufferAttribute(new Float32Array(verts * 2), 2).setUsage(
      DynamicDrawUsage,
    ) as BufferAttribute;
    g.setAttribute('position', this.pos);
    g.setAttribute('aFoam', this.foam);
    const idx: number[] = [];
    for (let w = 0; w < Wakes.MAX; w++)
      for (let r = 0; r + 1 < Wakes.RIBS; r++) {
        const a = (w * Wakes.RIBS + r) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: this.time, uLight: this.light },
        vertexShader: /* glsl */ `
          attribute vec2 aFoam;
          varying vec2 vFoam;
          varying vec2 vAt;
          void main() {
            vFoam = aFoam;
            vAt = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vFoam;
          varying vec2 vAt;
          uniform float uTime;
          uniform float uLight;
          float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 q) {
            vec2 i = floor(q), f = fract(q);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1.0, 0.0)), u.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          void main() {
            // Two arms of foam and a churned middle, breaking up as they fade.
            float across = abs(vFoam.x);
            float arms = smoothstep(0.55, 0.85, across) * (1.0 - smoothstep(0.88, 1.0, across));
            float churn = (1.0 - smoothstep(0.1, 0.6, across)) * vFoam.y * vFoam.y;
            float lace = n(vAt * 1.1 + uTime * 0.4) * 0.6 + n(vAt * 2.7 - uTime * 0.3) * 0.4;
            float a = (arms * 0.75 + churn * 0.9) * vFoam.y * smoothstep(0.25, 0.7, lace + vFoam.y * 0.35);
            gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * uLight, a * 0.85);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.name = 'wakes';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = WATER_ORDER + 0.2;
    this.mesh.visible = false;
  }

  begin(time: number, night: number): void {
    this.n = 0;
    this.time.value = time;
    this.light.value = 1 - 0.78 * night;
  }

  /**
   * One boat's wake: `behind(m)` gives where it was `m` metres ago, `long` how far back the foam lasts,
   * `wide` its width at the boat, and `strength` how hard it is going (0 to 1).
   */
  add(
    behind: (m: number, out: { x: number; z: number }) => void,
    long: number,
    wide: number,
    strength: number,
  ): void {
    if (this.n >= Wakes.MAX || strength < 0.04) return;
    const at = { x: 0, z: 0 };
    const next = { x: 0, z: 0 };
    const base = this.n++ * Wakes.RIBS * 2;
    for (let r = 0; r < Wakes.RIBS; r++) {
      const k = r / (Wakes.RIBS - 1);
      behind(k * long, at);
      behind(k * long + 0.8, next);
      const hx = at.x - next.x;
      const hz = at.z - next.z;
      const l = Math.hypot(hx, hz) || 1;
      const w = (wide / 2) * (1 + k * 2.1);
      const fade = strength * (1 - k) ** 1.2;
      for (const s of [-1, 1]) {
        const v = base + r * 2 + (s > 0 ? 1 : 0);
        this.pos.setXYZ(v, at.x - (hz / l) * w * s, 0.07, at.z + (hx / l) * w * s);
        this.foam.setXY(v, s, fade);
      }
    }
  }

  end(): void {
    const verts = this.n * Wakes.RIBS * 2;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    for (const [a, size] of [
      [this.pos, 3],
      [this.foam, 2],
    ] as const) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, verts * size);
      a.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, this.n * (Wakes.RIBS - 1) * 12);
  }
}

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

/** The parts of the shore's buildings that float, and who stands on them. */
interface ShoreSite {
  stages: { x: number; z: number; yaw: number }[];
  gangways: { x: number; y: number; z: number; yaw: number; pitch: number; long: number }[];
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

export class WaterLifeRenderer {
  readonly group = new Group();
  readonly stats: WaterLifeStats = { ferries: 0, bathers: 0, boats: 0, ducks: 0 };
  quality: WaterQuality = WATER_QUALITY.high;
  /** Each ferry drawn last frame, for the test API and the pictures. */
  readonly ferries: (FerryPose & { line: number })[] = [];

  private readonly glow = { value: 0 };
  private readonly mat = propMaterial(this.glow);
  private flocks!: ReturnType<WaterLifeRenderer['build']>;
  private readonly sand = new SandMesh();
  private readonly wakes = new Wakes();

  private runs: { run: FerryRun; key: string; line: number }[] = [];
  private transit = -1;
  private beachKey = '';
  private cells: BeachCell[] = [];
  /** The beach's cells nearest the view first, and where the view was when they were sorted. */
  private order: { cell: BeachCell; d: number }[] = [];
  private sortedAt = { x: Infinity, z: Infinity };
  /** How full the beach looks: people come and go, they don't appear and vanish. */
  private crowd = -1;
  private lastTime = 0;
  private lastTick = 0;
  private sites = new Map<number, ShoreSite>();
  private sitesKey = '';
  private civicsDirty = true;
  private courses: Course[] = [];
  private coursesKey = '';
  private coursesAt = -10;
  private ponds: { x: number; z: number; n: number; own: number }[] = [];
  private pondsAt = { x: Infinity, z: Infinity, version: -1 };
  /** Where the beach brush may paint, while it is out. */
  private brush: BrushCells | null = null;

  constructor(protected readonly world: ClientWorld) {
    this.group.name = 'waterLife';
    world.onCivics(() => (this.civicsDirty = true));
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
      bather: f('bather', bather(), 480),
      swimmer: f('swimmer', swimmer(false), 320, false),
      ring: f('ring', swimmer(true), 240, false),
      castle: f('castle', sandcastle(), 240, false),
      hut: f('hut', beachHut(), 240),
      lifeguard: f('lifeguard', lifeguard(), 48),
      flag: f('flag', beachFlag(), 48),
      angler: f('angler', angler(), 64),
      passenger: f('passenger', passenger(), 160),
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
    this.runs = [];
    for (const l of w.lines) {
      if (l.mode !== 'ferry' || !l.path || l.path.length < 2) continue;
      const mid = l.path[l.path.length >> 1]!;
      const key = `${l.stops.join()}|${l.path.length}|${mid.x},${mid.z}|${l.stopDist.join()}|${l.buses}|${w.terrainVersion}`;
      const run = had.get(key)?.run ?? new FerryRun(l.path, l.stopDist, l.buses, (x, z) => w.heightAt(x, z));
      if (run.legs.length) this.runs.push({ run, key, line: l.depot });
    }
  }

  /** What floats off the shore's buildings, when one of them or the ground has changed. */
  private refreshSites(): void {
    const w = this.world;
    const key = `${w.terrainVersion}`;
    if (!this.civicsDirty && key === this.sitesKey) return;
    this.civicsDirty = false;
    this.sitesKey = key;
    this.sites.clear();
    for (const c of w.civics.values()) {
      const def = CIVIC.get(c.def);
      if (def?.ferry) this.sites.set(c.id, this.pierSite(c));
      else if (def?.leisure?.kind === 'marina') this.sites.set(c.id, this.marinaSite(c));
      else if (def?.leisure?.kind === 'fishingpier') this.sites.set(c.id, this.fishingSite(c));
    }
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

  /** A gangway from a deck at height `y` down to a stage `long` metres out. */
  private static slope(from: { x: number; z: number }, y: number, yaw: number, long: number, to: number) {
    const drop = to - y;
    return { x: from.x, y, z: from.z, yaw, pitch: Math.atan2(drop, long), long: Math.hypot(long, drop) };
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
        site.gangways.push(WaterLifeRenderer.slope(root, deck, out, gap + 0.3, 0.74));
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
    let n = 0;
    for (const x of [-13.4, 13.4]) {
      // The finger begins where there is water under it, at the end of a gangway.
      let from = edge + 5;
      while (from < edge + 34 && h(x, from) > -0.7) from += 1;
      const long = D / 2 + 34 - from;
      if (long < 6) continue;
      const root = at(x, edge - 0.2);
      site.gangways.push(WaterLifeRenderer.slope(root, c.y + 0.06, out, from - edge + 0.4, 0.52));
      site.fingers.push({ ...at(x, from), yaw: out, long });
      for (const s of [-1, 1])
        for (let z = from + 2.6; z < from + long - 1.5; z += 4.1) {
          const own = hash(c.id, n++);
          const off = s * (1.1 + 4.6);
          if (h(x + off, z) > -0.7 || h(x + off * 1.7, z) > -0.5) continue;
          const p = at(x + off, z);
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
    const key = `${w.terrainVersion}|${this.runs.map((r) => r.key).join()}|${[...this.sites.keys()].join()}`;
    if (key === this.coursesKey || time - this.coursesAt < 1.5) return;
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
      if (def?.seaport || def?.waterfront === 'deep') block(c.x, c.z, 240);
      else if (def?.waterfront) block(c.x, c.z, 74);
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
      const r = Math.min(150, room[best]!) - 14;
      const own = hash(best, 5);
      const kind = r < 46 ? 'row' : marinas.length && k % 3 === 2 ? 'motor' : 'sail';
      this.courses.push({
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
      });
      // Nobody else in this one, nor right up against it.
      for (let c = 0; c < room.length; c++) {
        const d = Math.hypot(from + (c % n) * cell - x, from + Math.floor(c / n) * cell - z) - r - 10;
        if (d < room[c]!) room[c] = Math.max(0, d);
      }
    }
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

  // -------------------------------------------------------------- the frame

  update(f: LifeFrame): void {
    this.refreshLines();
    this.refreshSites();
    this.refreshCourses(f.time);
    const w = this.world;
    const beachKey = w.beach ? `${w.beachVersion}/${w.terrainVersion}/${w.roadsVersion}` : '';
    this.flocks ??= this.build();
    const target = this.target(f);
    if (beachKey !== this.beachKey) {
      this.beachKey = beachKey;
      this.cells = layBeach(w);
      this.sand.lay(w);
      this.sortedAt.x = Infinity;
    }
    this.brush?.update(f.distance);
    this.glow.value = clamp01((f.night - 0.25) / 0.4);
    const dt = Math.max(0, Math.min(0.5, f.time - this.lastTime));
    this.lastTime = f.time;
    for (const k of Object.values(this.flocks)) k.begin();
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
    for (const k of Object.values(this.flocks)) k.end();
  }

  /** The point on the water's level the camera looks at. */
  private target(f: LifeFrame): { x: number; z: number } {
    const e = f.camera.matrixWorld.elements;
    const p = f.camera.position;
    // (The camera looks down its own −z.)
    return { x: p.x - e[8]! * f.distance, z: p.z - e[10]! * f.distance };
  }

  private static pose: FerryPose = { x: 0, z: 0, heading: 0, speed: 0, leg: 0, d: 0, dir: 1 };

  private drawFerries(f: LifeFrame): void {
    this.ferries.length = 0;
    const o = WaterLifeRenderer.pose;
    for (const { run, line } of this.runs)
      for (let k = 0; k < run.boats; k++) {
        run.at(k, f.tick, o);
        this.ferries.push({ ...o, line });
        const [y, roll, pitch] = swell(o.x, o.z, o.heading, f.time, 0.7);
        this.flocks.ferry.add(o.x, y, o.z, o.heading, 1, WHITE, roll, pitch);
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
    this.stats.ferries = this.ferries.length;
  }

  private drawSites(f: LifeFrame, sky: Parameters<typeof beachCrowd>[0], hour: number): void {
    if (f.distance > FAR.piers) return;
    const near = f.distance < FAR.people;
    const k = this.flocks;
    const wait = clamp01(Math.min((hour - 5.5) / 2, (22.5 - hour) / 2)) * (sky.kind === 'storm' ? 0.2 : 1);
    const fish = shoreCrowd('fishingpier', sky, hour);
    for (const s of this.sites.values()) {
      for (const p of s.stages) k.stage.add(p.x, 0.03 * Math.sin(f.time * 0.8 + p.x), p.z, p.yaw);
      for (const g of s.gangways) k.gangway.add(g.x, g.y, g.z, g.yaw, [g.long, 1, 1], WHITE, 0, g.pitch);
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
    let left = this.quality.boats;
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
          // (`m` metres back along its round, which bulges and narrows a little.)
          const a = c.dir * ((f.tick * pace - m) / c.r) + (b / c.boats) * Math.PI * 2 + c.own * 6;
          const r = c.r * (0.84 + 0.16 * Math.sin(a * 2 + c.own * 9));
          p.x = c.x + Math.cos(a) * r;
          p.z = c.z + Math.sin(a) * r;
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
          (side >= 0 ? k.sail : k.sail2).add(
            p.x,
            y,
            p.z,
            heading,
            grow * 1.05,
            SAILS[Math.floor(own * 91) % SAILS.length],
            roll + side * 0.24 * blow,
            pitch,
          );
          this.wakes.add((m, o) => at(3 + m, o), 16, 1.5, 0.45 * grow);
        } else if (c.kind === 'motor') {
          k.motor.add(
            p.x,
            y + 0.12,
            p.z,
            heading,
            grow,
            HULLS[Math.floor(own * 83) % HULLS.length],
            roll - c.dir * 0.08,
            pitch + 0.09,
          );
          this.wakes.add((m, o) => at(2 + m, o), 34, 2.2, 0.9 * grow);
        } else {
          k.row.add(
            p.x,
            y,
            p.z,
            heading,
            grow,
            HULLS[1 + (Math.floor(own * 79) % 5)],
            roll,
            pitch + 0.02 * Math.sin(f.tick * 0.45),
          );
          this.wakes.add((m, o) => at(1.6 + m, o), 7, 0.8, 0.22 * grow);
        }
        boats++;
      }
    left -= boats;
    // At their moorings: more of them taken in summer, and those out sailing gone from theirs.
    const taken = MOORINGS.taken[(['spring', 'summer', 'autumn', 'winter'] as const)[seasonOf(f)]!];
    if (f.distance < FAR.piers)
      for (const s of this.sites.values())
        for (const m of s.moorings) {
          if (left <= 0) break;
          if (m.own >= taken) continue;
          const [y, roll, pitch] = swell(m.x, m.z, m.yaw, f.time, 1.25);
          (m.sail ? k.moored : k.motor).add(m.x, y, m.z, m.yaw, 1, m.color, roll, pitch);
          left--;
          boats++;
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
    this.sand.show(this.cells.length && !f.mapOn ? 1 - 0.92 * clamp01(f.look.snow * 1.4) : 0);
    this.stats.bathers = 0;
    if (!this.cells.length) return;
    // People pack up over a few seconds when the rain comes, and drift back when it stops.
    const want = beachCrowd(sky, hour);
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
    const k = this.flocks;
    const near = f.distance < FAR.people;
    const rough = sky.kind === 'storm' || (sky.kind === 'rain' && sky.strength > 0.6);
    let people = this.quality.bathers;
    let parasols = Math.round(this.quality.bathers * 0.7);
    let huts = Math.round(40 + this.quality.bathers * 0.35);
    if (f.distance > FAR.parasols) return;
    const flockOf: Record<Exclude<BeachKind, 'child' | 'lifeguard' | 'hut' | 'parasol'>, Flock> = {
      sunbather: k.sunbather,
      sitter: k.sitter,
      bather: k.bather,
      swimmer: k.swimmer,
      ring: k.ring,
      castle: k.castle,
    };
    for (const { cell } of this.order) {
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
        const a = f.time * 0.35 + t.own * 40;
        if (t.kind === 'swimmer' || t.kind === 'ring') {
          // Round and about in the shallows, the rings hardly at all.
          const r = t.kind === 'ring' ? 0.7 : 2.4;
          const x = t.x + Math.cos(a * 0.6) * r;
          const z = t.z + Math.sin(a * 0.6) * r;
          const y = 0.04 * Math.sin(f.time * 1.3 + t.own * 30) - (1 - grow) * 0.7;
          flockOf[t.kind].add(x, y, z, t.kind === 'ring' ? a * 0.4 : -a * 0.6 - Math.PI / 2, 1, t.color);
        } else if (t.kind === 'bather' || t.kind === 'child') {
          // On their feet: a step this way and that, and the odd jump.
          const x = t.x + Math.sin(a * 0.9) * 0.7;
          const z = t.z + Math.cos(a * 0.7) * 0.7;
          const jump = Math.max(0, Math.sin(f.time * 2.1 + t.own * 50) - 0.82) * 1.6;
          k.bather.add(x, t.y + jump, z, t.yaw + Math.sin(a) * 0.5, t.size * grow, t.color);
        } else flockOf[t.kind].add(t.x, t.y + 0.04, t.z, t.yaw, t.size * grow, t.color);
      }
    }
    this.stats.bathers = this.quality.bathers - Math.max(0, people);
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

  /** Show where a beach could go, and what the brush would take (null: put it away). */
  showBrush(b: { cells: ReadonlySet<number>; on: boolean } | null): void {
    if (!b) {
      this.brush?.dispose(this.group);
      this.brush = null;
      return;
    }
    this.brush ??= new BrushCells(this.world, this.group);
    this.brush.set(b.cells, b.on);
  }
}

/** The season most of the look is in (0 spring … 3 winter). */
function seasonOf(f: LifeFrame): number {
  const s = f.look.season;
  return s.indexOf(Math.max(...s));
}

/** How a boat rides at a point: its height, roll and pitch, the same for boats side by side. */
function swell(x: number, z: number, heading: number, time: number, k: number): [number, number, number] {
  const a = x * 0.05 + time * 0.9;
  const b = z * 0.063 - time * 0.7;
  const c = (x + z) * 0.11 + time * 1.4;
  const dx = 0.02 * Math.cos(a) + 0.012 * Math.cos(c);
  const dz = 0.017 * Math.cos(b) + 0.012 * Math.cos(c);
  const h = 0.05 * Math.sin(a) + 0.045 * Math.sin(b) + 0.02 * Math.sin(c);
  const fx = Math.cos(heading);
  const fz = -Math.sin(heading);
  return [h * k, (dx * fz - dz * fx) * 1.6 * k, (dx * fx + dz * fz) * k];
}

/**
 * The shore a beach could be painted along, while the brush is out: every cell with sand a pale gold, and
 * those under the brush bright, or red to be taken up.
 */
class BrushCells {
  private readonly mesh: Mesh;
  private readonly cells: number[] = [];
  private readonly col: BufferAttribute;
  private static readonly EDGE = 1.2;

  constructor(world: ClientWorld, group: Group) {
    const h = (x: number, z: number) => world.heightAt(x, z);
    for (let k = 0; k < GRID_RES * GRID_RES; k++) if (world.beach?.[k] || sandyAt(h, k)) this.cells.push(k);
    const N = 4;
    const pos: number[] = [];
    const idx: number[] = [];
    const g = new BufferGeometry();
    for (const k of this.cells) {
      const x0 = (k % GRID_RES) * GRID_CELL + BrushCells.EDGE;
      const z0 = Math.floor(k / GRID_RES) * GRID_CELL + BrushCells.EDGE;
      const step = (GRID_CELL - 2 * BrushCells.EDGE) / N;
      const base = pos.length / 3;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const x = x0 + i * step;
          const z = z0 + j * step;
          pos.push(x, Math.max(0.1, world.ground.h(x, z)) + 0.35, z);
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = base + j * (N + 1) + i;
          idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
    }
    this.col = new BufferAttribute(new Float32Array((pos.length / 3) * 4), 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aCol', this.col);
    g.setIndex(idx);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        vertexShader: `attribute vec4 aCol; varying vec4 vCol;
          void main() { vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec4 vCol;
          void main() { gl_FragColor = vCol;
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.name = 'beach-brush';
    this.mesh.renderOrder = WATER_ORDER + 1;
    this.mesh.frustumCulled = false;
    group.add(this.mesh);
  }

  set(under: ReadonlySet<number>, on: boolean): void {
    const free = [1, 0.85, 0.42, 0.3] as const;
    const hot = on ? ([1, 0.8, 0.2, 0.8] as const) : ([0.9, 0.25, 0.18, 0.7] as const);
    const per = this.col.count / Math.max(1, this.cells.length);
    this.cells.forEach((k, c) => {
      const v = under.has(k) ? hot : free;
      for (let i = 0; i < per; i++) this.col.setXYZW(c * per + i, v[0], v[1], v[2], v[3]);
    });
    this.col.needsUpdate = true;
  }

  /** (Nothing of it moves; far out it is lifted a little, clear of the ground's far version.) */
  update(distance: number): void {
    this.mesh.position.y = Math.min(6, distance / 400);
  }

  dispose(group: Group): void {
    group.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}

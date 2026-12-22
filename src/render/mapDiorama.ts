/**
 * A map as a model on a table (the new-city screen and the map editor's start): a block of the land cut
 * out with its earth showing down the sides, water to look into, toy trees, the road in and a flag where
 * the town begins. Another map and the land moves into its new shape. Drag to turn it.
 *
 * A small WebGL view of its own, made while the screen shows it and thrown away with it (as
 * `modelPreview.ts`). Its light, trees and colours are for this picture only: the game's terrain is
 * `terrain.ts`.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShadowMaterial,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mapGrid, type MapFacts, type MapGrid, type MapSource } from '../client/mapModel';
import type { ClimateId } from '../data/climate';
import { LAND_LOOK, type Flora } from './landLook';
import { cactusGeometry, jungleLow, palmGeometry } from './landTrees';
import { painted } from './geom';
import { HIGHWAY_CONNECT_X, MAP_SIZE } from '../data/world';

/** The block's side, in the view's own units, and metres to units (heights stand 1.9 times too tall). */
const SIDE = 100;
const UNIT = SIDE / MAP_SIZE;
const LIFT = UNIT * 1.9;
/** The block's foot, under the deepest water. */
const FOOT = -12;
/** How long the land takes to move into another shape, and trees to come up (ms). */
const MORPH_MS = 700;
const VIEW_FPS = 30;
const MAX_TREES = 2600;

const C = {
  sand: new Color(0xe8d6a4),
  low: new Color(0x93c45e),
  meadow: new Color(0x7fb552),
  high: new Color(0xb9b27c),
  rock: new Color(0x9d968c),
  snow: new Color(0xf5f8fb),
  wood: new Color(0x64994b),
  bed: new Color(0xb9b08a),
  deep: new Color(0x3f6f80),
  soil: new Color(0x6d4f36),
  clay: new Color(0xa9794d),
  stone: new Color(0x8b8177),
};
type Earth = typeof C;
/** The islands: white sand, bright shallows over it and the deep beyond, jungle, a coral shelf below. */
const ISLANDS: Earth = {
  ...C,
  sand: new Color(0xf4e4b6),
  low: new Color(0x8fca58),
  meadow: new Color(0x6db54e),
  high: new Color(0x7ea05c),
  rock: new Color(0x857b70),
  wood: new Color(0x4c9447),
  bed: new Color(0xc9e6c4),
  deep: new Color(0x1f7096),
  soil: new Color(0x7a5a3c),
  clay: new Color(0xd8bd8a),
  stone: new Color(0xa99c86),
};
/** The desert: sand, red rock in bands, a green strip, and red earth all the way down. */
const DESERT: Earth = {
  ...C,
  sand: new Color(0xeed9a8),
  low: new Color(0xeacb92),
  meadow: new Color(0xdca870),
  high: new Color(0xcf7f50),
  rock: new Color(0xb04e30),
  wood: new Color(0x6da048),
  bed: new Color(0x9a9468),
  deep: new Color(0x3c6c62),
  soil: new Color(0xc98a55),
  clay: new Color(0xb5603a),
  stone: new Color(0x8c4530),
};
const GRASS = new Color(0x93bd54);
const SILT = new Color(0xdcc7a0);
const CREAM = new Color(0xe8b684);
const earthOf = (climate: ClimateId): Earth =>
  climate === 'arid' ? DESERT : climate === 'tropical' ? ISLANDS : C;

/** The two trees of each kind of land on the table, a few units high, their colours in their corners. */
const TREES: Record<Flora, () => [BufferGeometry, BufferGeometry]> = {
  forest: () => {
    const conifer = new ConeGeometry(0.62, 2.1, 6);
    conifer.translate(0, 1.05, 0);
    const round = new IcosahedronGeometry(0.72, 0);
    round.translate(0, 0.85, 0);
    return [painted(conifer, WHITE), painted(round, WHITE)];
  },
  tropical: () => [palmGeometry().scale(0.4, 0.4, 0.4), jungleLow().scale(0.42, 0.42, 0.42)],
  desert: () => [palmGeometry().scale(0.4, 0.4, 0.4), cactusGeometry().scale(0.34, 0.34, 0.34)],
};
const WHITE = new Color(1, 1, 1);

/** A steady number from 0 to 1 for a cell (the same trees each time a map is shown). */
function hash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Soft patches from 0 to 1, about one to a unit of `x` and `z`: steady numbers, blended between. */
function patches(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (z - j) ** 2 * (3 - 2 * (z - j));
  const at = (a: number, b: number) => hash((i + a) * 733 + (j + b) * 8191);
  const near = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
  return near + (at(0, 1) + (at(1, 1) - at(0, 1)) * u - near) * v;
}

const ease = (t: number) => 1 - (1 - t) ** 3;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export interface DioramaOptions {
  /** Cells a side (fewer on a phone). */
  detail?: number;
  shadows?: boolean;
  /** Reduced motion: no sway, no morph, no drifting clouds. */
  still?: boolean;
}

export class MapDiorama {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(26, 1, 10, 900);
  private table = new Group();
  private n: number;
  private land: Mesh<BufferGeometry, MeshLambertMaterial>;
  private sides: Mesh<BufferGeometry, MeshLambertMaterial>;
  private brim: Mesh<BufferGeometry, MeshPhongMaterial>;
  private trees: [InstancedMesh, InstancedMesh];
  private flora: Flora = 'forest';
  private earth: Earth = C;
  private wet: MeshPhongMaterial;
  private flag = new Group();
  private clouds = new Group();
  private roads: Mesh[] = [];
  /** The heights and colours now drawn, and those they are moving between. */
  private now: Float32Array;
  private from: { h: Float32Array; c: Float32Array };
  private to: { h: Float32Array; c: Float32Array };
  private began = -Infinity;
  private grid: MapGrid | null = null;
  /** Maps sampled lately (going back and forth between a few is common, and each takes a moment). */
  private grids = new Map<string, MapGrid>();
  private src: MapSource | null = null;
  /** The table's turn: where it sways round, the finger's part, and how fast it was let go. */
  private yaw = 0.62;
  private spin = 0;
  private clock = 0;
  private held = -1;
  private heldX = 0;
  private frame = 0;
  private drawn = 0;
  private last = 0;
  private dirty = true;
  private opt: Required<DioramaOptions>;
  private off: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    options: DioramaOptions = {},
  ) {
    this.opt = { detail: 160, shadows: true, still: false, ...options };
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = this.opt.shadows;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    const n = (this.n = this.opt.detail);
    const verts = (n + 1) ** 2;
    this.now = new Float32Array(verts);
    this.from = { h: new Float32Array(verts), c: new Float32Array(verts * 3) };
    this.to = { h: new Float32Array(verts), c: new Float32Array(verts * 3) };

    const sun = new DirectionalLight(0xfff1d6, 2.6);
    sun.position.set(-70, 95, 40);
    sun.castShadow = this.opt.shadows;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.35;
    sun.shadow.intensity = 0.55;
    const s = sun.shadow.camera;
    [s.left, s.right, s.top, s.bottom, s.near, s.far] = [-82, 82, 82, -82, 10, 260];
    this.scene.add(sun, new HemisphereLight(0xe4f1ff, 0xa39c7a, 1.45), this.table);

    const lit = { vertexColors: true } as const;
    this.land = new Mesh(this.landGeometry(), new MeshLambertMaterial(lit));
    this.land.receiveShadow = this.land.castShadow = true;
    this.sides = new Mesh(new BufferGeometry(), new MeshLambertMaterial(lit));
    this.sides.receiveShadow = true;
    const wet = (this.wet = new MeshPhongMaterial({
      color: 0x3d93c9,
      transparent: true,
      opacity: 0.78,
      shininess: 90,
      specular: 0x9fd0ee,
      side: DoubleSide,
      depthWrite: false,
    }));
    const water = new Mesh(new PlaneGeometry(SIDE, SIDE), wet);
    water.rotation.x = -Math.PI / 2;
    water.receiveShadow = true;
    this.brim = new Mesh(new BufferGeometry(), wet);
    this.table.add(this.land, this.sides, water, this.brim, this.tray());

    const bark = new MeshLambertMaterial({ vertexColors: true });
    const [tall, round] = TREES.forest();
    this.trees = [new InstancedMesh(tall, bark, MAX_TREES), new InstancedMesh(round, bark, MAX_TREES)];
    for (const t of this.trees) {
      t.castShadow = this.opt.shadows;
      t.count = 0;
      t.frustumCulled = false;
      this.table.add(t);
    }
    this.makeFlag();
    this.makeClouds();
    // The table's own soft shadow, on whatever the canvas stands over.
    const floor = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FOOT - 3.2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.listen();
  }

  // ———————————————————————————————————— What stands on the table ————————————————————————————————————

  private landGeometry(): BufferGeometry {
    const n = this.n;
    const w = n + 1;
    const g = new BufferGeometry();
    const pos = new Float32Array(w * w * 3);
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 3;
        pos[k] = (i / n - 0.5) * SIDE;
        pos[k + 2] = (j / n - 0.5) * SIDE;
      }
    const idx = new Uint32Array(n * n * 6);
    let q = 0;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * w + i;
        idx.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], q);
        q += 6;
      }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(w * w * 3), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(w * w * 3), 3));
    g.setIndex(new BufferAttribute(idx, 1));
    return g;
  }

  /** The wooden tray the block stands in. */
  private tray(): Mesh {
    const half = SIDE / 2 + 2.6;
    const r = 5;
    const s = new Shape();
    s.moveTo(-half + r, -half);
    s.lineTo(half - r, -half);
    s.quadraticCurveTo(half, -half, half, -half + r);
    s.lineTo(half, half - r);
    s.quadraticCurveTo(half, half, half - r, half);
    s.lineTo(-half + r, half);
    s.quadraticCurveTo(-half, half, -half, half - r);
    s.lineTo(-half, -half + r);
    s.quadraticCurveTo(-half, -half, -half + r, -half);
    const g = new ExtrudeGeometry(s, { depth: 2.4, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, FOOT - 2.6, 0);
    const tray = new Mesh(g, new MeshLambertMaterial({ color: 0xc58f5c }));
    tray.receiveShadow = tray.castShadow = true;
    return tray;
  }

  private makeFlag(): void {
    const pole = new Mesh(
      new CylinderGeometry(0.22, 0.22, 9, 8),
      new MeshLambertMaterial({ color: 0xfffaf0 }),
    );
    pole.position.y = 4.5;
    const cloth = new Mesh(
      new BoxGeometry(4.6, 2.8, 0.22),
      new MeshLambertMaterial({ color: 0xff5a3c, emissive: 0x7a1f10 }),
    );
    cloth.position.set(2.4, 7.4, 0);
    const knob = new Mesh(new IcosahedronGeometry(0.5, 1), new MeshLambertMaterial({ color: 0xffc83d }));
    knob.position.y = 9.2;
    this.flag.add(pole, cloth, knob);
    this.flag.traverse((o) => (o.castShadow = this.opt.shadows));
    this.table.add(this.flag);
  }

  private makeClouds(): void {
    const puff = new IcosahedronGeometry(1, 2);
    const white = new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.93 });
    for (const [x, z, k] of [
      [-30, -34, 1],
      [34, -18, 0.75],
      [6, 40, 0.6],
    ] as const) {
      const c = new Group();
      for (const [dx, dy, dz, r] of [
        [0, 0, 0, 3.4],
        [3.6, -0.5, 0.6, 2.5],
        [-3.5, -0.6, -0.3, 2.3],
        [1.2, 1.2, -1.2, 2.4],
      ] as const) {
        const m = new Mesh(puff, white);
        m.position.set(dx, dy, dz);
        m.scale.set(r, r * 0.72, r);
        c.add(m);
      }
      c.scale.setScalar(k);
      c.position.set(x, 23 + k * 4, z);
      this.clouds.add(c);
    }
    this.table.add(this.clouds);
  }

  // ——————————————————————————————————————————— The land ———————————————————————————————————————————

  /** Show a map, the land moving into its shape (unless `now`); what it is like, for the words beside it. */
  show(src: MapSource, now = false): MapFacts {
    if (this.src?.key === src.key && this.grid) return this.grid.facts;
    const first = !this.src;
    this.src = src;
    const grid = (this.grid = this.sampled(src));
    this.from.h.set(this.now);
    this.from.c.set((this.land.geometry.getAttribute('color') as BufferAttribute).array as Float32Array);
    this.to.h.set(grid.heights);
    this.dress(src.climate);
    this.paint(grid, src);
    this.plant(grid, src);
    this.lay(src);
    this.began = now || first || this.opt.still ? -Infinity : performance.now();
    this.settle(this.began === -Infinity ? 1 : 0);
    this.dirty = true;
    this.draw();
    return grid.facts;
  }

  /** The land's own earth, water and trees, by its climate. */
  private dress(climate: ClimateId): void {
    this.earth = earthOf(climate);
    const [hue, opacity] =
      climate === 'tropical' ? [0x2bb4cc, 0.56] : climate === 'arid' ? [0x3b9c93, 0.8] : [0x3d93c9, 0.78];
    this.wet.color.setHex(hue);
    this.wet.opacity = opacity;
    // (Hardly a cloud over the desert.)
    this.clouds.children.forEach((c, i) => (c.visible = climate !== 'arid' || i === 2));
    const { flora } = LAND_LOOK[climate];
    if (flora === this.flora) return;
    this.flora = flora;
    TREES[flora]().forEach((g, i) => {
      const t = this.trees[i]!;
      t.geometry.dispose();
      t.geometry = g;
    });
  }

  private sampled(src: MapSource): MapGrid {
    const had = this.grids.get(src.key);
    const grid = had ?? mapGrid(src, this.n);
    this.grids.delete(src.key);
    this.grids.set(src.key, grid);
    if (this.grids.size > 8) this.grids.delete(this.grids.keys().next().value!);
    return grid;
  }

  /** The colour of each point of the ground: sand, meadow, hilltop, rock, woods' floor, snow, water's bed. */
  private paint(grid: MapGrid, src: MapSource): void {
    const { n, heights, forest } = grid;
    const w = n + 1;
    const step = MAP_SIZE / n;
    const c = new Color();
    const C = this.earth;
    const arid = src.climate === 'arid';
    const alpine = src.climate === 'alpine';
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        const h = heights[k]!;
        const dx = heights[j * w + Math.min(n, i + 1)]! - heights[j * w + Math.max(0, i - 1)]!;
        const dz = heights[Math.min(n, j + 1) * w + i]! - heights[Math.max(0, j - 1) * w + i]!;
        const slope = Math.hypot(dx, dz) / (2 * step);
        if (h < 0) c.lerpColors(C.bed, C.deep, clamp01(-h / 7));
        else if (h < 1.7) c.copy(C.sand);
        else if (arid)
          this.desertAt(
            src,
            i * step,
            j * step,
            h,
            slope,
            forest[Math.min(n - 1, j) * n + Math.min(n - 1, i)]!,
            c,
          );
        else {
          // (Large patches and small ones, turned from the grid, so a flat meadow shows no stripes.)
          const x = (i * 0.8 + j * 0.6) / n;
          const z = (j * 0.8 - i * 0.6) / n;
          const blotch = 0.62 * patches(x * 8, z * 8) + 0.38 * patches(x * 21 + 9, z * 21);
          c.lerpColors(C.low, C.meadow, clamp01(blotch * 1.3 - 0.15));
          c.lerp(C.high, clamp01((h - 24) / 70));
          const f = forest[Math.min(n - 1, j) * n + Math.min(n - 1, i)]!;
          c.lerp(C.wood, clamp01((f - 0.2) * 1.4));
          c.lerp(C.rock, clamp01((slope - 0.32) * 3.2));
          if (alpine) c.lerp(C.snow, clamp01((h - 52) / 22) * clamp01(1.5 - slope * 1.6));
          c.lerp(C.sand, clamp01((2.6 - h) / 0.9) * 0.8);
        }
        // (Vertex colours are taken as linear light; these were picked on a screen.)
        this.to.c[k * 3] = c.r;
        this.to.c[k * 3 + 1] = c.g;
        this.to.c[k * 3 + 2] = c.b;
      }
  }

  /** The desert's ground: sand in patches, red banded rock, silt in the dry riverbeds, grass by the river. */
  private desertAt(
    src: MapSource,
    x: number,
    z: number,
    h: number,
    slope: number,
    f: number,
    c: Color,
  ): void {
    const blotch = 0.6 * patches(x / 230, z / 230) + 0.4 * patches(x / 84 + 9, z / 84);
    c.lerpColors(DESERT.low, DESERT.meadow, clamp01(blotch * 1.2 - 0.25));
    c.lerp(DESERT.high, clamp01((h - 11) / 14) * 0.85);
    const own = src.ground?.(x, z);
    if (own && own.wash > 0) c.lerp(SILT, own.wash * 0.9);
    const green = own ? own.green : clamp01((5 - h) / 1.6);
    if (green > 0) c.lerp(f > 0.3 ? DESERT.wood : GRASS, clamp01(green * 1.5 - 0.3));
    const steep = clamp01((slope - 0.3) * 2.6);
    // (Bands of rock by height, a pale one now and then.)
    if (steep > 0) c.lerp(Math.floor(h / 9) % 3 === 1 ? CREAM : DESERT.rock, steep * 0.9);
  }

  /** Toy trees in the woods, the same ones each time a map is shown. */
  private plant(grid: MapGrid, src: MapSource): void {
    const { n, forest } = grid;
    const step = MAP_SIZE / n;
    const [conifers, rounds] = this.trees;
    const forested = this.flora === 'forest';
    const hilly = src.climate === 'alpine' ? 0.95 : src.climate === 'continental' ? 0.6 : 0.4;
    // Which of the land's two trees: palms by the water, jungle or cacti away from it.
    const first = (y: number, f: number, roll: number) =>
      forested ? roll < hilly : this.flora === 'desert' ? f > 0.24 && y < 6 : roll < (y < 5 ? 0.9 : 0.3);
    /** Woods thinner than this have no trees on the table (a cactus stands in the thinnest). */
    const bare = this.flora === 'desert' ? 0.03 : 0.12;
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const col = new Color();
    let a = 0;
    let b = 0;
    // A tree to so many cells, whatever the detail.
    const every = (n / 160) ** 2;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const f = forest[j * n + i]!;
        const k = j * n + i;
        if (f < bare || hash(k) > (f * 0.34) / every) continue;
        const x = (i + hash(k + 7e5)) * step;
        const z = (j + hash(k + 9e5)) * step;
        const y = src.height(x, z);
        if (y < 1.8) continue;
        const conifer = first(y, f, hash(k + 3e5));
        const at = conifer ? a : b;
        if (at >= MAX_TREES) continue;
        const s = 0.85 + hash(k + 5e5) * 0.6;
        q.setFromAxisAngle(up, hash(k + 1e6) * 6.3);
        m.compose(
          new Vector3(x * UNIT - SIDE / 2, y * LIFT - 0.05, z * UNIT - SIDE / 2),
          q,
          new Vector3(s, s, s),
        );
        const t = conifer ? conifers : rounds;
        t.setMatrixAt(at, m);
        const shade = hash(k + 2e6);
        if (forested)
          col.setHex(conifer ? 0x3f7d4a : 0x5d9c43).offsetHSL((shade - 0.5) * 0.04, 0, (shade - 0.5) * 0.09);
        else col.setScalar(0.92 + shade * 0.2);
        t.setColorAt(at, col);
        if (conifer) a++;
        else b++;
      }
    conifers.count = a;
    rounds.count = b;
    for (const t of this.trees) {
      t.instanceMatrix.needsUpdate = true;
      if (t.instanceColor) t.instanceColor.needsUpdate = true;
    }
  }

  /** The road in from the highway (and a railway), and the flag at its end. */
  private lay(src: MapSource): void {
    for (const r of this.roads) {
      this.table.remove(r);
      r.geometry.dispose();
      (r.material as MeshLambertMaterial).dispose();
    }
    this.roads = [];
    const strip = (z: number, reach: number, width: number, colour: number) => {
      const parts = 8;
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= parts; i++) {
        const x = (reach * i) / parts;
        const y = src.height(x, z) * LIFT + 0.22;
        for (const s of [-1, 1])
          pos.push(x * UNIT - SIDE / 2 - (i ? 0 : 0.02), y, z * UNIT - SIDE / 2 + s * width);
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new Mesh(g, new MeshLambertMaterial({ color: colour, side: DoubleSide }));
      m.receiveShadow = true;
      this.table.add(m);
      this.roads.push(m);
    };
    const reach = HIGHWAY_CONNECT_X + 110;
    strip(src.highwayZ, reach, 0.95, 0x5a626c);
    if (src.railZ !== null) strip(src.railZ, reach, 0.6, 0x8a6a45);
    this.flag.position.set(
      reach * UNIT - SIDE / 2 + 0.6,
      src.height(reach, src.highwayZ) * LIFT,
      src.highwayZ * UNIT - SIDE / 2,
    );
  }

  /** The land `t` of the way from the last map to this one: its heights, colours, light and cut sides. */
  private settle(t: number): void {
    const e = ease(clamp01(t));
    const n = this.n;
    const w = n + 1;
    const g = this.land.geometry;
    const pos = (g.getAttribute('position') as BufferAttribute).array as Float32Array;
    const nrm = (g.getAttribute('normal') as BufferAttribute).array as Float32Array;
    const col = (g.getAttribute('color') as BufferAttribute).array as Float32Array;
    for (let k = 0; k < w * w; k++) {
      const h = this.from.h[k]! + (this.to.h[k]! - this.from.h[k]!) * e;
      this.now[k] = h;
      pos[k * 3 + 1] = h * LIFT;
    }
    for (let k = 0; k < col.length; k++) col[k] = this.from.c[k]! + (this.to.c[k]! - this.from.c[k]!) * e;
    const run = (2 * SIDE) / n;
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        const x = (this.now[j * w + Math.max(0, i - 1)]! - this.now[j * w + Math.min(n, i + 1)]!) * LIFT;
        const z = (this.now[Math.max(0, j - 1) * w + i]! - this.now[Math.min(n, j + 1) * w + i]!) * LIFT;
        const l = Math.hypot(x, run, z);
        nrm[k * 3] = x / l;
        nrm[k * 3 + 1] = run / l;
        nrm[k * 3 + 2] = z / l;
      }
    for (const a of ['position', 'normal', 'color'])
      (g.getAttribute(a) as BufferAttribute).needsUpdate = true;
    g.computeBoundingSphere();
    this.cut();
    // The old map's trees went when the new one was picked; these come up as the land settles.
    const grow = this.began === -Infinity ? 1 : clamp01((t - 0.45) / 0.55);
    for (const m of this.trees) {
      m.visible = grow > 0;
      m.scale.y = Math.max(0.001, ease(grow));
    }
    this.flag.scale.setScalar(Math.max(0.001, ease(clamp01(t * 1.4 - 0.4)) * 1.35));
    for (const r of this.roads) r.visible = t > 0.8;
  }

  /** The block's four cut sides, soil over clay over stone, and the water's edge where there is water. */
  private cut(): void {
    const n = this.n;
    const w = n + 1;
    const edges: [(i: number) => number, (i: number) => [number, number], [number, number]][] = [
      [(i) => i, (i) => [i / n - 0.5, -0.5], [0, -1]],
      [(i) => n * w + i, (i) => [i / n - 0.5, 0.5], [0, 1]],
      [(i) => i * w, (i) => [-0.5, i / n - 0.5], [-1, 0]],
      [(i) => i * w + n, (i) => [0.5, i / n - 0.5], [1, 0]],
    ];
    const rows = 5;
    const pos = new Float32Array(4 * w * rows * 3);
    const nrm = new Float32Array(pos.length);
    const col = new Float32Array(pos.length);
    const idx: number[] = [];
    const wetPos: number[] = [];
    const wetIdx: number[] = [];
    let v = 0;
    edges.forEach(([at, xz, out], side) => {
      for (let i = 0; i < w; i++) {
        const top = this.now[at(i)]! * LIFT;
        const [x, z] = xz(i);
        // Bands that follow the ground a little and settle level towards the foot.
        const wave = Math.sin(i * 0.09 + side * 2) * 0.35;
        const ys = [
          top,
          top - 0.8,
          Math.min(top - 1.2, -3 + top * 0.35 + wave),
          Math.min(top - 1.6, -7.5 + wave * 0.6),
          FOOT,
        ];
        const E = this.earth;
        const bands = [E.soil, E.soil, E.clay, E.stone, E.stone];
        for (let r = 0; r < rows; r++) {
          pos.set([x * SIDE, Math.max(FOOT, ys[r]!), z * SIDE], v * 3);
          nrm.set([out[0], 0, out[1]], v * 3);
          const c = bands[r]!;
          const d = 0.94 + 0.06 * Math.sin(i * 0.4 + r);
          col.set([c.r * d, c.g * d, c.b * d], v * 3);
          if (i < n && r < rows - 1) {
            const a = v;
            const b = v + rows;
            const flip = side === 0 || side === 3;
            if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1);
            else idx.push(a, a + 1, b, a + 1, b + 1, b);
          }
          v++;
        }
        if (i < n) {
          const next = this.now[at(i + 1)]! * LIFT;
          if (top < 0 || next < 0) {
            const [x2, z2] = xz(i + 1);
            const k = wetPos.length / 3;
            wetPos.push(x * SIDE, 0, z * SIDE, x2 * SIDE, 0, z2 * SIDE);
            wetPos.push(x * SIDE, Math.min(0, top), z * SIDE, x2 * SIDE, Math.min(0, next), z2 * SIDE);
            wetIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
          }
        }
      }
    });
    const g = this.sides.geometry;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nrm, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    if (!g.index) g.setIndex(idx);
    g.computeBoundingSphere();
    this.sides.material.side = DoubleSide;
    this.brim.geometry.dispose();
    const b = new BufferGeometry();
    b.setAttribute('position', new BufferAttribute(new Float32Array(wetPos), 3));
    b.setIndex(wetIdx);
    b.computeVertexNormals();
    this.brim.geometry = b;
  }

  // ———————————————————————————————————————— Looking at it ————————————————————————————————————————

  private listen(): void {
    const c = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => {
      c.addEventListener(k, f);
      this.off.push(() => c.removeEventListener(k, f));
    };
    on('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      this.held = e.pointerId;
      this.heldX = e.clientX;
      this.spin = 0;
      c.setPointerCapture(e.pointerId);
    });
    on('pointermove', (e) => {
      if (e.pointerId !== this.held) return;
      const d = (e.clientX - this.heldX) * 0.009;
      this.heldX = e.clientX;
      this.yaw += d;
      this.spin = d * 60;
      this.dirty = true;
      if (!this.frame) this.draw();
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.held) this.held = -1;
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('keydown', (e) => {
      if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
      e.preventDefault();
      this.yaw += e.code === 'ArrowLeft' ? -0.2 : 0.2;
      this.dirty = true;
      if (!this.frame) this.draw();
    });
  }

  private place(width: number, height: number, yaw: number, low = 3): void {
    this.camera.aspect = width / height;
    // The whole block in view, corner to corner, at any turn: as near as the view's shape lets it be, and
    // a little low in it (its name stands over the top left).
    // (In a wide, short view it stands lower and a little farther off, clear of the words over it.)
    const short = low > 0 && this.camera.aspect > 1.9;
    const reach = Math.max(short ? 306 : 288, 384 / this.camera.aspect);
    const tilt = 0.7;
    this.camera.position.set(0, Math.sin(tilt) * reach, Math.cos(tilt) * reach);
    this.camera.lookAt(0, short ? low + 3.5 : low, 0);
    this.camera.updateProjectionMatrix();
    this.table.rotation.y = yaw;
  }

  private draw(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h || !this.src) return;
    const size = this.renderer.getSize(new Vector2());
    if (size.x !== w || size.y !== h) this.renderer.setSize(w, h, false);
    this.place(w, h, this.yaw + (this.opt.still ? 0 : Math.sin(this.clock * 0.28) * 0.3));
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }

  /** A still picture of a map (for its card), drawn with this view before it shows its own. */
  picture(src: MapSource, width: number, height: number): string {
    const was = { src: this.src, ratio: this.renderer.getPixelRatio(), clouds: this.clouds.visible };
    this.clouds.visible = false;
    this.show(src, true);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.place(width, height, 0.62, -5);
    this.camera.zoom = 1.06;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    const url = this.canvas.toDataURL('image/webp', 0.88);
    this.camera.zoom = 1;
    this.renderer.setPixelRatio(was.ratio);
    this.clouds.visible = was.clouds;
    if (was.src) this.show(was.src, true);
    return url;
  }

  /** The canvas has another size on the page. */
  resized(): void {
    this.dirty = true;
    if (!this.frame || this.opt.still) this.draw();
  }

  start(): void {
    if (this.frame) return;
    this.last = performance.now();
    const step = (t: number) => {
      this.frame = requestAnimationFrame(step);
      const dt = Math.min(0.1, (t - this.last) / 1000);
      const m = (t - this.began) / MORPH_MS;
      const moving = this.began !== -Infinity;
      if (t - this.drawn < 1000 / VIEW_FPS - 2 && !moving) return;
      this.last = t;
      this.drawn = t;
      if (moving) {
        this.settle(m);
        if (m >= 1) this.began = -Infinity;
      }
      if (this.held < 0 && Math.abs(this.spin) > 0.02) {
        this.yaw += this.spin * dt;
        this.spin *= Math.exp(-dt * 3.5);
        this.dirty = true;
      }
      if (!this.opt.still) {
        // It sways a little while nobody holds it, and the clouds drift over.
        if (this.held < 0) this.clock += dt;
        for (const c of this.clouds.children) {
          c.position.x += dt * 1.1;
          if (c.position.x > 58) c.position.x = -58;
        }
        this.dirty = true;
      }
      if (this.dirty || moving) this.draw();
    };
    this.frame = requestAnimationFrame(step);
  }

  stop(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  dispose(): void {
    this.stop();
    for (const f of this.off) f();
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      for (const x of m.material ? [m.material].flat() : []) x.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

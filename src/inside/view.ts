import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  DynamicDrawUsage,
  FloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  RedFormat,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  AdditiveBlending,
  type IUniform,
} from 'three';
import { rgbOf, type Paint } from './colours';
import { BEAT, Disco } from './disco';
import { figureParts, JOINTS, PIVOT, poseAt, sizeOf, waving, type Build } from './figure';
import {
  BACK_FRAG,
  BACK_VERT,
  DEPTH_FRAG,
  DEPTH_VERT,
  HALO_FRAG,
  HALO_VERT,
  LAMPS,
  PANE_FRAG,
  PANE_VERT,
  PANES,
  ROOM_FRAG,
  ROOM_VERT,
} from './glsl';
import type { Part, Pose } from './maker';
import { insidePlan } from './plan';
import type { Built } from './recipe';
import { THICK } from './shell';
import { lightAt, type Light, type When } from './sky';

/**
 * A room on the screen: a canvas and a graphics context of its own, as the builder has (the city's picture waits
 * behind it and is drawn once a second). All rooms share the one: a browser keeps some sixteen contexts at the most and
 * Safari counts those already closed, so a new one for each door would end in the city's own being taken. When the
 * player leaves, everything in it is given back but the compiled shaders. Everything in the room is one mesh, everybody
 * in it another; what moves is moved by a small table the graphics chip looks up (`uMoves`), so a room full of
 * things that turn, swing and light up is still a handful of draw calls.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Somebody in the room, as the view is told of them. */
export interface Shown {
  key: string;
  build: Build;
  /** Where their feet are; or, sitting or lying, what they sit or lie on. */
  at: [number, number, number];
  /** Degrees, 0 to the street, as a piece's. */
  face: number;
  pose: Pose | 'walk' | 'jump';
  /** How fast they walk (0 to 1), and how far they have come. */
  walk?: number;
  phase?: number;
  /** Seconds into a wave (less than nothing: none), and how much of them there is to see (0 to 1; none: all). */
  wave?: number;
  seen?: number;
}

const FOV = 27;
const TILT = { least: 0.24, most: 1.25 };
const COLOUR_ROWS = 4;

/** Triangles with their colours and movers, on the graphics chip. */
class Body {
  readonly geometry = new BufferGeometry();
  readonly moves: Float32Array;
  readonly texture: DataTexture;
  readonly tris: number;

  constructor(parts: readonly Part[], moverOf: (p: Part, i: number) => number, movers: number, paint: Paint) {
    const n = parts.reduce((s, p) => s + p.t.length / 3, 0);
    this.tris = n / 3;
    const pos = new Float32Array(n * 3);
    const nor = new Int8Array(n * 3);
    const col = new Uint8Array(n * 4);
    const info = new Uint8Array(n * 4);
    let at = 0;
    parts.forEach((p, i) => {
      pos.set(p.t, at * 3);
      for (let k = 0; k < p.n.length; k++) nor[at * 3 + k] = Math.round(p.n[k]! * 127);
      const [r, g, b] = rgbOf(p.c, paint);
      const m = moverOf(p, i);
      const c = p.t.length / 3;
      for (let k = at; k < at + c; k++) {
        col[k * 4] = r;
        col[k * 4 + 1] = g;
        col[k * 4 + 2] = b;
        col[k * 4 + 3] = Math.round(p.gloss * 255);
        info[k * 4] = m & 255;
        info[k * 4 + 1] = m >> 8;
        info[k * 4 + 2] = Math.round(Math.min(1, p.glow) * 255);
        info[k * 4 + 3] = p.casts ? 1 : 0;
      }
      at += c;
    });
    this.geometry.setAttribute('position', new BufferAttribute(pos, 3));
    this.geometry.setAttribute('normal', new BufferAttribute(nor, 3, true));
    this.geometry.setAttribute('aColor', new BufferAttribute(col, 4, true));
    this.geometry.setAttribute('aInfo', new BufferAttribute(info, 4));
    this.moves = new Float32Array(Math.max(1, movers) * 16);
    for (let i = 0; i < Math.max(1, movers); i++) this.set(i, IDENTITY, 0);
    this.texture = new DataTexture(this.moves, COLOUR_ROWS, Math.max(1, movers), RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;
    this.texture.needsUpdate = true;
  }

  /** `gone`: how much of it is not there (0: all of it is). */
  set(i: number, m: Mat, glow: number, gone = 0): void {
    const k = i * 16;
    const a = this.moves;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) a[k + r * 4 + c] = m[c * 3 + r]!;
    a[k + 12] = glow;
    a[k + 13] = gone;
  }

  dispose(): void {
    this.geometry.dispose();
    this.texture.dispose();
  }
}

/** Three columns and a shift. */
type Mat = number[];
const IDENTITY: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

function mul(a: Mat, b: Mat): Mat {
  const o = new Array<number>(12);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 3; r++)
      o[c * 3 + r] =
        a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]! + (c === 3 ? a[9 + r]! : 0);
  return o;
}

/** A turn of `a` radians about an axis through `p`. */
function about(axis: readonly number[], p: readonly number[], a: number): Mat {
  const [x, y, z] = axis as [number, number, number];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const t = 1 - c;
  const m = [
    t * x * x + c,
    t * x * y + s * z,
    t * x * z - s * y,
    t * x * y - s * z,
    t * y * y + c,
    t * y * z + s * x,
    t * x * z + s * y,
    t * y * z - s * x,
    t * z * z + c,
    0,
    0,
    0,
  ];
  for (let r = 0; r < 3; r++) m[9 + r] = p[r]! - (m[r]! * p[0]! + m[3 + r]! * p[1]! + m[6 + r]! * p[2]!);
  return m;
}
const shift = (v: readonly number[], k = 1): Mat => [
  1,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  v[0]! * k,
  v[1]! * k,
  v[2]! * k,
];
const grow = (p: readonly number[], k: number, ky = k): Mat => [
  k,
  0,
  0,
  0,
  ky,
  0,
  0,
  0,
  k,
  p[0]! * (1 - k),
  p[1]! * (1 - ky),
  p[2]! * (1 - k),
];

/** What is left of a folded wall: its foot. */
const STUB = 0.12;

export interface ViewOptions {
  pixelRatio: number;
  shadows: boolean;
  /** Side of the shadow maps (px). */
  shadowSize?: number;
}

/** The one there is, while nobody is in a room. */
let resting: RoomView | null = null;

export class RoomView {
  /** The rooms' one view: the last door's, or a new one. Throws where the browser has no picture left to give. */
  static borrow(opts: ViewOptions): RoomView {
    const had = resting;
    resting = null;
    if (had && !had.renderer.getContext().isContextLost()) {
      had.setOptions(opts);
      return had;
    }
    // (A phone takes the context of a page that has been away for long.)
    had?.dispose();
    return new RoomView(document.createElement('canvas'), opts);
  }
  /** The player has gone out: the memory goes back, and the canvas waits for the next door. */
  static giveBack(view: RoomView): void {
    view.empty();
    view.canvas.remove();
    view.resize(1, 1, { x: 0, y: 0, w: 1, h: 1 });
    view.stats.frames = 0;
    resting = view;
  }

  private renderer: WebGLRenderer;
  private scene = new Scene();
  readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 120);
  private key = new DirectionalLight(0xffffff, 1);
  private sun = new DirectionalLight(0xffffff, 1);
  private uniforms: Record<string, IUniform>;
  private solid: ShaderMaterial;
  private clear: ShaderMaterial;
  private people: ShaderMaterial;
  private depth: ShaderMaterial;
  private peopleDepth: ShaderMaterial;
  private paneMaterial: ShaderMaterial;
  private backMaterial: ShaderMaterial;
  private haloMaterial: ShaderMaterial;
  private shade = new DataTexture(new Uint8Array([255]), 1, 1, RedFormat);
  private back: Mesh;
  private body: Body | null = null;
  private glass: Body | null = null;
  private crowd: Body | null = null;
  private meshes: (Mesh | Points)[] = [];
  private crowdMesh: Mesh | null = null;
  private disco: Disco | null = null;
  private beat = 0;
  private halos: Points | null = null;
  private cast: Shown[] = [];
  private castKey = '';
  private castOutfits: Build['outfit'][] = [];
  room: Built | null = null;
  private when: When = { hour: 12, season: 'summer', weather: 'clear' };
  light: Light = lightAt(this.when);

  /** Of each toy: whether it is on, how far it has got (0 to 1), how long it has run, and when it stops by itself. */
  toys: { on: boolean; k: number; ran: number; until: number; touched: boolean }[] = [];
  /** How far down each wall is folded: 0 up, 1 down. */
  private folds: number[] = [];
  private started = -1;
  private last = 0;
  time = 0;
  /** No swaying, nobody fidgets. */
  calm = false;

  yaw = 0.24;
  tilt = 0.62;
  /** How much nearer than the whole room: 1 fits it. */
  near = 1;
  private goal = { yaw: 0.24, tilt: 0.62, near: 1 };
  /** What the camera looks at, and what it would like to. */
  private look = new Vector3();
  private lookGoal = new Vector3();
  private width = 2;
  private height = 2;
  private free: Rect = { x: 0, y: 0, w: 2, h: 2 };
  private far = 20;
  readonly stats = { frames: 0, calls: 0, tris: 0, ms: 0 };

  constructor(
    readonly canvas: HTMLCanvasElement,
    opts: ViewOptions,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    for (const [l, bias, radius] of [
      [this.key, -0.0012, 5],
      [this.sun, -0.0014, 2],
    ] as const) {
      l.shadow.bias = bias;
      l.shadow.normalBias = 0.03;
      l.shadow.radius = radius;
      this.scene.add(l, l.target);
    }
    this.key.shadow.intensity = 0.78;
    this.sun.shadow.intensity = 1;
    this.shade.needsUpdate = true;
    this.uniforms = {
      ...UniformsUtils.clone(UniformsLib.lights),
      uUp: { value: new Color() },
      uDown: { value: new Color() },
      uKey: { value: new Color() },
      uKeyDir: { value: new Vector3(0, 1, 0) },
      uSun: { value: new Color() },
      uSunDir: { value: new Vector3(0, 1, 0) },
      uPanes: { value: 0 },
      uPaneA: { value: Array.from({ length: PANES }, () => new Vector4()) },
      uPaneB: { value: Array.from({ length: PANES }, () => new Vector4()) },
      uLamps: { value: 0 },
      uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4()) },
      uLampCol: { value: Array.from({ length: LAMPS }, () => new Color()) },
      uShade: { value: this.shade },
      uShadeBox: { value: new Vector4(0, 0, 1, 1) },
      uBall: { value: new Vector4(0, 0, 0, 0) },
      uSpin: { value: 0 },
    };
    const lit = (clear: boolean) =>
      new ShaderMaterial({
        vertexShader: ROOM_VERT,
        fragmentShader: ROOM_FRAG,
        uniforms: { ...this.uniforms, uMoves: { value: null }, uClear: { value: clear ? 1 : 0 } },
        lights: true,
        transparent: clear,
        depthWrite: !clear,
      });
    this.solid = lit(false);
    this.people = lit(false);
    this.clear = lit(true);
    const deep = () =>
      new ShaderMaterial({
        vertexShader: DEPTH_VERT,
        fragmentShader: DEPTH_FRAG,
        uniforms: { uMoves: { value: null } },
      });
    this.depth = deep();
    this.peopleDepth = deep();
    this.paneMaterial = new ShaderMaterial({
      vertexShader: PANE_VERT,
      fragmentShader: PANE_FRAG,
      uniforms: {
        uMoves: { value: null },
        uSkyTop: { value: new Color() },
        uSkyLow: { value: new Color() },
        uNight: { value: 0 },
        uGround: { value: 1 },
        uTime: { value: 0 },
        uHigh: { value: 0 },
        uSeason: { value: new Vector4() },
        uFall: { value: new Vector3() },
      },
    });
    this.backMaterial = new ShaderMaterial({
      vertexShader: BACK_VERT,
      fragmentShader: BACK_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTop: { value: new Color() },
        uLow: { value: new Color() },
        uNight: { value: 0 },
        uWide: { value: 1 },
      },
    });
    this.haloMaterial = new ShaderMaterial({
      vertexShader: HALO_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uScale: { value: 1 } },
    });
    this.back = new Mesh(new PlaneGeometry(2, 2), this.backMaterial);
    this.back.frustumCulled = false;
    this.back.renderOrder = -10;
    this.scene.add(this.back);
    this.setOptions(opts);
  }

  private setOptions(opts: ViewOptions): void {
    this.renderer.setPixelRatio(opts.pixelRatio);
    if (this.renderer.shadowMap.enabled !== opts.shadows) {
      this.renderer.shadowMap.enabled = opts.shadows;
      for (const m of [this.solid, this.clear, this.people]) m.needsUpdate = true;
    }
    const side = opts.shadowSize ?? 1024;
    for (const l of [this.key, this.sun]) {
      l.castShadow = opts.shadows;
      l.shadow.mapSize.set(side, side);
    }
  }

  // ---- what is shown

  /** Another room: the last one's memory is given back first. */
  show(room: Built): void {
    this.clearRoom();
    this.room = room;
    const solid = room.parts.filter((p) => !p.clear);
    const clear = room.parts.filter((p) => p.clear);
    const n = room.movers.length;
    this.body = new Body(solid, (p) => p.mover, n, room.paint);
    this.solid.uniforms.uMoves!.value = this.depth.uniforms.uMoves!.value = this.body.texture;
    this.clear.uniforms.uMoves!.value = this.paneMaterial.uniforms.uMoves!.value = this.body.texture;
    const mesh = new Mesh(this.body.geometry, this.solid);
    mesh.customDepthMaterial = this.depth;
    mesh.castShadow = mesh.receiveShadow = true;
    this.add(mesh);
    if (clear.length) {
      this.glass = new Body(clear, (p) => p.mover, 1, room.paint);
      const g = new Mesh(this.glass.geometry, this.clear);
      g.receiveShadow = true;
      g.renderOrder = 5;
      this.add(g);
    }
    this.addPanes(room);
    this.addHalos(room);
    this.toys = room.toys.map((t) => ({
      on: t.on,
      k: t.on ? 1 : 0,
      ran: 0,
      until: Infinity,
      touched: false,
    }));
    this.folds = room.walls.map(() => 0);
    this.shadeFloor(room);
    this.fitLights(room);
    this.started = -1;
    this.setWhen(this.when);
    this.look.set(0, 0.7, 0);
    this.lookGoal.copy(this.look);
    this.setPose({ yaw: room.yaw, tilt: 0.62, near: 1 });
  }

  private add(m: Mesh | Points): void {
    m.frustumCulled = false;
    this.meshes.push(m);
    this.scene.add(m);
  }

  private clearRoom(): void {
    for (const m of this.meshes) {
      this.scene.remove(m);
      m.geometry.dispose();
    }
    this.meshes = [];
    this.endDisco();
    this.body?.dispose();
    this.glass?.dispose();
    this.crowd?.dispose();
    this.body = this.glass = this.crowd = null;
    if (this.crowdMesh) this.scene.remove(this.crowdMesh);
    this.crowdMesh = this.halos = null;
    this.cast = [];
    this.castKey = '';
    this.room = null;
  }

  private addPanes(room: Built): void {
    const n = room.panes.length;
    if (!n) return;
    const pos = new Float32Array(n * 12);
    const along = new Float32Array(n * 12);
    const info = new Uint8Array(n * 16);
    const index: number[] = [];
    room.panes.forEach((p, i) => {
      const off = THICK * 0.62;
      const mover = room.movers.findIndex((m) => m.m.k === 'wall' && m.m.wall === p.wall);
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].forEach(([u, v], k) => {
        const q = i * 4 + k;
        pos.set(
          [
            p.at[0] + p.right[0] * u! * p.half + p.out[0] * off,
            p.at[1] + v! * p.tall,
            p.at[2] + p.right[1] * u! * p.half + p.out[1] * off,
          ],
          q * 3,
        );
        along.set([p.right[0], p.right[1], p.wall], q * 3);
        info.set([mover & 255, mover >> 8, 0, 0], q * 4);
      });
      // (Seen from inside, `right` is right: anticlockwise this way round.)
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aAlong', new BufferAttribute(along, 3));
    g.setAttribute('aInfo', new BufferAttribute(info, 4));
    g.setIndex(index);
    this.add(new Mesh(g, this.paneMaterial));
    const [a, b] = [this.uniforms.uPaneA!.value as Vector4[], this.uniforms.uPaneB!.value as Vector4[]];
    // (The largest, where there are more than the light has room for.)
    const lit = [...room.panes].sort((p, q) => q.half * q.tall - p.half * p.tall).slice(0, PANES);
    lit.forEach((p, i) => {
      a[i]!.set(p.at[0], p.at[1], p.at[2], p.half);
      const bars = p.bars === 0 ? 3 : p.bars === 2 ? 2 : p.bars === 3 ? 3 : 0;
      b[i]!.set(p.right[0], p.right[1], p.tall, bars + p.shape * 8);
    });
    this.uniforms.uPanes!.value = lit.length;
  }

  private addHalos(room: Built): void {
    if (!room.lamps.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(room.lamps.flatMap((l) => l.at)), 3));
    const glow = new BufferAttribute(new Float32Array(room.lamps.length * 4), 4);
    glow.setUsage(DynamicDrawUsage);
    g.setAttribute('aGlow', glow);
    this.halos = new Points(g, this.haloMaterial);
    this.halos.renderOrder = 6;
    this.add(this.halos);
  }

  /** Where furniture and walls keep the light off the floor: their footprints, blurred. */
  private shadeFloor(room: Built): void {
    const N = 96;
    const [W, D] = [room.w + 0.6, room.d + 0.6];
    let a = new Float32Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const [x, z] = [((i + 0.5) / N - 0.5) * W, ((j + 0.5) / N - 0.5) * D];
        let v = insidePlan(room.walls, x, z) ? 0 : 0.7;
        for (const s of room.solids) {
          if (s.y0 > 0.9) continue;
          const [dx, dz] = [x - s.x, z - s.z];
          let within: boolean;
          if ('r' in s) within = dx * dx + dz * dz < s.r * s.r;
          else {
            const q = (s.deg * Math.PI) / 180;
            const [c, n] = [Math.cos(q), Math.sin(q)];
            within = Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2;
          }
          if (within) v = Math.max(v, s.y0 > 0.3 ? 0.45 : 0.85);
        }
        a[j * N + i] = v;
      }
    const r = 3;
    for (let pass = 0; pass < 4; pass++) {
      const b = new Float32Array(N * N);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          let s = 0;
          for (let k = -r; k <= r; k++) {
            const [p, q] = pass % 2 ? [i, j + k] : [i + k, j];
            s += a[Math.min(N - 1, Math.max(0, q)) * N + Math.min(N - 1, Math.max(0, p))]!;
          }
          b[j * N + i] = s / (2 * r + 1);
        }
      a = b;
    }
    this.shade.dispose();
    this.shade = new DataTexture(
      Uint8Array.from(a, (v) => 255 * (1 - 0.62 * v)),
      N,
      N,
      RedFormat,
    );
    this.shade.minFilter = this.shade.magFilter = LinearFilter;
    this.shade.needsUpdate = true;
    this.uniforms.uShade!.value = this.shade;
    for (const m of [this.solid, this.clear, this.people]) m.uniforms.uShade!.value = this.shade;
    (this.uniforms.uShadeBox!.value as Vector4).set(-W / 2, -D / 2, 1 / W, 1 / D);
  }

  private fitLights(room: Built): void {
    const r = Math.hypot(room.w, room.d) / 2 + 0.6;
    for (const l of [this.key, this.sun]) {
      const c = l.shadow.camera;
      [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-r, r, r, -r, 1, 40];
      c.updateProjectionMatrix();
    }
  }

  // ---- hour, season and weather

  setWhen(w: When): void {
    this.when = w;
    const l = (this.light = lightAt(w));
    const u = this.uniforms;
    const dim = 1 - 0.62 * (this.room?.dim ?? 0);
    (u.uUp!.value as Color).setRGB(...l.up).multiplyScalar(dim);
    (u.uDown!.value as Color).setRGB(...l.down).multiplyScalar(dim);
    (u.uKey!.value as Color).setRGB(...l.key).multiplyScalar(dim);
    (u.uSun!.value as Color).setRGB(...l.sun);
    this.aimSun();
    const p = this.paneMaterial.uniforms;
    (p.uSkyTop!.value as Color).setRGB(...l.sky[0]);
    (p.uSkyLow!.value as Color).setRGB(...l.sky[1]);
    p.uNight!.value = l.night;
    p.uGround!.value = l.ground;
    p.uHigh!.value = w.high ?? 0;
    const snow = w.snow ?? (w.weather === 'snow' ? 1 : w.season === 'winter' ? 0.75 : 0);
    (p.uSeason!.value as Vector4).set(
      0,
      w.season === 'spring' ? 0.5 : 0,
      w.season === 'autumn' ? 0.85 : 0,
      snow,
    );
    (p.uFall!.value as Vector3).set(
      w.weather === 'rain' ? 1 : 0,
      w.weather === 'snow' ? 1 : 0,
      w.weather === 'fog' ? 1 : 0,
    );
    const b = this.backMaterial.uniforms;
    (b.uTop!.value as Color).setRGB(...l.back[0]);
    (b.uLow!.value as Color).setRGB(...l.back[1]);
    b.uNight!.value = l.night;
    this.room?.toys.forEach((t, i) => {
      const s = this.toys[i]!;
      if (t.dusk && !s.touched) s.on = l.lamps || this.room!.dim > 0.4;
    });
  }

  /** The sun comes in where there is most glass, and goes round with the hour. */
  private aimSun(): void {
    const room = this.room;
    let base = 0;
    if (room) {
      let best = -1;
      room.walls.forEach((w, i) => {
        const glass = room.panes.filter((p) => p.wall === i).reduce((s, p) => s + p.half * p.tall, 0);
        // (From behind the room it falls towards whoever is looking: the best of all.)
        const worth = glass * (1.25 - 0.45 * Math.abs(w.deg / 180));
        if (worth > best) [best, base] = [worth, Math.atan2(-w.n[0], -w.n[1])];
      });
    }
    const a = base - this.light.round * 0.75;
    const s = new Vector3(Math.sin(a), this.light.steep, Math.cos(a)).normalize();
    (this.uniforms.uSunDir!.value as Vector3).copy(s);
    this.sun.position.copy(s).multiplyScalar(20);
    this.aimKey();
  }

  /** The soft light from above and a little behind the camera, on the side the sun isn't. */
  private aimKey(): void {
    const a = this.yaw + 0.65;
    const k = new Vector3(-Math.sin(a) * 0.62, 1, -Math.cos(a) * 0.62).normalize();
    (this.uniforms.uKeyDir!.value as Vector3).copy(k);
    this.key.position.copy(k).multiplyScalar(20);
  }

  // ---- people

  setPeople(list: Shown[]): void {
    this.cast = list;
    const key = list.map((p) => `${p.key}:${p.build.wear ?? ''}:${p.build.age}`).join('|');
    // (The player's own things, and each friend's, are the same ones until they change.)
    const worn = list.map((p) => p.build.outfit);
    if ((key === this.castKey && worn.every((o, i) => o === this.castOutfits[i])) || !this.room) return;
    this.castKey = key;
    this.castOutfits = worn;
    if (this.crowdMesh) this.scene.remove(this.crowdMesh);
    this.crowd?.dispose();
    this.crowd = this.crowdMesh = null;
    if (!list.length) return;
    const parts: Part[] = [];
    const joints: number[] = [];
    list.forEach((p, i) => {
      for (const f of figureParts(p.build)) {
        parts.push(f.part);
        joints.push(i * JOINTS.length + f.joint);
      }
    });
    this.crowd = new Body(parts, (_, i) => joints[i]!, list.length * JOINTS.length, this.room.paint);
    this.people.uniforms.uMoves!.value = this.peopleDepth.uniforms.uMoves!.value = this.crowd.texture;
    const mesh = new Mesh(this.crowd.geometry, this.people);
    mesh.customDepthMaterial = this.peopleDepth;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.crowdMesh = mesh;
    this.scene.add(mesh);
  }

  /** Whoever the player is moves every frame: the list is the same one, its places changed. */
  private stand(): void {
    const crowd = this.crowd;
    if (!crowd) return;
    this.cast.forEach((p, i) => {
      const own = [...p.key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7);
      const time = p.pose === 'dance' ? this.beat * BEAT : this.time;
      const held = poseAt(p.pose, time, own, p.walk ?? 0, p.phase ?? 0, this.calm);
      if (p.wave !== undefined && p.wave >= 0) waving(held, p.wave, this.calm);
      const gone = 1 - (p.seen ?? 1);
      const k = sizeOf(p.build.age);
      let root = mul(
        shift([p.at[0], p.at[1], p.at[2]]),
        about([0, 1, 0], [0, 0, 0], (p.face * Math.PI) / 180),
      );
      const lift = held.up * k;
      root = mul(root, shift([0, lift, 0]));
      root = mul(root, grow([0, 0, 0], k));
      if (held.laid) root = mul(mul(root, shift([0, 0.2, 0.75])), about([1, 0, 0], [0, 0, 0], -Math.PI / 2));
      const [bx, bz] = held.turns[0]!;
      const body = mul(root, mul(about([1, 0, 0], PIVOT.body, bx), about([0, 0, 1], PIVOT.body, bz)));
      JOINTS.forEach((name, j) => {
        const [x, z] = held.turns[j]!;
        const on = name === 'legL' || name === 'legR' ? root : body;
        const own =
          j === 0 ? body : mul(on, mul(about([1, 0, 0], PIVOT[name], x), about([0, 0, 1], PIVOT[name], z)));
        crowd.set(i * JOINTS.length + j, own, 1, gone);
      });
    });
    crowd.texture.needsUpdate = true;
  }

  /**
   * Who is dancing now, and where: the floor lights up round them. `beat`: how many there have been (`Disco`); `soft`:
   * with flashes softened.
   */
  dancing(
    who: readonly { key: string; x: number; z: number }[],
    dt: number,
    beat: number,
    soft: boolean,
  ): void {
    this.beat = beat;
    if (!who.length && !this.disco) return;
    if (!this.disco) {
      this.disco = new Disco(this.room!, this.uniforms);
      this.scene.add(this.disco.group);
    }
    if (!this.disco.frame(dt, beat, who, soft, this.calm)) this.endDisco();
  }
  private endDisco(): void {
    if (!this.disco) return;
    this.scene.remove(this.disco.group);
    this.disco.dispose();
    this.disco = null;
  }
  /** How much of a party it is, 0 to 1. */
  get party(): number {
    return this.disco?.party ?? 0;
  }

  // ---- the camera

  resize(width: number, height: number, free: Rect): void {
    if (width !== this.width || height !== this.height) {
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);
      this.renderer.setSize(this.width, this.height, false);
    }
    this.free = free;
    this.haloMaterial.uniforms.uScale!.value = this.height * this.renderer.getPixelRatio();
    this.backMaterial.uniforms.uWide!.value = this.width / this.height;
  }

  /** The player looks round (radians), as in the street: to the right, and up. */
  turn(right: number, up: number): void {
    this.goal.yaw -= right;
    this.goal.tilt = Math.min(TILT.most, Math.max(TILT.least, this.goal.tilt - up));
  }
  zoom(k: number): void {
    this.goal.near = Math.min(3, Math.max(0.8, this.goal.near * k));
  }
  setPose(p: { yaw?: number; tilt?: number; near?: number }, now = true): void {
    Object.assign(this.goal, p);
    if (now) Object.assign(this, p);
  }
  /** Look at the player, as far as the room is too big to be seen whole. */
  follow(x: number, z: number): void {
    const room = this.room;
    if (!room) return;
    const k = Math.min(1, Math.max(0, (this.near - 0.85) * 0.9));
    this.lookGoal.set(x * k, 0.7, z * k);
  }

  private aim(): void {
    const c = this.camera;
    const room = this.room!;
    const { free } = this;
    c.aspect = this.width / this.height;
    // The angle is that of the part of the screen nothing covers.
    c.fov = (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * (this.height / free.h)) * 180) / Math.PI;
    const [cy, sy, ct, st] = [
      Math.cos(this.yaw),
      Math.sin(this.yaw),
      Math.cos(this.tilt),
      Math.sin(this.tilt),
    ];
    // How far off the whole room fits: its corners, up to the walls' tops.
    const t = Math.tan((FOV * Math.PI) / 360);
    let far = 6;
    for (const w of room.walls)
      for (const y of [-0.25, room.h]) {
        const [x, z] = w.a;
        const right = -x * cy + z * sy;
        const back = x * sy + z * cy;
        const depth = back * ct - (y - 0.7) * st;
        const up = back * st + (y - 0.7) * ct;
        far = Math.max(
          far,
          Math.abs(up) / (t * 0.95) - depth,
          Math.abs(right) / (t * 0.95 * (free.w / free.h)) - depth,
        );
      }
    this.far = far / this.near;
    const { look } = this;
    c.position.set(look.x - sy * ct * this.far, look.y + st * this.far, look.z - cy * ct * this.far);
    c.lookAt(look);
    c.near = Math.max(0.3, this.far - 18);
    c.far = this.far + 40;
    const dx = free.x + free.w / 2 - this.width / 2;
    const dy = free.y + free.h / 2 - this.height / 2;
    c.setViewOffset(this.width, this.height, -dx, -dy, this.width, this.height);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  toScreen(x: number, y: number, z: number): [number, number] {
    const v = new Vector3(x, y, z).project(this.camera);
    return [((v.x + 1) / 2) * this.width, ((1 - v.y) / 2) * this.height];
  }

  // ---- taps

  /** What is under a finger: a toy or somebody, the nearest within `reach` CSS px of it; and how far its middle is. */
  pick(
    px: number,
    py: number,
    reach: number,
  ): (({ toy: number } | { who: number }) & { far: number }) | null {
    const room = this.room;
    if (!room) return null;
    let best: (({ toy: number } | { who: number }) & { far: number }) | null = null;
    let least = Infinity;
    const offer = (
      what: { toy: number } | { who: number },
      min: readonly number[],
      max: readonly number[],
    ) => {
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const [x, y] = this.toScreen(
          i & 1 ? max[0]! : min[0]!,
          i & 2 ? max[1]! : min[1]!,
          i & 4 ? max[2]! : min[2]!,
        );
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      }
      const dx = Math.max(x0 - px, 0, px - x1);
      const dy = Math.max(y0 - py, 0, py - y1);
      const off = Math.hypot(dx, dy);
      if (off > reach) return;
      // (Of two under the finger, the smaller: the cat, not the bed it is on.)
      const far = Math.hypot((x0 + x1) / 2 - px, (y0 + y1) / 2 - py);
      const score = off * 4 + far * 0.6 + (x1 - x0 + y1 - y0) * 0.25;
      if (score < least) [least, best] = [score, { ...what, far }];
    };
    room.toys.forEach((t, i) => offer({ toy: i }, t.box.min, t.box.max));
    this.cast.forEach((p, i) => {
      if (p.key === 'you' || (p.seen ?? 1) < 0.5) return;
      const h = 1.5 * sizeOf(p.build.age);
      const [x, y, z] = p.at;
      offer({ who: i }, [x - 0.25, y, z - 0.25], [x + 0.25, y + h, z + 0.25]);
    });
    return best;
  }

  /** Where on the floor a finger points. */
  floorAt(px: number, py: number): [number, number] | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2), this.camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y > -0.01) return null;
    const t = -o.y / d.y;
    return [o.x + d.x * t, o.z + d.z * t];
  }

  /** A tap on a toy: turned on or off, or set going for a while. */
  press(i: number): boolean {
    const t = this.room?.toys[i];
    const s = this.toys[i];
    if (!t || !s) return false;
    s.touched = true;
    if (t.kind === 'once') {
      s.on = true;
      s.ran = 0;
      s.until = this.time + t.secs;
    } else s.on = !s.on;
    return s.on;
  }

  /** Somebody else has set it on or off, or going: as `press`, but to how they have it. */
  set(i: number, on: boolean): void {
    const t = this.room?.toys[i];
    const s = this.toys[i];
    if (!t || !s) return;
    s.touched = true;
    if (t.kind === 'once') {
      if (on) Object.assign(s, { on, ran: 0, until: this.time + t.secs });
    } else s.on = on;
  }

  // ---- a frame

  draw(now: number): void {
    const room = this.room;
    if (!room || !this.body) return;
    const t0 = performance.now();
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    const first = this.started < 0;
    if (first) this.started = now;
    this.time += dt;
    const ease = first ? 1 : 1 - Math.exp(-dt * 9);
    let turn = this.goal.yaw - this.yaw;
    if (Math.abs(turn) < 1e-4) turn = 0;
    this.yaw += turn * ease;
    this.tilt += (this.goal.tilt - this.tilt) * ease;
    this.near += (this.goal.near - this.near) * ease;
    this.look.lerp(this.lookGoal, first ? 1 : 1 - Math.exp(-dt * 5));
    this.aim();
    this.aimKey();
    this.foldWalls(room, dt, first);
    room.toys.forEach((_, i) => {
      const s = this.toys[i]!;
      if (this.time > s.until) {
        s.on = false;
        s.until = Infinity;
      }
      s.k += ((s.on ? 1 : 0) - s.k) * (first ? 1 : 1 - Math.exp(-dt * 7));
      if (s.on) s.ran += dt;
    });
    this.moveAll(room);
    this.lightLamps(room);
    this.stand();
    this.paneMaterial.uniforms.uTime!.value = this.calm ? 0 : this.time;
    this.renderer.info.reset();
    this.renderer.render(this.scene, this.camera);
    this.stats.frames++;
    this.stats.calls = this.renderer.info.render.calls;
    this.stats.tris = this.renderer.info.render.triangles;
    this.stats.ms = this.stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  /** A wall whose back the camera is at folds down to its foot. */
  private foldWalls(room: Built, dt: number, first: boolean): void {
    const c = this.camera.position;
    room.walls.forEach((w, i) => {
      const side = (c.x - w.mid[0]) * w.n[0] + (c.z - w.mid[1]) * w.n[1];
      const now = this.folds[i]!;
      const to = side < (now > 0.5 ? 0.9 : 0.3) ? 1 : 0;
      this.folds[i] = first ? to : now + (to - now) * (1 - Math.exp(-dt * 8));
      if (Math.abs(this.folds[i]! - to) < 0.002) this.folds[i] = to;
    });
  }
  /** Is this wall standing? (Names of what hangs on a folded one aren't shown.) */
  stands(wall: number): boolean {
    return (this.folds[wall] ?? 0) < 0.5;
  }

  private moveAll(room: Built): void {
    const body = this.body!;
    const t = this.calm ? 0 : this.time;
    const done: Mat[] = [];
    room.movers.forEach((v, i) => {
      const toy = v.toy >= 0 ? this.toys[v.toy]! : null;
      const time = toy && v.waits ? (this.calm ? 0 : toy.ran) : t;
      const k = toy ? toy.k : 1;
      // (A flame goes out with its toy; a sleeping cat breathes whether or not anybody has stroked it.)
      const size = v.waits ? k : 1;
      const m = v.m;
      let own = IDENTITY;
      switch (m.k) {
        case 'spin':
          own = about(m.axis, m.at, time * m.rate * Math.PI * 2);
          break;
        case 'swing':
          own = about(m.axis, m.at, m.by * Math.sin((time / m.every + (m.phase ?? 0)) * Math.PI * 2));
          break;
        case 'bob':
          own = shift(m.way, 0.5 - 0.5 * Math.cos((time / m.every + (m.phase ?? 0)) * Math.PI * 2));
          break;
        case 'ride':
          own = shift(m.way, (((time / m.every + m.phase) % 1) + 1) % 1);
          break;
        case 'flicker': {
          const q = (((t * m.rate + i * 0.37) % 1) + 1) % 1;
          if (m.rise) own = mul(shift([0, m.rise * q, 0]), grow(m.at, Math.sin(q * Math.PI) * size));
          else {
            const f =
              1 + m.by * (Math.sin(t * m.rate * 6.3 + i) * 0.6 + Math.sin(t * m.rate * 15.7 + i * 2) * 0.4);
            own = grow(m.at, (0.92 + 0.08 * f) * size, f * size);
          }
          break;
        }
        case 'hand': {
          const h = this.when.hour;
          own = about(m.axis, m.at, (m.of === 'hour' ? h / 12 : h % 1) * Math.PI * 2);
          break;
        }
        case 'open':
          if (m.axis && m.at) own = about(m.axis, m.at, (m.by ?? 1.5) * k);
          else if (m.way) own = shift(m.way, k);
          break;
        case 'wall': {
          const f = this.folds[m.wall] ?? 0;
          if (m.hung) {
            // (What hangs on it, or stands tall before it, sinks and is gone: flattened, it would be a mess.)
            own = grow([m.hung[0], 0, m.hung[1]], f > 0.97 ? 0 : 1 - f * 0.5, f > 0.97 ? 0 : 1 - f);
          } else {
            own = grow([0, 0, 0], 1, 1 - f * (1 - STUB / room.h));
          }
          break;
        }
        case 'still':
          break;
      }
      const all = v.on >= 0 ? mul(done[v.on]!, own) : own;
      done.push(all);
      body.set(i, all, k);
    });
    body.texture.needsUpdate = true;
  }

  private lightLamps(room: Built): void {
    const at = this.uniforms.uLampAt!.value as Vector4[];
    const col = this.uniforms.uLampCol!.value as Color[];
    const glow = this.halos?.geometry.getAttribute('aGlow') as BufferAttribute | undefined;
    // (By day a lamp hardly shows; in a room kept dim it does.)
    const dark = 0.28 + 0.72 * Math.max(this.light.night, room.dim);
    const lamps = room.lamps.map((l, i) => {
      const k = (l.toy >= 0 ? this.toys[l.toy]!.k : 1) * dark;
      const [r, g, b] = rgbOf(l.c, room.paint).map((v) => Math.pow(v / 255, 2.2)) as [number, number, number];
      const f = l.power * k;
      glow?.setXYZW(i, r * f * 0.34, g * f * 0.34, b * f * 0.34, k > 0.02 ? 0.9 + l.power * 0.5 : 0);
      return { l, f, r, g, b };
    });
    if (glow) glow.needsUpdate = true;
    // (The brightest, where there are more than the shader has room for.)
    const lit = lamps.filter((x) => x.f > 0.01).sort((p, q) => q.f * q.l.reach - p.f * p.l.reach);
    lit.slice(0, LAMPS).forEach(({ l, f, r, g, b }, i) => {
      at[i]!.set(l.at[0], l.at[1], l.at[2], l.reach);
      col[i]!.setRGB(r * f * 2.1, g * f * 2.1, b * f * 2.1);
    });
    const n = Math.min(LAMPS, lit.length);
    for (const m of [this.solid, this.clear, this.people]) m.uniforms.uLamps!.value = n;
    this.uniforms.uLamps!.value = n;
  }

  /** Bytes of geometry and tables on the graphics chip, about. */
  bytes(): number {
    const of = (b: Body | null) =>
      b
        ? Object.values(b.geometry.attributes).reduce(
            (s, a) => s + (a as BufferAttribute).array.byteLength,
            0,
          ) + b.moves.byteLength
        : 0;
    return of(this.body) + of(this.glass) + of(this.crowd);
  }

  /** What it holds on the graphics chip: the same number of each after twenty rooms as after one. */
  held(): { geometries: number; textures: number } {
    const { geometries, textures } = this.renderer.info.memory;
    return { geometries, textures };
  }

  private empty(): void {
    this.clearRoom();
    this.toys = [];
    for (const m of [this.solid, this.clear, this.people, this.depth, this.peopleDepth, this.paneMaterial])
      if (m.uniforms.uMoves) m.uniforms.uMoves.value = null;
    this.shade.dispose();
    for (const l of [this.key, this.sun]) {
      l.shadow.map?.dispose();
      l.shadow.map = null;
    }
    this.renderer.renderLists.dispose();
  }

  dispose(): void {
    this.empty();
    for (const m of [this.solid, this.clear, this.people, this.depth, this.peopleDepth]) m.dispose();
    for (const m of [this.paneMaterial, this.backMaterial, this.haloMaterial]) m.dispose();
    this.back.geometry.dispose();
    this.renderer.dispose();
    if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss();
  }
}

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
  GreaterDepth,
  Group,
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
import { figureParts, holding, JOINTS, poseAt, sizeOf, waving, type Build } from './figure';
import { stance } from './stance';
import {
  BACK_FRAG,
  BACK_VERT,
  DEPTH_FRAG,
  DEPTH_VERT,
  LOST_FRAG,
  LOST_VERT,
  HALO_FRAG,
  HALO_VERT,
  LAMPS,
  PANE_FRAG,
  PANE_VERT,
  PANES,
  ROOM_FRAG,
  ROOM_VERT,
} from './glsl';
import { aimEye, framesOf } from './eye';
import type { Box, Part, Pose } from './maker';
import { Goings, IDENTITY, moves, type Mat } from './motion';
import { insidePlan } from './plan';
import type { V3 } from './shapes';
import type { Built } from './recipe';
import { SHADE, shadeBox, shadeOf } from './shade';
import { THICK } from './shell';
import { lightAt, type Light, type When } from './sky';
import { stir } from './stir';
import { met } from './touch';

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

type P3 = [x: number, y: number, z: number];
/** What a finger finds (`pick`). */
export type Picked = ({ toy: number } | { who: number }) & { far: number; on: boolean };
/** How far off (as `pick` counts) what a finger is really on is taken to be: only what is small and close by is nearer. */
const HELD = 55;
/** Past somebody's middle by more than this (px), a finger on the toy beside them is on the toy. */
const BESIDE = 12;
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
  set(i: number, m: Readonly<Mat>, glow: number, gone = 0): void {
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

/** A number of their own for everybody, so that nobody moves in step. */
const owns = new Map<string, number>();
function ownOf(key: string): number {
  let n = owns.get(key);
  if (n === undefined) {
    n = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7);
    if (owns.size > 500) owns.clear();
    owns.set(key, n);
  }
  return n;
}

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
  readonly camera = new PerspectiveCamera(27, 1, 0.5, 120);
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
  /** The player's head and shoulders, seen only where something tall hides them. */
  private lost: Mesh | null = null;
  private readonly lostMaterial: ShaderMaterial;
  private beat = 0;
  private halos: Points | null = null;
  private cast: Shown[] = [];
  /** Whose bodies are made, and in what. */
  private drawn: ({ key: string } & Pick<Build, 'wear' | 'age' | 'outfit' | 'asleep'>)[] = [];
  room: Built | null = null;
  private when: When = { hour: 12, season: 'summer', weather: 'clear' };
  light: Light = lightAt(this.when);

  private go = new Goings();
  /** Of each toy: whether it is on, how far it has got (0 to 1), how long it has run, and when it stops by itself. */
  get toys(): Goings['toys'] {
    return this.go.toys;
  }
  /** How far a toy has put the lights out. */
  private hushed = 0;
  /** How far the room leans now (radians). */
  private rolled = 0;
  /** How far down each wall is folded: 0 up, 1 down. */
  private folds: number[] = [];
  private started = -1;
  private last = 0;
  get time(): number {
    return this.go.time;
  }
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
    this.lostMaterial = new ShaderMaterial({
      vertexShader: LOST_VERT,
      fragmentShader: LOST_FRAG,
      uniforms: { uMoves: { value: null } },
      transparent: true,
      depthWrite: false,
      depthFunc: GreaterDepth,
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
    this.scene.add(this.back, this.over);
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

  /** What somebody has picked up, by its mover (`Built.loose`): where it is now. */
  readonly lifted = new Map<number, Mat>();
  /** What is drawn over the room for whoever furnishes it: where a thing will stand. */
  readonly over = new Group();

  /**
   * Another room: the last one's memory is given back first. `was`: it is this one with something in it moved, and each of
   * its toys was that one (−1: none); what is going goes on, and whoever is in it is still there.
   */
  show(room: Built, was: readonly number[] | null = null): void {
    const { folds, go, hushed } = this;
    this.clearRoom(!!was);
    this.lifted.clear();
    this.boxes.clear();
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
    this.go = new Goings(room.toys, room.cues);
    // (The same room again: it is as hushed, and leans, as it did.)
    this.hushed = was ? hushed : 0;
    if (!was) this.rolled = 0;
    this.folds = was ? folds : room.walls.map(() => 0);
    this.shadeFloor(room);
    this.fitLights(room);
    if (was) {
      this.go.carry(go, was);
      return this.setWhen(this.when);
    }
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

  /** `but` for the people in it, and the lights on the floor round whoever dances. */
  private clearRoom(but = false): void {
    for (const m of this.meshes) {
      this.scene.remove(m);
      m.geometry.dispose();
    }
    this.meshes = [];
    this.body?.dispose();
    this.glass?.dispose();
    this.body = this.glass = this.halos = null;
    this.room = null;
    if (but) return;
    this.endDisco();
    this.crowd?.dispose();
    this.crowd = null;
    if (this.crowdMesh) this.scene.remove(this.crowdMesh);
    this.loseYou();
    this.crowdMesh = null;
    this.cast = [];
    this.drawn = [];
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

  /** Something is off the floor (`Built.loose`): there is light where it stood. (−1: nothing is any more.) */
  liftShade(mover: number): void {
    const of = mover < 0 ? -1 : (this.room?.loose?.findIndex((l) => l?.mover === mover) ?? -1);
    if (this.room) this.shadeFloor(this.room, of);
  }

  /** Where furniture and walls keep the light off the floor: their footprints, blurred. */
  private shadeFloor(room: Built, but = -1): void {
    const [W, D] = shadeBox(room);
    this.shade.dispose();
    this.shade = new DataTexture(
      Uint8Array.from(shadeOf(room, but), (v) => 255 * (1 - 0.62 * v)),
      SHADE,
      SHADE,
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
    this.tint();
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

  /** The room's own light: lower in one kept dim, and while a toy has put the lights out. */
  private tint(): void {
    const { light: l, uniforms: u } = this;
    const dim = 1 - 0.62 * Math.max(this.room?.dim ?? 0, this.hushed);
    (u.uUp!.value as Color).setRGB(...l.up).multiplyScalar(dim);
    (u.uDown!.value as Color).setRGB(...l.down).multiplyScalar(dim);
    (u.uKey!.value as Color).setRGB(...l.key).multiplyScalar(dim);
    (u.uSun!.value as Color).setRGB(...l.sun).multiplyScalar(1 - 0.7 * this.hushed);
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
    const { drawn } = this;
    // (The player's own things, and each friend's, are the same ones until they change.)
    const same = (p: Shown, i: number) => {
      const [was, b] = [drawn[i]!, p.build];
      const eyes = !!b.asleep === !!was.asleep;
      return p.key === was.key && b.wear === was.wear && b.age === was.age && b.outfit === was.outfit && eyes;
    };
    if ((list.length === drawn.length && list.every(same)) || !this.room) return;
    this.drawn = list.map(({ key, build: b }) => ({
      ...{ key, wear: b.wear, age: b.age, outfit: b.outfit, asleep: b.asleep },
    }));
    if (this.crowdMesh) this.scene.remove(this.crowdMesh);
    this.loseYou();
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
    this.findYou(list);
  }

  private findYou(list: readonly Shown[]): void {
    const me = list.findIndex((p) => p.key === 'you');
    if (me < 0) return;
    const parts = figureParts(list[me]!.build).filter((f) => f.joint < 2);
    const on = parts.map((f) => me * JOINTS.length + f.joint);
    const body = new Body(
      parts.map((f) => f.part),
      (_, i) => on[i]!,
      0,
      this.room!.paint,
    );
    // (It moves by the crowd's own table.)
    body.texture.dispose();
    this.lostMaterial.uniforms.uMoves!.value = this.crowd!.texture;
    this.lost = new Mesh(body.geometry, this.lostMaterial);
    this.lost.frustumCulled = false;
    this.lost.renderOrder = 4;
    this.scene.add(this.lost);
  }
  private loseYou(): void {
    if (!this.lost) return;
    this.scene.remove(this.lost);
    this.lost.geometry.dispose();
    this.lost = null;
  }

  /** Whoever the player is moves every frame: the list is the same one, its places changed. */
  private stand(): void {
    const crowd = this.crowd;
    if (!crowd) return;
    for (let i = 0; i < this.cast.length; i++) {
      const p = this.cast[i]!;
      const own = ownOf(p.key);
      const time = p.pose === 'dance' ? this.beat * BEAT : this.time;
      const held = poseAt(p.pose, time, own, p.walk ?? 0, p.phase ?? 0, this.calm);
      holding(held, p.build.wear, this.time, own, this.calm);
      if (p.wave !== undefined && p.wave >= 0) waving(held, p.wave, this.calm);
      const gone = 1 - (p.seen ?? 1);
      const first = i * JOINTS.length;
      stance(p.at, p.face, sizeOf(p.build.age), held, (j, m) => crowd.set(first + j, m, 1, gone));
    }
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
    const { yaw, tilt, near, look: at, width, height, free } = this;
    aimEye(this.camera, this.room!, { yaw, tilt, near, at }, width, height, free);
  }

  toScreen(x: number, y: number, z: number): [number, number] {
    const v = new Vector3(x, y, z).project(this.camera);
    return [((v.x + 1) / 2) * this.width, ((1 - v.y) / 2) * this.height];
  }

  /**
   * Where everything of some toys is about to be, for so many seconds, and where the furniture they are part of stands (the
   * pot the beanstalk comes out of): the corners of boxes (`stir`).
   */
  coming(toys: ReadonlySet<number>, secs: number): { toys: Float32Array; rest: Float32Array } {
    const { room, folds, calm } = this;
    if (!room || !toys.size) return { toys: new Float32Array(), rest: new Float32Array() };
    const now = { hour: this.when.hour, folds, h: room.h, calm };
    const of = new Set(room.parts.filter((p) => toys.has(p.toy)).map((p) => p.of));
    return {
      toys: stir(room, this.go.twin(), now, (p) => toys.has(p.toy), secs),
      rest: stir(room, this.go.twin(), now, (p) => p.toy < 0 && p.of >= 0 && of.has(p.of), 0),
    };
  }
  /** The parts of the canvas such boxes are in, as it is looked at now: four numbers each. */
  framesOf(corners: Float32Array): Float32Array {
    return framesOf(corners, this.camera, this.width, this.height);
  }
  /** Where the camera stands: another place means that everything on the canvas is somewhere else. */
  get eye(): Readonly<{ x: number; y: number; z: number }> {
    return this.camera.position;
  }

  // ---- taps

  /**
   * What is under a finger: a toy or somebody, the nearest within `reach` CSS px of it; how far its middle is; and
   * whether the finger is on the thing itself, not only near it.
   */
  pick(px: number, py: number, reach: number): Picked | null {
    const room = this.room;
    if (!room) return null;
    // What the finger is really on, whatever else its box reaches over: the swing, not who sits on it. (Something small
    // beside it can still be meant: a finger is wide.)
    const { what: on, far: hit, way } = this.met(px, py);
    let best: Picked | null = null;
    let least = Infinity;
    const offer = (
      what: { toy: number } | { who: number },
      min: readonly number[],
      max: readonly number[],
    ) => {
      const [x0, y0, x1, y1] = this.frameOf(min, max);
      const dx = Math.max(x0 - px, 0, px - x1);
      const dy = Math.max(y0 - py, 0, py - y1);
      const off = Math.hypot(dx, dy);
      if (off > reach) return;
      // (Of two under the finger, the smaller: the cat, not the bed it is on.)
      const far = Math.hypot((x0 + x1) / 2 - px, (y0 + y1) / 2 - py);
      const score = off * 4 + far * 0.6 + (x1 - x0 + y1 - y0) * 0.25;
      const held =
        !!on && ('toy' in on ? 'toy' in what && what.toy === on.toy : 'who' in what && what.who === on.who);
      const much = held ? Math.min(score, HELD) : score;
      if (much < least) [least, best] = [much, { ...what, far, on: held }];
    };
    room.toys.forEach((t, i) => t.boxes.forEach((b) => offer({ toy: i }, b.min, b.max)));
    this.cast.forEach((p, i) => {
      if (p.key === 'you' || (p.seen ?? 1) < 0.5) return;
      const h = 1.5 * sizeOf(p.build.age);
      const [x, y, z] = p.at;
      // (With the finger on a toy, somebody is meant by their name or as good as a touch: not whoever stands behind it,
      // beside the finger, or over the mat it is on. A friend at the other end of a toy for two was waved to instead.)
      if (on && 'toy' in on) {
        const [mid, head] = this.toScreen(x, y + h, z);
        const [, feet] = this.toScreen(x, y, z);
        const beside = py > head && Math.abs(px - mid) > BESIDE;
        if (way(x, y + h / 2, z) > hit || py > feet || beside) return;
      }
      offer({ who: i }, [x - 0.25, y, z - 0.25], [x + 0.25, y + h, z + 0.25]);
    });
    return best;
  }

  /** The toy or the person right under a point of the canvas, if there is one. */
  under(px: number, py: number): { toy: number } | { who: number } | null {
    return this.room && this.met(px, py).what;
  }
  /** What that is, how far off, and how far off a spot in the room is on the way there (m). */
  private met(px: number, py: number): ReturnType<typeof met> & { way: (...at: P3) => number } {
    const room = this.room!;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2), this.camera);
    const { origin: o, direction: d } = ray.ray;
    const { folds, calm, lifted: held } = this;
    const now = { hour: this.when.hour, folds, h: room.h, calm, held };
    // (You are looked through: what you stand before is meant, never you. And so is a friend who has gone.)
    const people = this.cast.map((p) => ({
      at: p.at,
      r: p.key === 'you' || (p.seen ?? 1) < 0.5 ? 0 : 0.2,
      h: 1.5 * sizeOf(p.build.age),
    }));
    return {
      ...met(room, this.go, now, [o.x, o.y, o.z], [d.x, d.y, d.z], people),
      way: (x, y, z) => (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z,
    };
  }

  /** The part of the canvas a box is in: left, top, right, bottom. */
  frameOf(min: readonly number[], max: readonly number[]): [number, number, number, number] {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      const [x, y] = this.toScreen(
        i & 1 ? max[0]! : min[0]!,
        i & 2 ? max[1]! : min[1]!,
        i & 4 ? max[2]! : min[2]!,
      );
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    return [x0, y0, x1, y1];
  }

  /** The box of everything a mover moves, as the room was made: null, nothing. */
  boxOf(mover: number): Box | null {
    const { room } = this;
    if (!room) return null;
    let box = this.boxes.get(mover);
    if (box === undefined) {
      const [min, max]: [V3, V3] = [
        [Infinity, Infinity, Infinity],
        [-Infinity, -Infinity, -Infinity],
      ];
      const its = (m: number): boolean => m >= 0 && (m === mover || its(room.movers[m]!.on));
      for (const p of room.parts)
        if (its(p.mover))
          for (let i = 0; i < p.t.length; i++) {
            min[i % 3] = Math.min(min[i % 3]!, p.t[i]!);
            max[i % 3] = Math.max(max[i % 3]!, p.t[i]!);
          }
      this.boxes.set(mover, (box = min[0] < Infinity ? { min, max } : null));
    }
    return box;
  }
  private readonly boxes = new Map<number, Box | null>();

  /** How far off a box is on the line of sight through a point of the canvas (m), or null: it goes by. */
  boxAt(px: number, py: number, min: readonly number[], max: readonly number[]): number | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2), this.camera);
    const [o, d] = [ray.ray.origin.toArray(), ray.ray.direction.toArray()];
    let [from, to] = [0, Infinity];
    for (let a = 0; a < 3; a++) {
      const [p, q] = [(min[a]! - o[a]!) / d[a]!, (max[a]! - o[a]!) / d[a]!];
      [from, to] = [Math.max(from, Math.min(p, q)), Math.min(to, Math.max(p, q))];
    }
    return from <= to ? from : null;
  }

  /** Where the flat of the floor is under a finger, however far out it runs: for what is drawn along with it. */
  flatAt(px: number, py: number): [number, number] | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2), this.camera);
    const { origin: o, direction: d } = ray.ray;
    return d.y > -0.01 ? null : [o.x - (d.x * o.y) / d.y, o.z - (d.z * o.y) / d.y];
  }

  /** Where on the floor a finger points; on a wall, or what hangs there: at the foot of it. */
  floorAt(px: number, py: number): [number, number] | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((px / this.width) * 2 - 1, 1 - (py / this.height) * 2), this.camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y > -0.01) return null;
    const floor = -o.y / d.y;
    const { walls, h } = this.room!;
    const top = Math.max(0, (h - o.y) / d.y);
    const at = (k: number): [number, number] => {
      const t = floor + ((top - floor) * k) / 60;
      return [o.x + d.x * t, o.z + d.z * t];
    };
    // From the floor back up its way to the ceiling: the first of it that is in the room.
    let k = 0;
    while (k <= 60 && !insidePlan(walls, ...at(k))) k++;
    // (Over a wall that is folded down one looks out into the street: that is no wall.)
    const out = k ? at(k - 1) : null;
    const over = out && walls.findIndex((w) => !insidePlan([w], ...out));
    return k > 60 || (over !== null && !this.stands(over)) ? at(0) : at(k);
  }

  /** A tap on a toy: turned on or off, or set going for a while. */
  press(i: number): boolean {
    return this.go.press(i);
  }

  /** Is it on, or going? */
  isOn(i: number): boolean {
    return !!this.go.toys[i]?.on;
  }

  /** Somebody else has set it on or off, or going: as `press`, but to how they have it. */
  set(i: number, on: boolean, ago = 0): void {
    this.go.set(i, on, ago);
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
    const ease = first ? 1 : 1 - Math.exp(-dt * 9);
    let turn = this.goal.yaw - this.yaw;
    if (Math.abs(turn) < 1e-4) turn = 0;
    this.yaw += turn * ease;
    this.tilt += (this.goal.tilt - this.tilt) * ease;
    this.near += (this.goal.near - this.near) * ease;
    this.look.lerp(this.lookGoal, first ? 1 : 1 - Math.exp(-dt * 5));
    this.aim();
    this.rolls(dt);
    this.aimKey();
    this.foldWalls(room, dt, first);
    this.go.step(dt, first);
    const hushed = this.go.hush();
    if (hushed !== this.hushed) {
      this.hushed = hushed;
      this.tint();
    }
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

  /** Somebody has turned a ship's wheel: the picture leans, more slowly than the wheel, and is never quite still. */
  private rolls(dt: number): void {
    const to = this.calm ? 0 : this.go.roll();
    this.rolled += (to - this.rolled) * (1 - Math.exp(-dt * 2.4));
    if (!to && Math.abs(this.rolled) < 1e-3) this.rolled = 0;
    if (!this.rolled) return;
    this.camera.rotateZ(this.rolled * (0.88 + 0.12 * Math.sin(this.time * 1.8)));
    this.camera.updateMatrixWorld();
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
    const { go, folds, calm, lifted: held } = this;
    const now = { hour: this.when.hour, folds, h: room.h, calm, held };
    moves(room.movers, go, now, (i, m, k) =>
      // (What shines is dark with the rest while a toy has put the lights out, unless it is that toy's own.)
      body.set(i, m, this.hushed ? k * (1 - go.hush(room.movers[i]!.toy)) : k),
    );
    body.texture.needsUpdate = true;
  }

  /** Where a lamp is now: with the thing it is on, if somebody has that in their hands. */
  private lampAt(room: Built, i: number): readonly [number, number, number] {
    const at = room.lamps[i]!.at;
    if (!this.lifted.size || !room.loose) return at;
    const of = room.loose.find((l) => l && i >= l.lamps[0] && i < l.lamps[1]);
    const m = of && this.lifted.get(of.mover);
    if (!m) return at;
    const [x, y, z] = at;
    return [0, 1, 2].map((r) => m[r]! * x + m[3 + r]! * y + m[6 + r]! * z + m[9 + r]!) as [
      number,
      number,
      number,
    ];
  }

  private lightLamps(room: Built): void {
    const at = this.uniforms.uLampAt!.value as Vector4[];
    const col = this.uniforms.uLampCol!.value as Color[];
    const glow = this.halos?.geometry.getAttribute('aGlow') as BufferAttribute | undefined;
    // (By day a lamp hardly shows; in a room kept dim it does.)
    const dark = 0.28 + 0.72 * Math.max(this.light.night, room.dim, this.hushed);
    const { go } = this;
    const spots = this.halos?.geometry.getAttribute('position') as BufferAttribute | undefined;
    const lamps = room.lamps.map((lamp, i) => {
      const l = this.lifted.size ? { ...lamp, at: this.lampAt(room, i) } : lamp;
      if (this.lifted.size) spots?.setXYZ(i, ...l.at);
      const k = (go.far(l.toy, l.cue)?.k ?? 1) * dark * (this.hushed ? 1 - go.hush(l.toy) : 1);
      const [r, g, b] = rgbOf(l.c, room.paint).map((v) => Math.pow(v / 255, 2.2)) as [number, number, number];
      const f = l.power * k;
      glow?.setXYZW(i, r * f * 0.34, g * f * 0.34, b * f * 0.34, k > 0.02 ? 0.9 + l.power * 0.5 : 0);
      return { l, f, r, g, b };
    });
    if (glow) glow.needsUpdate = true;
    if (spots && this.lifted.size) spots.needsUpdate = true;
    // A night guard's torch: a pool of light before them, wherever they go.
    for (const p of this.cast) {
      if (p.build.wear !== 'guard') continue;
      const a = (p.face * Math.PI) / 180;
      const [dx, dz] = [-Math.sin(a), -Math.cos(a)];
      const at: [number, number, number] = [p.at[0] + dx * 1.15, p.at[1] + 0.75, p.at[2] + dz * 1.15];
      lamps.push({ l: { at, c: '', power: 1, reach: 3.4, toy: -1 }, f: 1.25 * dark, r: 1, g: 0.86, b: 0.55 });
    }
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
    this.go = new Goings();
    for (const m of [
      this.solid,
      this.clear,
      this.people,
      this.depth,
      this.peopleDepth,
      this.paneMaterial,
      this.lostMaterial,
    ])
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
    for (const m of [this.paneMaterial, this.backMaterial, this.haloMaterial, this.lostMaterial]) m.dispose();
    this.back.geometry.dispose();
    this.renderer.dispose();
    if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss();
  }
}

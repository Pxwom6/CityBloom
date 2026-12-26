/**
 * The flying saucer and the giant duck on screen (docs/plans/silly-disasters.md). Everything here is drawn from what
 * the sim says of the visit (one act at a time, each with its way and its end) and the display clock, so it moves
 * evenly at any speed and holds still in a paused city; the sim knows nothing of it.
 *
 * The duck's feet stay where they land, a step at a time, on the very prints the sim leaves. For players who ask for
 * less movement it waddles gently and the saucer's lamps don't blink; with flashes softened its beam fades in.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  Object3D,
  Points,
  Vector3,
  type PerspectiveCamera,
  RingGeometry,
  ShaderMaterial,
  type Texture,
} from 'three';
import type { SoundName } from '../audio/sounds';
import { prefersReducedMotion } from '../client/settings';
import type { Watched } from '../client/sillyFollow';
import type { ClientWorld } from '../client/world';
import { SILLY } from '../data/silly';
import { hash2 } from '../sim/rng';
import type { Disaster } from '../sim/systems/disasters';
import { footOf, sillyAt, type SillyMark, type Visit } from '../sim/systems/silly';
import { buildingYaw } from './buildings';
import type { Calm } from './calm';
import { Crowd, SHIRTS } from './crowd';
import { BRIGHT, Merger, stall } from './festivalModels';
import type { LifeFrame } from './life';
import {
  DUCK,
  SAUCER,
  beamGeometry,
  circlePicture,
  clump,
  dish,
  duckRig,
  footPicture,
  giantEgg,
  loaves,
  parachute,
  plain,
  puddlePicture,
  standDuck,
  saucerRig,
  shed,
  toyCar,
  type DuckRig,
  type SaucerRig,
} from './sillyModels';

/** What the renderer tells of the town: how high the roofs are round a spot, one roof, and a building's own shape. */
export interface TownShapes {
  highest(x: number, z: number, r: number): number;
  roof(id: number): { x: number; y: number; z: number } | null;
  model(id: number): { pos: Float32Array; nrm: Float32Array; col: Float32Array; height: number } | null;
}

/** What it drew last frame (the test API's `getSilly().drawn`). */
export interface SillyStats {
  duck: number;
  saucer: number;
  /** The beam, 0 to 1. */
  beam: number;
  people: number;
  marks: number;
  ms: number;
}

/** Swimming, its soles are this far under the water. */
const AFLOAT = -11.4;
/** People come out to look from no farther than this, and are drawn from no farther off than that (m). */
const WATCHERS = { from: 20, to: 54, every: 6.5, far: 760 };
const HEARD = 950;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The short way round from one heading to another. */
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uShow;
  uniform float uNight;
  varying vec2 vUv;
  varying float vRim;
  void main() {
    // Rings of light going up it, brighter at the edge as a cone of mist is.
    float ring = smoothstep(0.55, 1.0, fract(vUv.y * 5.0 + uTime * 1.1));
    float a = mix(0.36, 0.62, ring) * mix(0.5, 1.0, vRim) * mix(1.0, 0.62, vUv.y);
    vec3 col = mix(vec3(0.6, 1.0, 0.5), vec3(1.0, 1.0, 0.78), ring);
    gl_FragColor = vec4(col, a * uShow);
  }
`;
const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vRim;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z));
    vRim = 1.0 - abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const POOL_FRAG = /* glsl */ `
  uniform float uShow;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.7, d) * 0.55 + smoothstep(0.08, 0.0, abs(d - 0.86)) * 0.5;
    gl_FragColor = vec4(vec3(0.75, 1.0, 0.62) * a * uShow, 1.0);
  }
`;
const LAMP_VERT = /* glsl */ `
  attribute vec4 aLamp; // colour, and its place in the ring
  uniform float uPx;
  uniform float uTime;
  uniform float uSteady;
  uniform float uNight;
  varying vec3 vCol;
  void main() {
    float beat = 0.5 + 0.5 * sin(uTime * 5.0 - aLamp.w * 6.2832 * 2.0);
    float on = mix(mix(0.35, 1.0, smoothstep(0.35, 0.8, beat)), 0.85, uSteady);
    vCol = aLamp.rgb * on * mix(0.75, 1.25, uNight);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    mv.xyz *= 1.0 - 1.2 / max(2.0, -mv.z);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(3.0, mix(4.2, 7.5, uNight) * uPx / max(1.0, -mv.z));
  }
`;
const LAMP_FRAG = /* glsl */ `
  varying vec3 vCol;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(0.42, 0.26, d);
    vec3 c = vCol * (1.0 - d) * (1.0 - d) * 0.8 + mix(vCol, vec3(1.0), 0.45) * core;
    gl_FragColor = vec4(c, 1.0);
  }
`;
const PUFF_VERT = /* glsl */ `
  attribute vec4 aGo;    // which way it flies (m), and how big it is (m)
  attribute vec4 aLook;  // colour, and when it began
  uniform float uTime;
  uniform float uPx;
  varying vec4 vCol;
  void main() {
    float t = (uTime - aLook.w) / 1.5;
    float k = 1.0 - exp(-t * 3.2);
    vec3 p = position + aGo.xyz * k + vec3(0.0, -16.0 * t * t, 0.0);
    vCol = vec4(aLook.rgb, t < 0.0 || t > 1.0 ? 0.0 : 1.0 - t * t);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = vCol.a <= 0.0 ? 0.0 : aGo.w * uPx / max(1.0, -mv.z);
  }
`;
const PUFF_FRAG = /* glsl */ `
  uniform float uLight;
  varying vec4 vCol;
  void main() {
    if (vCol.a <= 0.0 || length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(vCol.rgb * uLight, min(1.0, vCol.a * 1.6));
  }
`;

const LAMP_COLOURS = ['#ff6a5c', '#ffd35a', '#7dffb0', '#7ac8ff', '#ff8fe0', '#ffd35a', '#7dffb0'].map(
  (c) => new Color(c),
);
const WET = ['#ffffff', '#d5effb', '#9fd4ee'].map((c) => new Color(c));
const CRUMBS = ['#e7b066', '#d9964a', '#f6dcab'].map((c) => new Color(c));

/** Drops, crumbs and paint thrown up: one draw call, nothing written but as they begin. */
class Puffs {
  readonly points: Points;
  private readonly mat: ShaderMaterial;
  private next = 0;
  private time = 0;
  constructor(private readonly most: number) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(most * 3), 3));
    g.setAttribute('aGo', new BufferAttribute(new Float32Array(most * 4), 4));
    g.setAttribute('aLook', new BufferAttribute(new Float32Array(most * 4).fill(-1e6), 4));
    this.mat = new ShaderMaterial({
      vertexShader: PUFF_VERT,
      fragmentShader: PUFF_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1000 }, uLight: { value: 1 } },
    });
    this.points = new Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  throw(
    x: number,
    y: number,
    z: number,
    many: number,
    wide: number,
    high: number,
    size: number,
    cols: readonly Color[],
  ): void {
    const { geometry } = this.points;
    const [pos, go, look] = ['position', 'aGo', 'aLook'].map(
      (k) => geometry.getAttribute(k) as BufferAttribute,
    );
    for (let i = 0; i < many; i++) {
      const k = this.next++ % this.most;
      const a = Math.random() * Math.PI * 2;
      const r = wide * (0.45 + 0.55 * Math.random());
      pos!.setXYZ(k, x + Math.cos(a) * r * 0.45, y, z + Math.sin(a) * r * 0.45);
      go!.setXYZW(
        k,
        Math.cos(a) * r,
        high * (0.5 + Math.random()),
        Math.sin(a) * r,
        size * (0.6 + 0.8 * Math.random()),
      );
      const c = cols[i % cols.length]!;
      look!.setXYZW(k, c.r, c.g, c.b, this.time + Math.random() * 0.12);
    }
    for (const a of [pos!, go!, look!]) a.needsUpdate = true;
    this.until = this.time + 2;
  }
  private until = -1;

  update(time: number, px: number, light: number): void {
    this.time = time;
    this.points.visible = time < this.until;
    const u = this.mat.uniforms;
    u.uTime!.value = time;
    u.uPx!.value = px;
    u.uLight!.value = light;
  }
}

/** Where the drawn visitor is, eased over the odd jump when the sim changes its mind. */
class Steady {
  x = NaN;
  z = NaN;
  private dx = 0;
  private dz = 0;
  move(x: number, z: number, key: string, dt: number): void {
    if (Number.isNaN(this.x)) this.key = key;
    else if (key !== this.key) {
      // Another act: whatever it is off by now is let out over half a second or so.
      this.key = key;
      const [ox, oz] = [this.x - x, this.z - z];
      if (Math.hypot(ox, oz) < 60) [this.dx, this.dz] = [ox, oz];
    }
    const k = Math.exp(-dt * 5);
    this.dx *= k;
    this.dz *= k;
    this.x = x + this.dx;
    this.z = z + this.dz;
  }
  private key = '';
}

export class SillyEffects {
  readonly group = new Group();
  onSound: ((name: SoundName) => void) | null = null;
  town: TownShapes | null = null;
  watched: Watched | null = null;
  /** The balls the one that is here fills, more or less (`over`). */
  private body: { x: number; y: number; z: number; r: number }[] = [];
  stats: SillyStats = { duck: 0, saucer: 0, beam: 0, people: 0, marks: 0, ms: 0 };

  private readonly toy = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 42,
    specular: new Color('#4a4334'),
  });
  private readonly solid = new MeshLambertMaterial({ vertexColors: true });
  private readonly metal = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 70,
    specular: new Color('#8fa8a4'),
    emissive: new Color('#26443f'),
  });
  private readonly glass = new MeshPhongMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.4,
    shininess: 160,
    specular: new Color('#ffffff'),
    depthWrite: false,
    emissive: new Color('#4f8f8c'),
  });
  private ducks: (DuckRig & { chute: Mesh | null; at: Steady; a: number; ripple: Mesh; y: number })[] = [];
  private saucer: (SaucerRig & { at: Steady; alt: number; vx: number; vz: number; lamps: Points }) | null =
    null;
  private beam: Mesh;
  private pool: Mesh;
  private beamOn = 0;
  private readonly puffs = new Puffs(260);
  private readonly crowd = new Crowd(64, 1);
  private readonly marks = new Group();
  private markKey = '';
  private readonly circles: { mesh: Mesh; m: SillyMark; rings: number }[] = [];
  private oddAt = -1;
  private readonly odd: { o: Object3D; m: SillyMark }[] = [];
  private readonly bread = new Group();
  private breadKey = '';
  private spreads = 0;
  /** What is in the beam, and the shapes made for it. */
  private load: { key: string; o: Object3D; height: number; own: BufferGeometry | null } | null = null;
  private readonly shapes = new Map<string, BufferGeometry>();
  /** Seconds the visit's own clock has run: none while the city is paused. */
  private clock = 0;
  private lastTick = NaN;
  private lastTime = NaN;
  private step = -1;
  private act = '';
  private soundAt = 0;
  private spots = new Map<number, { x: number; y: number; z: number } | null>();
  private spotKey = '';

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
  ) {
    // The duck's own light after dark is of its own paint: a black eye stays black.
    this.toy.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance *= vColor.rgb;',
      );
    };
    this.toy.customProgramCacheKey = () => 'silly-toy';
    this.beam = new Mesh(
      beamGeometry(),
      new ShaderMaterial({
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { uTime: { value: 0 }, uShow: { value: 0 }, uNight: { value: 0 } },
      }),
    );
    this.beam.renderOrder = 7;
    this.beam.frustumCulled = false;
    this.beam.visible = false;
    this.beam.name = 'silly-beam';
    this.pool = new Mesh(
      new CircleGeometry(1, 48).rotateX(-Math.PI / 2),
      new ShaderMaterial({
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: POOL_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uShow: { value: 0 } },
      }),
    );
    this.pool.visible = false;
    this.group.add(this.beam, this.pool, this.puffs.points, this.crowd.group, this.marks, this.bread);
  }

  /** Is the one that is here drawn over this spot of the picture? (Street names keep off it.) */
  over(nx: number, ny: number, camera: PerspectiveCamera): boolean {
    const [px, py] = [camera.projectionMatrix.elements[0]!, camera.projectionMatrix.elements[5]!];
    return this.body.some((b) => {
      const at = this.spot.set(b.x, b.y, b.z).applyMatrix4(camera.matrixWorldInverse);
      if (at.z > -1) return false;
      const [dx, dy] = [nx * -at.z - at.x * px, ny * -at.z - at.y * py];
      return Math.hypot(dx / px, dy / py) < b.r;
    });
  }
  private readonly spot = new Vector3();

  private get less(): boolean {
    return this.calm.reduceFlashes || prefersReducedMotion();
  }

  private ground(x: number, z: number): number {
    return Math.max(0, this.world.ground.h(x, z));
  }

  private shape(name: string, make: () => BufferGeometry): BufferGeometry {
    let g = this.shapes.get(name);
    if (!g) this.shapes.set(name, (g = make()));
    return g;
  }

  /** Heard from near by, and not more often than each sound is long (`MIN_GAP`). */
  private say(name: SoundName, x: number, z: number, f: LifeFrame): void {
    const cam = f.camera.position;
    if (Math.hypot(cam.x - x, cam.z - z) < HEARD) this.onSound?.(name);
  }

  update(f: LifeFrame): void {
    const t0 = performance.now();
    const dt = Number.isNaN(this.lastTime) ? 0 : Math.min(0.1, Math.max(0, f.time - this.lastTime));
    this.lastTime = f.time;
    // (A paused city's visitor holds quite still.)
    if (f.tick !== this.lastTick) this.clock += dt;
    this.lastTick = f.tick;
    const light = 0.35 + 0.65 * (1 - f.night);
    this.puffs.update(this.clock, f.pxPerMetre, light);
    // Rubber and paint take a little light of their own after dark, or a yellow duck is a black one.
    this.toy.emissive.setScalar(0.17 * f.night);

    const here = this.world.disasters.active.filter((d) => d.visit);
    const duck = here.find((d) => d.kind === 'duck');
    const ufo = here.find((d) => d.kind === 'ufo');
    const visit = duck ?? ufo;
    const act = visit ? `${visit.id}:${visit.visit!.act}:${visit.visit!.from}` : '';
    const fresh = act !== this.act;
    this.act = act;
    this.crowd.begin();
    if (!visit) this.watched = null;
    this.body.length = 0;

    const { silly } = this.world.disasters;
    const marks = silly?.marks ?? [];
    const afloat = marks.filter((m) => m.k === 'duck');
    let n = 0;
    if (duck) this.walkingDuck(this.duck(n++), duck, f, dt, fresh);
    for (const m of afloat) this.swimmingDuck(this.duck(n++), m, f, dt);
    this.ducks.forEach((d, i) => {
      if (i < n) return;
      d.root.visible = false;
      d.ripple.visible = false;
      d.at.x = NaN;
    });
    this.flying(ufo ?? null, f, dt, fresh);
    if (visit) this.watchers(visit, f);
    this.crowd.end(this.clock);
    this.layMarks(marks, f);
    this.layBread(silly?.bread ?? [], f);
    this.stats = {
      duck: n,
      saucer: ufo ? 1 : 0,
      beam: Math.round(this.beamOn * 100) / 100,
      people: this.crowd.count,
      marks: marks.length,
      ms: this.stats.ms * 0.9 + (performance.now() - t0) * 0.1,
    };
  }

  // ---------------------------------------------------------------- the duck

  private duck(i: number) {
    let d = this.ducks[i];
    if (!d) {
      const rig = duckRig(this.toy);
      const ripple = new Mesh(
        new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
        new MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }),
      );
      ripple.renderOrder = 6;
      d = { ...rig, chute: null, at: new Steady(), a: NaN, ripple, y: NaN };
      d.root.name = 'silly-duck';
      this.ducks.push(d);
      this.group.add(d.root, ripple);
    }
    d.root.visible = true;
    return d;
  }

  /** From the ground to its top, as the camera that watches it takes it. */
  private stands(x: number, z: number, top: number): { x: number; y: number; z: number } {
    return { x, y: (this.ground(x, z) + top) / 2, z };
  }

  /** Where its soles are: on the ground, or, where the water is deep, hanging in it. */
  private sole(x: number, z: number): number {
    return Math.max(this.world.heightAt(x, z), AFLOAT);
  }

  private walkingDuck(
    d: ReturnType<SillyEffects['duck']>,
    dis: Disaster,
    f: LifeFrame,
    dt: number,
    fresh: boolean,
  ): void {
    const v = dis.visit!;
    const t = f.tick;
    const less = this.less;
    const span = Math.max(1, v.until - v.from);
    const k = clamp01((t - v.from) / span);
    // (Walking, its body is half a step behind its feet: each comes down ahead of it, and is picked up behind.)
    const p = sillyAt(v, v.act === 'walk' ? t - SILLY.duck.stride / 2 : t);
    d.at.move(p.x, p.z, `${v.act}:${v.from}`, dt);
    const [x, z] = [d.at.x, d.at.z];
    // It turns as it goes, not at each step.
    const want = v.act === 'walk' ? this.heading(v, t) : v.way.length > 2 ? p.a : Number.isNaN(d.a) ? 0 : d.a;
    d.a = Number.isNaN(d.a) ? want : d.a + turn(d.a, want) * (1 - Math.exp(-dt * 4));
    const a = d.a;
    const ground = this.sole(x, z);
    d.y = Number.isNaN(d.y) ? ground : mix(d.y, ground, 1 - Math.exp(-dt * 6));

    const { body, head, jaw, wings, feet, root } = d;
    let y = d.y;
    let roll = 0;
    let nose = 0;
    let bob = 0;
    let nod = 0;
    let bite = 0;
    let flap = 0.05 + 0.04 * Math.sin(this.clock * 2);
    let dangling = 0;
    const calm = less ? 0.35 : 1;
    const wet = this.world.heightAt(x, z) < -1.5;

    if (v.act === 'rise') {
      // Up like a cork, a bounce, and a shake of its wings.
      const up = smooth(k * 1.6);
      y = mix(-46, d.y, up) + 3.4 * calm * Math.sin(Math.max(0, k - 0.5) * 22) * (1 - k);
      nose = 0.5 * (1 - up);
      flap = 0.1 + 0.55 * calm * Math.abs(Math.sin(this.clock * 9)) * smooth(k * 2 - 0.9);
      if (fresh) this.say('splash', x, z, f);
      if (up > 0.35 && this.step !== -2) {
        this.step = -2;
        this.puffs.throw(x, 1, z, 90, 26, 24, 2.6, WET);
      }
    } else if (v.act === 'fall' || v.act === 'up') {
      const h =
        v.act === 'fall' ? Math.pow(1 - k, 1.25) * 210 : Math.pow(smooth((k - 0.22) / 0.78), 1.6) * 460;
      y = d.y + h;
      const sway = Math.sin(this.clock * 1.5) * 0.1 * calm * clamp01(h / 60);
      roll = sway;
      root.rotation.z = -sway * 0.5;
      dangling = clamp01(h / 12);
      const chute = (d.chute ??= this.chute(d.root));
      const open = v.act === 'fall' ? 1 : smooth(k / 0.2);
      chute.visible = true;
      chute.scale.set(0.3 + 0.7 * open, open, 0.3 + 0.7 * open);
      flap = 0.12 + 0.35 * calm * Math.abs(Math.sin(this.clock * 7));
      if (fresh && v.act === 'up') this.say('squeak', x, z, f);
    } else if (v.act === 'walk') {
      const g = clamp01((t - v.from) / span) * (v.way.length / 2 - 1);
      const i = Math.floor(g);
      const s = g - i;
      const lean = Math.sin(s * Math.PI);
      roll = footOf(i) * 0.15 * calm * lean * (wet ? 0.35 : 1);
      bob = 1.5 * calm * lean;
      nod = -0.09 * calm * Math.sin(s * Math.PI * 2);
      nose = -0.03;
      flap = 0.08 + 0.12 * calm * lean;
      if (i !== this.step && k < 1) {
        this.step = i;
        if (i > 0) this.lands(v, i, f, wet);
      }
    } else if (v.act === 'eat') {
      // Four good mouthfuls, tail in the air.
      const beat = (k * 4) % 1;
      const down = smooth(beat * 3) * smooth((1 - beat) * 3);
      nose = -(0.1 + 0.78 * down);
      nod = -0.38 * down;
      bite = down * (0.5 + 0.5 * Math.sin(this.clock * 16)) * (less ? 0.5 : 1);
      flap = 0.06 + 0.1 * down;
      const mouthful = Math.floor(k * 4 + 0.62);
      if (mouthful !== this.step && k < 1) {
        this.step = mouthful;
        const [ex, ez] = [x + Math.cos(a) * 24, z + Math.sin(a) * 24];
        this.puffs.throw(ex, this.ground(ex, ez) + 1.5, ez, 26, 9, 7, 1.1, CRUMBS);
        this.say(mouthful >= 4 ? 'squeak' : 'gobble', x, z, f);
      }
    } else if (v.act === 'settle') {
      bob = -0.8 * Math.sin(k * 9) * (1 - k);
      flap = 0.06 + 0.5 * calm * Math.abs(Math.sin(this.clock * 9)) * (1 - smooth(k * 1.6));
      if (fresh) {
        this.puffs.throw(x, 0.6, z, 50, 22, 9, 2, WET);
        this.say('splash', x, z, f);
      }
    }
    if (v.act !== 'fall' && v.act !== 'up') {
      root.rotation.z = 0;
      if (d.chute) {
        // Fallen flat behind it, and gone.
        const gone = v.act === 'walk' && this.step < 3 ? 1 - smooth((t - v.from) / 16) : 0;
        d.chute.visible = gone > 0.02;
        d.chute.scale.y = Math.max(0.02, gone);
      }
    }
    // (With its parachute over it, when it has one.)
    const chute = v.act === 'fall' || v.act === 'up' ? 34 : 0;
    this.watched = {
      ...this.stands(x, z, y + DUCK.tall + chute),
      tall: DUCK.tall + chute,
      across: DUCK.long,
      a,
    };
    this.body.push({ x, y: y + 20, z, r: 20 });
    // (Its head is down in front of it, eating; and the parachute.)
    if (v.act === 'eat')
      this.body.push({ x: x + Math.cos(a) * 17, y: y + 10, z: z + Math.sin(a) * 17, r: 14 });
    if (chute) this.body.push({ x, y: y + 62, z, r: 27 });
    root.position.set(x, y, z);
    root.rotation.y = -a;
    body.position.set(nose * -4, DUCK.middle + bob + Math.min(0, nose) * 3.5, 0);
    body.rotation.set(roll, 0, nose);
    head.rotation.z = nod;
    jaw.rotation.z = -0.5 * bite;
    wings[0].rotation.set(flap, 0, 0);
    wings[1].rotation.set(-flap, 0, 0);
    this.placeFeet(feet, v, t, { x, z, a, y }, dangling, wet);
    standDuck(d);
    this.rippleAt(d, x, z, wet || v.act === 'rise', f);
  }

  private chute(on: Object3D): Mesh {
    const m = parachute(this.solid);
    (m.material as MeshLambertMaterial).side = DoubleSide;
    m.position.y = 18;
    on.add(m);
    return m;
  }

  /** The way it faces at `t`: along its way, a step before to a step after. */
  private heading(v: Visit, t: number): number {
    const { stride } = SILLY.duck;
    const p = sillyAt(v, t - stride);
    const q = sillyAt(v, t + stride * 1.4);
    return Math.hypot(q.x - p.x, q.z - p.z) > 0.5 ? Math.atan2(q.z - p.z, q.x - p.x) : q.a;
  }

  /** A foot has come down: a squeak, a puff of dust, a splash in the shallows. */
  private lands(v: Visit, n: number, f: LifeFrame, wet: boolean): void {
    const p = this.planted(v, n);
    if (wet) this.puffs.throw(p.x, 0.5, p.z, 12, 8, 5, 1.4, WET);
    else this.puffs.throw(p.x, this.ground(p.x, p.z) + 0.6, p.z, 10, 9, 3, 1.5, DUST);
    this.say('squeak', p.x, p.z, f);
  }

  /** Where the foot that comes down at step `n` stands: the very place the sim puts its print. */
  private planted(v: Visit, n: number): { x: number; z: number; a: number } {
    const p = sillyAt(v, v.from + Math.max(0, n) * SILLY.duck.stride);
    const side = SILLY.duck.side * footOf(n);
    return { x: p.x - Math.sin(p.a) * side, z: p.z + Math.cos(p.a) * side, a: p.a };
  }

  private placeFeet(
    feet: [Object3D, Object3D],
    v: Visit,
    t: number,
    at: { x: number; z: number; a: number; y: number },
    dangling: number,
    wet: boolean,
  ): void {
    const { side } = SILLY.duck;
    const [c, s] = [Math.cos(at.a), Math.sin(at.a)];
    feet.forEach((foot, i) => {
      const which = i ? 1 : -1;
      let w = { x: at.x - s * side * which, z: at.z + c * side * which, a: at.a };
      let lift = 0;
      if (v.act === 'walk') {
        const g = clamp01((t - v.from) / (v.until - v.from)) * (v.way.length / 2 - 1);
        // The last time this foot came down, and the next.
        let last = Math.floor(g);
        if (footOf(last) !== which) last--;
        const k = clamp01(g - (last + 1));
        const from = last < 1 ? w : this.planted(v, last);
        const to = this.planted(v, last + 2);
        const e = smooth(k);
        w = { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), a: from.a + turn(from.a, to.a) * e };
        if (last < 1 && k < 1) w = { ...w, x: mix(w.x, to.x, e * 0.2), z: mix(w.z, to.z, e * 0.2) };
        lift = Math.sin(k * Math.PI) * 5;
      }
      const [dx, dz] = [w.x - at.x, w.z - at.z];
      const y = (wet ? Math.max(this.world.heightAt(w.x, w.z), at.y) : this.world.heightAt(w.x, w.z)) - at.y;
      foot.position.set(dx * c + dz * s, mix(y + lift + 0.15, 1.5, dangling), -dx * s + dz * c);
      foot.rotation.set(0, -(w.a - at.a), mix(-0.12 * lift * 0.5, -0.7, dangling));
    });
  }

  /** Afloat by itself, going round in a slow circle, until it dives and is gone. */
  private swimmingDuck(d: ReturnType<SillyEffects['duck']>, m: SillyMark, f: LifeFrame, dt: number): void {
    const less = this.less;
    const t = f.tick - m.from;
    const phi = t * 0.0075;
    const r = 8;
    const [c, s] = [Math.cos(m.a), Math.sin(m.a)];
    const [along, off] = [Math.sin(phi) * r, (1 - Math.cos(phi)) * r];
    d.at.move(m.x + c * along - s * off, m.z + s * along + c * off, `swim:${m.from}`, dt);
    d.a = m.a + phi;
    const left = m.until - f.tick;
    const dive = smooth(1 - left / 40);
    const wave = less ? 0.25 : 1;
    d.y = NaN;
    d.root.position.set(d.at.x, AFLOAT - 40 * dive + 0.55 * wave * Math.sin(this.clock * 1.1), d.at.z);
    d.root.rotation.set(0, -d.a, 0);
    d.body.position.set(0, DUCK.middle, 0);
    d.body.rotation.set(
      0.035 * wave * Math.sin(this.clock * 0.9),
      0,
      0.03 * wave * Math.sin(this.clock * 1.3) - 0.5 * dive,
    );
    // It looks about: at the town, mostly.
    d.head.rotation.set(
      0,
      0.5 * Math.sin(this.clock * 0.35) * smooth(Math.sin(this.clock * 0.21) * 2 + 0.4),
      0,
    );
    d.jaw.rotation.z = 0;
    d.wings[0].rotation.set(0.05, 0, 0);
    d.wings[1].rotation.set(-0.05, 0, 0);
    if (d.chute) d.chute.visible = false;
    d.feet.forEach((foot, i) => {
      foot.position.set(-2 + 2 * Math.sin(this.clock * 2 + i * Math.PI), 1, i ? 5 : -5);
      foot.rotation.set(0, 0, -0.5);
    });
    standDuck(d);
    this.rippleAt(d, d.at.x, d.at.z, dive < 0.9, f);
  }

  private rippleAt(d: { ripple: Mesh }, x: number, z: number, on: boolean, f: LifeFrame): void {
    d.ripple.visible = on;
    if (!on) return;
    const k = (this.clock * 0.35) % 1;
    d.ripple.position.set(x, 0.25, z);
    d.ripple.scale.setScalar(15 + 14 * k);
    const m = d.ripple.material as MeshLambertMaterial;
    m.opacity = 0.42 * (1 - k) * (1 - 0.45 * f.night);
  }

  // ---------------------------------------------------------------- the saucer

  private flying(d: Disaster | null, f: LifeFrame, dt: number, fresh: boolean): void {
    if (!d) {
      if (this.saucer) {
        this.saucer.root.visible = false;
        this.saucer.at.x = NaN;
      }
      this.beamOn = 0;
      this.beam.visible = this.pool.visible = false;
      this.dropLoad();
      return;
    }
    const v = d.visit!;
    const u = (this.saucer ??= this.makeSaucer());
    const less = this.less;
    const t = f.tick;
    const k = clamp01((t - v.from) / Math.max(1, v.until - v.from));
    const p = sillyAt(v, t);
    const [wasX, wasZ] = [u.at.x, u.at.z];
    u.at.move(p.x, p.z, `${v.act}:${v.from}`, dt);
    let { x, z } = u.at;
    // It clears the roofs under it and those it is going to.
    const end = v.act === 'go' ? sillyAt(v, v.until) : p;
    const roofs = this.town
      ? Math.max(this.town.highest(x, z, 30), this.town.highest(end.x, end.z, 30))
      : this.ground(x, z);
    const want = Math.max(this.ground(x, z) + 46, roofs + 24);
    u.alt = Number.isNaN(u.alt) ? want : mix(u.alt, want, 1 - Math.exp(-dt * 2.6));
    let y = u.alt + (less ? 0.3 : 1.1) * Math.sin(this.clock * 1.7);
    if (v.act === 'arrive') y += Math.pow(1 - k, 2) * 330;
    if (v.act === 'leave') {
      // A shiver, and away over the horizon.
      const go = Math.pow(clamp01((k - 0.25) / 0.75), 2.6);
      x += Math.cos(p.a) * go * 1900;
      z += Math.sin(p.a) * go * 1900;
      y += go * 900;
      if (fresh) this.say('saucerAway', x, z, f);
    }
    const speed = dt > 0 && !Number.isNaN(wasX) ? 1 / dt : 0;
    const e = 1 - Math.exp(-dt * 5);
    u.vx = mix(u.vx, Math.max(-120, Math.min(120, (u.at.x - wasX) * speed || 0)), e);
    u.vz = mix(u.vz, Math.max(-120, Math.min(120, (u.at.z - wasZ) * speed || 0)), e);
    const { root } = u;
    // (Not after it as it goes: over the horizon in a blink.)
    if (v.act !== 'leave' || !this.watched)
      this.watched = {
        ...this.stands(x, z, y + 12),
        tall: u.alt + 12 - this.ground(x, z),
        across: SAUCER.rim * 2,
        a: null,
      };
    this.body.push({ x, y, z, r: SAUCER.rim });
    root.visible = true;
    root.position.set(x, y, z);
    // It leans the way it flies.
    const lean = less ? 0.0012 : 0.0034;
    root.rotation.set(u.vz * lean, 0, -u.vx * lean);
    u.disc.rotation.y = this.clock * (less ? 0.4 : 1.3);
    u.pilots.forEach((q, i) => {
      const arm = q.children[0]!;
      arm.rotation.x = (i ? 1 : -1) * (0.5 + (less ? 0.1 : 0.5) * Math.sin(this.clock * 7 + i * 2));
    });
    const lamps = (u.lamps.material as ShaderMaterial).uniforms;
    lamps.uTime!.value = this.clock;
    lamps.uPx!.value = f.pxPerMetre;
    lamps.uNight!.value = f.night;
    lamps.uSteady!.value = this.calm.soft || less ? 1 : 0;

    // The beam: on for what it lifts and sets down, and wide for a crop circle.
    const on = v.act === 'beam' || v.act === 'drop' || v.act === 'press' ? 1 : 0;
    const lit = on * smooth((t - v.from) / 5) * smooth((v.until - t) / 4);
    this.beamOn = f.tick === Math.floor(f.tick) && !on ? 0 : lit;
    const ground = this.ground(x, z);
    const wide = v.act === 'press' ? (v.field?.r ?? 20) * smooth(k * 2.2) + 4 : 11;
    const beam = (this.beam.material as ShaderMaterial).uniforms;
    beam.uTime!.value = less ? 0 : this.clock * (v.act === 'drop' ? 1 : -1);
    beam.uShow!.value = lit;
    beam.uNight!.value = f.night;
    this.beam.visible = this.pool.visible = lit > 0.01;
    this.beam.position.set(x, ground, z);
    this.beam.scale.set(wide, y - 3 - ground, wide);
    this.pool.position.set(x, ground + 0.7, z);
    this.pool.scale.setScalar(wide * 1.12);
    (this.pool.material as ShaderMaterial).uniforms.uShow!.value = lit * (0.25 + 0.75 * f.night);
    if (fresh && on) this.say('beam', x, z, f);
    if (this.clock - this.soundAt > 1.15) {
      this.soundAt = this.clock;
      this.say('saucer', x, z, f);
    }
    this.lifts(v, k, x, z, y - 5, ground, f, fresh);
  }

  private makeSaucer() {
    const rig = saucerRig(this.metal, this.glass);
    const n = SAUCER.lamps;
    const pos: number[] = [];
    const lamp: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pos.push(Math.cos(a) * 21.9, 0.4, Math.sin(a) * 21.9);
      const c = LAMP_COLOURS[i % LAMP_COLOURS.length]!;
      lamp.push(c.r, c.g, c.b, i / n);
    }
    // The bright eye underneath.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pos.push(Math.cos(a) * 4.4, -3.9, Math.sin(a) * 4.4);
      lamp.push(1, 0.92, 0.6, i / 6);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aLamp', new BufferAttribute(new Float32Array(lamp), 4));
    const lamps = new Points(
      g,
      new ShaderMaterial({
        vertexShader: LAMP_VERT,
        fragmentShader: LAMP_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uPx: { value: 1000 }, uTime: { value: 0 }, uSteady: { value: 0 }, uNight: { value: 0 } },
      }),
    );
    lamps.frustumCulled = false;
    lamps.renderOrder = 8;
    rig.disc.add(lamps);
    rig.root.name = 'silly-saucer';
    this.group.add(rig.root);
    return { ...rig, at: new Steady(), alt: NaN, vx: 0, vz: 0, lamps };
  }

  private dropLoad(): void {
    if (!this.load) return;
    this.group.remove(this.load.o);
    this.load.own?.dispose();
    this.load = null;
  }

  /** What is in the beam, on its way up or down, and the people who went along for the ride. */
  private lifts(
    v: Visit,
    k: number,
    x: number,
    z: number,
    top: number,
    ground: number,
    f: LifeFrame,
    fresh: boolean,
  ): void {
    const now = v.act === 'beam' || v.act === 'drop' ? v.now : undefined;
    if (!now) {
      if (this.load && fresh) {
        // Set down with a bump and a cloud of paint, or away into its hold.
        if (this.load.key.startsWith('drop')) {
          const y = now ? 0 : this.ground(x, z);
          this.puffs.throw(this.load.o.position.x, y + 3, this.load.o.position.z, 60, 16, 12, 2.4, BRIGHT);
          this.say('poof', x, z, f);
        }
      }
      return this.dropLoad();
    }
    const key = `${v.act}:${now.what}:${now.id}:${v.from}`;
    if (this.load?.key !== key) {
      if (this.load?.key.startsWith('drop')) {
        this.puffs.throw(this.load.o.position.x, ground + 3, this.load.o.position.z, 60, 16, 12, 2.4, BRIGHT);
        this.say('poof', x, z, f);
      }
      this.dropLoad();
      const made = this.loadShape(now.what, now.id);
      const o = new Mesh(made.g, this.solid);
      o.castShadow = true;
      const b = this.world.buildings.get(now.id);
      if (b && (now.what === 'house' || now.what === 'gone')) o.rotation.y = buildingYaw(b);
      this.group.add(o);
      this.load = { key, o, height: made.height, own: made.own ? made.g : null };
    }
    const { o, height } = this.load!;
    // Off the ground slowly, then swallowed; or the same backwards.
    const up =
      v.act === 'beam' ? Math.pow(clamp01((k - 0.1) / 0.82), 1.7) : Math.pow(1 - clamp01(k / 0.86), 1.4);
    // (A car goes down on to a roof.)
    const roof = v.act === 'drop' && now.what === 'car' ? this.town?.roof(now.id) : null;
    const from = roof?.y ?? ground;
    const small = 1 - 0.72 * Math.pow(up, 2.2);
    const spin = this.less ? 0.15 : 0.9;
    if (o.userData.yaw === undefined) o.userData.yaw = o.rotation.y;
    o.position.set(x, mix(from, top - height * small * 0.4, up), z);
    o.scale.setScalar(small);
    o.rotation.set(
      0.16 * spin * Math.sin(this.clock * 2.1) * clamp01(up * 6),
      o.userData.yaw + up * 3 * spin,
      0.12 * spin * Math.sin(this.clock * 1.7) * clamp01(up * 6),
    );
    o.visible = up < 0.985;
    if (now.what === 'trees' || now.what === 'civic' || v.act === 'drop') return;
    // Whoever was at home comes up a little way too, waving, and is set down again.
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.6 + this.clock * (this.less ? 0.1 : 0.5);
      const r = 6.8 + i * 0.7;
      const rise = Math.pow(Math.sin(clamp01(k * 1.02 - i * 0.05) * Math.PI), 0.8) * (9 + i * 2.5);
      this.crowd.add(
        x + Math.cos(a) * r,
        ground,
        z + Math.sin(a) * r,
        -a + Math.PI / 2,
        SHIRTS[(now.id + i * 3) % SHIRTS.length]!,
        rise,
        1.5,
        0.35 * Math.sin(this.clock * 6 + i),
      );
    }
  }

  private loadShape(what: string, id: number): { g: BufferGeometry; height: number; own: boolean } {
    const m = what === 'house' || what === 'gone' ? (this.town?.model(id) ?? null) : null;
    if (m) {
      const g = plain(m);
      // A house goes up with a slice of its garden, not the whole of its footings.
      const at = g.getAttribute('position') as BufferAttribute;
      const pos = new Float32Array(at.array);
      for (let i = 1; i < pos.length; i += 3) pos[i] = Math.max(-0.9, pos[i]!);
      g.setAttribute('position', new BufferAttribute(pos, 3));
      return { g, height: m.height, own: true };
    }
    if (what === 'car') return { g: this.shape('car', toyCar), height: 2.3, own: false };
    if (what === 'civic') return { g: this.shape('dish', dish), height: 4, own: false };
    if (what === 'trees') return { g: this.shape('trees', clump), height: 9, own: false };
    return { g: this.shape('shed', shed), height: 3.9, own: false };
  }

  // ---------------------------------------------------------------- the people

  /** Everybody near it comes out to look, and waves: they stand where they are as it goes by, and hop out of its way. */
  private watchers(d: Disaster, f: LifeFrame): void {
    const v = d.visit!;
    if (
      f.distance > WATCHERS.far ||
      v.act === 'arrive' ||
      v.act === 'leave' ||
      v.act === 'rise' ||
      v.act === 'press'
    )
      return;
    const p = sillyAt(v, f.tick);
    const { from, to, every } = WATCHERS;
    const key = `${v.act}:${v.from}`;
    if (key !== this.spotKey) {
      this.spotKey = key;
      this.spots.clear();
    }
    const [ci, cj] = [Math.round(p.x / every), Math.round(p.z / every)];
    const n = Math.ceil(to / every);
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        const [gi, gj] = [ci + i, cj + j];
        const dice = hash2(gi, gj, 41);
        if (dice > 0.2 || this.crowd.count > 56) continue;
        const spot = this.standing(gi, gj);
        if (!spot) continue;
        const [dx, dz] = [spot.x - p.x, spot.z - p.z];
        const away = Math.hypot(dx, dz);
        const show = smooth((to - away) / 8);
        if (show < 0.05) continue;
        // Out of the way in good time.
        const hop = d.kind === 'duck' && away < from ? from - away : 0;
        const [x, z] = [spot.x + (dx / (away || 1)) * hop, spot.z + (dz / (away || 1)) * hop];
        const own = hash2(gi, gj, 7);
        const jump = this.less
          ? 0
          : Math.max(0, Math.sin(this.clock * (5 + own * 2) + own * 9)) * (hop ? 1.6 : 0.45);
        this.crowd.add(
          x,
          hop ? this.ground(x, z) : spot.y,
          z,
          Math.atan2(dz, -dx),
          SHIRTS[Math.floor(own * SHIRTS.length)]!,
          jump,
          1.35 * show,
          0.22 * Math.sin(this.clock * 5 + own * 20) * (this.less ? 0.3 : 1),
        );
      }
  }

  /** Somewhere to stand in one square of the town, or nowhere (a house, water). */
  private standing(gi: number, gj: number): { x: number; y: number; z: number } | null {
    const k = gj * 4096 + gi;
    const had = this.spots.get(k);
    if (had !== undefined) return had;
    const x = (gi + (hash2(gi, gj, 3) - 0.5) * 0.8) * WATCHERS.every;
    const z = (gj + (hash2(gi, gj, 5) - 0.5) * 0.8) * WATCHERS.every;
    const y = this.world.ground.h(x, z);
    const free =
      y > 0.4 && !this.world.bldHash.queryPoint(x, z, 1).length && this.world.civicAt(x, z) === null;
    const spot = free ? { x, y, z } : null;
    this.spots.set(k, spot);
    return spot;
  }

  // ---------------------------------------------------------------- what is left

  private readonly decals = new Map<string, MeshLambertMaterial>();
  private decal(name: string, picture: () => Texture): MeshLambertMaterial {
    let m = this.decals.get(name);
    if (!m) {
      m = new MeshLambertMaterial({
        map: picture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      this.decals.set(name, m);
    }
    return m;
  }

  private layMarks(marks: readonly SillyMark[], f: LifeFrame): void {
    // Laid again when one comes or goes or ground is moved, and every few hours as they fade.
    const key = marks.length
      ? `${marks.length}:${marks[0]!.from}:${marks.at(-1)!.from}:${marks.at(-1)!.k}:${Math.floor(f.tick / 480)}:${this.world.terrainVersion}`
      : '';
    if (key !== this.markKey) {
      this.markKey = key;
      this.oddAt = -1;
      for (const o of [...this.marks.children]) {
        this.marks.remove(o);
        if (o.userData.own) (o as Mesh).geometry.dispose();
      }
      this.circles.length = 0;
      this.odd.length = 0;
      const flat = (k: SillyMark['k'], picture: () => Texture, lift: number) => {
        const list = marks.filter((m) => m.k === k);
        if (!list.length) return;
        const mesh = new Mesh(this.patches(list, f.tick, lift), this.decal(k, picture));
        mesh.receiveShadow = true;
        mesh.userData.own = true;
        mesh.renderOrder = 1;
        mesh.name = `silly-${k}`;
        this.marks.add(mesh);
      };
      flat('puddle', puddlePicture, 0.36);
      flat('foot', footPicture, 0.42);
      for (const m of marks) {
        if (m.k === 'circle') this.layCircle(m);
        const g =
          m.k === 'car'
            ? this.shape('car', toyCar)
            : m.k === 'shed'
              ? this.shape('shed', shed)
              : m.k === 'egg'
                ? this.shape('egg', giantEgg)
                : null;
        if (!g) continue;
        const o = new Mesh(g, m.k === 'egg' ? this.toy : this.solid);
        o.castShadow = o.receiveShadow = true;
        o.rotation.set(0, m.a, m.k === 'car' ? 0.09 : 0);
        if (m.k === 'car') o.scale.setScalar(1.3);
        o.name = `silly-${m.k}`;
        this.marks.add(o);
        this.odd.push({ o, m });
      }
    }
    // (A house may still be waiting for its own design to come: its roof is looked for again now and then.)
    if (key && f.time > this.oddAt) {
      this.oddAt = f.time + 1.5;
      for (const { o, m } of this.odd) {
        const roof = m.k === 'car' ? this.town?.roof(m.b ?? 0) : null;
        if (roof) o.position.set(roof.x, roof.y, roof.z);
        else o.position.set(m.x, this.ground(m.x, m.z), m.z);
      }
    }
    // A crop circle is pressed from the middle out; under snow it is a white one.
    for (const c of this.circles) {
      const k = smooth((f.tick - c.m.from) / SILLY.ufo.press);
      c.mesh.geometry.setDrawRange(0, Math.max(1, Math.ceil(c.rings * k)) * RING * 6);
      const snow = f.look.snow;
      (c.mesh.material as MeshLambertMaterial).color.setRGB(1 + 0.25 * snow, 1 + 0.35 * snow, 1 + 0.8 * snow);
    }
  }

  /** Flat pictures laid on the ground, each its own size and turn, in one mesh. */
  private patches(list: readonly SillyMark[], tick: number, lift: number): BufferGeometry {
    const N = 4;
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (const m of list) {
      const [c, s] = [Math.cos(m.a), Math.sin(m.a)];
      // (The foot's picture is 20 m across for a foot 14 m long.)
      const half = m.k === 'foot' ? 10 : m.r;
      const left = clamp01((m.until - tick) / (m.until - m.from));
      const base = pos.length / 3;
      // (Not down the face of a cliff.)
      const at = (a: number) => this.ground(m.x + Math.cos(a) * half, m.z + Math.sin(a) * half);
      if (Math.abs(at(0) - at(Math.PI)) + Math.abs(at(Math.PI / 2) - at(-Math.PI / 2)) > half * 2) continue;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const [u, v] = [(i / N) * 2 - 1, (j / N) * 2 - 1];
          const [lx, lz] = [u * half, v * half];
          const [x, z] = [m.x + lx * c - lz * s, m.z + lx * s + lz * c];
          pos.push(x, this.ground(x, z) + lift, z);
          uv.push(i / N, 1 - j / N);
          col.push(1, 1, 1, 0.9 * Math.min(1, left * 1.8));
          if (i < N && j < N) {
            const k = base + j * (N + 1) + i;
            idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
          }
        }
    }
    return flatGeometry(pos, uv, col, idx);
  }

  private layCircle(m: SillyMark): void {
    const rings = 14;
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i <= RING; i++) {
        const a = (i / RING) * Math.PI * 2 + m.a;
        const r = (j / rings) * m.r;
        const [x, z] = [m.x + Math.cos(a) * r, m.z + Math.sin(a) * r];
        pos.push(x, this.ground(x, z) + 0.45, z);
        uv.push(0.5 + (Math.cos(a - m.a) * j) / rings / 2, 0.5 - (Math.sin(a - m.a) * j) / rings / 2);
        col.push(1, 1, 1, 1);
        if (j < rings && i < RING) {
          const k = j * (RING + 1) + i;
          idx.push(k, k + 1, k + RING + 1, k + 1, k + RING + 2, k + RING + 1);
        }
      }
    const which = Math.floor(hash2(Math.round(m.x), Math.round(m.z), 9) * 3);
    const mesh = new Mesh(
      flatGeometry(pos, uv, col, idx),
      this.decal(`circle${which}`, () => circlePicture(which)),
    );
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    mesh.userData.own = true;
    mesh.name = 'silly-circle';
    this.marks.add(mesh);
    this.circles.push({ mesh, m, rings });
  }

  /** Bread put out for a duck: a ring of stalls round a heap of loaves. */
  private layBread(list: readonly { x: number; z: number }[], f: LifeFrame): void {
    const key = list.length
      ? `${this.world.terrainVersion}|${list.map((b) => `${b.x},${b.z}`).join('|')}`
      : '';
    if (key !== this.breadKey) {
      const more = list.length > this.spreads;
      this.spreads = list.length;
      this.breadKey = key;
      for (const o of [...this.bread.children]) {
        this.bread.remove(o);
        if (o.userData.own) (o as Mesh).geometry.dispose();
      }
      for (const b of list) {
        const y = this.ground(b.x, b.z) + 0.1;
        const heap = new Mesh(this.shape('loaves', loaves), this.solid);
        heap.position.set(b.x, y, b.z);
        heap.scale.setScalar(1.25);
        const fair = new Merger();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const [x, z] = [b.x + Math.cos(a) * 9.5, b.z + Math.sin(a) * 9.5];
          fair.add(
            stall('food', BRIGHT[i % BRIGHT.length]!),
            { x, y: this.ground(x, z) + 0.05, z },
            -a + Math.PI / 2,
            1.5,
          );
        }
        const g = fair.build();
        const stalls = new Mesh(g, this.solid);
        stalls.userData.own = true;
        for (const o of [heap, stalls]) {
          o.castShadow = o.receiveShadow = true;
          this.bread.add(o);
        }
      }
      if (more && list.length) this.say('poof', list.at(-1)!.x, list.at(-1)!.z, f);
    }
  }
}

/** Points round a crop circle. */
const RING = 56;
const DUST = ['#c9b79a', '#b7a486', '#d9cbb0'].map((c) => new Color(c));

function flatGeometry(pos: number[], uv: number[], col: number[], idx: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  const up = new Float32Array(pos.length);
  for (let i = 1; i < up.length; i += 3) up[i] = 1;
  g.setAttribute('normal', new BufferAttribute(up, 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 4));
  g.setIndex(idx);
  return g;
}

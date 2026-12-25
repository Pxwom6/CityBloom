/**
 * The building in the builder: on its plot by the road, in toy light, with a ghost of a neighbour either side for
 * scale. Drawn with the game's own building material, and only when something changed. The whole building is one
 * mesh written afresh from its pieces' kept triangles (a millisecond or so), and the piece in hand another, so
 * an edit costs next to nothing; the tray's pictures are drawn by the same renderer. All of it is given back by
 * `dispose` when the builder closes.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type Material,
} from 'three';
import { boxOf, shapeOf, toWorld, type Box, type Ray, type Shape } from '../builder/shapes';
import { comeRound } from '../builder/comeRound';
import { colourIn, type Paint } from '../builder/paint';
import { COLOURS } from '../models/kit/colours';
import type { Recipe, Use } from '../models/kit/recipe';
import { ROLES, ROLE_INDEX, type Role } from '../models/roles';
import type { Turn } from '../models/baked';
import { turnList } from '../models/turns';
import { makeDepthMaterial, makeMaterial, type BuildingUniforms } from './buildings';
import { dress, dressing, dressTurn, putOn, type Dressing } from './modelMerge';
import { PAL } from './palette';
import type { TerrainUniforms } from './terrain';
import { TURN_GLSL, TURNED_GLSL, TurnTable } from './turning';
import type { WeatherUniforms } from './weather';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the camera stands: round the building, up from the ground, how far off, and what it looks at. */
export interface Pose {
  yaw: number;
  tilt: number;
  far: number;
  x: number;
  y: number;
  z: number;
}

/** How the building is shown besides its pieces. */
export interface Showing {
  /** Pieces drawn as the ones in hand: outlined. */
  hand?: ReadonlySet<number>;
  /** Being carried: a little see-through, and lifted off its shadow. */
  carried?: boolean;
  /** Over the plot's room: the outline turns red. */
  over?: boolean;
  /** Just put down: it settles with a small bounce. */
  pop?: boolean;
}

/** Wheels and sails: pictures a second, and for how long after the last touch (ms). */
const TURN_FPS = 24;
const TURNS_FOR = 30_000;

/** A plain material that turns what turns. */
function turnToo(m: Material, table: TurnTable): void {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, table.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 face;\nattribute vec4 paint;\nattribute vec2 pane;\n${TURN_GLSL}`,
      )
      .replace('#include <begin_vertex>', `${TURNED_GLSL}\nvec3 transformed = turnedAt;`);
  };
  m.customProgramCacheKey = () => 'turns-too';
}

const FOV = 28;
const TILT = { least: 0.06, most: 1.45 };
const LIT: ReadonlySet<Role> = new Set(['glass', 'shop_glass', 'light']);

interface Points {
  pos: Float32Array;
  nrm: Float32Array;
  role: Uint8Array;
  lit: Float32Array;
  /** What turns, and which of it each point goes round with (0: none), where anything does. */
  turns: Turn[];
  turn: Uint8Array;
  n: number;
}

const points = new WeakMap<Shape, Points>();

/** A shape's triangles with their normals, ready to be set down anywhere. */
function pointsOf(s: Shape): Points {
  let p = points.get(s);
  if (p) return p;
  const parts = s.parts.filter((q) => q.name !== 'tree_spot');
  const n = parts.reduce((k, q) => k + q.tris.length / 3, 0);
  p = {
    pos: new Float32Array(n * 3),
    nrm: new Float32Array(n * 3),
    role: new Uint8Array(n),
    lit: new Float32Array(n),
    turns: [],
    turn: new Uint8Array(n),
    n,
  };
  const turnNumber = turnList(p.turns);
  let at = 0;
  parts.forEach((q, k) => {
    const t = q.tris;
    const role = ROLE_INDEX.get(q.role) ?? 0;
    // (Which window of the piece it is: some are lit at night and some aren't.)
    const lit = LIT.has(q.role) ? 1 + ((k + (q.unit ?? 0) * 7) % 64) : 0;
    p!.pos.set(t, at * 3);
    p!.turn.fill(turnNumber(q.turn), at, at + t.length / 3);
    for (let i = 0; i < t.length; i += 9) {
      const ux = t[i + 3]! - t[i]!;
      const uy = t[i + 4]! - t[i + 1]!;
      const uz = t[i + 5]! - t[i + 2]!;
      const vx = t[i + 6]! - t[i]!;
      const vy = t[i + 7]! - t[i + 1]!;
      const vz = t[i + 8]! - t[i + 2]!;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      for (let c = 0; c < 3; c++, at++) {
        p!.nrm.set([nx / l, ny / l, nz / l], at * 3);
        p!.role[at] = role;
        p!.lit[at] = lit;
      }
    }
  });
  points.set(s, p);
  return p;
}

/** Some pieces as one mesh, its arrays kept and grown as they need to be. */
class Layer {
  readonly geometry = new BufferGeometry();
  private room = 0;
  private pos!: Float32Array;
  private worn!: Dressing;
  private sent: BufferAttribute[] = [];
  count = 0;

  private grow(n: number): void {
    if (n <= this.room) return;
    this.room = Math.ceil(n * 1.4) + 300;
    this.geometry.dispose();
    this.pos = new Float32Array(this.room * 3);
    this.worn = dressing(this.room);
    const pos = new BufferAttribute(this.pos, 3);
    this.geometry.setAttribute('position', pos);
    this.sent = [pos, ...putOn(this.geometry, this.worn)];
    for (const a of this.sent) a.setUsage(DynamicDrawUsage);
  }

  /**
   * Write these pieces, where they stand and in their paint. `shade`: darker near the ground, as in the city. `table`:
   * for what turns on them (without, they are still).
   */
  write(uses: readonly Use[], paint: Paint | undefined, shade: boolean, table?: TurnTable): void {
    const list = uses.map((u) => [u, pointsOf(shapeOf(u))] as const);
    const n = list.reduce((s, [, p]) => s + p.n, 0);
    this.grow(n);
    const rgbOf = (r: Role, own?: Paint) => {
      const c = new Color(COLOURS[own?.[r] ?? colourIn(paint, r)]);
      return [c.r, c.g, c.b];
    };
    const pots = ROLES.map((r) => rgbOf(r));
    const { pos, worn } = this;
    let at = 0;
    for (const [u, p] of list) {
      const a = ((u.turn ?? 0) * Math.PI) / 4;
      const [c, s, f] = [Math.cos(a), Math.sin(a), u.flip ? -1 : 1];
      const [px, py, pz] = u.at;
      const colours = u.paint ? ROLES.map((r, k) => (u.paint![r] ? rgbOf(r, u.paint) : pots[k]!)) : pots;
      const place = Math.round(px * 20) * 73 + Math.round(py * 20) * 179 + Math.round(pz * 20) * 283;
      const row0 = table?.take(
        p.turns,
        { x: px, y: py, z: pz, yaw: a, flip: f < 0, seed: place },
        { power: true, wind: true },
      );
      for (let i = 0; i < p.n; i++) {
        // (Mirrored, each triangle is walked the other way round, to keep facing out.)
        const from = f < 0 ? i - (i % 3) + (2 - (i % 3)) : i;
        const [x, y, z] = [p.pos[from * 3]! * f, p.pos[from * 3 + 1]!, p.pos[from * 3 + 2]!];
        const [nx, ny, nz] = [p.nrm[from * 3]! * f, p.nrm[from * 3 + 1]!, p.nrm[from * 3 + 2]!];
        const k = at * 3;
        pos[k] = x * c + z * s + px;
        pos[k + 1] = y + py;
        pos[k + 2] = -x * s + z * c + pz;
        const rgb = colours[p.role[from]!]!;
        const ao = shade ? 0.78 + 0.22 * Math.min(1, Math.max(0, (y + py) / 3)) : 1;
        const lit = p.lit[from]!;
        const glow = lit && Math.imul(place + lit * 97, 2654435761) >>> 0 > 1.2e9 ? 1 : 0;
        const [ax, az] = [nx * c + nz * s, -nx * s + nz * c];
        dress(worn, at, ax, ny, az, rgb[0]! * ao, rgb[1]! * ao, rgb[2]! * ao, glow);
        dressTurn(worn, at, row0 && p.turn[from] ? row0 + p.turn[from]! - 1 : 0);
        at++;
      }
    }
    this.count = n;
    this.geometry.setDrawRange(0, n);
    // (Nothing in it yet: there is nothing to send.)
    if (!this.room) return;
    for (const a of this.sent) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.room = 0;
  }
}

/** The outline round what is in hand, from a picture of where it is. */
const OUTLINE = /* glsl */ `
uniform sampler2D uMask;
uniform vec2 uStep;
uniform vec3 uInner;
uniform vec3 uOuter;
varying vec2 vUv;
void main() {
  float here = texture2D(uMask, vUv).a;
  if (here > 0.5) discard;
  float near = 0.0;
  float wide = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = 6.2831853 * float(i) / 12.0;
    vec2 d = vec2(cos(a), sin(a)) * uStep;
    near = max(near, texture2D(uMask, vUv + d * 0.45).a);
    wide = max(wide, texture2D(uMask, vUv + d).a);
  }
  if (wide < 0.5) discard;
  gl_FragColor = vec4(near > 0.5 ? uInner : uOuter, 1.0);
  #include <colorspace_fragment>
}`;

const paintedGeometry = (g: BufferGeometry, hex: Color | number): BufferGeometry => {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.computeVertexNormals();
  const n = flat.getAttribute('position').count;
  const c = new Color(hex);
  const nrm = flat.getAttribute('normal');
  const d = dressing(n);
  for (let i = 0; i < n; i++) dress(d, i, nrm.getX(i), nrm.getY(i), nrm.getZ(i), c.r, c.g, c.b, 0);
  putOn(flat, d);
  return flat;
};

/** The two trees the game plants, one in four a conifer. */
function treeParts(conifer: boolean): BufferGeometry[] {
  return conifer
    ? [
        paintedGeometry(new CylinderGeometry(0.25, 0.35, 1.6, 5).translate(0, 0.8, 0), PAL.trunk),
        paintedGeometry(new ConeGeometry(1.9, 3.6, 7).translate(0, 3, 0), PAL.conifer),
        paintedGeometry(new ConeGeometry(1.3, 2.8, 7).translate(0, 4.8, 0), PAL.conifer),
      ]
    : [
        paintedGeometry(new CylinderGeometry(0.22, 0.32, 2.2, 5).translate(0, 1.1, 0), PAL.trunk),
        paintedGeometry(new IcosahedronGeometry(1.9, 0).scale(1, 0.9, 1).translate(0, 3.4, 0), PAL.broadleaf),
        paintedGeometry(new IcosahedronGeometry(1.1, 0).translate(0.7, 4.3, 0.3), PAL.broadleafAlt),
      ];
}

/** A ring of ground that fades out, so the plot stands in the open and not on the edge of a world. */
function fadingGround(): Mesh {
  const g = new CircleGeometry(1, 64, 0, Math.PI * 2);
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColour: { value: new Color(0x9fcb7d) }, uSide: { value: new Color(0x9fcb7d) } },
    vertexShader:
      'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColour; varying vec2 vP;
void main() { float a = 1.0 - smoothstep(0.45, 1.0, length(vP)); gl_FragColor = vec4(uColour, a);
#include <colorspace_fragment>
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -10;
  return mesh;
}

/** Sizes of the tray's pictures: drawn this many times bigger than shown, then scaled by the browser. */
export interface TilePicture {
  use: Use;
  into: HTMLCanvasElement;
}

export class BuilderView {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 900);
  private sun = new DirectionalLight(0xfff1d6, 2.6);
  private sky = new HemisphereLight(0xe8f3ff, 0xb3ab8a, 1.55);
  private still = new Layer();
  private hand = new Layer();
  private stillMesh: Mesh;
  private handMesh: Mesh;
  private trees = new Group();
  private treeGeometry: BufferGeometry[][] = [treeParts(false), treeParts(true)];
  private around = new Group();
  private sides: { mesh: Group; side: number }[] = [];
  private neighbour = new MeshLambertMaterial({
    color: 0xf3ead9,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  private ground = fadingGround();
  private uniforms: BuildingUniforms = {
    uNight: { value: 0 },
    uWindow: { value: new Color(0.62, 0.42, 0.17) },
    uLod: { value: new Vector4(1e6, 1e6 + 1, 1e6 + 2, 1e6 + 3) },
    uLodEye: { value: new Vector3() },
  };
  private weather: WeatherUniforms = {
    uSnow: { value: 0 },
    uWet: { value: 0 },
    uSeason: { value: new Vector4(0, 1, 0, 0) },
    uRoadSnow: { value: new DataTexture(new Uint8Array(4), 1, 1) },
    uGrade: { value: new Vector2() },
  };
  private overlay = new DataTexture(new Uint8Array(4), 1, 1);
  private material: Material;
  /** Wheels, sails and hands turn here too. */
  private turns = new TurnTable();
  private turnedAt = 0;
  private touchedAt = 0;
  private nextTurn = 0;
  private shadow: Material;
  /** Where the piece in hand is, for its outline. */
  private mask = new WebGLRenderTarget(4, 4);
  private maskMaterial = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  private maskScene = new Scene();
  private maskHand: Mesh;
  private outline: ShaderMaterial;
  private outlineScene = new Scene();
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // The tray's pictures have a scene, a light and a layer of their own.
  private tileScene = new Scene();
  private tileCamera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private tileLayer = new Layer();
  private tileMesh: Mesh;
  private tileTrees = new Group();

  private width = 2;
  private height = 2;
  private free: Rect = { x: 0, y: 0, w: 2, h: 2 };
  private pose: Pose = { yaw: 0.5, tilt: 0.42, far: 50, x: 0, y: 3, z: 0 };
  private goal: Pose | null = null;
  private recipe: Pick<Recipe, 'w' | 'd'> = { w: 16, d: 16 };
  private showing: Showing = {};
  private popAt = -1;
  private raf = 0;
  private last = 0;
  private spin = 0;
  private gone = false;
  /** Told after each picture (the bar over the piece in hand follows it). */
  onDraw: (() => void) | null = null;
  /** Told when a phone that took the graphics away (asleep, or short of memory) has given them back. */
  onBack: (() => void) | null = null;
  /** No glides, no bounces. */
  calm = false;
  /** Pictures drawn, and what the last one cost (ms). */
  readonly stats = { frames: 0, writeMs: 0, drawMs: 0, calls: 0, tris: 0 };

  constructor(
    readonly canvas: HTMLCanvasElement,
    opts: { pixelRatio: number; shadows: boolean },
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    // (After the renderer's own listener, which has its things ready again by then. Nothing is drawn unless something
    // changes, so without this the building stayed gone till it was touched.)
    canvas.addEventListener('webglcontextrestored', () => {
      if (this.gone) return;
      this.renderer.shadowMap.needsUpdate = true;
      this.redraw();
      this.onBack?.();
    });
    this.renderer.setPixelRatio(opts.pixelRatio);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.renderer.shadowMap.enabled = opts.shadows;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    const terrain = {
      uOverlay: { value: this.overlay },
      uOverlayOn: { value: 0 },
      uMapSize: { value: 1 },
    } as unknown as TerrainUniforms;
    this.material = makeMaterial(this.uniforms, terrain, false, this.weather, 0, false, this.turns.uniforms);
    this.shadow = makeDepthMaterial(this.uniforms, 0, this.turns.uniforms);
    turnToo(this.maskMaterial, this.turns);
    this.stillMesh = new Mesh(this.still.geometry, this.material);
    this.handMesh = new Mesh(this.hand.geometry, this.material);
    for (const m of [this.stillMesh, this.handMesh]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.customDepthMaterial = this.shadow;
    }
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.intensity = 0.62;
    this.sun.shadow.radius = 3;
    this.scene.add(
      this.sun,
      this.sun.target,
      this.sky,
      this.ground,
      this.around,
      this.stillMesh,
      this.handMesh,
      this.trees,
    );
    this.maskHand = new Mesh(this.hand.geometry, this.maskMaterial);
    this.maskHand.frustumCulled = false;
    this.maskScene.add(this.maskHand);
    this.outline = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uMask: { value: this.mask.texture },
        uStep: { value: new Vector2() },
        uInner: { value: new Color(0xffffff) },
        uOuter: { value: new Color(0x2f7fe0) },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: OUTLINE,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.outline);
    quad.frustumCulled = false;
    this.outlineScene.add(quad);

    const lamp = new DirectionalLight(0xfff3dc, 2.5);
    lamp.position.set(-0.35, 1, -0.75);
    this.tileMesh = new Mesh(this.tileLayer.geometry, this.material);
    this.tileMesh.frustumCulled = false;
    this.tileScene.add(lamp, new HemisphereLight(0xeaf4ff, 0xb9b094, 1.7), this.tileMesh, this.tileTrees);
  }

  /** The phone has taken the graphics away: nothing can be drawn, and no picture taken, till they are back. */
  get lost(): boolean {
    return this.renderer.getContext().isContextLost();
  }

  // ---- what is shown

  /** The building as it is now. */
  show(r: Recipe, how: Showing = {}): void {
    const t0 = performance.now();
    if (r.w !== this.recipe.w || r.d !== this.recipe.d || !this.around.children.length) {
      this.recipe = { w: r.w, d: r.d };
      this.lay();
    }
    this.showing = how;
    const inHand = (i: number) => !!how.hand?.has(i);
    this.turns.clear();
    this.still.write(
      r.pieces.filter((_, i) => !inHand(i)),
      r.paint,
      true,
      this.turns,
    );
    this.hand.write(
      r.pieces.filter((_, i) => inHand(i)),
      r.paint,
      true,
      this.turns,
    );
    this.handMesh.visible = this.hand.count > 0;
    this.plant(r.pieces, this.trees);
    if (how.pop && !this.calm) this.popAt = performance.now();
    this.light(r.pieces);
    this.renderer.shadowMap.needsUpdate = true;
    this.stats.writeMs = performance.now() - t0;
    this.redraw();
  }

  /** Trees where the building has places for them. */
  private plant(uses: readonly Use[], into: Group, one = false): void {
    let n = 0;
    for (const u of uses) {
      if (u.p !== 'tree_spot') continue;
      const [across, apart] = u.row ?? [1, 0];
      for (let k = 0; k < across; k++) {
        const [x, y, z] = toWorld(u, (k - (across - 1) / 2) * apart, 0, 0);
        const seed = Math.abs(Math.round(x * 13 + z * 29));
        const kind = !one && seed % 4 === 0 ? 1 : 0;
        let tree = into.children[n] as Group | undefined;
        if (!tree) {
          tree = new Group();
          into.add(tree);
        }
        if (tree.userData.kind !== kind) {
          tree.clear();
          for (const g of this.treeGeometry[kind]!) {
            const m = new Mesh(g, this.material);
            m.castShadow = true;
            m.receiveShadow = !one;
            tree.add(m);
          }
          tree.userData.kind = kind;
        }
        const size = 0.78 + (seed % 5) * 0.03;
        tree.position.set(x, y, z);
        tree.scale.setScalar(size);
        tree.rotation.y = seed % 6;
        tree.visible = true;
        n++;
      }
    }
    for (let k = n; k < into.children.length; k++) into.children[k]!.visible = false;
  }

  /** The road in front, the plot's edge, and a neighbour each side. */
  private lay(): void {
    const { w, d } = this.recipe;
    for (const m of this.around.children) (m as Mesh).geometry?.dispose();
    this.drop(this.around);
    const box = (x: number, y: number, z: number, bw: number, bh: number, bd: number, hex: number) => {
      const m = new Mesh(new BoxGeometry(bw, bh, bd), new MeshLambertMaterial({ color: hex }));
      m.position.set(x, y - bh / 2, z);
      m.receiveShadow = true;
      this.around.add(m);
      return m;
    };
    const wide = w + 90;
    const front = -d / 2;
    box(0, 0.0, 0, w + 0.5, 0.35, d + 0.5, 0xe8e0cf);
    box(0, 0.015, front - 0.25 - 1.5, wide, 0.3, 3, 0xddd6c6);
    box(0, -0.06, front - 3.25 - 3.5, wide, 0.3, 7, 0x737a83);
    box(0, 0.015, front - 10.25 - 1.5, wide, 0.3, 3, 0xddd6c6);
    for (let x = -Math.floor(wide / 2 / 5) * 5; x < wide / 2; x += 5)
      box(x, -0.04, front - 6.75, 2.2, 0.02, 0.22, 0xf6f1de);
    // The neighbours: plain shapes about a house's size.
    this.sides = [];
    for (const side of [-1, 1]) {
      const g = new Group();
      const [nw, nh, nd] = side < 0 ? [8, 6.5, 8] : [9, 9.5, 8.5];
      const add = (geo: BufferGeometry, x: number, y: number, z: number) => {
        const m = new Mesh(geo, this.neighbour);
        m.position.set(x, y, z);
        g.add(m);
      };
      add(new BoxGeometry(nw, nh, nd), 0, nh / 2, 0);
      if (side < 0) add(new ConeGeometry(nw * 0.72, 3, 4).rotateY(Math.PI / 4), 0, nh + 1.5, 0);
      else add(new BoxGeometry(nw + 0.5, 0.6, nd + 0.5), 0, nh + 0.3, 0);
      g.position.set(side * (w / 2 + 4 + nw / 2), 0, front + 2 + nd / 2);
      this.around.add(g);
      this.sides.push({ mesh: g, side });
    }
    this.ground.scale.setScalar(Math.max(60, Math.max(w, d) * 2.6));
    this.ground.position.y = -0.1;
  }

  private light(uses: readonly Use[]): void {
    const { w, d } = this.recipe;
    let top = 6;
    for (const u of uses) top = Math.max(top, boxOf(u).y1);
    const r = Math.hypot(w, d) / 2 + 3;
    const reach = Math.hypot(r, top * 0.62);
    const dir = new Vector3(-0.55, 0.95, -0.62).normalize();
    this.sun.target.position.set(0, top / 2, 0);
    this.sun.position.copy(this.sun.target.position).addScaledVector(dir, reach * 2.4);
    this.sun.target.updateMatrixWorld();
    const c = this.sun.shadow.camera;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-reach, reach, reach, -reach, 1, reach * 5];
    c.updateProjectionMatrix();
  }

  /** Night, with the windows lit, or day. */
  setNight(on: boolean): void {
    this.uniforms.uNight.value = on ? 1 : 0;
    this.sun.color.set(on ? 0x8fa8e8 : 0xfff1d6);
    this.sun.intensity = on ? 0.75 : 2.6;
    this.sky.color.set(on ? 0x7f93c9 : 0xe8f3ff);
    this.sky.groundColor.set(on ? 0x4a4e6b : 0xb3ab8a);
    this.sky.intensity = on ? 0.85 : 1.55;
    const u = (this.ground.material as ShaderMaterial).uniforms;
    (u.uColour!.value as Color).set(on ? 0x55708a : 0x9fcb7d);
    this.redraw();
  }

  // ---- the camera

  resize(width: number, height: number, free: Rect): void {
    const same = width === this.width && height === this.height;
    this.width = Math.max(2, width);
    this.height = Math.max(2, height);
    this.free = free;
    if (!same) {
      this.renderer.setSize(this.width, this.height, false);
      const pr = this.renderer.getPixelRatio();
      const k = Math.min(1, 1.5 / pr);
      this.mask.setSize(Math.round(this.width * pr * k), Math.round(this.height * pr * k));
    }
    this.aim();
    this.draw();
  }

  /** The camera where its pose says, the plot in the middle of the part of the screen nothing covers. */
  private aim(): void {
    const p = this.pose;
    const c = this.camera;
    c.aspect = this.width / this.height;
    // The angle is that of the free part, whatever is covered.
    const k = Math.min(1, (this.free.w / this.free.h) * 1.05);
    c.fov =
      (2 * Math.atan((Math.tan((FOV * Math.PI) / 360) / k) * (this.height / this.free.h)) * 180) / Math.PI;
    const cos = Math.cos(p.tilt);
    c.position.set(
      p.x - Math.sin(p.yaw) * cos * p.far,
      p.y + Math.sin(p.tilt) * p.far,
      p.z - Math.cos(p.yaw) * cos * p.far,
    );
    c.lookAt(p.x, p.y, p.z);
    c.near = Math.max(0.5, p.far - 120);
    c.far = p.far + 260;
    const dx = this.free.x + this.free.w / 2 - this.width / 2;
    const dy = this.free.y + this.free.h / 2 - this.height / 2;
    c.setViewOffset(this.width, this.height, -dx, -dy, this.width, this.height);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  /** From the building towards the player, on the ground. */
  eye(): [number, number] {
    return [-Math.sin(this.pose.yaw), -Math.cos(this.pose.yaw)];
  }
  getPose(): Pose {
    return { ...this.pose };
  }
  setPose(p: Partial<Pose>): void {
    this.goal = null;
    this.spin = 0;
    Object.assign(this.pose, p);
    this.keep();
    this.aim();
    this.redraw();
  }

  /** Metres a CSS pixel is worth where the camera looks. */
  metres(): number {
    const c = this.camera;
    return (2 * Math.tan((c.fov * Math.PI) / 360) * this.pose.far) / this.height;
  }

  /** One finger: round the building, and higher or lower. */
  orbit(dx: number, dy: number): void {
    this.goal = null;
    this.pose.yaw += dx * 0.0065;
    this.pose.tilt += dy * 0.005;
    this.keep();
    this.aim();
    this.redraw();
  }
  /** A flick goes on a little by itself. */
  glide(vx: number): void {
    if (this.calm || Math.abs(vx) < 0.15) return;
    this.spin = Math.max(-1.2, Math.min(1.2, vx)) * 3.2;
    this.redraw();
  }
  stop(): void {
    this.spin = 0;
    this.goal = null;
  }
  /** Two fingers apart or together, or the wheel: `k` times as near. */
  zoom(k: number): void {
    this.goal = null;
    this.pose.far /= k;
    this.keep();
    this.aim();
    this.redraw();
  }
  /** Two fingers along: the view slides, over the ground or up the building. */
  slide(dx: number, dy: number): void {
    this.goal = null;
    this.slideBy(dx, dy);
    this.keep();
    this.aim();
    this.redraw();
  }

  /** The view's middle moved over the ground and up, so that what is seen goes this far (px). */
  private slideBy(dx: number, dy: number): void {
    const p = this.pose;
    const m = this.metres();
    const on = dy * m * Math.sin(p.tilt);
    p.x += Math.cos(p.yaw) * dx * m + Math.sin(p.yaw) * on;
    p.z += -Math.sin(p.yaw) * dx * m + Math.cos(p.yaw) * on;
    p.y += dy * m * Math.cos(p.tilt);
  }

  private keep(): void {
    const p = this.pose;
    const { w, d } = this.recipe;
    p.tilt = Math.min(TILT.most, Math.max(TILT.least, p.tilt));
    p.far = Math.min(420, Math.max(9, p.far));
    p.x = Math.min(w / 2 + 2, Math.max(-w / 2 - 2, p.x));
    p.z = Math.min(d / 2 + 2, Math.max(-d / 2 - 4, p.z));
    p.y = Math.min(130, Math.max(0, p.y));
  }

  /** The pose that shows this box whole, from where the camera stands now. */
  fitting(b: Box, from: Partial<Pose> = {}): Pose {
    const { w, d } = this.recipe;
    const [hw, hd] = [w / 2 + 0.3, d / 2 + 0.3];
    // The plot's corners, and those of what stands on it.
    const points: [number, number, number][] = [
      [-hw, 0, -hd],
      [hw, 0, -hd],
      [-hw, 0, hd],
      [hw, 0, hd],
    ];
    for (let i = 0; i < 4; i++) points.push([i & 1 ? b.x1 : b.x0, b.y1, i & 2 ? b.z1 : b.z0]);
    const was = this.pose;
    const p: Pose = { ...was, ...from, x: 0, y: Math.max(1, b.y1 / 2), z: 0 };
    this.pose = p;
    p.far = 100;
    const { free } = this;
    for (let n = 0; n < 6; n++) {
      this.aim();
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const [x, y, z] of points) {
        const [sx, sy] = this.toScreen(x, y, z);
        [x0, x1, y0, y1] = [Math.min(x0, sx), Math.max(x1, sx), Math.min(y0, sy), Math.max(y1, sy)];
      }
      // In the middle of the free part, then near enough to fill it.
      this.slideBy(free.x + free.w / 2 - (x0 + x1) / 2, free.y + free.h / 2 - (y0 + y1) / 2);
      p.far = Math.max(9, p.far * Math.max((x1 - x0) / (free.w * 0.94), (y1 - y0) / (free.h * 0.92)));
    }
    this.pose = was;
    this.aim();
    return p;
  }

  /** The room what stands on the plot takes. */
  private standing(uses: readonly Use[]): Box {
    const b: Box = { x0: 0, x1: 0, y0: 0, y1: 2.5, z0: 0, z1: 0 };
    for (const u of uses) {
      const x = boxOf(u);
      if (x.y1 < 0.5) continue;
      b.x0 = Math.min(b.x0, x.x0);
      b.x1 = Math.max(b.x1, x.x1);
      b.y1 = Math.max(b.y1, x.y1);
      b.z0 = Math.min(b.z0, x.z0);
      b.z1 = Math.max(b.z1, x.z1);
    }
    return b;
  }

  /** The whole building and its plot in view. */
  frame(uses: readonly Use[], from: Partial<Pose> = {}, now = false): void {
    this.go(this.fitting(this.standing(uses), from), now);
  }
  /** Further off only if the top of the building has grown out of view. */
  keepInView(uses: readonly Use[]): void {
    const b = this.standing(uses);
    // (On its way somewhere, it is judged from there: floors put on one after another grew out of view meanwhile.)
    const { goal, pose } = this;
    if (goal) this.pose = goal;
    this.aim();
    const y = Math.min(
      ...[0, 1, 2, 3].map((i) => this.toScreen(i & 1 ? b.x1 : b.x0, b.y1, i & 2 ? b.z1 : b.z0)[1]),
    );
    this.pose = pose;
    this.aim();
    if (y > this.free.y - 4) return;
    this.go(this.fitting(b, goal ? { yaw: goal.yaw, tilt: goal.tilt } : {}));
  }
  /** Round to a wall that looks `turn`, if it can't be seen from here. */
  seeWall(turn: number): void {
    const from = this.goal ?? this.pose;
    const yaw = comeRound(from.yaw, turn);
    if (yaw !== null) this.go({ ...from, yaw });
  }
  private go(p: Pose, now = false): void {
    this.spin = 0;
    // The short way round.
    p.yaw = this.pose.yaw + Math.atan2(Math.sin(p.yaw - this.pose.yaw), Math.cos(p.yaw - this.pose.yaw));
    if (now || this.calm) {
      this.pose = p;
      this.goal = null;
      this.keep();
      this.aim();
    } else this.goal = p;
    this.redraw();
  }

  /** A quarter turn of the view, for the buttons and the arrow keys. */
  quarter(by: number): void {
    this.go({ ...(this.goal ?? this.pose), yaw: (this.goal ?? this.pose).yaw + by });
  }

  // ---- between the screen and the building

  private at = new Vector3();
  toScreen(x: number, y: number, z: number): [number, number] {
    const v = this.at.set(x, y, z).project(this.camera);
    return [((v.x + 1) / 2) * this.width, ((1 - v.y) / 2) * this.height];
  }
  ray(x: number, y: number): Ray {
    const c = this.camera;
    const v = this.at.set((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(c);
    const from = c.position;
    return { from: [from.x, from.y, from.z], dir: [v.x - from.x, v.y - from.y, v.z - from.z] };
  }
  /** The part of the screen a box covers. */
  rectOf(b: Box): Rect {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      const [x, y] = this.toScreen(i & 1 ? b.x1 : b.x0, i & 2 ? b.y1 : b.y0, i & 4 ? b.z1 : b.z0);
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  // ---- drawing

  redraw(): void {
    this.touchedAt = performance.now();
    this.next();
  }

  private next(): void {
    if (this.raf || this.gone) return;
    this.raf = requestAnimationFrame((t) => {
      this.raf = 0;
      this.step(t);
      this.draw();
    });
  }

  private step(t: number): void {
    const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016);
    this.last = t;
    let more = false;
    if (this.turns.busy) this.turnOn(t);
    if (this.goal) {
      const k = 1 - Math.exp(-dt * 9);
      let off = 0;
      for (const key of ['yaw', 'tilt', 'far', 'x', 'y', 'z'] as const) {
        const d = this.goal[key] - this.pose[key];
        this.pose[key] += d * k;
        off += Math.abs(d) * (key === 'yaw' || key === 'tilt' ? 20 : 1);
      }
      if (off < 0.05) {
        this.pose = this.goal;
        this.goal = null;
      } else more = true;
      this.keep();
      this.aim();
    }
    if (Math.abs(this.spin) > 0.02) {
      this.pose.yaw += this.spin * dt;
      this.spin *= Math.exp(-dt * 4.2);
      this.aim();
      more = true;
    }
    if (this.popAt >= 0) {
      const s = (performance.now() - this.popAt) / 240;
      if (s >= 1) this.popAt = -1;
      else more = true;
    }
    if (more) this.redraw();
    else {
      this.last = 0;
      this.turnAgain();
    }
  }

  /** Wheels and sails go on; the shadows of them too. */
  private turnOn(t: number): void {
    this.turns.play(Math.min(0.1, Math.max(0, (t - this.turnedAt) / 1000)), this.calm);
    this.turnedAt = t;
    if (!this.calm) this.renderer.shadowMap.needsUpdate = true;
  }

  /**
   * Another picture before long, for what turns: at a film's pace, and only for a while after the player last did
   * something, so a builder left open doesn't keep a phone busy.
   */
  private turnAgain(): void {
    if (!this.turns.busy || this.calm || performance.now() - this.touchedAt > TURNS_FOR) return;
    clearTimeout(this.nextTurn);
    this.nextTurn = window.setTimeout(() => this.next(), 1000 / TURN_FPS - 8);
  }

  /** The bounce of a piece just put down: up a little, then on its place. */
  private settle(): void {
    const s = this.popAt < 0 ? 1 : Math.min(1, (performance.now() - this.popAt) / 240);
    const lift = this.showing.carried ? 0.06 : s >= 1 ? 0 : 0.55 * (1 - s) * (1 - s) * Math.cos(s * 4.2);
    this.handMesh.position.y = Math.max(0, lift);
    this.maskHand.position.y = this.handMesh.position.y;
    this.handMesh.updateMatrixWorld();
    this.maskHand.updateMatrixWorld();
  }

  draw(): void {
    if (this.gone) return;
    const t0 = performance.now();
    const r = this.renderer;
    this.settle();
    const [ex] = this.eye();
    for (const s of this.sides) s.mesh.visible = ex * s.side < 0.5;
    r.setViewport(0, 0, this.width, this.height);
    r.setScissorTest(false);
    r.clear();
    r.render(this.scene, this.camera);
    this.stats.calls = r.info.render.calls;
    this.stats.tris = r.info.render.triangles;
    if (this.hand.count) {
      r.setRenderTarget(this.mask);
      r.clear();
      r.render(this.maskScene, this.camera);
      r.setRenderTarget(null);
      const u = this.outline.uniforms;
      const px = this.showing.carried ? 3.2 : 4.2;
      (u.uStep!.value as Vector2).set(px / this.width, px / this.height);
      (u.uOuter!.value as Color).set(this.showing.over ? 0xe0392f : 0x2f7fe0);
      r.render(this.outlineScene, this.flat);
    }
    this.stats.frames++;
    this.stats.drawMs = performance.now() - t0;
    this.onDraw?.();
  }

  // ---- pictures

  /** The tray's pictures, drawn on this canvas a sheet at a time and copied out before anyone sees. */
  tiles(list: readonly TilePicture[], paint: Paint | undefined, px: number): void {
    if (this.gone || this.lost || !list.length) return;
    const r = this.renderer;
    const pr = r.getPixelRatio();
    const across = Math.max(1, Math.floor(this.width / px));
    const down = Math.max(1, Math.floor(this.height / px));
    for (let from = 0; from < list.length; from += across * down) {
      const sheet = list.slice(from, from + across * down);
      r.setScissorTest(false);
      r.clear();
      r.setScissorTest(true);
      sheet.forEach((t, k) => {
        const [x, y] = [(k % across) * px, Math.floor(k / across) * px];
        r.setViewport(x, this.height - y - px, px, px);
        r.setScissor(x, this.height - y - px, px, px);
        this.oneTile(t.use, paint);
      });
      sheet.forEach((t, k) => {
        const [x, y] = [(k % across) * px, Math.floor(k / across) * px];
        const size = Math.round(px * pr);
        if (t.into.width !== size) t.into.width = t.into.height = size;
        const ctx = t.into.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(r.domElement, Math.round(x * pr), Math.round(y * pr), size, size, 0, 0, size, size);
      });
    }
    r.setScissorTest(false);
    this.draw();
  }

  private oneTile(use: Use, paint: Paint | undefined): void {
    const u: Use = { ...use, at: [0, 0, 0], turn: 0 };
    this.tileLayer.write([u], paint, false);
    this.tileMesh.visible = this.tileLayer.count > 0;
    this.plant([u], this.tileTrees, true);
    const b = boxOf(u);
    const c = this.tileCamera;
    const wide = Math.max(b.x1 - b.x0, b.z1 - b.z0);
    // Flat things from nearly in front, the rest from over the corner.
    const flat = b.z1 - b.z0 < 0.6 && b.y1 - b.y0 > 0.4;
    const low = b.y1 - b.y0 < wide * 0.25;
    const [yaw, tilt] = flat ? [0.35, 0.18] : [0.6, low ? 0.75 : 0.42];
    const at = new Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    c.position.set(
      at.x - Math.sin(yaw) * Math.cos(tilt) * 150,
      at.y + Math.sin(tilt) * 150,
      at.z - Math.cos(yaw) * Math.cos(tilt) * 150,
    );
    c.lookAt(at);
    c.updateMatrixWorld();
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    const v = new Vector3();
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? b.x1 : b.x0, i & 2 ? b.y1 : b.y0, i & 4 ? b.z1 : b.z0).applyMatrix4(c.matrixWorldInverse);
      [x0, x1, y0, y1] = [Math.min(x0, v.x), Math.max(x1, v.x), Math.min(y0, v.y), Math.max(y1, v.y)];
    }
    const half = (Math.max(x1 - x0, y1 - y0) / 2) * 1.08;
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
    [c.left, c.right, c.top, c.bottom] = [mx - half, mx + half, my + half, my - half];
    c.updateProjectionMatrix();
    this.renderer.render(this.tileScene, c);
  }

  /** The building from over its front corner, for its card: a picture as an address, or '' when none can be taken. */
  picture(r: Recipe, width: number, height: number): string {
    if (this.lost) return '';
    const was = { pose: this.pose, goal: this.goal, free: this.free, showing: this.showing };
    const full: Rect = { x: 0, y: 0, w: this.width, h: this.height };
    // (By day, as every card on the shelf is and as the sky behind it: it was a dark building under a noon sky.)
    const night = this.uniforms.uNight.value > 0;
    if (night) this.setNight(false);
    this.stillMesh.visible = true;
    this.still.write(r.pieces, r.paint, true);
    this.handMesh.visible = false;
    this.goal = null;
    const shape = Math.min(this.width / width, this.height / height);
    this.free = {
      x: (this.width - width * shape) / 2,
      y: (this.height - height * shape) / 2,
      w: width * shape,
      h: height * shape,
    };
    this.pose = this.fitting(this.standing(r.pieces), { yaw: 0.55, tilt: 0.38 });
    this.aim();
    this.renderer.shadowMap.needsUpdate = true;
    for (const s of this.sides) s.mesh.visible = false;
    this.renderer.setViewport(full.x, full.y, full.w, full.h);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    const pr = this.renderer.getPixelRatio();
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d')!;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#bfe0f7');
    sky.addColorStop(1, '#eef7f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(
      this.renderer.domElement,
      this.free.x * pr,
      this.free.y * pr,
      this.free.w * pr,
      this.free.h * pr,
      0,
      0,
      width,
      height,
    );
    this.pose = was.pose;
    this.goal = was.goal;
    this.free = was.free;
    this.aim();
    if (night) this.setNight(true);
    const url = out.toDataURL('image/webp', 0.85);
    // (Safari makes no WebP: it gives a PNG for one, which is five times the size.)
    return url.startsWith('data:image/webp') ? url : out.toDataURL('image/jpeg', 0.85);
  }

  private drop(g: Group): void {
    g.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      if (m.material && m.material !== this.neighbour && m.material !== this.material)
        (m.material as Material).dispose();
    });
    g.clear();
  }

  dispose(): void {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.nextTurn);
    this.drop(this.around);
    this.still.dispose();
    this.hand.dispose();
    this.tileLayer.dispose();
    for (const t of this.treeGeometry) for (const g of t) g.dispose();
    this.ground.geometry.dispose();
    (this.ground.material as Material).dispose();
    this.neighbour.dispose();
    this.material.dispose();
    this.shadow.dispose();
    this.turns.uniforms.uTurns.value.dispose();
    this.maskMaterial.dispose();
    this.outline.dispose();
    this.mask.dispose();
    this.overlay.dispose();
    this.weather.uRoadSnow.value.dispose();
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

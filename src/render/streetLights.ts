import { JUNCTION } from '../data/balance';
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { ClientWorld } from '../client/world';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Curve } from '../sim/geom';
import { lampShape, lookVersion } from './looks';
import type { RoadRenderer } from './roads';

const MAX = 6000;
const SPACING = 34;
/** The first lamp stands this far from a road's end, or this far past where its junction begins (m). */
const FROM_END = 12;
const PAST_JUNCTION = 2;
/** How far above the road the pools of light lie (m), and the slope they are laid to is measured. */
const POOL_LIFT = 0.42;
const POOL_REACH = 8;
const POOL_SIDE = 3;

/**
 * Street lamps along every road (not dirt tracks or the highway): posts with lamp heads that glow
 * at night, and soft pools of light on the road beneath them.
 */
export class StreetLightRenderer {
  readonly group = new Group();
  private posts: InstancedMesh;
  private heads: InstancedMesh;
  private pools: InstancedMesh;
  private headMat = new MeshBasicMaterial({ color: new Color('#9aa0a6') });
  private poolMat: ShaderMaterial;
  private version = '';
  count = 0;

  constructor(
    private world: ClientWorld,
    /** Where the junctions' asphalt ends on each road (render/roads.ts). */
    private roads: Pick<RoadRenderer, 'trims'>,
  ) {
    const post = new BoxGeometry(0.22, 7, 0.22).translate(0, 3.5, 0);
    this.posts = new InstancedMesh(post, new MeshLambertMaterial({ color: new Color('#6f757c') }), MAX);
    const head = new BoxGeometry(1.4, 0.25, 0.5).translate(0.6, 7.05, 0);
    this.heads = new InstancedMesh(head, this.headMat, MAX);
    this.poolMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      // Pull towards the camera so the pools never lose to the road surface far away.
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
      uniforms: { uNight: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d);
          a = a * a * uNight * 0.75;
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * a, a);
        }`,
    });
    const pool = new PlaneGeometry(22, 22).rotateX(-Math.PI / 2);
    this.pools = new InstancedMesh(pool, this.poolMat, MAX);
    this.pools.renderOrder = 3;
    for (const m of [this.posts, this.heads, this.pools]) {
      m.count = 0;
      m.frustumCulled = false;
      this.group.add(m);
    }
    this.posts.castShadow = true;
    this.posts.name = 'street-lamps';
    this.own = { post, head, paint: this.posts.material as Material };
  }

  /** The game's own lamp, and the look it wears now (the sticker book, City Life). */
  private own: { post: InstancedMesh['geometry']; head: InstancedMesh['geometry']; paint: Material };
  private readonly painted = new MeshLambertMaterial({ vertexColors: true });
  private worn = 0;

  private dress(): void {
    this.worn = lookVersion();
    const look = lampShape();
    if (this.posts.geometry !== this.own.post) {
      this.posts.geometry.dispose();
      this.heads.geometry.dispose();
    }
    this.posts.geometry = look?.post ?? this.own.post;
    this.posts.material = look ? this.painted : this.own.paint;
    this.heads.geometry = look?.head ?? this.own.head;
  }

  private rebuild(): void {
    const w = this.world;
    const m = new Matrix4();
    const q = new Quaternion();
    const p = new Vector3();
    const s = new Vector3(1, 1, 1);
    const up = new Vector3(0, 1, 0);
    let n = 0;
    for (const seg of [...w.netState.segments.values()].sort((a, b) => a.id - b.id)) {
      const t = ROAD_TYPES[seg.type];
      // (And the High Street has lanterns.)
      if (seg.type === 'highway' || seg.type === 'dirt' || isRail(seg.type) || seg.high) continue;
      const curve = w.net.curve(seg.id);
      const half = t.width / 2 + Math.min(1.2, t.sidewalk * 0.5);
      // No lamps on a roundabout's ring or island (M19).
      const ringA = w.netState.nodes.get(seg.a)?.roundabout;
      const ringB = w.netState.nodes.get(seg.b)?.roundabout;
      const [trimA, trimB] = this.roads.trims.get(seg.id) ?? [0, 0];
      const clear = (ring: number | undefined, trim: number) =>
        ring ? ring + JUNCTION.ringWidth / 2 + 4 : Math.max(FROM_END, trim + PAST_JUNCTION);
      const clearA = clear(ringA, trimA);
      const clearB = clear(ringB, trimB);
      let side = 1;
      for (let d = clearA; d < curve.length - clearB && n < MAX; d += SPACING) {
        const pt = curve.pointAt(d);
        const tan = curve.tangentAt(d);
        const nx = tan.z * side;
        const nz = -tan.x * side;
        const x = pt.x + nx * half;
        const z = pt.z + nz * half;
        const y = w.roadHeight(seg.id, d, x, z);
        // Nor on another road's carriageway, where one leaves at a sharp angle (a highway's exit).
        if (this.inTraffic(seg.id, x, z, y)) {
          side = -side;
          continue;
        }
        // The arm points over the road.
        q.setFromAxisAngle(up, Math.atan2(nz, -nx));
        p.set(x, y, z);
        m.compose(p, q, s);
        this.posts.setMatrixAt(n, m);
        this.heads.setMatrixAt(n, m);
        this.pools.setMatrixAt(n, this.pool(m, seg.id, curve, d, (half - 3) * side));
        n++;
        side = -side;
      }
    }
    this.count = n;
    for (const mesh of [this.posts, this.heads, this.pools]) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /**
   * Where a lamp's light falls: a square laid to the slope of the road and the pavement there, above
   * the asphalt (0.2 m) and the pavement (0.34 m). `off` is how far left of the road's middle it is.
   */
  private pool(m: Matrix4, seg: number, curve: Curve, d: number, off: number): Matrix4 {
    const at = (s: number, o: number) => {
      const c = Math.max(0, Math.min(curve.length, s));
      const p = curve.pointAt(c);
      const t = curve.tangentAt(c);
      const x = p.x + t.z * o + t.x * (s - c);
      const z = p.z - t.x * o + t.z * (s - c);
      return { x, z, y: this.world.roadHeight(seg, c, x, z) };
    };
    const mid = at(d, off);
    const fore = at(d + POOL_REACH, off).y;
    const back = at(d - POOL_REACH, off).y;
    const left = at(d, off + POOL_SIDE).y;
    const right = at(d, off - POOL_SIDE).y;
    const t = curve.tangentAt(d);
    // Over a crest or through a dip the ground isn't one slope: the higher of its middle and its ends.
    const y = Math.max(mid.y, (fore + back) / 2) + POOL_LIFT;
    const climb = (fore - back) / (2 * POOL_REACH);
    const tip = (left - right) / (2 * POOL_SIDE);
    // Its two sides, along the road and across it (to the right, so it still faces up).
    return m
      .makeBasis(new Vector3(t.x, climb, t.z), new Vector3(0, 1, 0), new Vector3(-t.z, -tip, t.x))
      .setPosition(mid.x, y, mid.z);
  }

  /** Is (x, z) on the carriageway of a road other than `seg`, at a lamp's own level? */
  private inTraffic(seg: number, x: number, z: number, y: number): boolean {
    const w = this.world;
    for (const id of w.net.segHash.queryPoint(x, z, 1)) {
      const other = w.netState.segments.get(id);
      if (id === seg || !other) continue;
      const hit = w.net.curve(id).project({ x, z });
      if (hit.d < ROAD_TYPES[other.type].width / 2 + 0.3 && w.roadHeight(id, hit.s, x, z) > y - 2)
        return true;
    }
    return false;
  }

  /** Where the posts stand: a matrix each, the first `count` of these. */
  get places(): Float32Array {
    return this.posts.instanceMatrix.array as Float32Array;
  }

  /** Posts cast shadows only close up: from further off they are a pixel wide (M26). */
  set postShadows(on: boolean) {
    this.posts.castShadow = on;
  }

  /**
   * `distance`: the camera's. From far off the pools of light are dimmer (walk-through after M28:
   * from the whole-city view at night they were bigger than the houses, strings of pearls).
   */
  update(night: number, distance = 0): void {
    // The roads and the ground they stand on (a lot growing beside one changes neither).
    const version = `${this.world.roadsVersion}/${this.world.terrainVersion}`;
    if (this.version !== version) {
      this.version = version;
      this.rebuild();
    }
    if (this.worn !== lookVersion()) this.dress();
    const far = Math.min(1, Math.max(0, (distance - 900) / 1500));
    this.poolMat.uniforms.uNight!.value = night * (1 - 0.7 * far);
    // The lamp heads light up at night; from far off much less, or the glow blooms each into a
    // white pearl bigger than the houses.
    this.pools.visible = night > 0.05;
    const lit = night * (1 - 0.75 * far);
    this.headMat.color.setRGB(0.6 + 0.4 * lit, 0.62 + 0.28 * lit, 0.65 - 0.05 * lit);
  }
}

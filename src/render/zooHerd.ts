import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  RGBADepthPacking,
  type Material,
} from 'three';
import type { AnimalId } from '../data/zoo';
import { Sent } from './geom';
import { JOINT, SIZE, animalGeometry } from './zooAnimals';

/**
 * The zoo's animals drawn: a mesh for each kind on show, close up or plainer from further off, all with one paint. The
 * page says where each one stands and what it is at (`Beast`); the graphics card moves its legs, head, trunk, ears,
 * wings, tail and eyes from a few numbers.
 */

/** One animal as it is this moment. */
export interface Beast {
  x: number;
  y: number;
  z: number;
  /** Which way it looks (its nose is along +x at 0), its nose up, and leaning to a side. */
  yaw: number;
  pitch: number;
  roll: number;
  size: number;
  /** How far round its stride is (radians), and how far its legs swing (radians). */
  step: number;
  stride: number;
  /** A number of its own (0 to 1): no two blink together. */
  own: number;
  /** Has it what only some have (a mane, a joey, an orange, a stick of bamboo)? */
  extra: number;
  /** Its head down (radians; up if less than 0), lying down, its trunk or wings up, its eyes shut: 0 to 1. */
  head: number;
  lie: number;
  special: number;
  shut: number;
}

const f = (v: number) => v.toFixed(1);
const POSE = `
attribute vec4 aJoint;
attribute vec4 aHold;
attribute vec4 iGo;
attribute vec4 iPose;
uniform float uTime;
void zooTurnZ(inout vec3 p, inout vec3 n, vec2 at, float a) {
  float c = cos(a), s = sin(a);
  p.xy = at + mat2(c, s, -s, c) * (p.xy - at);
  n.xy = mat2(c, s, -s, c) * n.xy;
}
void zooTurnY(inout vec3 p, inout vec3 n, vec2 at, float a) {
  float c = cos(a), s = sin(a);
  p.xz = at + mat2(c, s, -s, c) * (p.xz - at);
  n.xz = mat2(c, s, -s, c) * n.xz;
}
void zooTurnX(inout vec3 p, inout vec3 n, vec2 at, float a) {
  float c = cos(a), s = sin(a);
  p.yz = at + mat2(c, s, -s, c) * (p.yz - at);
  n.yz = mat2(c, s, -s, c) * n.yz;
}
void zooPose(inout vec3 p, inout vec3 n) {
  float kind = aJoint.x;
  vec3 at = aJoint.yzw;
  float own = iGo.z * 6.2832;
  float lie = iPose.y;
  float side = kind == ${f(JOINT.legB)} || kind == ${f(JOINT.tuck)} ? 3.1416 : 0.0;
  bool leg = kind == ${f(JOINT.legA)} || kind == ${f(JOINT.legB)} || kind == ${f(JOINT.tuck)};
  if (leg) {
    if (kind == ${f(JOINT.tuck)}) p.y = mix(p.y, at.y - (at.y - p.y) * 0.34, iPose.z);
    zooTurnZ(p, n, at.xy, sin(iGo.x + side) * iGo.y);
    p.y *= 1.0 - 0.8 * lie;
  } else if (kind == ${f(JOINT.trunk)}) {
    // It bends more the nearer its tip.
    float far = clamp(distance(p.xy, at.xy) / 2.2, 0.0, 1.0);
    zooTurnZ(p, n, at.xy, far * (iPose.z * 1.9 + 0.16 * sin(uTime * 1.1 + own)));
  } else if (kind == ${f(JOINT.tail)}) {
    zooTurnY(p, n, at.xz, sin(uTime * 2.1 + own * 3.0) * 0.4 * (1.0 - 0.75 * iPose.w));
  } else if (kind == ${f(JOINT.earL)} || kind == ${f(JOINT.earR)}) {
    float a = 0.12 + 0.24 * sin(uTime * 1.7 + own);
    zooTurnY(p, n, at.xz, kind == ${f(JOINT.earL)} ? a : -a);
  } else if (kind == ${f(JOINT.armL)} || kind == ${f(JOINT.armR)}) {
    float a = iPose.z * 2.3 + iGo.y * 0.35 * abs(sin(iGo.x)) + 0.04 * (1.0 + sin(uTime * 1.3 + own));
    zooTurnX(p, n, at.yz, kind == ${f(JOINT.armL)} ? -a : a);
  } else if (kind == ${f(JOINT.wingL)} || kind == ${f(JOINT.wingR)}) {
    float a = 0.3 * iGo.y * abs(sin(iGo.x)) + 0.05 * (1.0 + sin(uTime * 1.3 + own));
    zooTurnX(p, n, at.yz, kind == ${f(JOINT.wingL)} ? -a : a);
  } else if (kind == ${f(JOINT.oarL)} || kind == ${f(JOINT.oarR)}) {
    zooTurnY(p, n, at.xz, (kind == ${f(JOINT.oarL)} ? 1.0 : -1.0) * sin(iGo.x) * iGo.y);
  } else if (kind == ${f(JOINT.extra)}) p = mix(at, p, iGo.w);
  if (aHold.y > 0.0) {
    // Eyes shut to a line: asleep, and for a moment every few seconds.
    float wink = fract(uTime * 0.19 + iGo.z * 7.3);
    p.y -= aHold.z * 0.92 * max(iPose.w, wink < 0.035 ? 1.0 : 0.0);
    zooTurnZ(p, n, aHold.xy, -iPose.x + 0.035 * sin(uTime * 0.9 + own));
  }
  if (!leg) p.y -= aHold.w * 0.8 * lie;
  // It breathes, and more slowly and deeply asleep.
  p.y *= 1.0 + (0.008 + 0.02 * iPose.w) * sin(uTime * (1.9 - 0.7 * iPose.w) + own);
}
`;

function patched(mat: Material, time: { value: number }, lit: boolean): void {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${POSE}`)
      .replace(
        lit ? '#include <beginnormal_vertex>' : '#include <begin_vertex>',
        lit
          ? 'vec3 zooAt = position;\nvec3 objectNormal = normal;\nzooPose(zooAt, objectNormal);'
          : 'vec3 transformed = position;\nvec3 zooN = vec3(0.0, 1.0, 0.0);\nzooPose(transformed, zooN);',
      );
    if (lit) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = zooAt;');
  };
  mat.customProgramCacheKey = () => (lit ? 'zoo-animals' : 'zoo-shadows');
}

const WHITE = new Color(1, 1, 1);

/** All of one kind that are on show, in one mesh. */
class Kind {
  readonly mesh: InstancedMesh;
  private readonly at: Sent;
  private readonly tint: Sent;
  private readonly go: InstancedBufferAttribute;
  private readonly pose: InstancedBufferAttribute;
  n = 0;

  constructor(
    readonly id: AnimalId,
    far: boolean,
    readonly max: number,
    paint: Material,
    shadow: Material,
  ) {
    const geo = animalGeometry(id, far);
    this.go = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.pose = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    geo.setAttribute('iGo', this.go);
    geo.setAttribute('iPose', this.pose);
    this.mesh = new InstancedMesh(geo, paint, max);
    this.mesh.customDepthMaterial = shadow;
    this.mesh.setColorAt(0, WHITE);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.name = `zoo-${id}${far ? '-far' : ''}`;
    this.at = new Sent(this.mesh.instanceMatrix);
    this.tint = new Sent(this.mesh.instanceColor!);
  }

  add(b: Beast, tint: Color): void {
    if (this.n >= this.max) return;
    const i = this.n++;
    const s = b.size * SIZE[this.id];
    this.at.place(i, b.x, b.y, b.z, b.yaw, b.pitch, b.roll, s);
    this.tint.colour(i * 3, tint);
    this.go.setXYZW(i, b.step, b.stride, b.own, b.extra);
    this.pose.setXYZW(i, b.head, b.lie, b.special, b.shut);
  }

  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    this.at.send();
    this.tint.send();
    for (const a of [this.go, this.pose]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * 4);
      a.needsUpdate = true;
    }
  }
}

/** Every animal of every zoo, in as few draws as there are kinds on show. */
export class Herd {
  readonly group = new Group();
  private readonly kinds = new Map<string, Kind>();
  private readonly time = { value: 0 };
  private readonly paint = new MeshLambertMaterial({ vertexColors: true });
  private readonly shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  shadows = true;

  constructor(readonly max = 48) {
    patched(this.paint, this.time, true);
    patched(this.shadow, this.time, false);
    this.group.name = 'zoo-animals';
  }

  begin(): void {
    for (const k of this.kinds.values()) k.n = 0;
  }

  add(id: AnimalId, far: boolean, b: Beast, tint: Color = WHITE): void {
    const key = far ? `${id}~` : id;
    let k = this.kinds.get(key);
    if (!k) {
      k = new Kind(id, far, this.max, this.paint, this.shadow);
      this.kinds.set(key, k);
      this.group.add(k.mesh);
    }
    k.add(b, tint);
  }

  /** `time`: the show's clock, which stands still with the city's. */
  end(time: number): void {
    this.time.value = time;
    for (const k of this.kinds.values()) {
      k.end();
      k.mesh.castShadow = this.shadows;
    }
  }

  get count(): number {
    let n = 0;
    for (const k of this.kinds.values()) n += k.mesh.count;
    return n;
  }
  /** Draws a frame (without the shadows'), and triangles. */
  get cost(): { draws: number; triangles: number } {
    let draws = 0;
    let triangles = 0;
    for (const { mesh } of this.kinds.values())
      if (mesh.count) {
        draws++;
        triangles += (mesh.geometry.getAttribute('position').count / 3) * mesh.count;
      }
    return { draws, triangles };
  }
}

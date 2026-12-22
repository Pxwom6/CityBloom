/**
 * A crowd in one draw call (City Life, feature 3): people drawn as the ones on the pavements are, each with
 * a shirt, hair and skin of their own, and a scarf at a match. Whoever asks says where each stands; how
 * they bob, dance and jump is here.
 */
import {
  Color,
  Euler,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { uploadInstances } from './geom';
import { flagGeometry, personGeometry } from './festivalModels';

const SKIN = ['#e0b48f', '#c98f66', '#8d5a3a', '#f0cdb0', '#6b4229'];
const HAIR = ['#3a2a1e', '#7a5230', '#1f1c1b', '#c9a24f', '#a34a28', '#8f8f93'];
export const SHIRTS = [
  '#c94c4c',
  '#3f6fb5',
  '#e8c547',
  '#4f9a6a',
  '#e07b39',
  '#8e5bb5',
  '#f2f2ef',
  '#2b2d31',
  '#ea8fb0',
  '#59b3b8',
].map((h) => new Color(h));

const vec = (hex: string) => {
  const c = new Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};
const pick = (name: string, list: string[]) =>
  `vec3 ${name}(float h) { ${list
    .slice(0, -1)
    .map((c, i) => `if (h < ${((i + 1) / list.length).toFixed(4)}) return ${vec(c)};`)
    .join(' ')} return ${vec(list[list.length - 1]!)}; }`;

/** Colours by part (`PART`): the shirt by the instance, the skin and hair by who they are, the scarf by the crowd. */
function crowdMaterial(waves: boolean): { mat: MeshLambertMaterial; uniforms: { uTime: { value: number } } } {
  const uniforms = { uTime: { value: 0 } };
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aPart;
attribute vec4 iWho; // a throw of their own, and the scarf's colour
uniform float uTime;
${pick('skinOf', SKIN)}
${pick('hairOf', HAIR)}`,
      )
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
if (aPart > 3.5) vColor.rgb *= iWho.yzw;
else if (aPart > 2.5) vColor.rgb *= skinOf(iWho.x);
else if (aPart > 1.5) vColor.rgb *= hairOf(fract(iWho.x * 7.13));
else if (aPart > 0.5) vColor.rgb *= instanceColor.rgb;`,
      );
    if (waves)
      s.vertexShader = s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
transformed.z += 0.16 * sin(uTime * 7.0 + position.x * 4.2 + iWho.x * 9.0) * position.x;`,
      );
  };
  mat.customProgramCacheKey = () => (waves ? 'festival-flags' : 'festival-crowd');
  return { mat, uniforms };
}

export class Crowd {
  readonly group = new Group();
  count = 0;
  flags = 0;
  readonly people: InstancedMesh;
  private readonly cloth: InstancedMesh;
  private readonly clothTime: { uTime: { value: number } };
  private m = new Matrix4();
  private q = new Quaternion();
  private e = new Euler(0, 0, 0, 'YXZ');
  private p = new Vector3();
  private s = new Vector3();
  private who: InstancedBufferAttribute;
  private clothWho: InstancedBufferAttribute;

  constructor(
    readonly max: number,
    readonly maxFlags: number,
  ) {
    const make = (geo: BufferGeometry, mat: MeshLambertMaterial, n: number, name: string) => {
      const who = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
      for (let i = 0; i < n; i++) who.setXYZW(i, (i * 0.618034) % 1, 1, 1, 1);
      geo.setAttribute('iWho', who);
      const mesh = new InstancedMesh(geo, mat, n);
      mesh.setColorAt(0, new Color(1, 1, 1));
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.name = name;
      this.group.add(mesh);
      return { mesh, who };
    };
    const a = make(personGeometry(), crowdMaterial(false).mat, max, 'festival-crowd');
    const waving = crowdMaterial(true);
    const b = make(flagGeometry(), waving.mat, maxFlags, 'festival-flags');
    this.people = a.mesh;
    this.who = a.who;
    this.cloth = b.mesh;
    this.clothWho = b.who;
    this.clothTime = waving.uniforms;
  }

  begin(): void {
    this.count = 0;
    this.flags = 0;
  }

  /**
   * One more of them: standing at (x, y, z), turned `yaw` (they face +x), `up` metres off the ground in a
   * jump, `lean` radians, `size` 1 for a grown-up. `scarf`: its colour, or the shirt's own.
   */
  add(
    x: number,
    y: number,
    z: number,
    yaw: number,
    shirt: Color,
    up = 0,
    size = 1,
    lean = 0,
    scarf: Color | null = null,
  ): void {
    const i = this.count;
    if (i >= this.max) return;
    this.count = i + 1;
    this.p.set(x, y + up, z);
    this.q.setFromEuler(this.e.set(0, yaw, lean));
    this.s.setScalar(size);
    this.people.setMatrixAt(i, this.m.compose(this.p, this.q, this.s));
    this.people.setColorAt(i, shirt);
    const c = scarf ?? shirt;
    this.who.setY(i, c.r);
    this.who.setZ(i, c.g);
    this.who.setW(i, c.b);
  }

  /** A flag held up by whoever stands there. */
  flag(x: number, y: number, z: number, yaw: number, main: Color, trim: Color): void {
    const i = this.flags;
    if (i >= this.maxFlags) return;
    this.flags = i + 1;
    this.p.set(x, y, z);
    this.q.setFromEuler(this.e.set(0, yaw, 0));
    this.cloth.setMatrixAt(i, this.m.compose(this.p, this.q, this.s.setScalar(1)));
    this.cloth.setColorAt(i, main);
    this.clothWho.setY(i, trim.r);
    this.clothWho.setZ(i, trim.g);
    this.clothWho.setW(i, trim.b);
  }

  end(time: number): void {
    this.clothTime.uTime.value = time;
    for (const [mesh, who, n] of [
      [this.people, this.who, this.count],
      [this.cloth, this.clothWho, this.flags],
    ] as const) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      uploadInstances(mesh);
      who.clearUpdateRanges();
      who.addUpdateRange(0, n * 4);
      who.needsUpdate = true;
    }
  }
}

import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  SphereGeometry,
  type Color,
} from 'three';
import { Sent, sendRange } from '../render/geom';
import type { Limbs } from './limbs';
import { BODY, Toy } from './toys';

/**
 * A passer-by from some metres on: the same toy as from close to (`personParts`), of a seventh of the triangles, all of
 * them in one call. Where their arms and legs are the graphics card works out from the same few numbers (`limbs`).
 */

/** What of them moves by itself, and what is in a colour of their own. */
const LIMB = { body: 0, armL: 1, armR: 2, legL: 3, legR: 4 };
const PAINT = { own: 0, shirt: 1, hair: 2 };
/** (Both in one number to a corner.) */
const PER = 8;

type Piece = readonly [limb: number, paint: number, toy: Toy];

/** Both of a pair, at the left and at the right. */
const SIDES = [
  [LIMB.armL, LIMB.legL, -1],
  [LIMB.armR, LIMB.legR, 1],
] as const;

function pieces(trousers: string, skin: string, shoes: string): Piece[] {
  const out: Piece[] = [];
  const ball = (r: number) => new SphereGeometry(r, 8, 5);
  const tube = (top: number, foot: number, long: number, sides = 6) =>
    new CylinderGeometry(top, foot, long, sides, 1, true);
  const own = new Toy()
    .add(ball(0.225), skin, [0.01, 1.51, 0], (v) => (v.y *= 0.98))
    // (An eight-sided one with its flats to the front and the sides.)
    .add(tube(1, 1, 0.2, 6), trousers, [0, BODY.hip - 0.01, 0], (v) => {
      v.x *= 0.14;
      v.z *= 0.205;
    });
  for (const z of [0.082, -0.082])
    own.add(new PlaneGeometry(0.05, 0.05).rotateY(Math.PI / 2), '#26282d', [0.236, 1.535, z]);
  const chest = (v: { x: number; z: number }, up: number) => {
    v.x *= 0.165 * (1 - 0.12 * up);
    v.z *= 0.255 * (1 - 0.14 * up);
  };
  const [low, high] = [BODY.hip + 0.04, 1.29];
  const shirt = new Toy()
    .add(tube(1, 1, high - low, 8).rotateY(Math.PI / 8), '#ffffff', [0, (low + high) / 2, 0], (v) =>
      chest(v, v.y > 0 ? 1 : 0),
    )
    .add(new CircleGeometry(1, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 8), '#ffffff', [0, high, 0], (v) =>
      chest(v, 1),
    );
  const hair = new Toy().add(ball(0.245), '#ffffff', [-0.025, 1.535, 0], (v) => {
    if (v.y < -0.08 || v.x > 0.12) v.multiplyScalar(0.8);
  });
  out.push([LIMB.body, PAINT.own, own], [LIMB.body, PAINT.shirt, shirt], [LIMB.body, PAINT.hair, hair]);
  for (const [arm, leg, side] of SIDES) {
    const [a, l] = [side * BODY.arms, side * BODY.apart];
    out.push([
      arm,
      PAINT.shirt,
      new Toy().add(new SphereGeometry(1, 6, 4), '#ffffff', [0, BODY.shoulder - 0.06, a], (v) => {
        v.x *= 0.086;
        v.y *= 0.13;
        v.z *= 0.086;
      }),
    ]);
    out.push([
      arm,
      PAINT.own,
      new Toy()
        .add(tube(0.062, 0.062, 0.34), skin, [0, BODY.shoulder - 0.28, a])
        .add(new OctahedronGeometry(0.085), skin, [0, BODY.shoulder - 0.47, a]),
    ]);
    out.push([
      leg,
      PAINT.own,
      new Toy()
        .add(tube(0.092, 0.088, 0.66), trousers, [0, BODY.hip - 0.3, l])
        .slab([-0.1, 0, l - 0.085], [0.18, 0.12, l + 0.085], shoes),
    ]);
  }
  return out;
}

export function plainGeometry(trousers = '#3a4150', skin = '#dfae88', shoes = '#2e3138'): BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const part: number[] = [];
  for (const [limb, paint, toy] of pieces(trousers, skin, shoes)) {
    const g = toy.build();
    for (const v of g.attributes.position!.array) pos.push(v);
    for (const v of g.attributes.normal!.array) nrm.push(v);
    for (const v of g.attributes.color!.array) col.push(v);
    for (let i = 0; i < g.attributes.position!.count; i++) part.push(limb + paint * PER);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aPart', new BufferAttribute(new Float32Array(part), 1));
  return g;
}

const f = (n: number) => n.toFixed(4);
const POSE = `
attribute float aPart;
attribute vec4 iPose; // the left arm, the right one, and the legs (radians, forward positive)
attribute vec4 iOwn;  // their hair, and the right arm out to the side
vec3 plainTurn(vec3 v, float a, float o) {
  float c = cos(a), s = sin(a);
  v.xy = mat2(c, s, -s, c) * v.xy;
  c = cos(o); s = sin(o);
  v.yz = mat2(c, s, -s, c) * v.yz;
  return v;
}
void plainPose(inout vec3 p, inout vec3 n) {
  float limb = mod(aPart, ${f(PER)});
  if (limb < 0.5) return;
  float right = step(1.5, limb) * step(limb, 2.5) + step(3.5, limb);
  bool arm = limb < 2.5;
  vec3 at = arm ? vec3(0.0, ${f(BODY.shoulder)}, ${f(BODY.arms)}) : vec3(0.0, ${f(BODY.hip)}, ${f(BODY.apart)});
  at.z *= right * 2.0 - 1.0;
  float a = arm ? mix(iPose.x, iPose.y, right) : mix(iPose.z, iPose.w, right);
  float o = arm ? iOwn.w * right : 0.0;
  p = at + plainTurn(p - at, a, o);
  n = plainTurn(n, a, o);
}
`;

/** Painted and posed: the shirt by the instance, the hair by who they are, and the limbs as `limbs` has them. */
function plainMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${POSE}`)
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
if (aPart > ${f(PAINT.hair * PER - 0.5)}) vColor.xyz = iOwn.xyz;
#ifdef USE_INSTANCING_COLOR
  else if (aPart > ${f(PAINT.shirt * PER - 0.5)}) vColor.xyz = instanceColor.xyz;
#endif`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 plainAt = position;\nvec3 objectNormal = normal;\nplainPose(plainAt, objectNormal);',
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = plainAt;');
  };
  mat.customProgramCacheKey = () => 'street-plain';
  return mat;
}

/** All of them, up to `max`, written afresh every frame. */
export class PlainFolk {
  readonly mesh: InstancedMesh;
  private readonly at: Sent;
  private readonly shirt: Sent;
  private readonly pose: InstancedBufferAttribute;
  private readonly own: InstancedBufferAttribute;
  n = 0;

  constructor(readonly max: number) {
    const geo = plainGeometry();
    this.pose = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.own = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    geo.setAttribute('iPose', this.pose);
    geo.setAttribute('iOwn', this.own);
    this.mesh = new InstancedMesh(geo, plainMaterial(), max);
    this.mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    // (Their shadow stands still: nobody looks at that from here.)
    this.mesh.castShadow = true;
    this.mesh.name = 'street-people-plain';
    this.at = new Sent(this.mesh.instanceMatrix);
    this.shirt = new Sent(this.mesh.instanceColor);
  }

  add(
    x: number,
    y: number,
    z: number,
    heading: number,
    size: number,
    shirt: Color,
    hair: Color,
    l: Limbs,
  ): void {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.at.place(i, x, y, z, -heading, 0, 0, size);
    this.shirt.colour(i * 3, shirt);
    this.pose.setXYZW(i, l.armL, l.armR, l.legL, l.legR);
    this.own.setXYZW(i, hair.r, hair.g, hair.b, l.out);
  }

  /** That was everybody. */
  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.at.send();
      this.shirt.send();
      for (const a of [this.pose, this.own]) sendRange(a, 0, this.n * 4);
    }
    this.n = 0;
  }
}

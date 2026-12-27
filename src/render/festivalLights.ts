/**
 * Light at a festival (City Life, feature 3): bulbs on strings, lanterns, candles and stall lamps, each a
 * small glow that faces the camera (one draw call however many there are, nothing uploaded once they are
 * hung), the warm pools they throw on the ground, and what drifts over the crowd: petals, confetti and
 * paper lanterns let go into the night. All of it comes up as the evening does (`night`).
 */
import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector4,
} from 'three';
import { hash2 } from '../sim/rng';
import { LIT } from './festivalModels';

export interface Glow {
  x: number;
  y: number;
  z: number;
  /** As the screen shows it (`glowing`). */
  c: Color;
  /** Metres across its halo, halved. */
  r: number;
  /** Hangs from a string, and sways with it. */
  hangs?: boolean;
}

function quads(n: number, attributes: Record<string, [Float32Array, number]>): InstancedBufferGeometry {
  const quad = new PlaneGeometry(2, 2);
  const g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  for (const [name, [a, size]] of Object.entries(attributes))
    g.setAttribute(name, new InstancedBufferAttribute(a, size));
  g.instanceCount = n;
  return g;
}

/** How a string sways: the same sum for the bunting (`festivals.ts`), so a bulb stays on its string. */
export const SWAY = /* glsl */ `
vec3 sway(vec3 p, float t, float on) {
  float w = sin(t * 1.3 + p.x * 0.11 + p.z * 0.07) + 0.5 * sin(t * 2.9 + p.x * 0.23 - p.z * 0.31);
  return vec3(0.05 * w, 0.03 * sin(t * 2.1 + p.x * 0.4 + p.z * 0.3), 0.06 * w) * on;
}`;

/**
 * What a fair's one mesh is painted with (`Merger`): what hangs from its strings sways with them. `lights`: and what is
 * `LIT` shines by so much of its own colour, so that it can be told what lies in the shade of an awning.
 */
export function fairMaterial(lights = 0): {
  mat: MeshLambertMaterial;
  time: { value: number };
  on: { value: number };
} {
  const [time, on] = [{ value: 0 }, { value: 1 }];
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSwayTime = time;
    s.uniforms.uSwayOn = on;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float aSway;\nuniform float uSwayTime;\nuniform float uSwayOn;\n${SWAY}`,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nif (aSway > 0.5) transformed += sway(position, uSwayTime, uSwayOn);',
      );
    if (!lights) return;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLit;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvLit = aSway > 0.5 ? 0.0 : aSway * ${(1 / LIT).toFixed(3)};`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLit;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLit * ${lights.toFixed(3)};`,
      );
  };
  mat.customProgramCacheKey = () => `festival-fair${lights || ''}`;
  return { mat, time, on };
}

const BULB_VERT = /* glsl */ `
attribute vec4 iAt;
attribute vec4 iGlow;
uniform float uTime;
uniform float uNight;
uniform float uSway;
uniform float uPx;
varying vec3 vCol;
varying vec2 vUv;
varying float vShow;
${SWAY}
void main() {
  vUv = position.xy;
  float hangs = step(iAt.w, 0.0);
  float r = abs(iAt.w);
  vec3 at = iAt.xyz + sway(iAt.xyz, uTime, hangs * uSway);
  // A bulb flickers a little now and then, each in its own time.
  float seed = iGlow.w;
  float wink = 0.88 + 0.12 * sin(uTime * (1.5 + seed * 2.0) + seed * 40.0) * uSway;
  vShow = uNight * wink;
  vCol = iGlow.rgb;
  vec4 mv = modelViewMatrix * vec4(at, 1.0);
  // From far off a lamp keeps a pixel or so to itself, and dims instead of vanishing.
  float least = 2.6 * -mv.z / uPx;
  if (r < least) vShow *= max(0.42, r / least);
  mv.xy += position.xy * max(r, least);
  // In front of the thing it hangs on.
  mv.xyz *= 1.0 - 0.25 / max(1.0, -mv.z);
  gl_Position = vShow > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const BULB_FRAG = /* glsl */ `
varying vec3 vCol;
varying vec2 vUv;
varying float vShow;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float halo = (1.0 - d) * (1.0 - d) * 0.62;
  float core = smoothstep(0.3, 0.1, d);
  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.4) * core * 0.9;
  gl_FragColor = vec4(c * vShow, 1.0);
}`;

/** The bulbs of one fair. */
export class Bulbs {
  readonly mesh: Mesh;
  count = 0;
  private mat = new ShaderMaterial({
    vertexShader: BULB_VERT,
    fragmentShader: BULB_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uSway: { value: 1 }, uPx: { value: 1000 } },
  });

  constructor() {
    this.mesh = new Mesh(quads(0, {}), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = 'festival-bulbs';
  }

  hang(list: readonly Glow[]): void {
    const at = new Float32Array(list.length * 4);
    const glow = new Float32Array(list.length * 4);
    for (const [i, g] of list.entries()) {
      // (Below nothing: it hangs.)
      at.set([g.x, g.y, g.z, g.hangs ? -g.r : g.r], i * 4);
      glow.set([g.c.r, g.c.g, g.c.b, hash2(i, 5, 3)], i * 4);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = quads(list.length, { iAt: [at, 4], iGlow: [glow, 4] });
    this.count = list.length;
  }

  update(time: number, night: number, still: boolean, pxPerMetre: number): void {
    const u = this.mat.uniforms;
    u.uTime!.value = time;
    u.uNight!.value = night;
    u.uSway!.value = still ? 0 : 1;
    u.uPx!.value = pxPerMetre;
    this.mesh.visible = this.count > 0 && night > 0.02;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

const POOL_VERT = /* glsl */ `
attribute vec4 iAt;
attribute vec4 iGlow;
attribute vec2 iTilt; // how the ground rises along x and z
varying vec2 vUv;
varying vec3 vCol;
void main() {
  vUv = position.xy;
  vCol = iGlow.rgb;
  vec2 off = vec2(position.x, -position.y) * iAt.w;
  vec3 at = iAt.xyz + vec3(off.x, dot(iTilt, off), off.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`;
const POOL_FRAG = /* glsl */ `
uniform float uNight;
varying vec2 vUv;
varying vec3 vCol;
void main() {
  float a = smoothstep(1.0, 0.0, length(vUv));
  gl_FragColor = vec4(vCol * a * a * uNight, 1.0);
}`;

/** A pool of light, lying on ground that rises so much a metre along x and along z. */
export interface Pool extends Glow {
  tx?: number;
  tz?: number;
}

/** Warm light on the ground under the strings. */
export class Pools {
  readonly mesh: Mesh;
  private count = 0;
  private mat = new ShaderMaterial({
    vertexShader: POOL_VERT,
    fragmentShader: POOL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    uniforms: { uNight: { value: 0 } },
  });

  constructor() {
    this.mesh = new Mesh(quads(0, {}), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.name = 'festival-pools';
  }

  lay(list: readonly Pool[]): void {
    const at = new Float32Array(list.length * 4);
    const tilt = new Float32Array(list.length * 2);
    const glow = new Float32Array(list.length * 4);
    for (const [i, g] of list.entries()) {
      at.set([g.x, g.y, g.z, g.r], i * 4);
      glow.set([g.c.r, g.c.g, g.c.b, 0], i * 4);
      tilt.set([g.tx ?? 0, g.tz ?? 0], i * 2);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = quads(list.length, { iAt: [at, 4], iGlow: [glow, 4], iTilt: [tilt, 2] });
    this.count = list.length;
  }

  update(night: number): void {
    this.mat.uniforms.uNight!.value = night;
    this.mesh.visible = this.count > 0 && night > 0.02;
  }
}

const DRIFT_VERT = /* glsl */ `
attribute vec4 iSeed;
attribute vec3 iCol;
uniform vec4 uBox;     // the middle of it on the ground, and how far it reaches
uniform float uTop;
uniform float uTime;
uniform float uRise;   // -1 falling, 1 rising
uniform float uSize;
uniform float uShow;
uniform float uPx;
uniform float uSquare;
varying vec2 vUv;
varying vec3 vCol;
varying float vShow;
void main() {
  // (Paper is cut square; a petal is round.)
  vUv = position.xy * mix(1.0, 0.7, uSquare);
  float speed = (0.6 + 0.8 * iSeed.w) * (uRise > 0.0 ? 1.0 : 0.85);
  float k = fract(iSeed.y + uRise * uTime * speed / uTop);
  float h = k * uTop;
  float drift = uTime * 0.35 + iSeed.y * 40.0;
  float a = iSeed.x * 6.2832;
  float r = sqrt(iSeed.z) * uBox.w * (uRise > 0.0 ? 0.35 + 0.9 * k : 1.0);
  vec3 at = uBox.xyz + vec3(cos(a) * r + sin(drift + iSeed.x * 9.0) * 1.1, h, sin(a) * r + cos(drift * 0.8 + iSeed.z * 9.0) * 1.1);
  vShow = uShow * smoothstep(0.0, 0.06, k) * smoothstep(1.0, 0.86, k);
  vCol = iCol;
  vec4 mv = viewMatrix * vec4(at, 1.0);
  // Nothing drifts right in front of the lens.
  vShow *= smoothstep(5.0, 16.0, -mv.z);
  float size = uSize * (0.7 + 0.6 * iSeed.w);
  // A petal turns over and over as it falls; a lantern hangs upright.
  float turn = uRise > 0.0 ? 0.0 : uTime * (1.0 + 2.0 * iSeed.w) + iSeed.x * 30.0;
  vec2 p = position.xy * vec2(size, size * (uRise > 0.0 ? 1.25 : 0.35 + 0.65 * abs(sin(turn * 0.7))));
  p = vec2(p.x * cos(turn) - p.y * sin(turn), p.x * sin(turn) + p.y * cos(turn));
  mv.xy += max(1.0, 1.1 * -mv.z / uPx / size) * p;
  gl_Position = vShow > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const DRIFT_FRAG = /* glsl */ `
uniform float uRise;
uniform float uLight;
varying vec2 vUv;
varying vec3 vCol;
varying float vShow;
void main() {
  if (uRise > 0.0) {
    float d = length(vUv);
    float body = smoothstep(0.62, 0.42, max(abs(vUv.x) * 1.25, abs(vUv.y)));
    float a = (body * (0.75 + 0.25 * vUv.y * -1.0) + pow(max(0.0, 1.0 - d), 2.0) * 0.5) * vShow;
    gl_FragColor = vec4(vCol * a, a);
  } else {
    if (dot(vUv, vUv) > 1.0) discard;
    gl_FragColor = vec4(vCol * uLight, vShow);
  }
}`;

/** Petals or confetti coming down over the place, or lanterns going up from it. */
export class Drift {
  readonly mesh: Mesh;
  count = 0;
  private mat: ShaderMaterial;

  constructor(readonly rising: boolean) {
    this.mat = new ShaderMaterial({
      vertexShader: DRIFT_VERT,
      fragmentShader: DRIFT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: rising ? AdditiveBlending : NormalBlending,
      uniforms: {
        uBox: { value: new Vector4() },
        uTop: { value: 20 },
        uTime: { value: 0 },
        uRise: { value: rising ? 1 : -1 },
        uSize: { value: 0.12 },
        uShow: { value: 0 },
        uLight: { value: 1 },
        uPx: { value: 1000 },
        uSquare: { value: 0 },
      },
    });
    this.mesh = new Mesh(quads(0, {}), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = rising ? 5 : 4;
    this.mesh.name = rising ? 'sky-lanterns' : 'petals';
  }

  /** `n` of them over a circle `r` wide at (x, y, z), up to `top` metres high, in these colours. */
  over(
    at: { x: number; y: number; z: number },
    r: number,
    top: number,
    n: number,
    size: number,
    colours: readonly Color[],
    square = false,
  ): void {
    const seed = new Float32Array(n * 4);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      seed.set([hash2(i, 1, 9), hash2(i, 2, 9), hash2(i, 3, 9), hash2(i, 4, 9)], i * 4);
      const c = colours[i % colours.length]!;
      col.set([c.r, c.g, c.b], i * 3);
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = quads(n, { iSeed: [seed, 4], iCol: [col, 3] });
    const u = this.mat.uniforms;
    (u.uBox!.value as Vector4).set(at.x, at.y, at.z, r);
    u.uTop!.value = top;
    u.uSize!.value = size;
    u.uSquare!.value = square ? 1 : 0;
    this.count = n;
  }

  /** `show` 0 to 1; `light`: the day's, for paper that doesn't shine. */
  update(time: number, show: number, light: number, pxPerMetre: number): void {
    const u = this.mat.uniforms;
    u.uTime!.value = time;
    u.uShow!.value = show;
    u.uLight!.value = light;
    u.uPx!.value = pxPerMetre;
    this.mesh.visible = this.count > 0 && show > 0.02;
  }
}

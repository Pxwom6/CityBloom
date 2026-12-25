import {
  BufferAttribute,
  DataTexture,
  DoubleSide,
  Group,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  Sphere,
  SRGBColorSpace,
  Vector3,
  type Color,
  type IUniform,
  type Vector4,
} from 'three';
import { hypot } from '../../models/maths';

/**
 * What a dressed town wears from further off than its bulbs and flags can be seen (docs/plans/dress-up.md): for every
 * string a record of where it runs, in which colours, and for what stands in a yard one of where it is. They are
 * drawn a block of the city at a time with one shape for all of them, a strip whose shader puts the lights or the
 * flags on it and never lets it get thinner than a pixel or two, so a roof with its lights up is one from 600 m. As
 * faces in the city's blocks the same was twenty times the memory, and a speck.
 */

/** How a record is drawn: lights or flags along a string; a round thing lying flat, or facing whoever looks. */
export const KIND = { lights: 0, flags: 1, flat: 2, round: 3 } as const;

/** Numbers in a record: from (x, y, z), what it is (`codeOf`), to (from there: x, y, z), half its thickness (m). */
export const RECORD = 8;

/** Every colour anything is hung up in, each list in a row (a list that is part of another is found there). */
const PALETTE = 128;
const colours: string[] = [];
const bytes = new Uint8Array(4 * PALETTE);
let table: DataTexture | null = null;
export function paletteOf(cols: readonly Color[]): number {
  const list = cols.map((c) => c.getHexString());
  for (let i = 0; i + list.length <= colours.length; i++)
    if (list.every((c, k) => colours[i + k] === c)) return i;
  const from = colours.length;
  if (from + list.length > PALETTE) throw new Error('dressing up: too many colours');
  list.forEach((hex, k) => {
    const v = parseInt(hex, 16);
    bytes.set([(v >> 16) & 255, (v >> 8) & 255, v & 255, 255], 4 * (from + k));
  });
  colours.push(...list);
  if (table) table.needsUpdate = true;
  return from;
}
function paletteTexture(): DataTexture {
  if (!table) {
    table = new DataTexture(bytes, PALETTE, 1);
    table.colorSpace = SRGBColorSpace;
    table.minFilter = table.magFilter = NearestFilter;
    table.needsUpdate = true;
  }
  return table;
}

/**
 * What a record is, in one number a float holds exactly: where its colours start and how many there are, its kind,
 * how bright it is after dark (up to 1.9), and how far apart things are on it, in halves of its thickness (up to 7.8).
 * `ribbon`: the colour a string has between its things by day (kept after its own in the table).
 */
export const codeOf = (
  cols: readonly Color[],
  kind: number,
  glow: number,
  apart = 0,
  ribbon?: Color,
): number =>
  paletteOf(ribbon ? [...cols, ribbon] : cols) +
  128 * (cols.length + 8 * (kind + 4 * (Math.round(16 * glow) + 32 * Math.min(62, Math.round(8 * apart)))));

/** The points of a line (x, y, z each) that matter: no other is further than `off` from the way between them. */
export function simpler(at: readonly number[], off: number): number[] {
  const keep = (i: number, j: number): number[] => {
    const [ax, ay, az] = [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!];
    const [dx, dy, dz] = [at[j * 3]! - ax, at[j * 3 + 1]! - ay, at[j * 3 + 2]! - az];
    const l = hypot(dx, dy, dz) || 1;
    let [worst, far] = [-1, off];
    for (let k = i + 1; k < j; k++) {
      const [px, py, pz] = [at[k * 3]! - ax, at[k * 3 + 1]! - ay, at[k * 3 + 2]! - az];
      const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (l * l)));
      const d = hypot(px - t * dx, py - t * dy, pz - t * dz);
      if (d > far) [worst, far] = [k, d];
    }
    return worst < 0 ? [j] : [...keep(i, worst), ...keep(worst, j)];
  };
  return [0, ...keep(0, at.length / 3 - 1)].flatMap((k) => at.slice(k * 3, k * 3 + 3));
}

/**
 * The least a string is thick in the picture, of the picture's height: a pixel and three quarters on a phone held
 * sideways, and less of a larger screen, where a pixel is less to see. And the most it is thickened to (m, half).
 * By day, when nothing shines, it is so much thicker again: what a light does at night a band of colour has to do.
 */
const least = (height: number): number => 0.0045 * Math.sqrt(390 / Math.max(300, height));
const THICKEST = 0.85;
const BY_DAY = 1.8;

const VERT_HEAD = /* glsl */ `
attribute vec4 aFrom;
attribute vec4 aRun;
uniform float uLeast;
uniform float uNight;
uniform float uOverlayOn;
uniform vec4 uLod;
/** Along it and across (m), half its thickness, its length. */
varying vec4 vSpan;
/** How far apart things are (m), which doubling of it is on show, its kind, its glow. */
flat varying vec4 vLook;
/** Its colours: the first, how many, and which comes first; and how far its halo reaches (m). */
flat varying vec4 vCols;
varying float vShow;
/** The way it is lit from, as the camera has it (three.js has no normals of its own here). */
flat varying vec3 vLit;`;

const VERT = /* glsl */ `
vec3 at = aFrom.xyz;
{
  float code = aFrom.w;
  vCols.x = mod(code, 128.0);
  code = floor(code / 128.0);
  vCols.y = mod(code, 8.0);
  code = floor(code / 8.0);
  vLook.z = mod(code, 4.0);
  code = floor(code / 4.0);
  vLook.w = mod(code, 32.0) / 16.0;
  vLook.x = floor(code / 32.0) / 8.0 * aRun.w;
  // (Neighbours alike start with another colour.)
  vCols.z = floor(fract(aFrom.x * 0.137 + aFrom.z * 0.271) * vCols.y);
  float len = length(aRun.xyz);
  float off = distance(aFrom.xyz + 0.5 * aRun.xyz, cameraPosition);
  // Half the least it may be thick there.
  float day = 1.0 - min(1.0, vLook.w) * uNight;
  float bold = mix(1.0, ${BY_DAY.toFixed(1)}, day);
  float thin = uLeast * off / projectionMatrix[1][1] * bold;
  bool string = vLook.z < 1.5;
  float thick = string ? max(aRun.w, min(thin, ${THICKEST} * bold)) : max(aRun.w, min(1.5 * thin, 1.6 * aRun.w));
  vLook.y = max(0.0, log2(5.0 * thick / max(vLook.x, 1e-3)));
  float wide = thick * (1.0 + 2.4 * min(1.0, vLook.w) * uNight);
  vCols.w = wide;
  // It comes up where the bulbs themselves get too small to see.
  vShow = clamp((off - 0.55 * uLod.x) / (0.4 * max(uLod.x, 1.0)), 0.0, 1.0) * (1.0 - 0.75 * uOverlayOn);
  vec3 eye = normalize(cameraPosition - aFrom.xyz + vec3(1e-3, 0.0, 1e-3));
  if (vShow <= 0.0) {
    // (Nothing of it is drawn.)
    vSpan = vec4(0.0);
  } else if (string) {
    vec3 way = aRun.xyz / max(len, 1e-3);
    float along = mix(-wide, len + wide, position.x * 0.5 + 0.5);
    vec3 p = aFrom.xyz + way * along;
    eye = normalize(cameraPosition - p);
    vec3 side = normalize(cross(way, eye) + vec3(0.0, 1e-4, 0.0));
    if (side.y < 0.0) side = -side;
    // (A little nearer than the edge it hangs on, or the roof would hide half of it.)
    at = p + side * position.y * wide + eye * (thick + 0.2);
    vSpan = vec4(along, position.y * wide, thick, len);
  } else {
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), eye));
    vec3 up = vLook.z < 2.5 ? cross(right, vec3(0.0, 1.0, 0.0)) : cross(eye, right);
    at = aFrom.xyz + (right * position.x + up * position.y) * wide + eye * 0.3;
    vSpan = vec4(position.xy * wide, thick, 0.0);
  }
  // Lit from above, and a little from where one stands: what is hung up is to be seen.
  vLit = normalize(normalMatrix * (vec3(0.0, 1.0, 0.0) + 0.5 * eye));
}`;

const FRAG_HEAD = /* glsl */ `
uniform float uNight;
uniform sampler2D uColours;
varying vec4 vSpan;
flat varying vec4 vLook;
flat varying vec4 vCols;
varying float vShow;
flat varying vec3 vLit;
vec3 colourOf(float i) {
  return texelFetch(uColours, ivec2(int(vCols.x + mod(i + vCols.z, vCols.y) + 0.5), 0), 0).rgb;
}
/** What hangs there with things so many doublings further apart than close up: its colour, and is it there at all. */
vec4 hung(float k, float px) {
  float n = max(1.0, floor(vSpan.w / (vLook.x * exp2(k)) + 0.5));
  float apart = vSpan.w / n;
  float i = clamp(floor(vSpan.x / apart), 0.0, n - 1.0);
  float u = abs(vSpan.x - (i + 0.5) * apart);
  float r = vSpan.z;
  float d;
  // By day a ribbon of the set's own colour joins them, from where one of them alone is too small to see: a line of
  // colour shows on a roof of any other. After dark there are the lights.
  float block = min(1.0, vLook.y);
  float broad = r;
  if (vLook.z < 0.5) {
    broad = 0.8 * r;
    // A light: round, or drawn out along the string where they are far apart.
    float half_ = max(r, min(0.4 * apart, 1.7 * r));
    vec2 q = max(vec2(u, abs(vSpan.y)) - vec2(half_ - r, 0.0), 0.0);
    d = length(q) - r;
  } else {
    // A flag: as wide as it may be at the string, and a point below; a block of colour from further off.
    float up = clamp((vSpan.y + r) / (2.0 * r), 0.0, 1.0);
    d = max(u - 0.47 * apart * mix(0.12 + 0.88 * up, 0.88, block), abs(vSpan.y) - r);
  }
  float on = 1.0 - smoothstep(-0.6 * px, 0.6 * px, d);
  float ribbon = block * (1.0 - uNight) * (1.0 - smoothstep(-0.6 * px, 0.6 * px, abs(vSpan.y) - broad)) *
    step(0.0, vSpan.x) * step(vSpan.x, vSpan.w);
  vec3 between = texelFetch(uColours, ivec2(int(vCols.x + vCols.y + 0.5), 0), 0).rgb;
  return vec4(mix(between, colourOf(i), max(on, 1.0 - step(1e-3, ribbon))), max(on, ribbon));
}`;

const FRAG = /* glsl */ `
if (vShow <= 0.0) discard;
float px = max(fwidth(vSpan.x), fwidth(vSpan.y));
vec4 thing;
/** How far off it is, over how far its halo reaches. */
float away;
if (vLook.z < 1.5) {
  float k = floor(vLook.y);
  float next = smoothstep(0.6, 1.0, vLook.y - k);
  thing = hung(k, px);
  if (next > 0.0) {
    vec4 b = hung(k + 1.0, px);
    float on = mix(thing.a, b.a, next);
    thing = vec4(mix(thing.rgb * max(thing.a, 1e-3), b.rgb * max(b.a, 1e-3), next) / max(on, 1e-3), on);
  }
  away = length(vec2(max(0.0, max(-vSpan.x, vSpan.x - vSpan.w)), vSpan.y)) / vCols.w;
} else {
  float d = length(vSpan.xy);
  // (Its colours take turns round it, as a parasol's do.)
  float part = floor((atan(vSpan.y, vSpan.x) / 6.2831853 + 0.5) * 8.0);
  thing = vec4(colourOf(part), 1.0 - smoothstep(-0.6 * px, 0.6 * px, d - vSpan.z));
  away = d / vCols.w;
}
float core = thing.a * vShow;
float halo = max(0.0, 1.0 - away);
halo *= halo * 0.55 * min(1.0, vLook.w) * uNight * vShow;
diffuseColor = vec4(thing.rgb, core);`;

/** … and what the halo adds, in the picture's own colours. */
const FRAG_END = /* glsl */ `
#ifdef USE_FOG
halo *= 1.0 - fogFactor;
#endif
gl_FragColor = vec4(gl_FragColor.rgb * core + sqrt(thing.rgb) * halo * (1.0 - core), core);`;

/** What the city's own light and maps say, shared with its buildings' materials. */
export interface FarUniforms {
  uNight: { value: number };
  uLod: { value: Vector4 };
  uOverlayOn: { value: number };
}

/** A dressed building as it is seen from afar, where it stands. */
export interface FarItem {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
  records: Float32Array;
}

/** The city is drawn in blocks this wide (m), as its skyline is; a changed one is made again this often at most (ms). */
const BLOCK = 512;
const GAP = 400;

interface Block {
  ids: Set<number>;
  mesh: Mesh | null;
  dirty: boolean;
  at: number;
}

/** Everything hung up in the city, as it is seen from afar. */
export class FarLights {
  readonly group = new Group();
  private blocks = new Map<number, Block>();
  private blockOf = new Map<number, number>();
  private uniforms: Record<string, IUniform>;
  private material: MeshLambertMaterial;

  constructor(
    uniforms: FarUniforms,
    private item: (id: number) => FarItem | null,
  ) {
    this.group.name = 'dressed-from-afar';
    this.uniforms = { ...uniforms, uLeast: { value: least(800) }, uColours: { value: paletteTexture() } };
    const mat = (this.material = new MeshLambertMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      side: DoubleSide,
    }));
    mat.customProgramCacheKey = () => 'dressed-from-afar';
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>${VERT_HEAD}`)
        .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(0.0, 1.0, 0.0);${VERT}`)
        .replace('#include <begin_vertex>', 'vec3 transformed = at;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>${FRAG_HEAD}`)
        .replace('#include <color_fragment>', FRAG)
        // (Seen from whichever side, it is lit alike.)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = vLit;')
        .replace('#include <normal_fragment_maps>', '')
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += thing.rgb * (vLook.w * uNight * 1.6 + 0.12 * (1.0 - uNight));',
        )
        .replace('#include <premultiplied_alpha_fragment>', FRAG_END);
    };
  }

  /** A building is dressed, or dressed otherwise (where it is), or not any more (null). */
  set(id: number, at: { x: number; z: number } | null): void {
    const old = this.blockOf.get(id);
    const k = at ? Math.floor(at.x / BLOCK) * 1000 + Math.floor(at.z / BLOCK) : undefined;
    if (old !== undefined) {
      const b = this.blocks.get(old)!;
      b.dirty = true;
      if (old !== k) b.ids.delete(id);
    }
    if (k === undefined) {
      this.blockOf.delete(id);
      return;
    }
    let b = this.blocks.get(k);
    if (!b) this.blocks.set(k, (b = { ids: new Set(), mesh: null, dirty: true, at: -Infinity }));
    b.ids.add(id);
    b.dirty = true;
    this.blockOf.set(id, k);
  }

  private drop(b: Block): void {
    if (!b.mesh) return;
    this.group.remove(b.mesh);
    b.mesh.geometry.dispose();
    b.mesh = null;
  }

  private build(k: number, b: Block, now: number): void {
    this.drop(b);
    b.dirty = false;
    b.at = now;
    const items = [...b.ids]
      .sort((p, q) => p - q)
      .map((id) => this.item(id))
      .filter((it): it is FarItem => !!it?.records.length);
    if (!items.length) return;
    const all = new Float32Array(items.reduce((n, it) => n + it.records.length, 0));
    const [low, high] = [new Vector3(1e9, 1e9, 1e9), new Vector3(-1e9, -1e9, -1e9)];
    let to = 0;
    for (const it of items) {
      stand(all, to, it);
      to += it.records.length;
      const p = new Vector3(it.x, it.y, it.z);
      low.min(p);
      high.max(p.setY(it.y + it.height));
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new BufferAttribute(new Int8Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    g.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    const data = new InstancedInterleavedBuffer(all, RECORD);
    g.setAttribute('aFrom', new InterleavedBufferAttribute(data, 4, 0));
    g.setAttribute('aRun', new InterleavedBufferAttribute(data, 4, 4));
    g.instanceCount = all.length / RECORD;
    // (Its lights reach a lot's width past where the buildings stand.)
    const mid = low.clone().add(high).multiplyScalar(0.5);
    g.boundingSphere = new Sphere(mid, high.distanceTo(mid) + 30);
    // The page never reads it again, as a block of buildings (`releaseAfterUpload`).
    data.onUpload(() => (data.array = new Float32Array(0)));
    const mesh = new Mesh(g, this.material);
    mesh.name = `dressed-${k}`;
    mesh.matrixAutoUpdate = false;
    // Over the city and its water, under the lights of what moves.
    mesh.renderOrder = 8;
    b.mesh = mesh;
    this.group.add(mesh);
  }

  /** Once a frame: a changed block is made again, one at a time (`all`: every one, now). `height`: the picture's. */
  update(height: number, all = false, now = performance.now()): void {
    this.uniforms.uLeast!.value = least(height);
    for (const [k, b] of this.blocks) {
      if (!b.ids.size) {
        this.drop(b);
        this.blocks.delete(k);
        continue;
      }
      if (!b.dirty || (!all && b.mesh && now - b.at < GAP)) continue;
      this.build(k, b, now);
      if (!all) break;
    }
  }

  /** Every block is made again as its turn comes (the graphics chip has lost them). */
  reset(): void {
    for (const b of this.blocks.values()) {
      this.drop(b);
      b.dirty = true;
      b.at = -Infinity;
    }
  }

  /** How much there is: buildings dressed, blocks on show and records in them (tests). */
  get count(): { buildings: number; blocks: number; records: number } {
    const meshes = [...this.blocks.values()].flatMap((b) => (b.mesh ? [b.mesh] : []));
    const records = meshes.reduce((n, m) => n + (m.geometry as InstancedBufferGeometry).instanceCount, 0);
    return { buildings: this.blockOf.size, blocks: meshes.length, records };
  }
}

/** A building's records, turned and put where it stands. */
export function stand(out: Float32Array, to: number, it: FarItem): void {
  const { records: r } = it;
  const [c, s] = [Math.cos(it.yaw), Math.sin(it.yaw)];
  for (let i = 0; i < r.length; i += RECORD) {
    const [x, z, dx, dz] = [r[i]!, r[i + 2]!, r[i + 4]!, r[i + 6]!];
    out[to + i] = it.x + x * c + z * s;
    out[to + i + 1] = it.y + r[i + 1]!;
    out[to + i + 2] = it.z - x * s + z * c;
    out[to + i + 3] = r[i + 3]!;
    out[to + i + 4] = dx * c + dz * s;
    out[to + i + 5] = r[i + 5]!;
    out[to + i + 6] = -dx * s + dz * c;
    out[to + i + 7] = r[i + 7]!;
  }
}

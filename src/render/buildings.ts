import {
  Color,
  Group,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  RGBADepthPacking,
  type Material,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import type { ClientWorld } from '../client/world';
import type { BuildingData } from '../sim/protocol';
import { CELL } from '../data/zones';
import { VARIANTS, assets } from './assets/registry';
import { LodChunks, type ChunkItem, type LodMaterials, type LodRange } from './lodChunks';
import { ROOF_UNIFORM } from './looks';
import { Arrays, appendModel } from './modelMerge';
import { releaseAfterUpload } from './release';
import type { ModelData } from './assets/builder';
import type { TerrainUniforms } from './terrain';
import { GRADE_GLSL, SEASON_GLSL, SNOW_COLOUR, SNOW_NOISE_GLSL, type WeatherUniforms } from './weather';

/** Chunk sizes (m) for buildings drawn at every distance, and for the near, far and skyline levels. */
const CHUNKS: [number, number, number, number] = [256, 128, 128, 512];
const STATE_CONSTRUCTION = 0;
const STATE_ABANDONED = 2;
const STATE_RUBBLE = 3;
const SCAFFOLD = new Color('#c98b4a');
/** Construction sites are drawn in cells this size (m), and this many stale cells redrawn a frame (M49). */
const SITE_CELL = 256;
const SITE_BUDGET = 2;
const siteCell = (x: number, z: number) => Math.floor(x / SITE_CELL) * 1000 + Math.floor(z / SITE_CELL);
const WINDOW_LIGHT = new Color('#ffd49a');

export interface BuildingUniforms {
  uNight: { value: number };
  uWindow: { value: Color };
  /** Where the levels of detail hand over (m): near→far from x to y, far→skyline from z to w. */
  uLod: { value: Vector4 };
  /** The camera the levels are measured from (the view's, also while shadows are drawn). */
  uLodEye: { value: Vector3 };
}

/** Rotation that maps model space (front at −z) onto the lot: see DESIGN §4 and buildings.ts. */
export function buildingYaw(b: { angle: number; side: number }): number {
  return -b.angle + (b.side === 1 ? Math.PI : 0);
}

/**
 * GLSL: which fragments a level of detail draws. Each pixel has a fixed threshold; near is drawn
 * where its fade is under it, far where near isn't, and so on, so exactly one level draws each
 * pixel and the hand-over is a dither across a band, not a pop.
 */
const LOD_GLSL = `
uniform vec4 uLod;
uniform vec3 uLodEye;
#if LOD_LEVEL != 0
bool lodHidden(vec3 p, vec2 px) {
  #ifdef LOD_SHADOW
    // Shadows hand over at a line (the middle of each band): a dithered shadow caster makes
    // hatched shadows wherever the two versions differ.
    float t = 0.5;
  #else
    float t = fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715))));
  #endif
  float d = distance(p, uLodEye);
  float far = smoothstep(uLod.x, uLod.y, d);
  float sky = smoothstep(uLod.z, uLod.w, d);
  #if LOD_LEVEL == 1
    return far > t;
  #elif LOD_LEVEL == 2
    return far <= t || sky > t;
  #else
    return sky <= t;
  #endif
}
#endif`;

/** How much of the snow on a roof lies on a parked car. */
const CAR_SNOW = '0.35';
/** No look: its strength (w) is 0. (A bare `Vector4` has 1 there, and painted every city building's roof black.) */
const NO_ROOF = { value: new Vector4(0, 0, 0, 0) };

/**
 * `lod`: 0 for a mesh drawn at every distance; 1 near, 2 far, 3 skyline (see LodChunks). `roofs`: homes and
 * businesses, whose pitched roofs take the look the player wears (the sticker book, City Life).
 */
export function makeMaterial(
  uniforms: BuildingUniforms,
  terrain: TerrainUniforms,
  clip: boolean,
  weather: WeatherUniforms | null = null,
  lod = 0,
  roofs = false,
): Material {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  // three.js caches programs by the onBeforeCompile source, which is the same text for every
  // variant: without distinct keys, whichever compiled first (in a new city, the clipped
  // construction one) was reused for the other, and finished buildings drew nothing.
  mat.customProgramCacheKey = () => `${clip ? 'building-clip' : 'building'}-${lod}`;
  mat.defines = { LOD_LEVEL: lod };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      uOverlay: terrain.uOverlay,
      uOverlayOn: terrain.uOverlayOn,
      uMapSize: terrain.uMapSize,
      uSeason: weather?.uSeason ?? { value: new Vector4(0, 1, 0, 0) },
      uSnow: weather?.uSnow ?? { value: 0 },
      uWet: weather?.uWet ?? { value: 0 },
      uGrade: weather?.uGrade ?? { value: new Vector2() },
      uRoof: roofs ? ROOF_UNIFORM : NO_ROOF,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float emissive;
varying float vEmi;
varying vec3 vWorldPos;
varying float vUp;
${clip ? 'attribute float clipY;\nvarying float vClip;' : ''}`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vEmi = emissive;
vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vUp = normalize(mat3(modelMatrix) * objectNormal).y;
${clip ? 'vClip = clipY;' : ''}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uNight;
uniform vec3 uWindow;
uniform sampler2D uOverlay;
uniform float uOverlayOn;
uniform float uMapSize;
uniform float uSnow;
uniform float uWet;
uniform vec2 uGrade;
uniform vec4 uRoof;
uniform vec4 uSeason;
varying float vEmi;
varying vec3 vWorldPos;
varying float vUp;
${SNOW_NOISE_GLSL}
${SEASON_GLSL}
${GRADE_GLSL}
${LOD_GLSL}
${clip ? 'varying float vClip;' : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
${clip ? 'if (vWorldPos.y > vClip) discard;' : ''}
#if LOD_LEVEL != 0
if (lodHidden(vWorldPos, gl_FragCoord.xy)) discard;
#endif
// Lawns and hedges in their season (a negative emissive tags them: see ModelData).
if (vEmi < -0.5 && vEmi > -2.5) diffuseColor.rgb = vEmi < -1.5 ? seasonHedge(diffuseColor.rgb) : seasonGrass(diffuseColor.rgb);
// Pitched roofs in the player's own colour (the sticker book's looks): not yards' trees, nor parked cars.
if (uRoof.a > 0.0 && vEmi > -0.5 && vUp > 0.25 && vUp < 0.985) {
  float tone = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb = mix(diffuseColor.rgb, uRoof.rgb * (0.7 + 1.1 * tone), uRoof.a);
}
// Snow on roofs and other flat tops, and rain-darkened ones (M22).
{
  float up = smoothstep(0.62, 0.9, vUp);
  float cover = smoothstep(0.0, 0.4, uSnow * 1.5 - wNoise(vWorldPos.xz * 0.6) * 0.5) * up;
  // (A parked car is only dusted: all white on top, a lot full of them was a scatter of dark slivers.)
  if (vEmi < -2.5) cover *= ${CAR_SNOW};
  diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW_COLOUR}, cover * 0.95);
  diffuseColor.rgb *= 1.0 - 0.08 * uWet * up;
  diffuseColor.rgb = weatherGrade(diffuseColor.rgb);
}
if (uOverlayOn > 0.5) {
  float g2 = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g2), 0.8);
  vec4 o = texture2D(uOverlay, vWorldPos.xz / uMapSize);
  diffuseColor.rgb = mix(diffuseColor.rgb, o.rgb, o.a * 0.85);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        // A lit window from far off is a pixel: brighter there, so the city twinkles (M26).
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance += uWindow * max(vEmi, 0.0) * uNight * 1.6 * (1.0 + 1.2 * smoothstep(350.0, 2200.0, length(vViewPosition)));`,
      );
  };
  return mat;
}

/** The shadow pass's material for a level of detail: it casts what that level draws. */
export function makeDepthMaterial(uniforms: BuildingUniforms, lod: number): Material {
  const mat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  mat.customProgramCacheKey = () => `building-depth-${lod}`;
  mat.defines = { LOD_LEVEL: lod, LOD_SHADOW: 1 };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uLod: uniforms.uLod, uLodEye: uniforms.uLodEye });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLodPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLodPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLodPos;\n${LOD_GLSL}`)
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif (lodHidden(vLodPos, gl_FragCoord.xy)) discard;',
      );
  };
  return mat;
}

/** How far from the camera the levels of detail hand over, at full detail (High). */
export const LOD_RANGE: LodRange = { nearStart: 170, nearEnd: 230, skyStart: 520, skyEnd: 680 };

/**
 * Buildings: completed ones are merged per 256 m chunk (one draw call for each level of detail
 * on show); buildings under construction live in a separate layer that shows scaffolding and the
 * model rising.
 */
export class BuildingRenderer {
  readonly group = new Group();
  readonly uniforms: BuildingUniforms = {
    uNight: { value: 0 },
    uWindow: { value: WINDOW_LIGHT.clone() },
    uLod: { value: new Vector4(1e9, 2e9, 3e9, 4e9) },
    uLodEye: { value: new Vector3() },
  };
  readonly material: Material;
  /** Materials for chunk meshes by level of detail, shared with civic buildings. */
  readonly lodMaterials: LodMaterials;
  private clipMaterial: Material;
  readonly chunks: LodChunks;
  /**
   * Construction sites by cell of `SITE_CELL` m (M49): a site's progress redraws only its own
   * cell's mesh, a few cells a frame, where one mesh of every site in the city was built again each
   * time any of them rose a step (a busy city's slowest work on a phone).
   */
  private sites = new Map<number, number>();
  private siteCells = new Map<number, { ids: Set<number>; mesh: Mesh | null; key: string; dirty: boolean }>();
  /** Scaffolds by size, height and step: alike sites at the same stage share one (M49). */
  private scaffolds = new Map<string, ModelData>();
  /**
   * The least time (ms) between two construction cells redrawn (M49: the Phone preset, 250, so a busy
   * city's rising sites cost a slow phone a few redraws a second). 0: `SITE_BUDGET` a frame.
   */
  siteEvery = 0;
  private siteAt = -Infinity;
  /** Model heights by building, for picking. */
  readonly heights = new Map<number, number>();
  /**
   * Which of its type's looks each building wears: its own variant, moved on where a neighbour
   * already looks like that (no two alike side by side), and how that look appears.
   */
  private looks = new Map<number, { look: number; key: string; seen: string }>();
  /** What each building's chunks were last built with (updates that change nothing are skipped). */
  private drawn = new Map<
    number,
    {
      model: ModelData;
      state: number;
      look: boolean | number;
      x: number;
      y: number;
      z: number;
      yaw: number;
      foot: number;
    }
  >();
  /** Scale on the hand-over distances (the graphics quality: coarser pixels hand over sooner). */
  lodScale = 1;

  constructor(
    private world: ClientWorld,
    terrain: TerrainUniforms,
    weather: WeatherUniforms | null = null,
  ) {
    this.material = makeMaterial(this.uniforms, terrain, false, weather);
    this.clipMaterial = makeMaterial(this.uniforms, terrain, true, weather);
    this.lodMaterials = {
      colour: [
        this.material,
        ...[1, 2, 3].map((l) => makeMaterial(this.uniforms, terrain, false, weather, l)),
      ],
      depth: [undefined, ...[1, 2, 3].map((l) => makeDepthMaterial(this.uniforms, l))],
    };
    // Its own set, for the roofs' look alone: the same programs, so nothing more is compiled.
    const roofed = [0, 1, 2, 3].map((l) => makeMaterial(this.uniforms, terrain, false, weather, l, true));
    const mine: LodMaterials = { colour: roofed, depth: this.lodMaterials.depth };
    this.chunks = new LodChunks('buildings', CHUNKS, mine, (id) => this.item(id));
    this.group.add(this.chunks.group);
    // In id order, so which of two alike neighbours moves on is the same every time.
    for (const b of [...world.buildings.values()].sort((a, c) => a.id - c.id)) this.place(b.id);
    world.onBuildings((changed, removed) => {
      for (const id of removed) this.place(id);
      for (const id of changed) this.place(id);
    });
    // Ground cut away beside a lot: its base goes further down.
    world.onTerrain((box) => {
      for (const id of world.bldHash.query(box)) {
        const b = world.buildings.get(id);
        const was = this.drawn.get(id)?.foot;
        if (b && was !== undefined && Math.abs(world.buildingFoot(b) - was) >= 0.1) this.place(id);
      }
    });
  }

  /** The hand-over distances in force. */
  get range(): LodRange {
    const s = this.lodScale;
    return {
      nearStart: LOD_RANGE.nearStart * s,
      nearEnd: LOD_RANGE.nearEnd * s,
      skyStart: LOD_RANGE.skyStart * s,
      skyEnd: LOD_RANGE.skyEnd * s,
    };
  }

  private item(id: number): ChunkItem | null {
    const b = this.world.buildings.get(id);
    if (!b || b.state === STATE_CONSTRUCTION) return null;
    return {
      x: b.x,
      y: b.y,
      z: b.z,
      yaw: buildingYaw(b),
      model: this.model(b),
      look: b.fire > 0 ? Math.min(1, b.fire * 1.2) : b.state === STATE_ABANDONED,
      seed: b.id,
      reach: Math.hypot(b.w, b.d) * (CELL / 2) + 2,
      foot: this.world.buildingFoot(b),
    };
  }

  /** Keep the construction cells up to date with a building that appeared, changed or went. */
  private placeSite(id: number, b: BuildingData | undefined): void {
    const was = this.sites.get(id);
    const k = b && b.state === STATE_CONSTRUCTION ? siteCell(b.x, b.z) : undefined;
    if (was !== undefined && was !== k) {
      const c = this.siteCells.get(was);
      if (c) {
        c.ids.delete(id);
        c.dirty = true;
      }
      this.sites.delete(id);
    }
    if (k === undefined) return;
    this.sites.set(id, k);
    let c = this.siteCells.get(k);
    if (!c) this.siteCells.set(k, (c = { ids: new Set(), mesh: null, key: '', dirty: true }));
    c.ids.add(id);
    c.dirty = true;
  }

  private place(id: number): void {
    const b = this.world.buildings.get(id);
    this.placeSite(id, b);
    if (!b) {
      this.heights.delete(id);
      this.looks.delete(id);
      this.drawn.delete(id);
      this.chunks.set(id, null);
      return;
    }
    const m = this.model(b);
    this.heights.set(id, m.height);
    // Most updates change only what a building needs (power, water, garbage): nothing drawn.
    const look = b.fire > 0 ? Math.min(1, b.fire * 1.2) : b.state === STATE_ABANDONED;
    const foot = this.world.buildingFoot(b);
    const drawn = this.drawn.get(id);
    if (
      drawn &&
      drawn.model === m &&
      drawn.state === b.state &&
      drawn.look === look &&
      drawn.x === b.x &&
      drawn.y === b.y &&
      drawn.z === b.z &&
      drawn.yaw === buildingYaw(b) &&
      Math.abs(drawn.foot - foot) < 0.1
    )
      return;
    this.drawn.set(id, { model: m, state: b.state, look, x: b.x, y: b.y, z: b.z, yaw: buildingYaw(b), foot });
    this.chunks.set(id, b.state === STATE_CONSTRUCTION ? null : b);
  }

  /**
   * The look a building wears: its variant, unless a neighbour already looks like that (the same
   * type and size in that look, or the same hand-made design painted and turned the same way on
   * a lot of another depth).
   */
  look(b: BuildingData): number {
    const key = `${b.def}|${b.w}x${b.d}`;
    const had = this.looks.get(b.id);
    if (had && had.key === key) return had.look;
    const taken = new Set<string>();
    // Lots are at most four cells a side.
    const reach = 4 * CELL + 2;
    const near = this.world.bldHash.query({
      minX: b.x - reach,
      minZ: b.z - reach,
      maxX: b.x + reach,
      maxZ: b.z + reach,
    });
    for (const id of near) {
      if (id === b.id) continue;
      const o = this.world.buildings.get(id);
      const l = this.looks.get(id);
      if (!o || !l) continue;
      // Side by side or back to back: their lots touch.
      if (touching(b, o)) taken.add(l.seen);
    }
    let look = b.variant % VARIANTS;
    let seen = assets.zonedAppearance(b.def, b.w, b.d, look);
    for (let k = 1; k < VARIANTS && taken.has(seen); k++) {
      const next = (b.variant + k) % VARIANTS;
      const s = assets.zonedAppearance(b.def, b.w, b.d, next);
      if (taken.has(s)) continue;
      look = next;
      seen = s;
    }
    this.looks.set(b.id, { look, key, seen });
    return look;
  }

  /** How a building appears (for telling alike neighbours): equal strings look the same. */
  appearance(b: BuildingData): string {
    const look = this.look(b);
    return this.looks.get(b.id)?.seen ?? assets.zonedAppearance(b.def, b.w, b.d, look);
  }

  model(b: BuildingData): ModelData {
    if (b.state === STATE_RUBBLE) return assets.rubble(b.w, b.d, b.variant);
    return assets.zoned(b.def, b.w, b.d, this.look(b));
  }

  /** Append a building's model, transformed into world space, to the arrays. */
  private append(b: BuildingData, m: ModelData, out: Arrays, clipTo?: number): void {
    const look = b.fire > 0 ? Math.min(1, b.fire * 1.2) : b.state === STATE_ABANDONED;
    const foot = this.world.buildingFoot(b);
    appendModel(out, m, b.x, b.y, b.z, buildingYaw(b), look, clipTo, b.id, foot);
  }

  /**
   * Redraw stale construction cells: `budget` of them (all with Infinity), each only if a site in
   * it came, went or rose a step (5 % of its progress).
   */
  private rebuildConstruction(budget = SITE_BUDGET): void {
    const now = performance.now();
    if (budget !== Infinity && this.siteEvery > 0) {
      if (now - this.siteAt < this.siteEvery) return;
      budget = 1;
    }
    for (const [k, c] of this.siteCells) {
      if (budget <= 0) break;
      if (!c.dirty) continue;
      c.dirty = false;
      const list = [...c.ids]
        .map((id) => this.world.buildings.get(id))
        .filter((b): b is BuildingData => !!b && b.state === STATE_CONSTRUCTION)
        .sort((a, b) => a.id - b.id);
      const key = list.map((b) => `${b.id}:${b.def}:${Math.floor(b.progress * 20)}`).join(',');
      if (list.length && key === c.key && c.mesh) continue;
      c.key = key;
      budget--;
      this.siteAt = now;
      if (c.mesh) {
        this.group.remove(c.mesh);
        c.mesh.geometry.dispose();
        c.mesh = null;
      }
      if (!list.length) {
        this.siteCells.delete(k);
        continue;
      }
      const arr = new Arrays(true);
      for (const b of list) {
        const m = this.model(b);
        // Drawn at its step, so alike sites at the same stage share a scaffold.
        const p = Math.min(1, Math.max(0, Math.floor(b.progress * 20) / 20));
        const rise = Math.max(0, (p - 0.12) / 0.88);
        const top = m.height * rise;
        this.append(b, m, arr, b.y + Math.max(0.1, top));
        this.appendScaffold(b, top + 1.2, p, arr);
      }
      const geometry = arr.geometry();
      releaseAfterUpload(geometry);
      const mesh = new Mesh(geometry, this.clipMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `construction-${k}`;
      c.mesh = mesh;
      this.group.add(mesh);
    }
  }

  /** Drop every drawn chunk and site so all are built again (the GPU's context came back, M49). */
  redrawAll(): void {
    this.chunks.reset();
    for (const c of this.siteCells.values()) {
      if (c.mesh) {
        this.group.remove(c.mesh);
        c.mesh.geometry.dispose();
        c.mesh = null;
      }
      c.key = '';
      c.dirty = true;
    }
  }

  /** Poles and planks around the lot up to height h. */
  private appendScaffold(b: BuildingData, h: number, progress: number, out: Arrays): void {
    const W = b.w * CELL - 2;
    const D = b.d * CELL - 3;
    const bars: number[][] = [];
    const t = 0.18;
    const top = Math.max(2, h);
    const nx = Math.max(2, Math.round(W / 4));
    const nz = Math.max(2, Math.round(D / 4));
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (W * i) / nx;
      bars.push([x - t, x + t, 0, top, -D / 2 - t, -D / 2 + t], [x - t, x + t, 0, top, D / 2 - t, D / 2 + t]);
    }
    for (let i = 1; i < nz; i++) {
      const z = -D / 2 + (D * i) / nz;
      bars.push([-W / 2 - t, -W / 2 + t, 0, top, z - t, z + t], [W / 2 - t, W / 2 + t, 0, top, z - t, z + t]);
    }
    for (let y = 2; y < top; y += 2.5) {
      bars.push(
        [-W / 2, W / 2, y, y + 0.25, -D / 2 - 0.6, -D / 2 + 0.3],
        [-W / 2, W / 2, y, y + 0.25, D / 2 - 0.3, D / 2 + 0.6],
      );
      bars.push(
        [-W / 2 - 0.6, -W / 2 + 0.3, y, y + 0.25, -D / 2, D / 2],
        [W / 2 - 0.3, W / 2 + 0.6, y, y + 0.25, -D / 2, D / 2],
      );
    }
    // Foundation slab appears first.
    bars.push([-W / 2, W / 2, 0, 0.3 + progress * 0.4, -D / 2, D / 2]);
    const key = `${b.w}x${b.d}:${top.toFixed(2)}:${progress.toFixed(2)}`;
    let mdl = this.scaffolds.get(key);
    if (!mdl) {
      mdl = boxesModel(bars, SCAFFOLD);
      // A few hundred sizes and stages at most in a city; start afresh rather than grow for ever.
      if (this.scaffolds.size > 2000) this.scaffolds.clear();
      this.scaffolds.set(key, mdl);
    }
    this.append(b, mdl, out, 1e6);
  }

  /** Once a frame: the night glow, the levels of detail for where the camera is, and rebuilds. */
  update(night: number, eye?: Vector3): void {
    this.uniforms.uNight.value = night;
    if (eye) {
      this.uniforms.uLodEye.value.copy(eye);
      this.eye.copy(eye);
    }
    const r = this.range;
    const f = this.chunks.force;
    // One level everywhere (tests): hand over at no distance, or never.
    if (f === 1) this.uniforms.uLod.value.set(1e9, 2e9, 3e9, 4e9);
    else if (f === 2) this.uniforms.uLod.value.set(-2, -1, 3e9, 4e9);
    else if (f === 3) this.uniforms.uLod.value.set(-4, -3, -2, -1);
    else this.uniforms.uLod.value.set(r.nearStart, r.nearEnd, r.skyStart, r.skyEnd);
    this.chunks.update(this.eye, this.range);
    this.rebuildConstruction();
  }

  private eye = new Vector3(0, 1e6, 0);

  /** Finish all pending chunk rebuilds now (tests and screenshots). */
  flushAll(): void {
    this.chunks.update(this.eye, this.range, true);
    this.rebuildConstruction(Infinity);
  }
}

function boxesModel(bars: number[][], col: Color): ModelData {
  const pos: number[] = [];
  const nrm: number[] = [];
  const cols: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[]) => {
    for (const v of [a, b, c, a, c, d]) {
      pos.push(v[0]!, v[1]!, v[2]!);
      nrm.push(n[0]!, n[1]!, n[2]!);
      cols.push(col.r, col.g, col.b);
    }
  };
  for (const [x0, x1, y0, y1, z0, z1] of bars as [number, number, number, number, number, number][]) {
    quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]);
    quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]);
    quad([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [0, 0, 1]);
    quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]);
    quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
  }
  return {
    pos: new Float32Array(pos),
    nrm: new Float32Array(nrm),
    col: new Float32Array(cols),
    emi: new Float32Array(pos.length / 3),
    height: 0,
  };
}

export { Arrays, appendModel } from './modelMerge';

/** Do two buildings' lots touch (side by side or back to back; generously, a lot's length apart)? */
export function touching(a: BuildingData, b: BuildingData): boolean {
  return Math.hypot(a.x - b.x, a.z - b.z) <= Math.max(a.w, a.d, b.w, b.d) * CELL + 1.5;
}

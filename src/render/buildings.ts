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
import type { DressId } from '../data/dress';
import type { BuildingData } from '../sim/protocol';
import { CELL } from '../data/zones';
import { assets, type DressedLook } from './assets/registry';
import { inOrder, Looks, STATE_RUBBLE } from './buildingLooks';
import { DRESSING } from './dress';
import type { FarLights, FarUniforms } from './dress/afar';
import { LodChunks, type ChunkItem, type LodMaterials, type LodRange, type View } from './lodChunks';
import { ROOF_UNIFORM } from './looks';
import { Paintwork } from './paintwork';
import { FRAME_INNER, FRAME_OUTER, OWN_GLOW, PANE } from './assets/builder';
import { Arrays, GLOW, appendModel } from './modelMerge';
import { releaseAfterUpload } from './release';
import { buildingRuns } from './running';
import { TURN_GLSL, TURNED_GLSL, TurnTable, type TurnUniforms } from './turning';
import type { ModelData } from './assets/builder';
import type { TerrainUniforms } from './terrain';
import { GRADE_GLSL, SEASON_GLSL, SNOW_COLOUR, SNOW_NOISE_GLSL, type WeatherUniforms } from './weather';

/** Chunk sizes (m) for buildings drawn at every distance, and for the near, far and skyline levels. */
const CHUNKS: [number, number, number, number] = [256, 128, 128, 512];
const STATE_CONSTRUCTION = 0;
const STATE_ABANDONED = 2;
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

/**
 * A window drawn from afar is one flat face for its glass and its frame (`frames.ts`). What the frame would show of
 * itself from here is worked out on it: the eye's ray meets the frame's outer side, its face (a slope from its outer
 * edge to the glass's), its side round the glass, or the glass. So its top is bright and its foot dark, as they are
 * close up, and the hand-over between the two doesn't show.
 */
const FRAME_GLSL = /* glsl */ `
varying vec3 vRim;
varying vec2 vPane;
varying vec2 vRelief;
/** How wide a frame is, how far out its glass is, and this face (m). */
const float FRAME_WIDE = 0.17;
const float FRAME_GLASS = 0.06;
const float FRAME_CARD = 0.03;
/** A glow past this is a surface's own, in its own colour (OWN_GLOW). */
const float OWN = ${OWN_GLOW.toFixed(1)};
/** Four places in a pixel, where the geometry round a window is sampled too (so its edges are as smooth). */
const vec2 FRAME_AT[4] = vec2[4](vec2(-0.125, -0.375), vec2(0.375, -0.125), vec2(-0.375, 0.125), vec2(0.125, 0.375));
/** The share of the pixel its frame fills, and which way the frame and the glass face there, each by its share. */
float windowFrame(vec3 p, vec3 px, vec3 py, vec2 qx, vec2 qy, out vec3 facing, out vec3 wall) {
  wall = normalize(cross(px, py));
  vec3 eye = cameraPosition - p;
  if (dot(wall, eye) < 0.0) wall = -wall;
  vec3 across = vec3(-wall.z, 0.0, wall.x);
  // Half the glass, in metres.
  vec2 pixel = vec2(length(vec2(dot(px, across), dot(py, across))), length(vec2(px.y, py.y)));
  vec2 glass = pixel / max(vec2(length(vec2(qx.x, qy.x)), length(vec2(qx.y, qy.y))), 1e-6);
  // How far along the wall the eye's ray goes for each metre out of it.
  vec2 slant = vec2(dot(eye, across), eye.y) / max(dot(eye, wall), 0.2 * length(eye));
  float share = 0.0;
  facing = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 q = vPane + qx * FRAME_AT[i].x + qy * FRAME_AT[i].y;
    // Which side of the window, and how far past the edge of its glass (m).
    vec2 past = (abs(q) - 1.0) * glass;
    vec2 out1 = slant * sign(q);
    vec2 inner = past + (vRelief.y - FRAME_CARD) * out1;
    vec2 on = max(inner, past + (FRAME_GLASS - FRAME_CARD) * out1);
    if (max(on.x, on.y) <= 0.0) continue;
    share += 0.25;
    bool up = on.y > on.x;
    vec3 way = up ? vec3(0.0, sign(q.y), 0.0) : across * sign(q.x);
    vec2 one = up ? vec2(past.y, out1.y) : vec2(past.x, out1.x);
    if (one.x + (vRelief.x - FRAME_CARD) * one.y > FRAME_WIDE) facing += way;
    else if (vRelief.y > 0.1 && (up ? inner.y : inner.x) < 0.0) facing -= way;
    else facing += normalize(wall + way * (vRelief.y - vRelief.x) / FRAME_WIDE);
  }
  facing *= 0.25;
  return share;
}`;
/** How much of the snow on a roof lies on a parked car. */
const CAR_SNOW = '0.35';
/** No look: its strength (w) is 0. (A bare `Vector4` has 1 there, and painted every city building's roof black.) */
const NO_ROOF = { value: new Vector4(0, 0, 0, 0) };

/**
 * `lod`: 0 for a mesh drawn at every distance; 1 near, 2 far, 3 skyline (see LodChunks). `roofs`: homes and
 * businesses, whose pitched roofs take the look the player wears (the sticker book, City Life). `turns`: for a mesh
 * where something turns (`TurnTable`).
 */
export function makeMaterial(
  uniforms: BuildingUniforms,
  terrain: TerrainUniforms,
  clip: boolean,
  weather: WeatherUniforms | null = null,
  lod = 0,
  roofs = false,
  turns: TurnUniforms | null = null,
): Material {
  const mat = new MeshLambertMaterial();
  // three.js caches programs by the onBeforeCompile source, which is the same text for every
  // variant: without distinct keys, whichever compiled first (in a new city, the clipped
  // construction one) was reused for the other, and finished buildings drew nothing.
  mat.customProgramCacheKey = () => `${clip ? 'building-clip' : 'building'}-${lod}${turns ? '-turns' : ''}`;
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
      ...turns,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 face;
attribute vec4 paint;
attribute vec2 pane;
varying vec3 vTint;
varying vec3 vRim;
varying vec2 vPane;
varying vec2 vRelief;
varying float vEmi;
varying vec3 vWorldPos;
varying float vUp;
${turns ? TURN_GLSL : ''}
${clip ? 'attribute float clipY;\nvarying float vClip;' : ''}`,
      )
      // (What a vertex holds: `Arrays` in modelMerge.ts.)
      .replace(
        '#include <beginnormal_vertex>',
        turns ? `${TURNED_GLSL}\nvec3 objectNormal = turnedTo;` : 'vec3 objectNormal = face.xyz;',
      )
      .replace('#include <begin_vertex>', turns ? 'vec3 transformed = turnedAt;' : '#include <begin_vertex>')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vEmi = face.w * ${GLOW.toFixed(1)};
vTint = paint.rgb;
vPane = pane * ${PANE.toFixed(1)};
int code = int(paint.a * 65535.0 + 0.5);
vec3 rim4 = vec3((code >> 8) & 15, (code >> 4) & 15, code & 15) / 15.0;
vRim = rim4 * rim4;
vRelief = vec2(vec4(${FRAME_OUTER.join(', ')})[(code >> 12) & 3], (code >> 14) > 0 ? ${FRAME_INNER[1]} : ${FRAME_INNER[0]});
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
varying vec3 vTint;
varying float vEmi;
varying vec3 vWorldPos;
varying float vUp;
${FRAME_GLSL}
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
diffuseColor.rgb *= vTint;
// A window from afar: its glass, and its frame round it. (The near version has frames of its own.)
float frame = 0.0;
vec3 frameFacing = vec3(0.0);
#if LOD_LEVEL != 1
{
  vec3 px = dFdx(vWorldPos);
  vec3 py = dFdy(vWorldPos);
  vec2 qx = dFdx(vPane);
  vec2 qy = dFdy(vPane);
  if (abs(vPane.x) + abs(vPane.y) > 1e-3) {
    vec3 wall;
    frame = windowFrame(vWorldPos, px, py, qx, qy, frameFacing, wall);
    // (Lit as the two would be apart: the brighter one counts for more.)
    vec2 light = vec2(dot(diffuseColor.rgb, vec3(1.0)) * (1.0 - frame), dot(vRim, vec3(1.0)));
    frameFacing = (wall * light.x + frameFacing * light.y) / max(light.x + frame * light.y, 1e-4);
    // (Mixed as the eye sees them, as a smoothed edge between two faces is: that is mixed after the light.)
    vec3 mixed = mix(sqrt(diffuseColor.rgb), sqrt(vRim), frame);
    diffuseColor.rgb = mixed * mixed;
  }
}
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
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
if (frame > 0.0) normal = (viewMatrix * vec4(frameFacing, 0.0)).xyz;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        // A lit window from far off is a pixel: brighter there, so the city twinkles (M26).
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vEmi > OWN ? vTint * (vEmi - OWN) : uWindow * max(vEmi, 0.0)) * (1.0 - frame) * uNight * 1.6 * (1.0 + 1.2 * smoothstep(350.0, 2200.0, length(vViewPosition)));`,
      );
  };
  return mat;
}

/** The shadow pass's material for a level of detail: it casts what that level draws, turned as it is drawn. */
export function makeDepthMaterial(
  uniforms: BuildingUniforms,
  lod: number,
  turns: TurnUniforms | null = null,
): Material {
  const mat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  mat.customProgramCacheKey = () => `building-depth-${lod}${turns ? '-turns' : ''}`;
  mat.defines = { LOD_LEVEL: lod, LOD_SHADOW: 1 };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uLod: uniforms.uLod, uLodEye: uniforms.uLodEye, ...turns });
    const holds = 'attribute vec4 face;\nattribute vec4 paint;\nattribute vec2 pane;';
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vLodPos;\n${turns ? `${holds}\n${TURN_GLSL}` : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `${turns ? `${TURNED_GLSL}\nvec3 transformed = turnedAt;` : '#include <begin_vertex>'}
vLodPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLodPos;\n${LOD_GLSL}`)
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
#if LOD_LEVEL != 0
if (lodHidden(vLodPos, gl_FragCoord.xy)) discard;
#endif`,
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
      dress: DressId | null;
    }
  >();
  /** The colours each building wears: its city's or district's paint (src/data/paints.ts). */
  readonly paintwork: Paintwork;
  /** What the town is dressed up with as it is seen from afar: made once something is. */
  farLights: FarLights | null = null;
  private farUniforms: FarUniforms;
  /** The first of its rows in `turns`, for each building with something that turns. */
  private rows = new Map<number, number>();
  /** Scale on the hand-over distances (the graphics quality: coarser pixels hand over sooner). */
  lodScale = 1;

  /** As `CivicRenderer.onRedrawn`: told of a building drawn again though the city changed nothing about it. */
  onRedrawn: ((b: BuildingData) => void) | null = null;

  constructor(
    private world: ClientWorld,
    terrain: TerrainUniforms,
    weather: WeatherUniforms | null = null,
    /** Which look each building wears: chosen already, or as they are placed. */
    private looks = new Looks(world),
    /** What turns on the city's buildings, civic ones and all. */
    readonly turns = new TurnTable(),
  ) {
    const { uNight, uLod } = this.uniforms;
    this.farUniforms = { uNight, uLod, uOverlayOn: terrain.uOverlayOn };
    this.material = makeMaterial(this.uniforms, terrain, false, weather);
    this.clipMaterial = makeMaterial(this.uniforms, terrain, true, weather);
    this.lodMaterials = {
      colour: [
        this.material,
        ...[1, 2, 3].map((l) => makeMaterial(this.uniforms, terrain, false, weather, l)),
      ],
      depth: [undefined, ...[1, 2, 3].map((l) => makeDepthMaterial(this.uniforms, l))],
      turning: {
        colour: [0, 1, 2, 3].map((l) =>
          makeMaterial(this.uniforms, terrain, false, weather, l, false, turns.uniforms),
        ),
        depth: [0, 1, 2, 3].map((l) => makeDepthMaterial(this.uniforms, l, turns.uniforms)),
        table: turns,
      },
    };
    // Its own set, for the roofs' look alone: the same programs, so nothing more is compiled.
    const roofed = [0, 1, 2, 3].map((l) => makeMaterial(this.uniforms, terrain, false, weather, l, true));
    const mine: LodMaterials = {
      colour: roofed,
      depth: this.lodMaterials.depth,
      turning: {
        ...this.lodMaterials.turning!,
        colour: [0, 1, 2, 3].map((l) =>
          makeMaterial(this.uniforms, terrain, false, weather, l, true, turns.uniforms),
        ),
      },
    };
    this.chunks = new LodChunks('buildings', CHUNKS, mine, (id) => this.item(id));
    this.group.add(this.chunks.group);
    this.paintwork = new Paintwork(world, {
      ready: (b, paint, away, dress) => {
        const m = assets.zoned(b.def, b.w, b.d, this.look(b), paint);
        const r = this.range;
        // (Each level is painted when it is first asked for: here, not as a whole block's mesh is built.)
        if (away < r.nearEnd + 200) void m.packed;
        if (away > r.nearStart - 200 && away < r.skyEnd + 200) void m.far;
        if (away > r.skyStart - 200) void m.sky;
        if (!dress) return;
        assets.dressAfar(b.def, b.w, b.d, this.look(b), dress);
        if (away < r.nearEnd + 200) assets.dress(b.def, b.w, b.d, this.look(b), dress);
      },
      done: (ids) => {
        this.chunks.hurry = true;
        for (const id of ids) {
          this.place(id);
          const c = this.siteCells.get(this.sites.get(id) ?? NaN);
          if (c) c.key = '';
        }
      },
      behind: () => this.chunks.behind,
      finished: (worn, dressed) => {
        assets.keepPaints(worn);
        assets.keepDresses(dressed);
      },
    });
    world.onBuildings((changed, removed) => {
      const others = this.looks.settle([...removed, ...changed]);
      for (const id of changed) {
        const b = world.buildings.get(id);
        if (b) this.paintwork.came(b);
      }
      for (const ids of [removed, changed, others]) for (const id of ids) this.place(id);
      for (const id of others) {
        const b = world.buildings.get(id);
        if (b) this.onRedrawn?.(b);
      }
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

  /** Put up everything that stands in the city (its models are here by now: `GameRenderer.raise`). */
  raise(): void {
    this.paintwork.begin();
    for (const b of inOrder(this.world)) this.place(b.id);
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
      row0: this.rows.get(id),
      foot: this.world.buildingFoot(b),
      dress: this.wears(b) && (() => assets.dress(...this.wears(b)!)),
    };
  }

  /** What it is dressed up with, if it is: nobody hangs lights on an empty house, or one on fire. */
  private wears(b: BuildingData): DressedLook | null {
    const set = this.paintwork.dressOf(b);
    if (!set || b.state === STATE_ABANDONED || b.state === STATE_RUBBLE || b.fire > 0) return null;
    return [b.def, b.w, b.d, this.look(b), set];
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
      this.drawn.delete(id);
      this.paintwork.went(id);
      this.turn(id, null);
      this.chunks.set(id, null);
      this.farLights?.set(id, null);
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
      drawn.dress === this.paintwork.dressOf(b) &&
      Math.abs(drawn.foot - foot) < 0.1
    ) {
      const row = this.rows.get(id);
      if (row) this.turns.run(row, buildingRuns(b));
      return;
    }
    const dress = this.paintwork.dressOf(b);
    this.drawn.set(id, {
      ...{ model: m, state: b.state, look, foot, dress },
      ...{ x: b.x, y: b.y, z: b.z, yaw: buildingYaw(b) },
    });
    this.turn(id, b.state === STATE_CONSTRUCTION ? null : b, m);
    this.chunks.set(id, b.state === STATE_CONSTRUCTION ? null : b);
    this.light(id, b);
  }

  /** Keep what a building wears as it is seen from afar up to date. */
  private light(id: number, b: BuildingData): void {
    const worn = b.state !== STATE_CONSTRUCTION && !!this.records(b)?.length;
    if (worn && !this.farLights) {
      this.farLights = new DRESSING.here!.FarLights(this.farUniforms, (id) => this.farItem(id));
      this.group.add(this.farLights.group);
    }
    this.farLights?.set(id, worn ? b : null);
  }

  private records(b: BuildingData): Float32Array | null {
    const worn = this.wears(b);
    return worn && assets.dressAfar(...worn);
  }

  private farItem(id: number): ReturnType<ConstructorParameters<typeof FarLights>[1]> {
    const b = this.world.buildings.get(id);
    const records = b && this.records(b);
    if (!records) return null;
    return { x: b.x, y: b.y, z: b.z, yaw: buildingYaw(b), height: this.heights.get(id) ?? 0, records };
  }

  /** Rows of their own for a building's wheels and hands, where it stands now; or its old ones given back. */
  private turn(id: number, b: BuildingData | null, m?: ModelData): void {
    const was = this.rows.get(id);
    const row =
      b && m?.turns
        ? this.turns.take(m.turns, { x: b.x, y: b.y, z: b.z, yaw: buildingYaw(b), seed: b.id }, buildingRuns(b), was) // prettier-ignore
        : 0;
    // (Blocks still drawn with the old ones keep them until they are built again.)
    if (was) this.turns.drop(was);
    if (row) this.rows.set(id, row);
    else this.rows.delete(id);
  }

  /** The look a building wears (`Looks`). */
  look(b: BuildingData): number {
    return this.looks.look(b);
  }

  /** How a building appears (for telling alike neighbours): equal strings look the same. */
  appearance(b: BuildingData): string {
    return this.looks.appearance(b);
  }

  model(b: BuildingData): ModelData {
    if (b.state === STATE_RUBBLE) return assets.rubble(b.w, b.d, b.variant);
    return assets.zoned(b.def, b.w, b.d, this.look(b), this.paintwork.of(b));
  }

  /**
   * Kit buildings were made that some buildings stood waiting for (`ModelData.waiting`): those are drawn again.
   * With `all`, the set of models changed: every building chooses its look again.
   */
  modelsCame(all = false): void {
    if (all) this.looks.clear();
    for (const b of inOrder(this.world)) {
      if (!all && !this.drawn.get(b.id)?.model.waiting) continue;
      this.place(b.id);
      const c = this.siteCells.get(this.sites.get(b.id) ?? NaN);
      if (c) c.key = '';
      this.onRedrawn?.(b);
    }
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
    this.farLights?.reset();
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
  update(night: number, eye?: Vector3, view: View | null = null): void {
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
    this.paintwork.update(this.eye);
    this.chunks.update(this.eye, this.range, false, view);
    if (this.chunks.hurry && !this.paintwork.busy && !this.chunks.behind) this.chunks.hurry = false;
    this.farLights?.update(globalThis.innerHeight ?? 800);
    this.rebuildConstruction();
  }

  private eye = new Vector3(0, 1e6, 0);

  /** Finish all pending chunk rebuilds now (tests and screenshots). */
  flushAll(): void {
    this.paintwork.update(this.eye, true);
    this.chunks.update(this.eye, this.range, true);
    this.farLights?.update(globalThis.innerHeight ?? 800, true);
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

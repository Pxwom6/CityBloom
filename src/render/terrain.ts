import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  Sphere,
  UnsignedByteType,
  Vector3,
} from 'three';
import { GRID_CELL, GRID_RES, HEIGHT_RES, HEIGHT_STEP, MAP_SIZE } from '../data/world';
import { FINE_SHORE, SCENERY_RES, SCENERY_START, SCENERY_STEP } from '../client/drawnGround';
import { LandBeyond, broadNoise, patchNoise } from '../client/landBeyond';
import { clamp, smoothstep } from '../sim/terrain/noise';
import type { ClientWorld } from '../client/world';
import type { RoadTypeId } from '../data/roads';
import { PAL } from './palette';
import { BASALT, DUNE, LAND_LOOK, OASIS, SCREE, WASH, desertGround, type LandLook } from './landLook';
import { GRADE_GLSL, SEASON_GLSL, SNOW_COLOUR, SNOW_NOISE_GLSL, type WeatherUniforms } from './weather';
import { LIMIT_COLOUR, LIMIT_GLSL, limitLook } from './cityLimit';

const CHUNKS = 4; // buildable terrain split into CHUNKS² meshes for culling
const SECTORS = 4; // and the country round it into SECTORS², for the street (`inSquares`)

const AT = new Vector3();

/** The town mask's cells (m): how near the roads the ground is, for the grass to know (M27). */
const URBAN_CELL = 8;
const URBAN_RES = MAP_SIZE / URBAN_CELL;
/** How far from a road the ground still counts as town (m). */
const URBAN_REACH = 46;
/** How far the ground's skirts hang: a cliff may cross the city limit on any land (m). */
const CLIFF_SKIRT = 45;
const TOWN_ROADS = new Set<RoadTypeId>(['dirt', 'street', 'avenue', 'boulevard']);

export interface TerrainUniforms {
  uOverlay: { value: DataTexture };
  uUrban: { value: DataTexture };
  /** Four channels of random values a texel, tiling (M27): value noise for one lookup. */
  uNoiseTex: { value: DataTexture };
  uOverlayOn: { value: number };
  uTime: { value: number };
  uMapSize: { value: number };
  uGridOn: { value: number };
  /** The city limit's line (P21): its half width in device pixels, and how much of the ground it covers. */
  uLimitPx: { value: number };
  uLimitAlpha: { value: number };
  /** Fields, hedgerows and paths in the country (M27): their strength, 0 (off: the quality's cost switch, or the whole-city view) to 1. */
  uGroundDetail: { value: number };
  /** Fallout on the ground (M40 step 11b): a tint per cell of the sim's 128² raster, and its strength (0: off, the quality's switch). */
  uRad: { value: DataTexture };
  uRadOn: { value: number };
  /** The dry land's ground (City Life): 1 in the desert, 0 elsewhere; and whether the country is farmed. */
  uArid: { value: number };
  uFarms: { value: number };
  /** Beaches that run out nearly flat (`LandLook.flats`). */
  uFlats: { value: number };
}

/**
 * Terrain: the buildable area at full resolution (8 m) in chunks, plus a coarser scenery ring out
 * to SCENERY_MARGIN, both vertex-coloured. A shader hook adds shoreline foam, the buildable-area
 * border, a darker tint outside it and the data-map overlay.
 */
export class TerrainRenderer {
  readonly group = new Group();
  readonly material: MeshLambertMaterial;
  readonly uniforms: TerrainUniforms;
  /** Season, snow and wet ground (M22); set by the renderer before the first frame. */
  weather: WeatherUniforms | null = null;
  /** How much of a town each 8 m of the map is (0 open country … 255 by a road). */
  private urbanData: Uint8Array;
  private urbanDirty = true;
  private urbanAt = -1;
  private tmp = new Color();
  /** A road, zoning or building tool is out: the city limit is drawn stronger (P21). */
  limitStrong = false;
  /** The land's colours, by its climate (City Life); the map editor can change it. */
  private land: LandLook;
  private climate: string;

  constructor(private world: ClientWorld) {
    this.climate = world.stats.weather.climate;
    this.land = LAND_LOOK[world.stats.weather.climate];
    const overlayData = new Uint8Array(GRID_RES * GRID_RES * 4);
    const overlay = new DataTexture(overlayData, GRID_RES, GRID_RES, RGBAFormat, UnsignedByteType);
    overlay.magFilter = LinearFilter;
    overlay.minFilter = LinearFilter;
    overlay.needsUpdate = true;
    this.urbanData = new Uint8Array(URBAN_RES * URBAN_RES);
    const urban = new DataTexture(this.urbanData, URBAN_RES, URBAN_RES, RedFormat, UnsignedByteType);
    urban.magFilter = LinearFilter;
    urban.minFilter = LinearFilter;
    urban.needsUpdate = true;
    const rad = new DataTexture(
      new Uint8Array(GRID_RES * GRID_RES),
      GRID_RES,
      GRID_RES,
      RedFormat,
      UnsignedByteType,
    );
    rad.magFilter = LinearFilter;
    rad.minFilter = LinearFilter;
    rad.needsUpdate = true;
    this.uniforms = {
      uOverlay: { value: overlay },
      uUrban: { value: urban },
      uNoiseTex: { value: noiseTexture() },
      uOverlayOn: { value: 0 },
      uTime: { value: 0 },
      uMapSize: { value: MAP_SIZE },
      uGridOn: { value: 0 },
      uLimitPx: { value: limitLook(false, false, 1).px },
      uLimitAlpha: { value: limitLook(false, false, 1).alpha },
      uGroundDetail: { value: 1 },
      uRad: { value: rad },
      uRadOn: { value: 0 },
      uArid: { value: this.land.arid ? 1 : 0 },
      uFarms: { value: this.land.farms ? 1 : 0 },
      uFlats: { value: this.land.flats ? 1 : 0 },
    };
    this.material = new MeshLambertMaterial({ vertexColors: true });
    this.material.customProgramCacheKey = () => 'terrain-weather';
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, this.weather);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying float vUp;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWorldPos;
uniform sampler2D uOverlay;
uniform sampler2D uRad;
uniform float uRadOn;
uniform sampler2D uUrban;
uniform sampler2D uNoiseTex;
// Smooth value noise in four channels from one lookup (the cell's own smoothstep applied to the
// coordinate), for the broad layers that are always magnified.
vec4 wTex(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  return texture2D(uNoiseTex, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0);
}
// The first two channels of the same noise worked out in full: a texture's own filter moves in 256
// steps from one texel to the next, which is far too coarse to shift a path a metre wide by.
vec2 wFine(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  ivec2 t = ivec2(i);
  vec2 a = texelFetch(uNoiseTex, t & 255, 0).rg;
  vec2 b = texelFetch(uNoiseTex, (t + ivec2(1, 0)) & 255, 0).rg;
  vec2 c = texelFetch(uNoiseTex, (t + ivec2(0, 1)) & 255, 0).rg;
  vec2 d = texelFetch(uNoiseTex, (t + ivec2(1, 1)) & 255, 0).rg;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
uniform float uOverlayOn;
uniform float uTime;
uniform float uMapSize;
uniform float uGridOn;
uniform float uLimitPx;
uniform float uLimitAlpha;
uniform float uSnow;
uniform float uWet;
uniform vec4 uSeason;
uniform vec2 uGrade;
uniform float uGroundDetail;
uniform float uArid;
uniform float uFarms;
uniform float uFlats;
varying float vUp;
${SNOW_NOISE_GLSL}
// Value noise and its slope (per unit of p), from the same four corners as wNoise.
vec3 wNoiseD(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = wHash(i);
  float b = wHash(i + vec2(1.0, 0.0));
  float c = wHash(i + vec2(0.0, 1.0));
  float d = wHash(i + vec2(1.0, 1.0));
  float k = a - b - c + d;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x));
}
${SEASON_GLSL}
${GRADE_GLSL}
${LIMIT_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{
  vec2 p = vWorldPos.xz;
  // Shoreline foam band that gently pulses.
  float reach = abs(vWorldPos.y - 0.12 - 0.08 * sin(uTime * 1.3 + p.x * 0.05 + p.y * 0.03));
  // (By height that band is a few metres wide on a coast, and thirty on the islands' flats: there it goes by
  // the ground's own slope, some 5 m of it either way.)
  reach = mix(reach, max(reach, reach * 0.09 / max(sqrt(1.0 - min(1.0, vUp * vUp)), 0.012)), uFlats);
  float shore = 1.0 - smoothstep(0.05, 0.45, reach);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.9), shore * 0.55);
  // Outside the buildable area: slightly muted.
  float outside = step(p.x, 0.0) + step(uMapSize, p.x) + step(p.y, 0.0) + step(uMapSize, p.y);
  outside = clamp(outside, 0.0, 1.0);
  float grey = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(grey), 0.22 - 0.1 * uArid) * 0.96, outside);
  // The city limit (P21), drawn last of all (after the seasons, snow and data maps) a few pixels wide.
  // Not on a sea or river bed: the water over it draws the line, and is clear enough to show two.
  float limit = cityLimit(p, uMapSize, uLimitPx) * step(0.0, vWorldPos.y);
  // Nor down the upright skirts between the map's ground and the scenery's: all of a skirt is on the limit, and
  // where a mesa crosses it that was a cream cliff.
  vec3 face = cross(dFdx(vWorldPos), dFdy(vWorldPos));
  limit *= step(0.0001, face.y * face.y - 0.0004 * dot(face, face));
  // Grass with variety (M27): warm and cool patches and a fine mottle everywhere; out in the
  // country, fields of their own shades with hedgerows between and worn paths across; by the
  // roads, tidier grass. Before the seasons, so all of it turns with them.
  {
    vec3 c0 = diffuseColor.rgb;
    float grassy0 = clamp((c0.g - max(c0.r, c0.b)) * 8.0, 0.0, 1.0) * step(0.6, vWorldPos.y);
    // Metres a pixel spans: hedgerows and paths narrower than a pixel are left out (cheaper from
    // far off, and they'd only shimmer).
    float fp = length(fwidth(p));
    if (grassy0 > 0.0) {
      float town = outside > 0.5 ? 0.0 : texture2D(uUrban, p / uMapSize).r;
      float country = 1.0 - smoothstep(0.05, 0.45, town);
      vec4 broad = wTex(p * 0.011 + 17.0);
      float tone = (broad.r - 0.5) * 0.9 * (0.55 + 0.45 * country);
      vec3 c = mix(c0 * vec3(0.94, 1.0, 1.03), c0 * vec3(1.06, 1.03, 0.86), clamp(tone + 0.5, 0.0, 1.0));
      // A fine mottle, mipmapped so it fades to an even shade far off instead of shimmering.
      c *= 1.0 + 0.07 * (texture2D(uNoiseTex, p * (0.23 / 256.0)).g - 0.5);
      // Fields and paths out in the country, at Medium and High (the cost switch: Low keeps the
      // tone patches and mottle only).
      if (country > 0.0 && uGroundDetail > 0.0) {
        // Fields: farms of their own lie, a few hundred metres across, each a patchwork of fields
        // in staggered rows (turning about the farm's own middle; turning about the map's origin
        // by a slowly varying angle bent the rows into arcs). Some farms are rough grazing.
        vec2 farm = floor(p / 420.0);
        vec2 ed = min(p - farm * 420.0, (farm + 1.0) * 420.0 - p);
        float farmed = step(0.3, wHash(farm + 2.0)) * smoothstep(8.0, 30.0, min(ed.x, ed.y)) * country * uGroundDetail * uFarms;
        if (farmed > 0.0) {
          float ang = (wHash(farm + 11.0) - 0.5) * 1.6;
          vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (p - (farm + 0.5) * 420.0);
          vec2 fsize = vec2(64.0 + 50.0 * wHash(farm + 5.0), 38.0 + 30.0 * wHash(farm + 9.0));
          float row = floor(q.y / fsize.y);
          q.x += wHash(vec2(row, farm.x * 7.0 + farm.y)) * fsize.x;
          vec2 fid = vec2(floor(q.x / fsize.x), row) + farm * 31.0;
          vec2 fuv = vec2(fract(q.x / fsize.x), fract(q.y / fsize.y)) * fsize;
          float shade = wHash(fid + 7.0);
          c *= 1.0 + (shade - 0.5) * 0.1 * farmed;
          c = mix(c, c * vec3(1.05, 1.02, 0.8), step(0.84, shade) * 0.35 * farmed);
          // Hedgerows along some field sides.
          float hx = min(fuv.x, fsize.x - fuv.x) + 9.0 * step(wHash(fid * 1.3 + 1.0), 0.45);
          float hy = min(fuv.y, fsize.y - fuv.y) + 9.0 * step(wHash(vec2(row, farm.y) + 4.0), 0.4);
          float hedge = (1.0 - smoothstep(0.4, 1.3, min(hx, hy))) * (1.0 - smoothstep(0.9, 2.2, fp));
          c = mix(c, c * vec3(0.74, 0.86, 0.7), hedge * 0.5 * farmed);
        }
        // Worn paths: thin winding lines where a slow noise crosses its middle, in some places.
        vec4 slow = wTex(p * 0.004);
        float some = smoothstep(0.55, 0.75, slow.b) * (1.0 - smoothstep(1.1, 2.2, fp));
        // (Over the islands' one green they were scratches.)
        if (some > 0.0 && uFlats < 0.5) {
          vec2 w = p + wFine(p * 0.004) * 160.0;
          // The same width everywhere: the noise's distance from its middle over its slope (a
          // fixed band of noise values widened into broad loops where the noise was flat).
          vec3 n = wNoiseD(w * 0.0035);
          float metres = abs(n.x - 0.5) / max(length(n.yz) * 0.0035, 1e-6);
          float path = (1.0 - smoothstep(0.3, 0.8, metres)) * some;
          c = mix(c, vec3(0.78, 0.71, 0.55), path * 0.45 * country * uGroundDetail);
        }
      }
      diffuseColor.rgb = mix(c0, c, grassy0);
    }
    // The desert (City Life): patches of redder and paler sand, ripples the wind left, scrub and stones,
    // and rock in bands of red, rust and cream round every cliff, the same all over the map.
    if (uArid > 0.5 && grassy0 < 1.0 && vWorldPos.y > 0.6) {
      vec3 c = diffuseColor.rgb;
      float open = 1.0 - (outside > 0.5 ? 0.0 : smoothstep(0.1, 0.6, texture2D(uUrban, p / uMapSize).r));
      vec4 broad = wTex(p * 0.009 + 5.0);
      c *= mix(vec3(0.95, 0.9, 0.83), vec3(1.05, 1.04, 1.03), broad.r);
      c *= 1.0 + 0.09 * (texture2D(uNoiseTex, p * (0.23 / 256.0)).g - 0.5);
      float level = smoothstep(0.9, 0.975, vUp);
      if (uGroundDetail > 0.0 && level > 0.0) {
        // Ripples: thin crests across the wind, wavering, in some places; gone before they'd shimmer.
        float some = smoothstep(0.45, 0.8, broad.g) * (1.0 - smoothstep(0.35, 0.9, fp));
        if (some > 0.0) {
          float r = sin(dot(p, vec2(1.25, 0.42)) + 5.0 * wNoise(p * 0.07));
          c *= 1.0 + 0.055 * r * some * level * uGroundDetail;
        }
        // Scrub: a dusty green tuft or a stone in some cells, thinning out by the streets.
        float near = 1.0 - smoothstep(0.7, 1.9, fp);
        if (near > 0.0) {
          vec2 q = p / 7.0;
          vec2 cell = floor(q);
          float pick = wHash(cell + 3.0);
          vec2 at = 0.25 + 0.5 * vec2(wHash(cell + 11.0), wHash(cell + 29.0));
          float d = length((fract(q) - at) * 7.0);
          float size = 0.45 + 0.75 * wHash(cell + 47.0);
          float tuft = (1.0 - smoothstep(size * 0.55, size, d)) * step(0.62, pick) * near * open * level;
          vec3 what = pick > 0.93 ? c * 0.72 : mix(vec3(0.46, 0.44, 0.22), vec3(0.62, 0.55, 0.3), wHash(cell + 61.0));
          c = mix(c, what, tuft * 0.75 * uGroundDetail);
        }
      }
      // Banded rock: each bed its own height and shade, dipping a little across the country.
      float steep = 1.0 - smoothstep(0.7, 0.9, vUp);
      if (steep > 0.0) {
        float y = vWorldPos.y + 2.2 * (wNoise(p * 0.02) - 0.5) + p.x * 0.004;
        float bed = floor(y / 3.4);
        float f = fract(y / 3.4);
        float a = wHash(vec2(bed, 7.0));
        float b = wHash(vec2(bed + 1.0, 7.0));
        float tone = mix(a, b, smoothstep(0.78, 1.0, f));
        vec3 rock = mix(vec3(0.56, 0.24, 0.15), vec3(0.8, 0.45, 0.27), tone);
        rock = mix(rock, vec3(0.9, 0.68, 0.48), step(0.8, tone) * (0.62 - 0.4 * smoothstep(0.8, 2.6, fp)));
        rock *= 0.92 + 0.16 * wNoise(vec2(p.x + p.y, y * 0.4) * 0.35);
        c = mix(c, rock * rock * 1.05, steep);
      }
      diffuseColor.rgb = mix(c, diffuseColor.rgb, grassy0);
    }
    // Shores: damp sand just above the water.
    float damp = (1.0 - smoothstep(0.3, 1.1, vWorldPos.y)) * step(0.12, vWorldPos.y);
    float sandy = clamp((diffuseColor.r - diffuseColor.b) * 4.0 - 0.6, 0.0, 1.0);
    diffuseColor.rgb *= 1.0 - 0.18 * damp * sandy * (1.0 - uFlats);
    // On flats, wet as far as the tide has been: up to the height the sim builds from.
    float tide = 1.0 - smoothstep(0.52, 0.68, vWorldPos.y + 0.05 * (wNoise(p * 0.12) - 0.5));
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.8, 0.76, 0.68), uFlats * tide * sandy * step(-0.05, vWorldPos.y));
  }
  // Seasons (M22): grass takes the season's colour (fresh in spring, gold in autumn, dull in
  // winter); wet ground darkens; snow settles on the flatter ground, patchy as it starts.
  {
    vec3 c0 = diffuseColor.rgb;
    float grassy = clamp((c0.g - max(c0.r, c0.b)) * 8.0, 0.0, 1.0);
    diffuseColor.rgb = mix(c0, seasonGrass(c0), grassy);
    diffuseColor.rgb *= 1.0 - 0.12 * uWet * step(0.6, vWorldPos.y);
    float n = wNoise(p * 0.045) * 0.6 + wNoise(p * 0.19) * 0.4;
    float level = smoothstep(0.5, 0.88, vUp) * step(0.6, vWorldPos.y);
    float cover = smoothstep(0.0, 0.45, uSnow * 1.6 - n * 0.75 + 0.05) * level;
    diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW_COLOUR} * (0.93 + 0.07 * n), cover);
    diffuseColor.rgb = weatherGrade(diffuseColor.rgb);
  }
  // Fallout on the ground (M40): the grass goes a sickly straw yellow and loses its green, faintly
  // speckled, thickest at the core. A toy's tint, not a map: the radiation map is the reading.
  if (uRadOn > 0.0 && outside < 0.5) {
    float rd = texture2D(uRad, p / uMapSize).r * uRadOn;
    if (rd > 0.0) {
      float l1 = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      vec3 straw = vec3(l1) * vec3(1.18, 1.06, 0.62) + vec3(0.03, 0.02, -0.01);
      float speck = 0.85 + 0.3 * wNoise(p * 0.11);
      diffuseColor.rgb = mix(diffuseColor.rgb, straw, clamp(rd * 0.75 * speck, 0.0, 0.8));
    }
  }
  // Data-map overlay.
  if (uOverlayOn > 0.5) {
    // Data maps: mute the scene, then paint the data on top.
    float g2 = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g2) * 0.95 + 0.03, 0.75);
    if (outside < 0.5) {
      vec4 o = texture2D(uOverlay, p / uMapSize);
      diffuseColor.rgb = mix(diffuseColor.rgb, o.rgb, o.a * 0.9);
    }
  }
  // Construction grid (8 m) while placing things.
  if (uGridOn > 0.5 && outside < 0.5) {
    vec2 g = abs(fract(p / 8.0 - 0.5) - 0.5) * 8.0;
    float line = 1.0 - smoothstep(0.0, 0.25, min(g.x, g.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), line * 0.12);
  }
  // (A deeper gold on snow, where cream would vanish.)
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(${LIMIT_COLOUR}, vec3(0.86, 0.68, 0.28), smoothstep(0.1, 0.6, uSnow)), limit * uLimitAlpha);
}`,
        );
    };
    this.buildBuildable();
    this.buildScenery();
  }

  private colourAt(
    x: number,
    z: number,
    h: number,
    slope: number,
    forest: number,
    out: Color,
    n1 = broadNoise(x, z),
    n2 = patchNoise(x, z),
  ): Color {
    const G = this.land.ground;
    if (h < 0.4) {
      const depth = clamp(-h / this.land.water.bed, 0, 1);
      out
        .copy(G.wetSand)
        .lerp(G.riverbed, smoothstep(0, 0.3, depth))
        .lerp(G.deepBed, smoothstep(0.3, 1, depth));
      return out;
    }
    out.copy(G.grassLight).lerp(G.grassMid, n1);
    if (n2 > 0.62) out.lerp(G.meadow, smoothstep(0.62, 0.85, n2) * 0.6);
    out.lerp(G.forestFloor, clamp(forest * 1.1, 0, 0.7));
    if (this.land.arid) {
      // The desert: redder round the mesas' feet and on their tops, pale silt in the dry riverbeds, and
      // grass where the river is.
      const d = desertGround(this.world.gen, x, z, h);
      out.lerp(SCREE, smoothstep(11.5, 19, h + n2 * 3) * 0.75 * (1 - d.dunes));
      if (d.dunes > 0)
        out.lerp(this.tmp.copy(DUNE.back).lerp(DUNE.lee, smoothstep(0.1, 0.24, slope)), d.dunes * 0.8);
      if (d.wash > 0) out.lerp(WASH, d.wash * 0.85);
      if (d.green > 0) {
        const grass = this.tmp.copy(OASIS.light).lerp(OASIS.mid, n1);
        out.lerp(
          grass.lerp(OASIS.wood, clamp(forest, 0, 0.7)),
          smoothstep(0.25, 0.75, d.green + (n2 - 0.5) * 0.3),
        );
      }
    } else out.lerp(G.grassDark, smoothstep(40, 110, h) * 0.5);
    // (The sandbar the highway runs along off the islands: sand and grass in patches.)
    if (x < 0 && x > -220 && this.world.gen.params.land?.kind === 'islands')
      out.lerp(G.sand, smoothstep(0.38, 0.62, n1) * 0.85);
    const sandy = 1 - smoothstep(1.2, 2.6, h + n2 * 0.6);
    out.lerp(G.sand, sandy);
    const rocky = smoothstep(0.42, 0.85, slope + (n2 - 0.5) * 0.15);
    if (rocky > 0) {
      this.tmp.copy(G.rock).lerp(G.rockDark, n1);
      if (this.land.flora === 'tropical') this.tmp.lerp(BASALT, smoothstep(14, 40, h));
      out.lerp(this.tmp, rocky);
    }
    // (No snow lies on the peaks where it is always warm.)
    const snowy = this.land.seasons
      ? 0
      : smoothstep(175, 230, h + n1 * 25) * (1 - smoothstep(0.9, 1.4, slope));
    if (snowy > 0) out.lerp(PAL.snow, snowy);
    return out;
  }

  private forestAt(x: number, z: number): number {
    if (x < 0 || z < 0 || x >= MAP_SIZE || z >= MAP_SIZE) {
      const h = this.world.gen.height(x, z);
      return h > 1.6 ? this.world.gen.forestNoise(x, z) * (1 - smoothstep(120, 220, h)) : 0;
    }
    const fx = clamp(x / GRID_CELL - 0.5, 0, GRID_RES - 1.001);
    const fz = clamp(z / GRID_CELL - 0.5, 0, GRID_RES - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const tx = fx - i;
    const tz = fz - j;
    const t = this.world.trees;
    const a = t[j * GRID_RES + i]!;
    const b = t[j * GRID_RES + i + 1]!;
    const c = t[(j + 1) * GRID_RES + i]!;
    const d = t[(j + 1) * GRID_RES + i + 1]!;
    return ((a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz) / 255;
  }

  private chunks: Mesh[] = [];
  /** Cuts holes in a chunk of the lawn as it is made (a dig's: `dig/hole.ts`); null: there are none. */
  cut: ((geo: BufferGeometry) => BufferGeometry) | null = null;

  private buildBuildable(): void {
    for (let cj = 0; cj < CHUNKS; cj++)
      for (let ci = 0; ci < CHUNKS; ci++) {
        const mesh = new Mesh(this.chunkGeometry(ci, cj), this.material);
        mesh.receiveShadow = true;
        mesh.name = `terrain-${ci}-${cj}`;
        this.chunks.push(mesh);
        this.group.add(mesh);
      }
  }

  /** Earthworks changed the ground in `box`: rebuild the chunks it touches (M13). */
  refresh(box: { minX: number; minZ: number; maxX: number; maxZ: number }): void {
    const size = MAP_SIZE / CHUNKS;
    const c0 = (v: number) => clamp(Math.floor(v / size), 0, CHUNKS - 1);
    for (let cj = c0(box.minZ - HEIGHT_STEP); cj <= c0(box.maxZ + HEIGHT_STEP); cj++)
      for (let ci = c0(box.minX - HEIGHT_STEP); ci <= c0(box.maxX + HEIGHT_STEP); ci++) {
        const mesh = this.chunks[cj * CHUNKS + ci]!;
        mesh.geometry.dispose();
        mesh.geometry = this.chunkGeometry(ci, cj);
      }
  }

  private chunkGeometry(ci: number, cj: number): BufferGeometry {
    const H = this.world.heights;
    const D = this.world.terrainDelta;
    const editing = !!this.world.stats.map?.editor;
    const per = (HEIGHT_RES - 1) / CHUNKS; // quads per chunk side
    const c = new Color();
    const vx = per + 1;
    const skirtVerts = 4 * vx;
    const pos = new Float32Array((vx * vx + skirtVerts) * 3);
    const col = new Float32Array((vx * vx + skirtVerts) * 3);
    const idx: number[] = [];
    for (let j = 0; j <= per; j++) {
      for (let i = 0; i <= per; i++) {
        const gi = ci * per + i;
        const gj = cj * per + j;
        const x = gi * HEIGHT_STEP;
        const z = gj * HEIGHT_STEP;
        const h = H[gj * HEIGHT_RES + gi]!;
        const hx =
          H[gj * HEIGHT_RES + Math.min(HEIGHT_RES - 1, gi + 1)]! - H[gj * HEIGHT_RES + Math.max(0, gi - 1)]!;
        const hz =
          H[Math.min(HEIGHT_RES - 1, gj + 1) * HEIGHT_RES + gi]! - H[Math.max(0, gj - 1) * HEIGHT_RES + gi]!;
        const slope = Math.hypot(hx, hz) / (2 * HEIGHT_STEP);
        const v = j * vx + i;
        pos[v * 3] = x;
        pos[v * 3 + 1] = h;
        pos[v * 3 + 2] = z;
        this.colourAt(x, z, h, slope, this.forestAt(x, z), c);
        const d = D[gj * HEIGHT_RES + gi]!;
        // In the map editor (M24) sculpted ground is the map itself, not fresh earthworks.
        if (d !== 0 && !editing) this.earthworks(d, slope, c);
        col[v * 3] = c.r;
        col[v * 3 + 1] = c.g;
        col[v * 3 + 2] = c.b;
      }
    }
    for (let j = 0; j < per; j++) {
      for (let i = 0; i < per; i++) {
        const a = j * vx + i;
        const b = a + 1;
        const d = a + vx;
        const e = d + 1;
        idx.push(a, d, b, b, d, e);
      }
    }
    // Skirts hide cracks against the coarser scenery mesh.
    let s = vx * vx;
    const skirtOf: number[] = [];
    const edges: number[][] = [
      Array.from({ length: vx }, (_, i) => i), // top row
      Array.from({ length: vx }, (_, i) => per * vx + i), // bottom row
      Array.from({ length: vx }, (_, j) => j * vx), // left col
      Array.from({ length: vx }, (_, j) => j * vx + per), // right col
    ];
    const onMapEdge = [cj === 0, cj === CHUNKS - 1, ci === 0, ci === CHUNKS - 1];
    edges.forEach((edge, e) => {
      const start = s;
      for (const v of edge) {
        pos[s * 3] = pos[v * 3]!;
        pos[s * 3 + 1] = pos[v * 3 + 1]! - CLIFF_SKIRT;
        pos[s * 3 + 2] = pos[v * 3 + 2]!;
        col[s * 3] = col[v * 3]!;
        col[s * 3 + 1] = col[v * 3 + 1]!;
        col[s * 3 + 2] = col[v * 3 + 2]!;
        skirtOf[s] = v;
        s++;
      }
      if (!onMapEdge[e]) return;
      for (let k = 0; k < vx - 1; k++) {
        const a = edge[k]!;
        const b = edge[k + 1]!;
        const a2 = start + k;
        const b2 = start + k + 1;
        idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); // both windings
      }
    });
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // The skirt is lit like the ground above it. (Its own normals come out as nothing, and where it
    // won a depth tie with the edge of the ground it drew black dots along the city limit.)
    const normals = geo.getAttribute('normal') as BufferAttribute;
    for (let v = vx * vx; v < s; v++) {
      const top = skirtOf[v]!;
      normals.setXYZ(v, normals.getX(top), normals.getY(top), normals.getZ(top));
    }
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    return this.cut?.(geo) ?? geo;
  }

  /**
   * Ground reshaped by earthworks (M13): cutting faces show bare earth, embankments fresh turf,
   * and the level verges beside a road a lighter, mown green.
   */
  private earthworks(delta: number, slope: number, out: Color): void {
    const amount = smoothstep(0.15, 1.2, Math.abs(delta));
    if (amount <= 0) return;
    const face = smoothstep(0.08, 0.24, slope);
    const { arid, flats, ground } = this.land;
    // (The islands are sand and coral under the grass: brown earth showed as rust stains.)
    const cut = arid ? SCREE : flats ? ground.wetSand : PAL.cutFace;
    const face1 = delta < 0 ? cut : arid ? ground.sand : PAL.bank;
    if (face > 0) out.lerp(face1, amount * face * (delta < 0 ? 0.95 : 0.8));
    else out.lerp(arid ? ground.sand : PAL.meadow, amount * 0.25);
  }

  private buildScenery(): void {
    const start = SCENERY_START;
    const vx = SCENERY_RES;
    const n = vx - 1; // quads per side
    // Room after the grid's own vertices for the skirt along the buildable square's edge (below).
    const along = MAP_SIZE / SCENERY_STEP + 1;
    const pos = new Float32Array((vx * vx + 4 * along) * 3);
    const col = new Float32Array((vx * vx + 4 * along) * 3);
    const heights = new Float32Array(vx * vx);
    for (let j = 0; j < vx; j++) {
      for (let i = 0; i < vx; i++) {
        // The generator beyond the map (a custom map's edge blends into it, M24), kept by the world
        // so that what lies on the scenery lies on the scenery as it is drawn.
        heights[j * vx + i] = this.world.ground.sceneryAt(i, j);
      }
    }
    const c = new Color();
    const far = this.world.beyond;
    for (let j = 0; j < vx; j++) {
      for (let i = 0; i < vx; i++) {
        const v = j * vx + i;
        const x = start + i * SCENERY_STEP;
        const z = start + j * SCENERY_STEP;
        const h = heights[v]!;
        const hx = heights[j * vx + Math.min(n, i + 1)]! - heights[j * vx + Math.max(0, i - 1)]!;
        const hz = heights[Math.min(n, j + 1) * vx + i]! - heights[Math.max(0, j - 1) * vx + i]!;
        const slope = Math.hypot(hx, hz) / (2 * SCENERY_STEP);
        pos[v * 3] = x;
        pos[v * 3 + 1] = h;
        pos[v * 3 + 2] = z;
        if (LandBeyond.off(v)) this.colourAt(x, z, h, slope, far.forest(v), c, far.broad(v), far.patch(v));
        else this.colourAt(x, z, h, slope, this.forestAt(x, z), c);
        col[v * 3] = c.r;
        col[v * 3 + 1] = c.g;
        col[v * 3 + 2] = c.b;
      }
    }
    far.forget();
    // (Square by square: a square is a stretch of the whole's triangles, `inSquares`.)
    const parts = Array.from({ length: SECTORS * SECTORS }, (): number[] => []);
    const partAt = (i: number, j: number) =>
      parts[Math.floor((j / n) * SECTORS) * SECTORS + Math.floor((i / n) * SECTORS)]!;
    const shores: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        if (this.world.ground.isFine(i, j)) {
          shores.push([i, j]);
          continue;
        }
        const x0 = start + i * SCENERY_STEP;
        const z0 = start + j * SCENERY_STEP;
        if (x0 >= 0 && x0 + SCENERY_STEP <= MAP_SIZE && z0 >= 0 && z0 + SCENERY_STEP <= MAP_SIZE) continue;
        const a = j * vx + i;
        const b = a + 1;
        const d = a + vx;
        const e = d + 1;
        partAt(i, j).push(a, d, b, b, d, e);
      }
    }
    // A skirt hanging from the scenery's edge along the buildable square, lit and coloured like the
    // ground above it. Where the coarse scenery edge lies above the full-resolution ground's edge there
    // is a gap between them, and it showed the sky through as a dark crack right along the city limit,
    // which a line a few pixels wide (P21) made plain. (The chunks' own skirts cover the other way.)
    const ring = (at: (k: number) => [number, number]) =>
      Array.from({ length: along }, (_, k) => {
        const [x, z] = at(k);
        return ((z - start) / SCENERY_STEP) * vx + (x - start) / SCENERY_STEP;
      });
    const sides = [
      ring((k) => [k * SCENERY_STEP, 0]),
      ring((k) => [k * SCENERY_STEP, MAP_SIZE]),
      ring((k) => [0, k * SCENERY_STEP]),
      ring((k) => [MAP_SIZE, k * SCENERY_STEP]),
    ];
    const skirtOf: number[] = [];
    let s = vx * vx;
    for (const side of sides) {
      const first = s;
      for (const v of side) {
        pos.set([pos[v * 3]!, pos[v * 3 + 1]! - CLIFF_SKIRT, pos[v * 3 + 2]!], s * 3);
        col.set([col[v * 3]!, col[v * 3 + 1]!, col[v * 3 + 2]!], s * 3);
        skirtOf[s] = v;
        s++;
      }
      for (let k = 0; k < along - 1; k++) {
        const a = side[k]!;
        const b = side[k + 1]!;
        const a2 = first + k;
        const b2 = first + k + 1;
        const part = partAt(a % vx, Math.floor(a / vx));
        part.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); // both windings
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.setIndex(parts.flat());
    geo.computeVertexNormals();
    const normals = geo.getAttribute('normal') as BufferAttribute;
    const up = new Vector3();
    for (let v = vx * vx; v < s; v++) {
      const top = skirtOf[v]!;
      up.fromBufferAttribute(normals, top);
      // (Where the shore beyond is drawn finer, no triangle of this mesh meets this point to light it by, and the
      // skirt under it was a black hole in the hillside.)
      if (!up.lengthSq()) {
        const fall = (d: number) => heights[top - d]! - heights[top + d]!;
        up.set(fall(1), 2 * SCENERY_STEP, fall(vx)).normalize();
        normals.setXYZ(top, up.x, up.y, up.z);
      }
      normals.setXYZ(v, up.x, up.y, up.z);
    }
    geo.computeBoundingSphere();
    const mesh = (shape: BufferGeometry) => {
      const m = new Mesh(shape, this.material);
      m.receiveShadow = true;
      m.name = 'terrain-scenery';
      return m;
    };
    // (All of them out of the same corners and triangles, which are on the graphics chip once.)
    let from = 0;
    const squares = parts.flatMap((idx) => {
      if (!idx.length) return [];
      const part = new BufferGeometry();
      for (const [name, a] of Object.entries(geo.attributes)) part.setAttribute(name, a);
      part.setIndex(geo.getIndex());
      part.setDrawRange(from, idx.length);
      from += idx.length;
      const box = new Box3();
      for (const v of idx) box.expandByPoint(AT.fromArray(pos, v * 3));
      part.boundingSphere = box.getBoundingSphere(new Sphere());
      return [mesh(part)];
    });
    this.scenery = { whole: [mesh(geo)], squares };
    this.group.add(...this.scenery[this.squared ? 'squares' : 'whole']);
    this.buildShores(shores);
  }

  private scenery: Record<'whole' | 'squares', Mesh[]> = { whole: [], squares: [] };
  private squared = false;

  /**
   * The country round the city in squares, those out of sight left out: from the ground most of it is behind whoever
   * looks. From over the city nearly all of it shows, and one drawing is less work than ten.
   */
  inSquares(on: boolean): void {
    if (on === this.squared) return;
    this.squared = on;
    this.group.remove(...this.scenery.whole, ...this.scenery.squares);
    this.group.add(...this.scenery[on ? 'squares' : 'whole']);
  }

  /** The shores beyond the map that are drawn finer (`FINE_SHORE`): the islands', and the banks of the desert's river. */
  private buildShores(cells: [number, number][]): void {
    if (!cells.length) return;
    const { cut } = FINE_SHORE;
    const step = SCENERY_STEP / cut;
    const ground = this.world.ground;
    const at = new Map<number, number>();
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const c = new Color();
    const vertex = (i: number, j: number): number => {
      const key = j * SCENERY_RES * cut + i;
      let v = at.get(key);
      if (v === undefined) {
        v = pos.length / 3;
        at.set(key, v);
        const x = SCENERY_START + i * step;
        const z = SCENERY_START + j * step;
        const h = ground.fineAt(i, j);
        const slope =
          Math.hypot(ground.h(x + 8, z) - ground.h(x - 8, z), ground.h(x, z + 8) - ground.h(x, z - 8)) / 16;
        pos.push(x, h, z);
        this.colourAt(x, z, h, slope, this.forestAt(x, z), c);
        col.push(c.r, c.g, c.b);
      }
      return v;
    };
    for (const [ci, cj] of cells)
      for (let j = cj * cut; j < (cj + 1) * cut; j++)
        for (let i = ci * cut; i < (ci + 1) * cut; i++) {
          const a = vertex(i, j);
          const b = vertex(i + 1, j);
          const d = vertex(i, j + 1);
          const e = vertex(i + 1, j + 1);
          idx.push(a, d, b, b, d, e);
        }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, this.material);
    mesh.receiveShadow = true;
    mesh.name = 'terrain-shores';
    this.group.add(mesh);
  }

  update(time: number, photo = false, pixelRatio = 1): void {
    this.uniforms.uTime.value = time;
    const limit = limitLook(this.limitStrong, photo, pixelRatio);
    this.uniforms.uLimitPx.value = limit.px;
    this.uniforms.uLimitAlpha.value = limit.alpha;
    if (this.world.stats.weather.climate !== this.climate) this.recolour();
    // The town mask follows the roads, at most once a second while they change.
    if (this.urbanDirty && time - this.urbanAt > 1) this.buildUrban(time);
  }

  /** Another climate (the map editor's list): the ground takes its colours. */
  private recolour(): void {
    this.climate = this.world.stats.weather.climate;
    this.land = LAND_LOOK[this.world.stats.weather.climate];
    this.uniforms.uArid.value = this.land.arid ? 1 : 0;
    this.uniforms.uFarms.value = this.land.farms ? 1 : 0;
    this.uniforms.uFlats.value = this.land.flats ? 1 : 0;
    this.refresh({ minX: 0, minZ: 0, maxX: MAP_SIZE, maxZ: MAP_SIZE });
    const shores = (this.group.children as Mesh[]).filter((o) => o.name === 'terrain-shores');
    for (const old of [...this.scenery.whole, ...this.scenery.squares, ...shores]) {
      this.group.remove(old);
      old.geometry.dispose();
    }
    this.buildScenery();
  }

  /** Town roads the mask was last built from, by id: their type. */
  private urbanRoads = new Map<number, RoadTypeId>();

  /**
   * Roads changed: the town mask is stale if a town road came, went or changed type (a road's
   * state, closed for repairs or snowed on, doesn't move the town: a tornado changes dozens).
   */
  roadsChanged(ids: Iterable<number>): void {
    if (this.urbanDirty) return;
    const st = this.world.netState.segments;
    for (const id of ids) {
      const t = st.get(id)?.type;
      const town = t !== undefined && TOWN_ROADS.has(t) ? t : undefined;
      if (town !== this.urbanRoads.get(id)) {
        this.urbanDirty = true;
        return;
      }
    }
  }

  /** How near a road each 8 m of the map is: where the grass is tidy town grass, not country. */
  private buildUrban(time: number): void {
    this.urbanDirty = false;
    this.urbanAt = time;
    this.urbanRoads.clear();
    const d = this.urbanData;
    d.fill(0);
    const net = this.world.net;
    const r = Math.ceil(URBAN_REACH / URBAN_CELL);
    for (const [id, seg] of this.world.netState.segments) {
      // Town roads only: railways and motorways cross open country without taming it.
      if (!TOWN_ROADS.has(seg.type)) continue;
      this.urbanRoads.set(id, seg.type);
      const curve = net.curve(id);
      const steps = Math.max(1, Math.ceil(curve.length / 6));
      for (let k = 0; k <= steps; k++) {
        const pt = curve.pointAt((curve.length * k) / steps);
        const ci = Math.floor(pt.x / URBAN_CELL);
        const cj = Math.floor(pt.z / URBAN_CELL);
        for (let j = Math.max(0, cj - r); j <= Math.min(URBAN_RES - 1, cj + r); j++) {
          const dz = (j + 0.5) * URBAN_CELL - pt.z;
          for (let i = Math.max(0, ci - r); i <= Math.min(URBAN_RES - 1, ci + r); i++) {
            const dx = (i + 0.5) * URBAN_CELL - pt.x;
            const dd = dx * dx + dz * dz;
            if (dd >= URBAN_REACH * URBAN_REACH) continue;
            const v = (255 * (1 - Math.sqrt(dd) / URBAN_REACH)) | 0;
            const o = j * URBAN_RES + i;
            if (v > d[o]!) d[o] = v;
          }
        }
      }
    }
    this.uniforms.uUrban.value.needsUpdate = true;
  }
}

/** A tiling 256² texture of random bytes in four channels (deterministic). */
function noiseTexture(): DataTexture {
  const data = new Uint8Array(256 * 256 * 4);
  let h = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    data[i] = h & 255;
  }
  const t = new DataTexture(data, 256, 256, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

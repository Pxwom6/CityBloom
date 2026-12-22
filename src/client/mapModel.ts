/**
 * The land of a map as the new-city screen shows it (the 3D model on its table, `render/mapDiorama.ts`)
 * and what a player would want to know of it before founding a town: how much is flat, water and wood.
 * Read from the same generator the sim uses, so the model is the map they get. No drawing here.
 */
import {
  GRID_CELL,
  GRID_RES,
  HIGHWAY_CONNECT_X,
  MAP_SIZE,
  SHORE_HEIGHT,
  type MapPreset,
} from '../data/world';
import { PRESET_CLIMATE, type ClimateId } from '../data/climate';
import { TerrainGen, sampleHeights } from '../sim/terrain/generate';
import { unpackHeights, type MapData } from '../sim/terrain/customMap';

/** A map to show: its ground and forests by position (m), and where its roads come in. */
export interface MapSource {
  /** Changes whenever the land does. */
  key: string;
  height(x: number, z: number): number;
  /** Forest density, 0 to 1. */
  forest(x: number, z: number): number;
  highwayZ: number;
  railZ: number | null;
  climate: ClimateId;
  /** On a desert the generator laid out: how green it is there and how much of it is dry riverbed (0 to 1). */
  ground?(x: number, z: number): { green: number; wash: number } | null;
}

export function presetSource(seed: string, preset: MapPreset): MapSource {
  const gen = TerrainGen.create(seed, preset);
  return {
    key: `${preset}:${seed}`,
    height: (x, z) => gen.height(x, z),
    forest: (x, z) => gen.forestNoise(x, z),
    highwayZ: gen.params.highway.connectZ,
    railZ: null,
    climate: PRESET_CLIMATE[preset],
    ground: (x, z) => gen.desertGround(x, z),
  };
}

export function customSource(id: string, map: MapData): MapSource {
  const heights = unpackHeights(map.heights);
  return {
    key: `map:${id}`,
    height: (x, z) => sampleHeights(heights, x, z),
    forest: (x, z) => {
      const i = Math.min(GRID_RES - 1, Math.floor(x / GRID_CELL));
      const j = Math.min(GRID_RES - 1, Math.floor(z / GRID_CELL));
      return map.trees[j * GRID_RES + i]! / 255;
    },
    highwayZ: map.highwayZ,
    railZ: map.railZ,
    climate: map.climate,
  };
}

export interface MapFacts {
  /** Shares of the map, 0 to 1: land gentle enough to build on, water, and woods. */
  flat: number;
  water: number;
  forest: number;
  /** The highest ground (m above the water). */
  peak: number;
}

export interface MapGrid {
  /** Cells a side: heights are (n + 1)², forest n². */
  n: number;
  heights: Float32Array;
  forest: Float32Array;
  facts: MapFacts;
}

/** Ground steeper than this (rise over run) costs earthworks before a street is level. */
const GENTLE = 0.12;
/** Forest denser than this reads as woods. */
export const WOODED = 0.35;

/** Sample a map at `n` cells a side. */
export function mapGrid(src: MapSource, n: number): MapGrid {
  const step = MAP_SIZE / n;
  const w = n + 1;
  const heights = new Float32Array(w * w);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) heights[j * w + i] = src.height(i * step, j * step);
  const forest = new Float32Array(n * n);
  let flat = 0;
  let water = 0;
  let wood = 0;
  let peak = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = heights[j * w + i]!;
      const b = heights[j * w + i + 1]!;
      const c = heights[(j + 1) * w + i]!;
      const d = heights[(j + 1) * w + i + 1]!;
      const h = (a + b + c + d) / 4;
      const slope = Math.hypot(b + d - a - c, c + d - a - b) / (2 * step);
      peak = Math.max(peak, h);
      if (h < SHORE_HEIGHT) {
        water++;
        continue;
      }
      if (slope < GENTLE) flat++;
      // Woods stand on dry, not too steep ground, and thin out round the highway (as in the game).
      if (h < 1.6 || slope > 0.7) continue;
      const x = (i + 0.5) * step;
      const z = (j + 0.5) * step;
      const start = Math.min(
        1,
        Math.max(0, (Math.hypot(x - HIGHWAY_CONNECT_X, z - src.highwayZ) - 60) / 260),
      );
      const f = src.forest(x, z) * (0.3 + 0.7 * start * start * (3 - 2 * start));
      forest[j * n + i] = f;
      if (f > WOODED) wood++;
    }
  const cells = n * n;
  return {
    n,
    heights,
    forest,
    facts: { flat: flat / cells, water: water / cells, forest: wood / cells, peak },
  };
}

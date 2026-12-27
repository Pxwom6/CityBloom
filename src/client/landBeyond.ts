import { MAP_SIZE, type MapPreset } from '../data/world';
import { mapParams, type MapData } from '../sim/terrain/customMap';
import { TerrainGen, type TerrainParams } from '../sim/terrain/generate';
import { Noise2D, smoothstep } from '../sim/terrain/noise';
import { SCENERY_RES, SCENERY_START, SCENERY_STEP } from './drawnGround';

/** The page works on it this long at a time (ms) while it waits, so the loading screen goes on moving. */
const SLICE = 8;
/** What is known of a point: the generator's height, its forest, and the two noises its colour is mixed by. */
const PER = 4;

/** Two broad noises the ground's colours are mixed by, the same on every map (0 to 1). */
const colourNoise = new Noise2D('terrain-colour');
export const broadNoise = (x: number, z: number): number => colourNoise.fbm(x / 160, z / 160, 3) * 0.5 + 0.5;
export const patchNoise = (x: number, z: number): number =>
  colourNoise.fbm(x / 47 + 30, z / 47, 2) * 0.5 + 0.5;

/**
 * The country round the map at the points it is drawn by (`SCENERY_STEP` apart, 64,000 of them): more than a quarter
 * of all a page did between a city's arrival and its first picture, though the seed alone says what it is. So it is
 * begun as soon as the seed is known, while the page has nothing to do but wait for the sim (`ahead`), and each point
 * is worked out once. What isn't done when it is asked for is done then.
 */
export class LandBeyond {
  private known: Float64Array | null = null;
  /** How many points were known before anybody asked (`ahead`). */
  at = 0;
  private wanted = false;

  constructor(readonly gen: TerrainGen) {}

  /** A city's, before the sim has opened it, by what its save or its founding says of its ground. */
  static of(
    options: { seed: string; preset: MapPreset; terrain?: number },
    map?: MapData | null,
  ): LandBeyond {
    return new LandBeyond(
      map ? new TerrainGen(mapParams(map)) : TerrainGen.create(options.seed, options.preset, options.terrain),
    );
  }

  /** Is it the land these settings make? */
  isOf(params: TerrainParams): boolean {
    return JSON.stringify(this.gen.params) === JSON.stringify(params);
  }

  /** Is there nothing left to do? */
  get whole(): boolean {
    return this.at >= SCENERY_RES * SCENERY_RES;
  }

  /** Work on it while the page waits, until it is all known or somebody wants it. */
  ahead(): void {
    const turn = new MessageChannel();
    turn.port1.onmessage = () => {
      const end = performance.now() + SLICE;
      while (!this.wanted && !this.whole && performance.now() < end)
        for (const stop = this.at + 64; this.at < stop; this.at++) this.point(this.at);
      if (!this.wanted && !this.whole) turn.port2.postMessage(0);
      else turn.port1.close();
    };
    turn.port2.postMessage(0);
  }

  /** The generator's height at a point of the scenery's grid that isn't on the map (m). */
  height(k: number): number {
    return this.point(k)[k * PER]!;
  }
  /** How wooded it is there, 0 to 1. */
  forest(k: number): number {
    return this.point(k)[k * PER + 1]!;
  }
  /** `broadNoise` and `patchNoise` there. */
  broad(k: number): number {
    return this.point(k)[k * PER + 2]!;
  }
  patch(k: number): number {
    return this.point(k)[k * PER + 3]!;
  }

  /** Is a point of the grid off the map? */
  static off(k: number): boolean {
    const i = k % SCENERY_RES;
    const x = SCENERY_START + i * SCENERY_STEP;
    const z = SCENERY_START + ((k - i) / SCENERY_RES) * SCENERY_STEP;
    return x < 0 || z < 0 || x >= MAP_SIZE || z >= MAP_SIZE;
  }

  /** The city is here: no more of it ahead of its use. */
  want(): this {
    this.wanted = true;
    return this;
  }

  /** The scenery is built (it is only built once): two megabytes a phone can use. */
  forget(): void {
    this.known = null;
  }

  private point(k: number): Float64Array {
    const known = (this.known ??= new Float64Array(SCENERY_RES * SCENERY_RES * PER).fill(NaN));
    const o = k * PER;
    if (known[o] === known[o] || k >= SCENERY_RES * SCENERY_RES || !LandBeyond.off(k)) return known;
    const i = k % SCENERY_RES;
    const x = SCENERY_START + i * SCENERY_STEP;
    const z = SCENERY_START + ((k - i) / SCENERY_RES) * SCENERY_STEP;
    const h = this.gen.height(x, z);
    known[o] = h;
    known[o + 1] = h > 1.6 ? this.gen.forestNoise(x, z) * (1 - smoothstep(120, 220, h)) : 0;
    known[o + 2] = broadNoise(x, z);
    known[o + 3] = patchNoise(x, z);
    return known;
  }
}

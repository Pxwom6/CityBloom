import { Color } from 'three';
import type { ClimateId } from '../data/climate';
import type { TerrainGen } from '../sim/terrain/generate';
import { smoothstep } from '../sim/terrain/noise';
import { PAL } from './palette';

/**
 * How a land looks by its climate (City Life, feature 6): the ground's colours, the water's, the light on
 * them, and how far the year changes them. The four climates there have always been keep `PAL` and the light
 * as it is; the islands' warm sea and the desert have their own.
 */
export type GroundPalette = Record<
  | 'grassLight'
  | 'grassMid'
  | 'grassDark'
  | 'forestFloor'
  | 'meadow'
  | 'sand'
  | 'wetSand'
  | 'riverbed'
  | 'deepBed'
  | 'rock'
  | 'rockDark',
  Color
>;

/** Which trees stand where: a forest's own mix, palms and jungle, or palms by the water and cacti. */
export type Flora = 'forest' | 'tropical' | 'desert';

export interface LandLook {
  ground: GroundPalette;
  flora: Flora;
  /** The dry land's own ground: sand, scree and banded rock, with grass only where there is water. */
  arid: boolean;
  /** Farmland out in the country: fields and hedgerows on the open grass. */
  farms: boolean;
  /**
   * Beaches that run out nearly flat: the foam keeps to a few metres of the water's edge, and the sand the sim
   * counts as water (`SHORE_HEIGHT`) is drawn wet, so it is plain why nothing can be built on it.
   */
  flats: boolean;
  water: {
    shallow: Color;
    deep: Color;
    /** How much of it shows, looking straight down (0 to 1). */
    alpha: number;
    /** How deep the bed has its darkest colour (m): clear water shows the way down. */
    bed: number;
  };
  /** The sky's and the light's leaning by day (null: as drawn for every other land). */
  light: {
    zenith: Color;
    horizon: Color;
    /** How far each leans to it. */
    lean: number;
    sun: Color;
    sunLean: number;
    /** What the ground bounces up, whatever the season. */
    bounce: Color;
    /** How much paler and cooler the light of a low sun is (0 to 1), over ground already its colour. */
    pale: number;
  } | null;
  /**
   * What each season of the calendar looks like here, as a mix of spring's, summer's, autumn's and winter's
   * colours (null: as itself). Where it is always warm nothing goes bare.
   */
  seasons: [number, number, number, number][] | null;
}

const MILD: LandLook = {
  ground: PAL,
  flora: 'forest',
  arid: false,
  farms: true,
  flats: false,
  water: { shallow: PAL.water, deep: PAL.waterDeep, alpha: 0.72, bed: 5 },
  light: null,
  seasons: null,
};

const TROPICAL: LandLook = {
  ground: {
    grassLight: new Color('#a4d070'),
    grassMid: new Color('#82bd5f'),
    grassDark: new Color('#569c4a'),
    forestFloor: new Color('#4d9145'),
    meadow: new Color('#cfe07c'),
    sand: new Color('#f6e8c0'),
    wetSand: new Color('#e9dcb2'),
    // The sand under the shallows, shining up through them, and the dark of the deep.
    riverbed: new Color('#a5dccb'),
    deepBed: new Color('#1c5f86'),
    // (Coral limestone round the shores; the volcano's own rock is darker: `BASALT`.)
    rock: new Color('#cdbfa3'),
    rockDark: new Color('#a8977b'),
  },
  flora: 'tropical',
  arid: false,
  farms: false,
  flats: true,
  water: { shallow: new Color('#33bfcb'), deep: new Color('#1a86b8'), alpha: 0.5, bed: 11 },
  light: {
    zenith: new Color('#2f8fe8'),
    horizon: new Color('#cdf0f8'),
    lean: 0.45,
    sun: new Color('#fff6e2'),
    sunLean: 0.3,
    bounce: new Color('#8d9a62'),
    pale: 0.35,
  },
  seasons: [
    [0.35, 0.65, 0, 0],
    [0, 1, 0, 0],
    [0, 0.88, 0.12, 0],
    [0.05, 0.8, 0.15, 0],
  ],
};

const ARID: LandLook = {
  ground: {
    grassLight: new Color('#ecd7b0'),
    grassMid: new Color('#dfbe90'),
    grassDark: new Color('#cf8a5a'),
    forestFloor: new Color('#d3b67c'),
    meadow: new Color('#d09c70'),
    sand: new Color('#ecd9a6'),
    wetSand: new Color('#c4a877'),
    riverbed: new Color('#8f8a63'),
    deepBed: new Color('#4c6a5c'),
    rock: new Color('#c06a45'),
    rockDark: new Color('#9a4c35'),
  },
  flora: 'desert',
  arid: true,
  // (On the river's narrow green the hedgerows were a few stray lines, like seams in the grass.)
  farms: false,
  flats: false,
  water: { shallow: new Color('#4aa79a'), deep: new Color('#2a7583'), alpha: 0.74, bed: 5 },
  light: {
    zenith: new Color('#3b86dc'),
    horizon: new Color('#f6e3c4'),
    lean: 0.5,
    sun: new Color('#ffeccb'),
    sunLean: 0.45,
    bounce: new Color('#b98d5e'),
    pale: 1,
  },
  seasons: [
    [0.45, 0.45, 0.1, 0],
    [0, 0.6, 0.4, 0],
    [0, 0.55, 0.45, 0],
    [0.15, 0.7, 0.15, 0],
  ],
};

export const LAND_LOOK: Record<ClimateId, LandLook> = {
  temperate: MILD,
  maritime: MILD,
  continental: MILD,
  alpine: MILD,
  tropical: TROPICAL,
  arid: ARID,
};

/** A season's weights as this land wears them (a nuclear winter, `winter` 0 to 1, is winter everywhere). */
export function landSeason(
  look: LandLook,
  season: readonly number[],
  winter: number,
): [number, number, number, number] {
  const out: [number, number, number, number] = [0, 0, 0, 0];
  if (!look.seasons) return [season[0]!, season[1]!, season[2]!, season[3]!];
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) out[k] = out[k]! + season[i]! * look.seasons[i]![k]!;
  return out.map((v, k) => v + (season[k]! - v) * winter) as [number, number, number, number];
}

/** The colours of a desert's green strip, the grass by its river. */
export const OASIS = { light: new Color('#a9cf6d'), mid: new Color('#86b653'), wood: new Color('#6a9a4a') };
/** The islands' old volcano, high on its cone. */
export const BASALT = new Color('#7d7268');
/** A dry riverbed's pale silt, and the red a mesa sheds round its foot. */
export const WASH = new Color('#e3d2b2');
export const SCREE = new Color('#d08a5c');
/** The dunes: pale on their long backs, and in their own shade down the steep side. */
export const DUNE = { back: new Color('#f3dfb6'), lee: new Color('#cda06a') };

const ground = { green: 0, wash: 0, dunes: 0 };
/**
 * What the desert's ground is at a point `h` m up: how green it is, how much of it is dry riverbed or dunes. On a
 * desert the generator laid out it asks the generator; on a player's own map, low ground is green.
 */
export function desertGround(
  gen: TerrainGen,
  x: number,
  z: number,
  h: number,
): { green: number; wash: number; dunes: number } {
  const own = gen.desertGround(x, z);
  ground.wash = own?.wash ?? 0;
  ground.dunes = gen.params.custom ? 0 : (own?.dunes ?? 0);
  ground.green = own && !gen.params.custom ? own.green : (1 - smoothstep(3.4, 5, h)) * (1 - ground.wash);
  return ground;
}

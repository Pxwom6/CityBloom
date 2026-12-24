import { deflateSync, inflateSync } from 'fflate';
import { MAP_WIRE, readHead, writeHead, type MapHead } from '../../relay/mapWire';
import { GRID_RES, HEIGHT_RES } from '../data/world';
import { sealSeed } from '../sim/rng';
import {
  MAP_FORMAT,
  MAP_MAX_HEIGHT,
  MAP_MIN_HEIGHT,
  checkMap,
  validMap,
  type MapData,
} from '../sim/terrain/customMap';

/**
 * A map as it travels under a code (docs/plans/map-codes.md): the head (`relay/mapWire.ts`), then the ground.
 * Each height is kept as what its neighbours to the left, above and between don't already say, low bytes
 * apart from high ones, then the woods, ore and oil likewise; deflated it is about 60 KB, two thirds of a
 * `.citymap` file. The map's name isn't in it, and its seed goes sealed.
 */
const N = HEIGHT_RES;
const G = GRID_RES;
const CELLS = N * N;
const LAYER = G * G;
/** A map's ground always unpacks to this many bytes: anything else isn't one. */
export const GROUND_BYTES = 2 * CELLS + 3 * LAYER;

/** What the three neighbours already passed lead one to expect at (i, j). */
const expected = (a: ArrayLike<number>, w: number, i: number, j: number): number => {
  const k = j * w + i;
  if (!i) return j ? a[k - w]! : 0;
  return j ? a[k - 1]! + a[k - w]! - a[k - w - 1]! : a[k - 1]!;
};

/** Heights in centimetres, from their deltas (`packHeights`). */
function centimetres(packed: Int16Array): Int32Array {
  const out = new Int32Array(CELLS);
  let above = 0;
  for (let j = 0; j < N; j++) {
    above += packed[j * N]!;
    let v = above;
    out[j * N] = v;
    for (let i = 1; i < N; i++) out[j * N + i] = v += packed[j * N + i]!;
  }
  return out;
}

/** The ground's bytes, or null for one no brush makes: a step too sheer for the two bytes it has. */
function ground(map: MapData): Uint8Array | null {
  const out = new Uint8Array(GROUND_BYTES);
  const cm = centimetres(map.heights);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const d = cm[k]! - expected(cm, N, i, j);
      // Small steps up and down are both small numbers: 0, -1, 1, -2, 2 …
      const u = (d << 1) ^ (d >> 31);
      if (u > 0xffff) return null;
      out[k] = u;
      out[CELLS + k] = u >>> 8;
    }
  [map.trees, map.ore, map.oil].forEach((layer, n) => {
    const at = 2 * CELLS + n * LAYER;
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) out[at + j * G + i] = layer[j * G + i]! - expected(layer, G, i, j);
  });
  return out;
}

/** FNV-1a over bytes. */
function sumOf(bytes: Uint8Array): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i]!, 0x01000193);
  return h >>> 0;
}

const headOf = (map: MapData, sum: number): MapHead => ({
  land: map.preset,
  climate: map.climate,
  highwayZ: map.highwayZ,
  railZ: map.railZ,
  seal: sealSeed(map.seed).slice(1),
  sum,
});

/**
 * Pack a map to share: the same land packs to the same bytes, whatever it is called. Null for one with
 * more drawn on it than a code can carry (its file still can).
 */
export function packMap(map: MapData): Uint8Array | null {
  const raw = ground(map);
  if (!raw) return null;
  const body = deflateSync(raw, { level: 9 });
  if (MAP_WIRE.head + body.length > MAP_WIRE.bytes) return null;
  const out = new Uint8Array(MAP_WIRE.head + body.length);
  out.set(writeHead(headOf(map, sumOf(raw))));
  out.set(body, MAP_WIRE.head);
  return out;
}

/**
 * A map's land as 16 hex digits: the same for two maps that play the same, whatever they are called. What
 * a mate gets has the same as what was shared.
 */
export function landHash(map: MapData): string {
  const sum = sumOf(ground(map) ?? new Uint8Array(map.heights.slice().buffer));
  return [sum, sumOf(writeHead(headOf(map, sum)))].map((v) => v.toString(16).padStart(8, '0')).join('');
}

/** What a received map is called until whoever got it says. */
export const FRIENDS_MAP = 'A friend’s map';

/**
 * Unpack a map somebody else sent, trusting nothing: the head, exactly as many bytes of ground as a map
 * has (it is never unpacked into more), its checksum, every height one the game allows, and the game's own
 * two checks. Null if any of it is wrong, or the map can't be played.
 */
export function unpackMap(bytes: Uint8Array): MapData | null {
  const head = readHead(bytes);
  if (!head) return null;
  let raw: Uint8Array;
  try {
    // (One byte to spare, so ground that goes on too long shows as too long.)
    raw = inflateSync(bytes.subarray(MAP_WIRE.head), { out: new Uint8Array(GROUND_BYTES + 1) });
  } catch {
    return null;
  }
  if (raw.length !== GROUND_BYTES || sumOf(raw) !== head.sum) return null;
  const cm = new Int32Array(CELLS);
  const heights = new Int16Array(CELLS);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const u = raw[k]! | (raw[CELLS + k]! << 8);
      const v = expected(cm, N, i, j) + ((u >>> 1) ^ -(u & 1));
      if (v < MAP_MIN_HEIGHT * 100 || v > MAP_MAX_HEIGHT * 100) return null;
      cm[k] = v;
      heights[k] = v - (i ? cm[k - 1]! : j ? cm[k - N]! : 0);
    }
  const layer = (n: number): Uint8Array => {
    const out = new Uint8Array(LAYER);
    const at = 2 * CELLS + n * LAYER;
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) out[j * G + i] = raw[at + j * G + i]! + expected(out, G, i, j);
    return out;
  };
  const map: MapData = {
    format: MAP_FORMAT,
    name: FRIENDS_MAP,
    seed: `=${head.seal}`,
    preset: head.land,
    climate: head.climate,
    heights,
    trees: layer(0),
    ore: layer(1),
    oil: layer(2),
    highwayZ: head.highwayZ,
    railZ: head.railZ,
  };
  return validMap(map) && checkMap(map).ok ? map : null;
}

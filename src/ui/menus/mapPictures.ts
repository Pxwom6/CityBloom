import { customSource, presetSource, type MapSource } from '../../client/mapModel';
import { readMap, type MapInfo } from '../../client/maps';
import { PRESET_CLIMATE } from '../../data/climate';
import { HEIGHT_RES, HEIGHT_STEP, type MapPreset } from '../../data/world';
import { MapDiorama } from '../../render/mapDiorama';
import { TerrainGen } from '../../sim/terrain/generate';
import { autoRailZ } from '../../sim/terrain/customMap';

/**
 * What the map editor's start shows (the menu refresh): the ground a new map begins from, as the editor
 * will lay it, and pictures of the player's own maps for their cards.
 */

/** The meadow's height (m) in the editor's flat map (`mapFromGenerator`). */
const MEADOW = 6;
/** The generator's land under a flat map: it says where the highway comes in. */
export const FLAT_PRESET: MapPreset = 'lakes';
/** How far in from the west edge a railway's way in is looked for (samples of the height map). */
const RAIL_REACH = 24;

/** Where the editor will bring a railway in, given the ground's height; only the west edge is sampled. */
function railInto(height: (x: number, z: number) => number, highwayZ: number): number | null {
  const heights = new Float32Array(HEIGHT_RES * HEIGHT_RES);
  for (let j = 0; j < HEIGHT_RES; j++)
    for (let i = 0; i < RAIL_REACH; i++)
      heights[j * HEIGHT_RES + i] = height(i * HEIGHT_STEP, j * HEIGHT_STEP);
  return autoRailZ(heights, highwayZ);
}

/** A new map from the generator's land, with the way in for a railway the editor gives it. */
export function editorSource(seed: string, preset: MapPreset): MapSource {
  const src = presetSource(seed, preset);
  return { ...src, railZ: railInto(src.height, src.highwayZ) };
}

/** Flat meadow: no hills, water or woods, only the ways in. */
export function flatSource(seed: string): MapSource {
  const highwayZ = TerrainGen.create(seed, FLAT_PRESET).params.highway.connectZ;
  const height = () => MEADOW;
  return {
    key: `flat:${seed}`,
    height,
    forest: () => 0,
    highwayZ,
    railZ: railInto(height, highwayZ),
    climate: PRESET_CLIMATE[FLAT_PRESET],
  };
}

/** Pictures of the player's own maps, by map and when it was saved: an edited one is drawn afresh. */
const pictures = new Map<string, string>();
const keyOf = (m: MapInfo) => `${m.id}@${m.savedAt}`;
export const ownMapPicture = (m: MapInfo): string | null => pictures.get(keyOf(m)) ?? null;

/**
 * Draw the maps that have no picture yet, one at a time so the page keeps answering, with a small view
 * of its own that's put away after the last. Returns how to stop it.
 */
export function drawOwnMaps(maps: MapInfo[], shadows: boolean, onPicture: () => void): () => void {
  const waiting = maps.filter((m) => !pictures.has(keyOf(m)));
  let view: MapDiorama | null = null;
  let stopped = false;
  const stop = () => {
    stopped = true;
    view?.dispose();
    view = null;
  };
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
  void (async () => {
    if (!waiting.length) return;
    // The land on the table and the cards beside it come first.
    await pause(700);
    for (const m of waiting) {
      const map = await readMap(m.id).catch(() => null);
      if (stopped) return;
      if (!map) continue;
      try {
        view ??= new MapDiorama(document.createElement('canvas'), { detail: 112, shadows, still: true });
        pictures.set(keyOf(m), view.picture(customSource(keyOf(m), map), 408, 200));
      } catch {
        // No 3D to spare here: the cards keep their drawn sign.
        break;
      }
      onPicture();
      await pause(60);
      if (stopped) return;
    }
    stop();
  })();
  return stop;
}

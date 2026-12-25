import { FLASH_FLOOD } from '../../data/climate';
import { DISASTERS } from '../../data/balance';
import { MAP_SIZE } from '../../data/world';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import { TICKS_PER_HOUR } from '../time';
import { BState } from '../world/buildings';
import { floodPeak, startDisaster, waterDistanceAt } from './disasters';

/**
 * Flash floods (City Life, feature 6): in the desert a storm over the mesas sends water down a dry riverbed
 * some hours later. The storm is the warning: the player is told where and when, and what stands in the
 * riverbed and on the river's low banks gets wet, for a few hours. Only in an arid climate, with disasters
 * on. The dice are its own, from the city's seed and the hour, so no other draw is ever moved.
 */

/** A flood on its way (`WeatherState.flash`; absent with none). */
export interface FlashFlood {
  /** Tick the water comes. */
  at: number;
  /** Where it will be deepest, and how high it will stand (terrain height, m). */
  x: number;
  z: number;
  level: number;
  /** Over the low ground by the water, on a map without a dry riverbed (a player's own). */
  shore?: true;
}

/**
 * Where a flood would run: down one of the generated desert's dry riverbeds, or, on a map without any (a
 * player's own), by one of the homes nearest the water. Null where there is neither.
 */
function course(sim: Sim, rng: Rng): { x: number; z: number; shore?: true } | null {
  const reach = DISASTERS.flood.maxWaterDistance - 30;
  const spots: { x: number; z: number }[] = [];
  const land = sim.terrain.gen.params.land;
  if (land?.kind === 'desert')
    for (const w of land.washes) {
      // The point farthest up the riverbed that still counts as near water: most of it lies within reach.
      let spot: { x: number; z: number } | null = null;
      for (let i = w.points.length - 1; i >= 0; i--) {
        const [x, z] = w.points[i]!;
        if (x < 0 || z < 0 || x > MAP_SIZE || z > MAP_SIZE) continue;
        if (waterDistanceAt(sim, x, z) > reach) break;
        spot = { x: Math.round(x), z: Math.round(z) };
      }
      if (spot) spots.push(spot);
    }
  if (spots.length) return rng.pick(spots);
  const near = [...sim.state.buildings.values()]
    .filter((b) => b.state === BState.Active && waterDistanceAt(sim, b.x, b.z) < reach - 30)
    .sort((a, b) => a.id - b.id);
  if (!near.length) return null;
  const home = rng.pick(near);
  const at = { x: Math.round(home.x), z: Math.round(home.z) };
  return land?.kind === 'desert' ? at : { ...at, shore: true };
}

/** A storm has broken over an arid land (`strength` 0 to 1): water may be on its way. */
export function flashWarning(sim: Sim, strength: number): void {
  const s = sim.state;
  if (!s.options.disasters || s.options.editor || s.weather.flash) return;
  if (s.totals.population < DISASTERS.minPopulation || strength < FLASH_FLOOD.strength) return;
  const rng = Rng.fromSeed(`${s.options.seed}:flash:${s.tick}`);
  if (!rng.chance(FLASH_FLOOD.chance)) return;
  const at = course(sim, rng);
  if (!at) return;
  const [lo, hi] = FLASH_FLOOD.level;
  // (Those are the generated desert's heights. By other water it stands as high as any flood there would, and
  // where that is under the ground it was to wet, there is none: a warning came, and nobody got their feet wet.)
  const peak = at.shore ? floodPeak(sim, at.x, at.z) : 0;
  if (at.shore && sim.terrain.heightAt(at.x, at.z) >= peak) return;
  const hours = FLASH_FLOOD.hours[0] + rng.int(FLASH_FLOOD.hours[1] - FLASH_FLOOD.hours[0] + 1);
  s.weather.flash = {
    at: s.tick + hours * TICKS_PER_HOUR,
    ...at,
    level: Math.round((peak || lo + (hi - lo) * Math.min(1, strength * (0.8 + 0.4 * rng.next()))) * 10) / 10,
  };
  const info = { hours, x: at.x, z: at.z, ...(at.shore ? { shore: 1 } : {}) };
  sim.events.push({ kind: 'flashFlood', id: 0, info });
}

/** Hourly: the water a warning told of arrives. */
export function flashHour(sim: Sim): void {
  const w = sim.state.weather;
  const f = w.flash;
  if (!f || sim.state.tick < f.at) return;
  delete w.flash;
  startDisaster(sim, 'flood', { x: f.x, z: f.z }, { size: f.level, quick: true });
}

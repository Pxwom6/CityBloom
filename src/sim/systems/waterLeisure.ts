import { BEACH } from '../../data/waterLife';
import { GRID_CELL, GRID_RES, SHORE_HEIGHT } from '../../data/world';
import { fail, ok, type CommandResult } from '../commands';
import { formatInt } from '../dmath';
import type { Vec2 } from '../geom';
import type { Sim } from '../sim';
import type { Building } from '../world/buildings';
import { civicDef } from '../world/civic';
import { cellsNearPath } from './districts';

/**
 * Leisure on the shore (City Life, feature 4; docs/plans/city-life-parts.md): the beach the player paints,
 * the marina and the fishing pier.
 *
 * The beach is kept as districts are: a byte for each 16 m raster cell (`SimState.beach`; 1: beach). It is
 * painted with the same brush, undone cell by cell, and read in one look by land value and mood. Unlike
 * districts it is absent until the first cell is painted, and goes again with the last.
 *
 * What is here now: painting it, and the places the other systems will ask it what it does. Those answers
 * (`waterVisitors`, `beachMood`, `shoreValue`) are nothing yet, and feature 4's to write.
 */
export function emptyBeach(): Uint8Array {
  return new Uint8Array(GRID_RES * GRID_RES);
}

/** Beach cells painted. */
export function beachCells(cells: Uint8Array | undefined): number {
  let n = 0;
  if (cells) for (const v of cells) if (v) n++;
  return n;
}

/** Could this raster cell be a beach: low, gentle ground by open water? */
export function sandyCell(sim: Sim, k: number): boolean {
  const x = ((k % GRID_RES) + 0.5) * GRID_CELL;
  const z = (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL;
  const h = sim.terrain.heightAt(x, z);
  return (
    h >= SHORE_HEIGHT &&
    h <= BEACH.maxHeight &&
    sim.waterDist()[k]! <= BEACH.reach &&
    sim.terrain.slopeAt(x, z) <= BEACH.maxSlope
  );
}

/** Paint a beach along a shore, or take it up (`paintBeach`). */
export function paintBeach(
  sim: Sim,
  on: boolean,
  area: { kind: 'brush'; points: Vec2[]; radius: number },
  dryRun: boolean,
): CommandResult {
  const s = sim.state;
  if (
    area?.kind !== 'brush' ||
    !area.points?.length ||
    !(area.radius >= BEACH.brush.min && area.radius <= BEACH.brush.max)
  )
    return fail('Invalid brush');
  if (on && !sim.isUnlocked(BEACH.unlockPopulation))
    return fail(`Unlocks at ${formatInt(BEACH.unlockPopulation)} residents`);
  const near = cellsNearPath(area.points, area.radius);
  const at = area.points[0]!;
  if (!on) {
    const cells = near.filter((k) => s.beach?.[k]);
    if (!cells.length) return fail('No beach here', { at });
    if (dryRun) return ok(0, { info: { cells: cells.length } });
    for (const k of cells) s.beach![k] = 0;
    if (!beachCells(s.beach)) delete s.beach;
    sim.beachChanged();
    return ok(0, { info: { cells: cells.length } });
  }
  const sandy = near.filter((k) => sandyCell(sim, k));
  if (!sandy.length) return fail('A beach needs low ground along the water', { at });
  const cells = sandy.filter((k) => !s.beach?.[k]);
  if (!cells.length) return fail('Already a beach', { at });
  const cost = cells.length * BEACH.cost;
  if (!s.options.sandbox && s.treasury < cost) return fail('Not enough money', { at });
  if (dryRun) return ok(cost, { info: { cells: cells.length } });
  const beach = (s.beach ??= emptyBeach());
  for (const k of cells) beach[k] = 1;
  sim.spend(cost, 'beaches');
  sim.beachChanged();
  return ok(cost, { info: { cells: cells.length } });
}

// ---------------------------------------------------------------- the slot (feature 4 writes this)

/** Every game hour, before the visitors are counted, only in a city with a beach. */
export function waterHour(_sim: Sim): void {}

// ---------------------------------------------------------------- what the other systems read

/** Visitors a day the marina, the fishing pier and the beach bring (`specialisationsHour`). */
export function waterVisitors(_sim: Sim): number {
  return 0;
}

/** The lift to a home's mood from a beach near it (`happinessFactors`), or 0. */
export function beachMood(_sim: Sim, _b: Building): number {
  return 0;
}

/** What the beach adds to each raster cell's land value (`updateLandValue`), or null for nothing. */
export function shoreValue(_sim: Sim): Float32Array | null {
  return null;
}

/** The beach's care a month at 100 % funding (`monthlyRates`, the `beaches` line). */
export function beachUpkeep(sim: Sim): number {
  return beachCells(sim.state.beach) * BEACH.upkeep;
}

// ---------------------------------------------------------------- for the page

/** The `water` query: what the city has on its water. */
export interface WaterReport {
  /** Ferry piers, lines running and riders a day on them all. */
  piers: number;
  lines: number;
  riders: number;
  beach: number;
  marinas: number;
  fishingPiers: number;
}

export function waterReport(sim: Sim): WaterReport {
  const count = (f: (d: ReturnType<typeof civicDef>) => boolean) => {
    let n = 0;
    for (const c of sim.state.civics.values()) if (f(civicDef(c))) n++;
    return n;
  };
  const lines = sim.lines().filter((l) => l.mode === 'ferry');
  return {
    piers: count((d) => !!d.ferry),
    lines: lines.length,
    riders: lines.reduce((n, l) => n + (sim.state.transit.riders.get(l.depot) ?? 0), 0),
    beach: beachCells(sim.state.beach),
    marinas: count((d) => d.leisure?.kind === 'marina'),
    fishingPiers: count((d) => d.leisure?.kind === 'fishingpier'),
  };
}

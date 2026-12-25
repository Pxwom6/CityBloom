import { DISASTERS } from '../../data/balance';
import { floodLevel } from './disasters';
import { fundingPct } from './economy';
import { BEACH, MOORINGS, SHORE_VISITORS } from '../../data/waterLife';
import { GRID_CELL, GRID_RES, SHORE_HEIGHT } from '../../data/world';
import { fail, ok, type CommandResult } from '../commands';
import { DMath, formatInt } from '../dmath';
import { pointRectDistance, type Vec2 } from '../geom';
import type { Sim } from '../sim';
import { hourOfDay } from '../time';
import { footprint, type Building } from '../world/buildings';
import { civicDef, civicOnline, civicRect, type Civic } from '../world/civic';
import { cellsNearPath } from './districts';
import { ferryWays } from './ferries';
import { parkHere } from './themePark';
import { parkShare, seasonAt, type WeatherState } from './weather';

/**
 * Leisure on the shore (City Life, feature 4; docs/plans/city-life-parts.md): the beach the player paints,
 * the marina and the fishing pier.
 *
 * The beach is kept as districts are: a byte for each 16 m raster cell (`SimState.beach`; 1: beach). It is
 * painted with the same brush, undone cell by cell, and read in one look by land value and mood. Unlike
 * districts it is absent until the first cell is painted, and goes again with the last.
 *
 * What it does the other systems ask it (`waterVisitors`, `beachMood`, `shoreValue`). A road or a building over
 * the sand takes those cells out of use without unpainting them, and dirty water closes the ones it reaches
 * (`beachUse`); the hour's count of both is kept in `SimState.shore`.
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
  return sandyAt((x, z) => sim.terrain.heightAt(x, z), k);
}

/** The same of any ground, for the page's brush: the middle dry, low and gentle, and a cell beside it water. */
export function sandyAt(heightAt: (x: number, z: number) => number, k: number): boolean {
  const i = k % GRID_RES;
  const j = Math.floor(k / GRID_RES);
  const x = (i + 0.5) * GRID_CELL;
  const z = (j + 0.5) * GRID_CELL;
  const h = heightAt(x, z);
  if (h < SHORE_HEIGHT || h > BEACH.maxHeight) return false;
  const dx = heightAt(x + 4, z) - heightAt(x - 4, z);
  const dz = heightAt(x, z + 4) - heightAt(x, z - 4);
  if (DMath.hypot(dx, dz) / 8 > BEACH.maxSlope) return false;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      if ((!a && !b) || i + a < 0 || j + b < 0 || i + a >= GRID_RES || j + b >= GRID_RES) continue;
      if (heightAt(x + a * GRID_CELL, z + b * GRID_CELL) < SHORE_HEIGHT) return true;
    }
  return false;
}

/** Why the brush finds no sand at a point, in plain words. */
function notSandy(sim: Sim, at: Vec2): string {
  const i = Math.max(0, Math.min(GRID_RES - 1, Math.floor(at.x / GRID_CELL)));
  const j = Math.max(0, Math.min(GRID_RES - 1, Math.floor(at.z / GRID_CELL)));
  if (sim.terrain.heightAt(at.x, at.z) < SHORE_HEIGHT)
    return 'That is water: a beach goes on the land beside it';
  if (sim.waterDist()[j * GRID_RES + i]! > 2.9 * GRID_CELL) return 'Too far from the water for a beach';
  return 'Too high or too steep for a beach: it needs low ground along the water';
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
  const shore = near.filter((k) => {
    const c = middle(k);
    return sandyCell(sim, k) && !parkHere(sim, c.x, c.z);
  });
  if (!shore.length) return fail(notSandy(sim, at), { at });
  // (Not under a street or a building: it was paid for, and kept up, and nobody could lie on it.)
  const { net, bldHash, civHash, state } = sim;
  const { buildings, civics } = state;
  const sandy = shore.filter((k) => !builtUpon({ net, bldHash, civHash, buildings, civics }, k));
  if (!sandy.length) return fail('A street or a building stands on that sand', { at });
  const cells = sandy.filter((k) => !s.beach?.[k]);
  if (!cells.length) return fail('Already a beach', { at });
  const cost = cells.length * BEACH.cost;
  if (!s.options.sandbox && s.treasury < cost) return fail('Not enough money', { at });
  if (dryRun) return ok(cost, { info: { cells: cells.length } });
  const beach = (s.beach ??= emptyBeach());
  for (const k of cells) {
    beach[k] = 1;
    // Trees don't grow on it.
    if (!s.trees[k]) continue;
    s.trees[k] = 0;
    sim.markTreesDirty(k);
  }
  sim.spend(cost, 'beaches');
  sim.beachChanged();
  return ok(cost, { info: { cells: cells.length } });
}

// ---------------------------------------------------------------- what is kept

/**
 * What the shore remembers (`SimState.shore`): made by the first hour that has something to keep, and gone
 * again when a city that never had a ferry has no beach either.
 */
export interface ShoreState {
  /** The tick the city's first ferry sailed. */
  sailed?: number;
  /** Dirty water has emptied the beach. */
  foul?: true;
  /** Beach cells in use at the last hour's look, and those dirty water has closed. (The rest are built over.) */
  open: number;
  dirty: number;
}

/** A save's own figures, or nothing if they aren't any (`readSaveFile`). */
export function repairShore(v: unknown): ShoreState | undefined {
  const o = v as ShoreState | null;
  const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
  if (!o || typeof o !== 'object' || !whole(o.open) || !whole(o.dirty)) return undefined;
  return {
    ...(whole(o.sailed) ? { sailed: o.sailed } : {}),
    ...(o.foul === true ? { foul: true as const } : {}),
    open: o.open,
    dirty: o.dirty,
  };
}

// ---------------------------------------------------------------- the weather and the clock

type Sky = Pick<WeatherState, 'kind' | 'strength' | 'temp'>;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** The time of day on the sand: 0 at night, 1 from late morning to teatime. */
function daytime(hour: number): number {
  return clamp01(Math.min((hour - BEACH.from) / 4, (BEACH.to - hour) / 4));
}

/** How much of a crowd the sky lets out, 0 to 1. */
function fair(w: Sky): number {
  const [light, heavy] = BEACH.rain as [number, number];
  if (w.kind === 'storm' || w.kind === 'snow') return 0;
  if (w.kind === 'rain') return light + (heavy - light) * w.strength;
  if (w.kind === 'fog') return BEACH.fog;
  return 1;
}

/** How full a clean beach is, 0 to 1: the thermometer, the sky and the clock. The page draws it from the same. */
export function beachCrowd(w: Sky, hour: number): number {
  const warm = w.kind === 'heat' ? 1 : clamp01((w.temp - BEACH.cool) / (BEACH.warm - BEACH.cool));
  return warm * fair(w) * daytime(hour);
}

/** What part of its fine-day crowd one of the shore's buildings has now. */
export function shoreCrowd(kind: 'marina' | 'fishingpier', w: Sky, hour: number): number {
  const least = SHORE_VISITORS[kind];
  // (Nobody fishes in a storm.)
  if (kind === 'fishingpier') return w.kind === 'storm' ? 0 : daytime(hour) * Math.max(least, fair(w));
  return least + (1 - least) * beachCrowd(w, hour);
}

// ---------------------------------------------------------------- the sand in use

const middle = (k: number): Vec2 => ({
  x: ((k % GRID_RES) + 0.5) * GRID_CELL,
  z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL,
});

/** The town as the sim and the page both keep it: enough to say what stands on a stretch of sand. */
interface Town {
  net: Pick<Sim['net'], 'segHash' | 'curve' | 'halfWidth'>;
  bldHash: Sim['bldHash'];
  civHash: Sim['civHash'];
  buildings: ReadonlyMap<number, Parameters<typeof footprint>[0]>;
  civics: ReadonlyMap<number, Parameters<typeof civicRect>[0]>;
}

const underRoad = (net: Town['net'], at: Vec2): boolean => {
  for (const id of net.segHash.queryPoint(at.x, at.z, 6))
    if (net.curve(id).project(at).d < net.halfWidth(id) + 4) return true;
  return false;
};

/** Is a building over a point? */
function underBuilding({ bldHash, buildings }: Pick<Town, 'bldHash' | 'buildings'>, at: Vec2): boolean {
  for (const id of bldHash.queryPoint(at.x, at.z, 4))
    if (pointRectDistance(at, footprint(buildings.get(id)!)) < 4) return true;
  return false;
}

/** Is a cell taken: is there a road, a home or a building of the city's over its middle? */
export function builtUpon(w: Town, k: number): boolean {
  const at = middle(k);
  if (underRoad(w.net, at) || underBuilding(w, at)) return true;
  for (const id of w.civHash.queryPoint(at.x, at.z, 4))
    if (pointRectDistance(at, civicRect(w.civics.get(id)!)) < 4) return true;
  return false;
}

const roads = new WeakMap<Sim, { beach: number; roads: number; under: Set<number> }>();

/** The painted cells with a road over their middle: found again only when the sand or a road has changed. */
function underRoads(sim: Sim): Set<number> {
  const had = roads.get(sim);
  if (had && had.beach === sim.beachEdits && had.roads === sim.roadEdits) return had.under;
  const under = new Set<number>();
  sim.state.beach?.forEach((v, k) => {
    if (v && underRoad(sim.net, middle(k))) under.add(k);
  });
  roads.set(sim, { beach: sim.beachEdits, roads: sim.roadEdits, under });
  return under;
}

const banks = new WeakMap<Sim, { beach: number; ground: number; gone: Set<number> }>();

/**
 * The painted cells that are no beach any more: their ground was raised out of reach of the water. Out of use
 * without being unpainted, as under a road: put back, the sand is where it was.
 */
function reshaped(sim: Sim): Set<number> {
  const had = banks.get(sim);
  if (had && had.beach === sim.beachEdits && had.ground === sim.terrainEdits) return had.gone;
  const gone = new Set<number>();
  sim.state.beach?.forEach((v, k) => {
    if (v && !sandyCell(sim, k)) gone.add(k);
  });
  banks.set(sim, { beach: sim.beachEdits, ground: sim.terrainEdits, gone });
  return gone;
}

/** The painted cells with a civic building over their middle (there are far fewer of those than of cells). */
function underCivics(sim: Sim): Set<number> {
  const under = new Set<number>();
  const beach = sim.state.beach!;
  for (const c of sim.state.civics.values()) {
    const rect = civicRect(c);
    const r = DMath.hypot(rect.hw, rect.hd) + 4;
    const i0 = Math.max(0, Math.floor((c.x - r) / GRID_CELL));
    const i1 = Math.min(GRID_RES - 1, Math.floor((c.x + r) / GRID_CELL));
    const j0 = Math.max(0, Math.floor((c.z - r) / GRID_CELL));
    const j1 = Math.min(GRID_RES - 1, Math.floor((c.z + r) / GRID_CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * GRID_RES + i;
        if (beach[k] && pointRectDistance(middle(k), rect) < 4) under.add(k);
      }
  }
  return under;
}

/** The sewage outflows, in id order. */
function outflows(sim: Sim): Civic[] {
  const out: Civic[] = [];
  for (const c of sim.state.civics.values()) {
    const d = civicDef(c);
    if (d.output?.sewage && d.nearWater !== undefined && d.groundPollution) out.push(c);
  }
  return out.sort((a, b) => a.id - b.id);
}

/** The floods over the city now, and how high each stands. */
function floods(sim: Sim): { x: number; z: number; level: number }[] {
  const { disasters, tick } = sim.state;
  return disasters
    .filter((d) => d.kind === 'flood')
    .map((d) => ({ x: d.x, z: d.z, level: floodLevel(d, tick) }))
    .filter((f) => f.level > 0);
}

/** The painted cells by how they are. */
export interface BeachUse {
  open: number[];
  /** Closed by dirty water. */
  dirty: number[];
  /** Built over, or no longer on a shore. */
  built: number[];
  /** Under a flood: nobody lies on it until the water has gone down. */
  flooded: number[];
}

export function beachUse(sim: Sim): BeachUse {
  const s = sim.state;
  const { bldHash } = sim;
  const { buildings } = s;
  const out: BeachUse = { open: [], dirty: [], built: [], flooded: [] };
  if (!s.beach) return out;
  const water = floods(sim);
  const pipes = outflows(sim);
  const road = underRoads(sim);
  const civic = underCivics(sim);
  const moved = reshaped(sim);
  const ground = s.groundPollution;
  const air = s.airPollution;
  for (let k = 0; k < s.beach.length; k++) {
    if (!s.beach[k]) continue;
    const i = k % GRID_RES;
    const j = (k - i) / GRID_RES;
    const at = middle(k);
    if (road.has(k) || civic.has(k) || moved.has(k) || underBuilding({ bldHash, buildings }, at)) {
      out.built.push(k);
      continue;
    }
    if (water.length) {
      const h = sim.terrain.heightAt(at.x, at.z);
      const { radius } = DISASTERS.flood;
      if (water.some((f) => h < f.level && DMath.hypot(at.x - f.x, at.z - f.z) <= radius)) {
        out.flooded.push(k);
        continue;
      }
    }
    // The worst of the cell and those beside it: the water people swim in is the next one over.
    let g = ground[k]!;
    if (i > 0) g = Math.max(g, ground[k - 1]!);
    if (i < GRID_RES - 1) g = Math.max(g, ground[k + 1]!);
    if (j > 0) g = Math.max(g, ground[k - GRID_RES]!);
    if (j < GRID_RES - 1) g = Math.max(g, ground[k + GRID_RES]!);
    for (const c of pipes) g = Math.max(g, 1 - DMath.hypot(c.x - at.x, c.z - at.z) / BEACH.outflow);
    (g + BEACH.air * air[k]! >= BEACH.foul ? out.dirty : out.open).push(k);
  }
  return out;
}

/**
 * The beach as the page draws it: 1 open, 2 closed by dirty water, 3 built over, 4 clean but closed with the rest
 * of a dirty beach, 5 under a flood; null without one.
 */
export function beachView(sim: Sim, use = beachUse(sim)): Uint8Array | null {
  if (!sim.state.beach) return null;
  const view = sim.state.beach.slice();
  if (sim.state.shore?.foul) for (const k of use.open) view[k] = 4;
  for (const k of use.dirty) view[k] = 2;
  for (const k of use.built) view[k] = 3;
  for (const k of use.flooded) view[k] = 5;
  return view;
}

// ---------------------------------------------------------------- the slot

/** Every game hour, before the visitors are counted, in a city with a beach, a pier or a memory of either. */
export function waterHour(sim: Sim): void {
  const s = sim.state;
  if (s.shore?.sailed === undefined) {
    const first = ferryWays(sim)[0];
    if (first) {
      s.shore = { open: 0, dirty: 0, ...s.shore, sailed: s.tick };
      sim.events.push({ kind: 'ferryStarted', id: first.piers[0]!.id });
    }
  }
  if (!s.beach) {
    if (!s.shore) return;
    // The beach was taken up: what is left to remember is the ferry.
    if (s.shore.sailed === undefined) delete s.shore;
    else s.shore = { sailed: s.shore.sailed, open: 0, dirty: 0 };
    return;
  }
  const use = beachUse(sim);
  const shore = (s.shore ??= { open: 0, dirty: 0 });
  shore.open = use.open.length;
  shore.dirty = use.dirty.length;
  closeOrOpen(sim, use, shore);
  // (Not by how much is dirty: the smoke or the flood that leaves one stretch for another as long was not drawn.)
  const { beachTold: told } = sim;
  const now = beachView(sim, use)!;
  if (told?.length !== now.length || now.some((v, k) => v !== told[k])) sim.beachChanged(false);
}

function closeOrOpen(sim: Sim, use: BeachUse, shore: NonNullable<Sim['state']['shore']>): void {
  // (How dirty the water is, is for when the flood over it has gone: there may be no sand left to go by.)
  if (use.flooded.length) return;
  const sand = shore.open + shore.dirty;
  const share = sand ? shore.dirty / sand : 0;
  const worst = use.dirty[Math.floor(use.dirty.length / 2)] ?? use.open[0] ?? 0;
  const info = { ...middle(worst) };
  if (!shore.foul && share >= BEACH.closes) {
    shore.foul = true;
    sim.events.push({ kind: 'beachDirty', id: 0, info });
  } else if (shore.foul && share <= BEACH.opens) {
    delete shore.foul;
    if (sand) sim.events.push({ kind: 'beachClean', id: 0, info });
  }
}

// ---------------------------------------------------------------- what the other systems read

/** Can people come to one of the shore's buildings: whole, dry and on a road that reaches the highway? */
const atWork = (sim: Sim, c: Civic): boolean =>
  !!civicDef(c).leisure && civicOnline(c) && !!c.access && sim.isSegmentConnected(c.access.seg);

/** Those, in id order. */
function leisure(sim: Sim): Civic[] {
  const out: Civic[] = [];
  for (const c of sim.state.civics.values()) if (atWork(sim, c)) out.push(c);
  return out.sort((a, b) => a.id - b.id);
}

/** Visitors a day the beach brings now. */
function beachVisitors(sim: Sim): number {
  const shore = sim.state.shore;
  if (!sim.state.beach || !shore || shore.foul) return 0;
  return shore.open * BEACH.visitors * beachCrowd(sim.state.weather, hourOfDay(sim.state.tick));
}

/** Visitors a day one of the shore's buildings brings now. */
export function leisureVisitors(sim: Sim, c: Civic): number {
  const l = civicDef(c).leisure;
  if (!l || !atWork(sim, c)) return 0;
  return l.visitors * shoreCrowd(l.kind, sim.state.weather, hourOfDay(sim.state.tick));
}

/** Visitors a day the marina, the fishing pier and the beach bring (`specialisationsHour`). */
export function waterVisitors(sim: Sim): number {
  let n = beachVisitors(sim);
  for (const c of leisure(sim)) n += leisureVisitors(sim, c);
  return n;
}

/** What the boats at one marina pay for their moorings, a month. */
function mooringsOf(sim: Sim): number {
  return MOORINGS.berths * MOORINGS.fee * MOORINGS.taken[seasonAt(sim.state.weather, sim.state.tick)];
}

/** What the boats at the city's marinas pay a month (`monthlyRates`, the `moorings` line): their owners come by road. */
export function moorings(sim: Sim): number {
  let n = 0;
  for (const c of sim.state.civics.values())
    if (civicDef(c).leisure?.kind === 'marina' && atWork(sim, c)) n += mooringsOf(sim);
  return n;
}

/** The raster a walk to the beach is worked out on: twice as coarse as the sand's, which is fine enough for a walk. */
const WALK = GRID_RES / 2;
const near = new WeakMap<Sim, { edits: number; field: Float32Array }>();

/**
 * How much beach is within a walk of a point, 0 to 1: not what lies under a road, a city building or raised ground.
 * It changes only when one of those does. (Sand under a house still counts: it is somebody's garden.)
 */
function beachNear(sim: Sim, x: number, z: number): number {
  let had = near.get(sim);
  // (Each only ever goes up, so no two states of a city add up to the same.)
  const edits = sim.beachEdits + sim.roadEdits + sim.terrainEdits + sim.civicEdits;
  if (!had || had.edits !== edits) {
    const covered = [underRoads(sim), reshaped(sim), underCivics(sim)];
    // Coarse cells, each with the painted cells in it.
    const cells = new Map<number, number>();
    sim.state.beach!.forEach((v, k) => {
      if (!v || covered.some((under) => under.has(k))) return;
      const c = (Math.floor(k / GRID_RES) >> 1) * WALK + ((k % GRID_RES) >> 1);
      cells.set(c, (cells.get(c) ?? 0) + 1);
    });
    had = { edits, field: spreadOver(WALK, cells, BEACH.walk / (2 * GRID_CELL), BEACH.full) };
    near.set(sim, had);
  }
  const i = Math.max(0, Math.min(WALK - 1, Math.floor(x / (2 * GRID_CELL))));
  const j = Math.max(0, Math.min(WALK - 1, Math.floor(z / (2 * GRID_CELL))));
  return had.field[j * WALK + i]!;
}

/** For every cell of a raster `n` wide, what lies within `r` cells of it, nearer counting for more: 1 at `full`. */
function spreadOver(n: number, cells: ReadonlyMap<number, number>, r: number, full: number): Float32Array {
  const field = new Float32Array(n * n);
  const R = Math.floor(r);
  const kernel: number[] = [];
  for (let dj = -R; dj <= R; dj++)
    for (let di = -R; di <= R; di++) {
      const v = 1 - DMath.hypot(di, dj) / r;
      if (v > 0) kernel.push(di, dj, v / full);
    }
  for (const [k, many] of cells) {
    const ci = k % n;
    const cj = (k - ci) / n;
    for (let e = 0; e < kernel.length; e += 3) {
      const i = ci + kernel[e]!;
      const j = cj + kernel[e + 1]!;
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      field[j * n + i]! += kernel[e + 2]! * many;
    }
  }
  for (let k = 0; k < field.length; k++) if (field[k]! > 1) field[k] = 1;
  return field;
}

/** The lift to a home's mood from a beach near it (`happinessFactors`), or 0. */
export function beachMood(sim: Sim, b: Building): number {
  const { beach, shore, weather: w } = sim.state;
  if (!beach || !shore || shore.foul || !shore.open) return 0;
  const by = beachNear(sim, b.x, b.z);
  if (by <= 0) return 0;
  // The day's warmth, not the hour's: a beach is a comfort at night too, and a walk in winter.
  const warm = clamp01((w.mean + 3 - BEACH.cool) / (BEACH.warm - BEACH.cool));
  const share = shore.open / (shore.open + shore.dirty);
  return BEACH.mood * by * share * (BEACH.winter + (1 - BEACH.winter) * warm) * parkShare(w);
}

const values = new WeakMap<Sim, { open: number[]; field: Float32Array }>();

/** What the beach adds to each raster cell's land value (`updateLandValue`), or null for nothing. */
export function shoreValue(sim: Sim): Float32Array | null {
  const { beach, shore } = sim.state;
  if (!beach || shore?.foul) return null;
  const use = beachUse(sim);
  // (A few hours under a flood don't make the land beside it worth less.)
  const open = use.flooded.length ? [...use.open, ...use.flooded].sort((a, b) => a - b) : use.open;
  // (The same sand open as last time, which is nearly always so: the same answer.)
  const had = values.get(sim);
  if (had && had.open.length === open.length && had.open.every((k, i) => k === open[i])) return had.field;
  const field = spreadOver(
    GRID_RES,
    new Map(open.map((k) => [k, 1])),
    BEACH.valueReach / GRID_CELL,
    BEACH.valueFull,
  );
  for (let k = 0; k < field.length; k++) field[k]! *= BEACH.value;
  values.set(sim, { open, field });
  return field;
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
  /** Beach cells painted; those open now, those dirty water has closed, and those under a flood. */
  beach: number;
  open: number;
  dirty: number;
  flooded: number;
  /** The whole beach is empty for dirty water. */
  foul: boolean;
  /** How full it is now, 0 to 1, and the visitors a day it brings at that; its care a month. */
  crowd: number;
  visitors: number;
  upkeep: number;
  marinas: number;
  fishingPiers: number;
  /** What the marinas' moorings pay a month. */
  moorings: number;
}

export function waterReport(sim: Sim): WaterReport {
  const count = (f: (d: ReturnType<typeof civicDef>) => boolean) => {
    let n = 0;
    for (const c of sim.state.civics.values()) if (f(civicDef(c))) n++;
    return n;
  };
  const s = sim.state;
  const lines = sim.lines().filter((l) => l.mode === 'ferry');
  const use = beachUse(sim);
  const foul = !!s.beach && !!s.shore?.foul;
  const crowd = foul || !use.open.length ? 0 : beachCrowd(s.weather, hourOfDay(s.tick));
  const fund = (fundingPct(s.economy, 'parks') / 100) * sim.upkeepScale();
  return {
    piers: count((d) => !!d.ferry),
    lines: lines.length,
    riders: lines.reduce((n, l) => n + (s.transit.riders.get(l.depot) ?? 0), 0),
    beach: beachCells(s.beach),
    open: use.open.length,
    dirty: use.dirty.length,
    flooded: use.flooded.length,
    foul,
    crowd: Math.round(crowd * 100) / 100,
    visitors: Math.round(use.open.length * BEACH.visitors * crowd),
    upkeep: Math.round(beachUpkeep(sim) * fund),
    marinas: count((d) => d.leisure?.kind === 'marina'),
    fishingPiers: count((d) => d.leisure?.kind === 'fishingpier'),
    moorings: Math.round(moorings(sim)),
  };
}

/** What a marina's or a fishing pier's inspector shows: its visitors now and on a fine day, and its moorings. */
export function leisureDetails(
  sim: Sim,
  c: Civic,
): { kind: 'marina' | 'fishingpier'; visitors: number; most: number; moorings: number } | null {
  const l = civicDef(c).leisure;
  if (!l) return null;
  return {
    kind: l.kind,
    visitors: Math.round(leisureVisitors(sim, c)),
    most: l.visitors,
    moorings: l.kind === 'marina' && atWork(sim, c) ? Math.round(mooringsOf(sim)) : 0,
  };
}

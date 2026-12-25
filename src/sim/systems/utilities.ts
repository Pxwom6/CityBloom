import { WINTER } from '../../data/atom';
import { WAR_DAMAGE } from '../../data/battle';
import { CIVIC, UTILITIES, UTILITY_USE, type CivicDef, type Utility } from '../../data/civic';
import { CLIMATES, WEATHER } from '../../data/climate';
import { BLACKOUT } from '../../data/research';
import { GRID_CELL, GRID_RES } from '../../data/world';
import { ZONE_C, ZONE_R } from '../../data/zones';
import type { Sim } from '../sim';
import { TICKS_PER_MONTH } from '../time';
import { BState, type Building } from '../world/buildings';
import { civicDef, civicOnline, type Civic } from '../world/civic';
import { attachmentOf } from './commute';
import { militaryCivics, militaryPowerNeed } from './war';
import { garbageFull, garbageMadePerDay } from './garbage';
import { Dijkstra } from './graph';
import { capacity, dealStopped, neighbour, projectPower, regionExport, regionImport } from './region';
import {
  maxWinterDepth,
  monthsToWinter,
  pumpShare,
  solarShare,
  weatherUse,
  type WeatherState,
} from './weather';

export interface UtilityStat {
  supply: number;
  demand: number;
  served: number; // buildings fully served
  unserved: number; // buildings short
}

export type UtilityStats = Record<Utility, UtilityStat>;

export function emptyUtilityStats(): UtilityStats {
  return {
    power: { supply: 0, demand: 0, served: 0, unserved: 0 },
    water: { supply: 0, demand: 0, served: 0, unserved: 0 },
    sewage: { supply: 0, demand: 0, served: 0, unserved: 0 },
  };
}

const dijkstra = new Dijkstra();
const UTIL_LIST: Utility[] = ['power', 'water', 'sewage'];

/** Sun and wind for an output figure: the share of solar output, and whether wind has a storm. */
export interface PowerSky {
  solar: number;
  storm: boolean;
}

/**
 * The sky a winter forecast counts on (PR #14 review): solar at its snowy midwinter share, wind
 * without a storm's boost.
 */
export const WINTER_SKY: PowerSky = { solar: WEATHER.solar.snow * WEATHER.solarSeason.winter, storm: false };

/** A winter with the weather switched off: always clear, and never a cold spell. */
const CLEAR_WINTER_SKY: PowerSky = {
  solar: WEATHER.solar.clear * WEATHER.solarSeason.winter,
  storm: false,
};

/**
 * The same sky under a nuclear winter of this depth (M40): the sun gives `WINTER.solar x depth` less.
 * `clear`: with the weather switched off.
 */
export function winterSky(depth: number, clear = false): PowerSky {
  const sky = clear ? CLEAR_WINTER_SKY : WINTER_SKY;
  return depth > 0 ? { solar: sky.solar * (1 - WINTER.solar * depth), storm: false } : sky;
}

/**
 * Output of a producer for a utility at current funding and site conditions, under today's sky or
 * the one `sky` gives.
 */
export function civicOutput(sim: Sim, c: Civic, u: Utility, sky?: PowerSky): number {
  // A power plant hit in a raid gives part of its power while it is repaired.
  const limping = u === 'power' && !!c.limping && c.damage > 0 && !c.flooded && !c.build;
  if (!civicOnline(c) && !limping) return 0;
  const def = civicDef(c);
  let out = def.output?.[u] ?? 0;
  if (limping) out *= WAR_DAMAGE.plantOutput;
  if (u === 'power' && def.garbage?.powerPerUnit) out += c.lastDay * def.garbage.powerPerUnit; // incinerator: yesterday's burn
  if (!out) return 0;
  if (def.groundwater) {
    out *= groundShare(sim, c.x, c.z);
    // A dry spell lowers the water table (M22).
    out *= pumpShare(sim.state.weather);
  }
  // Sun and wind follow the weather (M22).
  if (u === 'power' && def.id === 'solar')
    out *= sky ? sky.solar : solarShare(sim.state.weather, sim.state.tick);
  if (u === 'power' && def.id === 'wind' && (sky ? sky.storm : sim.state.weather.kind === 'storm'))
    out *= WEATHER.windStorm;
  // Blacked out by a friend's tower (M37): the city's plants falter today (a forecast counts on none).
  if (u === 'power' && !sky) out *= blackoutFactor(sim);
  return out * sim.fundingEff(def.dept);
}

/** The share of its best a groundwater pump gives for the water under (x, z). */
function groundShare(sim: Sim, x: number, z: number): number {
  const i = Math.min(GRID_RES - 1, Math.max(0, Math.floor(x / GRID_CELL)));
  const j = Math.min(GRID_RES - 1, Math.max(0, Math.floor(z / GRID_CELL)));
  return 0.3 + 0.7 * (sim.terrain.groundwater[j * GRID_RES + i]! / 255);
}

/**
 * What a groundwater pump would give at (x, z) today, of the most it can, as `civicOutput` will count it
 * once it stands (null for any other building): the place tool says so before the player pays.
 */
export function pumpWouldGive(
  sim: Sim,
  def: CivicDef,
  x: number,
  z: number,
): { water: number; of: number } | null {
  const of = def.output?.water;
  if (!def.groundwater || !of) return null;
  const share = groundShare(sim, x, z) * pumpShare(sim.state.weather) * sim.fundingEff(def.dept);
  return { water: Math.round(of * share), of };
}

/**
 * What a friend's blackout (M37) leaves of the city's power plants' output: `BLACKOUT.plants` while
 * the city's war clock is within it, else 1.
 */
export function blackoutFactor(sim: Sim): number {
  const w = sim.state.war;
  const b = w?.blackout;
  return b && w.clock >= b.from && w.clock < b.until ? BLACKOUT.plants : 1;
}

/**
 * A building's use of a utility. `k` scales it for the weather (M22: heating and cooling power,
 * water in the heat) — `weatherUse(sim.state.weather)` — and is 1 when left out.
 */
export function buildingUse(b: Building, u: Utility, k?: ReturnType<typeof weatherUse>): number {
  const base = b.cap * UTILITY_USE[u][b.zone]!;
  if (!k || u === 'sewage') return base;
  const z = b.zone === ZONE_R ? 'R' : b.zone === ZONE_C ? 'C' : 'I';
  return base * k[u][z];
}

/**
 * Supply flows through the road network (DESIGN §3.6): per connected component, consumers are
 * served in order of road distance from the nearest producer until capacity runs out.
 */
export function updateUtilities(sim: Sim): void {
  const s = sim.state;
  const g = sim.graph();
  const stats = emptyUtilityStats();
  const use = weatherUse(s.weather, s.tick);
  const consumers: { b: Building; node: number; offset: number }[] = [];
  for (const b of s.buildings.values()) {
    if (b.state !== BState.Active) continue;
    const att = attachmentOf(sim, g, b);
    consumers.push({ b, node: att ? att.node : -1, offset: att ? att.offset * 10 : 0 });
  }
  for (const u of UTIL_LIST) {
    const producers: { node: number; cap: number; polluted: boolean }[] = [];
    for (const c of s.civics.values()) {
      const cap = civicOutput(sim, c, u);
      if (cap <= 0 || !c.access) continue;
      const seg = s.net.segments.get(c.access.seg);
      if (!seg) continue;
      const len = sim.net.curve(seg.id).length;
      const node = g.index.get(c.access.s < len / 2 ? seg.a : seg.b);
      if (node === undefined) continue;
      const polluted = u === 'water' && sim.groundPollutionAt(c.x, c.z) > UTILITIES.pollutedPumpThreshold;
      producers.push({ node, cap, polluted });
    }
    // Deals with neighbours (M23): what's bought comes in at the highway's end of the network.
    const hwNode = g.index.get(s.highway.connect);
    const bought = regionImport(sim, u);
    if (bought > 0 && hwNode !== undefined) producers.push({ node: hwNode, cap: bought, polluted: false });
    const compCap = new Map<number, number>();
    const compPolluted = new Map<number, number>();
    for (const p of producers) {
      const comp = g.component[p.node]!;
      compCap.set(comp, (compCap.get(comp) ?? 0) + p.cap);
      if (p.polluted) compPolluted.set(comp, (compPolluted.get(comp) ?? 0) + p.cap);
      stats[u].supply += p.cap;
    }
    const dist = new Float64Array(g.size).fill(Infinity);
    if (producers.length) {
      dijkstra.run(
        g,
        producers.map((p) => ({ node: p.node, cost: 0 })),
        Infinity,
        (node, cost) => {
          dist[node] = cost;
          return true;
        },
        (k) => g.length[k]!,
      );
    }
    const order = consumers
      .map((c) => ({
        ...c,
        d: c.node >= 0 ? dist[c.node]! + c.offset : Infinity,
        comp: c.node >= 0 ? g.component[c.node]! : -1,
      }))
      .sort((a, b) => a.comp - b.comp || a.d - b.d || a.b.id - b.b.id);
    const left = new Map(compCap);
    // Military buildings (M34) draw power too, served in the same order of distance as the rest.
    const mil = u === 'power' && s.war ? militaryConsumers(sim, g, dist) : [];
    let k = 0;
    for (const e of order) {
      while (k < mil.length && servedBefore(mil[k]!, e.comp, e.d, e.b.id))
        serveMilitary(mil[k++]!, left, stats[u]);
      const need = buildingUse(e.b, u, use);
      stats[u].demand += need;
      let served = 0;
      if (Number.isFinite(e.d)) {
        const avail = left.get(e.comp) ?? 0;
        const take = Math.min(avail, need);
        left.set(e.comp, avail - take);
        served = need > 0 ? take / need : 1;
      }
      served = Math.round(served * 1000) / 1000;
      e.b[u] = served;
      if (served >= 0.999) stats[u].served++;
      else stats[u].unserved++;
      if (u === 'water') {
        const cap = compCap.get(e.comp) ?? 0;
        e.b.polluted =
          cap > 0 && served > 0 ? Math.round(((compPolluted.get(e.comp) ?? 0) / cap) * 1000) / 1000 : 0;
      }
    }
    while (k < mil.length) serveMilitary(mil[k++]!, left, stats[u]);
    // What's sold is the city's own surplus at the highway's end of the network: what's left once its
    // buildings are served, less what was bought in (bought power and water are never resold).
    const spare = hwNode !== undefined ? Math.max(0, (left.get(g.component[hwNode]!) ?? 0) - bought) : 0;
    const sold = regionExport(sim, u, spare);
    stats[u].demand += sold;
    stats[u].supply = Math.round(stats[u].supply);
    stats[u].demand = Math.round(stats[u].demand);
  }
  s.utilityStats = stats;
}

/** Was a building emptied in the dark (or dry)? It keeps what it was getting as the last of them left. */
export const emptiedDark = (b: Building): boolean =>
  b.state === BState.Abandoned && (b.power < 0.5 || b.water < 0.5);

/**
 * What the homes and businesses emptied by a power cut or a dry pipe would get now, if somebody moved in: of what
 * is left once everybody else is served, the first emptied first. (Nobody serves an empty building, so each stood
 * at the nothing it had been left with, and stayed empty with the lights on all round it.) Worked out from the
 * city as it is and kept nowhere; empty, and no work, where there are none.
 */
export function supplyForEmptied(sim: Sim): Map<number, Record<Utility, number>> {
  const out = new Map<number, Record<Utility, number>>();
  const s = sim.state;
  const dark = [...s.buildings.values()].filter(emptiedDark).sort((a, b) => a.id - b.id);
  if (!dark.length) return out;
  const g = sim.graph();
  const partOf = (b: Building): number => {
    const att = attachmentOf(sim, g, b);
    return att ? g.component[att.node]! : -1;
  };
  const use = weatherUse(s.weather, s.tick);
  const lived = [...s.buildings.values()]
    .filter((b) => b.state === BState.Active)
    .map((b) => ({ b, part: partOf(b) }));
  const homes = dark.map((b) => ({ b, part: partOf(b) }));
  for (const { b } of homes) out.set(b.id, { power: 0, water: 0, sewage: 0 });
  for (const u of UTIL_LIST) {
    const left = new Map<number, number>();
    const add = (part: number | undefined, n: number) => {
      if (part !== undefined && part >= 0) left.set(part, (left.get(part) ?? 0) + n);
    };
    const partAt = (at: Civic['access']): number | undefined => {
      const seg = at && s.net.segments.get(at.seg);
      const node = seg ? g.index.get(at.s < sim.net.curve(seg.id).length / 2 ? seg.a : seg.b) : undefined;
      return node === undefined ? undefined : g.component[node];
    };
    for (const c of s.civics.values()) add(partAt(c.access), civicOutput(sim, c, u));
    // (What the neighbours sent this hour comes in at the highway's end.)
    const hw = g.index.get(s.highway.connect);
    if (hw !== undefined && u !== 'sewage') {
      let bought = u === 'power' ? projectPower(sim) : 0;
      for (const d of s.region.deals) if (d.resource === u && d.direction === 'buy') bought += d.delivered;
      add(g.component[hw], bought);
    }
    for (const { b, part } of lived) add(part, -buildingUse(b, u, use));
    if (u === 'power' && s.war)
      for (const c of militaryCivics(sim)) add(partAt(c.access), -militaryPowerNeed(sim, c));
    for (const { b, part } of homes) {
      const need = buildingUse(b, u, use);
      const got = Math.max(0, Math.min(left.get(part) ?? 0, need));
      add(part, -got);
      out.get(b.id)![u] = need > 0 ? Math.round((got / need) * 1000) / 1000 : 1;
    }
  }
  return out;
}

/** A military building waiting for power (M34), where it stands on the network. */
interface MilitaryConsumer {
  c: Civic;
  need: number;
  comp: number;
  d: number;
}

/** The city's military buildings with their power need, in the order they're served. */
function militaryConsumers(sim: Sim, g: ReturnType<Sim['graph']>, dist: Float64Array): MilitaryConsumer[] {
  const out: MilitaryConsumer[] = [];
  for (const c of militaryCivics(sim)) {
    const need = militaryPowerNeed(sim, c);
    let node = -1;
    if (c.access) {
      const seg = sim.state.net.segments.get(c.access.seg);
      if (seg) {
        const len = sim.net.curve(seg.id).length;
        node = g.index.get(c.access.s <= len / 2 ? seg.a : seg.b) ?? -1;
      }
    }
    out.push({ c, need, comp: node >= 0 ? g.component[node]! : -1, d: node >= 0 ? dist[node]! : Infinity });
  }
  return out.sort((a, b) => a.comp - b.comp || a.d - b.d || a.c.id - b.c.id);
}

/** Is a military building ahead of a home or business in the queue for power? */
function servedBefore(m: MilitaryConsumer, comp: number, d: number, id: number): boolean {
  return m.comp < comp || (m.comp === comp && (m.d < d || (m.d === d && m.c.id < id)));
}

function serveMilitary(m: MilitaryConsumer, left: Map<number, number>, stat: UtilityStat): void {
  stat.demand += m.need;
  let served = 0;
  if (m.need <= 0) served = civicOnline(m.c) ? 1 : 0;
  else if (Number.isFinite(m.d)) {
    const avail = left.get(m.comp) ?? 0;
    const take = Math.min(avail, m.need);
    left.set(m.comp, avail - take);
    served = take / m.need;
  }
  m.c.powered = Math.round(served * 1000) / 1000;
}

/** Hourly outage bookkeeping: businesses close after UTILITIES.closeAfterHours without power or water. */
export function utilityConsequences(sim: Sim): void {
  for (const b of sim.state.buildings.values()) {
    if (b.state !== BState.Active) continue;
    b.noPowerH = b.power < 0.5 ? b.noPowerH + 1 : 0;
    b.noWaterH = b.water < 0.5 ? b.noWaterH + 1 : 0;
    const shouldClose =
      b.zone !== 1 &&
      (b.flooded > 0 || b.noPowerH >= UTILITIES.closeAfterHours || b.noWaterH >= UTILITIES.closeAfterHours);
    if (shouldClose !== b.closed) {
      b.closed = shouldClose;
      sim.markBuildingDirty(b.id);
      if (shouldClose) sim.events.push({ kind: 'closed', id: b.id });
    }
  }
}

/** What the city's own buildings use of `u` (no exports), at the weather use factors `k` if given. */
export function cityUse(sim: Sim, u: Utility, k?: ReturnType<typeof weatherUse>): number {
  let n = 0;
  for (const b of sim.state.buildings.values()) if (b.state === BState.Active) n += buildingUse(b, u, k);
  // Military buildings' power (M34), only in a city with war on.
  if (u === 'power' && sim.state.war) for (const c of militaryCivics(sim)) n += militaryPowerNeed(sim, c);
  return n;
}

/** What the city's own plants or pumps give of `u` now (or under `sky`), counted as `updateUtilities` does: on a road. */
export function cityMakes(sim: Sim, u: Utility, sky?: PowerSky): number {
  let n = 0;
  for (const c of sim.state.civics.values())
    if (c.access && sim.state.net.segments.has(c.access.seg)) n += civicOutput(sim, c, u, sky);
  return n;
}

/**
 * The coldest day a winter brings: the coldest month's mean with the deepest cold spell under it
 * (`WEATHER.offset`), and a nuclear winter of `depth` (M40) colder still. Forecasts plan for it (PR #14
 * review: planning for the month's mean left a city that just cleared the warning 181 MW short in a
 * cold spell). With the weather switched off no spell comes, and the month's mean is the coldest it gets.
 */
export function coldestDay(w: WeatherState, depth = 0): number {
  const spell = w.intensity === 0 ? 0 : WEATHER.offset[0];
  return Math.min(...CLIMATES[w.climate].temps) + spell - WINTER.chill * depth;
}

/**
 * The city's own power need and what it would have on a winter's day whose mean temperature is
 * `mean`: full heating, unless `tick` is given and eases it in for a city new to seasons. Each
 * zone heats by its own factor (`WEATHER.heating`), power sold is not counted as need, its own
 * plants count at a snowy winter's sun and with no storm to drive the wind (`winterSky`), and
 * power bought counts only as much as the neighbours can still send in that cold (an industrial
 * town's spare power shrinks in winter); `cut` is how much less comes in. The city's share of the
 * region's great work comes in whatever the weather.
 */
export function powerOutlook(
  sim: Sim,
  mean: number,
  tick?: number,
  depth = 0,
): { need: number; have: number; cut: number } {
  const w = { ...sim.state.weather, mean };
  const need = cityUse(sim, 'power', weatherUse(w, tick));
  const own = cityMakes(sim, 'power', winterSky(depth, w.intensity === 0));
  let bought = 0;
  let then = 0;
  for (const d of sim.state.region.deals) {
    if (d.resource !== 'power' || d.direction !== 'buy') continue;
    bought += d.delivered;
    const n = neighbour(sim, d.neighbour);
    // (Nothing comes from a neighbour the city is fighting, and nobody knows when the fighting will stop.)
    then += n && !dealStopped(sim, n.id) ? Math.min(d.amount, capacity(sim, n, 'power', 'buy', w)) : 0;
  }
  return { need, have: own + then + projectPower(sim), cut: Math.max(0, bought - then) };
}

/**
 * The power outlook for the coldest day ahead; `months` away (0 in winter). Null with seasons off.
 * Under a nuclear winter (M40) it counts on the deepest the winter gets from then to the end of the
 * winter season: a colder day and a dimmer sun, as the day itself will be.
 */
export function winterOutlook(sim: Sim): ({ months: number } & ReturnType<typeof powerOutlook>) | null {
  const w = sim.state.weather;
  if (!w.seasons) return null;
  const months = monthsToWinter(w, sim.state.tick);
  if (!Number.isFinite(months)) return null;
  const from = sim.state.tick + months * TICKS_PER_MONTH;
  const depth = maxWinterDepth(w, from, from + 3 * TICKS_PER_MONTH);
  // (City Life: the islands stay warm. Heating is no news there, and a summer's day takes more power.)
  if (w.climate === 'tropical' && depth <= 0) return null;
  return { months, ...powerOutlook(sim, coldestDay(w, depth), from, depth) };
}

/** One utility for the Region panel: what the city makes and uses itself, and what crosses the border. */
export interface UtilityBalance {
  make: number;
  use: number;
  bought: number;
  sold: number;
}

/** The city-wide supply picture the Region panel shows (an on-demand query: it walks every building). */
export interface SupplyBalance {
  power: UtilityBalance;
  water: UtilityBalance;
  garbage: {
    /** Made a day by the whole city; processed a day by plants; working landfills, and the room left in them. */
    made: number;
    process: number;
    landfills: number;
    room: number;
    /** A day sent to neighbours (deals the city buys), and taken from them (deals it sells). */
    sent: number;
    taken: number;
  };
  winter: ReturnType<typeof winterOutlook>;
  /** Last closed month's import costs and export earnings, from the ledger; null before the first month closes. */
  ledger: { imports: number; exports: number } | null;
}

/**
 * Power, water and garbage as the city makes, uses, buys and sells them. `stats.utilities` counts
 * what's bought as supply and what's sold as demand, so what the city makes is the supply less
 * the bought and what it uses is the demand less the sold (both hourly figures, like the deals').
 */
export function supplyBalance(sim: Sim): SupplyBalance {
  const s = sim.state;
  const dealt = (res: string, dir: string) =>
    s.region.deals
      .filter((d) => d.resource === res && d.direction === dir)
      .reduce((a, d) => a + d.delivered, 0);
  const balance = (u: 'power' | 'water'): UtilityBalance => {
    const bought = dealt(u, 'buy');
    const sold = dealt(u, 'sell');
    return { make: s.utilityStats[u].supply - bought, use: s.utilityStats[u].demand - sold, bought, sold };
  };
  let process = 0;
  let landfills = 0;
  let room = 0;
  for (const c of s.civics.values()) {
    const g = civicDef(c).garbage;
    if (!g || !civicOnline(c)) continue;
    process += g.process ?? 0;
    if (!g.storage) continue;
    landfills++;
    // (Not the scrap a neighbour's deal clears in an hour or two: a full landfill had "room for about 1 hour".)
    if (!garbageFull(c)) room += g.storage - c.stored;
  }
  const last = s.economy.history.at(-1)?.lines;
  return {
    power: balance('power'),
    water: balance('water'),
    garbage: {
      made: Math.round(garbageMadePerDay(sim)),
      process: Math.round(process),
      landfills,
      room: Math.round(room),
      sent: dealt('garbage', 'buy'),
      taken: dealt('garbage', 'sell'),
    },
    winter: winterOutlook(sim),
    ledger: last
      ? { imports: Math.round(-(last.imports ?? 0)), exports: Math.round(last.exports ?? 0) }
      : null,
  };
}

export { CIVIC };

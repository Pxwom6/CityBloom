import type { StickerFact } from '../../data/stickers';
import { PROJECT_DEFS } from '../../data/projects';
import { ROAD_TYPES, isPlayerRoad } from '../../data/roads';
import { ZONE_C, ZONE_I, ZONE_R } from '../../data/zones';
import { DMath } from '../dmath';
import type { Sim } from '../sim';
import { BState } from '../world/buildings';
import { civicDef, civicOnline, type Civic } from '../world/civic';
import { FRIENDSHIP } from './diplomacy';
import { monthlyRates } from './economy';
import { ploughedMetres } from './ploughs';
import { fieldAt } from './pollution';
import { beachCells } from './waterLeisure';
import { zooPieces } from './zoo';

/**
 * Figures the sticker book asks the city for (City Life, feature 5; the `stickers` query). They only read
 * the state: nothing here is saved, announced or hashed, so a new sticker changes no city. (The 14 old
 * achievements stay in `progress.ts`, where being won is part of the city.)
 *
 * A figure that only means something in a city of some size is nothing below it, so a sticker can't be won
 * by a hamlet that happens to have no smoke.
 */
export type StickerFacts = Record<StickerFact, number>;

/** What a town must be for its figures to count (`progress.ts` asks the same of the old ones). */
const TOWN = 2_000;
const BIG_TOWN = 5_000;
/** Air that is still fit to breathe (0 to 1), and how many factories make clean air worth a sticker. */
const SMOKE = 0.1;
const FACTORIES = 10;
/** How far past its rim a crater's park may stand, and a landfill a hotel smells (m, from edge to edge). */
const BY_CRATER = 40;
const BY_LANDFILL = 80;

const PROJECTS = new Set(PROJECT_DEFS.map((p) => p.id));
const half = (c: Civic): number => Math.max(civicDef(c).w, civicDef(c).d) / 2;

export function stickerFacts(sim: Sim): StickerFacts {
  const s = sim.state;
  const pop = s.totals.population;
  const town = pop >= TOWN;

  // The buildings, once.
  let homes = 0;
  let covered = 0;
  let residents = 0;
  let schooling = 0;
  let clean = 0;
  let towers = 0;
  let boutiques = 0;
  let factories = 0;
  for (const b of s.buildings.values()) {
    if (b.state !== BState.Active) continue;
    if (b.density === 2 && b.level === 3) towers++;
    if (b.zone === ZONE_C) {
      if (b.wealth === 2) boutiques++;
    } else if (b.zone === ZONE_I) factories++;
    else if (b.zone === ZONE_R) {
      homes++;
      if (b.covFire >= 0.5 && b.covPolice >= 0.5) covered++;
      residents += b.pop;
      schooling += b.edu * b.pop;
      if (fieldAt(s.airPollution, b.x, b.z) <= SMOKE) clean += b.pop;
    }
  }
  const percent = (of: number, all: number) => (all > 0 ? Math.floor((100 * of) / all) : 0);
  /** As much of `v` as the city's size has earned: whole once it has `least` residents. */
  const grown = (v: number, least: number) => Math.floor(v * Math.min(1, pop / least));

  // The city's buildings, once.
  const civics = [...s.civics.values()];
  const craters = s.craters;
  const landfills = civics.filter((c) => c.def === 'landfill');
  let parks = 0;
  let landmarks = 0;
  let projects = 0;
  let recycled = 0;
  let ploughed = 0;
  let diggings = 0;
  let craterParks = 0;
  let smellyHotels = 0;
  let treats = 0;
  let spills = 0;
  for (const c of civics) {
    const def = civicDef(c);
    const near = (o: { x: number; z: number }, r: number) => DMath.hypot(c.x - o.x, c.z - o.z) <= half(c) + r;
    if (def.tourism?.draw) landmarks++;
    if (def.output?.sewage) {
      if (def.id === 'treatment') treats += civicOnline(c) ? 1 : 0;
      else spills++;
    }
    if (c.build) continue;
    if (def.category === 'parks') {
      parks++;
      if (craters.some((k) => near(k, k.r + BY_CRATER))) craterParks++;
    }
    if (PROJECTS.has(def.id)) projects++;
    if (def.id === 'recycling') recycled += Math.max(c.lastDay, c.processedToday);
    if (def.id === 'works') {
      const m = ploughedMetres(c);
      ploughed += Math.max(m.today, m.yesterday);
    }
    // (What it has dug out so far: a mine on barren ground never has any.)
    if (def.resource && c.stored > 0) diggings++;
    if (def.id === 'hotel' && landfills.some((l) => near(l, half(l) + BY_LANDFILL))) smellyHotels++;
  }

  // The roads, once.
  let flyovers = 0;
  let deadEnds = 0;
  for (const seg of s.net.segments.values()) {
    if (!isPlayerRoad(seg.type)) continue;
    if (seg.deck && crossesOver(sim, seg.id)) flyovers++;
    if (seg.oneway) {
      const [from, to] = seg.oneway === 1 ? [seg.a, seg.b] : [seg.b, seg.a];
      if (sim.net.segmentsAt(to).length === 1 && sim.net.segmentsAt(from).length > 1) deadEnds++;
    }
  }
  let roundabouts = 0;
  for (const n of s.net.nodes.values()) if (n.roundabout) roundabouts++;

  const trips = { bus: 0, tram: 0, train: 0, ferry: 0 };
  for (const l of sim.lines()) trips[l.mode] += s.transit.riders.get(l.depot) ?? 0;

  const rates = monthlyRates(sim, sim.figures);
  let income = 0;
  for (const v of Object.values(rates)) income += v;
  const taxes = s.economy.taxes;
  const light = Math.max(...taxes.R, ...taxes.C, ...taxes.I) <= 6;
  const by = s.tourism.by;
  const power = s.utilityStats.power;
  const reports = s.war?.reports ?? [];
  const season = s.festivals?.season;

  return {
    residents: Math.max(s.progress.peak, pop),
    savings: Math.max(0, Math.floor(s.treasury)),
    visitors: s.tourism.visitors,
    landmarks,
    covered: grown(percent(covered, homes), TOWN),
    schooling: grown(residents ? Math.min(100, (50 * schooling) / residents) : 0, BIG_TOWN),
    towers,
    projects,
    wins: s.election.results.filter((r) => r.won).length,
    income: Math.max(0, Math.round(income)),
    lightTouch: town && light && income > 0 ? 1 : 0,
    boutiques,
    parks,
    recycled: Math.floor(recycled),
    freshAir: factories >= FACTORIES ? grown(percent(clean, residents), BIG_TOWN) : 0,
    cleanSewage: town && treats > 0 && !spills && s.utilityStats.sewage.unserved === 0 ? 1 : 0,
    roundabouts,
    busTrips: trips.bus,
    tramTrips: trips.tram,
    trainTrips: trips.train,
    flyovers,
    deadEnds,
    ploughed: Math.floor(ploughed),
    keptCool: town && s.weather.kind === 'heat' && power.unserved === 0 ? 1 : 0,
    craterParks,
    partners: new Set(s.region.deals.map((d) => d.neighbour)).size,
    byAir: by?.air ?? 0,
    bySea: by?.sea ?? 0,
    diggings,
    smellyHotels,
    units: s.war?.units.size ?? 0,
    raidsBeaten: reports.filter((r) => !r.ours && r.outcome === 'repelled').length,
    pacts: (s.war?.diplomacy?.pacts ?? []).filter((p) => FRIENDSHIP.includes(p.term.k)).length,
    friendsNext: s.region.neighbours.filter((n) => n.player).length,
    festivals: Object.keys(s.festivals?.last ?? {}).length,
    titles: season ? season.titles.league + season.titles.cup : 0,
    ferryTrips: trips.ferry,
    beach: beachCells(s.beach),
    islanders: s.options.preset === 'islands' ? pop : 0,
    desertFolk: s.options.preset === 'desert' ? pop : 0,
    zooKinds: s.zoo?.kinds ?? 0,
    zooGuests: s.zoo?.guests ?? 0,
    zooNamed: zooPieces(s).filter((c) => c.star).length,
  };
}

/** Does this road on stilts pass over another road (or a railway) that it doesn't meet? */
function crossesOver(sim: Sim, id: number): boolean {
  const net = sim.state.net;
  const seg = net.segments.get(id)!;
  const curve = sim.net.curve(id);
  for (let d = 6; d < curve.length; d += 6) {
    const p = curve.pointAt(d);
    for (const other of sim.net.segHash.queryPoint(p.x, p.z, 1)) {
      const o = net.segments.get(other);
      if (!o || other === id || [o.a, o.b].some((n) => n === seg.a || n === seg.b)) continue;
      if (sim.net.curve(other).project(p).d < ROAD_TYPES[o.type].width / 2) return true;
    }
  }
  return false;
}

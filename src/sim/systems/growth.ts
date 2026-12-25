import { spinoff } from './research';
import { EDUCATION, GROWTH } from '../../data/balance';
import {
  DENSITY_UNLOCK_POPULATION,
  ZONED_DEFS,
  zonedDef,
  type Density,
  type Level,
  type Wealth,
  type ZonedDef,
} from '../../data/buildings';
import { ROAD_TYPES } from '../../data/roads';
import { CELL, ROWS, ZONE_I, ZONE_R, type ZoneCode } from '../../data/zones';
import type { Utility } from '../../data/civic';
import { angleDiff, type Vec2 } from '../geom';
import type { Sim } from '../sim';
import { coverageOnSegment } from './services';
import {
  BState,
  buildingCapacity,
  clearTreesUnder,
  footprint,
  placeOnLot,
  setLotCells,
  type Building,
} from '../world/buildings';
import type { ZoneBlock } from '../world/network';
import { computeHappiness } from './happiness';
import { toRubble } from './incidents';
import { landValueAt } from './landValue';
import { lifeForbids } from './scenario';
import { supplyForEmptied } from './utilities';
import { educationCap, welcome } from './health';
import { falloutBanned } from './fallout';
import { boatsWillDo } from './crossings';

const ZONE_KEY = ['R', 'R', 'C', 'I'] as const;

export function wealthFromLandValue(lv: number): Wealth {
  return lv < 0.4 ? 0 : lv < 0.7 ? 1 : 2;
}

/**
 * High wealth only moves where fire, police and health care all reach (DESIGN §3.4). Reads the
 * coverage at distance `s` along the lot's own road `seg`.
 */
export function maxWealth(sim: Sim, seg: number, s: number): Wealth {
  const cov = sim.coverage;
  const len = sim.net.curve(seg).length;
  const ok = (['fire', 'police', 'health'] as const).every(
    (k) => coverageOnSegment(cov, k, seg, s, len) >= 0.4,
  );
  return ok ? 2 : 1;
}

export function unlockedDensity(sim: Sim): Density {
  if (sim.reached(DENSITY_UNLOCK_POPULATION[2]) && !sim.policy('highRiseBan')) return 2;
  return sim.reached(DENSITY_UNLOCK_POPULATION[1]) ? 1 : 0;
}

/**
 * Densest buildings allowed at (x, z) (M21): a high-rise ban or a heritage district there keeps new
 * buildings to medium density.
 */
export function densityAt(sim: Sim, dens: Density, x: number, z: number): Density {
  if (dens < 2) return dens;
  return sim.policyAt('highRiseBan', x, z) || sim.policyAt('heritage', x, z) ? 1 : dens;
}

function lotFits(
  sim: Sim,
  block: ZoneBlock,
  col: number,
  w: number,
  d: number,
  zone: ZoneCode,
  self = 0,
): boolean {
  if (col < 0 || col + w > block.cols || d > ROWS) return false;
  for (let c = col; c < col + w; c++) {
    for (let r = 0; r < d; r++) {
      const i = c * ROWS + r;
      if (!block.valid[i] || block.zone[i] !== zone) return false;
      if (block.bld[i] && block.bld[i] !== self) return false;
    }
    if (
      c > col &&
      angleDiff(sim.net.cellAngle(block.id, c * ROWS), sim.net.cellAngle(block.id, (c - 1) * ROWS)) >
        GROWTH.maxLotBend
    )
      return false;
  }
  // Terrain rise across the lot.
  let lo = Infinity;
  let hi = -Infinity;
  for (const c of [col, col + w - 1]) {
    for (const r of [0, d - 1]) {
      const p = sim.net.cellCenter(block.id, c * ROWS + r);
      const h = sim.terrain.heightAt(p.x, p.z);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
  }
  return hi - lo <= GROWTH.maxLotRise;
}

/** Does a lot of `w` cells from column `col` stand on ground fallout has closed (M40)? */
function lotClosed(sim: Sim, block: ZoneBlock, col: number, w: number): boolean {
  for (let c = col; c < col + w; c++) {
    const p = sim.net.cellCenter(block.id, c * ROWS);
    if (falloutBanned(sim, p.x, p.z)) return true;
  }
  return false;
}

function spawnDemand(sim: Sim, zone: ZoneCode, wealth: Wealth): number {
  const d = sim.state.demand;
  const base = zone === ZONE_R ? d.R : zone === ZONE_I ? d.I : d.C;
  // Per-wealth tax: each point above neutral lowers that wealth's spawn chance.
  const tax = sim.taxRate(ZONE_KEY[zone]!, wealth);
  return base - 0.04 * (tax - 9) + 0.04 * (sim.avgTax(ZONE_KEY[zone]!) - 9);
}

export function maxConstructions(sim: Sim): number {
  const n =
    GROWTH.baseConstructions + Math.ceil(sim.state.totals.population * GROWTH.constructionsPerPopulation);
  // Prefab panels (M37's Field workshops) put more up at once; so does a quick match (M43).
  return Math.floor(n * spinoff(sim, 'prefab') * sim.growthPace());
}

export function createBuilding(sim: Sim, block: ZoneBlock, col: number, def: ZonedDef): Building {
  const s = sim.state;
  const b: Building = {
    id: s.nextId++,
    def: def.id,
    zone: def.zone,
    density: def.density,
    wealth: def.wealth,
    level: def.level,
    block: block.id,
    col,
    w: def.w,
    d: def.d,
    x: 0,
    z: 0,
    y: 0,
    angle: 0,
    side: block.side,
    state: BState.Construction,
    progress: 0,
    pop: 0,
    cap: 0,
    employed: 0,
    seekers: 0,
    commute: 0,
    shop: 0,
    happiness: 0.55,
    distress: 0,
    power: 1,
    water: 1,
    sewage: 1,
    polluted: 0,
    garbage: 0,
    noPowerH: 0,
    noWaterH: 0,
    closed: false,
    covFire: 0,
    covPolice: 0,
    covHealth: 0,
    covEdu: 0,
    covPark: 0,
    fire: 0,
    burn: 0,
    rubbleH: 0,
    flooded: 0,
    sick: 0,
    treated: 0,
    edu: def.zone === ZONE_R ? EDUCATION.newcomer : 0,
    seat1: 0,
    seat2: 0,
    seat3: 0,
    good: 0,
    variant: sim.rng.growth.int(1 << 16),
    born: s.tick,
  };
  placeOnLot(sim, b);
  s.buildings.set(b.id, b);
  setLotCells(sim, b, b.id);
  clearTreesUnder(sim, footprint(b, 1));
  sim.markBuildingDirty(b.id);
  return b;
}

/**
 * The zoned ground along connected roads that still stands empty: how many of a zone's smallest lots could
 * begin there, and the roadside squares that none of them can ever cover, with where most of those are (for
 * the advisors, who said "zone more" for years over a strip one row deep).
 */
export function emptyGround(sim: Sim, zone: ZoneCode): { lots: number; useless: number; at?: Vec2 } {
  const { w, d } = zonedDef(zone, 0, 0, 1);
  let lots = 0;
  let useless = 0;
  let most = 0;
  let at: Vec2 | undefined;
  for (const id of sim.blockOrder()) {
    const block = sim.state.net.blocks.get(id);
    if (!block || !sim.isSegmentConnected(block.seg)) continue;
    /** The last column a lot that fits reaches. */
    let covered = -1;
    const none: number[] = [];
    for (let c = 0; c < block.cols; c++) {
      const i = c * ROWS;
      if (block.zone[i] !== zone || !block.valid[i] || block.bld[i]) continue;
      if (lotFits(sim, block, c, w, d, zone)) {
        lots++;
        covered = c + w - 1;
      } else if (c > covered) none.push(i);
    }
    useless += none.length;
    if (none.length > most) {
      most = none.length;
      at = sim.net.cellCenter(id, none[none.length >> 1]!);
    }
  }
  return { lots, useless, at };
}

/** Growth pass every GROWTH.passInterval ticks: construction, spawning, occupancy. */
export function growthPass(sim: Sim): void {
  const s = sim.state;
  const dt = GROWTH.passInterval;
  const pace = sim.growthPace();
  let constructing = 0;
  for (const b of s.buildings.values()) {
    if (b.state !== BState.Construction) continue;
    const def = ZONED_DEFS.get(b.def)!;
    b.progress = Math.min(1, b.progress + (dt * pace) / def.buildTicks);
    if (b.progress >= 1) {
      b.state = BState.Active;
      b.progress = 1;
      b.cap = buildingCapacity(b);
      sim.events.push({ kind: 'built', id: b.id });
    } else if (b.cap === 0) constructing++; // in-place upgrades don't use up new-building slots
    sim.markBuildingDirty(b.id);
  }

  // Over the water (City Life) nobody comes while the boats have no room, or stay in.
  const room = sim.boatGate();
  // Occupancy: residents move towards a target set by happiness and demand.
  for (const b of s.buildings.values()) {
    if (b.zone !== ZONE_R || b.state !== BState.Active) continue;
    const target = Math.round(b.cap * Math.max(0, Math.min(1, 0.3 + b.happiness)));
    if (
      b.pop < target &&
      s.demand.R > GROWTH.moveInMinDemand &&
      sim.isBuildingConnected(b) &&
      room(s.net.blocks.get(b.block)!.seg, ZONE_R)
    ) {
      const before = b.pop;
      b.pop = Math.min(target, b.pop + Math.max(1, Math.ceil(b.cap * Math.min(1, GROWTH.moveIn * pace))));
      welcome(b, before);
    } else if (b.pop > target) {
      b.pop = Math.max(target, b.pop - Math.max(1, Math.ceil(b.cap * GROWTH.moveOut)));
      b.sick = Math.min(b.sick, b.pop);
    }
  }

  // Spawning on empty zoned lots, walking blocks round-robin.
  const ids = sim.blockOrder();
  if (!ids.length) return;
  let budget = maxConstructions(sim) - constructing;
  if (budget <= 0) return;
  const dens = unlockedDensity(sim);
  const fallout = !!s.fallout;
  let idx = ids.findIndex((id) => id > s.cursors.growth);
  if (idx < 0) idx = 0;
  const n = Math.min(GROWTH.blocksPerPass, ids.length);
  for (let k = 0; k < n && budget > 0; k++) {
    const bid = ids[(idx + k) % ids.length]!;
    s.cursors.growth = bid;
    const block = s.net.blocks.get(bid);
    if (!block) continue;
    const seg = s.net.segments.get(block.seg);
    if (!seg || !sim.isSegmentConnected(seg.id)) continue;
    const roadDensity = ROAD_TYPES[seg.type].maxDensity;
    const over = sim.ferryOnly(seg.id);
    for (let c = 0; c < block.cols && budget > 0; c++) {
      const i0 = c * ROWS;
      const zone = block.zone[i0] as ZoneCode;
      if (!zone || !block.valid[i0] || block.bld[i0]) continue;
      if (!room(seg.id, zone)) continue;
      const cell = sim.net.cellCenter(block.id, i0);
      // Ground that fallout has closed (M40) grows nothing.
      if (fallout && lotClosed(sim, block, c, 1)) continue;
      const lv = landValueAt(sim, cell.x, cell.z);
      // Industry's "wealth" is its tier, set by the workforce's education; offices need it too.
      let wealth: Wealth =
        zone === ZONE_I
          ? educationCap(sim, zone, lv)
          : (Math.min(
              wealthFromLandValue(lv),
              maxWealth(sim, block.seg, block.s0 + (c + 0.5) * CELL),
              educationCap(sim, zone, lv),
            ) as Wealth);
      while (wealth > 0 && spawnDemand(sim, zone, wealth) <= 0) wealth = (wealth - 1) as Wealth;
      // Heavy industry's lorries can't go by boat (City Life).
      if (over && !boatsWillDo({ zone, wealth }, over)) continue;
      const demand = spawnDemand(sim, zone, wealth);
      if (demand <= 0) continue;
      let def: ZonedDef | null = null;
      for (let dd = Math.min(roadDensity, densityAt(sim, dens, cell.x, cell.z)); dd >= 0 && !def; dd--) {
        const cand = zonedDef(zone, dd as Density, wealth, 1);
        if (lotFits(sim, block, c, cand.w, cand.d, zone)) def = cand;
      }
      if (!def) continue;
      if (fallout && lotClosed(sim, block, c, def.w)) continue;
      if (!sim.rng.growth.chance(Math.min(1, GROWTH.spawnChance * sim.growthPace()) * Math.min(1, demand)))
        continue;
      createBuilding(sim, block, c, def);
      budget--;
      c += def.w - 1;
    }
  }
}

/**
 * An abandoned building as it would be with people in it again: its mood then decides whether any move
 * back, and the inspector lists what is in it as why the place stands empty.
 */
export function ifLivedIn(b: Building, supply?: Record<Utility, number>): Building {
  const half = Math.round(b.cap / 2);
  const as = { ...b, pop: b.cap, employed: half, seekers: half };
  // (A shop that shut in the dark would open again with the lights on.)
  if (supply) Object.assign(as, supply, supplied(supply) && !b.flooded ? { closed: false } : {});
  return as;
}
const supplied = (s: Record<Utility, number>): boolean => s.power >= 0.5 && s.water >= 0.5;
/** Can one emptied in the dark still count on the lights that are back? (Later it is too far gone.) */
const inTime = (b: Building): boolean => b.good > 0 || b.distress < GROWTH.abandonAt + GROWTH.darkHours;

/** What becomes of an abandoned building as things stand, by the rules of `lifecycle` (for the inspector). */
export interface EmptyOutlook {
  /** The building with people in it again: its factors say what keeps them away. */
  as: Building;
  /** Hours until people move back, or null where nobody will. */
  back: number | null;
  /** All is well there now, but it stood empty too long: it falls into ruin before anyone moves back. */
  tooLate: boolean;
}

export function emptyOutlook(sim: Sim, b: Building): EmptyOutlook {
  const supply = supplyForEmptied(sim).get(b.id);
  const as = ifLivedIn(b, inTime(b) && !lifeForbids(sim) ? supply : undefined);
  const wanted = (home: Building) =>
    computeHappiness(sim, home) >= GROWTH.reoccupyHappiness && sim.isBuildingConnected(b);
  const hours = Math.max(1, GROWTH.reoccupyHours - b.good);
  const left = GROWTH.abandonAt + GROWTH.abandonedDecayHours - b.distress;
  const back = hours <= left && wanted(as) ? hours : null;
  return { as, back, tooLate: back === null && wanted(ifLivedIn(b, supply)) };
}

/**
 * How fast a building's people are giving up on it, in points of distress an hour (they are gone at `abandonAt`):
 * twice as fast cut off from the highway, and 0 where nothing drives them out.
 */
function distressRate(sim: Sim, b: Building): number {
  if (!sim.isBuildingConnected(b)) return 2;
  // Nobody stays long in a building without power or water, however nice the neighbourhood.
  return b.happiness < GROWTH.distressHappiness || b.power < 0.5 || b.water < 0.5 ? 1 : 0;
}

/** Game hours until a building in decline empties, or null for one that is well, or getting over it. */
export function hoursToEmpty(sim: Sim, b: Building): number | null {
  const rate = distressRate(sim, b);
  return rate ? Math.max(1, Math.ceil((GROWTH.abandonAt - b.distress) / rate)) : null;
}

/** Hourly lifecycle: distress and abandonment, recovery, upgrades. */
export function lifecycle(sim: Sim): void {
  const s = sim.state;
  const dens = unlockedDensity(sim);
  const room = sim.boatGate();
  // (In a weekly challenge from before this the dark ones stay empty: its runs replay to the town they came to.)
  const supply = lifeForbids(sim) ? null : supplyForEmptied(sim);
  const ids = [...s.buildings.keys()];
  for (const id of ids) {
    const b = s.buildings.get(id);
    if (!b) continue;
    if (b.state === BState.Abandoned) {
      const now = inTime(b) ? supply?.get(b.id) : undefined;
      const h = computeHappiness(sim, ifLivedIn(b, now));
      b.good = h >= GROWTH.reoccupyHappiness && sim.isBuildingConnected(b) ? b.good + 1 : 0;
      if (b.good >= GROWTH.reoccupyHours) {
        b.state = BState.Active;
        b.distress = 0;
        b.good = 0;
        if (now && supplied(now)) {
          Object.assign(b, now, { noPowerH: 0, noWaterH: 0 });
          if (!b.flooded) b.closed = false;
        }
        sim.markBuildingDirty(b.id);
        continue;
      }
      // Left empty long enough, it falls into ruin; the rubble clears and the lot can grow again.
      b.distress++;
      if (b.distress >= GROWTH.abandonAt + GROWTH.abandonedDecayHours) toRubble(sim, b, 'decayed');
      continue;
    }
    if (b.state !== BState.Active) continue;
    // Heritage districts (M21): buildings keep their character, never retooled or rebuilt grander.
    const heritage = sim.policyAt('heritage', b.x, b.z);
    const rate = distressRate(sim, b);
    if (rate) b.distress += rate;
    else b.distress = Math.max(0, b.distress - GROWTH.recoverRate);
    if (b.distress >= GROWTH.abandonAt) {
      b.state = BState.Abandoned;
      b.pop = 0;
      b.sick = 0;
      b.employed = 0;
      b.seekers = 0;
      b.good = 0;
      sim.markBuildingDirty(b.id);
      sim.events.push({ kind: 'abandoned', id: b.id });
      continue;
    }
    // Heritage keeps buildings as they are; so does ground that fallout has closed (M40).
    if (heritage || (s.fallout && falloutBanned(sim, b.x, b.z))) {
      b.good = 0;
      continue;
    }
    // Industry retools to the cleaner tier an educated workforce supports.
    if (b.zone === ZONE_I && sim.rng.growth.chance(GROWTH.retoolChance)) {
      const tier = educationCap(sim, ZONE_I, landValueAt(sim, b.x, b.z));
      if (tier > b.wealth) {
        upgradeBuilding(sim, b, zonedDef(ZONE_I, b.density, tier, b.level), b.w, b.d);
        continue;
      }
    }
    // Upgrades.
    const occupancy = b.cap > 0 ? b.pop / b.cap : 0;
    if (b.happiness >= GROWTH.upgradeHappiness && occupancy >= GROWTH.upgradeOccupancy) b.good++;
    else b.good = 0;
    if (b.good < GROWTH.upgradeChecks) continue;
    // A bigger building over the water needs room on the boats too (City Life).
    if (!room(s.net.blocks.get(b.block)?.seg ?? 0, b.zone)) continue;
    // Only grow when the city wants more of this zone.
    const zoneDemand = b.zone === ZONE_R ? s.demand.R : b.zone === ZONE_I ? s.demand.I : s.demand.C;
    if (zoneDemand <= 0) continue;
    if (!sim.rng.growth.chance(Math.min(1, GROWTH.upgradeChance * sim.growthPace()))) continue;
    const block = s.net.blocks.get(b.block);
    const seg = block ? s.net.segments.get(block.seg) : undefined;
    if (!block || !seg) continue;
    const roadDensity = ROAD_TYPES[seg.type].maxDensity;
    const lv = landValueAt(sim, b.x, b.z);
    const wealth: Wealth =
      b.zone === ZONE_I
        ? (Math.max(b.wealth, educationCap(sim, b.zone, lv)) as Wealth)
        : (Math.max(
            b.wealth,
            Math.min(
              wealthFromLandValue(lv),
              maxWealth(sim, block.seg, block.s0 + (b.col + b.w / 2) * CELL),
              educationCap(sim, b.zone, lv),
            ),
          ) as Wealth);
    let next: ZonedDef | null = null;
    if (b.level < 3) next = zonedDef(b.zone, b.density, wealth, (b.level + 1) as Level);
    else if (b.density < Math.min(roadDensity, densityAt(sim, dens, b.x, b.z)))
      next = zonedDef(b.zone, (b.density + 1) as Density, wealth, 1);
    if (!next) {
      b.good = 0;
      continue;
    }
    // Prefer the archetype's full lot; otherwise deepen, otherwise rebuild on the same lot.
    const shapes: [number, number][] = [
      [next.w, next.d],
      [b.w, Math.max(b.d, next.d)],
      [b.w, b.d],
    ];
    const shape = shapes.find(([w, d]) => lotFits(sim, block, b.col, w, d, b.zone, b.id));
    if (!shape || (next.density > b.density && shape[0] * shape[1] < next.w * next.d)) {
      b.good = 0;
      continue;
    }
    upgradeBuilding(sim, b, next, shape[0], shape[1]);
  }
}

export function upgradeBuilding(sim: Sim, b: Building, next: ZonedDef, w = next.w, d = next.d): void {
  setLotCells(sim, b, 0);
  b.def = next.id;
  b.density = next.density;
  b.wealth = next.wealth;
  b.level = next.level;
  b.w = w;
  b.d = d;
  b.state = BState.Construction;
  b.progress = 0;
  b.good = 0;
  placeOnLot(sim, b);
  setLotCells(sim, b, b.id);
  clearTreesUnder(sim, footprint(b, 1));
  sim.markBuildingDirty(b.id);
  sim.events.push({ kind: 'upgrading', id: b.id });
}

export { CELL };

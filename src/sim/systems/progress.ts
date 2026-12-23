import { chronicleEvent } from './chronicle';
import { ACHIEVEMENTS } from '../../data/achievements';
import { MILESTONES } from '../../data/progression';
import { ZONE_R } from '../../data/zones';
import { isPlayerRoad } from '../../data/roads';
import type { Sim } from '../sim';
import { BState } from '../world/buildings';
import { civicDef } from '../world/civic';
import { lifeForbids } from './scenario';

/** Is each achievement's goal met right now? (Sim state only; checked hourly.) */
const CHECKS: Record<string, (sim: Sim) => boolean> = {
  // A new city starts with the regional highway and railway, which nobody built (P9). And "off the
  // highway" means it: a road that can't reach it is one nobody can ever move in along.
  firstStreet: (sim) =>
    [...sim.state.net.segments.values()].some((s) => isPlayerRoad(s.type) && sim.isSegmentConnected(s.id)),
  village: (sim) => sim.state.progress.peak >= 800,
  lightsOn: (sim) => {
    const u = sim.state.utilityStats;
    return (
      sim.state.totals.population >= 500 &&
      u.power.unserved === 0 &&
      u.water.unserved === 0 &&
      u.sewage.unserved === 0
    );
  },
  // Awarded as it happens (`loanPaidOff`): nothing of a loan is left to see an hour later.
  debtFree: (sim) => sim.state.progress.achievements.debtFree !== undefined,
  safeStreets: (sim) => {
    if (sim.state.totals.population < 2_000) return false;
    const homes = [...sim.state.buildings.values()].filter(
      (b) => b.zone === ZONE_R && b.state === BState.Active,
    );
    const ok = homes.filter((b) => b.covFire >= 0.5 && b.covPolice >= 0.5).length;
    return homes.length > 0 && ok >= homes.length * 0.9;
  },
  greenGrid: (sim) => {
    if (sim.state.totals.population < 2_000 || sim.state.utilityStats.power.unserved > 0) return false;
    const plants = [...sim.state.civics.values()].filter((c) => civicDef(c).output?.power);
    return plants.length > 0 && plants.every((c) => c.def === 'wind' || c.def === 'solar');
  },
  scholars: (sim) => {
    if (sim.state.totals.population < 5_000) return false;
    let n = 0;
    let sum = 0;
    for (const b of sim.state.buildings.values())
      if (b.zone === ZONE_R && b.pop > 0) {
        n += b.pop;
        sum += b.edu * b.pop;
      }
    return n > 0 && sum / n >= 2;
  },
  comeback: (sim) =>
    sim.state.progress.recoverTo > 0 && sim.state.totals.population > sim.state.progress.recoverTo,
  touristTrap: (sim) => sim.state.tourism.visitors >= 1_000,
  skyline: (sim) => [...sim.state.civics.values()].filter((c) => !!civicDef(c).tourism?.draw).length >= 3,
  nestEgg: (sim) => sim.state.treasury >= 500_000,
  metropolis: (sim) => sim.state.progress.peak >= 100_000,
  // The dome stopped an atom bomb (M40).
  underTheDome: (sim) => (sim.state.war?.atom?.stopped ?? 0) > 0,
  // The city finished the atom bomb first (M40): its own sim's fact in a city of its own, the region's word in one of many.
  firstBomb: (sim) => sim.state.war?.atom?.first === true,
};

/**
 * Hourly: remember the highest population reached (unlocks keep once earned), announce each
 * milestone the first time the city gets there, and award achievements (not in sandbox mode).
 */
export function progressHour(sim: Sim): void {
  const s = sim.state;
  const p = s.progress;
  const pop = s.totals.population;
  if (pop > p.peak) p.peak = pop;
  while (p.milestone + 1 < MILESTONES.length && p.peak >= MILESTONES[p.milestone + 1]!.population) {
    p.milestone++;
    sim.events.push({ kind: 'milestone', id: p.milestone });
    chronicleEvent(sim, 'milestone', p.milestone);
  }
  for (const a of ACHIEVEMENTS)
    if (p.achievements[a.id] === undefined && CHECKS[a.id]!(sim)) award(sim, a.id);
}

/** An achievement won: once, and never in sandbox mode. */
function award(sim: Sim, id: string): void {
  const s = sim.state;
  if (s.options.sandbox || s.progress.achievements[id] !== undefined) return;
  s.progress.achievements[id] = s.tick;
  sim.events.push({ kind: 'achievement', id: ACHIEVEMENTS.findIndex((a) => a.id === id) });
}

/**
 * A loan is paid off: with its last instalment, or early by the player (`early`; the runs of the first weekly
 * challenges were recorded when that won nothing, and must still come to the same city).
 */
export function loanPaidOff(sim: Sim, early = false): void {
  if (!early || !lifeForbids(sim)) award(sim, 'debtFree');
}

/**
 * A disaster is over: one that flattened ten buildings sets a comeback target, the peak so far. Told to the
 * hour's round by `sim.events` this was lost: a page takes those many times a second, so a player almost never
 * got a target, and in a shared city one machine might have it and another not. (Nor did the runs of the first
 * weekly challenges, played on such pages.)
 */
export function disasterPassed(sim: Sim, destroyed: number): void {
  const p = sim.state.progress;
  if (destroyed >= 10 && !lifeForbids(sim)) p.recoverTo = Math.max(p.recoverTo, p.peak);
}

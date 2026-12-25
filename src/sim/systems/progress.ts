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
  // (The last instalment is paid in this same tick, so the news of it is still here.)
  debtFree: (sim) => sim.events.some((e) => e.kind === 'loanRepaid'),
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
    // (The big project's tower stands in the sun too, and one still being built gives nothing yet; a challenge
    // from before City Life goes by the rule its runs were played to.)
    const old = !!lifeForbids(sim);
    const clean = (def: string) => def === 'wind' || def === 'solar' || (def === 'helioarray' && !old);
    const plants = [...sim.state.civics.values()].filter(
      (c) => civicDef(c).output?.power && (old || !c.build),
    );
    return plants.length > 0 && plants.every((c) => clean(c.def));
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
  // (A big project is a landmark once it is finished; a challenge from before City Life counted its groundworks.)
  skyline: (sim) =>
    [...sim.state.civics.values()].filter(
      (c) => !!civicDef(c).tourism?.draw && (!c.build || !!lifeForbids(sim)),
    ).length >= 3,
  nestEgg: (sim) => sim.state.treasury >= 500_000,
  metropolis: (sim) => sim.state.progress.peak >= 100_000,
  // The dome stopped an atom bomb (M40).
  underTheDome: (sim) => (sim.state.war?.atom?.stopped ?? 0) > 0,
  // The city finished the atom bomb first (M40): its own sim's fact in a city of its own, the region's word in one of many.
  firstBomb: (sim) => sim.state.war?.atom?.first === true,
};

/** Buildings a disaster must flatten to make growing back an achievement. */
const COMEBACK = 10;

/**
 * A disaster is over: one that flattened ten buildings sets a comeback target, the peak so far. (Here and not
 * from the notice an hour's check may find: a page takes the notices away with every frame it draws, so the
 * target was hardly ever set, and two copies of a city, or a challenge's run and its replay, came apart.)
 */
export function comebackFrom(sim: Sim, destroyed: number): void {
  if (destroyed < COMEBACK) return;
  // A challenge from before City Life counts it as its replays always have, by the hour (`progressHour`).
  if (lifeForbids(sim)) sim.flattened = true;
  else aimPast(sim);
}

function aimPast(sim: Sim): void {
  const p = sim.state.progress;
  p.recoverTo = Math.max(p.recoverTo, p.peak);
}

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
  // (In those challenges the target went on rising with the city, and does: their runs are played again.)
  if ((sim.flattened || p.recoverTo > 0) && lifeForbids(sim)) aimPast(sim);
  if (s.options.sandbox) return;
  ACHIEVEMENTS.forEach((a, i) => {
    if (p.achievements[a.id] !== undefined || !CHECKS[a.id]!(sim)) return;
    p.achievements[a.id] = s.tick;
    sim.events.push({ kind: 'achievement', id: i });
  });
}

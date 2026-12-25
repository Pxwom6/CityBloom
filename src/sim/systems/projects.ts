import { CIVIC, type CivicDef } from '../../data/civic';
import { requirementStatus, type RequirementContext, type RequirementStatus } from '../../data/projects';
import type { Sim } from '../sim';
import type { Civic } from '../world/civic';
import { dateOf, HOURLY_AT, START_TICK_OFFSET, TICKS_PER_HOUR, TICKS_PER_MONTH } from '../time';
import { civicOnline } from '../world/civic';
import { chronicleEvent } from './chronicle';
import { researched, researchTree } from './research';
import { civicRunning } from './atom';

/**
 * Big projects (M17): civic buildings raised in stages over months. Placing one pays for its first
 * stage; as each month closes the stage in hand moves on, and when it's done the next stage starts
 * if the treasury can pay for it (otherwise the site waits, and says so). Until the last stage is
 * finished the building does nothing (`civicOnline` is false) and costs no upkeep.
 */

/** Construction in hand: the stage being built and the months spent on it. */
export interface ProjectBuild {
  stage: number;
  months: number;
  /** The last stage finished but the next couldn't be paid for yet. */
  waiting: boolean;
  /**
   * A war project's (M37: the superweapon buildings) war clock when its stage started, counted from
   * the month's start: the stage ends only once the war clock has run its months too, so a city
   * ahead of its region's fair clock waits as its research does. Absent on other projects.
   */
  clock?: number;
}

/**
 * The war clock a war project's stage counts from when it starts (M37): the war hours since the
 * month began are taken off, as the stage's months count from the month's start. In a city of its
 * own the war clock runs an hour a game hour (the economy's minute of each), so the stage ends at
 * the month close it always did. Under a region's fair clock it counts from now.
 */
export function stageClock(sim: Sim): number {
  const s = sim.state;
  const w = s.war;
  if (!w) return 0;
  // Under a region's cap the war clock may not have run the month's hours so far: count from now.
  if (w.clockCap !== undefined) return w.clock;
  const intoMonth = (s.tick + START_TICK_OFFSET) % TICKS_PER_MONTH;
  const start = s.tick - intoMonth;
  // War hours run at the economy's minute of each hour after the month's start, up to now.
  const hours = (t: number) => Math.floor((t - HOURLY_AT.economy) / TICKS_PER_HOUR);
  return w.clock - (hours(s.tick) - hours(start));
}

/**
 * Is this a war project (M37): a superweapon building or (M40) one of the atom bomb's, built on the
 * war clock as well as by months?
 */
export function warProject(def: CivicDef): boolean {
  return !!def.project && (!!def.military?.superweapon || !!def.military?.atom);
}

/** What a project's requirements are checked against in this city. */
export function requirementContext(sim: Sim): RequirementContext {
  const s = sim.state;
  return {
    // Unlock-all lifts the population bars, as it does every other unlock.
    population: s.unlockAll ? Infinity : Math.max(s.progress.peak, s.totals.population),
    education: s.totals.eduWorkforce,
    visitors: s.tourism.visitors,
    runs: (id) => [...s.civics.values()].some((c) => c.def === id && !c.build),
    researched: (key) => researched(sim, key),
    tree: researchTree(sim),
    online: (id) => civicRunning(sim, id),
  };
}

/** Every requirement of a project and whether the city meets it. */
export function projectRequirements(sim: Sim, def: CivicDef): RequirementStatus[] {
  const ctx = requirementContext(sim);
  return (def.project?.requires ?? []).map((r) => requirementStatus(r, ctx));
}

/** Why a project can't be started yet, or null. Sandbox cities skip the requirements. */
export function projectBlocked(sim: Sim, def: CivicDef): string | null {
  if (sim.state.options.sandbox) return null;
  const all = projectRequirements(sim, def);
  const at = all.findIndex((r) => !r.met);
  const missing = all[at];
  if (!missing) return null;
  // ("The city runs a hotel" is for the checklist: what is needed is a hotel.)
  const r = def.project!.requires[at]!;
  const { label } = r.kind === 'civic' ? r : missing;
  return `Needs ${label.charAt(0).toLowerCase()}${label.slice(1)} (${missing.now})`;
}

/** What a project costs in all, and what its first stage costs (paid when it's placed). */
export function projectCost(def: CivicDef): { total: number; first: number } {
  const stages = def.project?.stages ?? [];
  return { total: stages.reduce((a, st) => a + st.cost, 0), first: stages[0]?.cost ?? def.cost };
}

/** The price to put a civic building down: a project's first stage, or the building's cost. */
export function placementPrice(def: CivicDef): number {
  return def.project ? projectCost(def).first : def.cost;
}

/** Months a project still needs, if every stage starts on time. */
export function monthsLeft(c: Civic): number {
  const def = CIVIC.get(c.def)!;
  if (!c.build || !def.project) return 0;
  let m = def.project.stages[c.build.stage]!.months - c.build.months;
  for (let k = c.build.stage + 1; k < def.project.stages.length; k++) m += def.project.stages[k]!.months;
  return Math.max(0, m);
}

/** As each month closes: move every building site on, starting the next stage where it can. */
export function projectsMonth(sim: Sim): void {
  const s = sim.state;
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    const b = c.build;
    const def = CIVIC.get(c.def);
    if (!b || !def?.project) continue;
    const stages = def.project.stages;
    if (!b.waiting) b.months++;
    if (b.months < stages[b.stage]!.months) continue;
    // A war project's stage (M37) also waits for the war clock to run its months.
    if (b.clock !== undefined && (s.war?.clock ?? 0) - b.clock < 24 * stages[b.stage]!.months) continue;
    if (b.stage + 1 >= stages.length) {
      delete c.build;
      sim.civicStatusChanged(c.id);
      sim.events.push({ kind: 'projectDone', id: c.id });
      chronicleEvent(sim, 'project', c.def);
      continue;
    }
    const next = stages[b.stage + 1]!;
    if (!s.options.sandbox && s.treasury < next.cost) {
      if (!b.waiting) sim.events.push({ kind: 'projectWaiting', id: c.id });
      b.waiting = true;
      continue;
    }
    sim.spend(next.cost, 'projects');
    c.cost += next.cost;
    b.stage++;
    b.months = 0;
    b.waiting = false;
    if (b.clock !== undefined) b.clock = s.war?.clock ?? 0;
    sim.civicStatusChanged(c.id);
    sim.events.push({ kind: 'projectStage', id: c.id });
  }
}

/** A finished project that is running (online and on a connected road), if the city has one. */
export function openProject(sim: Sim, defId: string): Civic | undefined {
  for (const c of sim.state.civics.values())
    if (c.def === defId && civicOnline(c) && c.access && sim.isSegmentConnected(c.access.seg)) return c;
  return undefined;
}

/**
 * Perks that happen on a schedule, as each month closes: the stadium's match days (visitors, a
 * crowd on the roads and a cheer for the whole city) and the launch complex's launches.
 */
export function projectEvents(sim: Sim): void {
  const s = sim.state;
  const month = dateOf(s.tick).totalMonths;
  const stadium = openProject(sim, 'stadium');
  const md = CIVIC.get('stadium')?.project?.matchDays;
  if (stadium && md && month % md.every === 0) {
    s.matchDay = { civic: stadium.id, until: s.tick + TICKS_PER_MONTH };
    sim.events.push({ kind: 'matchDay', id: stadium.id });
  } else if (s.matchDay && s.tick >= s.matchDay.until) s.matchDay = null;
  const launch = openProject(sim, 'launchsite');
  const every = CIVIC.get('launchsite')?.project?.research?.every ?? 3;
  if (launch && month % every === 0) sim.events.push({ kind: 'launch', id: launch.id });
}

/** A launch month's lift to approval (the whole month after a launch), or 0. */
export function launchCheer(sim: Sim): number {
  const r = CIVIC.get('launchsite')?.project?.research;
  if (!r || !openProject(sim, 'launchsite')) return 0;
  return dateOf(sim.state.tick).totalMonths % r.every === 0 ? r.approval : 0;
}

/** The match day under way, if any: visitors it draws, cars to the ground, and the city's cheer. */
export function matchDayNow(
  sim: Sim,
): { civic: Civic; visitors: number; trips: number; approval: number } | null {
  const s = sim.state;
  const md = s.matchDay;
  const def = CIVIC.get('stadium')?.project?.matchDays;
  if (!md || !def || s.tick >= md.until) return null;
  const civic = s.civics.get(md.civic);
  if (!civic || !civicOnline(civic)) return null;
  return { civic, visitors: def.visitors, trips: def.trips, approval: def.approval };
}

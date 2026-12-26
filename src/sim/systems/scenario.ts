import { CIVIC } from '../../data/civic';
import { goalMet, SCENARIO, starMet, type ScenarioDef, type ScenarioGoal } from '../../data/scenarios';
import { UNIT } from '../../data/war';
import { WATER_DEFS } from '../../data/waterLife';
import { ZONE_C, ZONE_I, ZONE_R } from '../../data/zones';
import { objectiveSpots } from '../battle/layout';
import type { CommandResult } from '../commands';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import { districtAt, emptyDistrictCells } from './districts';
import { dateOf, START_TICK_OFFSET, TICKS_PER_MONTH } from '../time';
import { BState } from '../world/buildings';
import { CHRONICLE_SERIES, monthFigures, type SeriesKey } from './chronicle';
import { openProject } from './projects';
import { planRaid } from './raids';
import { challengeScore, challengeWords, LANDS_WEEK, type ChallengeDef } from '../../data/challenges';
import { scriptedDisaster } from './disasters';

/**
 * Scenarios (M18): the city's scenario, if it's playing one. Goals are checked as each month closes
 * (all must hold at once, each for as many months in a row as it asks); the scenario is lost when
 * time runs out, the city goes bankrupt, or (where it says so) an election is lost. After it ends the
 * city plays on as an ordinary one.
 */

export interface ScenarioState {
  id: string;
  /** Tick it began. */
  start: number;
  status: 'playing' | 'won' | 'lost';
  stars: number;
  /** Tick it was won or lost (-1 while playing). */
  end: number;
  reason: '' | 'time' | 'bankrupt' | 'election';
  /** Month closes in a row each goal has held. */
  held: number[];
  /** The buildings standing when it began (their ids, by zone), for a `standing` goal (M39). */
  base?: Record<'R' | 'C' | 'I', number[]>;
  /** The district cells its goal's district covered when it began, for a `districtTraffic` goal. */
  area?: number[];
  /** The raids its script has sent, in order (M39: their ids). */
  waves?: number[];
  /** Things that happened since it began (M39): wars won, districts lost, towns freed. */
  facts?: Partial<Record<ScenarioFact, number>>;
  /** Truckloads a day onto ships at the last round of traffic, for a `shipped` goal. */
  shipped?: number;
  /**
   * A weekly challenge (M44): where the highway comes in (the small map's middle), whether its
   * disaster has struck, and its score once it's over.
   */
  center?: { x: number; z: number };
  disasterDone?: true;
  score?: number;
}

/** What the scenario keeps count of as it happens (M39). */
export type ScenarioFact = 'warWon' | 'districtsLost' | 'liberated';

export interface ScenarioSummary {
  id: string;
  status: ScenarioState['status'];
  stars: number;
  reason: ScenarioState['reason'];
  /** Months left (fractional) while playing; months taken once it's over. */
  monthsLeft: number;
  monthsTaken: number;
  /** A weekly challenge (M44): its week, and the score (so far, or at the end). */
  challenge?: { week: number; score: number; final: boolean };
  goals: {
    measure: ScenarioGoal['measure'];
    label: string;
    value: number;
    min?: number;
    max?: number;
    met: boolean;
    held: number;
    hold: number;
  }[];
}

export function scenarioDef(sim: Sim): ScenarioDef | undefined {
  const sc = sim.state.scenario;
  if (!sc) return undefined;
  // A weekly challenge's definition travels in the city's options (M44).
  const ch = sim.state.options.challenge;
  return ch && ch.id === sc.id ? ch : SCENARIO.get(sc.id);
}

/** The city's weekly challenge, if it's playing (or played) one (M44). */
export function challengeDef(sim: Sim): ChallengeDef | undefined {
  const ch = sim.state.options.challenge;
  return ch && sim.state.scenario?.id === ch.id ? ch : undefined;
}

/**
 * The weekly challenge whose run is still being played (its last tick with it): every page that checks the
 * run plays it again and must come to the same town. Once it is over the town is like any other.
 */
export function challengeRunning(sim: Sim): ChallengeDef | undefined {
  const def = challengeDef(sim);
  const end = sim.state.scenario?.end ?? -1;
  return def && (end < 0 || sim.state.tick <= end) ? def : undefined;
}

/**
 * City Life in a weekly challenge: festivals, the beach and the shore's buildings join in with the new lands
 * (`LANDS_WEEK`). A run with one of them in it would be thrown off the board by every page from before them,
 * and the runs already there were made without. Why not, or null.
 */
export function lifeForbids(sim: Sim): string | null {
  const def = challengeRunning(sim);
  return def && def.week < LANDS_WEEK
    ? 'This week’s challenge is played without festivals, beaches or boats'
    : null;
}

/**
 * Start the weekly challenge the city was founded for (M44, from `Sim.create`): a scenario whose
 * definition is the city's own, with the highway's end as the small map's middle.
 */
export function startChallenge(sim: Sim): void {
  const def = sim.state.options.challenge;
  if (!def || sim.state.scenario) return;
  const s = sim.state;
  s.weather.seasons = def.weather?.seasons ?? true;
  s.weather.intensity = def.weather?.intensity ?? 2;
  s.region = { neighbours: [], deals: [], nextDeal: s.region.nextDeal };
  s.election.nextMonth = -1;
  s.election.promises = [];
  const hw = s.net.nodes.get(s.highway.connect);
  s.scenario = {
    id: def.id,
    start: s.tick,
    status: 'playing',
    stars: 0,
    end: -1,
    reason: '',
    held: def.goals.map(() => 0),
    ...(hw ? { center: { x: hw.x, z: hw.z } } : {}),
  };
}

/** A weekly challenge's score as things stand (M44): what it would be if it ended now (or what it was). */
export function challengeScoreNow(sim: Sim): number {
  const sc = sim.state.scenario;
  const def = challengeDef(sim);
  if (!sc || !def) return 0;
  if (sc.score !== undefined) return sc.score;
  const figures = monthFigures(sim);
  const months = Math.ceil((sim.state.tick - sc.start) / TICKS_PER_MONTH - 1e-9);
  return challengeScore(
    def,
    def.goals.map((g) => goalValue(sim, g, figures)),
    goalValue(sim, { measure: def.extra.measure, label: '' }, figures),
    false,
    months,
  );
}

/** Tick the scenario's time runs out: the first month close on or after its months are up. */
function deadline(sc: ScenarioState, def: ScenarioDef): number {
  const due = sc.start + def.months * TICKS_PER_MONTH;
  // Months close when the clock (START_TICK_OFFSET ahead of the tick) passes midnight.
  const into = (due + START_TICK_OFFSET) % TICKS_PER_MONTH;
  return into === 0 ? due : due + TICKS_PER_MONTH - into;
}

/** Start a scenario on the city that's loaded (its starting save). */
export function startScenario(sim: Sim, id: string, dryRun: boolean): CommandResult {
  const def = SCENARIO.get(id);
  if (!def) return { ok: false, reason: 'Unknown scenario' };
  if (sim.state.scenario) return { ok: false, reason: 'This city is already playing a scenario' };
  if (dryRun) return { ok: true, cost: 0 };
  const s = sim.state;
  s.options = { ...s.options, sandbox: false, disasters: def.disasters, elections: def.elections };
  s.weather.seasons = def.weather?.seasons ?? true;
  s.weather.intensity = def.weather?.intensity ?? 2;
  // Neighbours (M23): a scenario that doesn't mention them is played without them, so the puzzle
  // is the town's own.
  if (!def.region) s.region = { neighbours: [], deals: [], nextDeal: s.region.nextDeal };
  if (!def.elections) {
    s.election.nextMonth = -1;
    s.election.promises = [];
  }
  s.scenario = {
    id,
    start: s.tick,
    status: 'playing',
    stars: 0,
    end: -1,
    reason: '',
    held: def.goals.map(() => 0),
  };
  // A goal over the buildings standing counts them as the scenario begins (M39).
  if (
    [...def.goals, ...def.stars.flatMap((r) => (r.goal ? [r.goal] : []))].some(
      (g) => g.measure === 'standing',
    )
  )
    s.scenario.base = standingBase(sim);
  // One over a district's roads is about that ground, whatever the player does with the district.
  const over = def.goals.find((g) => g.measure === 'districtTraffic')?.district;
  if (over !== undefined)
    s.scenario.area = [...s.districtCells.keys()].filter((k) => s.districtCells[k] === over);
  return { ok: true, cost: 0 };
}

/** The buildings of the town, not in rubble, by zone (M39). */
function standingBase(sim: Sim): NonNullable<ScenarioState['base']> {
  const base: NonNullable<ScenarioState['base']> = { R: [], C: [], I: [] };
  for (const b of sim.state.buildings.values()) {
    if (b.state === BState.Rubble) continue;
    if (b.zone === ZONE_R) base.R.push(b.id);
    else if (b.zone === ZONE_C) base.C.push(b.id);
    else if (b.zone === ZONE_I) base.I.push(b.id);
  }
  for (const ids of Object.values(base)) ids.sort((a, b) => a - b);
  return base;
}

/** The share (%) of the buildings the scenario began with (of this zone, or all) that still stand, not in rubble (M39). */
function standingShare(sim: Sim, g: ScenarioGoal): number {
  const base = sim.state.scenario?.base;
  if (!base) return 100;
  const ids = g.zone ? base[g.zone] : [...base.R, ...base.C, ...base.I];
  if (!ids.length) return 100;
  let n = 0;
  for (const id of ids) {
    const b = sim.state.buildings.get(id);
    if (b && b.state !== BState.Rubble) n++;
  }
  return Math.round((n / ids.length) * 1000) / 10;
}

/** Something the scenario counts happened (M39); nothing happens when no scenario is playing. */
export function scenarioFact(sim: Sim, fact: ScenarioFact): void {
  const sc = sim.state.scenario;
  if (!sc || sc.status !== 'playing') return;
  const facts = (sc.facts ??= {});
  facts[fact] = (facts[fact] ?? 0) + 1;
}

/** Whether the city's scenario scripts its invasion: the neighbours raid and declare war only as it says (M39). */
export function scriptedInvasion(sim: Sim): boolean {
  const sc = sim.state.scenario;
  if (!sc || sc.status !== 'playing') return false;
  return !!SCENARIO.get(sc.id)?.script;
}

/** Waves of the script fought to an end: sent, and neither on their way nor being fought. */
function wavesDone(sim: Sim): number {
  const sc = sim.state.scenario;
  const w = sim.state.war;
  if (!sc?.waves || !w) return 0;
  return sc.waves.filter((id) => w.battle?.id !== id && !w.incoming?.some((r) => r.id === id)).length;
}

/**
 * The script's next wave, if it is due (M39): the neighbour sets off with the force the script
 * names, on the war's own dice. A raid already on its way or being fought holds it to the next month.
 */
function fireScript(sim: Sim, sc: ScenarioState, def: ScenarioDef): void {
  const w = sim.state.war;
  const step = def.script?.[sc.waves?.length ?? 0];
  if (!w || !step) return;
  const elapsed = dateOf(sim.state.tick).totalMonths - dateOf(sc.start).totalMonths;
  if (elapsed < step.month || w.battle || w.incoming?.length) return;
  const n = sim.state.region.neighbours.filter((x) => x.rival && !x.player)[step.raid.rival];
  if (!n?.rival) return;
  const rng = new Rng(w.rng);
  const raid = planRaid(sim, n, n.rival, rng, step.raid.hours);
  w.rng = rng.getState();
  const units = step.raid.units?.filter((k) => UNIT.has(k)).slice(0, 24);
  if (units?.length) {
    raid.units = units.map((kind) => ({ kind, hp: 1 }));
    // Its warning (already given) counts the force it brings.
    for (const e of sim.events)
      if (e.kind === 'raidWarning' && e.id === raid.id && e.info) e.info.units = raid.units.length;
  }
  if (step.raid.target && (step.raid.target === 'military' || objectiveSpots(sim, step.raid.target).length))
    raid.target = step.raid.target;
  (sc.waves ??= []).push(raid.id);
}

const seaports = (sim: Sim) => [...sim.state.civics.values()].filter((c) => CIVIC.get(c.def)?.seaport);

const shippedNow = (sim: Sim): number =>
  Math.round(seaports(sim).reduce((n, c) => n + (sim.railFreight.get(c.id) ?? 0), 0));

/**
 * A round of traffic is over: what went by sea is kept with the scenario that asks for it. (The round's own
 * figures aren't saved, so a city opened between the month's last round and its close had shipped nothing.)
 */
export function scenarioShipped(sim: Sim): void {
  const sc = sim.state.scenario;
  if (sc?.status === 'playing' && scenarioDef(sim)?.goals.some((g) => g.measure === 'shipped'))
    sc.shipped = shippedNow(sim);
}

/** A goal's current value (`figures` are the city history's figures, if already worked out). */
export function goalValue(sim: Sim, g: ScenarioGoal, figures?: number[]): number {
  const s = sim.state;
  const figs = () => figures ?? (figures = monthFigures(sim));
  const series = CHRONICLE_SERIES.indexOf(g.measure as SeriesKey);
  if (series >= 0) return figs()[series]!;
  switch (g.measure) {
    case 'net': {
      const f = figs();
      return f[CHRONICLE_SERIES.indexOf('income')]! - f[CHRONICLE_SERIES.indexOf('spending')]!;
    }
    case 'visitors':
      return s.tourism.visitors;
    case 'abandoned': {
      let n = 0;
      for (const b of s.buildings.values()) if (b.state === BState.Abandoned) n++;
      return n;
    }
    case 'loans':
      return s.economy.loans.length;
    case 'project':
      return g.def && openProject(sim, g.def) ? 1 : 0;
    case 'election': {
      const start = s.scenario?.start ?? 0;
      return s.election.results.some((r) => r.won && r.tick >= start) ? 1 : 0;
    }
    case 'trucks':
      return Math.round(s.traffic.get(s.highway.segment) ?? 0);
    case 'districtTraffic': {
      // The roads on the ground it covered as the scenario began: dissolved, rubbed out or drawn again
      // somewhere quiet, the old market is where it was. (A game begun before that was kept goes by the
      // district as it is now, and one that is gone, or has no road in it, can't meet the goal.)
      const area = s.scenario?.area;
      const cells = area ? emptyDistrictCells() : s.districtCells;
      area?.forEach((k) => (cells[k] = 1));
      const id = area ? 1 : g.district;
      let most = -1;
      for (const seg of s.net.segments.values()) {
        const c = sim.net.curve(seg.id);
        const p = c.pointAt(c.length / 2);
        if (districtAt(cells, p.x, p.z) === id) most = Math.max(most, s.traffic.get(seg.id) ?? 0);
      }
      return most < 0 ? (area ? 0 : Infinity) : Math.round(most);
    }
    case 'shipped':
      return seaports(sim).length ? (s.scenario?.shipped ?? shippedNow(sim)) : 0;
    case 'powered': {
      const u = s.utilityStats.power;
      const n = u.served + u.unserved;
      return n ? Math.round((u.served / n) * 1000) / 10 : 100;
    }
    case 'riders': {
      // (A challenge from before City Life counts them by the lines, as its runs did.)
      if (lifeForbids(sim))
        return sim
          .lines()
          .filter((l) => l.mode !== 'bus')
          .reduce((n, l) => n + (s.transit.riders.get(l.depot) ?? 0), 0);
      // (As the last round counted them. The lines are as old as the last page that drew them: once snow had sent
      // the trams out of another depot, its riders were nobody's, in one player's city and not in another's.)
      let n = 0;
      for (const [id, riders] of s.transit.riders) {
        const c = s.civics.get(id);
        if (c && !CIVIC.get(c.def)?.transit) n += riders;
      }
      return n;
    }
    case 'standing':
      return standingShare(sim, g);
    case 'waves':
      return wavesDone(sim);
    case 'warWon':
    case 'districtsLost':
    case 'liberated':
      return s.scenario?.facts?.[g.measure] ?? 0;
    default:
      return 0;
  }
}

/** Whether a goal is met at this value: the air at homes isn't clean, nor the way to work short, for want of any. */
function holds(sim: Sim, g: ScenarioGoal, value: number): boolean {
  const nobody =
    g.max !== undefined &&
    ((g.measure === 'traffic' && value === 0) ||
      (g.measure === 'pollution' && sim.state.totals.population === 0));
  // (A challenge from before City Life goes by the rule its runs were played to.)
  return goalMet(g, value) && (!nobody || !!lifeForbids(sim));
}

/** End the scenario (won or lost) and tell the player. */
function finish(
  sim: Sim,
  sc: ScenarioState,
  def: ScenarioDef,
  won: boolean,
  reason: ScenarioState['reason'],
) {
  sc.status = won ? 'won' : 'lost';
  sc.end = sim.state.tick;
  sc.reason = reason;
  const months = Math.ceil((sc.end - sc.start) / TICKS_PER_MONTH - 1e-9);
  const figures = monthFigures(sim);
  // Each star rule is a star of its own; the event says which were met ('10': the first only).
  let rules = '';
  if (won) {
    const met = def.stars.map((r) => starMet(r, months, (g) => goalValue(sim, g, figures)));
    sc.stars = 1 + met.filter(Boolean).length;
    rules = met.map((m) => (m ? '1' : '0')).join('');
  }
  // A weekly challenge's score (M44), kept with the city: its goals' progress, the win and the months
  // left, and its extra measure.
  const ch = challengeDef(sim);
  if (ch)
    sc.score = challengeScore(
      ch,
      ch.goals.map((g) => goalValue(sim, g, figures)),
      goalValue(sim, { measure: ch.extra.measure, label: '' }, figures),
      won,
      months,
    );
  sim.events.push({
    kind: won ? 'scenarioWon' : 'scenarioLost',
    id: sc.stars,
    info: won ? { reason, rules } : { reason },
  });
}

/** As each month closes (after the ledger, history and elections): check the goals and the clock. */
export function scenarioMonth(sim: Sim): void {
  const sc = sim.state.scenario;
  const def = scenarioDef(sim);
  if (!sc || !def || sc.status !== 'playing') return;
  if (def.mustWinElection && sim.state.election.results.some((r) => !r.won && r.tick >= sc.start)) {
    finish(sim, sc, def, false, 'election');
    return;
  }
  const figures = monthFigures(sim);
  let all = true;
  def.goals.forEach((g, i) => {
    sc.held[i] = holds(sim, g, goalValue(sim, g, figures)) ? sc.held[i]! + 1 : 0;
    if (sc.held[i]! < (g.hold ?? 1)) all = false;
  });
  if (all) finish(sim, sc, def, true, '');
  else if (sim.state.tick >= deadline(sc, def)) finish(sim, sc, def, false, 'time');
  else if (def.script) fireScript(sim, sc, def);
  // A weekly challenge's early disaster (M44): as its month closes, or the first after with homes to hit.
  if (def.disaster && !sc.disasterDone && sc.status === 'playing') {
    const closed = Math.floor((sim.state.tick - sc.start) / TICKS_PER_MONTH + 1e-9);
    if (closed >= def.disaster.month && scriptedDisaster(sim, def.disaster.kind)) sc.disasterDone = true;
  }
}

/** The city went bankrupt: a scenario in play is lost. */
export function scenarioBankrupt(sim: Sim): void {
  const sc = sim.state.scenario;
  const def = scenarioDef(sim);
  if (sc && def && sc.status === 'playing') finish(sim, sc, def, false, 'bankrupt');
}

/** Why the scenario's limits forbid something, or null. */
export function scenarioForbids(
  sim: Sim,
  what: {
    civic?: string;
    loan?: boolean;
    zone?: string;
    tax?: number;
    /** M44: a road of this type, a bus stop, and where (every point must be inside a small map). */
    road?: string;
    busStop?: boolean;
    at?: readonly { x: number; z: number }[];
  },
): string | null {
  const sc = sim.state.scenario;
  const def = scenarioDef(sim);
  if (!sc || !def || sc.status !== 'playing') return null;
  const where = challengeDef(sim) ? 'in this challenge' : 'in this scenario';
  if (what.civic && WATER_DEFS.some((d) => d.id === what.civic)) {
    const no = lifeForbids(sim);
    if (no) return no;
  }
  // (The zoo came after them all: their goals, stars and boards were made without it.)
  if (what.civic && CIVIC.get(what.civic)?.zoo) return `No zoo ${where}`;
  for (const l of def.limits) {
    if (l.kind === 'noCivic' && what.civic && l.defs.includes(what.civic)) return `${l.label} ${where}`;
    if (l.kind === 'noLoans' && what.loan) return `${l.label} ${where}`;
    if (l.kind === 'noZone' && what.zone === l.zone) return `${l.label} ${where}`;
    if (l.kind === 'maxTax' && what.tax !== undefined && what.tax > l.rate) return `${l.label} ${where}`;
    if (l.kind === 'noRoad' && what.road && l.roads.includes(what.road)) return `${l.label} ${where}`;
    if (l.kind === 'noBusStops' && what.busStop) return `${l.label} ${where}`;
    if (l.kind === 'area' && what.at && sc.center) {
      const c = sc.center;
      if (what.at.some((p) => Math.abs(p.x - c.x) > l.size || Math.abs(p.z - c.z) > l.size))
        return `Only within ${l.size} m of where the highway comes in ${where}`;
    }
  }
  return null;
}

/** Where the scenario stands, for the goals panel (null without one). */
export function scenarioSummary(sim: Sim): ScenarioSummary | null {
  const sc = sim.state.scenario;
  const def = scenarioDef(sim);
  if (!sc || !def) return null;
  const figures = monthFigures(sim);
  const now = sc.status === 'playing' ? sim.state.tick : sc.end;
  return {
    id: sc.id,
    status: sc.status,
    stars: sc.stars,
    reason: sc.reason,
    // (Its time runs out as a month closes, so the first month is a longer one: it counts as one all the same.)
    monthsLeft: Math.min(def.months, Math.max(0, (deadline(sc, def) - now) / TICKS_PER_MONTH)),
    monthsTaken: (now - sc.start) / TICKS_PER_MONTH,
    ...(challengeDef(sim)
      ? {
          challenge: {
            week: challengeDef(sim)!.week,
            score: challengeScoreNow(sim),
            final: sc.score !== undefined,
          },
        }
      : {}),
    goals: def.goals.map((g, i) => {
      const value = goalValue(sim, g, figures);
      return {
        measure: g.measure,
        label: challengeWords(g.label),
        value,
        min: g.min,
        max: g.max,
        met: holds(sim, g, value),
        held: sc.held[i] ?? 0,
        hold: g.hold ?? 1,
      };
    }),
  };
}

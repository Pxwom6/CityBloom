import { isSilly } from '../../data/silly';
import { ROAD_TYPES, isPlayerRoad, isRail } from '../../data/roads';
import { WINTER } from '../../data/atom';
import { WEATHER } from '../../data/climate';
import {
  GARBAGE,
  SERVICES,
  SERVICES_WANTED,
  UTILITIES,
  type CivicCategory,
  type Utility,
} from '../../data/civic';
import { MODULE } from '../../data/modules';
import { ZONE_C, ZONE_I, ZONE_NONE, ZONE_R } from '../../data/zones';
import { GRID_CELL, GRID_RES, SHORE_HEIGHT } from '../../data/world';
import type { Vec2 } from '../geom';
import { DISASTERS, EDUCATION, GROWTH, HAPPINESS, LONG_COMMUTE, TRAM } from '../../data/balance';
import { calendarSpan, TICKS_PER_HOUR, TICKS_PER_MONTH } from '../time';
import { railTerminals } from './rail';
import { railLinkOffered } from '../actions/railLink';
import type { Sim } from '../sim';
import { BState, type Building } from '../world/buildings';
import { civicDef, civicOnline, civicTrucks, civicVehicles, type Civic } from '../world/civic';
import { garbageCovered, garbageFull, trucksFor } from './garbage';
import { crewed, engineAt, unpaid, waitingEmergencies } from './incidents';
import { unploughable } from './ploughs';
import { seasonEase, weatherUse, winterDepth } from './weather';
import { cityMakes, coldestDay, powerOutlook, winterOutlook } from './utilities';
import { emptyGround, hoursToEmpty } from './growth';
import { fieldAt } from './pollution';
import { junctionKind, junctionVC, segVC } from './traffic';
import { fundingPct, shownRates } from './economy';
import { ferryAdvice } from './ferryAdvice';
import { ferryTrouble } from './ferries';
import { noLineWhy } from './transit';
import { campaignOpen, councilUntil, monthsToVote, projectedShare } from './elections';
import { ELECTIONS } from '../../data/elections';
import { CIVIC } from '../../data/civic';
import { capacity, dealStopped } from './region';
import { noiseMood } from './noise';
import type { DealResource } from '../../data/region';
import { LOAN_OPTIONS, annuity, ledgerLabel } from '../../data/economy';
import { formatInt } from '../dmath';
import { percent } from '../../data/percent';
import { plural, several } from '../words';

export type AdvisorId =
  'finance' | 'utilities' | 'safety' | 'health' | 'education' | 'transport' | 'environment' | 'planning';

/** One piece of advice: how urgent, what's wrong, what to do, and where to look. */
export interface Advice {
  advisor: AdvisorId;
  /** 0 all good, 1 worth a look, 2 needs attention, 3 urgent. */
  severity: 0 | 1 | 2 | 3;
  title: string;
  text: string;
  at?: { x: number; z: number };
  /** Data map that shows the problem, if any. */
  map?: string;
  /** Roads it's about, most telling first (P1: a cut-off stretch); the panel names them. */
  segs?: number[];
  /**
   * Homes about to empty (M42): what's driving them out, and the game hours until the first goes, so
   * the page can warn once, plainly, before it happens.
   */
  emptying?: { why: 'utility' | 'services'; hours: number };
}

/** What a zone's smallest building stands on. (The smallest shop stands on a single square.) */
const SMALLEST_LOT: Partial<Record<'R' | 'C' | 'I', string>> = {
  R: 'the smallest home needs one square by the road and one behind it, both zoned for homes and not too steep',
  I: 'the smallest works needs two squares side by side on a straight road and two behind them, all zoned for industry and not too steep',
};

const money = (n: number) => `$${formatInt(Math.abs(n))}`;

/** Game hours until the first of these, all in decline, empties. */
function firstToEmpty(sim: Sim, list: readonly Building[]): number {
  return Math.min(...list.map((b) => hoursToEmpty(sim, b) ?? GROWTH.abandonAt));
}

/** Hours as a player reads them, by the date on screen: "in about 20 hours", "in about 2 months". */
function inHours(h: number): string {
  return h <= 1 ? 'within the hour' : `in about ${calendarSpan(h)}`;
}

/** Words at the start of a sentence: "A month until …". */
const opening = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** A building with less cover than this is counted as beyond a service. */
const COVERED = 0.3;

/** The share of these buildings a service reaches (as the coverage advice counts it). */
function reached(list: readonly Building[], cover: 'covFire' | 'covPolice'): number {
  return list.length ? list.filter((b) => b[cover] >= COVERED).length / list.length : 0;
}

/** A calm day's words on fire and police: only what is so (it said both covered a city with neither). */
function safeStreets(fire: number, police: number): string {
  if (fire >= 0.9 && police >= 0.9) return 'Fire and police cover the city.';
  if (fire >= 0.9)
    return `Fire stations cover the city; the police reach ${percent(police)} of its buildings.`;
  if (police >= 0.9) return `Police cover the city; fire engines reach ${percent(fire)} of its buildings.`;
  return `Fire engines reach ${percent(fire)} of the buildings, the police ${percent(police)}.`;
}

/** "a, b or c". */
function orList(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

function active(sim: Sim): Building[] {
  return [...sim.state.buildings.values()]
    .filter((b) => b.state === BState.Active)
    .sort((a, b) => a.id - b.id);
}

/**
 * Where to look for a problem many buildings share: one of them, in the thick of the busiest 128 m
 * square (by count, or by `weight`). (The middle of them all can be a lake, in a city that spreads.)
 */
function worstSpot(
  list: readonly Building[],
  weight: (b: Building) => number = () => 1,
): { x: number; z: number } | undefined {
  const squares = new Map<number, { n: number; x: number; z: number; list: Building[] }>();
  for (const b of list) {
    const k = Math.floor(b.z / 128) * 1024 + Math.floor(b.x / 128);
    let q = squares.get(k);
    if (!q) squares.set(k, (q = { n: 0, x: 0, z: 0, list: [] }));
    const n = weight(b);
    q.n += n;
    q.x += b.x * n;
    q.z += b.z * n;
    q.list.push(b);
  }
  // Ties go to the square (and the building) with the lowest building id.
  const firstId = (q: { list: Building[] }) => Math.min(...q.list.map((b) => b.id));
  let top: { n: number; x: number; z: number; list: Building[] } | undefined;
  for (const q of squares.values())
    if (!top || q.n > top.n || (q.n === top.n && firstId(q) < firstId(top))) top = q;
  if (!top) return undefined;
  const mid = { x: top.x / (top.n || 1), z: top.z / (top.n || 1) };
  let best = top.list[0]!;
  let bestD = Infinity;
  for (const b of top.list) {
    const d = (b.x - mid.x) * (b.x - mid.x) + (b.z - mid.z) * (b.z - mid.z);
    if (d < bestD || (d === bestD && b.id < best.id)) [best, bestD] = [b, d];
  }
  return { x: best.x, z: best.z };
}

/** The departments whose money crews stations (each is a category of buildings too). */
type Manned = 'fire' | 'police' | 'health' | 'education';

/** Where a department's stations stand but are paid too little, another would stand as idle: what does help. */
function budgetTooLow(sim: Sim, dept: Manned | Utility | 'garbage', so: string): string {
  return `The ${dept} budget is at ${fundingPct(sim.state.economy, dept)}%, ${so}. Raise it in the Budget panel (Services).`;
}

/** What a utility's works give of what they could: as much as they are paid for. */
const NO_MORE: Record<Utility, string> = {
  power: 'and the plants give no more than that',
  water: 'and the pumps give no more than that',
  sewage: 'and the works take no more than that',
};

/**
 * What to do about a utility the city hasn't enough of, where its budget is to blame: null where that would do at 100%,
 * or gets less than half (at nothing, another plant gives nothing either).
 */
function utilityBudget(sim: Sim, u: Utility): string | null {
  const eff = sim.fundingEff(u);
  const { supply, demand } = sim.state.utilityStats[u];
  if (eff >= 1 || supply >= demand) return null;
  if (![...sim.state.civics.values()].some((c) => civicDef(c).output?.[u] && civicOnline(c))) return null;
  if (eff >= 0.5 && supply + cityMakes(sim, u) * (1 / eff - 1) < demand) return null;
  return budgetTooLow(sim, u, NO_MORE[u]);
}

/** Would `addModule` still put one of these on this building (the money apart)? */
function takesModule(sim: Sim, c: Civic, id: string): boolean {
  const m = MODULE.get(id)!;
  return (
    m.for.includes(c.def) &&
    c.modules.filter((x) => x === id).length < (m.max ?? 1) &&
    sim.isUnlocked(m.unlockPopulation)
  );
}

/**
 * What to do about piles of garbage, from what the city has: no sites, none with room, streets no
 * truck can reach, or trucks that can't keep up (nine in ten out counts as all of them: a site or
 * two always has one just back).
 */
function garbageAdvice(sim: Sim, dirty: readonly Building[], overWater: boolean): string {
  const sites = [...sim.state.civics.values()].filter((c) => civicDef(c).garbage && civicOnline(c));
  if (!sites.length)
    return 'Nobody collects it yet. Build a landfill at the edge of town, on a road that reaches these streets.';
  const open = sites.filter((c) => !garbageFull(c));
  if (!open.length)
    return 'Every place that takes it is full for now. Build another landfill, a recycling centre or an incinerator on a road that reaches these streets.';
  const reached = garbageCovered(sim);
  const cutOff = dirty.filter((b) => !reached.has(b.id)).length;
  if (cutOff * 2 >= dirty.length && overWater)
    return `Our trucks don’t go by boat. Build a landfill or a recycling centre on ${cutOff === dirty.length ? 'their' : 'that'} side of the water, or a bridge.`;
  if (cutOff * 2 >= dirty.length)
    return `Our trucks can’t reach ${cutOff === dirty.length ? 'them' : `${formatInt(cutOff)} of them`}. Connect their streets by road to a landfill or recycling centre, or build one there.${sim.graph().hasOneWay ? ' Where streets are one-way, a truck needs a way back too.' : ''}`;
  const trucks = open.reduce((n, c) => n + trucksFor(sim, c), 0);
  const out = open.reduce((n, c) => n + c.out, 0);
  // (At no money at all "every truck" was out, of none, and a new one would have had no driver either.)
  const bought = open.reduce((n, c) => n + civicTrucks(c), 0);
  if (out >= trucks * 0.9 && trucks * 2 < bought)
    return budgetTooLow(
      sim,
      'garbage',
      `too little to send out ${trucks ? 'half of the trucks' : 'a truck'}`,
    );
  if (out >= trucks * 0.9) {
    const roomy = open.filter((c) => takesModule(sim, c, 'garbageTruck'));
    const buy = !roomy.length
      ? 'Every site has all the extra trucks it can take: add a site nearer these streets.'
      : `Buy extra trucks at ${
          roomy.length < open.length
            ? `a site with fewer than ${MODULE.get('garbageTruck')!.max} of them`
            : `the ${civicDef(roomy[0]!).name.toLowerCase()}`
        } (click it), or add a site nearer these streets.`;
    return `${out >= trucks ? 'Every' : 'Nearly every'} truck is out and still can’t keep up. ${buy}`;
  }
  return 'Our trucks are working through it. If the piles stay, add a landfill or recycling centre nearer these streets.';
}

/**
 * Is there water between these roads and the nearest that reaches the highway? (A street a few metres short of
 * the next one was told to take a ferry, because the sea was near.)
 */
function waterBetween(sim: Sim, on: ReadonlySet<number>): boolean {
  let best: { d: number; from: Vec2; to: Vec2 } | null = null;
  // (A few of them will do: a cut-off district may have forty.)
  for (const id of [...on].slice(0, 8)) {
    const c = sim.net.curve(id);
    for (const s of [0, c.length / 2, c.length]) {
      const from = c.pointAt(s);
      const hit = sim.net.nearestSegment(from, 400, (o) => !on.has(o) && sim.isSegmentConnected(o));
      if (hit && (!best || hit.d < best.d)) best = { d: hit.d, from, to: { x: hit.x, z: hit.z } };
    }
  }
  if (!best) return true;
  const n = Math.max(1, Math.ceil(best.d / 8));
  for (let k = 1; k < n; k++) {
    const x = best.from.x + ((best.to.x - best.from.x) * k) / n;
    const z = best.from.z + ((best.to.z - best.from.z) * k) / n;
    if (sim.terrain.heightAt(x, z) < SHORE_HEIGHT) return true;
  }
  return false;
}

/** How long people stay in homes no road or boat joins to the highway. */
const HOMES_CUT_OFF = ` Homes there empty after about ${calendarSpan(GROWTH.abandonAt / 2)}.`;

/**
 * What to do about roads that can't reach the highway: a road to it, or, where they are by the water, a ferry
 * (City Life). With a pier there already, why no boat joins them.
 */
function cutOffText(sim: Sim, segs: readonly number[]): string {
  const on = new Set(segs);
  const [them, their] = segs.length === 1 ? ['it', 'its'] : ['them', 'their'];
  const pier = [...sim.state.civics.values()]
    .filter((c) => civicDef(c).ferry && c.access && on.has(c.access.seg))
    .sort((a, b) => a.id - b.id)[0];
  const lived = [...sim.state.buildings.values()].some(
    (b) => b.pop > 0 && b.zone === ZONE_R && on.has(sim.state.net.blocks.get(b.block)?.seg ?? 0),
  );
  const empty = lived ? HOMES_CUT_OFF : '';
  if (pier) {
    const why = ferryTrouble(sim, pier);
    return why
      ? `Nothing grows along ${them}, and no boat calls at ${their} pier. ${why} A bridge would do as well.${empty}`
      : `Nothing grows along ${them}: the boats from ${their} pier go nowhere that has a road to the highway. Build a pier that has, or a bridge.${empty}`;
  }
  const wd = sim.waterDist();
  const byWater =
    segs.some((id) => {
      const p = sim.net.curve(id).pointAt(sim.net.curve(id).length / 2);
      return wd[Math.floor(p.z / GRID_CELL) * GRID_RES + Math.floor(p.x / GRID_CELL)]! < 200;
    }) && waterBetween(sim, on);
  return `Nothing grows along ${them}, and services there reach nobody. Draw a road from one of ${their} ends to a street that reaches the highway${byWater && CIVIC.get('ferrypier') ? `, or join ${them} by ferry: a pier here, and one on such a street` : ''}.${empty}`;
}

/** What to do about patients no ambulance is on its way to. */
function ambulanceAdvice(sim: Sim, waiting: number, overWater: boolean): string {
  const all = [...sim.state.civics.values()].filter(
    (c) => civicDef(c).service?.vehicle === 'ambulance' && civicOnline(c),
  );
  // (Over the water, City Life: only those that stand there too can come.)
  const stations = overWater ? all.filter((c) => c.access && sim.ferryOnly(c.access.seg)) : all;
  if (all.length && !stations.length)
    return `Ambulances don’t go by boat. Build a clinic on ${waiting === 1 ? 'the patient’s' : 'their'} side of the water.`;
  if (!stations.length) return 'There is no clinic or hospital to send one from. Build a clinic near homes.';
  let fleet = 0;
  let bought = 0;
  let out = 0;
  for (const c of stations) {
    const all = crewed(sim, c);
    fleet += all;
    bought += civicVehicles(c);
    out += Math.min(all, c.out);
  }
  if (!fleet) return budgetTooLow(sim, 'health', 'too little to crew an ambulance');
  // Most of them at home and still people wait: the calls are too far from where they stand. (One or
  // two at home in a busy hour have only just come back.)
  if (out * 2 < fleet)
    return `The ambulances at home are too far away to be there in time. Build a clinic near ${waiting === 1 ? 'the patient' : 'them'}.`;
  if (fleet * 2 < bought) return budgetTooLow(sim, 'health', 'too little to crew half of the ambulances');
  const bay = stations.some((c) => takesModule(sim, c, 'ambulanceBay'));
  return `${out >= fleet ? 'Every ambulance is' : 'Most ambulances are'} out. ${
    bay
      ? 'Add an ambulance bay to a clinic or hospital (click it): two more each. Or build a clinic nearby.'
      : 'Build another clinic or hospital, nearest the homes that call most.'
  }`;
}

/** Power, water or sewage used to this share is worth a word, in a town of this many buildings. */
const NEARLY = { share: 0.9, buildings: 20 };

/** What a town that waits for money is short of: under this much in the bank nothing of it can be bought ($). */
const SHORT_OF_CASH = 9_000;
/** A loan is worth a word if its payment is at most this share of what the city makes a month. */
const EASILY_PAID = 1 / 3;

/**
 * A town that makes good money, has little of it yet, and needs something: a loan builds that now. (Played side by
 * side, a town of 1,141 with one was at 2,290 eight minutes later, and without at 1,073.)
 */
function loanAdvice(sim: Sim, net: number, out: readonly Advice[]): Advice[] {
  const s = sim.state;
  if (s.options.sandbox || s.economy.loans.length || s.treasury < 0 || s.treasury >= SHORT_OF_CASH) return [];
  if (councilUntil(sim) || s.totals.population < 300) return [];
  const NEEDS: readonly string[] = ['utilities', 'safety', 'education', 'health'];
  if (!out.some((a) => a.severity > 0 && NEEDS.includes(a.advisor))) return [];
  const loan = LOAN_OPTIONS.filter(
    (o) =>
      sim.isUnlocked(o.unlockPopulation) && annuity(o.amount, o.annualRate, o.months) <= net * EASILY_PAID,
  ).at(-1);
  if (!loan) return [];
  const monthly = annuity(loan.amount, loan.annualRate, loan.months);
  return [
    {
      advisor: 'finance',
      severity: 1,
      title: 'A loan would build it now',
      text: `${money(loan.amount)} costs ${money(monthly)} a month for ${loan.months} months, and we make ${money(net)}. The Budget panel’s Loans tab has it: build what the town is short of, and the bigger town pays it back.`,
    },
  ];
}

/** Advice from every advisor, most urgent first (DESIGN §5). Pure: reads the state only. */
export function advise(sim: Sim): Advice[] {
  const out: Advice[] = [];
  const s = sim.state;
  const list = active(sim);
  const homes = list.filter((b) => b.zone === ZONE_R && b.pop > 0);
  const pop = s.totals.population;
  /** Does the city have one of these at all (working or not)? */
  const stands = (cat: CivicCategory) => [...s.civics.values()].some((c) => civicDef(c).category === cat);
  /** Or has it one, with its budget cut under this share, so that no more of them would help? */
  const cut = (dept: Manned, under: number) => stands(dept) && sim.fundingEff(dept) < under;

  // Finance.
  const e = s.economy;
  const rates = shownRates(sim);
  const net = Object.values(rates).reduce((a, b) => a + b, 0);
  if (e.bankrupt)
    out.push({ advisor: 'finance', severity: 3, title: 'Bankrupt', text: 'The city ran out of money.' });
  else if (s.treasury < 0)
    out.push({
      advisor: 'finance',
      severity: 3,
      title: 'The treasury is empty',
      text: `We're ${money(s.treasury)} in debt. ${opening(calendarSpan(48 - e.negativeHours))} until bankruptcy: take a loan, raise taxes or cut funding now.`,
    });
  else if (net < 0) {
    const runway = s.treasury / -net;
    const costs = Object.entries(rates)
      .filter(([, v]) => v < 0)
      .sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    // The budget's own words for it, within a sentence.
    const label = costs[0] ? ledgerLabel(costs[0][0]) : 'Spending';
    const biggest = label.charAt(0).toLowerCase() + label.slice(1);
    out.push({
      advisor: 'finance',
      severity: runway < 3 ? 2 : 1,
      title:
        runway < 1
          ? 'Money runs out within a month'
          : runway < 3
            ? `Money runs out in ${plural(Math.floor(runway), 'month')}`
            : 'Spending more than we earn',
      text: `We lose ${money(net)} a month; our biggest cost is ${biggest}. Raise taxes a point or two, trim funding, or grow the tax base.`,
    });
  } else
    out.push({
      advisor: 'finance',
      severity: 0,
      title: 'The books balance',
      text: `We're making ${money(net)} a month with ${money(s.treasury)} in the bank.`,
    });
  const high = (['R', 'C', 'I'] as const).filter((z) => e.taxes[z].some((t) => t >= 13));
  if (high.length)
    out.push({
      advisor: 'finance',
      severity: 1,
      title: 'Taxes are high',
      text: `High ${high.join('/')} taxes are putting people off. Every point above 9% slows growth.`,
    });
  // Big projects waiting for money, and the council after a lost election (M17).
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    const def = CIVIC.get(c.def);
    const next = c.build?.waiting ? def?.project?.stages[c.build.stage + 1] : undefined;
    if (!def || !next) continue;
    out.push({
      advisor: 'finance',
      severity: 1,
      title: `The ${def.name.toLowerCase()} is waiting for money`,
      text: `Its ${next.name.toLowerCase()} needs ${money(next.cost)}. Work carries on the month the treasury can pay.`,
      at: { x: c.x, z: c.z },
    });
  }
  const council = councilUntil(sim);
  if (council)
    out.push({
      advisor: 'finance',
      severity: 1,
      title: 'The council blocks tax rises',
      text: `After the lost election the council refuses tax rises and new loans until ${council}. Rates can still come down.`,
    });
  if (campaignOpen(sim)) {
    const share = projectedShare(sim);
    const months = Math.max(1, Math.ceil(monthsToVote(sim)));
    const left = ELECTIONS.maxPromises - s.election.promises.length;
    out.push({
      advisor: 'planning',
      severity: share < 0.5 ? 2 : 1,
      title: share < 0.5 ? 'We would lose the election' : `An election in ${plural(months, 'month')}`,
      text:
        `If the vote were today we'd get ${percent(share)}. Voters follow approval above all.` +
        (left > 0
          ? ` You can still make ${plural(left, 'promise')} (city panel, Election); each one kept adds ${Math.round(ELECTIONS.kept * 100)} points.`
          : ''),
    });
  }

  /** Are most of these on roads that only a ferry joins to the rest (City Life), where nothing is piped to them? */
  const overWater = (some: readonly Building[]): boolean => {
    let n = 0;
    for (const b of some) if (sim.ferryOnly(s.net.blocks.get(b.block)?.seg ?? 0)) n++;
    return n > 0 && n * 2 >= some.length;
  };

  // Utilities.
  const util = [
    ['power', 'a power plant', (b: Building) => b.power < 0.5],
    ['water', 'a water pump', (b: Building) => b.water < 0.5],
    ['sewage', 'septic tanks, an outflow or a treatment plant', (b: Building) => b.sewage < 0.5],
  ] as const;
  let utilOk = true;
  for (const [u, fix, lacking] of util) {
    const without = list.filter(lacking);
    if (!without.length) {
      // P15 (c): residents grumble from the first sliver of a shortfall (the mood factor appears below
      // full supply, happiness.ts), so a building that gets only part of its share is named too.
      const part = list.filter((b) => b[u] < 0.999);
      if (part.length) {
        utilOk = false;
        const one = part.length === 1;
        out.push({
          advisor: 'utilities',
          severity: 1,
          title: `${plural(part.length, 'building')} short of ${u}`,
          text: `${one ? 'It gets' : 'They get'} only part of the ${u} needed. ${overWater(part) ? `None comes by boat: build ${fix} on ${one ? 'its' : 'their'} side of the water.` : (utilityBudget(sim, u) ?? `Build ${fix} or connect ${one ? 'it' : 'them'} to one by road.`)}`,
          at: worstSpot(part),
          map: u,
        });
      } else if (list.length >= NEARLY.buildings) {
        // The word before the lights go out: a town of 1,100 with 257 of its 280 MW used was told "All supplied",
        // and lost half its people to one street of workshops (the second hour, played).
        const { supply, demand } = s.utilityStats[u];
        if (supply > 0 && demand >= supply * NEARLY.share) {
          utilOk = false;
          const mw = u === 'power' ? ' MW' : '';
          out.push({
            advisor: 'utilities',
            severity: 1,
            title: `${u.charAt(0).toUpperCase()}${u.slice(1)} is near its limit`,
            text: `The city uses ${formatInt(Math.round(demand))} of its ${formatInt(Math.round(supply))}${mw}. ${utilityBudget(sim, u) ?? `Build ${fix} before you zone more, or some will soon go without.`}`,
            map: u,
          });
        }
      }
      continue;
    }
    utilOk = false;
    const share = without.length / Math.max(1, list.length);
    // A plant out of action (a raid, a disaster, a flood) is the likely cause: say so, not "build one".
    const down = [...s.civics.values()]
      .filter((c) => (civicDef(c).output?.[u] ?? 0) > 0 && (c.damage > 0 || c.flooded))
      .sort((a, b) => a.id - b.id)[0];
    // (Neighbours sell power and water, never sewage; a city with none has no one to buy from.)
    const buy = u !== 'sewage' && s.region.neighbours.length > 0;
    // Homes without power or water empty after 48 hours (M42: say how long is left, plainly).
    const dark = u !== 'sewage' ? without.filter((b) => b.zone === ZONE_R && b.pop > 0) : [];
    const soonest = dark.length ? firstToEmpty(sim, dark) : null;
    const when =
      soonest === null
        ? `They’ll close or empty within about ${calendarSpan(GROWTH.abandonAt)}.`
        : `Homes without ${u} empty after about ${calendarSpan(GROWTH.abandonAt)}: the first will start to empty ${inHours(soonest)}.`;
    out.push({
      advisor: 'utilities',
      severity: share > 0.2 || (soonest !== null && soonest <= 12) ? 3 : 2,
      title: `${plural(without.length, 'building')} without ${u}`,
      text: down
        ? `The ${civicDef(down).name.toLowerCase()} ${several(civicDef(down).name) ? 'are' : 'is'} ${down.flooded ? 'under water' : down.limping ? `being repaired after a raid, at half ${several(civicDef(down).name) ? 'their' : 'its'} power (${calendarSpan(down.damage)} left)` : `being repaired (${calendarSpan(down.damage)} left)`}. Until then ${buy ? `buy ${u} from a neighbour (Region panel, Shift+N) or ` : ''}build ${fix}. ${when}`
        : `${overWater(without) ? `None comes by boat: build ${fix} on their side of the water.` : (utilityBudget(sim, u) ?? `Build ${fix} or connect these buildings to one by road.`)} ${when}`,
      at: worstSpot(dark.length ? dark : without),
      map: u,
      ...(soonest !== null ? { emptying: { why: 'utility' as const, hours: soonest } } : {}),
    });
  }
  const dirty = list.filter((b) => b.garbage >= GARBAGE.visible);
  if (dirty.length > 3) {
    utilOk = false;
    out.push({
      advisor: 'utilities',
      severity: dirty.length > list.length * 0.1 ? 2 : 1,
      title: `Garbage piling up at ${plural(dirty.length, 'building')}`,
      text: garbageAdvice(sim, dirty, overWater(dirty)),
      at: worstSpot(dirty, (b) => b.garbage),
      map: 'garbage',
    });
  }
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    const out0 = civicDef(c).output;
    if (!out0?.water) continue;
    if (sim.groundPollutionAt(c.x, c.z) > UTILITIES.pollutedPumpThreshold) {
      utilOk = false;
      out.push({
        advisor: 'utilities',
        severity: 2,
        title: 'A pump is drawing polluted water',
        // (A desert has two waters, and a first town's works are often on top of the one.)
        text:
          sim.land === 'desert' && out0.water && civicDef(c).groundwater
            ? 'The ground under it is polluted. Move the works off the old well, or run a street to the river and put a river pump on its bank: that water is clean.'
            : 'The ground under it is polluted. Move it away from outflows, landfills and heavy industry.',
        at: { x: c.x, z: c.z },
        map: 'groundPollution',
      });
      break;
    }
  }
  if (utilOk && list.length)
    out.push({
      advisor: 'utilities',
      severity: 0,
      title: 'All supplied',
      text: 'Power, water and sewage reach every building.',
    });

  // Safety: disasters first.
  const floodTicks = DISASTERS.flood.riseTicks + DISASTERS.flood.holdTicks + DISASTERS.flood.fallTicks;
  const TITLES = {
    earthquake: 'Earthquake under way',
    tornado: 'Tornado under way',
    flood: 'Flood under way',
    meteor: 'Meteor strike under way',
    ufo: 'A flying saucer over the town',
    duck: 'A giant duck in the town',
  };
  const ADVICE = {
    earthquake:
      'Fire engines and ambulances will answer the collapses; damaged roads and services are being repaired.',
    tornado: 'It will blow itself out soon. Keep fire and health services funded so they can respond.',
    flood: `The water will drain within ${calendarSpan(floodTicks / TICKS_PER_HOUR)}. Flooded homes and businesses are closed; roads under water are impassable.`,
    meteor: 'Brace for impact. Fire engines will be needed around the crater.',
    ufo: 'Nobody is in danger. With the lights out it soon finds the town dull; with them on it takes a souvenir or two and leaves a bigger crop circle.',
    duck: 'It only wants its breakfast. Bread put out clear of the houses keeps its feet off them.',
  };
  for (const d of s.disasters)
    out.push({
      advisor: 'safety',
      // (A silly one has a card of its own on screen, and is no emergency.)
      severity: isSilly(d.kind) ? 2 : 3,
      title: TITLES[d.kind],
      text: ADVICE[d.kind],
      at: { x: d.x, z: d.z },
    });
  const rubble = [...s.buildings.values()]
    .filter((b) => b.state === BState.Rubble)
    .sort((a, b) => a.id - b.id);
  if (rubble.length >= 3)
    out.push({
      advisor: 'safety',
      severity: rubble.length > 20 ? 2 : 1,
      title: `${plural(rubble.length, 'lot')} of rubble`,
      text: `Crews clear rubble within about ${calendarSpan(SERVICES.rubbleClearHours)}. Bulldoze it to clear a lot now.`,
      at: worstSpot(rubble),
    });
  const offline = [...s.civics.values()].filter((c) => c.damage > 0 || c.flooded).sort((a, b) => a.id - b.id);
  if (offline.length) {
    const c = offline[0]!;
    const them = several(civicDef(c).name);
    out.push({
      advisor: 'utilities',
      severity: 2,
      title: `${plural(offline.length, 'city building')} out of action`,
      text: `The ${civicDef(c).name.toLowerCase()} ${them ? 'are' : 'is'} ${c.flooded ? 'under water' : `being repaired (${calendarSpan(c.damage)} left)`}. ${c.limping && !c.flooded ? `${them ? 'They give' : 'It gives'} half ${them ? 'their' : 'its'} power until then.` : `${them ? 'Their' : 'Its'} services are down until then.`}`,
      at: { x: c.x, z: c.z },
    });
  }
  if (s.roadDamage.size) {
    const first = [...s.roadDamage.keys()].sort((a, b) => a - b)[0]!;
    const mid = sim.net.curve(first).pointAt(sim.net.curve(first).length / 2);
    out.push({
      advisor: 'transport',
      severity: 2,
      title: `${plural(s.roadDamage.size, 'road')} closed for repairs`,
      text: 'Traffic, services and utilities detour around them until the crews are done.',
      at: { x: mid.x, z: mid.z },
      map: 'traffic',
    });
  }
  const burning = s.burning.map((id) => s.buildings.get(id)).filter((b): b is Building => !!b);
  if (burning.length) {
    const engines = engineAt(sim);
    const sent = burning.filter((b) => engines.has(b.id)).length;
    const wait = unpaid(sim, 'fire')
      ? budgetTooLow(sim, 'fire', 'too little to crew an engine')
      : sent
        ? 'The rest wait until one is free: another fire station would help.'
        : burning.some((b) => b.covFire > 0)
          ? 'Every engine nearby is out, and none is on its way yet. Another fire station would help.'
          : 'No fire station can reach them quickly. Build one nearby.';
    out.push({
      advisor: 'safety',
      severity: 3,
      title: `${plural(burning.length, 'fire')} burning`,
      text:
        sent === burning.length
          ? 'Engines are on their way.'
          : `${sent ? `Engines are on their way to ${sent} of them. ` : ''}${wait}`,
      at: { x: burning[0]!.x, z: burning[0]!.z },
      map: 'fire',
    });
  }
  const noFire = list.filter((b) => b.covFire < COVERED);
  if (noFire.length > list.length * 0.1 && list.length > 10)
    out.push({
      advisor: 'safety',
      severity: noFire.length > list.length * 0.4 ? 2 : 1,
      title: `${plural(noFire.length, 'building')} beyond fire cover`,
      text: cut('fire', COVERED)
        ? budgetTooLow(sim, 'fire', 'too little to cover the city')
        : 'A fire there would spread before engines arrived. Place a fire station where the map shows red roads.',
      at: worstSpot(noFire),
      map: 'fire',
    });
  let worst = -1;
  let worstCrime = 0;
  for (let k = 0; k < s.crime.length; k++)
    if (s.crime[k]! > worstCrime) {
      worstCrime = s.crime[k]!;
      worst = k;
    }
  if (worstCrime > 0.25)
    out.push({
      advisor: 'safety',
      severity: worstCrime > 0.5 ? 2 : 1,
      title: 'Crime is rising',
      text: `Unanswered crimes are piling up here. ${
        cut('police', COVERED)
          ? budgetTooLow(sim, 'police', 'too little to patrol the city')
          : 'A police station nearby, and jobs for the unemployed, will bring it down.'
      }`,
      at: { x: ((worst % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(worst / GRID_RES) + 0.5) * GRID_CELL },
      map: 'crime',
    });
  // A town with no police hears so before crime takes hold, and one with no fire station before a fire.
  const fireCover = reached(list, 'covFire');
  const quiet = !out.some((a) => a.advisor === 'safety');
  if (list.length && !stands('police') && worstCrime <= 0.25)
    out.push({
      advisor: 'safety',
      severity: pop >= SERVICES_WANTED ? 1 : 0,
      ...(quiet && !stands('fire')
        ? {
            title: 'No fire station or police yet',
            text: 'Nobody answers a fire or a crime here. Build a fire station first, then a police station.',
          }
        : {
            title: 'No police yet',
            text: `${quiet && fireCover >= 0.9 ? 'Fire stations cover the city, but nobody' : 'Nobody'} answers a crime. Build a police station before crime takes hold.`,
          }),
      map: 'police',
    });
  else if (quiet && list.length)
    out.push(
      stands('fire')
        ? {
            advisor: 'safety',
            severity: 0,
            title: 'Safe streets',
            text: safeStreets(fireCover, reached(list, 'covPolice')),
          }
        : {
            advisor: 'safety',
            severity: 0,
            title: 'No fire station yet',
            text: 'With no engines nearby a fire spreads along the street. Build a fire station close to the homes.',
            map: 'fire',
          },
    );

  // Health.
  const bedsClosed = () =>
    budgetTooLow(
      sim,
      'health',
      `and ${fundingPct(e, 'health') > 0 ? 'most of the beds are' : 'every bed is'} closed`,
    );
  const sick = homes.reduce((a, b) => a + b.sick, 0);
  const untreated = homes.reduce((a, b) => a + b.sick * (1 - b.treated), 0);
  // Calls no ambulance is on its way to: each is a resident lost if none comes in time.
  const calls = waitingEmergencies(sim);
  if (calls.length) {
    const at = calls.map((c) => s.buildings.get(c.building)).filter((b): b is Building => !!b);
    out.push({
      advisor: 'health',
      // (A few always wait in a big city: one in 5,000 residents is a morning's worth too many.)
      severity: calls.length > Math.max(2, pop / 5_000) ? 2 : 1,
      title: `${plural(calls.length, 'patient')} waiting for an ambulance`,
      text: ambulanceAdvice(sim, calls.length, overWater(at)),
      at: worstSpot(at),
      map: 'health',
    });
  }
  if (pop > 0 && untreated / pop > 0.01) {
    out.push({
      advisor: 'health',
      // (Two in bed is a twentieth of a village that can't pay for a clinic yet: worth a look, not an alarm.)
      severity: pop < SERVICES_WANTED && !stands('health') ? 1 : untreated / pop > 0.03 ? 3 : 2,
      title: `${plural(Math.round(untreated), 'sick resident')} without care`,
      text:
        (cut('health', 0.5)
          ? `${bedsClosed()} `
          : overWater(homes.filter((b) => b.sick * (1 - b.treated) > 0.5))
            ? 'Nobody goes to hospital by boat: build a clinic on their side of the water, or add beds there. '
            : 'Build a clinic or hospital near them, or add beds. ') +
        'Look for what makes them sick: smog, polluted water or garbage.',
      at: worstSpot(homes, (b) => b.sick * (1 - b.treated)),
      map: 'health',
    });
  } else if (Math.round(sick) > 0 && pop > 0 && !calls.length && stands('health')) {
    // (Too few to be an alarm, but "in care" is only for those who have a bed.)
    const unwell = plural(Math.round(sick), 'resident');
    const cared = sick - untreated;
    const inCare = Math.round(cared);
    out.push(
      cared * 2 >= sick
        ? {
            advisor: 'health',
            severity: 0,
            title: 'The sick are cared for',
            text:
              Math.max(1, inCare) >= Math.round(sick)
                ? `${unwell} unwell and in care.`
                : `${unwell} unwell, ${formatInt(Math.max(1, inCare))} of them in care.`,
          }
        : {
            advisor: 'health',
            severity: 1,
            title: 'Most of the sick go without care',
            text: `${unwell} unwell, ${inCare ? `only ${formatInt(inCare)} of them` : 'and nobody'} in care. ${
              cut('health', 0.5) ? bedsClosed() : 'Build a clinic or hospital near them, or add beds.'
            }`,
            at: worstSpot(homes, (b) => b.sick * (1 - b.treated)),
            map: 'health',
          },
    );
  }
  const noHealth = homes.filter((b) => b.covHealth < COVERED);
  if (noHealth.length > homes.length * 0.25 && homes.length > 8)
    out.push({
      advisor: 'health',
      severity: 1,
      title: `${plural(noHealth.length, 'home')} far from health care`,
      text: cut('health', COVERED)
        ? budgetTooLow(sim, 'health', 'too little to cover the city')
        : 'A clinic is cheap and covers a neighbourhood; hospitals come later.',
      at: worstSpot(noHealth),
      map: 'health',
    });
  if (!out.some((a) => a.advisor === 'health') && pop > 0)
    out.push(
      stands('health')
        ? { advisor: 'health', severity: 0, title: 'A healthy city', text: 'Hardly anyone is sick.' }
        : {
            advisor: 'health',
            severity: 0,
            title: 'No clinic yet',
            text: 'Hardly anyone is sick so far. Build a clinic as the town grows: it treats the sick nearby.',
          },
    );

  // Education.
  const pupils = homes.reduce((a, b) => a + b.pop * EDUCATION.pupils[0]!, 0);
  const seated = homes.reduce((a, b) => a + b.pop * EDUCATION.pupils[0]! * b.seat1, 0);
  if (pupils > 20 && seated / pupils < 0.7) {
    const unschooled = homes.filter((b) => b.seat1 < 0.5);
    // (A high school has no place for them, whatever it is paid.)
    const primary = [...s.civics.values()].some((c) => civicDef(c).service?.level === 1);
    out.push({
      advisor: 'education',
      severity: seated / pupils < 0.3 ? 2 : 1,
      title: `${plural(Math.round(pupils - seated), 'child', 'children')} without a school place`,
      text: `${
        primary && cut('education', 0.5)
          ? budgetTooLow(sim, 'education', 'too little to open half of the seats')
          : 'Build a primary school near them.'
      } Educated residents earn more and bring cleaner industry.`,
      at: worstSpot(unschooled, (b) => b.pop * (1 - b.seat1)),
      map: 'education',
    });
  }
  const [e1, e2] = s.totals.eduWorkforce;
  const ind = list.filter((b) => b.zone === ZONE_I);
  if (ind.length > 4 && ind.filter((b) => b.wealth === 0).length > ind.length * 0.5)
    out.push({
      advisor: 'education',
      severity: 1,
      title: 'Our industry is heavy and dirty',
      text:
        e1 < EDUCATION.manufacturing
          ? `Only ${percent(e1)} of workers finished school (${percent(EDUCATION.manufacturing)} brings manufacturing). More school places will help.`
          : `Workers are ready for manufacturing; ${percent(e2)} have high school (${percent(EDUCATION.highTech)} brings high-tech).`,
      map: 'eduLevel',
    });
  if (!out.some((a) => a.advisor === 'education') && pop > 0)
    out.push(
      stands('education')
        ? {
            advisor: 'education',
            severity: 0,
            title: 'Schools are coping',
            text: `Workforce: ${percent(e1)} schooled.`,
          }
        : {
            advisor: 'education',
            severity: 0,
            title: 'No school yet',
            text: 'Build a primary school as families move in. Educated residents earn more and bring cleaner industry.',
          },
    );

  // Transport. (A new city has the regional highway and railway, which nobody built: P1, P9.) Linked
  // or not is read from the network itself, so a road just built counts at once, paused or not: the
  // totals are only worked out hourly.
  const playerRoads = [...s.net.segments.values()].filter((x) => isPlayerRoad(x.type));
  const linked = playerRoads.some((x) => sim.isSegmentConnected(x.id));
  if (playerRoads.length && !linked)
    out.push({
      advisor: 'transport',
      severity: 3,
      title: 'No road to the highway',
      text: `Nothing can grow until a road links the town to the regional highway.${
        [...s.buildings.values()].some((b) => b.pop > 0 && b.zone === ZONE_R) ? HOMES_CUT_OFF : ''
      }`,
      at: (() => {
        const n = s.net.nodes.get(s.highway.connect);
        return n ? { x: n.x, z: n.z } : undefined;
      })(),
    });
  // Roads cut off from the highway while the rest of the town is linked (P1): nothing grows there,
  // and services on them reach nobody. The worst stretch, by what's on it.
  const islands = linked ? sim.roadIslands() : [];
  if (islands.length) {
    const rank = islands.map((isl) => {
      const on = new Set(isl.segs);
      let built = false;
      let zoned = false;
      for (const id of isl.segs) {
        const seg = s.net.segments.get(id)!;
        for (const bid of [seg.left, seg.right]) {
          const block = bid ? s.net.blocks.get(bid) : undefined;
          if (!block) continue;
          if (block.bld.some((x) => x > 0)) built = true;
          for (let i = 0; i < block.zone.length && !zoned; i++)
            if (block.zone[i] !== ZONE_NONE && block.valid[i]) zoned = true;
        }
      }
      for (const c of s.civics.values()) if (c.access && on.has(c.access.seg)) built = true;
      return { isl, severity: (built ? 3 : zoned ? 2 : 1) as 1 | 2 | 3 };
    });
    const worst = rank.reduce((a, b) => (b.severity > a.severity ? b : a));
    const more = islands.length - 1;
    out.push({
      advisor: 'transport',
      severity: worst.severity,
      title: `${plural(worst.isl.segs.length, 'road')} can't reach the highway`,
      text:
        cutOffText(sim, worst.isl.segs) +
        (more ? ` (${plural(more, 'more stretch', 'more stretches')} cut off elsewhere.)` : ''),
      at: worst.isl.at,
      map: 'traffic',
      segs: worst.isl.segs.slice(0, 40),
    });
  }
  let jam: { seg: number; vc: number } | null = null;
  for (const id of [...s.traffic.keys()].sort((a, b) => a - b)) {
    if (!s.net.segments.has(id) || id === s.highway.segment) continue;
    const vc = segVC(sim, id, 1);
    if (vc > 1.1 && (!jam || vc > jam.vc)) jam = { seg: id, vc };
  }
  // Trams and trains (M20): once unlocked, a line along a jammed corridor takes commuters off it.
  const railOpen = sim.isUnlocked(TRAM.unlockPopulation);
  const lines = sim.lines();
  if (jam) {
    const c = sim.net.curve(jam.seg);
    const seg = s.net.segments.get(jam.seg)!;
    const transit =
      railOpen && !lines.some((l) => l.mode !== 'bus')
        ? ROAD_TYPES[seg.type].tram
          ? ' Or lay tram track along it (Roads → Tram track) with a tram depot and stops, or run a train line beside it: riders leave their cars at home.'
          : ' Or run a train line beside it: stations on connected track, and riders leave their cars at home.'
        : '';
    // Big towns with a jammed main road: a city highway round it takes the through traffic (M19).
    const bypass =
      (seg.type === 'avenue' || seg.type === 'boulevard') &&
      pop >= ROAD_TYPES.motorway.unlockPopulation &&
      ![...s.net.segments.values()].some((x) => x.type === 'motorway');
    out.push({
      advisor: 'transport',
      severity: jam.vc > 1.6 ? 2 : 1,
      title: 'Rush-hour jam',
      text:
        (bypass
          ? 'This road carries more than it can. A city highway round the town, joined by ramps, would take the through traffic off it; or build a parallel route, or run buses.'
          : 'This road carries more than it can. Upgrade it, build a parallel route, or run buses past it. One-way pairs of streets carry a quarter more.') +
        transit,
      at: c.pointAt(c.length / 2),
      map: 'traffic',
    });
  }
  // Junctions (M19): the busiest plain junction over capacity wants a roundabout.
  let knot: { node: number; vc: number } | null = null;
  for (const id of [...s.net.nodes.keys()].sort((a, b) => a - b)) {
    if (junctionKind(sim, id) !== 'plain') continue;
    const vc = junctionVC(sim, id, 1);
    if (vc > 1.1 && (!knot || vc > knot.vc)) knot = { node: id, vc };
  }
  if (knot) {
    const n = s.net.nodes.get(knot.node)!;
    out.push({
      advisor: 'transport',
      severity: knot.vc > 1.6 ? 2 : 1,
      title: 'Jammed junction',
      text: 'Cars queue to get through this junction at the rush hour. A roundabout passes far more: pick Roundabout in the road tool, or click one of its roads.',
      at: { x: n.x, z: n.z },
      map: 'traffic',
    });
  }
  // Rail freight (M20): a busy highway link with industry behind it, and no terminal yet.
  const link = s.railway ? s.net.nodes.get(s.railway.connect) : undefined;
  const hwLoad = s.traffic.get(s.highway.segment) ?? 0;
  if (
    link &&
    railOpen &&
    CIVIC.get('railfreight') &&
    sim.isUnlocked(CIVIC.get('railfreight')!.unlockPopulation) &&
    s.totals.iJobs > 400 &&
    hwLoad > 1500 &&
    !railTerminals(sim).length
  )
    out.push({
      advisor: 'transport',
      severity: 1,
      title: 'Freight trucks crowd the highway link',
      text: 'Industry sends all its goods out by truck. Lay a railway from the regional rail link here to a rail freight terminal near the factories: goods go on by train instead, off the roads.',
      at: { x: link.x, z: link.z },
      map: 'traffic',
    });
  // No regional rail link (Phase 2 review): an older city whose west edge was built up when rail
  // arrived. It can lay one now.
  if (railOpen && railLinkOffered(sim)) {
    const hz = sim.terrain.gen.params.highway.connectZ;
    out.push({
      advisor: 'transport',
      severity: 1,
      title: 'No regional rail link',
      text: 'The city has no link to the regional railway, so no freight trains and no commuters by train from the neighbours. Place a Regional rail link (Transit) anywhere on the west edge at least 160 m from the highway: it clears homes and businesses in its way.',
      at: { x: 40, z: hz > 1024 ? hz - 400 : hz + 400 },
    });
  }
  // Stations and tram depots that run nothing yet (M20).
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    const d = civicDef(c);
    if (!(d.rail || d.tram) || !civicOnline(c)) continue;
    const runs = lines.some((l) =>
      d.rail ? l.mode === 'train' && l.stops.includes(c.id) : l.depot === c.id,
    );
    if (runs) continue;
    out.push({
      advisor: 'transport',
      severity: 1,
      title: d.rail ? 'A station with no trains' : 'A tram depot with no line',
      text: noLineWhy(sim, c, d.rail ? 'train' : 'tram')!,
      at: { x: c.x, z: c.z },
    });
    break;
  }
  // A pier whose boats have nowhere to go (City Life).
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    if (!civicDef(c).ferry || !civicOnline(c)) continue;
    const why = ferryTrouble(sim, c);
    if (!why) continue;
    out.push({
      advisor: 'transport',
      severity: 1,
      title: 'A pier with no ferry',
      text: why,
      at: { x: c.x, z: c.z },
    });
    break;
  }
  const commute = sim.avgCommute();
  if (commute > LONG_COMMUTE)
    out.push({
      advisor: 'transport',
      severity: 1,
      title: `Commutes average ${Math.round(commute / 60)} minutes`,
      text: 'Long commutes make people unhappy. Put jobs closer to homes, or relieve the busiest roads.',
      map: 'traffic',
    });
  if (!out.some((a) => a.advisor === 'transport') && pop > 0)
    out.push({
      advisor: 'transport',
      severity: 0,
      title: 'Traffic flows',
      text: `The average commute is ${plural(Math.max(1, Math.round(commute / 60)), 'minute')}.`,
    });

  // Environment.
  const smoggy = homes.filter((b) => fieldAt(s.airPollution, b.x, b.z) > 0.08);
  if (smoggy.length > 3)
    out.push({
      advisor: 'environment',
      severity: smoggy.length > homes.length * 0.2 ? 2 : 1,
      title: `Smog over ${plural(smoggy.length, 'home')}`,
      text:
        'Smoke from industry and power plants drifts downwind. Move them, switch to cleaner power, or plant parks in the way.' +
        (sim.isUnlocked(5_000) && !sim.policyAnywhere('cleanIndustry')
          ? ' Clean industry grants on a district painted over the works cost only its share.'
          : ''),
      at: worstSpot(smoggy, (b) => fieldAt(s.airPollution, b.x, b.z)),
      map: 'airPollution',
    });
  else if (pop > 0)
    out.push({ advisor: 'environment', severity: 0, title: 'Clean air', text: 'Homes breathe clean air.' });

  // Planning: demand and decline.
  const abandoned = [...s.buildings.values()].filter((b) => b.state === BState.Abandoned);
  if (abandoned.length > 3)
    out.push({
      advisor: 'planning',
      severity: abandoned.length > list.length * 0.08 ? 2 : 1,
      title: `${plural(abandoned.length, 'building')} abandoned`,
      text: 'Click one to see why its people left; the happiness map shows the unhappy areas.',
      at: worstSpot(abandoned),
      map: 'happiness',
    });
  // A town without services slowly shrinks (M42): homes unhappy for want of them say so plainly, with
  // the first service to build and how long until homes start to empty.
  const missing = (
    [
      ['fire', 'a fire station'],
      ['health', 'a clinic'],
      ['police', 'a police station'],
      ['education', 'a school'],
    ] as const
  ).filter(([cat]) => ![...s.civics.values()].some((c) => civicDef(c).category === cat && civicOnline(c)));
  // (Not those a school or a clinic wouldn't save: cut off from the highway, in the dark, or worse off for
  // something else.)
  const served = (b: Building) =>
    b.happiness +
    missing.length * (HAPPINESS.serviceGain + HAPPINESS.serviceLoss * HAPPINESS.serviceExpect[b.wealth]!);
  const declining = homes.filter(
    (b) =>
      b.distress > 0 &&
      b.happiness < GROWTH.distressHappiness &&
      served(b) >= GROWTH.distressHappiness &&
      b.power >= 0.5 &&
      b.water >= 0.5 &&
      sim.isBuildingConnected(b),
  );
  if (pop >= SERVICES_WANTED && missing.length && declining.length) {
    const soonest = firstToEmpty(sim, declining);
    const names = missing.map(([, n]) => n);
    const lacks = names.map((n) => n.replace(/^an? /, ''));
    out.push({
      advisor: 'planning',
      severity: soonest <= 24 ? 3 : 2,
      title: 'The town will shrink without services',
      text:
        `${plural(declining.length, 'home')} ${declining.length === 1 ? 'is' : 'are'} unhappy: the town has no ${orList(lacks)} yet. ` +
        `Build ${names[0]} first. Unhappy homes start to empty ${inHours(soonest)}.`,
      at: worstSpot(declining),
      map: 'happiness',
      emptying: { why: 'services', hours: soonest },
    });
  }
  // Districts (M21): a bigger town can give its parts rules of their own.
  if (pop >= 5_000 && !s.districts.size)
    out.push({
      advisor: 'planning',
      severity: 0,
      title: 'Parts of town with their own rules',
      text: 'Paint districts (I) for the old centre, the works or a quiet suburb, then give each its own policies in the Districts panel: a heavy-traffic ban round the homes, a heritage district, recycling where it pays.',
    });
  const d = s.demand;
  const names = { R: 'homes', C: 'shops and offices', I: 'industry' } as const;
  for (const z of ['R', 'C', 'I'] as const)
    if (d[z] > 0.5) {
      const ground = emptyGround(sim, z === 'R' ? ZONE_R : z === 'C' ? ZONE_C : ZONE_I);
      // (Paint that nothing can stand on looks like land enough: say why it stays empty.)
      const useless = ground.useless >= 4 && ground.useless > ground.lots ? SMALLEST_LOT[z] : undefined;
      out.push({
        advisor: 'planning',
        severity: 1,
        title: `The city wants more ${names[z]}`,
        text:
          `Zone more ${z === 'R' ? 'residential' : z === 'C' ? 'commercial' : 'industrial'} land along roads with access to the highway.` +
          (useless
            ? ` Nothing can be built on ${formatInt(ground.useless)} of the empty roadside squares already zoned: ${useless}.`
            : ''),
        ...(useless ? { at: ground.at } : {}),
      });
    }
  out.push(...ferryAdvice(sim));
  out.push(...weatherAdvice(sim));
  out.push(...regionAdvice(sim));
  out.push(...loanAdvice(sim, net, out));
  return out.sort((a, b) => b.severity - a.severity);
}

/**
 * Seasons and weather (M22): heating headroom as winter nears, snow the ploughs aren't clearing, a
 * dry spell on tight water, and a river near its banks.
 */
function weatherAdvice(sim: Sim): Advice[] {
  const s = sim.state;
  const w = s.weather;
  const out: Advice[] = [];
  if (!s.totals.population) return out;
  const power = s.utilityStats.power;
  const MW = (v: number) => `${formatInt(Math.round(v))} MW`;
  // Seasons new to the city (a save from before them, Phase 2 review): heating is easing in; say
  // what a full winter will need, while there's time.
  if (w.grace && w.seasons && power.demand > 0) {
    // The city's own need on the coldest day's heating, against what it would have then.
    const full = powerOutlook(sim, coldestDay(w));
    const done = Math.max(1, Math.ceil((w.grace.until - s.tick) / TICKS_PER_MONTH));
    const share = Math.round(seasonEase(w, s.tick) * 100);
    out.push({
      advisor: 'utilities',
      severity: full.have < full.need * 0.95 ? 1 : 0,
      title: 'Seasons are new here',
      text: `Winters now need heating. It counts for ${share}% now and in full in ${done} ${done === 1 ? 'month' : 'months'} (this first winter is spared). A full winter will lift power demand to about ${MW(full.need)}; we make ${MW(full.have)}.`,
      map: 'power',
    });
  }
  // A nuclear winter (M40): the sun is weak and the cold comes in any month. Each half is said only
  // when it is so: solar plants to be dimmed, and homes heating (a mean under the heating line; in a
  // warm month, at a depth too small to cool it enough, or in a heatwave, there is no heating to speak of).
  const depth = winterDepth(w, s.tick);
  if (depth >= 0.05 && power.demand > 0) {
    const sun = [...s.civics.values()].some((c) => c.def === 'solar');
    const more = Math.round((weatherUse(w, s.tick).power.R - 1) * 100);
    const heating = w.mean < WEATHER.heatBelow && more > 0;
    const solar = `Solar is down ${percent(WINTER.solar * depth)}`;
    const heat = `homes use ${more}% more power than in mild weather`;
    const said = sun
      ? heating
        ? `${solar}; heating is up: ${heat}.`
        : `${solar}.`
      : heating
        ? `Heating is up: ${heat}.`
        : null;
    if (said)
      out.push({
        advisor: 'utilities',
        severity: power.unserved > 0 ? 2 : 1,
        title: 'Nuclear winter',
        text: `${said} Plants that don't need the sun, and power bought from neighbours, carry the city through it.`,
        map: 'power',
      });
  }
  // Winter ahead: the city's own need on the coldest day (the coldest month in its deepest cold
  // spell, each zone heating by its own factor, eased in for a city new to seasons), against its
  // own power under a snowy winter sky and what the neighbours could still send in that cold. Power
  // sold on isn't need, and power bought counts only as much as is sent.
  const o = winterOutlook(sim);
  if (o && o.months > 0 && o.months <= 3 && power.demand > 0 && o.have < o.need * 1.05)
    out.push({
      advisor: 'utilities',
      severity: o.have < o.need * 0.95 ? 2 : 1,
      title: 'Winter will need more power',
      text: `Heating will lift demand to about ${MW(o.need)} by midwinter; we make ${MW(o.have)}. Build more power before ${o.months === 1 ? 'next month' : `${o.months} months are out`}.${o.cut > 0 ? ` The industrial neighbour sends ${MW(o.cut)} less in the cold.` : ''}`,
      map: 'power',
    });
  let snowy = 0;
  let total = 0;
  for (const seg of s.net.segments.values()) {
    if (isRail(seg.type)) continue;
    const len = sim.net.curve(seg.id).length;
    total += len;
    if ((seg.snow ?? 0) >= 0.3) snowy += len;
  }
  const share = total ? snowy / total : 0;
  if (share > 0.2) {
    const depots = [...s.civics.values()].filter((c) => civicDef(c).plough && civicOnline(c));
    if (!depots.length)
      out.push({
        advisor: 'transport',
        severity: share > 0.5 ? 2 : 1,
        title: 'Snow is slowing traffic',
        text: `Deep snow lies on ${percent(share)} of the roads and it stays until it melts. A public works depot (Garbage and snow) sends ploughs to clear it, busiest roads first.`,
      });
    else {
      const beyond = unploughable(sim);
      if (beyond > 0.3)
        out.push({
          advisor: 'transport',
          severity: 1,
          title: "Snow beyond the ploughs' reach",
          text: `${percent(beyond)} of the snowy roads are more than 3 km of road from a public works depot. Another depot nearer them would clear them.`,
        });
    }
  }
  const water = s.utilityStats.water;
  if (w.dryness > 0.35 && water.demand > 0 && water.supply < water.demand * 1.1)
    out.push({
      advisor: 'utilities',
      severity: water.supply < water.demand ? 2 : 1,
      title: 'A dry spell',
      text: `The land is drying out: groundwater pumps give ${percent(WEATHER.droughtPump * w.dryness)} less. A river pump doesn't mind the drought.`,
      map: 'water',
    });
  if (w.flash) {
    const hours = Math.max(1, Math.ceil((w.flash.at - s.tick) / TICKS_PER_HOUR));
    out.push({
      advisor: 'safety',
      severity: 2,
      title: 'Flash flood coming',
      text: w.flash.shore
        ? `The water will rise over the low ground beside it in about ${plural(hours, 'hour')}. High ground stays dry. It is gone in a few hours.`
        : `Water will run down the dry riverbed in about ${plural(hours, 'hour')}, and over the river’s low banks. The desert floor stays dry. It is gone in a few hours.`,
    });
  }
  const high = risingWater(sim);
  if (s.options.disasters && w.river > WEATHER.floodRise * 0.75)
    out.push({
      advisor: 'safety',
      severity: w.river > WEATHER.floodRise ? 2 : 1,
      title: high.title,
      text: `${high.lifted} ${w.river.toFixed(1)} m above normal. ${w.river > WEATHER.floodRise ? 'Homes by the water may flood.' : 'Much more and homes by the water may flood.'}`,
    });
  return out;
}

/** What the rain lifts here, in a sentence's words: only some lands have a river. */
function risingWater(sim: Sim): { title: string; lifted: string } {
  const { preset, custom, river } = sim.terrain.gen.params;
  if (custom) return { title: 'The water is high', lifted: 'Rain has lifted the water' };
  if (river) return { title: 'The river is high', lifted: 'Rain has lifted the river' };
  if (preset === 'lakes') return { title: 'The lakes are high', lifted: 'Rain has lifted the lakes' };
  return { title: 'The sea is high', lifted: 'Wind and rain have pushed the sea' };
}

/** The region (M23): neighbours who'd cover a shortage, a filling landfill, homes under a flight path. */
function regionAdvice(sim: Sim): Advice[] {
  const s = sim.state;
  const out: Advice[] = [];
  if (!s.totals.population || !s.region.neighbours.length) return out;
  const offerOf = (res: DealResource) => {
    let best: { name: string; cap: number } | null = null;
    for (const n of s.region.neighbours) {
      if (s.region.deals.some((d) => d.neighbour === n.id && d.resource === res && d.direction === 'buy'))
        continue;
      // (One the city is fighting, or that stands under an embargo or sanctions, signs nothing.)
      if (dealStopped(sim, n.id)) continue;
      const cap = capacity(sim, n, res, 'buy');
      if (cap > 0 && (!best || cap > best.cap)) best = { name: n.name, cap };
    }
    return best;
  };
  for (const res of ['power', 'water'] as const) {
    const u = s.utilityStats[res];
    // (What is bought comes in by the highway: it is no help to a place cars can't reach.)
    const short =
      u.unserved > 0 &&
      [...s.buildings.values()].some((b) => {
        if (b.state !== BState.Active || b[res] >= 0.999) return false;
        const seg = s.net.blocks.get(b.block)?.seg ?? 0;
        return sim.isSegmentConnected(seg) && !sim.ferryOnly(seg);
      });
    if (!short) continue;
    const offer = offerOf(res);
    if (!offer) continue;
    out.push({
      advisor: 'utilities',
      severity: 1,
      title: `${offer.name} would sell us ${res}`,
      text: `We're short of ${res} (${formatInt(Math.round(u.supply))} for ${formatInt(Math.round(u.demand))} needed). ${offer.name} will sell up to ${formatInt(offer.cap)}${res === 'power' ? ' MW' : ''} while we build our own: see the Region panel (Shift+N).`,
      map: res,
    });
  }
  // The landfills' room all together: one full site among several is no emergency.
  const landfills = [...s.civics.values()].filter((c) => civicDef(c).garbage?.storage && civicOnline(c));
  const storage = landfills.reduce((n, c) => n + civicDef(c).garbage!.storage!, 0);
  const stored = landfills.reduce((n, c) => n + c.stored, 0);
  const full = [...landfills].sort(
    (a, b) =>
      b.stored / civicDef(b).garbage!.storage! - a.stored / civicDef(a).garbage!.storage! || a.id - b.id,
  )[0];
  const garbage = full && stored > storage * 0.85 && offerOf('garbage');
  if (full && garbage)
    out.push({
      advisor: 'utilities',
      severity: 1,
      title: 'A neighbour could take our garbage',
      text: `${landfills.length > 1 ? 'The landfills are' : 'The landfill is'} nearly full. ${garbage.name} will take up to ${formatInt(garbage.cap)} a day off our hands for a fee: see the Region panel.`,
      at: { x: full.x, z: full.z },
    });
  let loud = 0;
  const noise = sim.noise();
  for (const b of s.buildings.values())
    if (b.zone === ZONE_R && b.pop > 0 && noiseMood(fieldAt(noise, b.x, b.z)) < -0.05) loud += b.pop;
  if (loud > 50)
    out.push({
      advisor: 'environment',
      severity: loud > 1_000 ? 2 : 1,
      title: 'Homes under the noise',
      text: `${formatInt(loud)} residents live where the airport's planes or a busy highway are loud. Keep homes off the runway's line; offices and industry mind less.`,
      map: 'noise',
    });
  return out;
}

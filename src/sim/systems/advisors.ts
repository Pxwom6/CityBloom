import { ROAD_TYPES, isPlayerRoad, isRail } from '../../data/roads';
import { WINTER } from '../../data/atom';
import { WEATHER } from '../../data/climate';
import { GARBAGE, SERVICES, UTILITIES, type CivicCategory } from '../../data/civic';
import { ZONE_I, ZONE_NONE, ZONE_R } from '../../data/zones';
import { GRID_CELL, GRID_RES } from '../../data/world';
import { DISASTERS, EDUCATION, GROWTH, LONG_COMMUTE, TRAM } from '../../data/balance';
import { calendarSpan, TICKS_PER_HOUR, TICKS_PER_MONTH } from '../time';
import { railTerminals } from './rail';
import { railLinkOffered } from '../actions/railLink';
import type { Sim } from '../sim';
import { BState, type Building } from '../world/buildings';
import { civicDef, civicOnline } from '../world/civic';
import { trucksFor } from './garbage';
import { unploughable } from './ploughs';
import { seasonEase, weatherUse, winterDepth } from './weather';
import { coldestDay, powerOutlook, winterOutlook } from './utilities';
import { fieldAt } from './pollution';
import { junctionKind, junctionVC, segVC } from './traffic';
import { monthlyRates } from './economy';
import { campaignOpen, councilUntil, monthsToVote, projectedShare } from './elections';
import { ELECTIONS } from '../../data/elections';
import { CIVIC } from '../../data/civic';
import { capacity } from './region';
import { noiseMood } from './noise';
import type { DealResource } from '../../data/region';
import { formatInt } from '../dmath';
import { percent } from '../../data/percent';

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

/** A town this big wants its services: smaller, a missing one is only mentioned. */
const SERVICES_WANTED = 150;

const money = (n: number) => `$${formatInt(Math.abs(n))}`;

/** Game hours until a building in decline empties (distress climbs by 2 an hour when cut off, else 1). */
function hoursToEmpty(sim: Sim, b: Building): number {
  return Math.max(0, Math.ceil((GROWTH.abandonAt - b.distress) / (sim.isBuildingConnected(b) ? 1 : 2)));
}

/** Hours as a player reads them, by the date on screen: "in about 20 hours", "in about 2 months". */
function inHours(h: number): string {
  return h <= 1 ? 'within the hour' : `in about ${calendarSpan(h)}`;
}

/** The share of these buildings a service reaches (as the coverage advice counts it). */
function reached(list: readonly Building[], cover: 'covFire' | 'covPolice'): number {
  return list.length ? list.filter((b) => b[cover] >= 0.3).length / list.length : 0;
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
const plural = (n: number, one: string, many = `${one}s`) => `${formatInt(n)} ${n === 1 ? one : many}`;

function active(sim: Sim): Building[] {
  return [...sim.state.buildings.values()]
    .filter((b) => b.state === BState.Active)
    .sort((a, b) => a.id - b.id);
}

/** Centre of a group of buildings (where the camera should look). */
function centre(list: Building[]): { x: number; z: number } | undefined {
  if (!list.length) return undefined;
  return {
    x: list.reduce((s, b) => s + b.x, 0) / list.length,
    z: list.reduce((s, b) => s + b.z, 0) / list.length,
  };
}

/** Advice from every advisor, most urgent first (DESIGN §5). Pure: reads the state only. */
/** What to do about piles of garbage, from what the city has: no sites, busy trucks, or out of reach. */
function garbageAdvice(sim: Sim): string {
  const sites = [...sim.state.civics.values()].filter((c) => civicDef(c).garbage && civicOnline(c));
  if (!sites.length)
    return 'Nobody collects it yet. Build a landfill at the edge of town, on a road that reaches these streets.';
  if (sites.every((c) => c.out >= trucksFor(sim, c)))
    return 'Every truck is out and still can’t keep up. Buy extra trucks at the landfill (click it), or add a site nearer these streets.';
  return 'Our trucks don’t reach these streets. Connect them by road, or add a landfill or recycling centre nearby.';
}

export function advise(sim: Sim): Advice[] {
  const out: Advice[] = [];
  const s = sim.state;
  const list = active(sim);
  const homes = list.filter((b) => b.zone === ZONE_R && b.pop > 0);
  const pop = s.totals.population;
  /** Does the city have one of these at all (working or not)? */
  const stands = (cat: CivicCategory) => [...s.civics.values()].some((c) => civicDef(c).category === cat);

  // Finance.
  const e = s.economy;
  const rates = monthlyRates(sim);
  const net = Object.values(rates).reduce((a, b) => a + b, 0);
  if (e.bankrupt)
    out.push({ advisor: 'finance', severity: 3, title: 'Bankrupt', text: 'The city ran out of money.' });
  else if (s.treasury < 0)
    out.push({
      advisor: 'finance',
      severity: 3,
      title: 'The treasury is empty',
      text: `We're ${money(s.treasury)} in debt. ${48 - e.negativeHours} hours until bankruptcy: take a loan, raise taxes or cut funding now.`,
    });
  else if (net < 0) {
    const runway = s.treasury / -net;
    const costs = Object.entries(rates)
      .filter(([, v]) => v < 0)
      .sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const biggest = costs[0]?.[0].replace('upkeep:', '').replace('roadUpkeep', 'road upkeep') ?? 'spending';
    out.push({
      advisor: 'finance',
      severity: runway < 3 ? 2 : 1,
      title:
        runway < 3
          ? `Money runs out in ${Math.max(0, Math.floor(runway))} months`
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
          text: `${one ? 'It gets' : 'They get'} only part of the ${u} needed. Build ${fix} or connect ${one ? 'it' : 'them'} to one by road.`,
          at: centre(part.slice(0, 20)),
          map: u,
        });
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
    const soonest = dark.length ? Math.min(...dark.map((b) => hoursToEmpty(sim, b))) : null;
    const when =
      soonest === null
        ? `They’ll close or empty within about ${calendarSpan(GROWTH.abandonAt)}.`
        : `Homes without ${u} empty after about ${calendarSpan(GROWTH.abandonAt)}: the first will start to empty ${inHours(soonest)}.`;
    out.push({
      advisor: 'utilities',
      severity: share > 0.2 || (soonest !== null && soonest <= 12) ? 3 : 2,
      title: `${plural(without.length, 'building')} without ${u}`,
      text: down
        ? `The ${civicDef(down).name.toLowerCase()} is ${down.flooded ? 'under water' : down.limping ? `being repaired after a raid, at half its power (${calendarSpan(down.damage)} left)` : `being repaired (${calendarSpan(down.damage)} left)`}. Until then ${buy ? `buy ${u} from a neighbour (Region panel, Shift+N) or ` : ''}build ${fix}. ${when}`
        : `Build ${fix} or connect these buildings to one by road. ${when}`,
      at: centre((dark.length ? dark : without).slice(0, 20)),
      map: u,
      ...(soonest !== null ? { emptying: { why: 'utility' as const, hours: soonest } } : {}),
    });
  }
  const dirty = list
    .filter((b) => b.garbage >= GARBAGE.visible)
    .sort((a, b) => b.garbage - a.garbage || a.id - b.id);
  if (dirty.length > 3) {
    utilOk = false;
    out.push({
      advisor: 'utilities',
      severity: dirty.length > list.length * 0.1 ? 2 : 1,
      title: `Garbage piling up at ${plural(dirty.length, 'building')}`,
      text: garbageAdvice(sim),
      at: centre(dirty.slice(0, 10)),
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
        text: 'The ground under it is polluted. Move it away from outflows, landfills and heavy industry.',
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
  const NAMES = { earthquake: 'Earthquake', tornado: 'Tornado', flood: 'Flood', meteor: 'Meteor strike' };
  const ADVICE = {
    earthquake:
      'Fire engines and ambulances will answer the collapses; damaged roads and services are being repaired.',
    tornado: 'It will blow itself out soon. Keep fire and health services funded so they can respond.',
    flood: `The water will drain within ${calendarSpan(floodTicks / TICKS_PER_HOUR)}. Flooded homes and businesses are closed; roads under water are impassable.`,
    meteor: 'Brace for impact. Fire engines will be needed around the crater.',
  };
  for (const d of s.disasters)
    out.push({
      advisor: 'safety',
      severity: 3,
      title: `${NAMES[d.kind]} under way`,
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
      text: `Crews clear rubble within about ${calendarSpan(SERVICES.rubbleClearHours)}, faster near a fire station. Bulldoze it to clear a lot now.`,
      at: centre(rubble.slice(0, 20)),
    });
  const offline = [...s.civics.values()].filter((c) => c.damage > 0 || c.flooded).sort((a, b) => a.id - b.id);
  if (offline.length) {
    const c = offline[0]!;
    out.push({
      advisor: 'utilities',
      severity: 2,
      title: `${plural(offline.length, 'city building')} out of action`,
      text: `The ${civicDef(c).name.toLowerCase()} is ${c.flooded ? 'under water' : `being repaired (${calendarSpan(c.damage)} left)`}. ${c.limping && !c.flooded ? 'It gives half its power until then.' : 'Its services are down until then.'}`,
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
  if (burning.length)
    out.push({
      advisor: 'safety',
      severity: 3,
      title: `${plural(burning.length, 'fire')} burning`,
      text: burning.some((b) => b.covFire > 0)
        ? 'Engines are on their way.'
        : 'No fire station can reach them quickly. Build one nearby.',
      at: { x: burning[0]!.x, z: burning[0]!.z },
      map: 'fire',
    });
  const noFire = list.filter((b) => b.covFire < 0.3);
  if (noFire.length > list.length * 0.1 && list.length > 10)
    out.push({
      advisor: 'safety',
      severity: noFire.length > list.length * 0.4 ? 2 : 1,
      title: `${plural(noFire.length, 'building')} beyond fire cover`,
      text: 'A fire there would spread before engines arrived. Place a fire station where the map shows red roads.',
      at: centre(noFire.slice(0, 20)),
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
      text: 'Unanswered crimes are piling up here. A police station nearby, and jobs for the unemployed, will bring it down.',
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
  const sick = homes.reduce((a, b) => a + b.sick, 0);
  const untreated = homes.reduce((a, b) => a + b.sick * (1 - b.treated), 0);
  if (pop > 0 && untreated / pop > 0.01) {
    const worstHomes = [...homes].sort(
      (a, b) =>
        (b.sick * (1 - b.treated)) / (b.pop || 1) - (a.sick * (1 - a.treated)) / (a.pop || 1) || a.id - b.id,
    );
    out.push({
      advisor: 'health',
      severity: untreated / pop > 0.03 ? 3 : 2,
      title: `${plural(Math.round(untreated), 'sick resident')} without care`,
      text: 'Build a clinic or hospital near them, or add beds. Look for what makes them sick: smog, polluted water or garbage.',
      at: centre(worstHomes.slice(0, 8)),
      map: 'health',
    });
  } else if (Math.round(sick) > 0 && pop > 0 && stands('health'))
    out.push({
      advisor: 'health',
      severity: 0,
      title: 'The sick are cared for',
      text: `${plural(Math.round(sick), 'resident')} unwell and in care.`,
    });
  const noHealth = homes.filter((b) => b.covHealth < 0.3);
  if (noHealth.length > homes.length * 0.25 && homes.length > 8)
    out.push({
      advisor: 'health',
      severity: 1,
      title: `${plural(noHealth.length, 'home')} far from health care`,
      text: 'A clinic is cheap and covers a neighbourhood; hospitals come later.',
      at: centre(noHealth.slice(0, 20)),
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
    out.push({
      advisor: 'education',
      severity: seated / pupils < 0.3 ? 2 : 1,
      title: `${plural(Math.round(pupils - seated), 'child', 'children')} without a school place`,
      text: 'Build a primary school near them. Educated residents earn more and bring cleaner industry.',
      at: centre(unschooled.slice(0, 20)),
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
      text: 'Nothing can grow until a road links the town to the regional highway.',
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
        'Nothing grows along them, and services there reach nobody. Draw a road from one of their ends to a street that reaches the highway.' +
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
      text: d.rail
        ? 'Trains run between two or more stations on connected track. Build another station along this railway.'
        : 'Its trams need the road in front to have tram track, and at least two tram stops on track they can reach.',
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
      at: centre(smoggy.slice(0, 20)),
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
      at: centre(abandoned.slice(0, 10) as Building[]),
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
  const declining = homes.filter(
    (b) => b.distress > 0 && b.happiness < GROWTH.distressHappiness && b.power >= 0.5 && b.water >= 0.5,
  );
  if (pop >= SERVICES_WANTED && missing.length && declining.length) {
    const soonest = Math.min(...declining.map((b) => hoursToEmpty(sim, b)));
    const names = missing.map(([, n]) => n);
    out.push({
      advisor: 'planning',
      severity: soonest <= 24 ? 3 : 2,
      title: 'The town will shrink without services',
      text:
        `${plural(declining.length, 'home')} ${declining.length === 1 ? 'is' : 'are'} unhappy: the town has no ${orList(names)} yet. ` +
        `Build ${names[0]} first. Unhappy homes start to empty ${inHours(soonest)}.`,
      at: centre(declining.slice(0, 20)),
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
    if (d[z] > 0.5)
      out.push({
        advisor: 'planning',
        severity: 1,
        title: `The city wants more ${names[z]}`,
        text: `Zone more ${z === 'R' ? 'residential' : z === 'C' ? 'commercial' : 'industrial'} land along roads with access to the highway.`,
      });
  out.push(...weatherAdvice(sim));
  out.push(...regionAdvice(sim));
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
  if (s.options.disasters && w.river > WEATHER.floodRise * 0.75)
    out.push({
      advisor: 'safety',
      severity: w.river > WEATHER.floodRise ? 2 : 1,
      title: 'The river is high',
      text: `Rain has lifted the river ${w.river.toFixed(1)} m above normal. ${w.river > WEATHER.floodRise ? 'Homes by the water may flood.' : 'Much more and homes by the water may flood.'}`,
    });
  return out;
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
      const cap = capacity(sim, n, res, 'buy');
      if (cap > 0 && (!best || cap > best.cap)) best = { name: n.name, cap };
    }
    return best;
  };
  for (const res of ['power', 'water'] as const) {
    const u = s.utilityStats[res];
    if (u.unserved <= 0) continue;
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
  const full = [...s.civics.values()].find((c) => {
    const g = civicDef(c).garbage;
    return g?.storage && c.stored > g.storage * 0.85;
  });
  const garbage = full && offerOf('garbage');
  if (full && garbage)
    out.push({
      advisor: 'utilities',
      severity: 1,
      title: 'A neighbour could take our garbage',
      text: `The landfill is nearly full. ${garbage.name} will take up to ${formatInt(garbage.cap)} a day off our hands for a fee: see the Region panel.`,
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

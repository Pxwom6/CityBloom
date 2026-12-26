import type { RivalBlackout } from './supers';
import type { RivalIntel } from './intel';
import type { RivalBomb } from './atomRival';
import { WEATHER } from '../../data/climate';
import {
  DEAL_RESOURCES,
  NEIGHBOUR_KIND,
  REGION,
  neighbourName,
  type DealDirection,
  type DealResource,
  type NeighbourKind,
  type NeighbourSide,
} from '../../data/region';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import type { CommandResult } from '../commands';
import { TICKS_PER_HOUR } from '../time';
import type { RegionFlows } from './regionFlows';
import { BERTH_DEPTH, civicDef, civicOnline } from '../world/civic';
import { seasonAt, weatherUse, winterTownDrag, type WeatherState } from './weather';
import { cityMakes, cityUse } from './utilities';
import { cleanWarRules, type Personality, type RegionWarRules } from '../../data/war';
import { markRivals, raidThreat, startWar } from './war';
import { leaveFriends } from './regionOps';
import { embargoed, fightingWith, forgetNeighbour, heldBy, monthlyTaxes } from './diplomacy';
import { DIPLOMACY } from '../../data/diplomacy';
import { sanctionDrag, sanctionsBetween } from './warEconomy';
import { BRANCH_IDS, cleanTiers } from '../../data/research';
import { BATTLE } from '../../data/battle';
import { MAP_SIZE } from '../../data/world';
import { tierCounts } from './research';
import { counterIntel } from './intel';
import { falloutTownDrag, falloutTownMonth } from './fallout';
import { atomReportField } from './atom';
import { cleanRegionAtom, type AtomReport, type RegionAtom } from '../../data/atom';

/**
 * The region (M23), DESIGN.md §3.24: neighbouring towns beyond the map edges that grow or shrink,
 * and the deals the city makes with them. Power and water bought come in at the highway's
 * connection node as if a plant stood there (`updateUtilities`); power and water sold are taken
 * from the city's own surplus there (what's left after its buildings are served, less what was
 * bought), so a deal never blacks out a home and bought power is never resold. Garbage deals move garbage in or out of the city's landfills and plants each hour.
 * Everything is paid for what was actually delivered, on the 'Imports' and 'Exports' lines.
 */

/**
 * A neighbour that is another player's city in a shared region (M32), as it last reported itself:
 * what it offers this city, and its people and jobs for the commuter flows.
 */
export interface PlayerNeighbour {
  /** Its place in the region. */
  slot: number;
  mayor: string;
  color: number;
  /** What it sells this city at most (`sell`), and buys from it at most (`buy`), per resource. */
  offers: Record<DealDirection, Record<DealResource, number>>;
  /** Its workers looking for a job, its open jobs, and its shoppers a day. */
  workers: number;
  jobs: number;
  shoppers: number;
  /** Playing now (an offline city's last offer stands). */
  online: boolean;
  /** Its map has a coast a force can come from by sea (M37, from its report). */
  coast?: boolean;
  /**
   * In a region at war (M37, from its report): its research tiers per branch (`BRANCHES` order), so
   * a theft is refused before an agent leaves, and its counter-intelligence (‰, the war term left
   * out), for the odds the region rolls a spy against.
   */
  tiers?: number[];
  counter?: number;
  /**
   * In a region at war (M36): whether the region would let this city raid it now, as the region
   * room decides (`open`), or why not: a newcomer that hasn't raided this city lately, neutral, or
   * raided out for the day.
   */
  raid?: RaidVerdict;
  /**
   * What this friend pays the city each month as its vassal (M39), as its own report says; the city
   * counts it only from a friend the region lists as its vassal.
   */
  dues?: number;
  /**
   * In a region with the atom bomb (M40, call 16, from its report): how far its race has got (the
   * stage's number, `atomStageNo`, 0 to 8), the percent of its fuel while the bomb is unfinished,
   * whether its bomb has left, the bombs of its that have landed (`boom`), landed on it (`hit`) and
   * been stopped by its dome, and the cumulative amount of its air carried over the border towards
   * this city (`plume`: what `friendFallout` takes in). Absent for a city with nothing of it to say.
   */
  atom?: RegionAtom;
}

/** Why a friend's city can't be raided (M36): its own report says so. */
export type Shield = 'new' | 'neutral';
/** The region's verdict on raiding a friend's city now (M36). */
/** `absent`: its player isn't here, in a region on one player's computer (it keeps nothing for them). */
export type RaidVerdict = 'open' | 'new' | 'neutral' | 'spent' | 'absent';

export interface Neighbour {
  id: number;
  name: string;
  /** Another player's city in a shared region (M32); absent for a simulated town. */
  player?: PlayerNeighbour;
  kind: NeighbourKind;
  side: NeighbourSide;
  population: number;
  /** Monthly growth rate, drifting within the kind's bounds. */
  trend: number;
  /** Population at the end of each of the last 24 months (oldest first), for the panel's chart. */
  history: number[];
  /**
   * A computer neighbour's character and forces in a city with war on (M34); absent otherwise, and
   * for another player's city.
   */
  rival?: RivalNeighbour;
}

/** A computer neighbour as a rival (M34): its character, its forces and defences, how it feels. */
export interface RivalNeighbour {
  personality: Personality;
  /** Fighting strength of its forces and of its fixed defences (strength points). */
  forces: number;
  defences: number;
  /** Its feelings towards the city, −100 (hostile) to 100 (friendly). */
  relation: number;
  /** Other computer neighbours it would stand by (M36): their ids. */
  allies?: number[];
  /** Conquered by the city (M36): it pays a fifth of its taxes, and may rise again. */
  vassal?: { since: number };
  /**
   * Held as a subject by this other computer neighbour (M39, scenarios only): it trades with nobody
   * and helps no one until it is freed (`liberate`, or its overlord's fall).
   */
  subjectOf?: number;
  /** Blacked out by the city's tower (M37): no raids or spies from it meanwhile. */
  blackout?: RivalBlackout;
  /** Its weapons tech, 0–4 (M37), and the war-clock hour before which it takes no further step. */
  tech?: number;
  techAt?: number;
  /** What the city's spies know and did there, and what its own spies know of the city (M37). */
  intel?: RivalIntel;
  /**
   * Fallout on its ground, 0 to 1 (M40): 1 after an atom bomb of the city's lands on it, and (step 4)
   * what drifts over from a bomb that fell near its side of the map. Absent until there is some.
   */
  fallout?: number;
  /**
   * Its race for the atom bomb (M40 step 7, Hard difficulty only): the stage, the war-clock hour
   * the stage began and the war hours its end has been put back. Absent until it starts.
   */
  bomb?: RivalBomb;
}

export interface Deal {
  id: number;
  neighbour: number;
  resource: DealResource;
  direction: DealDirection;
  /** Contracted amount: MW, water units, or garbage units a day. */
  amount: number;
  /** What went through last hour, in the same units (can fall short of `amount`). */
  delivered: number;
  /** Tick the deal was signed. */
  since: number;
  /** Signed by the other city in a shared region (M32): this city's side of its deal. */
  remote?: boolean;
}

/**
 * A region project (M32): several cities pay into one great work that one of them hosts, and each
 * contributor gets its share of what it gives.
 */
export interface RegionProjectState {
  /** Paid in by this city, by everyone, and the target. */
  mine: number;
  total: number;
  goal: number;
  /** Fully paid for; this city is the host (it builds it); it has been built. */
  funded: boolean;
  host: boolean;
  built: boolean;
  /** This city's share of the work's power (MW), once built. */
  power: number;
}

export interface RegionState {
  neighbours: Neighbour[];
  deals: Deal[];
  nextDeal: number;
  /** The shared region's project (M32), or null when the city isn't in a shared region. */
  project?: RegionProjectState | null;
  /**
   * The shared region's war rules (M34), set by its host: present only while they allow war, so a
   * peaceful city's state has no such key.
   */
  rules?: RegionWarRules;
  /**
   * Gifts to the region's project the region hasn't answered for yet: the money has left the treasury,
   * and what wasn't counted comes back (`settleGift`). In the save, so a page closed meanwhile settles
   * them when the city is next opened; absent when there are none.
   */
  gifts?: RegionGift[];
}

/** Money on its way to the region's project (December 2026): its id is the page's, and never used twice. */
export interface RegionGift {
  id: string;
  amount: number;
}

/** The most gifts a city may have waiting for the region's answer. */
export const MAX_GIFTS_HELD = 8;

/**
 * Pay into the shared region's project (M32). With `gift` the city holds the gift until the region says
 * how much of it was counted; without (an older region, which never says), it's gone when it's sent.
 */
export function contributeProject(
  sim: Sim,
  cmd: { amount: number; gift?: string },
  dryRun: boolean,
): CommandResult {
  const r = sim.state.region;
  const p = r.project;
  if (!p) return { ok: false, reason: 'This city isn’t in a shared region with a project' };
  if (p.funded) return { ok: false, reason: 'The region’s project is paid for already' };
  const amount = Math.round(cmd.amount);
  if (!(amount > 0)) return { ok: false, reason: 'Nothing to give' };
  const give = Math.min(amount, p.goal - p.total);
  if (sim.state.treasury < give) return { ok: false, reason: 'Not enough money' };
  if (cmd.gift !== undefined) {
    if ((r.gifts?.length ?? 0) >= MAX_GIFTS_HELD)
      return { ok: false, reason: 'Your last gifts are still on their way: try again in a moment' };
    if (r.gifts?.some((g) => g.id === cmd.gift))
      return { ok: false, reason: 'That gift is on its way already' };
  }
  if (!dryRun) {
    sim.spend(give, 'regionProject');
    p.mine += give;
    p.total += give;
    if (cmd.gift !== undefined && give > 0) r.gifts = [...(r.gifts ?? []), { id: cmd.gift, amount: give }];
  }
  return { ok: true, cost: give };
}

/** A gift is over: `counted` of it stands, and the rest is the city's again. */
function giftOver(sim: Sim, g: RegionGift, counted: number): number {
  const r = sim.state.region;
  const back = g.amount - Math.min(g.amount, Math.max(0, Math.round(counted)));
  r.gifts = (r.gifts ?? []).filter((x) => x.id !== g.id);
  if (!r.gifts.length) delete r.gifts;
  if (back > 0) {
    sim.earn(back, 'regionProject');
    // (The region's own word on the total comes with its news.)
    if (r.project) r.project.mine = Math.max(0, r.project.mine - back);
  }
  return back;
}

/** The region's answer about a gift (page only): applied once, however often it's heard. */
export function settleGift(sim: Sim, id: string, counted: number, dryRun: boolean): CommandResult {
  const g = sim.state.region.gifts?.find((x) => x.id === id);
  if (!g || dryRun || !Number.isFinite(counted)) return { ok: true, cost: 0, info: { back: 0 } };
  return { ok: true, cost: 0, info: { back: giftOver(sim, g, counted) } };
}

/** No region will answer any more (left for good, or gone): every gift still held is the city's again. */
export function giftsBack(sim: Sim, dryRun: boolean): CommandResult {
  let back = 0;
  if (!dryRun) for (const g of [...(sim.state.region.gifts ?? [])]) back += giftOver(sim, g, 0);
  return { ok: true, cost: 0, info: { back } };
}

const SIDES: NeighbourSide[] = ['north', 'south', 'west'];

/** Three neighbours with their own names, one of each kind, on sides and at sizes drawn from the seed. */
export function initialRegion(seed: string): RegionState {
  const rng = Rng.fromSeed(`${seed}:region-setup`);
  const pick = (n: number) => rng.int(n);
  const kinds = [...NEIGHBOUR_KIND_ORDER];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
  }
  const names = new Set<string>();
  const neighbours = kinds.map((kind, i) => {
    const def = NEIGHBOUR_KIND[kind];
    let name = neighbourName(kind, pick);
    while (names.has(name)) name = neighbourName(kind, pick);
    names.add(name);
    const population = Math.round(rng.range(def.startPop[0], def.startPop[1]) / 10) * 10;
    return {
      id: i + 1,
      name,
      kind,
      side: SIDES[i]!,
      population,
      trend: rng.range(def.trend[0] * 0.5, def.trend[1] * 0.5),
      history: [population],
    };
  });
  return { neighbours, deals: [], nextDeal: 1, project: null };
}

const NEIGHBOUR_KIND_ORDER: NeighbourKind[] = ['industrial', 'suburb', 'resort'];

/** How cold it is for heating (0 mild … 1 bitter), from the day's mean temperature. */
function coldness(w: WeatherState): number {
  return Math.max(0, Math.min(1, (WEATHER.heatBelow - w.mean) / WEATHER.heatSpan));
}

/**
 * The most a neighbour will trade right now: what it sells the city (`buy` from the city's side)
 * or what it buys from it. Winter heating eats into an industrial town's spare power, by the
 * weather `w` (today's, unless a forecast asks about a colder day).
 */
export function capacity(
  sim: Sim,
  n: Neighbour,
  resource: DealResource,
  direction: DealDirection,
  w: WeatherState = sim.state.weather,
): number {
  // Another player's city offers what it last reported (its spare, or its need).
  if (n.player)
    return Math.max(
      0,
      Math.floor(direction === 'buy' ? n.player.offers.sell[resource] : n.player.offers.buy[resource]),
    );
  // A town held by another (M39, scenarios) has nothing to trade with the city.
  if (n.rival?.subjectOf !== undefined && heldBy(sim, n.id)) return 0;
  const per = NEIGHBOUR_KIND[n.kind].per;
  const rate = direction === 'buy' ? per.sell[resource] : per.buy[resource];
  let cap = (rate * n.population) / 1000;
  if (n.kind === 'industrial' && resource === 'power' && direction === 'buy')
    cap *= 1 - REGION.winterPowerCut * coldness(w);
  return Math.floor(cap);
}

/** Neighbour by id. */
export function neighbour(sim: Sim, id: number): Neighbour | undefined {
  return sim.state.region.neighbours.find((n) => n.id === id);
}

/**
 * Deals with a neighbour can't run while the city is fighting it (they start again with a ceasefire or
 * peace, as a stake there thaws), while it is under embargo (M36) or while sanctions stand between it and
 * the city (M38): the checks that end them (signing the embargo, putting the sanction on) and refuse new
 * ones are one thing, and this is the other, so a deal that somehow survives them delivers nothing and
 * earns nothing.
 */
export function dealStopped(sim: Sim, neighbourId: number): boolean {
  return (
    fightingWith(sim, neighbourId) !== undefined ||
    embargoed(sim, neighbourId) ||
    sanctionsBetween(sim, neighbourId) ||
    heldBy(sim, neighbourId) !== null
  );
}

/** What a deal asks for now: its amount, as far as the neighbour will trade it (the other side's plants permitting). */
function asked(sim: Sim, d: Deal): number {
  const n = neighbour(sim, d.neighbour);
  if (!n || dealStopped(sim, d.neighbour)) return 0;
  // Another player's city signed for it against this city's offer: it takes what it signed for.
  if (d.remote && d.direction === 'sell') return d.amount;
  return Math.min(d.amount, capacity(sim, n, d.resource, d.direction));
}

/** This city's share of the power from the region's great work once it is built (M32): free, by the highway. */
export function projectPower(sim: Sim): number {
  const p = sim.state.region.project;
  return p?.built ? p.power : 0;
}

/** Power or water coming in under deals now (what the neighbours can actually send). */
export function regionImport(sim: Sim, u: 'power' | 'water' | 'sewage'): number {
  if (u === 'sewage') return 0;
  let total = u === 'power' ? projectPower(sim) : 0;
  for (const d of sim.state.region.deals) {
    if (d.resource !== u || d.direction !== 'buy') continue;
    d.delivered = asked(sim, d);
    total += d.delivered;
  }
  return total;
}

/**
 * Power or water sold: `spare` is the city's own surplus at the highway's end of the network, what's
 * left once its buildings are served less what was bought in (bought power is never resold). Each
 * sale gets its share of it, up to its contract and what the neighbour will take. Returns what went out.
 */
export function regionExport(sim: Sim, u: 'power' | 'water' | 'sewage', spare: number): number {
  if (u === 'sewage') return 0;
  const sales = sim.state.region.deals.filter((d) => d.resource === u && d.direction === 'sell');
  if (!sales.length) return 0;
  const want = sales.map((d) => asked(sim, d));
  const total = want.reduce((a, b) => a + b, 0);
  const k = total > 0 ? Math.min(1, Math.max(0, spare) / total) : 0;
  let out = 0;
  sales.forEach((d, i) => {
    d.delivered = Math.floor(want[i]! * k);
    out += d.delivered;
  });
  return out;
}

/**
 * Hourly garbage deals: a neighbour that takes the city's garbage empties the landfills a little;
 * one that sends its own has it burnt or recycled where there's room, else buried.
 */
export function garbageDealsHour(sim: Sim): void {
  const s = sim.state;
  const deals = s.region.deals.filter((d) => d.resource === 'garbage');
  if (!deals.length) return;
  const civics = [...s.civics.values()].sort((a, b) => a.id - b.id);
  for (const d of deals) {
    const hourly = asked(sim, d) / 24;
    let moved = 0;
    if (d.direction === 'buy') {
      // They collect from the landfills at the edge of town: fullest first.
      for (const c of civics
        .filter((c) => civicDef(c).garbage?.storage)
        .sort((a, b) => b.stored - a.stored || a.id - b.id)) {
        if (moved >= hourly) break;
        const take = Math.min(c.stored, hourly - moved);
        c.stored -= take;
        moved += take;
      }
    } else {
      // Plants that burn or recycle take it first (up to what they've room for today), then landfills.
      for (const c of civics) {
        const g = civicDef(c).garbage;
        if (!g || moved >= hourly || !civicOnline(c)) continue;
        if (g.process) {
          const room = Math.max(0, g.process - c.processedToday - c.stored);
          const take = Math.min(room, hourly - moved);
          c.processedToday += take;
          moved += take;
        }
      }
      for (const c of civics) {
        const g = civicDef(c).garbage;
        if (!g?.storage || moved >= hourly || !civicOnline(c)) continue;
        const take = Math.min(Math.max(0, g.storage - c.stored), hourly - moved);
        c.stored += take;
        moved += take;
      }
    }
    // `delivered` is kept as a daily rate, like the contract.
    d.delivered = Math.round(moved * 24);
  }
}

/** Monthly: neighbours drift, grow or shrink. */
export function regionMonth(sim: Sim): void {
  const rng = sim.rng.region;
  for (const n of sim.state.region.neighbours) {
    // Another player's city grows on its own machine: its reports set its size (M32).
    if (n.player) {
      n.history.push(n.population);
      if (n.history.length > 24) n.history.shift();
      continue;
    }
    const def = NEIGHBOUR_KIND[n.kind];
    n.trend = Math.max(def.trend[0], Math.min(def.trend[1], n.trend + rng.range(-1, 1) * REGION.trendStep));
    // A town the city sanctions (M38), whose ground its fallout fell on or that lives under a nuclear
    // winter (M40), grows more slowly (values, never draws).
    const drag = sanctionDrag(sim, n.id) - falloutTownDrag(n) - winterTownDrag(sim);
    falloutTownMonth(n);
    n.population = Math.max(
      REGION.minPopulation,
      Math.round(n.population * (drag ? 1 + n.trend + drag : 1 + n.trend)),
    );
    n.history.push(n.population);
    if (n.history.length > 24) n.history.shift();
  }
}

/** Monthly amounts for the ledger: deals paid for what went through last hour. */
export function regionRates(sim: Sim): { imports: number; exports: number } {
  let imports = 0;
  let exports = 0;
  for (const d of sim.state.region.deals) {
    const player = !!neighbour(sim, d.neighbour)?.player;
    const price = player ? REGION.playerPrice[d.resource] : REGION.price[d.direction][d.resource];
    if (d.direction === 'buy') imports -= d.delivered * price;
    else exports += d.delivered * price;
  }
  return { imports, exports };
}

/** Sign, change or end a deal (amount 0 ends it). */
export function setDeal(
  sim: Sim,
  neighbourId: number,
  resource: DealResource,
  direction: DealDirection,
  amount: number,
  apply = true,
): { ok: true } | { ok: false; reason: string } {
  const n = neighbour(sim, neighbourId);
  if (!n) return { ok: false, reason: 'No such neighbour' };
  if (!DEAL_RESOURCES.includes(resource)) return { ok: false, reason: 'Nothing to trade there' };
  const cap = capacity(sim, n, resource, direction);
  const deals = sim.state.region.deals;
  const at = (remote: boolean) =>
    deals.findIndex(
      (d) =>
        !!d.remote === remote && d.neighbour === n.id && d.resource === resource && d.direction === direction,
    );
  // (A friend's own deal is theirs to change.)
  const i = at(false);
  if (!(amount > 0)) {
    // Theirs may be ended too: in the region it is back with the next news, and out of it nobody else can.
    const end = i >= 0 ? i : at(true);
    if (end >= 0 && apply) deals.splice(end, 1);
    return { ok: true };
  }
  // A town held by another (M39, scenarios) trades with nobody until it is freed.
  const holder = heldBy(sim, n.id);
  if (holder) return { ok: false, reason: `${n.name} is held by ${holder.name} and can’t trade` };
  if (fightingWith(sim, n.id))
    return { ok: false, reason: `The city is fighting ${n.name}: it trades again when the fighting stops` };
  // An embargo (M36) stops trade with that neighbour until a treaty resumes it.
  if (embargoed(sim, n.id)) return { ok: false, reason: `Trade with ${n.name} is under embargo` };
  // Sanctions (M38) stand in the way of new deals too, from either side.
  if (sanctionsBetween(sim, n.id))
    return { ok: false, reason: `Sanctions between the city and ${n.name} stand in the way` };
  if (cap <= 0)
    return {
      ok: false,
      reason: `${n.name} doesn't ${direction === 'buy' ? 'sell' : 'buy'} ${resource === 'garbage' ? 'garbage processing' : resource}`,
    };
  const amt = Math.min(Math.round(amount), cap);
  if (!apply) return { ok: true };
  if (i >= 0) deals[i]!.amount = amt;
  else
    deals.push({
      id: sim.state.region.nextDeal++,
      neighbour: n.id,
      resource,
      direction,
      amount: amt,
      delivered: 0,
      since: sim.state.tick,
    });
  return { ok: true };
}

/** For the region panel: each neighbour with what it offers now, the deals, and the season. */
export interface RegionSummary {
  neighbours: (Neighbour & {
    offers: Record<DealDirection, Record<DealResource, number>>;
  })[];
  /** (`stopped`: the city is fighting that neighbour, and nothing goes through.) */
  deals: (Deal & { stopped?: true })[];
  season: string;
  /** Commuters, shoppers and visitors at the last traffic round. */
  /** Null until the first assignment round (a city just founded or loaded). */
  flows: RegionFlows | null;
  /** Truckloads a day put on ships at the seaport (M23), for the ships on screen. */
  shipLoads: number;
  /** This city is to build the shared region's great work (M32): paid for, hosted here, not standing yet. */
  greatWork: boolean;
}

export function regionSummary(sim: Sim): RegionSummary {
  const r = sim.state.region;
  return {
    neighbours: r.neighbours.map((n) => {
      const offers = { buy: {}, sell: {} } as RegionSummary['neighbours'][number]['offers'];
      for (const dir of ['buy', 'sell'] as const)
        for (const res of DEAL_RESOURCES) offers[dir][res] = capacity(sim, n, res, dir);
      return { ...n, history: [...n.history], offers };
    }),
    deals: r.deals.map((d) => ({
      ...d,
      ...(fightingWith(sim, d.neighbour) ? { stopped: true as const } : {}),
    })),
    season: seasonAt(sim.state.weather, sim.state.tick),
    flows: sim.regionFlows,
    greatWork: !!r.project?.funded && r.project.host && !r.project.built,
    shipLoads: [...sim.state.civics.values()]
      .filter((c) => civicDef(c).seaport)
      .reduce((n, c) => n + (sim.railFreight.get(c.id) ?? 0), 0),
  };
}

/** One of the other cities in a shared region, as the region room passes it on (M32). */
export interface RegionCity {
  slot: number;
  name: string;
  mayor: string;
  color: number;
  population: number;
  kind: NeighbourKind;
  offers: Record<DealDirection, Record<DealResource, number>>;
  workers: number;
  jobs: number;
  shoppers: number;
  online: boolean;
  /** In a region at war (M36): the region's verdict on this city raiding it now. */
  raid?: RaidVerdict;
  /** In a region at war (M37): whether its map has a coast, its research tiers, its counter-intelligence. */
  coast?: true;
  tiers?: number[];
  counter?: number;
  /** What this city pays the one it reports to as its vassal each month (M39): the region passes it to its overlord. */
  dues?: number;
  /** In a region at war (M40): its race for the atom bomb, with the plume cut to what comes this way. */
  atom?: RegionAtom;
}

/**
 * A deal another city signed with this one, from this city's side. What it is for may be nothing just now: one
 * whose signer does the sending (`regionUpdateFor`) is for what it sent last hour.
 */
export interface RegionContract {
  slot: number;
  resource: DealResource;
  direction: DealDirection;
  amount: number;
}

export interface RegionUpdate {
  cities: RegionCity[];
  contracts: RegionContract[];
  project: Omit<RegionProjectState, 'mine'> | null;
  /** The region's war rules (M34); none from an older region: peace. */
  rules?: RegionWarRules;
  /**
   * The city's deals with a town end when a friend's city takes its place: every page says so
   * (`regionUpdateFor`). Without it they pass to the friend's city, as they once did and as the
   * cross-browser script's town, whose hashes are kept, still plays.
   */
  endDeals?: true;
  /**
   * The city has just been given a place of its own here: the friends it knows are from the region it
   * was in before (a region in its host's browser is a new one each time), and theirs were places there.
   */
  fresh?: true;
}

/**
 * The shared region's latest news (M32): the other cities take the neighbours' places (in the
 * order they joined; places nobody has taken keep their simulated towns), the deals they signed
 * with this city become its side of them, and the region project's progress. Returns the names of
 * the neighbours that went from their places while the city had deals with them.
 */
export function applyRegionUpdate(sim: Sim, u: RegionUpdate): string[] {
  const r = sim.state.region;
  const parted: string[] = [];
  // Whatever the city had with who stood at a place goes with them, their deals too: the next one there
  // agreed to none of it.
  const part = (n: Neighbour) => {
    if (u.endDeals) {
      if (r.deals.some((d) => d.neighbour === n.id && !d.remote)) parted.push(n.name);
      r.deals = r.deals.filter((d) => d.neighbour !== n.id);
    }
    forgetNeighbour(sim, n.id);
  };
  const old = u.fresh ? r.neighbours.filter((n) => n.player) : [];
  if (old.length) {
    // The city's last region: its friends give their places back to the towns that stood there.
    if (sim.state.war) leaveFriends(sim);
    const towns = initialRegion(sim.state.options.seed).neighbours;
    for (const n of old) {
      part(n);
      delete n.player;
      const town = towns.find((t) => t.id === n.id);
      if (town) Object.assign(n, town);
    }
    if (sim.state.war) markRivals(sim);
  }
  const here = new Set(u.cities.map((c) => c.slot));
  for (const c of [...u.cities].sort((a, b) => a.slot - b.slot)) {
    const known = r.neighbours.find((x) => x.player?.slot === c.slot);
    // (A region has four cities at most, so there's a place for each: one held by a city that isn't in
    // this region, from before `fresh` was said, is free too.)
    const n =
      known ?? r.neighbours.find((x) => !x.player) ?? r.neighbours.find((x) => !here.has(x.player!.slot));
    if (!n) continue;
    // A friend's city isn't a computer rival: its war stance is its own (M36).
    if (!known) part(n);
    delete n.rival;
    n.name = c.name;
    n.kind = c.kind;
    n.population = Math.max(0, Math.round(c.population));
    const atom = cleanRegionAtom(c.atom);
    n.player = {
      slot: c.slot,
      mayor: c.mayor,
      color: c.color,
      offers: { buy: { ...c.offers.buy }, sell: { ...c.offers.sell } },
      workers: Math.max(0, c.workers),
      jobs: Math.max(0, c.jobs),
      shoppers: Math.max(0, c.shoppers),
      online: c.online,
      ...(c.raid === 'open' ||
      c.raid === 'new' ||
      c.raid === 'neutral' ||
      c.raid === 'spent' ||
      c.raid === 'absent'
        ? { raid: c.raid }
        : {}),
      // War (M37): a coast to sail to, its tiers (a theft needs one further on) and its guard.
      ...(c.coast === true ? { coast: true } : {}),
      ...(cleanTiers(c.tiers) ? { tiers: [...c.tiers!] } : {}),
      ...(typeof c.counter === 'number' && Number.isInteger(c.counter) && c.counter >= 0 && c.counter <= 1000
        ? { counter: c.counter }
        : {}),
      // The atom bomb (M40): how far its race has got, what it has dropped, what its air sends this way.
      ...(atom ? { atom } : {}),
      // Vassalage (M39): what this friend says it pays the city, within what its people could pay.
      ...(typeof c.dues === 'number' && c.dues > 0 && Number.isFinite(c.dues)
        ? {
            dues: Math.min(
              Math.round(c.dues),
              Math.round(n.population * DIPLOMACY.neighbourTaxPerResident * DIPLOMACY.vassal.taxShare * 3),
            ),
          }
        : {}),
    };
  }
  // The other cities' deals with this one: replaced as a whole with each update.
  const keep = r.deals.filter((d) => !d.remote);
  for (const k of u.contracts) {
    const n = r.neighbours.find((x) => x.player?.slot === k.slot);
    if (!n || !(k.amount >= 0)) continue;
    const was = r.deals.find(
      (d) => d.remote && d.neighbour === n.id && d.resource === k.resource && d.direction === k.direction,
    );
    keep.push({
      id: was?.id ?? r.nextDeal++,
      neighbour: n.id,
      resource: k.resource,
      direction: k.direction,
      amount: Math.round(k.amount),
      delivered: was?.delivered ?? 0,
      since: was?.since ?? sim.state.tick,
      remote: true,
    });
  }
  r.deals = keep;
  r.project = u.project ? { ...u.project, mine: u.fresh ? 0 : (r.project?.mine ?? 0) } : null;
  // War (M34): the region's host turns it on, and the city raises forces. Turned off again, the
  // city keeps what it built and trained, but can't fight (later milestones say what that means).
  const rules = u.rules ? cleanWarRules(u.rules) : null;
  if (rules?.war) {
    r.rules = rules;
    startWar(sim);
  } else delete r.rules;
  return parted;
}

/** What went through a deal between two cities of a shared region last hour, as the one that says so saw it. */
export interface DealWent {
  /** The other city's place. */
  slot: number;
  resource: DealResource;
  direction: DealDirection;
  amount: number;
  /** The city that says so signed it. */
  own?: true;
}

/** What this city offers the others in a shared region (M32): its spare and its needs, its people. */
export interface RegionReport {
  population: number;
  kind: NeighbourKind;
  /**
   * What it could sell, and what it needs, before its deals with the other cities: what is left for each
   * of them is worked out from this and `went` (`offersTo`).
   */
  offers: Record<DealDirection, Record<DealResource, number>>;
  workers: number;
  jobs: number;
  shoppers: number;
  /** Its own deals with the other cities (the region room passes each on as the other side's). */
  deals: { slot: number; resource: DealResource; direction: DealDirection; amount: number }[];
  /** What went through its deals with the others last hour, theirs too; none for one not an hour old. */
  went?: DealWent[];
  /** The region project's building stands in this city. */
  projectBuilt: boolean;
  /** War (M36): why friends can't raid it, if they can't. */
  shield?: Shield;
  /**
   * War (M37), in a city at war only: its research tiers per branch (six, `BRANCHES` order), its
   * counter-intelligence (‰, without the war term: the region rolls friends' spies against it),
   * whether its map has a sea entry a force can come from, and its war clock (hours: the region
   * starts the city's fair clock from it).
   */
  tiers?: number[];
  counter?: number;
  coast?: true;
  clock?: number;
  /**
   * War (M39), a city that is a friend's vassal: what it pays that friend a month (a fifth of its
   * taxes) and who it pays, so the region can tell the overlord's city what its income is.
   */
  dues?: { slot: number; amount: number };
  /**
   * The race for the atom bomb (M40, call 16), in a city at war with something of it to say: the
   * stage, the fuel, the bomb fired, the bombs landed here or anywhere and stopped, and the plume
   * (`AtomReport`, built by `atomReportField`). The room diffs it into notices, history lines, the
   * permanent record and the winter's reach, and passes it to the others.
   */
  atom?: AtomReport;
  /**
   * A quick match's city (M43): its figures for the match's score (`MatchFigures`) and the tick it
   * has reached (the room counts a report only within the match's clock). The page adds the city's
   * state hash to its last report (`hash`).
   */
  match?: MatchReport;
}

export interface MatchReport {
  tick: number;
  treasury: number;
  assets: number;
  approval: number;
  /**
   * Added by the page, never the sim: the match's round the city was founded for, the tick it first
   * had Race's target population, `final` on the report it sends as the match ends, with its state hash.
   */
  round?: number;
  reached?: number;
  final?: true;
  hash?: string;
}

/** A match city's figures (M43): money, what its civic buildings are worth less its loans, approval. */
export function matchReport(sim: Sim): MatchReport {
  const s = sim.state;
  let worth = 0;
  for (const c of s.civics.values()) worth += c.cost * 0.5;
  let owed = 0;
  for (const l of s.economy.loans) owed += l.balance;
  return {
    tick: s.tick,
    treasury: Math.round(s.treasury),
    assets: Math.round(worth - owed),
    approval: Math.round(s.totals.approval * 100),
  };
}

/** Edge cells' deep water, as battles look for a sea entry, per sim and its earthworks (M37). */
const coastCache = new WeakMap<Sim, { edits: number; coast: boolean }>();

/**
 * Does the city's map have a sea entry a force can come from (M37): deep water in an edge cell of
 * the battles' terrain grid, as `battleLayout` finds one. Worked out again only after earthworks.
 */
export function mapHasCoast(sim: Sim): boolean {
  const hit = coastCache.get(sim);
  if (hit && hit.edits === sim.terrainEdits) return hit.coast;
  const c = BATTLE.cell;
  const n = Math.ceil(MAP_SIZE / c);
  const deep = (i: number, j: number) => sim.terrain.heightAt((i + 0.5) * c, (j + 0.5) * c) < BERTH_DEPTH / 2;
  let coast = false;
  for (let k = 0; k < n && !coast; k++) coast = deep(k, 0) || deep(k, n - 1) || deep(0, k) || deep(n - 1, k);
  coastCache.set(sim, { edits: sim.terrainEdits, coast });
  return coast;
}

export function regionReport(sim: Sim): RegionReport {
  const s = sim.state;
  const t = s.totals;
  // Its own plants' and pumps', less its own use: nothing bought in is sold on, and what its friends take
  // or send doesn't change what it has to sell or what it needs.
  const use = weatherUse(s.weather, s.tick);
  const own = (k: 'power' | 'water') => Math.round(cityMakes(sim, k)) - Math.round(cityUse(sim, k, use));
  const towns = (k: 'power' | 'water', dir: DealDirection) =>
    s.region.deals
      .filter((d) => d.resource === k && d.direction === dir && !neighbour(sim, d.neighbour)?.player)
      .reduce((n, d) => n + asked(sim, d), 0);
  const share = projectPower(sim);
  // (A deal's first hour isn't over: nothing can be said of it yet.)
  const running = s.region.deals.filter(
    (d) => neighbour(sim, d.neighbour)?.player && s.tick - d.since >= TICKS_PER_HOUR,
  );
  const spare = (k: 'power' | 'water') => {
    const left = Math.max(0, Math.floor((own(k) - towns(k, 'sell')) * 0.8));
    const sales = running.filter((d) => d.resource === k && d.direction === 'sell');
    // Sent less than was agreed, it has no more for anybody, whatever its plants make elsewhere in the city.
    return sales.some((d) => d.delivered < asked(sim, d))
      ? Math.min(
          left,
          sales.reduce((n, d) => n + d.delivered, 0),
        )
      : left;
  };
  const short = (k: 'power' | 'water') =>
    Math.max(0, -own(k) - towns(k, 'buy') - (k === 'power' ? share : 0));
  const went = running.map((d): DealWent => ({
    slot: neighbour(sim, d.neighbour)!.player!.slot,
    resource: d.resource,
    direction: d.direction,
    amount: d.delivered,
    ...(d.remote ? {} : { own: true }),
  }));
  let process = 0;
  for (const c of s.civics.values()) {
    const g = civicDef(c).garbage;
    if (g?.process && civicOnline(c)) process += g.process;
  }
  const kinds: [NeighbourKind, number][] = [
    ['industrial', t.iJobs],
    ['suburb', t.population * 0.5],
    ['resort', s.tourism.visitors * 2],
  ];
  kinds.sort((a, b) => b[1] - a[1]);
  return {
    population: t.population,
    kind: kinds[0]![0],
    offers: {
      sell: { power: spare('power'), water: spare('water'), garbage: Math.floor(process * 0.3) },
      buy: { power: short('power'), water: short('water'), garbage: 0 },
    },
    workers: Math.round(t.unemployed * REGION.outShare),
    jobs: Math.max(0, t.jobs - t.jobsFilled),
    shoppers: Math.round(t.population * 0.01),
    deals: s.region.deals
      .filter((d) => !d.remote)
      .flatMap((d) => {
        const n = s.region.neighbours.find((x) => x.id === d.neighbour);
        return n?.player
          ? [{ slot: n.player.slot, resource: d.resource, direction: d.direction, amount: d.amount }]
          : [];
      }),
    ...(went.length ? { went } : {}),
    projectBuilt: [...s.civics.values()].some((c) => civicDef(c).regionProject),
    // War (M36): friends may not raid a neutral city, nor one under the newcomer bar (the region
    // room holds them to it).
    ...(s.war
      ? s.war.diplomacy?.neutral
        ? { shield: 'neutral' as const }
        : !raidThreat(sim).open && !s.war.unshielded
          ? { shield: 'new' as const }
          : {}
      : {}),
    // War (M37): research, counter-intelligence, a coast and the war clock, for the region's room.
    ...(s.war
      ? {
          tiers: BRANCH_IDS.map((b) => tierCounts(sim)[b]),
          counter: counterIntel(sim),
          ...(mapHasCoast(sim) ? { coast: true as const } : {}),
          clock: s.war.clock,
        }
      : {}),
    // The atom bomb (M40): the race, the bombs that have landed, and the air that has crossed a border.
    ...(() => {
      const atom = atomReportField(sim);
      return atom ? { atom } : {};
    })(),
    // A quick match (M43): the figures it is scored on.
    ...(s.options.match ? { match: matchReport(sim) } : {}),
    // War (M39): a friend's vassal says what it pays its overlord (not while it rises against it).
    ...(() => {
      const d = s.war?.diplomacy;
      const over = d?.vassal && s.region.neighbours.find((n) => n.id === d.vassal!.overlord);
      if (!over?.player || d!.wars.some((w) => w.with === over.id)) return {};
      const amount = Math.round(monthlyTaxes(sim) * DIPLOMACY.vassal.taxShare);
      return amount > 0 ? { dues: { slot: over.player.slot, amount } } : {};
    })(),
  };
}

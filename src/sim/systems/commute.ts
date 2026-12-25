import { POLICY_EFFECTS } from '../../data/policies';
import { COMMUTE, DEMAND, DISTRICT, RAIL, TRAFFIC } from '../../data/balance';
import { districtAt } from './districts';
import { CIVIC } from '../../data/civic';
import { ROAD_TYPES } from '../../data/roads';
import { ZONE_C, ZONE_I, ZONE_R } from '../../data/zones';
import type { Sim } from '../sim';
import { BState, accessOf, type Building } from '../world/buildings';
import { civicOnline } from '../world/civic';
import { Dijkstra, type Leg, type RoadGraph } from './graph';
import {
  FlowAccumulator,
  TripReservoir,
  applyVolumes,
  congestedEdgeCosts,
  legsThroughTree,
  shownRoute,
  type TripSample,
} from './traffic';
import { busShare, busTime, busTraffic, stopsNearNodes } from './transit';
import { Crossings, type Trip, type Via } from './crossings';
import { matchDayNow } from './projects';
import { festivalCrowd } from './festivals';
import { railTerminals } from './rail';
import { regionRound } from './regionFlows';
import { scenarioShipped } from './scenario';
import { militaryStaffing, type MilitaryStaff } from './war';
import { REGION } from '../../data/region';
import { radiationWork } from './fallout';

/** Where a building joins the graph: nearest end node and the travel seconds to it. */
export interface Attachment {
  node: number; // graph index
  offset: number; // seconds
}

export function attachmentOf(sim: Sim, g: RoadGraph, b: Building): Attachment | null {
  const acc = accessOf(sim, b);
  if (!acc) return null;
  const seg = sim.state.net.segments.get(acc.seg);
  if (!seg) return null;
  const len = sim.net.curve(seg.id).length;
  const speed = ROAD_TYPES[seg.type].speed / 3.6;
  const toA = acc.s;
  const toB = len - acc.s;
  const nodeId = toA <= toB ? seg.a : seg.b;
  const idx = g.index.get(nodeId);
  if (idx === undefined) return null;
  return { node: idx, offset: Math.min(toA, toB) / speed + COMMUTE.accessSeconds };
}

const dijkstra = new Dijkstra();

export interface Slot {
  b: Building;
  att: Attachment;
  open: number;
}

export interface Origin {
  list: { b: Building; att: Attachment; workers: number; shoppers: number }[];
  workers: number;
  shoppers: number;
}

/** What a round works out for a home and for a business: all of it is cleared as one begins. */
export type RoundFigures = Pick<
  Building,
  'pop' | 'seekers' | 'employed' | 'commute' | 'shop' | 'toRegion' | 'fromRegion'
>;

/**
 * Nearest-first matching of workers to jobs and shoppers to shops over the road graph, and the
 * resulting traffic: from each origin (a junction homes attach to, in turn), a Dijkstra over
 * rush-hour travel times fills open slots in order of time, and the trips are pushed back along the
 * search tree onto the roads. Freight then runs from industry to shops and to or from the highway.
 * Origins take turns going first each round.
 *
 * A round can run a slice of origins at a time (`step`), so a big city spreads it over a few ticks;
 * `finish` completes it and applies the traffic. The results are the same however it is sliced.
 */
export class MatchRound {
  private readonly g: RoadGraph;
  private readonly costs: Float64Array;
  /** The boats of a city with roads only a ferry joins (City Life): `g` and `costs` have the crossings in. */
  private readonly boats: Crossings | null;
  private readonly flows: FlowAccumulator;
  private readonly trips: TripReservoir;
  private readonly jobsAt = new Map<number, Slot[]>();
  private readonly shopsAt = new Map<number, Slot[]>();
  private readonly origins = new Map<number, Origin>();
  /** What each home and business had when the round began, before it was cleared (`Sim.figures`). */
  readonly before = new Map<number, RoundFigures>();
  private readonly order: number[];
  private readonly startAt: number;
  private readonly customers = new Map<number, number>();
  private readonly lines: ReturnType<Sim['lines']>;
  private readonly near: ReturnType<typeof stopsNearNodes>;
  private readonly riders: Float64Array;
  /** Riders boarding or leaving at each stop of each line this round (M20). */
  private readonly stopUse: Float64Array[];
  private readonly loadOf: number[];
  /** Free buses in force somewhere (M21: across the city or in some districts). */
  private readonly freeAnywhere: boolean;
  private readonly car = TRAFFIC.carShare / TRAFFIC.occupancy;
  private openJobs = 0;
  private openShops = 0;
  /** Origins matched so far. */
  private k = 0;
  /** Workers the military took this round, by home (M34; empty in a peaceful city). */
  private readonly military: MilitaryStaff;

  constructor(private readonly sim: Sim) {
    const s = sim.state;
    const roads = sim.graph();
    const driving = congestedEdgeCosts(sim, roads, 1);
    // Buses: stops near each junction, riders per line this round.
    this.lines = sim.linesForRound(driving);
    this.boats = Crossings.of(sim, roads, driving, this.lines);
    const g = (this.g = this.boats?.g ?? roads);
    this.costs = this.boats?.costs ?? driving;
    this.flows = new FlowAccumulator(g);
    this.trips = new TripReservoir(sim);
    for (const b of s.buildings.values()) {
      if (b.state !== BState.Active) continue;
      const att = attachmentOf(sim, g, b);
      if (b.pop > 0) {
        const { pop, seekers, employed, commute, shop, toRegion, fromRegion } = b;
        this.before.set(b.id, { pop, seekers, employed, commute, shop, toRegion, fromRegion });
      }
      if (b.zone === ZONE_R) {
        b.employed = 0;
        b.commute = 0;
        b.shop = 0;
        b.toRegion = 0;
        const workers = Math.round(b.pop * DEMAND.workforceShare);
        b.seekers = workers;
        if (!att || b.pop <= 0) continue;
        const shoppers = b.pop;
        let o = this.origins.get(att.node);
        if (!o) this.origins.set(att.node, (o = { list: [], workers: 0, shoppers: 0 }));
        o.list.push({ b, att, workers, shoppers });
        o.workers += workers;
        o.shoppers += shoppers;
      } else if (b.zone === ZONE_C || b.zone === ZONE_I) {
        b.pop = 0;
        b.fromRegion = 0;
        if (b.zone === ZONE_C) b.shop = 0;
        if (!att || b.closed) continue;
        const list = this.jobsAt.get(att.node) ?? [];
        list.push({ b, att, open: b.cap });
        this.openJobs += b.cap;
        this.jobsAt.set(att.node, list);
        if (b.zone === ZONE_C) {
          const sl = this.shopsAt.get(att.node) ?? [];
          sl.push({ b, att, open: b.cap * COMMUTE.customersPerJob });
          this.openShops += b.cap * COMMUTE.customersPerJob;
          this.shopsAt.set(att.node, sl);
        }
      }
    }
    this.order = [...this.origins.keys()].sort((a, b) => a - b);
    // The military's posts (M34) go first, to the workers nearest each base.
    this.military = militaryStaffing(sim, {
      g,
      // (A base is manned from its own side of the water.)
      costs: this.boats?.dry ?? driving,
      flows: this.flows,
      origins: this.origins,
      car: this.car,
    });
    this.near = this.lines.length ? stopsNearNodes(sim, this.lines) : new Map();
    this.riders = new Float64Array(this.lines.length);
    this.stopUse = this.lines.map((l) => new Float64Array(l.stops.length));
    this.loadOf = this.lines.map((l) => s.transit.load.get(l.depot) ?? 1);
    // Free buses: no fare makes the bus feel quicker in the choice between bus and car.
    this.freeAnywhere = sim.policyAnywhere('freeTransit');
    this.startAt = this.order.length ? s.cursors.matchRound % this.order.length : 0;
    if (this.order.length) s.cursors.matchRound++;
  }

  get size(): number {
    return this.order.length;
  }

  get done(): boolean {
    return this.k >= this.order.length;
  }

  /** Match up to `n` more origins. */
  step(n: number): void {
    for (; n > 0 && this.k < this.order.length; n--, this.k++)
      this.matchOrigin(this.order[(this.startAt + this.k) % this.order.length]!);
  }

  private matchOrigin(node: number): void {
    const { sim, g, lines, near, flows, trips, car, customers, boats } = this;
    // Buildings gone since the round began (a fire or disaster between slices) drop out.
    const live = (b: Building) => b.state === BState.Active && sim.state.buildings.get(b.id) === b;
    const all = this.origins.get(node)!;
    const o = all.list.every((e) => live(e.b))
      ? all
      : {
          list: all.list.filter((e) => live(e.b)),
          workers: all.list.reduce((n, e) => n + (live(e.b) ? e.workers : 0), 0),
          shoppers: all.list.reduce((n, e) => n + (live(e.b) ? e.shoppers : 0), 0),
        };
    if (!o.list.length) return;
    // Free buses where people live (the city, or their district: M21) make the bus feel quicker.
    // (Their junction may have gone since the round began, with the last street at it.)
    const at = sim.state.net.nodes.get(g.ids[node]!);
    const freeRide =
      at && this.freeAnywhere && sim.policyAt('freeTransit', at.x, at.z)
        ? POLICY_EFFECTS.freeTransitSeconds
        : 0;
    // Workers the military took (M34) aren't looking.
    const mil = this.military.taken;
    const enlisted = (e: Origin['list'][number]) => mil.get(e.b.id) ?? 0;
    let workersLeft = mil.size ? o.workers - o.list.reduce((n, e) => n + enlisted(e), 0) : o.workers;
    let shoppersLeft = o.shoppers;
    let employed = 0;
    let commuteSum = 0;
    let shopped = 0;
    const baseOffset = o.list.reduce((sum, e) => sum + e.att.offset, 0) / o.list.length;
    // With one-way roads (M19) the way home can differ from the way there: half of each trip's
    // load goes out along this tree and half comes back along a reverse search, below.
    const back = g.hasOneWay ? new Map<number, number>() : null;
    const load = (u: number, n: number) => {
      if (!back) return flows.addLoad(u, n);
      flows.addLoad(u, n / 2);
      back.set(u, (back.get(u) ?? 0) + n / 2);
    };
    let pick = 0;
    const home = () => o.list[pick++ % o.list.length]!.b;
    // Over the water (City Life): on foot to the pier and from it, or by bus, or by car where it is far.
    const rides = { near, loads: this.loadOf, bonus: freeRide };
    let onFoot = 0;
    /** `n` trips over the water to `b`, which is reached at `u`. */
    const crossing = (way: { via: Via; trip: Trip }, n: number, b: Building, purpose: 'work' | 'shop') => {
      boats!.carry(way.via, n, this.stopUse);
      const { legs } = way.trip;
      legs.forEach((leg, i) => {
        if (leg.bus) {
          this.riders[leg.bus.line]! += n * leg.ride;
          this.stopUse[leg.bus.line]![leg.bus.a]! += n * leg.ride;
          this.stopUse[leg.bus.line]![leg.bus.b]! += n * leg.ride;
        }
        const cars = n * car * leg.drive;
        if (!i) onFoot += n * (1 - leg.drive);
        if (!leg.drive && !leg.ride)
          trips.offer(n * car, () => {
            const t = crossTrip(sim, g, boats!, way.via, legs, i, home(), b, purpose);
            return t && { ...t, foot: true };
          });
        if (cars <= 0) return;
        load(leg.to, cars);
        if (i === legs.length - 1) flows.addSegment(accessOf(sim, b)?.seg ?? -1, cars);
        trips.offer(cars, () => crossTrip(sim, g, boats!, way.via, legs, i, home(), b, purpose));
      });
    };
    dijkstra.run(
      g,
      [{ node, cost: baseOffset }],
      COMMUTE.maxCommute,
      (u, cost) => {
        const via = boats?.visit(dijkstra, u, cost) ?? null;
        const jobs = this.jobsAt.get(u);
        const way =
          via && (jobs || this.shopsAt.has(u)) ? { via, trip: boats!.trip(node, via, u, rides) } : null;
        if (jobs && workersLeft > 0) {
          for (const j of jobs) {
            if (j.open <= 0 || workersLeft <= 0 || !live(j.b)) continue;
            const t = (way ? way.trip.seconds : cost) + j.att.offset;
            if (t > COMMUTE.maxCommute) continue;
            const seats = way ? Math.floor(boats!.seats(way.via) / TRAFFIC.tripsPerWorker) : Infinity;
            const take = Math.min(j.open, workersLeft, seats);
            if (take <= 0) continue;
            j.open -= take;
            this.openJobs -= take;
            j.b.pop += take;
            workersLeft -= take;
            employed += take;
            if (way) {
              commuteSum += take * t;
              crossing(way, take * TRAFFIC.tripsPerWorker, j.b, 'work');
              continue;
            }
            const bus = lines.length ? busTime(lines, near, node, u) : null;
            const share = bus && bus.line >= 0 ? busShare(t, bus.t - freeRide, this.loadOf[bus.line]!) : 0;
            commuteSum += take * (share > 0 ? share * bus!.t + (1 - share) * t : t);
            if (share > 0) {
              const r = take * share * TRAFFIC.tripsPerWorker;
              this.riders[bus!.line] += r;
              this.stopUse[bus!.line]![bus!.a] += r;
              this.stopUse[bus!.line]![bus!.b] += r;
            }
            const n = take * TRAFFIC.tripsPerWorker * car * (1 - share);
            load(u, n);
            flows.addSegment(accessOf(sim, j.b)?.seg ?? -1, n);
            trips.offer(n, () => trip(sim, g, home(), j.b, u, 'work'));
          }
        }
        const shops = this.shopsAt.get(u);
        if (shops && shoppersLeft > 0 && (way ? way.trip.seconds : cost) <= COMMUTE.maxShopTrip) {
          for (const sh of shops) {
            if (sh.open <= 0 || shoppersLeft <= 0 || !live(sh.b)) continue;
            const seats = way ? Math.floor(boats!.seats(way.via) / TRAFFIC.shopTripsPerResident) : Infinity;
            const take = Math.min(sh.open, shoppersLeft, seats);
            if (take <= 0) continue;
            sh.open -= take;
            this.openShops -= take;
            shoppersLeft -= take;
            shopped += take;
            customers.set(sh.b.id, (customers.get(sh.b.id) ?? 0) + take);
            if (way) {
              crossing(way, take * TRAFFIC.shopTripsPerResident, sh.b, 'shop');
              continue;
            }
            const n = take * TRAFFIC.shopTripsPerResident * car;
            load(u, n);
            flows.addSegment(accessOf(sim, sh.b)?.seg ?? -1, n);
            trips.offer(n, () => trip(sim, g, home(), sh.b, u, 'shop'));
          }
        }
        // Search on only while something is left to find: once every job (or every shop slot
        // within a shopping trip) in the city is taken, farther nodes can't add anything.
        return (
          (workersLeft > 0 && this.openJobs > 0) ||
          (shoppersLeft > 0 && this.openShops > 0 && cost <= COMMUTE.maxShopTrip)
        );
      },
      this.costs,
      true,
    );
    flows.accumulate(dijkstra);
    if (back?.size) {
      for (const [u, l] of back) flows.addLoad(u, l);
      let left = back.size;
      const reached = new Set<number>();
      dijkstra.runReverse(
        g,
        [{ node, cost: 0 }],
        Infinity,
        (u) => {
          if (back.has(u)) {
            reached.add(u);
            left--;
          }
          return left > 0;
        },
        // (Home by the boats they came by, full now or not.)
        boats?.open ?? this.costs,
        true,
      );
      flows.accumulateReverse(dijkstra);
      // A job with no way home (a one-way dead end) keeps no phantom load for the next origin.
      for (const u of back.keys()) if (!reached.has(u)) flows.clearLoad(u);
    }
    // Share results among the origin's buildings (largest remainder, deterministic).
    const avgCommute = employed > 0 ? commuteSum / employed : 0;
    distribute(
      o.list,
      employed,
      (e) => e.workers - enlisted(e),
      (e, v) => (e.b.employed = v + enlisted(e)),
    );
    const shopShare = o.shoppers > 0 ? shopped / o.shoppers : 0;
    // (Those who walk to the ferry put no car on their street.)
    const out = onFoot
      ? 1 - onFoot / (employed * TRAFFIC.tripsPerWorker + shopped * TRAFFIC.shopTripsPerResident)
      : 1;
    for (const e of o.list) {
      const m = enlisted(e);
      e.b.commute =
        e.b.employed <= 0
          ? 0
          : m > 0
            ? (avgCommute * (e.b.employed - m) + this.military.seconds.get(e.b.id)!) / e.b.employed
            : avgCommute;
      e.b.shop = shopShare;
      // Trips on the home's own street.
      const acc = accessOf(sim, e.b);
      if (acc)
        flows.addSegment(
          acc.seg,
          (e.b.employed * TRAFFIC.tripsPerWorker + e.shoppers * shopShare * TRAFFIC.shopTripsPerResident) *
            car *
            out,
        );
    }
  }

  /** Match whatever is left, then settle shops, freight, buses and the traffic volumes. */
  finish(): void {
    const { sim, flows, lines } = this;
    const s = sim.state;
    this.step(Infinity);
    // The region (M23): neighbours' commuters and shoppers take what's left, the city's unemployed
    // take jobs out of town, and visitors travel from where they arrive.
    sim.regionFlows = regionRound(sim, {
      g: this.g,
      costs: this.costs,
      flows,
      trips: this.trips,
      jobsAt: this.jobsAt,
      shopsAt: this.shopsAt,
      customers: this.customers,
      origins: this.origins,
      car: this.car,
      boats: this.boats,
      stopUse: this.stopUse,
    });
    if (this.order.length || sim.regionFlows.shoppersIn > 0)
      for (const list of this.shopsAt.values()) {
        for (const sh of list) {
          const capacity = sh.b.cap * COMMUTE.customersPerJob;
          sh.b.shop = capacity > 0 ? (this.customers.get(sh.b.id) ?? 0) / capacity : 0;
        }
      }
    const { boats } = this;
    const lorries = truckCosts(sim, this.g, boats?.open ?? this.costs);
    runFreight(sim, this.g, lorries, flows, this.trips, this.jobsAt, boats, this.stopUse);
    scenarioShipped(sim);
    // Buses add a little traffic along their loops; full buses turn riders away next round.
    busTraffic(lines, (seg, pcu) => flows.addSegment(seg, pcu));
    s.transit.riders = new Map();
    s.transit.load = new Map();
    if (boats)
      s.transit.crossing = new Map(
        lines.flatMap((line, i) => {
          const use: [number, number] = [Math.round(boats.crossed[i]!), Math.round(boats.loaded[i]!)];
          return line.mode === 'ferry' && use[0] + use[1] > 0 ? [[line.depot, use]] : [];
        }),
      );
    else delete s.transit.crossing;
    sim.stopUse = new Map();
    lines.forEach((line, i) => {
      line.stops.forEach((id, k) =>
        sim.stopUse.set(id, (sim.stopUse.get(id) ?? 0) + Math.round(this.stopUse[i]![k]!)),
      );
      // Those with no other way over (City Life) have their seats first.
      const crossed = boats?.crossed[i] ?? 0;
      const r = Math.round(this.riders[i]! + crossed);
      s.transit.riders.set(line.depot, r);
      const load = this.loadOf[i]!;
      const demand = ((this.riders[i]! / Math.max(0.05, load)) * TRAFFIC.peakShare) / 2;
      const seats = crossed
        ? Math.max(0, line.capacityPerHour - (crossed * TRAFFIC.peakShare) / 2)
        : line.capacityPerHour;
      const target = demand > 0 ? Math.min(1, seats / demand) : 1;
      s.transit.load.set(line.depot, Math.round((load + 0.5 * (target - load)) * 1000) / 1000);
    });
    applyVolumes(sim, flows.next);
    sim.tripSamples = this.trips.samples;
    sim.tripHomes = [];
    for (const id of new Set(sim.tripSamples.map((t) => t.from))) {
      const b = sim.state.buildings.get(id);
      if (b?.zone !== ZONE_R || b.pop < 1) continue;
      const { born, pop, seekers: workers, employed, toRegion = 0 } = b;
      sim.tripHomes.push({ id, born, pop, workers, employed, toRegion });
    }
    sim.trafficChanged();
  }
}

/**
 * Trucks' edge costs (M21): a road in a district with a heavy-traffic ban counts DISTRICT.truckBan
 * times its time, so trucks go round where there's another way and still get in where there isn't.
 */
export function truckCosts(sim: Sim, g: RoadGraph, costs: Float64Array): Float64Array {
  const banned = sim.districtPolicies().get('heavyTrafficBan');
  if (!banned?.size) return costs;
  const cells = sim.state.districtCells;
  const out = costs.slice();
  const inside = new Map<number, boolean>();
  for (let k = 0; k < g.seg.length; k++) {
    const sid = g.seg[k]!;
    if (sid < 0) continue; // a ferry crossing (City Life)
    let b = inside.get(sid);
    if (b === undefined) {
      b = false;
      // (A road taken up, split or upgraded while the round was under way is in its graph still, and nowhere else.)
      if (sim.state.net.segments.has(sid)) {
        const c = sim.net.curve(sid);
        const p = c.pointAt(c.length / 2);
        b = banned.has(districtAt(cells, p.x, p.z));
      }
      inside.set(sid, b);
    }
    if (b) out[k] = costs[k]! * DISTRICT.truckBan;
  }
  return out;
}

/**
 * Freight: industry ships to the nearest shops that need goods; what's left is exported via the
 * highway, and shops that still need goods import them from the highway. Trucks count extra.
 */
function runFreight(
  sim: Sim,
  g: RoadGraph,
  costs: Float64Array,
  flows: FlowAccumulator,
  trips: TripReservoir,
  jobsAt: Map<number, Slot[]>,
  /** The boats (City Life), and the use made of each stop. Goods cross in vans, as many as there is deck for. */
  boats: Crossings | null,
  stopUse: Float64Array[],
): void {
  const pcu = TRAFFIC.truckPcu;
  /** Vans on the road at both ends of a crossing: to each pier on the way, and on to `u`. */
  const vans = (via: Via | null, u: number, n: number) => {
    flows.addLoad(u, n);
    for (let v = via; v; v = v.before) flows.addLoad(v.from, n);
  };
  const need = new Map<number, { b: Building; att: Attachment; open: number }[]>();
  const makers: { node: number; b: Building; out: number }[] = [];
  for (const [node, list] of [...jobsAt].sort((a, b) => a[0] - b[0])) {
    for (const j of list) {
      if (j.b.zone === ZONE_C) {
        const open = j.b.pop * TRAFFIC.freightPerCommercialJob * radiationWork(sim, j.b);
        if (open > 0) {
          const l = need.get(node) ?? [];
          l.push({ b: j.b, att: j.att, open });
          need.set(node, l);
        }
      } else if (j.b.zone === ZONE_I && j.b.pop > 0) {
        // (Heavy industry with only a ferry to send its goods by sends none: City Life.)
        if (boats && !sim.isBuildingConnected(j.b)) continue;
        makers.push({
          node,
          b: j.b,
          out: j.b.pop * TRAFFIC.freightPerIndustrialJob * radiationWork(sim, j.b),
        });
      }
    }
  }
  const exports = new Map<number, { amount: number; b: Building }>();
  const byNode = new Map<number, { b: Building; out: number }[]>();
  for (const m of makers) {
    const l = byNode.get(m.node) ?? [];
    l.push(m);
    byNode.set(m.node, l);
  }
  for (const [node, list] of [...byNode].sort((a, b) => a[0] - b[0])) {
    let left = list.reduce((sum, m) => sum + m.out, 0);
    const from = list[0]!.b;
    dijkstra.run(
      g,
      [{ node, cost: 0 }],
      COMMUTE.maxCommute,
      (u, cost) => {
        const via = boats?.visit(dijkstra, u, cost) ?? null;
        for (const c of need.get(u) ?? []) {
          if (c.open <= 0 || left <= 0) continue;
          const take = Math.min(c.open, left, via ? boats!.deck(via) : Infinity);
          if (take <= 0) continue;
          if (via) boats!.ship(via, take);
          c.open -= take;
          left -= take;
          vans(via, u, take * pcu);
          trips.offer(take * pcu, () => {
            if (!via) return trip(sim, g, from, c.b, u, 'freight');
            // (Seen on its way from the pier it lands at.)
            const legs = legsThroughTree(sim, g, dijkstra, boats!.pierAt(via, 1), u, accessOf(sim, c.b));
            return legs.length
              ? { from: from.id, to: c.b.id, purpose: 'freight', legs, weight: 1, ferry: 'off' }
              : null;
          });
        }
        return left > 0;
      },
      costs,
      true,
    );
    flows.accumulate(dijkstra);
    for (const m of list) flows.addSegment(accessOf(sim, m.b)?.seg ?? -1, m.out * pcu);
    if (left > 0) exports.set(node, { amount: left, b: from });
  }
  // Exports and imports use one tree grown from the highway connection.
  const hw = sim.state.highway;
  const hwNode = g.index.get(hw.connect);
  if (hwNode === undefined) return;
  let external = 0;
  const loads: {
    node: number;
    amount: number;
    id: number;
    acc: { seg: number; s: number } | null;
    purpose: 'export' | 'import' | 'event';
    /** Cars rather than trucks (the match-day crowd). */
    cars?: boolean;
  }[] = [];
  const load = (node: number, amount: number, b: Building, purpose: 'export' | 'import') =>
    loads.push({ node, amount, id: b.id, acc: accessOf(sim, b), purpose });
  for (const [node, e] of exports) load(node, e.amount, e.b, 'export');
  for (const [node, list] of need) for (const c of list) if (c.open > 0) load(node, c.open, c.b, 'import');
  // A match day (M17), a festival (City Life): the crowd drives in from the highway to it.
  for (const crowd of [matchDayNow(sim), festivalCrowd(sim)]) {
    const acc = crowd?.civic.access;
    const seg = acc && sim.state.net.segments.get(acc.seg);
    if (!crowd || !acc || !seg) continue;
    const len = sim.net.curve(seg.id).length;
    const node = g.index.get(acc.s <= len / 2 ? seg.a : seg.b);
    if (node !== undefined)
      loads.push({ node, amount: crowd.trips, id: crowd.civic.id, acc, purpose: 'event', cars: true });
  }
  sim.railFreight = new Map();
  // (Lorries for a port or a goods station stay on their own side of the water.)
  railFreight(
    sim,
    g,
    boats ? costs.map((c, k) => (g.seg[k]! < 0 ? Infinity : c)) : costs,
    flows,
    trips,
    loads,
    hwNode,
  );
  if (!loads.length) return;
  const reach = new Set<number>();
  dijkstra.run(
    g,
    [{ node: hwNode, cost: 0 }],
    Infinity,
    (u, cost) => {
      boats?.visit(dijkstra, u, cost);
      reach.add(u);
      return true;
    },
    costs,
    true,
  );
  let crowd = 0;
  // With one-way roads (M19) exports leave by their own route to the highway (below).
  const outbound = g.hasOneWay
    ? loads.filter((l) => l.purpose === 'export' && !(reach.has(l.node) && boats?.on(l.node)))
    : [];
  for (const l of loads) {
    if (!reach.has(l.node) || outbound.includes(l)) continue;
    const via = boats?.on(l.node);
    if (via) {
      // Over the water: goods in vans, and a crowd on foot from the pier, as many as there is room for.
      const people = l.amount * TRAFFIC.occupancy;
      const sent = l.cars
        ? Math.min(people, boats!.seats(via)) / TRAFFIC.occupancy
        : Math.min(l.amount, boats!.deck(via));
      if (l.cars) boats!.carry(via, sent * TRAFFIC.occupancy, stopUse);
      else boats!.ship(via, sent, l.amount);
      if (sent <= 0) continue;
      const units = sent * (l.cars ? 1 : pcu);
      if (l.cars) crowd += sent;
      else external += sent;
      const walk = l.cars && boats!.walkable(via.to, l.node) !== null;
      if (walk) for (let v: Via | null = via; v; v = v.before) flows.addLoad(v.from, units);
      else {
        vans(via, l.node, units);
        flows.addSegment(l.acc?.seg ?? -1, units);
      }
      // (Seen on the way to the first pier from the highway.)
      let first = via;
      while (first.before) first = first.before;
      trips.offer(units, () => {
        const legs = legsThroughTree(sim, g, dijkstra, null, first.from, boats!.pierAt(first, 0));
        const out = l.purpose === 'export';
        const all = [highwayLeg(sim), ...legs];
        return {
          from: l.id,
          to: 0,
          purpose: l.purpose,
          legs: out ? all.reverse().map((x) => ({ seg: x.seg, s0: x.s1, s1: x.s0 })) : all,
          weight: units,
          ferry: out ? 'off' : 'to',
        };
      });
      continue;
    }
    const units = l.amount * (l.cars ? 1 : pcu);
    if (l.cars) crowd += l.amount;
    else external += l.amount;
    flows.addLoad(l.node, units);
    flows.addSegment(l.acc?.seg ?? -1, units);
    trips.offer(units, () => {
      const legs = legsThroughTree(sim, g, dijkstra, null, l.node, l.acc);
      const out = sim.net.curve(hw.segment).length;
      const hwSeg = sim.state.net.segments.get(hw.segment)!;
      const toOutside = hwSeg.a === hw.connect ? { s0: 0, s1: out } : { s0: out, s1: 0 };
      // The tree runs from the highway to the building; reverse it for exports.
      const inbound = [{ seg: hw.segment, s0: toOutside.s1, s1: toOutside.s0 }, ...legs];
      const outbound = [...inbound].reverse().map((x) => ({ seg: x.seg, s0: x.s1, s1: x.s0 }));
      return {
        from: l.id,
        to: 0,
        purpose: l.purpose,
        legs: l.purpose === 'export' ? outbound : inbound,
        weight: units,
      };
    });
  }
  flows.accumulate(dijkstra);
  if (outbound.length) {
    const out = sim.net.curve(hw.segment).length;
    const hwSeg = sim.state.net.segments.get(hw.segment)!;
    const outside = { seg: hw.segment, s: hwSeg.a === hw.connect ? out : 0 };
    const reachOut = new Set<number>();
    dijkstra.runReverse(
      g,
      [{ node: hwNode, cost: 0 }],
      Infinity,
      (u) => {
        reachOut.add(u);
        return true;
      },
      costs,
      true,
    );
    for (const l of outbound) {
      if (!reachOut.has(l.node)) continue;
      const units = l.amount * pcu;
      external += l.amount;
      flows.addLoad(l.node, units);
      flows.addSegment(l.acc?.seg ?? -1, units);
      const acc = l.acc;
      trips.offer(units, () => {
        const legs = acc ? shownRoute(sim, g, acc, outside) : null;
        return legs?.length ? { from: l.id, to: 0, purpose: 'export', legs, weight: units } : null;
      });
    }
    flows.accumulateReverse(dijkstra);
  }
  flows.addSegment(hw.segment, external * pcu + crowd);
}

/** In along the regional highway from the edge of the map to where it ends. */
function highwayLeg(sim: Sim): Leg {
  const hw = sim.state.highway;
  const len = sim.net.curve(hw.segment).length;
  const outside = sim.state.net.segments.get(hw.segment)!.a === hw.connect ? len : 0;
  return { seg: hw.segment, s0: outside, s1: len - outside };
}

/** An export, import or match-day crowd heading for the highway (see runFreight). */
interface ExternalLoad {
  node: number;
  amount: number;
  id: number;
  acc: { seg: number; s: number } | null;
  purpose: 'export' | 'import' | 'event';
  cars?: boolean;
}

/**
 * Rail freight (M20): exports and imports go through a rail freight terminal linked to the regional
 * railway when the drive there plus loading (RAIL.freightHandling) beats the drive to the highway,
 * up to what the terminal can load a day; trains take them on from there, off the roads. Takes those
 * trucks out of `loads` and records each terminal's day in `sim.railFreight`.
 */
function railFreight(
  sim: Sim,
  g: RoadGraph,
  costs: Float64Array,
  flows: FlowAccumulator,
  trips: TripReservoir,
  loads: ExternalLoad[],
  hwNode: number,
): void {
  // Rail freight terminals, and a seaport (M23), whose ships take goods without the wait to load a train.
  const terminals = [
    ...railTerminals(sim).map((c) => ({
      c,
      trucks: CIVIC.get(c.def)!.railFreight!.trucks,
      handling: RAIL.freightHandling,
    })),
    ...[...sim.state.civics.values()]
      .filter((c) => CIVIC.get(c.def)?.seaport && c.access && civicOnline(c))
      .sort((a, b) => a.id - b.id)
      .map((c) => ({
        c,
        trucks: CIVIC.get(c.def)!.seaport!.freight * sim.fundingEff('trade'),
        // Shipping is cheap: goods will drive that much further to go by sea.
        handling: -REGION.portPull,
      })),
  ];
  if (!terminals.length || !loads.some((l) => l.purpose !== 'event')) return;
  const pcu = TRAFFIC.truckPcu;
  // Drive times to the highway, to weigh against.
  const toHw = new Float64Array(g.size).fill(Infinity);
  dijkstra.run(
    g,
    [{ node: hwNode, cost: 0 }],
    Infinity,
    (u, cost) => {
      toHw[u] = cost;
      return true;
    },
    costs,
    true,
  );
  for (const { c: t, trucks, handling } of terminals) {
    const acc = t.access!;
    const seg = sim.state.net.segments.get(acc.seg);
    if (!seg) continue;
    const len = sim.net.curve(acc.seg).length;
    const node = g.index.get(acc.s <= len / 2 ? seg.a : seg.b);
    if (node === undefined) continue;
    let left = trucks;
    const at = new Float64Array(g.size).fill(Infinity);
    dijkstra.run(
      g,
      [{ node, cost: handling }],
      Infinity,
      (u, cost) => {
        at[u] = cost;
        return true;
      },
      costs,
      true,
    );
    let moved = 0;
    for (const l of loads) {
      if (l.purpose === 'event' || l.amount <= 0 || left <= 0) continue;
      if (!(at[l.node]! < toHw[l.node]!)) continue;
      const take = Math.min(l.amount, left);
      left -= take;
      l.amount -= take;
      moved += take;
      const units = take * pcu;
      flows.addLoad(l.node, units);
      flows.addSegment(l.acc?.seg ?? -1, units);
      trips.offer(units, () => {
        const legs = legsThroughTree(sim, g, dijkstra, acc, l.node, l.acc);
        if (!legs.length) return null;
        const out = [...legs].reverse().map((x) => ({ seg: x.seg, s0: x.s1, s1: x.s0 }));
        return {
          from: l.id,
          to: t.id,
          purpose: l.purpose,
          legs: l.purpose === 'export' ? out : legs,
          weight: units,
        };
      });
    }
    flows.accumulate(dijkstra);
    flows.addSegment(acc.seg, moved * pcu);
    sim.railFreight.set(t.id, Math.round(moved));
  }
  // Loads the terminals took in full drop out; the rest drive to the highway as before.
  for (let i = loads.length - 1; i >= 0; i--) if (loads[i]!.amount <= 1e-9) loads.splice(i, 1);
}

/**
 * A sampled trip over the water (City Life), the part of it that is driven: stretch `i` of a way with crossings
 * in it, to a pier or from one. Whoever it is, they are on their way from `a` to `b`.
 */
function crossTrip(
  sim: Sim,
  g: RoadGraph,
  boats: Crossings,
  via: Via,
  legs: Trip['legs'],
  i: number,
  a: Building,
  b: Building,
  purpose: 'work' | 'shop',
): TripSample | null {
  // The crossings in order from the start, so that stretch `i` lies between two of them.
  const crossings: Via[] = [];
  for (let v: Via | null = via; v; v = v.before) crossings.unshift(v);
  const from = i ? boats.pierAt(crossings[i - 1]!, 1) : accessOf(sim, a);
  const last = i === legs.length - 1;
  const to = last ? accessOf(sim, b) : boats.pierAt(crossings[i]!, 0);
  const way = legsThroughTree(sim, g, dijkstra, from, legs[i]!.to, to);
  if (!way.length) return null;
  const sample: TripSample = {
    from: a.id,
    to: b.id,
    purpose,
    legs: way,
    weight: 1,
    ferry: last ? 'off' : 'to',
  };
  if (g.hasOneWay && from && to && way.some((l) => sim.state.net.segments.get(l.seg)?.oneway)) {
    const home = shownRoute(sim, g, to, from);
    if (home?.length) sample.back = home;
  }
  return sample;
}

/** A sampled trip from building `a` to building `b` (reached at node `u` of the current tree). */
function trip(
  sim: Sim,
  g: RoadGraph,
  a: Building,
  b: Building,
  u: number,
  purpose: 'work' | 'shop' | 'freight',
): TripSample | null {
  const legs = legsThroughTree(sim, g, dijkstra, accessOf(sim, a), u, accessOf(sim, b));
  if (!legs.length) return null;
  const sample: TripSample = { from: a.id, to: b.id, purpose, legs, weight: 1 };
  // A route out along a one-way road (M19) can't simply be driven backwards to get home.
  const from = accessOf(sim, b);
  const to = accessOf(sim, a);
  if (g.hasOneWay && from && to && legs.some((l) => sim.state.net.segments.get(l.seg)?.oneway)) {
    const home = shownRoute(sim, g, from, to);
    if (home?.length) sample.back = home;
  }
  return sample;
}

function distribute<T>(
  items: T[],
  total: number,
  weight: (t: T) => number,
  set: (t: T, v: number) => void,
): void {
  const sum = items.reduce((s, t) => s + weight(t), 0);
  if (sum <= 0) {
    for (const t of items) set(t, 0);
    return;
  }
  let given = 0;
  const rems: { t: T; r: number; i: number }[] = [];
  items.forEach((t, i) => {
    const exact = (total * weight(t)) / sum;
    const v = Math.floor(exact);
    set(t, v);
    given += v;
    rems.push({ t, r: exact - v, i });
  });
  rems.sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; k < total - given && k < rems.length; k++) {
    const e = rems[k]!;
    set(e.t, Math.floor((total * weight(e.t)) / sum) + 1);
  }
}

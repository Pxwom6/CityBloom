import { spinoff } from './research';
import { CIVIC, SERVICES, type ServiceKind } from '../../data/civic';
import { ZONE_I, ZONE_R } from '../../data/zones';
import { rectsOverlap } from '../geom';
import type { Sim } from '../sim';
import { BState, footprint, type Building } from '../world/buildings';
import { civicDef, civicOnline, civicVehicles, type Civic } from '../world/civic';
import { attachmentOf } from './commute';
import { Dijkstra } from './graph';
import { usualSicknessRate } from './health';
import { lifeForbids } from './scenario';
import { HEALTH } from '../../data/balance';
import { POLICY_EFFECTS } from '../../data/policies';
import {
  despawnVehicle,
  driveTicks,
  registerVehicleKind,
  roadEnds,
  route,
  segSpeed,
  sendHome,
  spawnVehicle,
  type Vehicle,
  type VehicleKind,
} from './vehicles';

/** A crime or medical emergency waiting for a responder. Fires live on buildings (`b.fire`). */
export interface Incident {
  id: number;
  kind: 'crime' | 'emergency';
  building: number;
  deadline: number;
  responder: number;
}

const dijkstra = new Dijkstra();

/** How many engines, patrol cars or ambulances a station can crew on what its department is paid. */
export function crewed(sim: Sim, c: Civic): number {
  return Math.max(0, Math.round(civicVehicles(c) * Math.min(1.25, sim.fundingEff(civicDef(c).dept))));
}

/** Are there stations of this kind, and too little money to crew a single vehicle at any of them? */
export function unpaid(sim: Sim, vehicle: VehicleKind): boolean {
  const stations = [...sim.state.civics.values()].filter(
    (c) => civicDef(c).service?.vehicle === vehicle && civicOnline(c),
  );
  return stations.length > 0 && stations.every((c) => crewed(sim, c) === 0);
}

/**
 * Which of these stations is quickest to a place, by today's traffic and the way the roads run: a search back
 * along them from the place, on until no junction is nearer than the best station found.
 */
function soonest(sim: Sim, stations: readonly Civic[], to: { seg: number; s: number }): Civic | null {
  const g = sim.graph();
  let best: Civic | null = null;
  let least = Infinity;
  const offer = (c: Civic, cost: number) => {
    if (cost < least || (cost === least && c.id < best!.id)) [best, least] = [c, cost];
  };
  const from = new Map<number, { c: Civic; cost: number }[]>();
  const sameRoad: { c: Civic; cost: number }[] = [];
  const oneway = sim.state.net.segments.get(to.seg)?.oneway ?? 0;
  for (const c of stations) {
    for (const { node, cost } of roadEnds(sim, g, c.access!, 'out')) {
      const list = from.get(node);
      if (list) list.push({ c, cost });
      else from.set(node, [{ c, cost }]);
    }
    if (c.access!.seg !== to.seg) continue;
    const ahead = to.s - c.access!.s;
    const cost = Math.abs(ahead) / segSpeed(sim, to.seg);
    if (ahead * oneway >= 0) offer(c, cost);
    else sameRoad.push({ c, cost });
  }
  if (!from.size) return null;
  const search = (g.hasOneWay ? dijkstra.runReverse : dijkstra.run).bind(dijkstra);
  const visit = (node: number, cost: number) => {
    if (cost >= least) return false;
    for (const s of from.get(node) ?? []) offer(s.c, cost + s.cost);
    return true;
  };
  search(g, roadEnds(sim, g, to, 'in'), Infinity, visit, sim.congestedCosts());
  // (No way round to the start of a one-way road: up it against the arrows, sooner than nobody at all.)
  if (!best) for (const s of sameRoad) offer(s.c, s.cost);
  return best;
}

/**
 * The station whose road's end is met first from the building's nearest junction, the lowest id among them: how
 * the challenges from before City Life had it, blind to one-way roads and to how far along its road one stands.
 */
function firstMet(sim: Sim, stations: readonly Civic[], target: Building): Civic | null {
  const g = sim.graph();
  const att = attachmentOf(sim, g, target);
  if (!att) return null;
  const at = new Map<number, Civic>();
  for (const c of stations)
    for (const { node } of roadEnds(sim, g, c.access!, 'either')) {
      const was = at.get(node);
      if (!was || c.id < was.id) at.set(node, c);
    }
  let found: Civic | null = null;
  dijkstra.run(g, [{ node: att.node, cost: 0 }], Infinity, (node) => {
    found = at.get(node) ?? null;
    return !found;
  });
  return found;
}

/** Send the nearest free vehicle of a service to a building; with `by`, only if it would be there before that tick. */
export function dispatch(
  sim: Sim,
  service: ServiceKind,
  vehicle: VehicleKind,
  targetId: number,
  ref = 0,
  by = Infinity,
): Vehicle | null {
  const s = sim.state;
  const target = s.buildings.get(targetId);
  if (!target) return null;
  const acc = sim.buildingAccess(target);
  if (!acc) return null;
  const free: Civic[] = [];
  for (const c of s.civics.values()) {
    const def = civicDef(c);
    if (def.service?.kind !== service || def.service.vehicle !== vehicle || !c.access || !civicOnline(c))
      continue;
    if (c.out < crewed(sim, c)) free.push(c);
  }
  const home = lifeForbids(sim) ? firstMet(sim, free, target) : soonest(sim, free, acc);
  if (!home) return null;
  const legs = route(sim, home.access!, acc, vehicle);
  if (!legs || s.tick + driveTicks(sim, vehicle, legs) >= by) return null;
  const v = spawnVehicle(sim, vehicle, home.id, targetId, legs);
  v.ref = ref;
  return v;
}

/**
 * Does the town of a weekly challenge keep the rules it was set with (`emergencyChallengeWeek`)? Then a
 * call is tried once, by any ambulance however far, and pollution makes calls without a limit: until its
 * challenge ends, as its run records it. A town played on after that is like any other.
 */
function firstRules(sim: Sim): boolean {
  const s = sim.state;
  const week = s.options.challenge?.week;
  if (week === undefined || week >= SERVICES.emergencyChallengeWeek) return false;
  const end = s.scenario?.end ?? -1;
  return end < 0 || s.tick <= end;
}

/**
 * Send an ambulance to an emergency if one can be there in time. A free one too far off stays for the
 * patients it can save, and the call is tried again every hour until its time is up.
 */
export function callAmbulance(sim: Sim, inc: Incident): void {
  const by = firstRules(sim) ? Infinity : inc.deadline;
  const v = dispatch(sim, 'health', 'ambulance', inc.building, inc.id, by);
  if (v) inc.responder = v.id;
}

/** Hourly chance a building catches fire by itself. */
export function fireRisk(sim: Sim, b: Building): number {
  let p = SERVICES.fireBase * (1 - SERVICES.fireCoverageCut * b.covFire);
  if (sim.policyAt('fireSafety', b.x, b.z)) p *= POLICY_EFFECTS.fireSafety;
  if (b.state === BState.Abandoned) p *= 4;
  if (b.zone === ZONE_I) p *= 1.5;
  return p;
}

export function ignite(sim: Sim, b: Building): void {
  if (b.fire > 0 || b.state === BState.Rubble || b.state === BState.Construction) return;
  if (b.flooded && !lifeForbids(sim)) return; // (Nothing catches fire under water.)
  b.fire = 0.05;
  b.burn = 0;
  sim.state.burning.push(b.id);
  sim.state.burning.sort((x, y) => x - y);
  sim.markBuildingDirty(b.id);
  sim.events.push({ kind: 'fire', id: b.id });
  dispatch(sim, 'fire', 'fire', b.id);
}

/** A fire is out: an engine has seen to it, or a flood. */
export function quench(sim: Sim, b: Building): void {
  b.fire = 0;
  b.burn = 0;
  sim.state.burning = sim.state.burning.filter((x) => x !== b.id);
  sim.markBuildingDirty(b.id);
}

/**
 * The chance an ambulance is called to a home this hour: a small base rate plus a share of the new
 * cases the usual causes make (so pollution brings ambulances), up to a limit per resident: a big
 * city under its smog would otherwise call for more ambulances than it could ever run. Fallout's
 * cases are left out: under a plume they would make a flood of calls, each unanswered one a resident lost.
 */
export function emergencyChance(sim: Sim, b: Building): number {
  const well = b.pop - b.sick;
  let polluted = SERVICES.emergencyPerCase * well * (usualSicknessRate(sim, b) - HEALTH.baseRate);
  if (!firstRules(sim)) polluted = Math.min(polluted, SERVICES.emergencyPollutedMax * well);
  return Math.min(0.3, SERVICES.emergencyRate * b.pop + polluted);
}

/** Medical emergencies no ambulance is on its way to, in the order the calls came in. */
export function waitingEmergencies(sim: Sim): Incident[] {
  const s = sim.state;
  return [...s.incidents.values()]
    .filter((inc) => {
      if (inc.kind !== 'emergency') return false;
      const v = inc.responder ? s.vehicles.get(inc.responder) : undefined;
      return !(v && v.phase === 'out' && v.ref === inc.id);
    })
    .sort((a, b) => a.id - b.id);
}

/**
 * Chance of a crime at an active home or business this hour: more with unemployment, poverty and
 * unhappiness, less with police coverage and a neighbourhood watch; scaled by how full it is.
 */
export function crimeRisk(sim: Sim, b: Building): number {
  if (b.zone === ZONE_I) return 0;
  const workers = Math.max(1, b.seekers);
  const unemp = b.zone === ZONE_R ? Math.max(0, b.seekers - b.employed) / workers : 0;
  return (
    (sim.policyAt('neighbourhoodWatch', b.x, b.z) ? POLICY_EFFECTS.neighbourhoodWatch : 1) *
    SERVICES.crimeBase *
    (1 + 2 * unemp + (b.wealth === 0 ? 0.5 : 0) + 1.5 * Math.max(0, 0.5 - b.happiness)) *
    (1 - SERVICES.crimePoliceCut * b.covPolice) *
    (b.pop / Math.max(1, b.cap))
  );
}

/** The burning buildings an engine is at, or on its way to. */
export function engineAt(sim: Sim): Set<number> {
  const at = new Set<number>();
  for (const v of sim.state.vehicles.values()) if (v.kind === 'fire' && v.phase !== 'back') at.add(v.target);
  return at;
}

/** Hourly: roll fires, crimes and emergencies; retry dispatch for fires and patients still waiting. */
export function incidentsHour(sim: Sim): void {
  const s = sim.state;
  const rng = sim.rng.events;
  // (An engine driving home answers no fire; to the challenges from before City Life it did.)
  const engines = new Set<number>();
  for (const v of s.vehicles.values())
    if (v.kind === 'fire' && (v.phase !== 'back' || lifeForbids(sim))) engines.add(v.target);
  for (const id of s.burning) if (!engines.has(id)) dispatch(sim, 'fire', 'fire', id);
  if (!firstRules(sim)) for (const inc of waitingEmergencies(sim)) callAmbulance(sim, inc);
  for (const b of [...s.buildings.values()]) {
    if (b.state !== BState.Active && b.state !== BState.Abandoned) continue;
    if (b.fire <= 0 && rng.chance(fireRisk(sim, b))) ignite(sim, b);
    if (b.state !== BState.Active) continue;
    if (b.zone !== ZONE_I) {
      if (rng.chance(crimeRisk(sim, b))) {
        const inc: Incident = {
          id: s.nextId++,
          kind: 'crime',
          building: b.id,
          deadline: s.tick + SERVICES.crimeWindow,
          responder: 0,
        };
        s.incidents.set(inc.id, inc);
        const v = dispatch(sim, 'police', 'police', b.id, inc.id);
        if (v) inc.responder = v.id;
      }
    }
    // Emergencies: a small base rate plus a share of new sickness (so pollution brings ambulances).
    if (b.zone === ZONE_R && b.pop > 0 && rng.chance(emergencyChance(sim, b))) {
      const inc: Incident = {
        id: s.nextId++,
        kind: 'emergency',
        building: b.id,
        deadline: s.tick + SERVICES.emergencyWindow,
        responder: 0,
      };
      s.incidents.set(inc.id, inc);
      callAmbulance(sim, inc);
    }
    b.rubbleH = 0;
  }
  // Rubble clears itself after a while so the lot can regrow.
  for (const b of [...s.buildings.values()]) {
    if (b.state !== BState.Rubble) continue;
    b.rubbleH++;
    if (b.rubbleH >= SERVICES.rubbleClearHours) sim.removeBuilding(b.id);
  }
}

/** Every tick: fires grow, spread and collapse; late incidents resolve badly. */
export function incidentsTick(sim: Sim): void {
  const s = sim.state;
  if (s.burning.length) {
    const spread = s.tick % SERVICES.fireSpreadEvery === 0;
    // Fire-safe building (M37's Hardened buildings) lets fires spread less.
    const chance = SERVICES.fireSpreadChance * spinoff(sim, 'firesafe');
    for (const id of [...s.burning]) {
      const b = s.buildings.get(id);
      if (!b || b.fire <= 0) {
        s.burning = s.burning.filter((x) => x !== id);
        continue;
      }
      const before = Math.round(b.fire * 10);
      if (b.fire < 1) b.fire = Math.min(1, b.fire + SERVICES.fireGrowth);
      else b.burn++;
      if (Math.round(b.fire * 10) !== before) sim.markBuildingDirty(b.id);
      if (spread && b.fire > 0.5) {
        const r = footprint(b, -SERVICES.fireSpreadRange);
        for (const nid of sim.bldHash.queryPoint(b.x, b.z, 60)) {
          if (nid === b.id) continue;
          const nb = s.buildings.get(nid)!;
          if (nb.fire > 0 || !rectsOverlap(r, footprint(nb))) continue;
          if (sim.rng.events.chance(chance * b.fire * (1 - 0.5 * nb.covFire))) ignite(sim, nb);
        }
      }
      if (b.burn >= SERVICES.fireDestroyTicks) toRubble(sim, b);
    }
  }
  if (s.incidents.size) {
    for (const inc of [...s.incidents.values()]) {
      if (s.tick < inc.deadline) continue;
      s.incidents.delete(inc.id);
      const b = s.buildings.get(inc.building);
      if (!b) continue;
      if (inc.kind === 'crime') {
        sim.addCrime(b.x, b.z, 0.12);
        sim.events.push({ kind: 'crime', id: b.id });
      } else {
        b.pop = Math.max(0, b.pop - 1);
        b.sick = Math.min(b.sick, b.pop);
        sim.events.push({ kind: 'death', id: b.id });
      }
      const v = inc.responder ? s.vehicles.get(inc.responder) : undefined;
      if (v && v.phase === 'out') v.ref = 0;
    }
  }
}

export function toRubble(
  sim: Sim,
  b: Building,
  why: 'destroyed' | 'decayed' | 'collapsed' | 'squashed' | 'beamed' = 'destroyed',
): void {
  b.state = BState.Rubble;
  b.fire = 0;
  b.burn = 0;
  b.pop = 0;
  b.sick = 0;
  b.employed = 0;
  b.seekers = 0;
  b.rubbleH = 0;
  b.progress = 0;
  sim.state.burning = sim.state.burning.filter((x) => x !== b.id);
  sim.markBuildingDirty(b.id);
  // (Whether it was a house, for the notice to say so.)
  const info = why === 'squashed' ? { info: { house: b.zone === ZONE_R && !b.density ? 1 : 0 } } : {};
  sim.events.push({ kind: why, id: b.id, ...info });
}

registerVehicleKind('fire', {
  arrive(_sim, v) {
    v.phase = 'work';
    v.wait = 1;
  },
  workDone(sim, v) {
    const b = sim.state.buildings.get(v.target);
    if (b && b.fire > 0 && b.state !== BState.Rubble) {
      const before = Math.round(b.fire * 10);
      // Better fire engines (M37's Supply lines) put fires out faster.
      const rate = SERVICES.extinguishRate * spinoff(sim, 'fireengines');
      b.fire = Math.max(0, b.fire - rate * Math.min(1.25, sim.fundingEff('fire')));
      if (b.fire <= 0) {
        quench(sim, b);
        sim.events.push({ kind: 'fireOut', id: b.id });
      }
      if (Math.round(b.fire * 10) !== before) sim.markBuildingDirty(b.id);
      if (b.fire > 0) {
        v.wait = 1;
        return;
      }
    }
    sendHome(sim, v);
  },
  home(sim, v) {
    despawnVehicle(sim, v);
  },
});

for (const kind of ['police', 'ambulance'] as const) {
  registerVehicleKind(kind, {
    arrive(sim, v) {
      const inc = v.ref ? sim.state.incidents.get(v.ref) : undefined;
      if (inc) {
        sim.state.incidents.delete(inc.id);
        sim.events.push({ kind: kind === 'police' ? 'crimeStopped' : 'patientSaved', id: inc.building });
      }
      v.phase = 'work';
      v.wait = kind === 'police' ? 20 : 30;
    },
    workDone(sim, v) {
      sendHome(sim, v);
    },
    home(sim, v) {
      despawnVehicle(sim, v);
    },
  });
}

export { CIVIC };

// The careful balance mayor on the islands (City Life): where the next island is too far for a bridge, or a
// bridge would cost more, it settles it by ferry, a pier on each shore, and gives it power, water, drains and
// services of its own, since none of that goes by boat. Idle on every other land, and in every city it is not
// playing: nothing here runs for them.
//
// Everything goes through commands, as a player's hands do, and nothing reads a clock or a random number.
import { CIVIC } from '../../data/civic';
import { ROAD_TYPES } from '../../data/roads';
import { ZONE_R } from '../../data/zones';
import { DMath } from '../dmath';
import { buildingUse, civicOutput, type UtilityStats } from '../systems/utilities';
import { TICKS_PER_MONTH } from '../time';
import { BState } from '../world/buildings';
import { BRIDGE, rampLength } from '../world/bridge';
import { civicDef, civicOnline } from '../world/civic';
import {
  buildPier,
  crossings,
  firstStreets,
  fromRoads,
  inland,
  landPieces,
  pierSites,
  placeOnRoads,
  type PierSite,
} from './isles';
import type { Player } from './mayor';

/** A town this big looks over the water. */
const FROM = 2_500;
/** And again for each island after the first. */
const EACH = 3_500;
/** Raster cells (16 m) of land that make an island worth a pier. */
const WORTH = 300;
/** Metres of gentle land in from a pier that make it worth the streets. */
const INLAND = 200;
/** Left in the bank after settling one. */
const KEEP = 25_000;

export class IsleMayor {
  /** The islands settled by ferry (their pieces of the map's land), and those that came to nothing. */
  readonly settled: { piece: number; month: number }[] = [];
  private readonly failed = new Set<number>();
  private lastTry = -1e9;
  private land: { pieces: ReturnType<typeof landPieces>; sites: PierSite[] } | null = null;

  constructor(private readonly p: Player) {}

  /** One decision round, before the next district is thought of; whether it built one of these instead. */
  play(wantsRoom: boolean): boolean {
    this.supply();
    return wantsRoom && this.settle();
  }

  /**
   * The cheapest way to an island cars can't reach: by ferry, unless a bridge there costs less. One settled by
   * ferry already may get another pier, with streets of its own, as any other may its first.
   */
  private settle(): boolean {
    const { p } = this;
    const { sim } = p;
    const pier = CIVIC.get('ferrypier');
    const def = pier && sim.defHere(pier);
    if (!def || !sim.isUnlocked(def.unlockPopulation)) return false;
    if (sim.state.totals.population < FROM + EACH * this.settled.length) return false;
    // Two piers, the first streets, and power, water, drains and a fire station.
    const cost = 2 * def.cost + 1_400 * ROAD_TYPES.street.costPerMetre + 45_000;
    if (sim.state.treasury < cost + KEEP + p.holdBack) return false;
    if (sim.state.tick - this.lastTry < TICKS_PER_MONTH) return false;
    this.lastTry = sim.state.tick;
    this.land ??= (() => {
      const pieces = landPieces(sim);
      return { pieces, sites: pierSites(sim, pieces) };
    })();
    const { pieces, sites } = this.land;
    const roads = p.linkedRoads();
    const has = new Set<number>();
    for (const id of roads) {
      const c = sim.net.curve(id);
      const m = c.pointAt(c.length / 2);
      has.add(pieces.of[Math.floor(m.z / 16) * 128 + Math.floor(m.x / 16)]!);
    }
    const near = new Map<PierSite, number>();
    for (const s of sites) if (has.has(s.piece)) near.set(s, fromRoads(sim, s, roads));
    const isles = pieces.cells
      .map((cells, piece) => ({ piece, cells }))
      .filter((x) => x.cells >= WORTH && !has.has(x.piece) && !this.failed.has(x.piece))
      .map((x) => ({
        ...x,
        ways: crossings(sites, (s) => near.get(s) ?? Infinity, x.piece)
          .slice(0, 24)
          .filter((w) => inland(sim, w.to).reach >= INLAND),
      }))
      .filter((x) => x.ways.length)
      .sort((a, b) => b.cells / (400 + b.ways[0]!.cost) - a.cells / (400 + a.ways[0]!.cost));
    for (const { piece, ways } of isles) {
      if (this.bridge(ways) < 2 * def.cost + 15_000) continue;
      for (const { from, to } of ways.slice(0, 6)) {
        const here = buildPier(sim, from, roads);
        if (!here) continue;
        const there = buildPier(sim, to);
        if (!there) {
          for (const id of here.segs) sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
          sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: here.pier } });
          continue;
        }
        firstStreets(sim, to);
        this.zone(to);
        this.settled.push({ piece, month: p.month() });
        p.log.push(`m${p.month()}: settled an island by ferry`);
        this.supply();
        return true;
      }
      this.failed.add(piece);
    }
    return false;
  }

  /** What the shortest bridge there would cost, as an avenue's (Infinity: too far for one). */
  private bridge(ways: { from: PierSite; to: PierSite }[]): number {
    let over = Infinity;
    for (const { from, to } of ways)
      over = Math.min(over, DMath.hypot(from.mid.x - to.mid.x, from.mid.z - to.mid.z) - 24);
    if (over > BRIDGE.maxSpan) return Infinity;
    return ROAD_TYPES.avenue.costPerMetre * (over * BRIDGE.costFactor + 2 * rampLength());
  }

  /** Homes along the streets over there, shops along the way in from the pier. */
  private zone(site: PierSite): void {
    const { u } = inland(this.p.sim, site);
    const at = (d: number, k: number) => ({
      x: site.mid.x + u.x * d - u.z * k,
      z: site.mid.z + u.z * d + u.x * k,
    });
    const paint = (zone: 'R' | 'C', a: [number, number], b: [number, number], radius: number) =>
      this.p.sim.dispatch({
        type: 'zone',
        zone,
        area: { kind: 'brush', points: [at(...a), at(...b)], radius },
      });
    for (const k of [-140, -80, 80, 140]) paint('R', [30, k], [420, k], 50);
    paint('C', [10, 0], [160, 0], 24);
  }

  /** The town's own share of the city's supply and use: what an island makes and uses is no help to it. */
  town(u: UtilityStats): UtilityStats {
    const { sim } = this.p;
    if (!this.settled.length) return u;
    const out: UtilityStats = { power: { ...u.power }, water: { ...u.water }, sewage: { ...u.sewage } };
    const over = (seg: number | undefined) => !!sim.ferryOnly(seg ?? 0);
    for (const k of ['power', 'water', 'sewage'] as const) {
      for (const c of sim.state.civics.values())
        if (c.access && over(c.access.seg)) out[k].supply -= civicOutput(sim, c, k);
      for (const b of sim.state.buildings.values())
        if (b.state === BState.Active && over(sim.state.net.blocks.get(b.block)?.seg))
          out[k].demand -= buildingUse(b, k);
    }
    return out;
  }

  /** Power, water, drains and services for each island, ahead of what it uses: its own, for none comes by boat. */
  private supply(): void {
    const { sim } = this.p;
    if (!this.settled.length) return;
    for (const { segs } of sim.ferryStretches()) {
      const on = new Set(segs);
      const far = [...segs].reverse();
      let pop = 0;
      const short = { power: false, water: false, sewage: false };
      for (const b of sim.state.buildings.values()) {
        if (b.state !== BState.Active || !on.has(sim.state.net.blocks.get(b.block)?.seg ?? 0)) continue;
        if (b.zone === ZONE_R) pop += b.pop;
        for (const k of ['power', 'water', 'sewage'] as const) if (b[k] < 0.999) short[k] = true;
      }
      const own = [...sim.state.civics.values()].filter((c) => c.access && on.has(c.access.seg));
      const count = (test: (def: ReturnType<typeof civicDef>) => boolean) =>
        own.filter((c) => civicOnline(c) && test(civicDef(c))).length;
      const place = (def: string) => {
        const d = sim.defHere(CIVIC.get(def)!);
        if (!sim.isUnlocked(d.unlockPopulation) || sim.state.treasury < d.cost + 1_000) return;
        if (placeOnRoads(sim, def, far) !== null)
          this.p.log.push(`m${this.p.month()}: ${def} (over the water)`);
      };
      for (const [k, def] of [
        ['power', 'wind'],
        ['water', 'pump'],
        ['sewage', 'septic'],
      ] as const)
        if (short[k] || !count((d) => (d.output?.[k] ?? 0) > 0)) place(def);
      if (!count((d) => d.service?.kind === 'fire')) place('firestation');
      if (pop > 150 && !count((d) => !!d.garbage)) place('landfill');
      if (pop > 200 && !count((d) => d.service?.kind === 'health')) place('clinic');
      if (pop > 300 && !count((d) => d.service?.kind === 'police')) place('police');
      if (pop > 400 && !count((d) => d.service?.kind === 'education')) place('primary');
    }
  }
}

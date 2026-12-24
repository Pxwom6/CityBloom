import { CIVIC, type CivicDef } from '../../data/civic';
import { ROAD_TYPES, type RoadTypeId } from '../../data/roads';
import { GRID_CELL, GRID_RES, HEIGHT_RES, HEIGHT_STEP, MAP_SIZE, SHORE_HEIGHT } from '../../data/world';
import { DMath } from '../dmath';
import type { Vec2 } from '../geom';
import type { Sim } from '../sim';
import { pierBerth } from '../systems/ferries';
import { roadsidePose } from '../world/civic';

/**
 * Taking a town over the water by ferry (City Life): where a pier can stand on a shore and the street in front
 * of it, which islands there are, and a first few streets on one. The balance mayor settles islands with these
 * where a bridge costs more, and so do the tests' towns and the probes.
 */

const at = (x: number, z: number): number => {
  const i = Math.min(GRID_RES - 1, Math.max(0, Math.floor(x / GRID_CELL)));
  const j = Math.min(GRID_RES - 1, Math.max(0, Math.floor(z / GRID_CELL)));
  return j * GRID_RES + i;
};

/** The map's pieces of dry land: the piece of each 16 m cell (-1: water), and each one's cells. */
export function landPieces(sim: Sim): { of: Int32Array; cells: number[] } {
  const n = GRID_RES;
  const of = new Int32Array(n * n).fill(-1);
  const cells: number[] = [];
  const dry = (k: number) =>
    sim.terrain.heightAt(((k % n) + 0.5) * GRID_CELL, (Math.floor(k / n) + 0.5) * GRID_CELL) >= SHORE_HEIGHT;
  for (let k = 0; k < n * n; k++) {
    if (of[k] !== -1 || !dry(k)) continue;
    const list = [k];
    of[k] = cells.length;
    for (let q = 0; q < list.length; q++) {
      const a = list[q]!;
      const i = a % n;
      for (const b of [i > 0 ? a - 1 : -1, i < n - 1 ? a + 1 : -1, a - n, a + n])
        if (b >= 0 && b < n * n && of[b] === -1 && dry(b)) {
          of[b] = cells.length;
          list.push(b);
        }
    }
    cells.push(list.length);
  }
  return { of, cells };
}

/** A spot on a shore for a pier: a short street along the shore, and which way the sea is. */
export interface PierSite {
  /** The street's two ends, and its middle. */
  a: Vec2;
  b: Vec2;
  mid: Vec2;
  /** Out to sea, a unit vector. */
  out: Vec2;
  /** Where its boats would lie. */
  landing: Vec2;
  /** The piece of land it is on. */
  piece: number;
}

const STREET = 60;

/** Every spot along the shores where a pier could stand with a street in front of it, some 25 m apart. */
export function pierSites(sim: Sim, pieces = landPieces(sim)): PierSite[] {
  const h = (x: number, z: number) => sim.terrain.heightAt(x, z);
  const def = CIVIC.get('ferrypier')!;
  const back = def.d / 2 + ROAD_TYPES.street.width / 2 + ROAD_TYPES.street.sidewalk;
  const out: PierSite[] = [];
  const margin = 80;
  for (let j = margin / HEIGHT_STEP; j < HEIGHT_RES - margin / HEIGHT_STEP; j += 3)
    for (let i = margin / HEIGHT_STEP; i < HEIGHT_RES - margin / HEIGHT_STEP; i += 3) {
      const [x, z] = [i * HEIGHT_STEP, j * HEIGHT_STEP];
      if (h(x, z) < SHORE_HEIGHT) continue;
      const dx = h(x - 12, z) - h(x + 12, z);
      const dz = h(x, z - 12) - h(x, z + 12);
      const len = DMath.hypot(dx, dz);
      if (len < 0.2) continue;
      const u = { x: dx / len, z: dz / len };
      let edge = 0;
      while (edge < 26 && h(x + u.x * edge, z + u.z * edge) >= SHORE_HEIGHT) edge += 2;
      if (edge >= 26) continue;
      // The pier's middle on the last dry ground, and its street behind it.
      const c = { x: x + u.x * (edge - 3), z: z + u.z * (edge - 3) };
      const mid = { x: c.x - u.x * back, z: c.z - u.z * back };
      const p = (d: number): Vec2 => ({ x: mid.x - u.z * d, z: mid.z + u.x * d });
      const [a, b] = [p(-STREET / 2), p(STREET / 2)];
      let ok = true;
      for (let d = -STREET / 2; d <= STREET / 2 && ok; d += 10) {
        const q = p(d);
        ok = [-7, 0, 7].every((k) => h(q.x + u.x * k, q.z + u.z * k) >= SHORE_HEIGHT);
      }
      if (!ok || Math.abs(h(a.x, a.z) - h(b.x, b.z)) > STREET * 0.08) continue;
      const berth = [1, -1]
        .map((side) =>
          pierBerth(h, {
            ...c,
            angle: DMath.atan2(-u.x, u.z),
            side: side as 1 | -1,
            def: def.id,
          }),
        )
        .find((k) => k && (k.landing.x - c.x) * u.x + (k.landing.z - c.z) * u.z > 0);
      if (!berth) continue;
      const piece = pieces.of[at(mid.x, mid.z)]!;
      if (piece >= 0) out.push({ a, b, mid, out: u, landing: berth.landing, piece });
    }
  return out;
}

const gap = (a: Vec2, b: Vec2): number => DMath.hypot(a.x - b.x, a.z - b.z);

/** The dry, gentle stretch of the line from `from` on along `u`, up to `most` m, its last bit kept clear. */
export function dryAhead(sim: Sim, from: Vec2, u: Vec2, most: number): number {
  let d = 0;
  for (; d < most; d += 8) {
    const x = from.x + u.x * (d + 14);
    const z = from.z + u.z * (d + 14);
    if (x < 40 || z < 40 || x > MAP_SIZE - 40 || z > MAP_SIZE - 40) break;
    const wide = [-10, 0, 10].every(
      (k) => sim.terrain.heightAt(x - u.z * k, z + u.x * k) >= SHORE_HEIGHT + 0.3,
    );
    if (!wide || sim.terrain.slopeAt(x, z) > 0.28) break;
  }
  return d;
}

/** Lay a road if it can be; its segments. */
function lay(sim: Sim, road: RoadTypeId, a: Vec2, b: Vec2): number[] {
  if (gap(a, b) < 24) return [];
  const r = sim.dispatch({ type: 'buildRoad', road, points: [a, b] });
  return r.ok ? (r.created ?? []) : [];
}

/** Put a building on one of these roads, wherever it goes first; its id or null. */
export function placeOnRoads(sim: Sim, def: string, segs: readonly number[]): number | null {
  const d = CIVIC.get(def)!;
  for (const id of segs) {
    if (!sim.state.net.segments.has(id)) continue;
    const len = sim.net.curve(id).length;
    for (let s = d.w / 2 + 4; s <= len - d.w / 2 - 4; s += 6)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, id, s, side, d.d);
        // (A player's pier may stand on piles all the way out; the mayor's keep to the shore, on the sites
        // picked for it.)
        if (d.waterfront === 'pier' && !ashore(sim, pose, d)) continue;
        const cmd = { type: 'placeBuilding' as const, def, ...pose };
        if (!sim.preview(cmd).ok) continue;
        const r = sim.dispatch(cmd);
        if (r.ok) return r.created![0]!;
      }
  }
  return null;
}

/** Is a pier's half by the road on dry land? */
function ashore(sim: Sim, at: ReturnType<typeof roadsidePose>, d: CivicDef): boolean {
  const [c, s] = [DMath.cos(at.angle), DMath.sin(at.angle)];
  // (Its front is the edge at `side` along v; `awayDir` points out from the road.)
  for (const v of [0, at.side])
    for (const u of [-1, 0, 1]) {
      const [dx, dz] = [(u * d.w) / 2, (v * d.d) / 2];
      if (sim.terrain.heightAt(at.x + dx * c - dz * s, at.z + dx * s + dz * c) < SHORE_HEIGHT) return false;
    }
  return true;
}

/** Take up roads and a pier that came to nothing. */
function takeUp(sim: Sim, segs: readonly number[], pier: number | null): null {
  if (pier !== null) sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: pier } });
  for (const id of segs) sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
  return null;
}

/**
 * A pier on a site's street (laid here), its street joined to the nearest of the roads `joinTo` that takes it, or
 * (without any) facing another pier's boats; its id and the roads laid, or null with nothing built.
 */
export function buildPier(
  sim: Sim,
  site: PierSite,
  joinTo?: readonly number[],
): { pier: number; segs: number[] } | null {
  const segs = lay(sim, 'street', site.a, site.b);
  if (!segs.length) return null;
  const pier = placeOnRoads(sim, 'ferrypier', segs);
  if (pier === null) return takeUp(sim, segs, null);
  if (!joinTo) return sim.ferryOnly(segs[0]!) ? { pier, segs } : takeUp(sim, segs, pier);
  // Somewhere on those roads a street from here can go: the nearest that will have it.
  const ways: { from: Vec2; to: Vec2; d: number }[] = [];
  for (const id of joinTo) {
    if (!sim.state.net.segments.has(id)) continue;
    const curve = sim.net.curve(id);
    const spots = [curve.project(site.mid)];
    for (let k = 0; k <= 4; k++) spots.push({ ...curve.pointAt((curve.length * k) / 4), s: 0, t: 0, d: 0 });
    for (const from of [site.mid, site.a, site.b])
      for (const to of spots) {
        const d = gap(from, to);
        if (d > 26 && d < 460) ways.push({ from, to: { x: to.x, z: to.z }, d });
      }
  }
  ways.sort((p, q) => p.d - q.d);
  for (const w of ways.slice(0, 60)) {
    if (!sim.preview({ type: 'buildRoad', road: 'street', points: [w.from, w.to] }).ok) continue;
    const way = lay(sim, 'street', w.from, w.to);
    if (way.length) return { pier, segs: [...segs, ...way] };
  }
  return takeUp(sim, segs, pier);
}

/** How far a site is from the nearest of these roads, or Infinity where its street can't be laid. */
export function fromRoads(sim: Sim, site: PierSite, segs: readonly number[]): number {
  let d = Infinity;
  for (const id of segs) d = Math.min(d, sim.net.curve(id).project(site.mid).d);
  if (d > 420) return Infinity;
  const street = { type: 'buildRoad' as const, road: 'street' as const, points: [site.a, site.b] };
  return sim.preview(street).ok ? d : Infinity;
}

/**
 * Pairs of sites a ferry could sail between, one on this side, `home` m from the nearest road there, and one on
 * another piece of land: the best for each site over there, best first.
 */
export function crossings(
  sites: readonly PierSite[],
  home: (s: PierSite) => number,
  isle: number,
): { from: PierSite; to: PierSite; cost: number }[] {
  const here = sites
    .filter((s) => s.piece !== isle)
    .map((from) => ({ from, inland: home(from) }))
    .filter((x) => x.inland < Infinity);
  const out: { from: PierSite; to: PierSite; cost: number }[] = [];
  for (const to of sites) {
    if (to.piece !== isle) continue;
    let best: (typeof out)[number] | null = null;
    for (const { from, inland } of here) {
      const over = gap(from.landing, to.landing);
      if (over < 60 || over > 1_100) continue;
      // (Facing each other, and near a street on this side.)
      const facing =
        ((to.landing.x - from.landing.x) * from.out.x + (to.landing.z - from.landing.z) * from.out.z) / over;
      const cost = over + inland * 1.5 - facing * 60;
      if (!best || cost < best.cost) best = { from, to, cost };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => a.cost - b.cost);
}

/** The way inland from a pier with the most room for streets, up to `most` m of it, and how far it goes. */
export function inland(sim: Sim, site: PierSite, most = 400): { u: Vec2; reach: number } {
  let best = { u: { x: -site.out.x, z: -site.out.z }, reach: 0 };
  for (const turn of [0, 0.3, -0.3, 0.6, -0.6]) {
    const [c, s] = [DMath.cos(turn), DMath.sin(turn)];
    const u = { x: -site.out.x * c + site.out.z * s, z: -site.out.z * c - site.out.x * s };
    const reach = dryAhead(sim, site.mid, u, most);
    if (reach > best.reach + 40 * Math.abs(turn)) best = { u, reach };
  }
  return best;
}

/** The first streets of a place over the water: one inland from its pier, and others across it. */
export function firstStreets(sim: Sim, site: PierSite, most = 400): number[] {
  const { u, reach } = inland(sim, site, most);
  const across = { x: -u.z, z: u.x };
  const p = (d: number, k = 0): Vec2 => ({
    x: site.mid.x + u.x * d + across.x * k,
    z: site.mid.z + u.z * d + across.z * k,
  });
  let long = reach;
  let segs: number[] = [];
  for (; long >= 80 && !segs.length; long -= 40) segs = lay(sim, 'street', site.mid, p(long));
  if (!segs.length) return segs;
  for (let d = 80; d <= long + 40; d += 80)
    for (const way of [1, -1]) {
      let k = dryAhead(sim, p(d), { x: across.x * way, z: across.z * way }, 200);
      for (; k >= 48; k -= 48) {
        const side = lay(sim, 'street', p(d), p(d, k * way));
        segs.push(...side);
        if (side.length) break;
      }
    }
  return segs;
}

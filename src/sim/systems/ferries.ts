import { FERRY } from '../../data/waterLife';
import { HEIGHT_RES, HEIGHT_STEP } from '../../data/world';
import { DMath } from '../dmath';
import { pointRectDistance, type ORect, type Vec2 } from '../geom';
import type { Sim } from '../sim';
import { deckAt } from '../world/bridge';
import { WATERFRONT, awayDir, berth, civicDef, civicOnline, civicRect, type Civic } from '../world/civic';
import type { BusLine } from './transit';

/**
 * Ferries (City Life, feature 4; docs/plans/city-life-parts.md): a transit mode of their own.
 *
 * Nothing of theirs is saved beside what trains have. A pier is a civic building (`CivicDef.ferry`), its
 * lines are worked out from the piers and the water as a train's are from its stations (`trainLines`), and
 * the riders of a line go in `TransitState.riders` and `load` under its first pier's id. A line has no road
 * under it: `legs` is empty and `path` is its way over the water, which `stopDist` is measured along.
 *
 * The way is found on the height samples (8 m apart), on whole numbers alone: a boat may be where the
 * ground is `FERRY.depth` down, keeps off the shore where there is room to, goes round whatever stands in
 * the water, and passes a bridge through the middle of a span, square to it. Then the way is pulled
 * straight and its corners are rounded, checking the water under every metre of it again.
 */

/** Piers in service (or, `built`, every one that stands), in id order, each with the water its boats call at. */
export function ferryPiers(sim: Sim, built = false): { civic: Civic; landing: Vec2 }[] {
  const out: { civic: Civic; landing: Vec2 }[] = [];
  for (const c of sim.state.civics.values()) {
    if (!civicDef(c).ferry || (!built && !civicOnline(c))) continue;
    const landing = pierLanding(sim, c);
    if (landing) out.push({ civic: c, landing });
  }
  return out.sort((a, b) => a.civic.id - b.civic.id);
}

export type Site = Pick<Civic, 'x' | 'z' | 'angle' | 'side' | 'def'>;
type HeightAt = (x: number, z: number) => number;

/**
 * Where a boat meets a pier (`landing`: water deep enough for it, straight out from the pier's end if there
 * is some), and how much further out its middle lies there (`lie`). The page puts the floating stage by it.
 */
export function pierBerth(h: HeightAt, c: Site): { landing: Vec2; lie: number } | null {
  const def = civicDef(c as Civic);
  const away = awayDir(c.angle, c.side);
  const { from, to, step, depth } = WATERFRONT.pier;
  for (const u of [0, -0.35, 0.35])
    for (let d = from; d <= to; d += step) {
      const landing = {
        x: c.x + away.x * (def.d / 2 + d) + DMath.cos(c.angle) * def.w * u,
        z: c.z + away.z * (def.d / 2 + d) + DMath.sin(c.angle) * def.w * u,
      };
      if (h(landing.x, landing.z) > depth) continue;
      let lie = FERRY.stand;
      while (lie > 0 && !deep(h, landing, { x: landing.x + away.x * lie, z: landing.z + away.z * lie }))
        lie -= 2;
      return { landing, lie };
    }
  return null;
}

/** Where a boat meets a pier. */
export function pierLanding(sim: Sim, c: Site): Vec2 | null {
  return pierBerth((x, z) => sim.terrain.heightAt(x, z), c)?.landing ?? null;
}

/** Is it deep enough for a boat all the way from a to b? */
function deep(h: HeightAt, a: Vec2, b: Vec2): boolean {
  const n = Math.max(1, Math.ceil(DMath.hypot(b.x - a.x, b.z - a.z) / 3));
  for (let k = 0; k <= n; k++)
    if (h(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n) > FERRY.depth) return false;
  return true;
}

// ---------------------------------------------------------------- the water

const N = HEIGHT_RES;
const SIZE = N * N;
/** How far a boat can tell it is from the edge of the deep water, in samples. */
const CLEAR = 6;
/** What a step of one sample costs at each distance from the edge (a diagonal, seven fifths of it): the middle is best. */
const STEP = Int32Array.from([0, 40, 26, 18, 13, 11, 10, 10]);
const SLANT = STEP.map((c) => Math.round((c * 7) / 5));
/** One sample's step in open water, the unit distances are read back in. */
const OPEN = STEP[CLEAR + 1]!;
/** The longest a way between two piers may be: `FERRY.maxLeg` of open water. */
const LIMIT = Math.round((FERRY.maxLeg / HEIGHT_STEP) * OPEN);
/** Costs are whole numbers under `BUCKETS`, so the queue is a ring of buckets. */
const BUCKETS = 512;

/** A bridge's span boats may pass: in at one end, under its middle, out at the other, all in a line. */
interface Gate {
  a: Vec2;
  b: Vec2;
  /** The samples nearest the two ends. */
  na: number;
  nb: number;
}

interface Sea {
  /** For every sample: 0 where no boat goes, else 1 + how many samples it is from the edge of where they do (to `CLEAR`). */
  clear: Uint8Array;
  gates: Gate[];
  /** The works on a bank that stand out in it: a boat keeps off those by its own pier too. */
  works: ORect[];
}

const nodeAt = (x: number, z: number): number => {
  const i = Math.max(0, Math.min(N - 1, Math.round(x / HEIGHT_STEP)));
  const j = Math.max(0, Math.min(N - 1, Math.round(z / HEIGHT_STEP)));
  return j * N + i;
};
const pointOf = (n: number): Vec2 => ({ x: (n % N) * HEIGHT_STEP, z: Math.floor(n / N) * HEIGHT_STEP });

/** Do works on a bank reach out to where boats go? (Built past a street's end they do: a ferry sailed through one.) */
function wadesOut(sim: Sim, c: Civic): boolean {
  const away = awayDir(c.angle, c.side);
  const half = civicDef(c).d / 2;
  return sim.terrain.heightAt(c.x + away.x * half, c.z + away.z * half) <= FERRY.depth;
}

/** Civic buildings that stand in the water: a boat goes round them, and round what lies off their quay. */
function inTheWater(sim: Sim): Civic[] {
  const out: Civic[] = [];
  for (const c of sim.state.civics.values()) {
    const d = civicDef(c);
    if (d.waterfront || d.seaport || (d.bank && wadesOut(sim, c))) out.push(c);
  }
  return out.sort((a, b) => a.id - b.id);
}

/** Is a boat clear of the works that stand out in the water? (Half its width, and a little.) */
const offWorks = (works: readonly ORect[], x: number, z: number): boolean =>
  !works.some((r) => pointRectDistance({ x, z }, r) < 4);

/** Roads and railways that cross water, in id order. */
function bridges(sim: Sim): number[] {
  const out: number[] = [];
  for (const id of sim.state.net.segments.keys()) if (sim.deck(id)) out.push(id);
  return out.sort((a, b) => a - b);
}

/** How far off its back edge a building keeps the water for itself (m): the marina's berths, a pier's landing. */
function reachOf(sim: Sim, c: Civic): number {
  const d = civicDef(c);
  if (d.leisure?.kind === 'marina') return FERRY.marina;
  // A container ship lies along a seaport's berth half the day: round the far side of it.
  if (d.seaport) {
    const b = berth(sim, c);
    return b ? DMath.hypot(b.x - c.x, b.z - c.z) - d.d / 2 + FERRY.ship : FERRY.berth;
  }
  const at = d.waterfront === 'pier' ? pierLanding(sim, c) : null;
  return at ? DMath.hypot(at.x - c.x, at.z - c.z) - d.d / 2 + FERRY.berth / 2 : FERRY.berth;
}

function survey(sim: Sim, quays: Civic[], spans: number[]): Sea {
  const h = sim.terrain.heights;
  const clear = new Uint8Array(SIZE);
  for (let n = 0; n < SIZE; n++) clear[n] = h[n]! <= FERRY.depth ? CLEAR + 1 : 0;
  // The map's own edge is no way through: what is past it isn't known here.
  for (let k = 0; k < N; k++) clear[k] = clear[SIZE - 1 - k] = clear[k * N] = clear[k * N + N - 1] = 0;
  const wall = (x: number, z: number, r: number, inside: (dx: number, dz: number) => boolean) => {
    const i0 = Math.max(0, Math.ceil((x - r) / HEIGHT_STEP));
    const i1 = Math.min(N - 1, Math.floor((x + r) / HEIGHT_STEP));
    const j0 = Math.max(0, Math.ceil((z - r) / HEIGHT_STEP));
    const j1 = Math.min(N - 1, Math.floor((z + r) / HEIGHT_STEP));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        if (inside(i * HEIGHT_STEP - x, j * HEIGHT_STEP - z)) clear[j * N + i] = 0;
  };
  for (const c of quays) {
    const d = civicDef(c);
    const away = awayDir(c.angle, c.side);
    // (Boats pass a pump closer by: with a few on either bank there is little enough river left.)
    const off = d.bank ? HEIGHT_STEP : FERRY.berth;
    const hw = d.w / 2 + off;
    const back = d.d / 2 + (d.bank ? off : reachOf(sim, c));
    wall(c.x, c.z, DMath.hypot(hw, back) + HEIGHT_STEP, (dx, dz) => {
      const out = dx * away.x + dz * away.z;
      const along = dx * away.z - dz * away.x;
      return out <= back && out >= -d.d / 2 && Math.abs(along) <= hw;
    });
  }
  const gates: Gate[] = [];
  for (const id of spans) {
    const deck = sim.deck(id)!;
    const curve = sim.net.curve(id);
    const off = sim.net.halfWidth(id) + FERRY.berth;
    for (let s = 0; s <= curve.length; s += HEIGHT_STEP / 2) {
      const p = curve.pointAt(s);
      wall(p.x, p.z, off, (dx, dz) => dx * dx + dz * dz <= off * off);
    }
    // Its piers stand 24 m apart from 12 m in (`buildBridgeStructure`): boats pass midway between two.
    for (let s = 24; s <= curve.length - 24; s += 24) {
      if (Math.min(deckAt(deck, s - 12), deckAt(deck, s), deckAt(deck, s + 12)) < FERRY.headroom) continue;
      const p = curve.pointAt(s);
      const t = curve.tangentAt(s);
      const end = (k: number): Vec2 => ({ x: p.x - t.z * k, z: p.z + t.x * k });
      let deep = true;
      const reach = off + HEIGHT_STEP;
      for (let k = -reach; k <= reach && deep; k += 4) {
        const q = end(k);
        deep = sim.terrain.heightAt(q.x, q.z) <= FERRY.depth;
      }
      if (deep) gates.push({ a: end(-reach), b: end(reach), na: -1, nb: -1 });
    }
  }
  // How far each sample is from the edge, there and back over the grid.
  for (let j = 1; j < N - 1; j++)
    for (let i = 1; i < N - 1; i++) {
      const n = j * N + i;
      const c = clear[n]!;
      if (c)
        clear[n] = Math.min(
          c,
          1 + Math.min(clear[n - 1]!, clear[n - N - 1]!, clear[n - N]!, clear[n - N + 1]!),
        );
    }
  for (let j = N - 2; j > 0; j--)
    for (let i = N - 2; i > 0; i--) {
      const n = j * N + i;
      const c = clear[n]!;
      if (c)
        clear[n] = Math.min(
          c,
          1 + Math.min(clear[n + 1]!, clear[n + N + 1]!, clear[n + N]!, clear[n + N - 1]!),
        );
    }
  const works = quays.filter((c) => civicDef(c).bank).map((c) => civicRect(c));
  const sea: Sea = { clear, gates: [], works };
  for (const g of gates) {
    const na = wetNode(sim, clear, g.a);
    const nb = wetNode(sim, clear, g.b);
    // (Two bridges side by side: the far end of one gate may be under the next bridge.)
    if (na >= 0 && nb >= 0) sea.gates.push({ ...g, na, nb });
  }
  return sea;
}

/** The nearest sample a boat may be at, no more than two from a point and with clear water between, or -1. */
function wetNode(sim: Sim, clear: Uint8Array, p: Vec2): number {
  const n0 = nodeAt(p.x, p.z);
  let best = -1;
  let bd = Infinity;
  for (let dj = -2; dj <= 2; dj++)
    for (let di = -2; di <= 2; di++) {
      const n = n0 + dj * N + di;
      if (n < 0 || n >= SIZE || !clear[n]) continue;
      const q = pointOf(n);
      const d = DMath.hypot(q.x - p.x, q.z - p.z);
      // A little further for more room round it.
      const cost = d + (CLEAR - clear[n]!) * 2;
      if (cost < bd && deepBetween(sim, p, q)) {
        bd = cost;
        best = n;
      }
    }
  return best;
}

const deepBetween = (sim: Sim, a: Vec2, b: Vec2): boolean => deep((x, z) => sim.terrain.heightAt(x, z), a, b);

/** A pier as boats see it: where they lie, where they turn off for it, and the sample they reach it from. */
interface Stand {
  civic: Civic;
  /** The middle of a boat at the pier. */
  at: Vec2;
  /** Straight out from it, where a boat is clear of the pier. */
  off: Vec2;
  node: number;
}

function standOf(sim: Sim, { clear, works }: Sea, civic: Civic, landing: Vec2): Stand | null {
  const away = awayDir(civic.angle, civic.side);
  const out = (d: number): Vec2 => ({ x: landing.x + away.x * d, z: landing.z + away.z * d });
  const lie = pierBerth((x, z) => sim.terrain.heightAt(x, z), civic)?.lie ?? 0;
  // It turns off where it has the most room: well out to sea, or in the middle of a river.
  let best: Stand | null = null;
  let most = -Infinity;
  for (let d = lie; d <= lie + FERRY.approach; d += 4) {
    if (!deepBetween(sim, landing, out(d))) break;
    // (Nor as far as a pump on the other bank: it sailed into that, round behind it and back.)
    if (d > lie && !offWorks(works, out(d).x, out(d).z)) break;
    const node = wetNode(sim, clear, out(d));
    if (node < 0) continue;
    // (But never at the pier's very end: it needs a boat's length to turn in.)
    const room = clear[nodeAt(out(d).x, out(d).z)]! * 6 - (d - lie) * 0.2 + Math.min(16, d - lie);
    if (room <= most) continue;
    most = room;
    best = { civic, at: out(lie), off: out(d), node };
  }
  return best;
}

// ---------------------------------------------------------------- the way

/** What it costs to get to each sample from the pier last spread from; `FAR` where nothing got to. */
const cost = new Int16Array(SIZE);
const FAR = 0x7fff;
/** The step each sample was come to by: 1 + its place in `STEPS`, `ANY` from a bridge's span or at the start, or `RUN`. */
const by = new Uint8Array(SIZE);
const ANY = 0;
/** Come to in a straight run over open water: gone on from already, so never put down to be looked at. */
const RUN = 9;
/** One step, in the order they are looked at: west, east, north, south, then the corners between them. */
const STEPS = [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1] as const;
/** The samples waiting at each cost: a chain through `next` and `prev` from its `head`. */
const head = new Int32Array(LIMIT + BUCKETS + 1).fill(-1);
const next = new Int32Array(SIZE);
const prev = new Int32Array(SIZE);
/** Samples a straight run goes at most: its cost stays inside `BUCKETS` of where it set off. */
const FURTHEST = 32;

/** The water as a search looks at it: how clear each sample is (`Sea.clear`, 0 to 7), and these. */
const chart = new Uint8Array(SIZE);
const ROOM = 7;
/** Out in the open: a step to any sample round it costs the same. */
const WIDE = 8;
/** A bridge's span begins here, or a pier looked for is here: a run stops at either. */
const SPAN = 16;
const END = 32;

/** Samples joined by a bridge's span, and what passing it costs: both ways, in the order they are looked at. */
interface Span {
  from: number;
  to: number;
  cost: number;
}

/** Put a sea and its piers on the chart. */
function draw(sea: Sea, stands: readonly Stand[]): Span[] {
  const { clear } = sea;
  for (let n = 0; n < SIZE; n++) chart[n] = clear[n] === CLEAR + 1 ? clear[n]! | WIDE : clear[n]!;
  for (const s of stands) chart[s.node] = clear[s.node]!;
  return sea.gates.flatMap((g) => {
    const c = Math.min(
      BUCKETS - 1,
      Math.round((DMath.hypot(g.b.x - g.a.x, g.b.z - g.a.z) / HEIGHT_STEP) * OPEN * 1.5),
    );
    for (const n of [g.na, g.nb]) chart[n] = clear[n]! | SPAN;
    return [
      { from: g.na, to: g.nb, cost: c },
      { from: g.nb, to: g.na, cost: c },
    ];
  });
}

/** Take a sample out of the chain it waits in. */
function unchain(m: number): void {
  const p = prev[m]!;
  const x = next[m]!;
  if (p >= 0) next[p] = x;
  else head[cost[m]!] = x;
  if (x >= 0) prev[x] = p;
}

/** Sample `m` can be had for `t`: put it down to be looked at when the search gets to that cost. */
function reach(m: number, t: number, step: number): void {
  const was = cost[m]!;
  if (t >= was) return;
  if (was !== FAR && by[m] !== RUN) unchain(m);
  cost[m] = t;
  by[m] = step;
  const h = head[t]!;
  next[m] = h;
  prev[m] = -1;
  if (h >= 0) prev[h] = m;
  head[t] = m;
}

/** Straight on from `n`, which was had for `t`: step `k` + 1 of `STEPS`, `d` samples on, as far as the water is open. */
function run(n: number, t: number, d: number, k: number): void {
  let m = n + d;
  let c = t + OPEN;
  let w = chart[m]!;
  for (let i = 0; w & WIDE && i < FURTHEST; i++) {
    const was = cost[m]!;
    if (c >= was) return;
    if (was !== FAR && by[m] !== RUN) unchain(m);
    cost[m] = c;
    by[m] = RUN;
    m += d;
    c += OPEN;
    w = chart[m]!;
  }
  if (w) reach(m, c - OPEN + STEP[w & ROOM]!, k);
}

/** Beside a straight step `d` to `n`: the sample `s` to one side of it (step `side`), and the corner between (`k`). */
function beside(n: number, t: number, d: number, s: number, side: number, k: number): void {
  const x = chart[n + s]! & ROOM;
  if (!x) return;
  const m = chart[n + d]! && chart[n + s + d]! & ROOM;
  if (!chart[n + s - d]) reach(n + s, t + STEP[x]!, side);
  else if (SLANT[x]! + STEP[m]! <= STEP[chart[n]! & ROOM]! + SLANT[m]!) return;
  if (m) reach(n + s + d, t + SLANT[m]!, k);
}

/** What step `k` of `STEPS` costs from sample `n`, or 0 where it can't be taken. */
function stepFrom(n: number, k: number): number {
  const into = chart[n + STEPS[k]!]! & ROOM;
  if (!chart[n] || !into) return 0;
  if (k < 4) return STEP[into]!;
  // (A corner is cut only where both sides of it are water too.)
  return chart[n + (k < 6 ? -N : N)]! && chart[n + (k % 2 ? 1 : -1)]! ? SLANT[into]! : 0;
}

/**
 * What the cheapest way from sample `start` costs to every sample nearer than the last of `ends`, or than
 * `limit` (Dijkstra over whole numbers, with a chain of samples for each cost).
 *
 * Only the steps that can matter are looked at. Come to from the west, a sample's neighbours to the north are
 * had for less straight from that one in the west, by the corner (while there is water at the corner); come to
 * by a corner, it is no use turning back on itself. What is left is one to three steps of the eight, and out
 * in the open a straight run that needs no looking at until it ends. That holds because a step costs what the
 * sample it goes to costs, and those side by side are never more than one apart in `clear`; the costs come out
 * the same as if every step were looked at (`tests/ferryWays.test.ts` does).
 */
function spread(spans: readonly Span[], start: number, ends: readonly number[], limit: number): void {
  let left = 0;
  for (const e of ends)
    if (!(chart[e]! & END)) {
      chart[e]! |= END;
      left++;
    }
  cost.fill(FAR);
  reach(start, 0, ANY);
  for (let at = 0; at <= limit && left; at++)
    for (let n = head[at]!; n >= 0; n = head[at]!) {
      const x = next[n]!;
      head[at] = x;
      if (x >= 0) prev[x] = -1;
      const w = chart[n]!;
      if (w & (END | SPAN)) {
        if (w & END) {
          chart[n] = w & ~END;
          if (!--left) break;
        }
        if (w & SPAN) for (const s of spans) if (s.from === n) reach(s.to, at + s.cost, ANY);
      }
      const how = by[n]!;
      if (how > 4) {
        // Come to by a corner: straight on to either side of it, and on by the next.
        const di = how & 1 ? -1 : 1;
        const dj = how < 7 ? -N : N;
        run(n, at, di, di < 0 ? 1 : 2);
        run(n, at, dj, dj < 0 ? 3 : 4);
        const m = chart[n + di + dj]! & ROOM;
        if (m && chart[n + di] && chart[n + dj]) reach(n + di + dj, at + SLANT[m]!, how);
      } else if (how === ANY) {
        for (let k = 0; k < STEPS.length; k++) {
          const c = stepFrom(n, k);
          if (c) reach(n + STEPS[k]!, at + c, k + 1);
        }
      } else {
        // Straight on, and by the corners ahead where they aren't had for less.
        const d = STEPS[how - 1]!;
        run(n, at, d, how);
        if (w & WIDE) continue;
        if (how < 3) {
          beside(n, at, d, -N, 3, how + 4);
          beside(n, at, d, N, 4, how + 6);
        } else {
          beside(n, at, d, -1, 1, how * 2 - 1);
          beside(n, at, d, 1, 2, how * 2);
        }
      }
    }
  // Those still waiting are left there: their chains are taken down for the next search.
  head.fill(-1);
  if (!left) return;
  // A pier just past the limit counts, as it was seen from within it.
  for (const e of ends) {
    chart[e]! &= ~END;
    if (cost[e]! <= limit) continue;
    let c = FAR;
    for (let k = 0; k < STEPS.length; k++) {
      const s = stepFrom(e - STEPS[k]!, k);
      if (s && cost[e - STEPS[k]!]! <= limit) c = Math.min(c, cost[e - STEPS[k]!]! + s);
    }
    for (const s of spans) if (s.to === e && cost[s.from]! <= limit) c = Math.min(c, cost[s.from]! + s.cost);
    cost[e] = c;
  }
}

/** Where each sample of the way last traced was come to from (-1: not worked out yet), and by which step. */
const from = new Int32Array(SIZE);
const step = new Uint16Array(SIZE);

/**
 * The way last spread, as samples from its start to `end`, or null. Of ways that cost the same it is the one
 * found first by a search that looks at every step in order and at each cost's samples in the order they were
 * come to: so it is the same way in every browser, and the way boats have always gone.
 */
function trace(spans: readonly Span[], start: number, end: number, limit: number): number[] | null {
  if (cost[end] === FAR) return null;
  from.fill(-1);
  /** Was `a` looked at before `b`? By what they cost, then by who came to them first. */
  const sooner = (a: number, b: number): boolean => {
    while (cost[a] === cost[b]) {
      const pa = cameFrom(a);
      const pb = cameFrom(b);
      if (pa === pb) return step[a]! < step[b]!;
      a = pa;
      b = pb;
    }
    return cost[a]! < cost[b]!;
  };
  const cameFrom = (m: number): number => {
    if (from[m]! >= 0) return from[m]!;
    let best = -1;
    let how = 0;
    const offer = (n: number, c: number, k: number) => {
      if (!c || cost[n]! > limit || cost[n]! + c !== cost[m]!) return;
      if (best >= 0 && (n === best || !sooner(n, best))) return;
      best = n;
      how = k;
    };
    for (let k = 0; k < STEPS.length; k++) offer(m - STEPS[k]!, stepFrom(m - STEPS[k]!, k), k);
    if (chart[m]! & SPAN)
      for (let k = 0; k < spans.length; k++)
        if (spans[k]!.to === m) offer(spans[k]!.from, spans[k]!.cost, STEPS.length + k);
    from[m] = best;
    step[m] = how;
    return best;
  };
  const out: number[] = [end];
  for (let n = end; n !== start;) out.push((n = cameFrom(n)));
  return out.reverse();
}

const clearAt = (sea: Sea, x: number, z: number): number => sea.clear[nodeAt(x, z)]!;

/**
 * A straight way from a to b that keeps `least` clear of everything (a sample's worth: `clear`), but for
 * the water close by one of `homes`, the piers it goes between: others keep out of that, not its own boats.
 */
function open(sim: Sim, sea: Sea, a: Vec2, b: Vec2, least: number, homes: readonly Vec2[] = []): boolean {
  const n = Math.max(1, Math.ceil(DMath.hypot(b.x - a.x, b.z - a.z) / 5));
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n;
    const z = a.z + ((b.z - a.z) * k) / n;
    const room = clearAt(sea, x, z);
    if (room < least && !homes.some((h) => DMath.hypot(x - h.x, z - h.z) < FERRY.approach)) return false;
    if (room < least && !offWorks(sea.works, x, z)) return false;
    // (Two samples from the edge, all the ground round here is deep.)
    if (room < 2 && sim.terrain.heightAt(x, z) > FERRY.depth) return false;
  }
  return true;
}

/** Pull a stretch of samples straight between two fixed points: its corners. */
function pull(sim: Sim, sea: Sea, a: Vec2, nodes: number[], b: Vec2): Vec2[] {
  const pts = [a, ...nodes.map(pointOf), b];
  const room = [CLEAR + 1, ...nodes.map((n) => sea.clear[n]!), CLEAR + 1];
  const out: Vec2[] = [];
  let i = 0;
  while (i < pts.length - 1) {
    // The furthest point in sight, no nearer the shore on the way there than the way found goes (or than
    // three samples, where that has more room).
    let least = 4;
    const need = [least];
    for (let k = i + 1; k < pts.length; k++) need.push((least = Math.min(least, room[k]!)));
    let j = pts.length - 1;
    const stride = Math.max(1, Math.floor((j - i) / 48));
    while (j > i + 1 && !open(sim, sea, pts[i]!, pts[j]!, need[j - i]!)) j = Math.max(i + 1, j - stride);
    if (j < pts.length - 1) out.push(pts[j]!);
    i = j;
  }
  return out;
}

/**
 * Round the corners of a way: each is swept round as wide as the straights beside it and the water allow.
 * `keep` marks points it must go straight through (a bridge's span).
 */
function round(sim: Sim, sea: Sea, pts: Vec2[], keep: ReadonlySet<Vec2>): Vec2[] {
  const out: Vec2[] = [pts[0]!];
  const len = (k: number) => DMath.hypot(pts[k + 1]!.x - pts[k]!.x, pts[k + 1]!.z - pts[k]!.z);
  for (let i = 1; i + 1 < pts.length; i++) {
    const p = pts[i]!;
    const a = pts[i - 1]!;
    const b = pts[i + 1]!;
    const la = len(i - 1) || 1;
    const lb = len(i) || 1;
    // Into a span and out of it straight: the curve ends short of it.
    const straightA = keep.has(p) && keep.has(a);
    const straightB = keep.has(p) && keep.has(b);
    let cut = Math.min(FERRY.turn, i === 1 ? la * 0.9 : la / 2, i === pts.length - 2 ? lb * 0.9 : lb / 2);
    if (straightA || straightB) cut = Math.min(cut, FERRY.berth);
    let arc: Vec2[] = [p];
    for (; cut >= 4; cut *= 0.7) {
      const s = { x: p.x + ((a.x - p.x) / la) * cut, z: p.z + ((a.z - p.z) / la) * cut };
      const e = { x: p.x + ((b.x - p.x) / lb) * cut, z: p.z + ((b.z - p.z) / lb) * cut };
      const n = Math.max(4, Math.ceil(cut / 5));
      const list: Vec2[] = [];
      // (Close to its pier it is inside what others keep clear of: the depth alone counts.)
      const least = i === 1 || i === pts.length - 2 ? 0 : Math.min(2, clearAt(sea, p.x, p.z));
      let good = true;
      for (let k = 0; k <= n && good; k++) {
        const t = k / n;
        const u = 1 - t;
        const q = {
          x: u * u * s.x + 2 * u * t * p.x + t * t * e.x,
          z: u * u * s.z + 2 * u * t * p.z + t * t * e.z,
        };
        good =
          sim.terrain.heightAt(q.x, q.z) <= FERRY.depth &&
          clearAt(sea, q.x, q.z) >= least &&
          offWorks(sea.works, q.x, q.z);
        list.push(q);
      }
      if (good) {
        arc = list;
        break;
      }
    }
    out.push(...arc);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** A way as points no more than `gap` metres apart, to the centimetre. */
function evenly(pts: Vec2[], gap: number): Vec2[] {
  const cm = (v: number) => Math.round(v * 100) / 100;
  const out: Vec2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1];
    out.push({ x: cm(a.x), z: cm(a.z) });
    if (!b) break;
    const n = Math.ceil(DMath.hypot(b.x - a.x, b.z - a.z) / gap);
    for (let k = 1; k < n; k++)
      out.push({ x: cm(a.x + ((b.x - a.x) * k) / n), z: cm(a.z + ((b.z - a.z) * k) / n) });
  }
  // (Corners a centimetre apart say nothing.)
  return out.filter((p, i) => !i || DMath.hypot(p.x - out[i - 1]!.x, p.z - out[i - 1]!.z) > 0.05);
}

/** The way a boat goes from one pier to another over the samples found, smooth. */
function wayBetween(sim: Sim, sea: Sea, a: Stand, b: Stand, nodes: number[]): Vec2[] {
  // Split at the spans it goes under: those are fixed.
  const keep = new Set<Vec2>();
  const pts: Vec2[] = [a.at, a.off];
  let start = 0;
  let last = a.off;
  for (let k = 0; k + 1 < nodes.length; k++) {
    if (isNeighbour(nodes[k]!, nodes[k + 1]!)) continue;
    const g = sea.gates.find(
      (x) => (x.na === nodes[k] && x.nb === nodes[k + 1]) || (x.nb === nodes[k] && x.na === nodes[k + 1]),
    );
    if (!g) continue;
    const [p, q] = g.na === nodes[k] ? [g.a, g.b] : [g.b, g.a];
    pts.push(...pull(sim, sea, last, nodes.slice(start, k + 1), p), p, q);
    keep.add(p).add(q);
    last = q;
    start = k + 1;
  }
  pts.push(...pull(sim, sea, last, nodes.slice(start), b.off), b.off, b.at);
  return evenly(round(sim, sea, trim(sim, sea, pts, keep), keep), 8);
}

/** Drop the corners that are only a step from the next: the sample beside a pier's turn-off sent the boat back on itself. */
function trim(sim: Sim, sea: Sea, pts: Vec2[], keep: ReadonlySet<Vec2>): Vec2[] {
  const gap = (a: Vec2, b: Vec2) => DMath.hypot(a.x - b.x, a.z - b.z);
  const out = pts.filter((p, i) => !i || gap(p, pts[i - 1]!) > 0.5);
  const homes = [out[1]!, out[out.length - 2]!];
  for (let i = 2; i < out.length - 2;) {
    const p = out[i]!;
    const a = out[i - 1]!;
    const b = out[i + 1]!;
    const ga = gap(a, p);
    const gb = gap(p, b);
    if (keep.has(p) || Math.min(ga, gb) >= 24) {
      i++;
      continue;
    }
    if (open(sim, sea, a, b, 1, homes)) {
      out.splice(i, 1);
      continue;
    }
    // Too narrow to miss it out: turn a little sooner (or later), where the straight beside it is long.
    const [far, near, long] = gb < ga ? [a, b, ga] : [b, a, gb];
    if (long > 70) {
      const q = { x: p.x + ((far.x - p.x) / long) * 45, z: p.z + ((far.z - p.z) / long) * 45 };
      if (open(sim, sea, q, near, 1, homes)) out[i] = q;
    }
    i++;
  }
  return out;
}

const isNeighbour = (a: number, b: number): boolean =>
  Math.abs((a % N) - (b % N)) <= 1 && Math.abs(Math.floor(a / N) - Math.floor(b / N)) <= 1;

// ---------------------------------------------------------------- the lines

/** One line's course: its piers in order, the way past them all, and where along it each is. */
export interface FerryWay {
  piers: Civic[];
  path: Vec2[];
  dist: number[];
}

/** The ways of the last few calls: boats run between the piers in service, and roads are joined by all that stand. */
const ways = new WeakMap<Sim, Map<string, FerryWay[]>>();

/**
 * The ways boats go, a line for each water with two piers or more. Kept until the ground, a pier, a bridge
 * or something else that stands in the water changes: finding them is dear, and lines are worked out again
 * every round of traffic.
 */
export function ferryWays(sim: Sim, built = false): FerryWay[] {
  const piers = ferryPiers(sim, built);
  if (piers.length < 2) return [];
  const quays = inTheWater(sim);
  const spans = bridges(sim);
  const at = (c: Civic) => `${c.id}:${c.x}:${c.z}:${c.angle}:${c.side}`;
  const key = `${sim.terrainEdits}|${piers.map((p) => p.civic.id).join()}|${quays.map(at).join()}|${spans.map((id) => `${id}:${sim.state.net.segments.get(id)!.type}`).join()}`;
  let had = ways.get(sim);
  if (!had) ways.set(sim, (had = new Map()));
  const same = had.get(key);
  if (same) return same;
  let found = findWays(sim, piers, survey(sim, quays, spans));
  // Works never part piers that boats would go between without them: the way is a little dearer beside each, and a
  // pump by a long crossing would have cut off the town at the far end.
  const rest = quays.filter((c) => !civicDef(c).bank);
  if (rest.length < quays.length && joined(found) < (piers.length * (piers.length - 1)) / 2) {
    const past = findWays(sim, piers, survey(sim, rest, spans));
    if (joined(past) > joined(found)) found = past;
  }
  if (had.size > 1) had.delete(had.keys().next().value!);
  had.set(key, found);
  return found;
}

/** How many pairs of piers have boats between them. */
const joined = (found: readonly FerryWay[]): number =>
  found.reduce((n, w) => n + (w.piers.length * (w.piers.length - 1)) / 2, 0);

function findWays(sim: Sim, piers: { civic: Civic; landing: Vec2 }[], sea: Sea): FerryWay[] {
  const stands: Stand[] = [];
  for (const p of piers) {
    const s = standOf(sim, sea, p.civic, p.landing);
    if (s) stands.push(s);
  }
  const n = stands.length;
  // From each pier to every later one: how far.
  const far = new Float64Array(n * n).fill(Infinity);
  const spans = draw(sea, stands);
  for (let a = 0; a + 1 < n; a++) {
    spread(
      spans,
      stands[a]!.node,
      stands.slice(a + 1).map((s) => s.node),
      LIMIT,
    );
    for (let b = a + 1; b < n; b++) {
      const c = cost[stands[b]!.node]!;
      if (c < FAR) far[a * n + b] = far[b * n + a] = c;
    }
  }
  /** The samples passed from one pier to another: found for the pairs a line goes between, from the first of the two. */
  const passed = (a: number, b: number): number[] | null => {
    const [p, q] = [stands[Math.min(a, b)]!.node, stands[Math.max(a, b)]!.node];
    spread(spans, p, [q], LIMIT);
    const w = trace(spans, p, q, LIMIT);
    return w && a > b ? w.reverse() : w;
  };
  const out: FerryWay[] = [];
  const done = new Set<number>();
  for (let first = 0; first < n; first++) {
    if (done.has(first)) continue;
    // Every pier its boats can get to, by way of others if need be.
    const group = [first];
    for (let k = 0; k < group.length; k++)
      for (let b = 0; b < n; b++) if (!group.includes(b) && far[group[k]! * n + b]! < Infinity) group.push(b);
    for (const g of group) done.add(g);
    if (group.length < 2) continue;
    const order = inOrder(group, (a, b) => far[a * n + b]!);
    const path: Vec2[] = [];
    const dist: number[] = [];
    let gone = 0;
    for (let k = 0; k < order.length; k++) {
      const a = order[k]!;
      const b = order[k + 1];
      if (b === undefined) {
        dist.push(gone);
        break;
      }
      const w = passed(a, b);
      if (!w) break;
      const way = wayBetween(sim, sea, stands[a]!, stands[b]!, w);
      dist.push(gone);
      for (let i = 1; i < way.length; i++)
        gone += DMath.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.z - way[i - 1]!.z);
      path.push(...(path.length ? way.slice(1) : way));
    }
    if (dist.length === order.length) out.push({ piers: order.map((i) => stands[i]!.civic), path, dist });
  }
  return out;
}

/**
 * The shortest way past them all, there being few: from each in turn to the nearest left, the best of those
 * with its crossings undone. The end with the lower number comes first.
 */
function inOrder(group: number[], far: (a: number, b: number) => number): number[] {
  const total = (o: number[]) => {
    let t = 0;
    for (let i = 1; i < o.length; i++) t += far(o[i - 1]!, o[i]!);
    return t;
  };
  let best = group;
  let least = Infinity;
  for (const start of group) {
    const left = group.filter((x) => x !== start);
    const o = [start];
    let t = 0;
    while (left.length) {
      const here = o[o.length - 1]!;
      let k = 0;
      let d = far(here, left[0]!);
      for (let i = 1; i < left.length; i++) {
        const e = far(here, left[i]!);
        if (e < d) {
          k = i;
          d = e;
        }
      }
      t += d;
      o.push(left.splice(k, 1)[0]!);
    }
    if (t < least) {
      least = t;
      best = o;
    }
  }
  /** What the way costs with the piers from `i` to `j` the other way round: only what is either side of them changes. */
  const turned = (i: number, j: number): number => {
    // (Two that can't get to each other straight: added up anew.)
    if (least === Infinity)
      return total([...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)]);
    let t = least;
    if (i > 0) t += far(best[i - 1]!, best[j]!) - far(best[i - 1]!, best[i]!);
    if (j + 1 < best.length) t += far(best[i]!, best[j + 1]!) - far(best[j]!, best[j + 1]!);
    return t;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < best.length - 1; i++)
      for (let j = i + 1; j < best.length; j++) {
        const t = turned(i, j);
        if (t < least) {
          best = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)];
          least = t;
          again = true;
        }
      }
  }
  return best[0]! <= best[best.length - 1]! ? best : [...best].reverse();
}

/** Seconds from a standstill at one pier to a standstill at the next, `m` metres on. */
export function ferrySeconds(m: number): number {
  return (m + 2 * Math.min(FERRY.ramp, m / 2)) / FERRY.speed;
}

/** Ferry lines, after the trains' in `computeLines`: one for each water with two piers or more, there and back. */
export function ferryLines(sim: Sim): BusLine[] {
  const out: BusLine[] = [];
  for (const way of ferryWays(sim)) {
    const stopTime: number[] = [0];
    let t: number = FERRY.dwell;
    for (let k = 1; k < way.dist.length; k++) {
      t += ferrySeconds(way.dist[k]! - way.dist[k - 1]!);
      stopTime.push(t);
      t += FERRY.dwell;
    }
    const loopTime = 2 * t;
    const first = civicDef(way.piers[0]!).ferry!;
    const funded = Math.max(
      1,
      Math.round(
        way.piers.reduce((n, c) => n + civicDef(c).ferry!.boats, 0) *
          Math.min(1.25, sim.fundingEff('transit')),
      ),
    );
    // (More piers, more places to load at once: a third or a fourth makes room for more boats.)
    const apart = (FERRY.minHeadway * 2) / way.piers.length;
    // (Over a narrow strait one boat is back sooner than that, and a third pier would have had everyone wait
    // longer for two: they come at least as often as that one did.)
    let back: number = FERRY.minHeadway;
    for (let k = 1; k < way.dist.length; k++)
      back = Math.min(back, 2 * (2 * FERRY.dwell + ferrySeconds(way.dist[k]! - way.dist[k - 1]!)));
    const wanted = way.piers.length > 2 && back < FERRY.minHeadway ? Math.ceil(loopTime / back) : 1;
    const boats = Math.max(1, Math.min(funded, Math.max(wanted, Math.floor(loopTime / apart))));
    out.push({
      mode: 'ferry',
      shuttle: true,
      depot: way.piers[0]!.id,
      stops: way.piers.map((c) => c.id),
      stopPos: way.piers.map((c) => ({ x: c.x, z: c.z })),
      legs: [],
      path: way.path,
      stopTime,
      stopDist: way.dist,
      loopTime,
      buses: boats,
      headway: loopTime / boats,
      capacityPerHour: (boats * first.capacity * 3600) / loopTime,
    });
  }
  return out;
}

// ---------------------------------------------------------------- in words

/** Why a pier runs no boats, for its inspector; null when it does. */
export function ferryTrouble(sim: Sim, c: Civic): string | null {
  if (ferryWays(sim).some((w) => w.piers.some((p) => p.id === c.id))) return null;
  if (!civicOnline(c)) return 'No boats call until it is repaired and the water has gone down.';
  if (ferryWays(sim, true).some((w) => w.piers.some((p) => p.id === c.id)))
    return 'The pier across the water is being repaired or under water: boats sail again once it is mended and dry.';
  const others = ferryPiers(sim).filter((p) => p.civic.id !== c.id);
  if (!others.length) return 'It needs somewhere to go: build a second pier across the water.';
  if (!pierLanding(sim, c)) return 'The water in front of it is too shallow for a boat.';
  if (pierReach(sim, c, c.id)?.far.length)
    return 'The other piers on this water are too far away for a ferry: build one on the way.';
  return 'No other pier can be reached from here: land, shallows or a low bridge is in the way.';
}

/**
 * Would a pier here join others, and how many? Told while it is being placed. `opens`: its boats would be what
 * joins roads to the highway, the one it faces itself (`here`) or one that another pier faces (`there`). `far`:
 * there are others on this water, and all of them further than boats go.
 */
export function pierWouldJoin(
  sim: Sim,
  site: Site,
  road: number | null,
  moving?: number,
): { joins: number; opens?: 'here' | 'there'; far?: true } {
  const reach = pierReach(sim, site, moving);
  if (!reach) return { joins: 0 };
  const joins = reach.near.length;
  if (!joins) return reach.far.length ? { joins, far: true } : { joins };
  const linked = (seg: number | null | undefined) => seg != null && sim.isSegmentConnected(seg);
  const there = reach.near.some((c) => linked(c.access?.seg));
  const apart = reach.near.some((c) => !linked(c.access?.seg));
  if (linked(road)) return apart ? { joins, opens: 'there' } : { joins };
  return there ? { joins, opens: 'here' } : { joins };
}

/**
 * The piers boats from one at `site` would sail to (`near`), by the search their lines are found with, and those
 * on the same water that are too far for one (`far`); null where no boat could lie. `id`: the pier that stands
 * there, or is being moved there, which isn't one of the others.
 */
function pierReach(sim: Sim, site: Site, id?: number): { near: Civic[]; far: Civic[] } | null {
  const landing = pierLanding(sim, site);
  if (!landing) return null;
  const others = ferryPiers(sim).filter((p) => p.civic.id !== id);
  if (!others.length) return { near: [], far: [] };
  const here = { ...site, id: id ?? -1 } as Civic;
  const quays = [...inTheWater(sim).filter((c) => c.id !== id), here];
  const found = reachIn(sim, survey(sim, quays, bridges(sim)), here, landing, others);
  // (Past works on a bank where they would part them, as `ferryWays` does.)
  const rest = quays.filter((c) => !civicDef(c).bank);
  if (rest.length === quays.length || found.near.length === others.length) return found;
  const past = reachIn(sim, survey(sim, rest, bridges(sim)), here, landing, others);
  return past.near.length > found.near.length || !past.near.length ? past : found;
}

function reachIn(
  sim: Sim,
  sea: Sea,
  here: Civic,
  landing: Vec2,
  others: readonly { civic: Civic; landing: Vec2 }[],
): { near: Civic[]; far: Civic[] } {
  const from = standOf(sim, sea, here, landing);
  if (!from) return { near: [], far: [] };
  const stands: Stand[] = [];
  for (const p of others) {
    const s = standOf(sim, sea, p.civic, p.landing);
    if (s) stands.push(s);
  }
  const spans = draw(sea, [from, ...stands]);
  spread(
    spans,
    from.node,
    stands.map((s) => s.node),
    LIMIT,
  );
  const near = stands.filter((s) => cost[s.node]! < FAR).map((s) => s.civic);
  if (near.length) return { near, far: [] };
  const water = sameWater(sea, spans, from.node);
  return { near, far: stands.filter((s) => water[s.node]).map((s) => s.civic) };
}

/** Every sample a boat could get to from `start`, however long it took. */
function sameWater(sea: Sea, spans: readonly Span[], start: number): Uint8Array {
  const water = new Uint8Array(SIZE);
  const list = [start];
  water[start] = 1;
  const add = (n: number) => {
    if (water[n] || !sea.clear[n]) return;
    water[n] = 1;
    list.push(n);
  };
  for (let k = 0; k < list.length; k++) {
    const n = list[k]!;
    for (const d of [-1, 1, -N, N]) add(n + d);
    for (const s of spans) if (s.from === n) add(s.to);
  }
  return water;
}

/**
 * Out-of-step detection for shared cities (phase 4, M29). Every machine in a room runs the same
 * sim; these tell them, cheaply, whether they still agree, and if not, where they first differ.
 *
 * - `checksum`: every game hour, from key totals, every building's busiest fields and the raster
 *   sums. Exact: numbers are mixed by their bits, never rounded, so one changed last bit shows.
 * - `partHashes`: at each month's end, a hash per part of the saved state (the full hash, split so
 *   a mismatch already names the part).
 * - `desyncReport`: given two states, the first part, entry and field that differ.
 */
import { encodeValue, canonicalStringify } from './serialize';
import { FIND_IDS } from '../data/dig';
import { HOME_KINDS } from '../data/homeThings';
import { fnv1a } from './hash';
import { highPieces } from './systems/highWays';
import type { Sim } from './sim';
import type { SimState } from './state';
import { RNG_STREAMS } from './state';

// Mixing numbers by their bits (a Float64 store is exact on every engine).
const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);

export class Mixer {
  private h1 = 0x811c9dc5;
  private h2 = 0x01000193;
  num(v: number): void {
    f64[0] = v;
    this.word(u32[0]!);
    this.word(u32[1]!);
  }
  int(v: number): void {
    this.word(v | 0);
  }
  private word(w: number): void {
    this.h1 = Math.imul(this.h1 ^ w, 0x01000193);
    this.h2 = Math.imul(this.h2 ^ ((w >>> 16) | (w << 16)), 0x5bd1e995) ^ (this.h1 >>> 13);
  }
  str(s: string): void {
    for (let i = 0; i < s.length; i++) this.word(s.charCodeAt(i));
  }
  hex(): string {
    return (this.h1 >>> 0).toString(16).padStart(8, '0') + (this.h2 >>> 0).toString(16).padStart(8, '0');
  }
}

function sumArray(a: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]!;
  return s;
}

/**
 * A cheap fingerprint of the city (well under a millisecond at 100k residents): run it at the
 * same tick on two machines and compare. Covers what changes every hour; slower drift in parts it
 * skips shows at the month's full check.
 */
export function checksum(sim: Sim): string {
  const s = sim.state;
  const m = new Mixer();
  m.int(s.tick);
  m.num(s.treasury);
  m.int(s.nextId);
  for (const k of RNG_STREAMS) for (const w of sim.rng[k].getState()) m.int(w);
  const t = s.totals;
  for (const v of [t.population, t.workers, t.employed, t.jobs, t.jobsFilled, t.buildings, t.approval])
    m.num(v);
  m.int(s.buildings.size);
  for (const b of s.buildings.values()) {
    m.int(b.id);
    m.int(b.state);
    m.int(b.level);
    m.num(b.pop);
    m.num(b.employed);
    m.num(b.happiness);
    m.num(b.garbage);
    m.num(b.progress);
  }
  m.int(s.civics.size);
  for (const c of s.civics.values()) {
    m.int(c.id);
    if (c.dig) for (const v of [FIND_IDS.indexOf(c.dig.find), c.dig.state, c.dig.free]) m.int(v);
    if (c.home) {
      const { did, straight, things, sold, next, ducks } = c.home;
      for (const v of [did.length, straight, next, things.length, ...ducks]) m.int(v);
      for (const t of sold) for (const v of [t.n, HOME_KINDS.findIndex((k) => k.id === t.kind)]) m.int(v);
      for (const t of things)
        for (const v of [t.n, HOME_KINDS.findIndex((k) => k.id === t.kind), t.room, t.x, t.z, t.turn])
          m.int(v);
    }
  }
  m.int(s.net.segments.size);
  m.int(s.net.nodes.size);
  m.int(s.vehicles.size);
  m.int(s.incidents.size);
  m.int(s.burning.length);
  m.int(s.disasters.length);
  let traffic = 0;
  for (const v of s.traffic.values()) traffic += v;
  m.num(traffic);
  m.num(sumArray(s.landValue));
  m.num(sumArray(s.groundPollution));
  m.num(sumArray(s.airPollution));
  m.num(sumArray(s.crime));
  m.num(sumArray(s.terrainDelta));
  m.num(s.weather.temp);
  // Nuclear winters (M40), only once there is one: when each began and how deep it is.
  const winters = s.weather.winters;
  if (winters) {
    m.int(winters.length);
    for (const e of winters) {
      m.int(e.from);
      m.num(e.depth);
    }
  }
  // Fallout (M40), only once there is some: the rasters' sums and what the air has carried out.
  const fo = s.fallout;
  if (fo) {
    m.num(sumArray(fo.ground));
    m.num(sumArray(fo.air));
    m.num(fo.out.north);
    m.num(fo.out.south);
    m.num(fo.out.west);
    m.int(fo.jobs.length);
  }
  // Festivals and the beach (City Life), only in a city that has them.
  const fe = s.festivals;
  if (fe) {
    for (const w of fe.rng) m.int(w);
    m.int(Object.keys(fe.choice).length);
    m.int(fe.now ? fe.now.from : -1);
    m.num(fe.now?.visitors ?? 0);
    m.int(fe.season?.round ?? -1);
    for (const r of fe.season?.results ?? []) m.int(r.tick + r.home * 7 + r.away);
  }
  if (s.beach) m.num(sumArray(s.beach));
  if (s.shore) {
    m.int(s.shore.sailed ?? -1);
    m.int(s.shore.open);
    m.int(s.shore.dirty);
    m.int(s.shore.foul ? 1 : 0);
  }
  // The theme park, only in a city that has one.
  const pk = s.park;
  if (pk) {
    m.num(sumArray(pk.land));
    m.num(sumArray(pk.paths));
    for (const t of pk.things.values()) {
      m.int(t.id);
      m.int(t.u * 4 + t.turn);
      m.int(t.v);
      m.num(t.y);
      m.int(t.cost + (t.rev ?? 0));
      if (t.kind === 'gate') m.int((t.price ?? 0) * 2 + (t.open ? 1 : 0));
    }
    m.int(pk.now.guests);
    m.int(pk.now.tickets + pk.now.stalls);
    m.num(pk.now.fun);
    m.int(pk.opened ?? -1);
  }
  if (s.fair) m.int(s.fair === 'here' ? 1 : 2);
  if (s.highStreet) {
    m.int(s.highStreet.step);
    for (const id of highPieces(s)) m.int(id);
  }
  // The zoo, only in a city that has one.
  if (s.zoo) {
    m.int(s.zoo.open * 64 + s.zoo.kinds);
    m.int(s.zoo.guests);
    m.int(s.zoo.tickets);
    m.num(s.zoo.glad);
  }
  // A flying saucer or a giant duck, only once one has been seen: where it is up to, and what it left.
  const y = s.silly;
  if (y) {
    m.int(y.coming?.at ?? -1);
    m.int(y.dark ?? -1);
    for (const b of y.bread ?? []) m.num(b.x + b.z * 3);
    for (const k of y.marks) {
      m.int(k.from);
      m.num(k.x + k.z * 3);
    }
    for (const d of s.disasters)
      if (d.visit) {
        m.str(d.visit.act);
        m.int(d.visit.until);
        for (const v of d.visit.way) m.num(v);
        m.int(d.visit.steps ?? d.visit.wants?.length ?? 0);
      }
  }
  // War (M34), only where it's on: a peaceful city's checksum is as before.
  const w = s.war;
  if (w) {
    m.int(w.units.size);
    m.int(w.orders.size);
    for (const o of w.orders.values()) m.num(o.done);
    m.num(w.readiness);
    m.num(w.clock);
    m.num(w.stock.goods + w.stock.ore + w.stock.oil + w.stock.munitions);
    m.int(w.bonds.length);
    // Battles (M35), only once there's been one.
    if (w.battle) {
      m.int(w.battle.step);
      m.int(w.battle.report.collapsed.length + w.battle.report.burning.length);
    }
    if (w.incoming) m.int(w.incoming.length);
    if (w.reports) m.int(w.reports.length);
    // The race for the atom bomb (M40), only once it has begun.
    const a = w.atom;
    if (a) {
      m.num(a.fuel);
      m.num(a.bomb?.done ?? -1);
      m.num(a.prep?.done ?? -1);
      m.int((a.have ? 1 : 0) + (a.fired ? 2 : 0) + (a.inbound ? 4 : 0) + (a.impact ? 8 : 0));
      if (a.impact) {
        m.int(a.impact.done);
        m.num(a.impact.fled);
        // (How far the fires round the edge have been set, a few every tick.)
        m.int(a.impact.lit ?? 0);
      }
      m.int(a.boom);
      m.int(a.stopped);
    }
  }
  return m.hex();
}

/** The saved state, part by part (in the state's own key order), as canonical JSON. */
export function stateParts(state: SimState): [string, string][] {
  const out: [string, string][] = [];
  for (const k of Object.keys(state) as (keyof SimState)[]) {
    if (k === 'net') {
      // The road network is big: one part per kind of entity.
      for (const n of Object.keys(state.net) as (keyof SimState['net'])[])
        out.push([`net.${n}`, canonicalStringify(encodeValue(state.net[n]))]);
      continue;
    }
    out.push([k, canonicalStringify(encodeValue(state[k]))]);
  }
  return out;
}

/** A hash per part of the state; equal maps mean equal states (the full hash, split). */
export function partHashes(sim: Sim): Record<string, string> {
  sim.syncRngState();
  const out: Record<string, string> = {};
  for (const [k, json] of stateParts(sim.state)) out[k] = fnv1a(json);
  return out;
}

/** The parts two sets of part hashes disagree on, in state order. */
export function differingParts(a: Record<string, string>, b: Record<string, string>): string[] {
  const keys = [...Object.keys(a), ...Object.keys(b).filter((k) => !(k in a))];
  return keys.filter((k) => a[k] !== b[k]);
}

export interface DesyncReport {
  /** The first part that differs ("buildings", "net.segments", "treasury"…), or null if none. */
  part: string | null;
  /** Within it, the path to the first difference ("#1234.employed", "[3].stored"…). */
  path: string;
  a: string;
  b: string;
  /** Every part that differs. */
  parts: string[];
  /** One line for a log or a message. */
  text: string;
}

const short = (v: unknown) => {
  const s = JSON.stringify(v) ?? 'undefined';
  return s.length > 80 ? `${s.slice(0, 77)}...` : s;
};

/** The first place two encoded values differ, as a path below `at`. */
function firstDifference(
  a: unknown,
  b: unknown,
  at: string,
): { path: string; a: unknown; b: unknown } | null {
  if (canonicalStringify(a) === canonicalStringify(b)) return null;
  if (
    a === null ||
    b === null ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return { path: at, a, b };
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  // Maps are encoded as { $m: [[id, value]…] }: name entries by id.
  if (Array.isArray(ao.$m) && Array.isArray(bo.$m)) {
    const am = ao.$m as [unknown, unknown][];
    const bm = bo.$m as [unknown, unknown][];
    const bIndex = new Map(bm.map(([k, v]) => [String(k), v]));
    for (const [k, v] of am) {
      if (!bIndex.has(String(k))) return { path: `${at}#${String(k)}`, a: 'present', b: 'missing' };
      const d = firstDifference(v, bIndex.get(String(k)), `${at}#${String(k)}`);
      if (d) return d;
    }
    const aKeys = new Set(am.map(([k]) => String(k)));
    for (const [k] of bm)
      if (!aKeys.has(String(k))) return { path: `${at}#${String(k)}`, a: 'missing', b: 'present' };
    return { path: `${at} (order)`, a: am.map(([k]) => k).slice(0, 8), b: bm.map(([k]) => k).slice(0, 8) };
  }
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    for (let i = 0; i < Math.max(a.length, bb.length); i++) {
      const d = firstDifference(a[i], bb[i], `${at}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  // Typed arrays ({ $t, d }): the first differing element.
  if (typeof ao.$t === 'string' && typeof bo.$t === 'string')
    return { path: `${at} (raster)`, a: '…', b: '…' };
  const keys = [...new Set([...Object.keys(ao), ...Object.keys(bo)])].sort();
  for (const k of keys) {
    const d = firstDifference(ao[k], bo[k], `${at}.${k}`);
    if (d) return d;
  }
  return null;
}

/** Where two sims first differ (their live random streams copied into the state first). */
export function simDesync(a: Sim, b: Sim): DesyncReport {
  a.syncRngState();
  b.syncRngState();
  return desyncReport(a.state, b.state);
}

/** Where two states first differ (for logs, tests and the resync message). */
export function desyncReport(a: SimState, b: SimState): DesyncReport {
  const pa = stateParts(a);
  const pb = new Map(stateParts(b));
  const parts = pa.filter(([k, json]) => pb.get(k) !== json).map(([k]) => k);
  if (!parts.length) return { part: null, path: '', a: '', b: '', parts, text: 'The cities agree' };
  const part = parts[0]!;
  const get = (s: SimState) =>
    part.startsWith('net.')
      ? encodeValue(s.net[part.slice(4) as keyof SimState['net']])
      : encodeValue(s[part as keyof SimState]);
  const d = firstDifference(get(a), get(b), '') ?? { path: '', a: '', b: '' };
  const text = `First difference in ${part}${d.path}: ${short(d.a)} vs ${short(d.b)}${
    parts.length > 1 ? ` (also ${parts.slice(1).join(', ')})` : ''
  }`;
  return { part, path: d.path, a: short(d.a), b: short(d.b), parts, text };
}

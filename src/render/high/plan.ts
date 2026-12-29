/**
 * Where everything on the High Street stands (docs/plans/high-street.md): pure sums from its pieces of road and how many
 * of its steps are paid for, so every page of a room and whoever walks there has the same street, and tests can ask it.
 * Metres and radians; nothing of three.js.
 *
 * Across it, from the middle outwards: the way kept clear for a fire engine, then tables and stalls by the kerb, the
 * pavement, and at the back of that the poles. What a step brings stays where it is with the next one (but for the tubs
 * of flowers that keep a stall its place).
 */
import type { ClientWorld } from '../../client/world';
import { HIGH } from '../../data/highStreet';
import { ROAD_TYPES } from '../../data/roads';
import { gateOf } from '../../home/plot';
import { hash2 } from '../../sim/rng';
import { buildingYaw } from '../buildings';
import { onStreet, type Pole, type Rope, type Spot, type Stall, type StallKind } from '../festivalPlan';
import type { Street } from '../streetOf';

/** A piece of it, from junction to junction: things stand from `from` to `to`. */
export interface Piece extends Street {
  /** Does the way in at its start and at its end want bollards? (Not where the street only goes on.) */
  mouths: [boolean, boolean];
}

export interface Turned extends Spot {
  yaw: number;
}
export interface Table extends Turned {
  /** Which of the parasols' colours. */
  shade: number;
  /** Which way it hops when something comes through: the side of the street it is on, along the road's right. */
  out: { x: number; z: number };
  seats: Turned[];
  piece: number;
  s: number;
}
export interface Bollard extends Spot {
  piece: number;
  s: number;
}
/** Somewhere on it, by piece and metres along. */
export interface At extends Turned {
  piece: number;
  s: number;
}
export interface HighPlan {
  pieces: Piece[];
  /** Poles for the strings, each with a lantern on it: in the order one walks past them. */
  poles: (Pole & { yaw: number; lantern: Spot })[];
  ropes: Rope[];
  bollards: Bollard[];
  tables: Table[];
  tubs: Turned[];
  benches: Turned[];
  fountain: At | null;
  stalls: (Stall & { piece: number })[];
  /** The dog's box, and where its listeners stand, the front row first. */
  busker: At | null;
  ring: (Turned & { aside: Spot })[];
  /** Under the middle of the clock; its legs stand `half` metres out. */
  clock: (At & { half: number }) | null;
}

/** So far from the junction the bollards stand, and the first thing behind them (m). */
const MOUTH = 0.9;
const FIRST = 2.4;
/** Tables and stalls by the kerb, one every so many metres; and how far in from it a table stands. */
const PITCH = 3.7;
const TABLE_IN = 0.85;
/** From pole to pole along the street (m). */
const STRING = 11;
/** Bollards so far apart: nothing with four wheels gets by. */
const GAP = 1.6;
/** The fountain's rim, and how far round it people walk (m). */
export const BASIN = 1.7;

/** The mayor's gate is kept free (docs/plans/mayors-house.md): a bench stands so far from it, or so much further along (m). */
const GATE = { clear: 2.6, aside: 3 };

const KINDS: readonly StallKind[] = ['food', 'flowers', 'sweets', 'gifts', 'harvest', 'drinks', 'sweets'];

/** Where whoever answers the mayor's bell stands, on the pavement; null: no mayor's house in this town. */
export function mayorsGate(world: ClientWorld): { x: number; z: number } | null {
  for (const c of world.civics.values())
    if (c.home) return gateOf({ x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) });
  return null;
}

/** The street's pieces as they are now, the longest first. `trims`: how far in from each end its junctions reach. */
export function piecesOf(world: ClientWorld, trims: ReadonlyMap<number, [number, number]>): Piece[] {
  const { net, netState } = world;
  const out: Piece[] = [];
  for (const seg of netState.segments.values()) {
    if (!seg.high) continue;
    const curve = net.curve(seg.id);
    const type = ROAD_TYPES[seg.type];
    const [a, b] = trims.get(seg.id) ?? [0, 0];
    // (A bend is no way in: the street is the same on both sides of it.)
    const goesOn = (node: number) => {
      const arms = net.segmentsAt(node);
      return arms.length > 1 && arms.every((s) => !!netState.segments.get(s)?.high);
    };
    const lone = (node: number) => net.segmentsAt(node).length < 2;
    const mouths: [boolean, boolean] = [!goesOn(seg.a) && !lone(seg.a), !goesOn(seg.b) && !lone(seg.b)];
    // (Where it leads nowhere an engine turns round: nothing stands there.)
    const [turnsA, turnsB] = world.leadsNowhere(seg.id);
    const gap = (mouth: boolean, turns: boolean) => (turns ? HIGH.turn.room : mouth ? FIRST : 0.5);
    const from = Math.max(0.5, a) + gap(mouths[0], turnsA);
    const to = curve.length - Math.max(0.5, b) - gap(mouths[1], turnsB);
    const [half, walk] = [type.width / 2, type.sidewalk];
    out.push({ seg: seg.id, curve, half, walk, s: 0, side: 1, from, to: Math.max(from, to), mouths });
  }
  return out.sort((p, q) => q.to - q.from - (p.to - p.from) || p.seg - q.seg);
}

const spanOf = (p: Piece) => p.to - p.from;

export function planHigh(world: ClientWorld, pieces: Piece[], step: number): HighPlan {
  const plan: HighPlan = {
    ...{ pieces, poles: [], ropes: [], bollards: [], tables: [], tubs: [], benches: [] },
    ...{ fountain: null, stalls: [], busker: null, ring: [], clock: null },
  };
  const at = (piece: number, s: number, v = 0): At => {
    const p = pieces[piece]!;
    return { ...onStreet(world, p, s, v), piece, s };
  };
  const main = pieces[0];
  if (!main) return plan;

  // The three big things, each with room of its own if there is any. (Where there is none the clock stands astride the
  // fountain: it is high enough.)
  const long = spanOf(main);
  const other = pieces.findIndex((p, k) => k > 0 && spanOf(p) >= 10);
  if (step >= HIGH.closed) plan.fountain = at(0, main.from + long / 2);
  if (step >= 4) {
    const v = main.half - 0.75;
    const s = main.from + long * (long >= 20 ? 0.77 : 0.92);
    const b = at(0, s, v);
    plan.busker = b;
    // (They look across the street, and the listeners stand round in front of them, some in the road.)
    for (let row = 0; row < 3; row++) {
      const r = 2.1 + row * 0.95;
      const n = 6 + row * 3;
      for (let k = 0; k < n; k++) {
        const a = (-0.5 + (k + 0.5) / n) * Math.PI * 0.94;
        const along = Math.sin(a) * r;
        const off = v - Math.cos(a) * r;
        if (off < -main.half + 0.4) continue;
        const p = onStreet(world, main, s + along, off);
        // Turned to the box.
        const [dx, dz] = [b.x - p.x, b.z - p.z];
        // (Whoever stands in the way of an engine has somewhere to step to: a kerb, the nearer one.)
        const clear = main.half - 1.1;
        const to = Math.abs(off) >= clear ? off : off > 0 ? main.half + 0.7 : -clear - (k % 3) * 0.5;
        const { yaw: _, ...aside } = onStreet(world, main, s + along, to);
        plan.ring.push({ x: p.x, y: p.y, z: p.z, yaw: -Math.atan2(dz, dx), aside });
      }
    }
  }
  if (step >= 5) {
    const k = other > 0 ? other : 0;
    const p = pieces[k]!;
    const s = other > 0 ? p.from + spanOf(p) / 2 : main.from + long * (long >= 30 ? 0.2 : 0.5);
    plan.clock = { ...at(k, s), half: p.half + 0.32 };
  }

  const gate = mayorsGate(world);
  const fromGate = (o: Spot) => (gate ? Math.hypot(o.x - gate.x, o.z - gate.z) : Infinity);
  for (const [n, p] of pieces.entries()) {
    const side = (v: number) => (v > 0 ? 0 : Math.PI);
    // Poles up both sides, a string from each to the one across, and one on the slant.
    const back = p.half + Math.max(0.6, p.walk - 0.25);
    const count = Math.max(1, Math.round(spanOf(p) / STRING));
    const h = 5.3 + p.half * 0.12;
    const rows: [Pole, Pole][] = [];
    for (let i = 0; i <= count; i++) {
      const s = p.from + (spanOf(p) * i) / count;
      const [a, b] = ([-back, back] as const).map((v): Pole => {
        const { yaw, ...q } = onStreet(world, p, s, v);
        const lamp = onStreet(world, p, s, v - Math.sign(v) * 0.55);
        const pole = { ...q, h, yaw: yaw + side(v), lantern: { x: lamp.x, y: q.y + 2.62, z: lamp.z } };
        plan.poles.push(pole);
        return pole;
      });
      rows.push([a!, b!]);
    }
    const top = (o: Pole): Spot => ({ x: o.x, y: o.y + o.h, z: o.z });
    for (const [i, [a, b]] of rows.entries()) {
      plan.ropes.push({ a: top(a), b: top(b), sag: 0.09 * back * 2 });
      const next = rows[i + 1];
      if (!next) continue;
      const [c, d] = i % 2 ? [a, next[1]] : [b, next[0]];
      plan.ropes.push({ a: top(c), b: top(d), sag: 0.1 * Math.hypot(c.x - d.x, c.z - d.z) });
    }
    // A bench in every other gap between them, its back to the houses.
    const seat = p.half + p.walk - 0.55;
    for (let i = 0; i < count; i++) {
      const v = i % 2 ? seat : -seat;
      const s = p.from + (spanOf(p) * (i + 0.5)) / count;
      let q = onStreet(world, p, s, v);
      if (fromGate(q) < GATE.clear)
        q = [-GATE.aside, GATE.aside]
          .map((off) => onStreet(world, p, s + off, v))
          .reduce((a, b) => (fromGate(b) > fromGate(a) ? b : a));
      plan.benches.push({ ...q, yaw: q.yaw + side(v) });
    }
    if (step < HIGH.closed) continue;

    // Nobody drives in.
    const trims = [p.from - FIRST + MOUTH, p.to + FIRST - MOUTH];
    for (const e of [0, 1] as const) {
      if (!p.mouths[e]) continue;
      const across = Math.floor((p.half - 0.5) / GAP);
      for (let k = -across; k <= across; k++) {
        const { yaw: _, ...q } = onStreet(world, p, trims[e]!, k * GAP);
        plan.bollards.push({ ...q, piece: n, s: trims[e]! });
      }
      // A tub of flowers either side of the way in.
      for (const v of [-p.half - 0.6, p.half + 0.6]) {
        const q = onStreet(world, p, trims[e]!, v);
        plan.tubs.push({ ...q, yaw: q.yaw + Math.PI / 2 });
      }
    }

    // Two tables, two stalls, and so on, and across from tables the stalls.
    const slots = Math.floor((spanOf(p) - 0.6) / PITCH);
    const pad = (spanOf(p) - slots * PITCH) / 2;
    for (const v of [1, -1] as const)
      for (let k = 0; k < slots; k++) {
        const s = p.from + pad + (k + 0.5) * PITCH;
        const near = (o: At | null, r: number) => !!o && o.piece === n && Math.abs(o.s - s) < r;
        if (near(plan.clock, 2.3) || (v > 0 && near(plan.busker, 4.2))) continue;
        if ((k + (v > 0 ? 0 : 2)) % 4 < 2) {
          const q = onStreet(world, p, s, v * (p.half - TABLE_IN));
          const o = onStreet(world, p, s, v * (p.half - TABLE_IN) + v);
          plan.tables.push({
            ...{ x: q.x, y: q.y, z: q.z, yaw: q.yaw, piece: n, s },
            out: { x: o.x - q.x, z: o.z - q.z },
            shade: Math.floor(hash2(p.seg, k, v + 5) * 4),
            seats: [-1, 1].map((e) => {
              const c = onStreet(world, p, s + e * 0.8, v * (p.half - TABLE_IN));
              return { x: c.x, y: c.y, z: c.z, yaw: c.yaw + (e > 0 ? Math.PI : 0) };
            }),
          });
        } else if (step >= 3) {
          const off = v * (p.half - 0.2);
          const q = onStreet(world, p, s, off);
          plan.stalls.push({
            ...{ x: q.x, y: q.y, z: q.z, yaw: q.yaw + side(v), piece: n, s, v: off },
            kind: KINDS[Math.floor(hash2(p.seg, k, v + 21) * KINDS.length)]!,
            colour: Math.floor(hash2(p.seg, k, v + 33) * 6),
          });
        } else if (k % 2 === 0) {
          // (Where a stall comes: flowers till then.)
          const q = onStreet(world, p, s, v * (p.half - 0.55));
          plan.tubs.push({ ...q, yaw: q.yaw });
        }
      }
  }
  return plan;
}

/** How far a walker keeps from the middle, `ds` metres along from something round standing in it. */
export function aroundIt(v: number, ds: number, r: number): number {
  const d = r * r - ds * ds;
  if (d <= 0) return v;
  const least = Math.sqrt(d);
  return Math.abs(v) >= least ? v : v < 0 ? -least : least;
}

/** Which way goes one round the town knows its street by: the same whatever it is widened to. */
export function streetSeed(name: string): number {
  let h = 7;
  for (const c of name.split(' ').slice(0, -1).join(' ') || name)
    h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return h >>> 0;
}

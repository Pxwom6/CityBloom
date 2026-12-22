/**
 * Where everything at a festival stands (City Life, feature 3): pure sums from the park, the street it
 * faces and dice of the festival's own, so every page of a room sees the same fair, and tests can ask it
 * what `festivals.ts` will draw. Metres and radians; nothing of three.js.
 *
 * The street in front of the park is the fair: closed to cars from end to end (`RoadFlow.closeStreets`),
 * stalls down both kerbs with a way kept clear between them for a bus or a fire engine, and strings
 * across it from pole to pole.
 */
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { FESTIVAL, type FestivalId, type FestivalLook } from '../data/festivals';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Curve } from '../sim/geom';
import { hash2 } from '../sim/rng';
import type { FestivalNow } from '../sim/systems/festivals';

/** The road's surface and its pavement above the ground they are drawn on (as walkers and cars stand). */
const ON_ROAD = 0.2;
const ON_WALK = 0.34;
/** The fair keeps this far from the street's ends, where the barriers stand (m). */
const FROM_END = 13;
/** How far either side of the park's gate the stalls run. */
const REACH = { small: 26, big: 58 } as const;

export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** The place: a park's lot, and the street it faces if it has one that can be closed. */
export interface Site {
  id: number;
  def: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  d: number;
  street: Street | null;
}

export interface Street {
  seg: number;
  curve: Curve;
  /** Kerb to kerb, halved, and the pavement's width. */
  half: number;
  walk: number;
  /** Where the gate is along it, and which side of it the park is on (+1: right of the way it runs). */
  s: number;
  side: 1 | -1;
  /** The stretch the fair takes. */
  from: number;
  to: number;
}

/** A point `v` metres right of the middle of the street, `s` along it, standing on what is there. */
export function onStreet(world: ClientWorld, st: Street, s: number, v: number): Spot & { yaw: number } {
  const at = Math.max(0, Math.min(st.curve.length, s));
  const p = st.curve.pointAt(at);
  const t = st.curve.tangentAt(at);
  const x = p.x - t.z * v;
  const z = p.z + t.x * v;
  const up = Math.abs(v) > st.half ? ON_WALK : ON_ROAD;
  return { x, y: world.roadHeight(st.seg, at, x, z) + up, z, yaw: -Math.atan2(t.z, t.x) };
}

/** A point of the lot: x along its front, z away from the street, as its model is made. */
export function onSite(site: Site, x: number, z: number, y = 0.07): Spot {
  const c = Math.cos(site.yaw);
  const s = Math.sin(site.yaw);
  return { x: site.x + x * c + z * s, y: site.y + y, z: site.z - x * s + z * c };
}

/** The street a building faces, if it has one people can be let loose in. */
export function streetOf(
  world: ClientWorld,
  c: { x: number; z: number; def: string },
  yaw: number,
  reach: number,
): Street | null {
  const def = CIVIC.get(c.def);
  if (!def) return null;
  const front = def.d / 2 + 3;
  const hit = world.net.nearestSegment(
    { x: c.x - Math.sin(yaw) * front, z: c.z - Math.cos(yaw) * front },
    18,
    (id) => {
      const t = world.netState.segments.get(id)?.type;
      return !!t && !isRail(t) && ROAD_TYPES[t].access;
    },
  );
  if (!hit) return null;
  const type = ROAD_TYPES[world.netState.segments.get(hit.seg)!.type];
  const curve = world.net.curve(hit.seg);
  const p = curve.pointAt(hit.s);
  const t = curve.tangentAt(hit.s);
  const side = (c.x - p.x) * -t.z + (c.z - p.z) * t.x >= 0 ? 1 : -1;
  const from = Math.max(FROM_END, hit.s - reach);
  const to = Math.min(curve.length - FROM_END, hit.s + reach);
  // (A street hardly longer than its junctions has no room for a stall.)
  if (to - from < 14) return null;
  return { seg: hit.seg, curve, half: type.width / 2, walk: type.sidewalk, s: hit.s, side, from, to };
}

export function siteOf(world: ClientWorld, now: FestivalNow, yaw: number): Site | null {
  const c = world.civics.get(now.civic);
  const def = c && CIVIC.get(c.def);
  if (!c || !def) return null;
  return {
    id: c.id,
    // (A park in the player's own model isn't laid out as the game's is: `freeOf` keeps to its edge.)
    def: c.look ? '' : c.def,
    x: c.x,
    y: c.y,
    z: c.z,
    yaw,
    w: def.w,
    d: def.d,
    street: streetOf(world, c, yaw, REACH[now.size]),
  };
}

/** Dice that belong to this festival, this year, at this place: the n-th throw, 0 to 1. */
export function dice(now: { from: number; civic: number }, n: number): number {
  return hash2(now.from, n, now.civic);
}

export type StallKind = 'food' | 'sweets' | 'harvest' | 'flowers' | 'gifts' | 'drinks';
export interface Stall extends Spot {
  yaw: number;
  kind: StallKind;
  /** Which of the festival's colours its awning wears. */
  colour: number;
  /** Where on the street its counter faces, for those who stop at it. */
  s: number;
  v: number;
}
/** A string from one pole's top to another's, hanging `sag` below the line between them. */
export interface Rope {
  a: Spot;
  b: Spot;
  sag: number;
}
export interface Pole extends Spot {
  h: number;
}
export type PropKind =
  | 'stage'
  | 'cake'
  | 'fir'
  | 'blossom'
  | 'rug'
  | 'hay'
  | 'pumpkins'
  | 'snowman'
  | 'balloons'
  | 'barrier'
  | 'carousel'
  | 'planter'
  | 'marquee';
export interface Prop extends Spot {
  kind: PropKind;
  yaw: number;
  size: number;
  colour: number;
}

export interface FairPlan {
  stalls: Stall[];
  poles: Pole[];
  ropes: Rope[];
  props: Prop[];
  /** Where the band plays (they face the way `yaw` says), and where rockets go up from. */
  band: (Spot & { yaw: number }) | null;
  rockets: Spot[];
  /** Spots in the park where people stand about, and rugs they sit on. */
  stand: (Spot & { yaw: number; near: 'band' | 'park' })[];
  sit: (Spot & { yaw: number })[];
}

/** Free ground in the parks the game has, so nothing is set down in a fountain (their models' own metres). */
interface Free {
  band: [number, number] | null;
  /** The one big thing: the cake, the fir tree, the carousel. */
  big: [number, number] | null;
  /** Smaller things and rugs, the best first. */
  small: [number, number][];
  /** Where people stand: x0, x1, z0, z1 each. */
  stand: [number, number, number, number][];
  /** Poles for the park's own strings, and the mast in the middle they go up to. */
  poles: [number, number][];
  mast: [number, number] | null;
}
const FREE: Record<string, Free> = {
  park_small: {
    band: [-2.6, -4.6],
    big: null,
    small: [
      [3.4, -4],
      [-6.6, 0.4],
      [6.6, 0.9],
    ],
    stand: [
      [-3.4, 3.4, -7.4, -2.4],
      [-4.6, -3, -1.4, 4.4],
      [3, 4.6, -1.4, 4.4],
    ],
    poles: [
      [-7.4, -7.4],
      [7.4, -7.4],
      [7.4, 7.4],
      [-7.4, 7.4],
    ],
    mast: null,
  },
  plaza: {
    band: [0, 9.4],
    big: [-8.6, 0],
    small: [
      [-3.6, -9.4],
      [3.6, -9.4],
      [8.4, 3.4],
      [-4.6, 9.6],
      [4.6, 9.6],
    ],
    stand: [
      [-5.4, 5.4, 4, 7.4],
      [-5.6, 5.6, -11.4, -4.4],
      [-6.6, -4.2, -4, 4],
      [4.2, 6.2, 0, 5],
    ],
    poles: [
      [-11.4, -11.4],
      [11.4, -11.4],
      [11.4, 11.4],
      [-11.4, 11.4],
    ],
    mast: null,
  },
  park_large: {
    // (The band has the bandstand.)
    band: [9, 4],
    big: [-15.5, -15.5],
    small: [
      [-14, 16],
      [14, 17],
      [-20, 6],
      [20.5, 9],
      [-9, -20.5],
      [8, -21],
      [3, -15],
      [-1, 19.5],
    ],
    stand: [
      [3, 15, -3.4, -0.8],
      [2.6, 15, 9.4, 13],
      [-4, 4, -22, -14],
      [-19, -8, -11, -6],
      [-3, 3, 12, 20],
      [14, 20, -2, 6],
    ],
    poles: [
      [-23.2, -23.2],
      [0, -23.2],
      [23.2, -23.2],
      [23.2, 0],
      [23.2, 23.2],
      [0, 23.2],
      [-23.2, 23.2],
      [-23.2, 0],
    ],
    mast: null,
  },
};

/** A park this file doesn't know (a player's own model): people keep to its edge. */
function freeOf(site: Site): Free {
  const known = FREE[site.def];
  if (known) return known;
  const w = site.w / 2 - 1;
  const d = site.d / 2 - 1;
  return {
    band: null,
    big: null,
    small: [],
    stand: [
      [-w, w, -d, -d + 1.4],
      [-w, w, d - 1.4, d],
    ],
    poles: [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ],
    mast: null,
  };
}

const KINDS: Record<FestivalId, readonly StallKind[]> = {
  newyear: ['drinks', 'food', 'sweets', 'gifts'],
  blossom: ['flowers', 'drinks', 'sweets'],
  midsummer: ['sweets', 'food', 'gifts', 'drinks', 'flowers'],
  harvest: ['harvest', 'food', 'harvest', 'drinks'],
  lights: ['drinks', 'gifts', 'sweets', 'food'],
  townday: ['food', 'sweets', 'gifts', 'drinks'],
};

const has = (id: FestivalId, look: FestivalLook) => FESTIVAL.get(id)!.looks.includes(look);

/** Lay the fair out. */
export function planFair(world: ClientWorld, site: Site, now: FestivalNow): FairPlan {
  const big = now.size === 'big';
  const free = freeOf(site);
  const st = site.street;
  let n = 0;
  const roll = () => dice(now, ++n);
  const plan: FairPlan = {
    stalls: [],
    poles: [],
    ropes: [],
    props: [],
    band: null,
    rockets: [],
    stand: [],
    sit: [],
  };
  const put = (kind: PropKind, at: Spot, yaw: number, size = 1, colour = Math.floor(roll() * 6)) =>
    plan.props.push({ ...at, kind, yaw, size, colour });
  const lot = ([x, z]: [number, number], y?: number) => onSite(site, x, z, y);

  if (st) {
    // Stalls down both kerbs, the park's gate left open.
    const kinds = KINDS[now.id];
    const step = big ? 5.4 : 6.6;
    const stops = [...world.stops.values()].filter((p) => p.seg === st.seg);
    for (const side of [1, -1] as const) {
      const v = side * (st.half - 0.2);
      for (let s = st.from + 3 + (side > 0 ? 0 : step / 2); s <= st.to - 3; s += step) {
        if (side === st.side && Math.abs(s - st.s) < 3.4) continue;
        if (stops.some((p) => Math.abs(p.s - s) < 7)) continue;
        // A gap here and there, with something else in it.
        const gap = roll() > (big ? 0.86 : 0.7);
        const at = onStreet(world, st, s, v);
        const yaw = at.yaw + (side > 0 ? 0 : Math.PI);
        if (gap) {
          const kind: PropKind =
            now.id === 'harvest'
              ? 'hay'
              : now.id === 'blossom'
                ? 'blossom'
                : now.id === 'lights' || now.id === 'newyear'
                  ? 'snowman'
                  : 'balloons';
          // (A snowman wants snow: without it there is a tub of greenery.)
          put(kind, at, yaw, kind === 'blossom' ? 0.8 : 1);
          continue;
        }
        plan.stalls.push({
          x: at.x,
          y: at.y,
          z: at.z,
          yaw,
          kind: kinds[Math.floor(roll() * kinds.length)]!,
          colour: Math.floor(roll() * 6),
          s,
          v,
        });
        if (now.id === 'harvest' && roll() < 0.6)
          put('pumpkins', onStreet(world, st, s + 1.9, v - side * 0.9), yaw + roll() * 6);
        if (now.id === 'midsummer' && big && roll() < 0.3)
          put('balloons', onStreet(world, st, s + 1.6, v), yaw);
      }
    }
    // Strings across it, from pole to pole at the back of the pavement, one straight and one on the slant.
    const out = st.half + Math.max(0.6, st.walk - 0.25);
    const gap = 11;
    const count = Math.max(1, Math.round((st.to - st.from) / gap));
    const h = 5.4 + st.half * 0.12;
    const row: [Pole, Pole][] = [];
    for (let i = 0; i <= count; i++) {
      const s = st.from + ((st.to - st.from) * i) / count;
      const pair: [Pole, Pole] = [
        { ...onStreet(world, st, s, -out), h },
        { ...onStreet(world, st, s, out), h },
      ];
      row.push(pair);
      plan.poles.push(...pair);
    }
    const top = (p: Pole): Spot => ({ x: p.x, y: p.y + p.h, z: p.z });
    for (const [i, [a, b]] of row.entries()) {
      plan.ropes.push({ a: top(a), b: top(b), sag: 0.09 * out * 2 });
      const next = row[i + 1];
      if (next && big) {
        const [c, d] = i % 2 ? [a, next[1]] : [b, next[0]];
        plan.ropes.push({ a: top(c), b: top(d), sag: 0.1 * Math.hypot(c.x - d.x, c.z - d.z) });
      }
    }
    // The barriers that keep the cars out, at both ends of the street, not only of the stalls.
    for (const s of [FROM_END - 3, st.curve.length - FROM_END + 3])
      for (const k of [-1, 1]) {
        const at = onStreet(world, st, s, k * (st.half * 0.62));
        put('barrier', at, at.yaw + Math.PI / 2, st.half * 0.66, 0);
      }
  }

  // The park: strings between its corners, the band, the big thing, and what else suits the day.
  const ph = site.w > 30 ? 6.2 : 5;
  const corners = free.poles.map(([x, z]) => ({ ...lot([x, z]), h: ph }));
  plan.poles.push(...corners);
  const tip = (p: Pole): Spot => ({ x: p.x, y: p.y + p.h, z: p.z });
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % corners.length]!;
    plan.ropes.push({ a: tip(a), b: tip(b), sag: 0.08 * Math.hypot(a.x - b.x, a.z - b.z) });
    if (corners.length === 4 && i < 2) {
      const c = corners[i + 2]!;
      plan.ropes.push({ a: tip(a), b: tip(c), sag: 0.07 * Math.hypot(a.x - c.x, a.z - c.z) });
    }
  }
  const music = now.id !== 'blossom' || big;
  if (free.band && music) {
    const bandstand = site.def === 'park_large';
    const at = lot(free.band, bandstand ? 0.56 : 0.07);
    // They face the gate; on the plaza's far side, that is over the fountain.
    plan.band = { ...at, yaw: site.yaw };
    if (site.def === 'plaza') {
      put('stage', at, site.yaw, 1, 1);
      plan.band.y += 0.7;
    }
  }
  if (free.big && big) {
    const at = lot(free.big);
    const kind: PropKind =
      now.id === 'townday'
        ? 'cake'
        : now.id === 'lights' || now.id === 'newyear'
          ? 'fir'
          : now.id === 'harvest'
            ? 'marquee'
            : now.id === 'midsummer'
              ? 'carousel'
              : 'blossom';
    put(kind, at, site.yaw, site.def === 'plaza' ? 0.72 : 1.25);
  } else if (now.id === 'townday' && free.small[0]) put('cake', lot(free.small[0]), site.yaw, 0.5);
  else if (now.id === 'lights' && free.small[0]) put('fir', lot(free.small[0]), site.yaw, 0.6);

  const spare = free.small.slice(free.big && big ? 0 : 1);
  for (const [k, at] of spare.entries()) {
    if (now.id === 'blossom') {
      if (k % 2 === 0) put('blossom', lot(at), roll() * 6, 1);
      else {
        const rug = lot(at, 0.09);
        const yaw = roll() * 6;
        put('rug', rug, yaw);
        const people = 2 + Math.floor(roll() * 3);
        for (let i = 0; i < people; i++) {
          const a = yaw + (i / people) * Math.PI * 2;
          plan.sit.push({
            x: rug.x + Math.cos(a) * 0.75,
            y: rug.y,
            z: rug.z + Math.sin(a) * 0.75,
            yaw: Math.PI - a,
          });
        }
      }
    } else if (now.id === 'harvest') put(k % 2 ? 'hay' : 'pumpkins', lot(at), roll() * 6, 1.2);
    else if (now.id === 'lights' || now.id === 'newyear') put('snowman', lot(at), site.yaw + roll() - 0.5);
    else put('balloons', lot(at), roll() * 6);
  }

  // Rockets go up from the back of the park, out of everybody's way.
  if (has(now.id, 'fireworks'))
    for (const x of big ? [-0.35, 0, 0.35] : [0]) plan.rockets.push(lot([x * site.w, site.d * 0.46]));

  // Where people stand: round the band if it plays, and about the park.
  const zones = free.stand;
  const areas = zones.map(([x0, x1, z0, z1]) => (x1 - x0) * (z1 - z0));
  const total = areas.reduce((a, b) => a + b, 0);
  const many = Math.min(150, Math.round(total * 0.42));
  const taken: [number, number][] = [];
  const solid = plan.props.filter((p) => p.kind !== 'barrier' && p.kind !== 'rug');
  for (let tries = 0; plan.stand.length < many && tries < many * 4; tries++) {
    let pick = roll() * total;
    let z = 0;
    while (z < zones.length - 1 && pick > areas[z]!) pick -= areas[z++]!;
    const [x0, x1, z0, z1] = zones[z]!;
    const x = x0 + (x1 - x0) * roll();
    const zz = z0 + (z1 - z0) * roll();
    if (taken.some(([a, b]) => (a - x) ** 2 + (b - zz) ** 2 < 0.8 ** 2)) continue;
    const at = lot([x, zz]);
    if (solid.some((p) => (p.x - at.x) ** 2 + (p.z - at.z) ** 2 < (PROP_ROOM[p.kind] * p.size) ** 2))
      continue;
    taken.push([x, zz]);
    const watch = plan.band && Math.hypot(plan.band.x - at.x, plan.band.z - at.z) < 13;
    const yaw = watch ? -Math.atan2(plan.band!.z - at.z, plan.band!.x - at.x) : roll() * Math.PI * 2;
    plan.stand.push({ ...at, yaw, near: watch ? 'band' : 'park' });
  }
  return plan;
}

/** How near anybody stands to each thing (m, at its plain size). */
export const PROP_ROOM: Record<PropKind, number> = {
  stage: 3.2,
  cake: 2.6,
  fir: 1.8,
  blossom: 0.7,
  rug: 1.6,
  hay: 1.1,
  pumpkins: 0.9,
  snowman: 0.9,
  balloons: 0.5,
  barrier: 0,
  carousel: 3.6,
  planter: 0.8,
  marquee: 3.4,
};

/** Points along a hanging string, `step` metres apart or so, both ends left out. */
export function alongRope(r: Rope, step: number): Spot[] {
  const d = Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y, r.b.z - r.a.z);
  const n = Math.max(2, Math.round(d / step));
  const out: Spot[] = [];
  for (let i = 1; i < n; i++) {
    const k = i / n;
    out.push({
      x: r.a.x + (r.b.x - r.a.x) * k,
      y: r.a.y + (r.b.y - r.a.y) * k - 4 * r.sag * k * (1 - k),
      z: r.a.z + (r.b.z - r.a.z) * k,
    });
  }
  return out;
}

// ---------------------------------------------------------------- those out on the street

/** Somebody strolling the fair: a round of places they stop at, over and over, each their own. */
export interface Stroll {
  /** Stops: metres along the street and right of its middle, and ticks they stand there. */
  stops: { s: number; v: number; wait: number; look: 1 | -1 }[];
  /** Metres a tick. */
  pace: number;
  /** How far into their round they were when it opened (0 to 1). */
  phase: number;
  /** Ticks a round takes. */
  round: number;
}

/** A stroller's round between the stalls, inside the way kept clear. */
export function planStroll(
  now: FestivalNow,
  st: Street,
  stalls: readonly Stall[],
  k: number,
  pace: number,
): Stroll {
  const roll = (i: number) => dice(now, 10_000 + k * 24 + i);
  const inner = Math.max(0.8, st.half - 1.9);
  const stops: Stroll['stops'] = [];
  const n = 3 + Math.floor(roll(0) * 3);
  // (They keep to a stretch of the street: nobody marches from end to end and back.)
  const mid = st.from + (st.to - st.from) * roll(1);
  for (let i = 0; i < n; i++) {
    const s = Math.max(st.from, Math.min(st.to, mid + (roll(2 + i * 3) - 0.5) * 44));
    const stall = stalls.length
      ? stalls.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a))
      : null;
    if (stall && roll(3 + i * 3) < 0.7) {
      const side = Math.sign(stall.v) as 1 | -1;
      stops.push({
        s: stall.s + (roll(4 + i * 3) - 0.5) * 1.8,
        v: side * inner,
        wait: 20 + roll(4 + i * 3) * 50,
        look: side,
      });
    } else stops.push({ s, v: (roll(4 + i * 3) * 2 - 1) * inner * 0.7, wait: roll(4 + i * 3) * 14, look: 1 });
  }
  let round = 0;
  for (let i = 0; i < n; i++) {
    const a = stops[i]!;
    const b = stops[(i + 1) % n]!;
    round += a.wait + Math.hypot(b.s - a.s, b.v - a.v) / pace;
  }
  return { stops, pace, phase: roll(20), round };
}

/** Where a stroller is `t` ticks after it opened: along and across the street, which way they face, and moving or not. */
export function strollAt(
  w: Stroll,
  t: number,
  out: { s: number; v: number; dir: number; walking: boolean },
): void {
  let left = (((t + w.phase * w.round) % w.round) + w.round) % w.round;
  const n = w.stops.length;
  for (let i = 0; i < n; i++) {
    const a = w.stops[i]!;
    const b = w.stops[(i + 1) % n]!;
    if (left < a.wait) {
      out.s = a.s;
      out.v = a.v;
      out.dir = (a.look * Math.PI) / 2;
      out.walking = false;
      return;
    }
    left -= a.wait;
    const d = Math.hypot(b.s - a.s, b.v - a.v);
    const go = d / w.pace;
    if (left < go) {
      const k = left / go;
      out.s = a.s + (b.s - a.s) * k;
      out.v = a.v + (b.v - a.v) * k;
      out.dir = Math.atan2(b.v - a.v, b.s - a.s);
      out.walking = true;
      return;
    }
    left -= go;
  }
  const a = w.stops[0]!;
  out.s = a.s;
  out.v = a.v;
  out.dir = 0;
  out.walking = false;
}

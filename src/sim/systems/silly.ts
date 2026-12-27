import { parkHere } from './themePark';
import { SILLY, SILLY_KINDS, duckFull, isSilly, type SillyKind } from '../../data/silly';
import { GRID_CELL, GRID_RES, MAP_SIZE, SHORE_HEIGHT } from '../../data/world';
import { ZONE_R } from '../../data/zones';
import { fail, ok, type CommandResult } from '../commands';
import { DMath } from '../dmath';
import { pointInRect, type Vec2 } from '../geom';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import { START_TICK_OFFSET, TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf } from '../time';
import { BState, footprint, type Building } from '../world/buildings';
import { kerbOf } from './kerbs';
import { civicDef, civicOnline, civicRect, type Civic } from '../world/civic';
import { chronicleEvent } from './chronicle';
import {
  buildingsNear,
  cityCentre,
  clearTrees,
  damageCivic,
  damageRoad,
  segmentsNear,
  type Disaster,
} from './disasters';
import { festivalScale } from './festivals';
import { toRubble } from './incidents';
import { duckWay, landing, lineLength, nearestWater, stretch, waddle } from './sillyWays';

/**
 * Silly disasters (docs/plans/silly-disasters.md): a flying saucer and a giant rubber duck.
 *
 * `SimState.silly` is kept as the festivals are: absent until the first of them is seen, so a city that never
 * meets one is the same to the bit. While one is here it is a disaster like the rest (`SimState.disasters`), with
 * a `visit`: one act at a time (coming down, walking, eating), each with where it goes and when it ends, so where
 * it is at any tick is a pure function of those (`sillyAt`), for the sim and for the page that draws it.
 *
 * Whether one comes by itself is thrown on dice of its own (the seed, the month and the kind), and so is all that
 * one does: no other system's dice ever move. Nobody is hurt: people step outside to look, and wave.
 */
export interface Silly {
  /** One has been seen and is on its way. */
  /** (`wet`: a duck that will come out of the water, not down out of the sky.) */
  coming?: { kind: SillyKind; x: number; z: number; at: number; wet?: true };
  /** Bread put out for a duck, not eaten yet. */
  bread?: { x: number; z: number }[];
  /** The town has its lights out, since this tick. */
  dark?: number;
  /** The tick the last one came. */
  last?: number;
  /** What they left: for looking at, until each is gone. */
  marks: SillyMark[];
}

/**
 * foot: a footprint; puddle: water it dripped; circle: a crop circle; car: a car on a roof (`b`: whose); shed: a
 * garden shed where no shed should be; duck: the duck, afloat; egg: what a duck leaves where there is no water.
 */
export type MarkKind = 'foot' | 'puddle' | 'circle' | 'car' | 'shed' | 'duck' | 'egg';
export interface SillyMark {
  k: MarkKind;
  x: number;
  z: number;
  /** Which way it points (radians), and how big (m; a circle's radius). */
  a: number;
  r: number;
  /** From when, and until. */
  from: number;
  until: number;
  /** The building it is on. */
  b?: number;
}

export type SillyAct =
  // The saucer: down out of the sky, once round the town, off to the next spot, lifting something, setting
  // something down, pressing a crop circle, and away.
  | 'arrive'
  | 'look'
  | 'go'
  | 'beam'
  | 'drop'
  | 'press'
  | 'leave'
  // The duck: up out of the water or down under a parachute, walking, eating (or looking for something to eat),
  // settling on the water, or up and away again.
  | 'rise'
  | 'fall'
  | 'walk'
  | 'eat'
  | 'settle'
  | 'up';
const ACTS: ReadonlySet<string> = new Set<SillyAct>([
  'arrive',
  'look',
  'go',
  'beam',
  'drop',
  'press',
  'leave',
  'rise',
  'fall',
  'walk',
  'eat',
  'settle',
  'up',
]);

/** What the saucer takes: `gone` is a house that doesn't come back. */
export type LootKind = 'trees' | 'civic' | 'gone' | 'car' | 'shed' | 'house';
export interface Loot {
  what: LootKind;
  x: number;
  z: number;
  /** The building or service building; 0 for none. */
  id: number;
  /** It is being set down again. */
  down?: true;
}

export interface Visit {
  act: SillyAct;
  from: number;
  until: number;
  /** Where it goes in this act, x and z in turn, the first where it was (a duck: a point for every step). */
  way: number[];
  /** The saucer: what it still wants, what it has aboard, and what it is lifting or setting down now. */
  wants?: Loot[];
  aboard?: Loot[];
  now?: Loot;
  /** Where its crop circle is, and how big. */
  field?: { x: number; z: number; r: number };
  /** The town had its lights out for it. */
  dark?: true;
  /** The duck: meals eaten, steps taken, and whether it came by parachute (there was no water to come from). */
  meals?: number;
  steps?: number;
  chute?: true;
  /** What it is eating: bread stalls or a park. */
  bread?: true;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (k: number) => k * k * (3 - 2 * k);

/** Dice for one thing about one visit. */
const dice = (sim: Sim, what: string): Rng => Rng.fromSeed(`${sim.state.options.seed}:silly:${what}`);

// ---------------------------------------------------------------- where it is

/**
 * Where a visitor is at `tick` and which way it faces. A duck walks along its way a step at a time; a saucer
 * glides from one spot to the next, and goes round in a circle to look.
 */
export function sillyAt(v: Visit, tick: number): { x: number; z: number; a: number } {
  const w = v.way;
  const n = w.length / 2;
  const t = clamp(tick, v.from, v.until);
  const span = Math.max(1, v.until - v.from);
  if (n < 2) return { x: w[0]!, z: w[1]!, a: 0 };
  if (v.act === 'look') {
    // Once round the middle (the second point), starting from where it came down.
    const [dx, dz] = [w[0]! - w[2]!, w[1]! - w[3]!];
    const turn = ease((t - v.from) / span) * Math.PI * 2;
    const [c, s] = [DMath.cos(turn), DMath.sin(turn)];
    return { x: w[2]! + dx * c - dz * s, z: w[3]! + dx * s + dz * c, a: turn };
  }
  if (v.act === 'walk') {
    const f = clamp((t - v.from) / SILLY.duck.stride, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const k = f - i;
    const [x0, z0, x1, z1] = [w[i * 2]!, w[i * 2 + 1]!, w[i * 2 + 2]!, w[i * 2 + 3]!];
    return { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, a: DMath.atan2(z1 - z0, x1 - x0) };
  }
  const [x0, z0, x1, z1] = [w[0]!, w[1]!, w[2]!, w[3]!];
  const a = DMath.atan2(z1 - z0, x1 - x0);
  // Eating, settling and the rest stand on the first point and look towards the second.
  if (v.act !== 'go' && v.act !== 'arrive') return { x: x0, z: z0, a };
  const k = ease((t - v.from) / span);
  return { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, a };
}

// ---------------------------------------------------------------- whether one may come

/** Why none may come now (said to whoever tries to set one loose), or null. */
export function sillyForbids(sim: Sim): string | null {
  const s = sim.state;
  if (s.scenario?.status === 'playing')
    return s.options.challenge ? 'Not in the middle of a challenge' : 'Not in the middle of a scenario';
  if (s.options.match) return 'Not in the middle of a match';
  const w = s.war;
  if (w?.battle || w?.incoming?.some((r) => r.warned) || w?.atom?.inbound)
    return 'Not with raiders about: it keeps well away';
  if (s.silly?.coming || s.disasters.some((d) => isSilly(d.kind)))
    return 'One visitor at a time. Wait for this one to go home.';
  return null;
}

/** Hourly: is one seen today? And what the dark costs the shops, and what has faded. */
export function sillyHour(sim: Sim): void {
  const s = sim.state;
  tidy(sim);
  if (s.silly?.dark !== undefined) sim.spend(lightsCost(sim), 'lightsOut');
  const o = s.options;
  if (!o.disasters || o.editor || o.match || o.challenge || s.scenario) return;
  const now = dateOf(s.tick);
  if (now.totalMonths < SILLY.from || s.totals.population < SILLY.minPopulation) return;
  // (Never in the middle of anything else, nor to a city at war.)
  if (s.disasters.length || atWar(sim) || sillyForbids(sim)) return;
  if (s.silly?.last !== undefined && s.tick - s.silly.last < SILLY.gap * TICKS_PER_MONTH) return;
  for (const kind of SILLY_KINDS) {
    if (now.hour !== SILLY.seen[kind]) continue;
    const rng = dice(sim, `${kind}:${now.totalMonths}`);
    if (!rng.chance(1 / SILLY.every)) continue;
    const at = kind === 'ufo' ? cityCentre(sim) : duckGoal(sim);
    const start = now.totalMonths * TICKS_PER_MONTH - START_TICK_OFFSET;
    onItsWay(sim, kind, at, start + SILLY.comes[kind] * TICKS_PER_HOUR);
    return;
  }
}

/** A war declared and not over. */
function atWar(sim: Sim): boolean {
  return !!sim.state.war?.diplomacy?.wars.length;
}

/** Where a duck would like its breakfast: the middle of town, or, falling from the sky, a walk away from it. */
function duckGoal(sim: Sim): Vec2 {
  const c = cityCentre(sim);
  if (nearestWater(sim, c, SILLY.duck.water)) return c;
  const a = dice(sim, `duck:${sim.state.tick}:from`).next() * Math.PI * 2;
  const at = (v: number) => clamp(v, 60, MAP_SIZE - 60);
  return { x: at(c.x + DMath.cos(a) * 280), z: at(c.z + DMath.sin(a) * 280) };
}

/** Set one loose, from the disasters menu (`startDisaster`). It is here within the hour. */
export function setLoose(sim: Sim, kind: SillyKind, at: Vec2, dryRun: boolean): CommandResult {
  const no = sillyForbids(sim);
  if (no) return { ok: false, reason: no, at };
  if (!dryRun) onItsWay(sim, kind, at, sim.state.tick + SILLY.toolWarning);
  return { ok: true, cost: 0 };
}

/**
 * Disasters are switched off: one seen on its way that nobody sent for stays away, as a flood does. (One set loose
 * from the menu is what the mayor asked for: that may be done with disasters off.)
 */
export function calledOff(sim: Sim): void {
  const silly = sim.state.silly;
  if (!silly?.coming || silly.coming.at === silly.last! + SILLY.toolWarning) return;
  delete silly.coming;
  delete silly.dark;
  delete silly.bread;
  sim.disastersChanged();
}

function onItsWay(sim: Sim, kind: SillyKind, near: Vec2, at: number): void {
  const s = sim.state;
  const silly = (s.silly ??= { marks: [] });
  // The duck is seen where it will come ashore, so bread can be put in its way.
  const wet = kind === 'duck' ? nearestWater(sim, near, SILLY.duck.water) : null;
  const { x, z } = wet ?? near;
  silly.coming = { kind, x: round1(x), z: round1(z), at, ...(wet ? { wet: true as const } : {}) };
  silly.last = s.tick;
  sim.disastersChanged();
  sim.events.push({
    kind: 'sillyComing',
    id: 0,
    info: { what: kind, x: silly.coming.x, z: silly.coming.z, at, ...(wet ? { water: 1 } : {}) },
  });
}

// ---------------------------------------------------------------- what a mayor can do

/** What an hour in the dark costs the shops. */
export function lightsCost(sim: Sim): number {
  return Math.max(10, Math.round(sim.state.totals.population * SILLY.lights.perResident));
}

/** Lights out, or on again (`lightsOut`): a saucer finds nothing to look at in a dark town. */
export function lightsOut(sim: Sim, on: boolean, dryRun: boolean): CommandResult {
  const s = sim.state;
  const silly = s.silly;
  if (on) {
    if (silly?.dark !== undefined) return fail('The lights are out already');
    const here = s.disasters.some((d) => d.kind === 'ufo') || silly?.coming?.kind === 'ufo';
    if (!silly || !here) return fail('There is nothing up there to hide from');
  } else if (silly?.dark === undefined) return fail('The lights are on');
  if (dryRun) return ok(0);
  if (on) silly!.dark = s.tick;
  else delete silly!.dark;
  sim.disastersChanged();
  return ok(0);
}

/** Put out bread (`layBread`): a duck on its way, or here, goes to the nearest there is. */
export function layBread(sim: Sim, at: Vec2, dryRun: boolean): CommandResult {
  const s = sim.state;
  const silly = s.silly;
  const duck = s.disasters.find((d) => d.kind === 'duck');
  const { cost, most } = SILLY.bread;
  if (!silly || (!duck && silly.coming?.kind !== 'duck')) return fail('There is no duck about to eat it');
  if (duck && (['settle', 'up'].includes(duck.visit!.act) || duckFull(duck, s.tick)))
    return fail('It has eaten its fill');
  if ((silly.bread?.length ?? 0) >= most) return fail('That is all the bread the bakers have today', { at });
  if (at.x < 20 || at.z < 20 || at.x > MAP_SIZE - 20 || at.z > MAP_SIZE - 20)
    return fail('Outside city limits', { at });
  if (sim.terrain.heightAt(at.x, at.z) < SHORE_HEIGHT) return fail('The bread would go soggy', { at });
  for (const id of sim.bldHash.queryPoint(at.x, at.z, 8)) {
    const b = s.buildings.get(id);
    if (b && pointInRect(at, footprint(b))) return fail('Somebody’s house is in the way', { at });
  }
  // (A park is just the place.)
  for (const id of sim.civHash.queryPoint(at.x, at.z, 8)) {
    const c = s.civics.get(id);
    if (c && civicDef(c).category !== 'parks' && pointInRect(at, civicRect(c)))
      return fail('A city building is in the way', { at });
  }
  if (silly.bread?.some((b) => DMath.hypot(b.x - at.x, b.z - at.z) < 40))
    return fail('There is bread there already', { at });
  if (!s.options.sandbox && s.treasury < cost) return fail('Not enough money', { at });
  if (dryRun) return ok(cost);
  sim.spend(cost, 'bread');
  (silly.bread ??= []).push({ x: round1(at.x), z: round1(at.z) });
  if (duck) smells(sim, duck);
  sim.disastersChanged();
  return ok(cost);
}

/** Bread has been put out while it was on its way somewhere: it turns towards it. */
function smells(sim: Sim, d: Disaster): void {
  const v = d.visit!;
  if (v.act !== 'walk') return;
  const at = sillyAt(v, sim.state.tick);
  walkOn(sim, d, at);
}

// ---------------------------------------------------------------- while it is here

/** Every tick while one is on its way or here. */
export function sillyTick(sim: Sim): void {
  const s = sim.state;
  const c = s.silly?.coming;
  if (c && s.tick >= c.at) arrives(sim, c);
  for (const d of [...s.disasters]) {
    const v = d.visit;
    if (!v) continue;
    if (v.act === 'walk') footfall(sim, d, v);
    if (s.tick >= v.until) nextAct(sim, d, v);
  }
}

function arrives(sim: Sim, c: NonNullable<Silly['coming']>): void {
  const s = sim.state;
  delete s.silly!.coming;
  sim.disastersChanged();
  // (Raiders came first: it thinks better of it.)
  const w = s.war;
  if (w?.battle || w?.atom?.inbound) {
    delete s.silly!.dark;
    delete s.silly!.bread;
    return;
  }
  const t = s.tick;
  const d: Disaster = {
    id: s.nextId++,
    kind: c.kind,
    x: c.x,
    z: c.z,
    start: t,
    // (Until it goes: its last act sets it.)
    end: t + TICKS_PER_MONTH * 12,
    size: 0,
    heading: 0,
    seed: 0,
    struck: false,
    destroyed: 0,
    damaged: 0,
    roads: 0,
    casualties: 0,
    visit: c.kind === 'ufo' ? ufoArrives(sim, c) : duckArrives(sim, c),
  };
  d.size = c.kind === 'ufo' ? SILLY.ufo.reach : SILLY.duck.foot;
  s.disasters.push(d);
  sim.events.push({ kind: 'disaster', id: d.id });
  chronicleEvent(sim, 'disaster', d.kind);
}

function act(sim: Sim, v: Visit, what: SillyAct, ticks: number, way: number[]): void {
  v.act = what;
  v.from = sim.state.tick;
  v.until = v.from + Math.max(1, Math.round(ticks));
  v.way = way.map(round1);
  sim.disastersChanged();
}

function nextAct(sim: Sim, d: Disaster, v: Visit): void {
  if (d.kind === 'ufo') ufoNext(sim, d, v);
  else duckNext(sim, d, v);
}

/** It has gone: over like any other disaster, with a report of its own, about where it left something to see. */
function goes(sim: Sim, d: Disaster, see: Vec2, info: Record<string, number>): void {
  const silly = sim.state.silly!;
  delete silly.dark;
  delete silly.bread;
  d.end = sim.state.tick;
  Object.assign((d.report ??= {}), info, { x: round1(see.x), z: round1(see.z) });
}

// ---------------------------------------------------------------- the saucer

function ufoArrives(sim: Sim, c: Vec2): Visit {
  const { arrive, circleAt } = SILLY.ufo;
  const t = sim.state.tick;
  // It comes down a little way off, and goes round from there.
  const a = dice(sim, `ufo:${t}:from`).next() * Math.PI * 2;
  const [x, z] = [c.x + DMath.cos(a) * circleAt, c.z + DMath.sin(a) * circleAt];
  const far = [x + DMath.cos(a) * 700, z + DMath.sin(a) * 700];
  return {
    act: 'arrive',
    from: t,
    until: t + arrive,
    way: [far[0]!, far[1]!, x, z].map(round1),
    wants: wishList(sim, c),
    aboard: [],
  };
}

/** What it would like, in the order it goes for them: whatever of each there is nearby. */
function wishList(sim: Sim, at: Vec2): Loot[] {
  const s = sim.state;
  const rng = dice(sim, `ufo:${s.tick}:wants`);
  const { reach } = SILLY.ufo;
  const out: Loot[] = [];
  const add = (what: LootKind, p: Vec2 | null | undefined, id = 0) => {
    if (p) out.push({ what, x: round1(p.x), z: round1(p.z), id });
  };
  const near = buildingsNear(sim, at.x, at.z, reach).filter((b) => b.state === BState.Active && !b.fire);
  const houses = near.filter((b) => b.zone === ZONE_R && b.density === 0 && !b.flooded);
  const pick = <T>(list: T[]): T | undefined =>
    list.length ? list.splice(rng.int(list.length), 1)[0] : undefined;
  add('trees', pick(woods(sim, at, reach)));
  const services = [...s.civics.values()]
    .filter((c) => civicDef(c).service && civicOnline(c) && DMath.hypot(c.x - at.x, c.z - at.z) < reach)
    .sort((a, b) => a.id - b.id);
  const service = pick(services);
  add('civic', service, service?.id);
  // (A hamlet keeps all its houses.)
  if (houses.length > 12) {
    const b = pick(houses);
    add('gone', b, b?.id);
  }
  const parked = pick([...near]);
  const kerb = parked && kerbOf(sim, sim.graph(), parked);
  if (kerb) add('car', sim.net.curve(kerb.seg).pointAt(kerb.s));
  const home = houses.length > 1 ? pick(houses) : undefined;
  if (home) {
    // Its shed stands at the bottom of the garden, away from the road.
    const back = home.d * 4 - 1;
    const [c, z] = [DMath.cos(home.angle), DMath.sin(home.angle)];
    add('shed', { x: home.x - z * home.side * back, z: home.z + c * home.side * back }, home.id);
  }
  const painted = pick(houses);
  add('house', painted, painted?.id);
  return out;
}

/** Cells thick with trees near a spot. */
function woods(sim: Sim, at: Vec2, reach: number): Vec2[] {
  const out: Vec2[] = [];
  const { trees } = sim.state;
  eachCell(at, reach, (x, z, k) => {
    if (trees[k]! >= 110) out.push({ x, z });
  });
  return out;
}

/** The raster's cells whose middles lie within `r` of a spot, in order. */
function eachCell(at: Vec2, r: number, fn: (x: number, z: number, k: number) => void): void {
  for (
    let j = Math.max(0, Math.floor((at.z - r) / GRID_CELL));
    j <= Math.min(GRID_RES - 1, Math.floor((at.z + r) / GRID_CELL));
    j++
  )
    for (
      let i = Math.max(0, Math.floor((at.x - r) / GRID_CELL));
      i <= Math.min(GRID_RES - 1, Math.floor((at.x + r) / GRID_CELL));
      i++
    ) {
      const [x, z] = [(i + 0.5) * GRID_CELL, (j + 0.5) * GRID_CELL];
      if (DMath.hypot(x - at.x, z - at.z) <= r) fn(x, z, j * GRID_RES + i);
    }
}

function flyTo(sim: Sim, v: Visit, to: Vec2): void {
  const at = sillyAt(v, sim.state.tick);
  const { speed, hop } = SILLY.ufo;
  act(sim, v, 'go', clamp(DMath.hypot(to.x - at.x, to.z - at.z) / speed, hop[0], hop[1]), [
    at.x,
    at.z,
    to.x,
    to.z,
  ]);
}

function ufoNext(sim: Sim, d: Disaster, v: Visit): void {
  const s = sim.state;
  const u = SILLY.ufo;
  const at = sillyAt(v, s.tick);
  const wants = (v.wants ??= []);
  const aboard = (v.aboard ??= []);
  if (v.act === 'leave') {
    return goes(sim, d, v.field ?? at, {
      taken: d.report?.taken ?? 0,
      painted: d.report?.painted ?? 0,
      circle: v.field ? Math.round(v.field.r) : 0,
      dark: v.dark ? 1 : 0,
    });
  }
  if (v.act === 'arrive') {
    // In the dark it has only a quick look.
    const quick = s.silly?.dark !== undefined ? 0.6 : 1;
    return act(sim, v, 'look', u.look * quick, [at.x, at.z, d.x, d.z]);
  }
  if (v.act === 'go' && v.now) {
    // Over it now: down comes the beam.
    const here = [at.x, at.z];
    if (v.now.down) return act(sim, v, 'drop', u.drop, here);
    if (lift(sim, d, v.now)) return act(sim, v, 'beam', u.beam, here);
    delete v.now;
  } else if (v.act === 'go') {
    pressCircle(sim, d, v);
    return act(sim, v, 'press', u.press, [at.x, at.z]);
  } else if (v.act === 'beam') {
    if (['car', 'shed', 'house'].includes(v.now!.what)) aboard.unshift(v.now!);
    delete v.now;
  } else if (v.act === 'drop') {
    setDown(sim, d, v.now!);
    aboard.shift();
    delete v.now;
  }
  // Nothing to see in a dark town: it gives back what it has, and goes.
  if (s.silly?.dark !== undefined && wants.length) {
    v.dark = true;
    wants.length = 0;
  }
  const want = wants.shift();
  if (want) {
    v.now = want;
    return flyTo(sim, v, want);
  }
  // (What has nowhere to go back to is kept: its house, or its road, may have been cleared from under the beam.)
  while (aboard.length) {
    const back = aboard[0]!;
    const to = setDownAt(sim, back, d);
    if (to) {
      v.now = { what: back.what, x: round1(to.x), z: round1(to.z), id: to.id, down: true };
      return flyTo(sim, v, v.now);
    }
    aboard.shift();
  }
  if (v.act !== 'press' && !v.field) {
    const field = openField(sim, d, v.dark ? u.circle.dark : u.circle.lit);
    if (field) {
      v.field = { x: field.x, z: field.z, r: field.r };
      return flyTo(sim, v, field);
    }
  }
  const a = dice(sim, `ufo:${d.id}:away`).next() * Math.PI * 2;
  act(sim, v, 'leave', u.leave, [at.x, at.z, at.x + DMath.cos(a) * 100, at.z + DMath.sin(a) * 100]);
}

/** Up it goes. False if there is nothing there any more. */
function lift(sim: Sim, d: Disaster, l: Loot): boolean {
  const s = sim.state;
  const took = () => {
    d.report = { ...d.report, taken: (d.report?.taken ?? 0) + 1 };
    return true;
  };
  if (l.what === 'trees') {
    clearTrees(sim, l.x, l.z, 15);
    return took();
  }
  if (l.what === 'car') return took();
  if (l.what === 'civic') {
    const c = s.civics.get(l.id);
    if (!c || c.damage) return false;
    damageCivic(sim, c, SILLY.ufo.civicHours, d);
    return took();
  }
  const b = s.buildings.get(l.id);
  if (!b || b.state !== BState.Active) return false;
  if (l.what === 'shed') return took();
  if (l.what === 'gone') {
    toRubble(sim, b, 'beamed');
    d.destroyed++;
    return took();
  }
  // Only its footings are left, with the family waving from the lawn, until it is set down again.
  b.state = BState.Construction;
  b.progress = 0;
  sim.markBuildingDirty(b.id);
  return took();
}

/** Where something aboard is put back: hardly ever where it belongs. */
function setDownAt(sim: Sim, l: Loot, d: Disaster): (Vec2 & { id: number }) | null {
  const s = sim.state;
  const rng = dice(sim, `ufo:${d.id}:${l.what}`);
  if (l.what === 'house') return s.buildings.has(l.id) ? { x: l.x, z: l.z, id: l.id } : null;
  if (l.what === 'car') {
    const roofs = buildingsNear(sim, d.x, d.z, SILLY.ufo.reach).filter((b) => b.state === BState.Active);
    if (!roofs.length) return null;
    // On the grandest of a handful, where everybody can see it.
    let b = roofs[rng.int(roofs.length)]!;
    for (let i = 0; i < 7; i++) {
      const o = roofs[rng.int(roofs.length)]!;
      if ((o.density + 1) * o.w * o.d > (b.density + 1) * b.w * b.d) b = o;
    }
    return { x: b.x, z: b.z, id: b.id };
  }
  // The shed: in the middle of a park, or in the middle of a road.
  const parks = parksNear(sim, d, SILLY.ufo.reach * 2);
  if (parks.length) {
    const c = parks[rng.int(parks.length)]!;
    return { x: c.x, z: c.z, id: 0 };
  }
  // (The highway's own road begins off the map: a shed out there was never seen, and no save would keep it.)
  const roads = segmentsNear(sim, d.x, d.z, SILLY.ufo.reach)
    .map(({ seg }) => sim.net.curve(seg))
    .map((curve) => curve.pointAt(curve.length / 2))
    .filter(spot);
  if (!roads.length) return { x: d.x, z: d.z, id: 0 };
  return { ...roads[rng.int(roads.length)]!, id: 0 };
}

function setDown(sim: Sim, d: Disaster, l: Loot): void {
  const rng = dice(sim, `ufo:${d.id}:${l.what}:down`);
  const months = SILLY.oddMonths;
  if (l.what === 'car')
    return mark(sim, { k: 'car', x: l.x, z: l.z, a: rng.next() * 6, r: 3, b: l.id }, months);
  if (l.what === 'shed') return mark(sim, { k: 'shed', x: l.x, z: l.z, a: rng.next() * 6, r: 3 }, months);
  const b = sim.state.buildings.get(l.id);
  if (!b || (b.state !== BState.Construction && b.state !== BState.Active)) return;
  b.state = BState.Active;
  b.progress = 1;
  // Back where it was, though not quite as it was: another of its type's looks.
  b.variant += 1 + rng.int(9);
  sim.markBuildingDirty(b.id);
  d.damaged++;
  d.report = { ...d.report, painted: (d.report?.painted ?? 0) + 1 };
}

/**
 * Where the crop circle goes: the nearest open, level field to where it is, with few trees to press down, and seen
 * from the houses without standing on their toes. In a town with no field that big the circle is a smaller one.
 */
function openField(sim: Sim, at: Vec2, most: number): (Vec2 & { r: number }) | null {
  const wd = sim.waterDist();
  const free = clearance(sim);
  const { lit, some, dark } = SILLY.ufo.circle;
  for (const r of [lit, some, dark]) {
    if (r > most) continue;
    let best: { x: number; z: number; r: number; score: number } | null = null;
    eachCell(at, SILLY.ufo.circleReach, (x, z, k) => {
      if (x < r + 20 || z < r + 20 || x > MAP_SIZE - r - 20 || z > MAP_SIZE - r - 20) return;
      if (wd[k]! < r + 12 || free[k]! < r) return;
      const away = DMath.hypot(x - at.x, z - at.z);
      const score = away + sim.state.trees[k]! * 1.5;
      if (away < 90 || (best && score >= best.score)) return;
      if (!clear(sim, x, z, r)) return;
      best = { x, z, r, score };
    });
    if (best) return best;
  }
  return null;
}

/** How far each cell of the map is from anything built (m, near enough): a look over a big city in one go. */
function clearance(sim: Sim): Float32Array {
  const out = new Float32Array(GRID_RES * GRID_RES).fill(1e6);
  const built = (x: number, z: number) => {
    const [cx, cz] = [Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)];
    if (cx >= 0 && cz >= 0 && cx < GRID_RES && cz < GRID_RES) out[cz * GRID_RES + cx] = 0;
  };
  for (const b of sim.state.buildings.values()) built(b.x, b.z);
  for (const c of sim.state.civics.values()) built(c.x, c.z);
  for (const id of sim.state.net.segments.keys()) {
    const curve = sim.net.curve(id);
    for (let along = 0; along <= curve.length; along += GRID_CELL) {
      const p = curve.pointAt(along);
      built(p.x, p.z);
    }
  }
  const step = (k: number, from: number, by: number) => {
    if (out[from]! + by < out[k]!) out[k] = out[from]! + by;
  };
  const [side, corner] = [GRID_CELL, GRID_CELL * 1.4];
  for (let z = 0; z < GRID_RES; z++)
    for (let x = 0; x < GRID_RES; x++) {
      const k = z * GRID_RES + x;
      if (x) step(k, k - 1, side);
      if (!z) continue;
      step(k, k - GRID_RES, side);
      if (x) step(k, k - GRID_RES - 1, corner);
      if (x < GRID_RES - 1) step(k, k - GRID_RES + 1, corner);
    }
  for (let z = GRID_RES - 1; z >= 0; z--)
    for (let x = GRID_RES - 1; x >= 0; x--) {
      const k = z * GRID_RES + x;
      if (x < GRID_RES - 1) step(k, k + 1, side);
      if (z === GRID_RES - 1) continue;
      step(k, k + GRID_RES, side);
      if (x < GRID_RES - 1) step(k, k + GRID_RES + 1, corner);
      if (x) step(k, k + GRID_RES - 1, corner);
    }
  return out;
}

/** Nothing built within `r` of a spot, and the ground near enough level. */
function clear(sim: Sim, x: number, z: number, r: number): boolean {
  if (taken(sim, x, z, r)) return false;
  const h = sim.terrain.heightAt(x, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (Math.abs(sim.terrain.heightAt(x + DMath.cos(a) * r, z + DMath.sin(a) * r) - h) > r * 0.22)
      return false;
  }
  return true;
}

function taken(sim: Sim, x: number, z: number, r: number): boolean {
  if (sim.bldHash.queryPoint(x, z, r).length || segmentsNear(sim, x, z, r + 9).length) return true;
  return sim.civHash.queryPoint(x, z, r).length > 0 || parkHere(sim, x, z, r);
}

function pressCircle(sim: Sim, d: Disaster, v: Visit): void {
  const { x, z, r } = v.field!;
  const s = sim.state;
  clearTrees(sim, x, z, r + 4);
  mark(sim, { k: 'circle', x, z, a: dice(sim, `ufo:${d.id}:circle`).next() * 6, r }, SILLY.ufo.circleMonths);
  // The trees it took are put back in a ring round it, very neatly.
  if (!d.report?.taken || v.dark) return;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [tx, tz] = [x + DMath.cos(a) * (r + 18), z + DMath.sin(a) * (r + 18)];
    const k = Math.floor(tz / GRID_CELL) * GRID_RES + Math.floor(tx / GRID_CELL);
    if (tx < 0 || tz < 0 || tx >= MAP_SIZE || tz >= MAP_SIZE || s.trees[k]! > 60) continue;
    if (s.beach?.[k] || sim.waterDist()[k]! < 16 || taken(sim, tx, tz, 14)) continue;
    s.trees[k] = 90;
    sim.markTreesDirty(k);
  }
}

// ---------------------------------------------------------------- the duck

const parksNear = (sim: Sim, at: Vec2, r: number): Civic[] =>
  [...sim.state.civics.values()]
    .filter(
      (c) =>
        civicDef(c).category === 'parks' &&
        !civicDef(c).leisure &&
        civicOnline(c) &&
        DMath.hypot(c.x - at.x, c.z - at.z) < r,
    )
    .sort((a, b) => a.id - b.id);

function duckArrives(sim: Sim, c: Vec2): Visit {
  const { rise, fall } = SILLY.duck;
  const t = sim.state.tick;
  const wet = nearestWater(sim, c, 30);
  const at = wet ?? landing(sim, c);
  if (wet) onlyOne(sim, 'duck', at);
  return {
    act: wet ? 'rise' : 'fall',
    from: t,
    until: t + (wet ? rise : fall),
    way: [at.x, at.z].map(round1),
    meals: 0,
    steps: 0,
    ...(wet ? {} : { chute: true as const }),
  };
}

const nearestOf = <T extends Vec2>(list: readonly T[], at: Vec2): T | null => {
  let best: T | null = null;
  let d = Infinity;
  for (const p of list) {
    const q = DMath.hypot(p.x - at.x, p.z - at.z);
    if (q < d) [best, d] = [p, q];
  }
  return best;
};

/**
 * Where to next: the nearest bread; or, before it has eaten, the nearest park (somebody there always has some);
 * or, in a town with neither, the middle of it, to look. Fed, it goes home to the water.
 */
function walkOn(sim: Sim, d: Disaster, at: Vec2): void {
  const v = d.visit!;
  const bread = duckFull(d, sim.state.tick) ? null : nearestOf(sim.state.silly?.bread ?? [], at);
  delete v.bread;
  if (!bread && v.meals) {
    const water = nearestWater(sim, at, Infinity);
    if (!water || v.chute) {
      // Nowhere to swim: a gust takes its parachute. It leaves something to remember it by.
      const [x, z] = v.way.length > 2 ? [v.way[2]!, v.way[3]!] : [at.x, at.z];
      onlyOne(sim, 'egg', { x, z });
      mark(sim, { k: 'egg', x, z, a: 0, r: 4 }, SILLY.duck.floatMonths);
      return act(sim, v, 'up', SILLY.duck.up, [at.x, at.z]);
    }
    return walks(sim, v, duckWay(sim, at, water), 0);
  }
  const parks = parksNear(sim, at, MAP_SIZE);
  // (From the sky it may land beside one: it stretches its legs first.)
  const walk = v.chute ? parks.filter((c) => DMath.hypot(c.x - at.x, c.z - at.z) > 180) : [];
  const to = bread ?? nearestOf(walk.length ? walk : parks, at) ?? cityCentre(sim);
  if (bread) v.bread = true;
  walks(sim, v, duckWay(sim, at, to), SILLY.duck.reach);
}

function walks(sim: Sim, v: Visit, line: Vec2[], short: number): void {
  const { stride, step, steps, sway } = SILLY.duck;
  const way = stretch(line, clamp(lineLength(line) / steps, step[0], step[1]), short);
  const phase = dice(sim, `duck:${sim.state.tick}:waddle`).next() * 6;
  act(sim, v, 'walk', (way.length / 2 - 1) * stride, waddle(way, sway, phase));
}

function duckNext(sim: Sim, d: Disaster, v: Visit): void {
  const { eat, settle, floatMonths } = SILLY.duck;
  const s = sim.state;
  const at = sillyAt(v, s.tick);
  if (v.act === 'settle' || v.act === 'up') {
    if (v.act === 'settle') mark(sim, { k: 'duck', x: at.x, z: at.z, a: at.a, r: 17 }, floatMonths);
    const egg = v.act === 'up' ? s.silly!.marks.findLast((m) => m.k === 'egg') : undefined;
    return goes(sim, d, egg ?? at, {
      meals: v.meals ?? 0,
      steps: v.steps ?? 0,
      chute: v.chute ? 1 : 0,
      bread: d.report?.bread ?? 0,
    });
  }
  if (v.act === 'fall') {
    // A bump, and a pair of footprints.
    for (const side of [-1, 1]) tread(sim, d, v, at, side);
    return walkOn(sim, d, at);
  }
  if (v.act === 'rise') return walkOn(sim, d, at);
  if (v.act === 'walk') {
    const home = !v.bread && (v.meals ?? 0) > 0;
    if (home) {
      onlyOne(sim, 'duck', at);
      return act(sim, v, 'settle', settle, [
        at.x,
        at.z,
        at.x + DMath.cos(at.a) * 9,
        at.z + DMath.sin(at.a) * 9,
      ]);
    }
    const bread = v.bread ? nearestOf(s.silly?.bread ?? [], at) : null;
    const to = bread ??
      nearestOf(parksNear(sim, at, 200), at) ?? { x: at.x + DMath.cos(at.a), z: at.z + DMath.sin(at.a) };
    return act(sim, v, 'eat', eat, [at.x, at.z, to.x, to.z]);
  }
  // Eaten up.
  v.meals = (v.meals ?? 0) + 1;
  if (v.bread && s.silly?.bread) {
    const eaten = nearestOf(s.silly.bread, at);
    s.silly.bread = s.silly.bread.filter((b) => b !== eaten);
    if (!s.silly.bread.length) delete s.silly.bread;
    d.report = { ...d.report, bread: (d.report?.bread ?? 0) + 1 };
  }
  walkOn(sim, d, at);
}

/** Which foot comes down at the `n`th step of a walk: 1 or −1 (right or left of its way). */
export const footOf = (n: number): 1 | -1 => (n % 2 ? 1 : -1);

/** A foot comes down every stride: on whatever is there. */
function footfall(sim: Sim, d: Disaster, v: Visit): void {
  const t = sim.state.tick - v.from;
  if (t <= 0 || t % SILLY.duck.stride) return;
  v.steps = (v.steps ?? 0) + 1;
  tread(sim, d, v, sillyAt(v, sim.state.tick), footOf(t / SILLY.duck.stride));
}

function tread(sim: Sim, d: Disaster, v: Visit, at: { x: number; z: number; a: number }, side: number): void {
  const s = sim.state;
  const k = SILLY.duck;
  const x = round1(at.x - DMath.sin(at.a) * k.side * side);
  const z = round1(at.z + DMath.cos(at.a) * k.side * side);
  if (x < 0 || z < 0 || x > MAP_SIZE || z > MAP_SIZE) return;
  if (sim.terrain.heightAt(x, z) < SHORE_HEIGHT) return;
  clearTrees(sim, x, z, k.foot + 3);
  const foot = { x, z };
  const most = clamp(Math.round(s.buildings.size * k.squash.share), k.squash.min, k.squash.max);
  for (const b of buildingsNear(sim, x, z, 26)) {
    if (d.destroyed >= most) break;
    if (b.state === BState.Rubble || !stoodOn(b, foot, k.foot)) continue;
    toRubble(sim, b, 'squashed');
    d.destroyed++;
  }
  for (const id of [...sim.civHash.queryPoint(x, z, k.foot)].sort((a, b) => a - b)) {
    const c = s.civics.get(id);
    // (It is very careful in parks.)
    if (!c || c.damage || civicDef(c).category === 'parks' || !pointInRect(foot, civicRect(c, -2))) continue;
    if (d.damaged >= k.civics) break;
    damageCivic(sim, c, k.civicHours, d);
  }
  if (!(((v.steps ?? 0) >> 1) % k.crack))
    for (const { seg } of segmentsNear(sim, x, z, 6))
      if (!s.roadDamage.has(seg)) damageRoad(sim, seg, k.roadHours, d);
  mark(sim, { k: 'foot', x, z, a: at.a, r: k.foot }, k.printMonths);
  if (!v.chute && (v.steps ?? 0) <= k.drips && (v.steps ?? 0) % 3 === 1)
    mark(sim, { k: 'puddle', x: round1(at.x), z: round1(at.z), a: at.a, r: 5 + ((v.steps ?? 0) % 4) }, 1);
}

/** Is a building under a foot? One on its lot, or with its toes over the hedge. */
const stoodOn = (b: Building, foot: Vec2, r: number): boolean => pointInRect(foot, footprint(b, -r * 0.4));

// ---------------------------------------------------------------- what they leave

function mark(sim: Sim, m: Omit<SillyMark, 'from' | 'until'>, months: number): void {
  const s = sim.state;
  const { marks } = s.silly!;
  marks.push({ ...m, from: s.tick, until: s.tick + Math.round(months * TICKS_PER_MONTH) });
  if (marks.length > SILLY.marks) {
    const k = marks.findIndex((o) => o.k === 'foot' || o.k === 'puddle');
    marks.splice(Math.max(0, k), 1);
  }
  sim.disastersChanged();
}

/**
 * One duck to a spot, and one egg: the last one still afloat where this one comes up or settles is this one (a duck
 * always swims at the water nearest the park, and two there were drawn as one with two heads).
 */
function onlyOne(sim: Sim, k: 'duck' | 'egg', at: Vec2): void {
  const silly = sim.state.silly!;
  const kept = silly.marks.filter((m) => m.k !== k || DMath.hypot(m.x - at.x, m.z - at.z) > SILLY.duck.apart);
  if (kept.length === silly.marks.length) return;
  silly.marks = kept;
  sim.disastersChanged();
}

/** Hourly: what has faded goes, and so does what has been built over. */
function tidy(sim: Sim): void {
  const s = sim.state;
  const silly = s.silly;
  if (!silly?.marks.length) return;
  const kept = silly.marks.filter((m) => {
    if (s.tick >= m.until) return false;
    if (m.k === 'circle') return !taken(sim, m.x, m.z, m.r * 0.7);
    if (m.k === 'car') return s.buildings.get(m.b!)?.state === BState.Active;
    if (m.k === 'egg' || m.k === 'shed') return !sim.bldHash.queryPoint(m.x, m.z, 1).length;
    return true;
  });
  if (kept.length === silly.marks.length) return;
  silly.marks = kept;
  sim.disastersChanged();
}

/** Visitors who come today to see what is left (`specialisationsHour`, beside a festival's). */
export function sillyVisitors(sim: Sim): number {
  const silly = sim.state.silly;
  if (!silly?.marks.length) return 0;
  const { visitors, ufo } = SILLY;
  let n = 0;
  for (const m of silly.marks) {
    const left = clamp((m.until - sim.state.tick) / (m.until - m.from), 0, 1);
    if (m.k === 'circle') n += visitors.circle * left * (m.r / ufo.circle.lit) * (m.r / ufo.circle.lit);
    else if (m.k === 'duck') n += visitors.duck * left;
    else if (m.k === 'egg') n += visitors.egg * left;
  }
  return n ? Math.round(n * festivalScale(sim)) : 0;
}

// ---------------------------------------------------------------- a save's, read like a stranger's

const MARKS: ReadonlySet<string> = new Set<MarkKind>([
  'foot',
  'puddle',
  'circle',
  'car',
  'shed',
  'duck',
  'egg',
]);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const spot = (p: unknown): p is Vec2 => {
  const q = p as Vec2 | null;
  return !!q && num(q.x) && num(q.z) && q.x >= 0 && q.z >= 0 && q.x <= MAP_SIZE && q.z <= MAP_SIZE;
};
const LOOT: ReadonlySet<string> = new Set<LootKind>(['trees', 'civic', 'gone', 'car', 'shed', 'house']);
const loot = (l: unknown): l is Loot => {
  const o = l as Loot | null;
  return !!o && LOOT.has(o.what) && num(o.x) && num(o.z) && num(o.id);
};
const count = (v: unknown): boolean => v === undefined || (Number.isInteger(v) && (v as number) >= 0);

/** Is a visit whole, as this version knows it? */
export function visitSound(d: Pick<Disaster, 'kind' | 'visit'>): boolean {
  const v = d.visit as Visit | undefined;
  if (!v || typeof v !== 'object' || !ACTS.has(v.act) || !num(v.from) || !num(v.until) || v.until <= v.from)
    return false;
  if (
    !Array.isArray(v.way) ||
    v.way.length < 2 ||
    v.way.length % 2 ||
    v.way.length > 2000 ||
    !v.way.every(num)
  )
    return false;
  if (!count(v.meals) || !count(v.steps)) return false;
  const walks = ['rise', 'fall', 'walk', 'eat', 'settle', 'up'].includes(v.act);
  if (walks !== (d.kind === 'duck')) return false;
  if (d.kind === 'duck') return true;
  if (v.act === 'look' && v.way.length < 4) return false;
  if (v.field && !(spot(v.field) && num(v.field.r) && v.field.r > 0 && v.field.r < 200)) return false;
  if (v.act === 'press' && !v.field) return false;
  if (['beam', 'drop'].includes(v.act) && !loot(v.now)) return false;
  return (
    (v.now === undefined || loot(v.now)) &&
    [v.wants, v.aboard].every((l) => Array.isArray(l) && l.length <= 12 && l.every(loot))
  );
}

/**
 * What a save says of them, checked: a visit this version can't go on with is dropped with its disaster, and
 * marks, bread and the rest that make no sense go too. (A house still up in the air is finished by its builders.)
 */
export function repairSilly(s: Pick<SimState, 'silly' | 'disasters'>): void {
  s.disasters = s.disasters.filter((d) => (isSilly(d.kind) ? visitSound(d) : true));
  for (const d of s.disasters) {
    if (!isSilly(d.kind)) delete d.visit;
    if (d.report && !Object.values(d.report).every(num)) delete d.report;
  }
  const y = s.silly;
  if (y === undefined) {
    // (Never one without the other.)
    if (s.disasters.some((d) => d.visit)) s.silly = { marks: [] };
    return;
  }
  if (!y || typeof y !== 'object') {
    delete s.silly;
    return repairSilly(s);
  }
  if (y.coming && !(spot(y.coming) && isSilly(y.coming.kind) && num(y.coming.at))) delete y.coming;
  if (y.bread !== undefined) {
    y.bread = Array.isArray(y.bread) ? y.bread.filter(spot).slice(0, SILLY.bread.most) : [];
    if (!y.bread.length) delete y.bread;
  }
  if (y.dark !== undefined && !num(y.dark)) delete y.dark;
  if (y.last !== undefined && !num(y.last)) delete y.last;
  const here = s.disasters.some((d) => d.visit) || y.coming;
  if (!here) {
    delete y.dark;
    delete y.bread;
  }
  y.marks = Array.isArray(y.marks)
    ? y.marks
        .filter(
          (m) =>
            spot(m) &&
            MARKS.has(m.k) &&
            num(m.a) &&
            num(m.r) &&
            m.r > 0 &&
            m.r < 200 &&
            num(m.from) &&
            num(m.until) &&
            m.until > m.from &&
            (m.k !== 'car' || num(m.b)),
        )
        .slice(-SILLY.marks)
    : [];
}

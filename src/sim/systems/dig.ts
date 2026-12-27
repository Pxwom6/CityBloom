import { CIVIC } from '../../data/civic';
import { DIG, DRAWN, FIND_IDS, FINDS, PIT_STATES, type FindId } from '../../data/dig';
import { ROAD_TYPES } from '../../data/roads';
import { MAP_SIZE, SHORE_HEIGHT } from '../../data/world';
import { TICKS_PER_HOUR } from '../time';
import { fail, ok, type CommandResult } from '../commands';
import { DMath } from '../dmath';
import { pointRectDistance } from '../geom';
import { fnv1a } from '../hash';
import { Rng } from '../rng';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import { footprint as zonedFootprint } from '../world/buildings';
import { checkPlacement, civicOnline, civicRect, frontPoint, roadsidePose, type Civic } from '../world/civic';
import { chronicleEvent } from './chronicle';
import { challengeDef } from './scenario';

/**
 * Something under the hill (docs/plans/the-dig.md). A flag says where (`digSpot`: worked out from the city as it is
 * whenever the page asks, and kept nowhere); the pit is a civic building like any other with `Civic.dig` on it. Four
 * states, each paid for when the player says so and dug by itself in a month of game time, a piece at a time, or
 * sooner by whoever goes down and brushes; then a hall over it.
 *
 * A city that doesn't dig has nothing of it, whatever its size, and nothing here changes a sum of it.
 */

/** What a pit, and the hall it becomes, know of what is down there. */
export interface Dig {
  find: FindId;
  /** 1 to 4: how far it is dug. 5: the hall, going up while `next` is there. */
  state: number;
  /** The pieces of this state that are free of their earth, a bit each. */
  free: number;
  /** The tick the diggers have the next piece out, or the hall up. Nothing: they wait for the word, or are done. */
  next?: number;
}

/** What this city stands on. */
export const findOf = (seed: string): FindId => DRAWN[Rng.fromSeed(`${seed}:dig`).int(DRAWN.length)]!;

export const piecesIn = (d: Pick<Dig, 'find' | 'state'>): number =>
  d.state <= PIT_STATES ? FINDS[d.find].pieces[d.state - 1]! : 0;
const all = (d: Pick<Dig, 'find' | 'state'>): number => (1 << piecesIn(d)) - 1;
/** Everything of this state is out of the earth: the diggers sit down and wait for the word. */
export const dugOut = (d: Dig): boolean => d.state <= PIT_STATES && d.free === all(d);
/** What the next state costs, or the hall; null when there is no next. */
export const digPrice = (d: Pick<Dig, 'state'>): number | null =>
  d.state < PIT_STATES ? DIG.costs[d.state]! : d.state === PIT_STATES ? DIG.hall : null;

/** How long the diggers take over a piece, or the builders over the hall (ticks). */
const takes = (d: Pick<Dig, 'find' | 'state'>): number =>
  Math.floor((DIG.hours * TICKS_PER_HOUR) / Math.max(1, piecesIn(d)));

export const newDig = (sim: Sim): Dig => {
  const d: Dig = { find: findOf(sim.state.options.seed), state: 1, free: 0 };
  return { ...d, next: sim.state.tick + takes(d) };
};

export function digForbids(sim: Sim): string | null {
  // (As the theme park: goals, stars and boards were made without it.)
  if (challengeDef(sim)) return 'No digging in this challenge';
  if (sim.state.scenario?.status === 'playing') return 'No digging in this scenario';
  if (sim.state.options.match) return 'No digging in a quick match';
  if (sim.state.options.editor) return 'There is nothing under a map';
  return null;
}

/** The city's dig, its pit or its hall, if it has one. */
export function digIn(s: SimState): Civic | null {
  for (const c of s.civics.values()) if (c.dig) return c;
  return null;
}

/** Why no pit can be dug here whatever the place, or null (`checkPlacement`). */
export function digLock(sim: Sim, def: string): string | null {
  if (CIVIC.get(def)?.dig === 'hall') return 'A hall is built over what was found';
  return digForbids(sim) ?? (digIn(sim.state) ? 'They are digging in this city already' : null);
}

// ---------------------------------------------------------------- the flag

export interface DigSpot {
  x: number;
  z: number;
  angle: number;
  side: 1 | -1;
  /** What the first state costs there, its ground made level. */
  cost: number;
  /** An empty lot somebody has zoned, or a field behind the houses; nothing: free land by a road. */
  on?: 'lot' | 'field';
}

type Place = Pick<DigSpot, 'x' | 'z' | 'angle' | 'side'>;

/** More than any place's own number. */
const FAR = 0x2_0000_0000;

/** A place's own number: the same as long as the place is there, whatever is built elsewhere. */
const lot = (seed: string, x: number, z: number): number =>
  parseInt(fnv1a(`${seed}:clonk:${Math.round(x / 8)}:${Math.round(z / 8)}`).slice(0, 8), 16);

/**
 * Where the flag stands: on ground nobody has asked for (no zone, no building, nothing to clear, nearly level), beside a
 * road that leads somewhere, near the middle of the town but not in it. A city with no such place left has it on an
 * empty lot somebody has zoned; one without those either, in the fields behind its houses, a path away from the road:
 * sooner or later everybody has one. Of the places of a kind the city's seed picks one. Null: a town too small for it,
 * one that digs or has dug, or an island full to the shore.
 */
export function digSpot(sim: Sim): DigSpot | null {
  const s = sim.state;
  if (!sim.isUnlocked(DIG.from) || digLock(sim, 'dig')) return null;
  let [n, mx, mz] = [0, 0, 0];
  for (const b of s.buildings.values()) [n, mx, mz] = [n + 1, mx + b.x, mz + b.z];
  if (n < DIG.town) return null;
  [mx, mz] = [mx / n, mz / n];
  const near: (Place & { by: number; seg: number; at: number })[] = [];
  const far: typeof near = [];
  for (const seg of [...s.net.segments.keys()].sort((a, b) => a - b)) {
    if (!ROAD_TYPES[s.net.segments.get(seg)!.type].access || !sim.isSegmentConnected(seg) || sim.deck(seg))
      continue;
    const long = sim.net.curve(seg).length;
    // (A block's street is shorter than the plot is wide: past its corner there may be nobody, all the same.)
    const from = Math.min(DIG.w / 2, long / 2);
    for (let at = from; at <= long - from + 0.01; at += 16)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, seg, at, side, DIG.d);
        const away = DMath.hypot(pose.x - mx, pose.z - mz);
        if (away < DIG.near[0]) continue;
        // (Whatever is in sight of the town comes before whatever isn't.)
        const by = lot(s.options.seed, pose.x, pose.z) + (away > DIG.near[1] ? FAR : 0);
        (away > DIG.far ? far : near).push({ ...pose, by, seg, at });
      }
  }
  const cells = askedFor(sim);
  for (const [places, level] of [
    [near, DIG.level],
    [near.concat(far), DIG.steep],
  ] as const) {
    places.sort((a, b) => a.by - b.by || a.x - b.x || a.z - b.z);
    const found = freeSpot(sim, places, level, cells);
    if (found) return found;
  }
  return null;
}

/** The first of these places there is room at: free land, an empty lot, a field behind. */
function freeSpot(
  sim: Sim,
  places: readonly (Place & { seg: number; at: number })[],
  level: number,
  cells: Uint8Array,
): DigSpot | null {
  const lots: Place[] = [];
  let tried = 0;
  for (const p of places) {
    const is = asked(cells, p);
    if (is) {
      if (is === ZONED && lots.length < DIG.tries) lots.push(p);
    } else if (tried++ < DIG.tries) {
      const at = fits(sim, p, level);
      if (at) return at;
    }
    if (tried >= DIG.tries && lots.length >= DIG.tries) break;
  }
  for (const p of lots) {
    const at = fits(sim, p, level);
    if (at) return { ...at, on: 'lot' };
  }
  // (One whose path would go through somebody's kitchen is better than none.)
  let behind: DigSpot | null = null;
  tried = 0;
  for (const back of DIG.behind)
    for (const o of places) {
      const p = roadsidePose(sim.net, o.seg, o.at, o.side, DIG.d + 2 * back);
      if (asked(cells, p)) continue;
      if (++tried > DIG.tries) return behind;
      const at = fits(sim, p, level);
      if (at && pathClear(sim, p)) return { ...at, on: 'field' };
      if (at) behind ??= { ...at, on: 'field' };
    }
  return behind;
}

/** The flag may stand there: nothing to clear, dry, a road to it, and level enough for the money. */
function fits(sim: Sim, p: Place, level: number): DigSpot | null {
  // (It stands there for a city without a dollar, too: the card says what it wants.)
  const chk = checkPlacement(sim, 'dig', p.x, p.z, p.angle, p.side, 0, -Infinity);
  const cost = chk.pad?.cost ?? 0;
  if (!chk.ok || chk.demolish.length || cost > level || chk.y < DIG.dry) return null;
  if (!sim.isSegmentConnected(chk.access!.seg)) return null;
  return { x: p.x, z: p.z, angle: p.angle, side: p.side, cost: DIG.costs[0]! + cost };
}

/** Does the path from a plot behind the houses to its road go through nobody's house, and not into the water? */
function pathClear(sim: Sim, p: Place): boolean {
  const from = frontPoint({ ...p, def: 'dig' });
  const to = sim.net.nearestSegment(from, DIG.path + 8, (id) => ROAD_TYPES[sim.net.segment(id).type].access);
  if (!to) return false;
  const steps = Math.ceil(to.d / 4);
  for (let k = 0; k <= steps; k++) {
    const q = { x: from.x + ((to.x - from.x) * k) / steps, z: from.z + ((to.z - from.z) * k) / steps };
    if (sim.terrain.heightAt(q.x, q.z) < SHORE_HEIGHT) return false;
    for (const id of sim.bldHash.queryPoint(q.x, q.z, 6))
      if (pointRectDistance(q, zonedFootprint(sim.state.buildings.get(id)!)) < 1.4) return false;
    for (const id of sim.civHash.queryPoint(q.x, q.z, 6))
      if (pointRectDistance(q, civicRect(sim.state.civics.get(id)!)) < 1.4) return false;
  }
  return true;
}

/** What has been asked of every 8 m of the map: a zone is painted there, somebody has built there. */
const CELLS = MAP_SIZE / 8;
const [ZONED, BUILT] = [1, 2];
function askedFor(sim: Sim): Uint8Array {
  const out = new Uint8Array(CELLS * CELLS);
  const mark = (p: { x: number; z: number }, what: number) => {
    const k = cellOf(p.x, p.z);
    if (k >= 0) out[k]! |= what;
  };
  for (const b of sim.state.net.blocks.values())
    for (let i = 0; i < b.zone.length; i++)
      if (b.zone[i] && b.valid[i]) mark(sim.net.cellCenter(b.id, i), ZONED);
  for (const b of sim.state.buildings.values()) mark(b, BUILT);
  return out;
}
const cellOf = (x: number, z: number): number => {
  const [i, j] = [Math.floor(x / 8), Math.floor(z / 8)];
  return i < 0 || j < 0 || i >= CELLS || j >= CELLS ? -1 : j * CELLS + i;
};

/** What has been asked of a plot, and of a hand's breadth round it. (A quick look: `checkPlacement` has the last word.) */
function asked(cells: Uint8Array, p: Place): number {
  const [c, s] = [DMath.cos(p.angle), DMath.sin(p.angle)];
  let out = 0;
  for (let u = -DIG.w / 2; u <= DIG.w / 2; u += 6)
    for (let v = -DIG.d / 2; v <= DIG.d / 2; v += 5)
      out |= cells[cellOf(p.x + u * c - v * s, p.z + u * s + v * c)] ?? 0;
  return out;
}

// ---------------------------------------------------------------- the digging

/** A state is dug out: the diggers sit down with their sandwiches. */
function done(sim: Sim, c: Civic, d: Dig): void {
  delete d.next;
  sim.events.push({ kind: 'digDone', id: c.id, info: { state: d.state, find: d.find } });
}

function free(sim: Sim, c: Civic, d: Dig, piece: number): void {
  d.free |= 1 << piece;
  if (dugOut(d)) done(sim, c, d);
  sim.civicLooks(c.id);
}

/** Every game hour in a city with a dig: the diggers' next piece, or the hall's roof. */
export function digHour(sim: Sim, c: Civic): void {
  const d = c.dig!;
  if (d.next === undefined) return;
  // (Nobody digs under water, nor in what a quake left of it.)
  if (!civicOnline(c)) {
    d.next += TICKS_PER_HOUR;
    return;
  }
  if (sim.state.tick < d.next) return;
  // (Brought back by an undo or a redo long after: they take their tools up again, and don't make up for lost time.)
  if (sim.state.tick >= d.next + 2 * TICKS_PER_HOUR) {
    d.next = sim.state.tick + takes(d);
    return;
  }
  if (d.state > PIT_STATES) {
    delete d.next;
    c.def = FINDS[d.find].hall;
    c.cost = DIG.hall;
    sim.events.push({ kind: 'digOpen', id: c.id, info: { find: d.find } });
    chronicleEvent(sim, 'project', c.def);
    sim.civicStatusChanged(c.id);
    return;
  }
  // (From the last one on: whoever comes down to help begins with the first.)
  let piece = piecesIn(d) - 1;
  while (piece > 0 && d.free & (1 << piece)) piece--;
  d.next += takes(d);
  free(sim, c, d, piece);
}

/** Dig on (`digOn`): the next state is paid for and begun, or the hall. */
export function digOn(sim: Sim, id: number, dryRun: boolean): CommandResult {
  const c = sim.state.civics.get(id);
  const d = c?.dig;
  if (!c || !d) return fail('Nobody digs there');
  const no = digForbids(sim);
  if (no) return fail(no);
  const cost = digPrice(d);
  if (cost === null) return fail(d.next === undefined ? 'It is all dug up' : 'The hall is going up already');
  if (!dugOut(d)) return fail('They are still at the last bit');
  if (!civicOnline(c)) return fail('It has to dry out and be mended first');
  if (!sim.state.options.sandbox && sim.state.treasury < cost) return fail('Not enough money');
  if (dryRun) return ok(cost);
  const next = { find: d.find, state: d.state + 1, free: 0 };
  c.dig = { ...next, next: sim.state.tick + takes(next) };
  c.cost += cost;
  sim.spend(cost, 'projects');
  sim.civicLooks(id);
  return ok(cost);
}

/** Somebody down there has brushed a piece free (`digBrush`). */
export function digBrush(sim: Sim, cmd: { civic: number; piece: number }, dryRun: boolean): CommandResult {
  const c = sim.state.civics.get(cmd.civic);
  const d = c?.dig;
  if (!c || !d || d.state > PIT_STATES) return fail('Nobody digs there');
  if (!Number.isInteger(cmd.piece) || cmd.piece < 0 || cmd.piece >= piecesIn(d)) return fail('No such piece');
  if (!civicOnline(c)) return fail('It has to dry out and be mended first');
  if (d.free & (1 << cmd.piece)) return fail('It is free already');
  if (!dryRun) free(sim, c, d, cmd.piece);
  return ok(0);
}

/** Test mode: this city's dig is another one, so far along; as `state` 6 its hall is open. */
export function digCheat(
  sim: Sim,
  cmd: { find: FindId; state: number; free?: number },
  dryRun: boolean,
): CommandResult {
  const c = digIn(sim.state);
  if (!c || !FINDS[cmd.find]) return fail('Nobody digs there');
  if (dryRun) return ok(0);
  const open = cmd.state > PIT_STATES + 1;
  const d: Dig = { find: cmd.find, state: Math.min(cmd.state, PIT_STATES + 1), free: 0 };
  d.free = (cmd.free ?? 0) & all(d);
  if (!open && !dugOut(d)) d.next = sim.state.tick + takes(d);
  c.def = open ? FINDS[cmd.find].hall : 'dig';
  c.dig = d;
  sim.civicLooks(c.id);
  sim.civicStatusChanged(c.id);
  return ok(0);
}

// ---------------------------------------------------------------- saved

/** A pit without a sound `dig` is one in its first state; anything else with one loses it (`repairState`). */
export function repairDigs(s: SimState): void {
  let seen = false;
  for (const c of [...s.civics.values()]) {
    const kind = CIVIC.get(c.def)?.dig;
    if (!kind || seen) {
      delete c.dig;
      // (Two digs in one city are none of ours: the second is filled in.)
      if (kind) s.civics.delete(c.id);
      continue;
    }
    seen = true;
    const o = c.dig as Partial<Dig> | undefined;
    if (kind === 'hall') {
      // (A hall says itself what is in it.)
      c.dig = { find: FIND_IDS.find((f) => FINDS[f].hall === c.def)!, state: PIT_STATES + 1, free: 0 };
      continue;
    }
    const find = DRAWN.find((f) => f === o?.find) ?? findOf(s.options.seed);
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    const state = whole(o?.state) && o.state >= 1 && o.state <= PIT_STATES + 1 ? o.state : 1;
    const d: Dig = { find, state, free: 0 };
    if (state === o?.state && whole(o.free)) d.free = o.free & all(d);
    // Waiting for the word, or at it: a tick that is long past or far off is an hour from now.
    if (!dugOut(d))
      d.next =
        whole(o?.next) && o.next <= s.tick + DIG.hours * TICKS_PER_HOUR ? o.next : s.tick + TICKS_PER_HOUR;
    c.dig = d;
  }
}

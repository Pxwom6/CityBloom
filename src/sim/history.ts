import { canonicalStringify, decodeValue, encodeValue } from './serialize';
import type { Command } from './commands';
import type { SimState } from './state';
import { roadHalfWidth, type RoadTypeId } from '../data/roads';
import { GRID_RES } from '../data/world';
import { FINE_SIZE, gateOf, LAND_SIZE } from './park/plan';
import { emptyPark } from './systems/themePark';

/**
 * Undo and redo (M14). Rather than hand-written reversal code per command, every undoable command
 * is bracketed by two captures of the state it can touch; the difference, down to the fields (and
 * array elements) that changed, is the edit. Undo applies it backwards and redo forwards, so both
 * restore exactly what the command changed: bulldozed roads with their lots and buildings, civic
 * buildings with their modules, zoning, upgrades, moves.
 *
 * Time keeps running between an action and its undo. Structural things (roads, lots, where and what
 * a building is, the ground) must be as the action left them, or the undo is refused with the
 * reason; everyday changes (a building's residents, a vehicle's position, trees) are restored only
 * where nothing else has touched them since. Money is given back or taken as a delta, booked
 * against the ledger lines it was spent from. DESIGN.md §3.16.
 */

/** Actions kept for undo (SPEC-2: about the last 30). */
export const HISTORY_LIMIT = 30;

/** Entity containers commands change, by id. */
export type Container =
  | 'buildings'
  | 'civics'
  | 'vehicles'
  | 'incidents'
  | 'nodes'
  | 'segments'
  | 'blocks'
  | 'stops'
  | 'traffic'
  | 'roadDamage'
  | 'districts'
  /** War (M34): units and training (a base's are stood down with it, and come back with an undo). */
  | 'units'
  | 'orders'
  /** The theme park's gate, rides and coasters. */
  | 'rides'
  /** Who built what in a shared city (M31): forgotten with an undo, known again with a redo. */
  | 'builtBy';

export const CONTAINERS: readonly Container[] = [
  'buildings',
  'civics',
  'vehicles',
  'incidents',
  'nodes',
  'segments',
  'blocks',
  'stops',
  'traffic',
  'roadDamage',
  'districts',
  'units',
  'orders',
  'rides',
  'builtBy',
];

/**
 * Fields whose change since an action blocks undoing it: `true` for every field, a list for some,
 * `false` for none (restored where untouched, left alone otherwise).
 */
const STRUCTURAL: Record<Container, true | false | readonly string[]> = {
  buildings: [
    'def',
    'zone',
    'density',
    'wealth',
    'level',
    'block',
    'col',
    'w',
    'd',
    'x',
    'z',
    'angle',
    'side',
  ],
  // (What has come out of the ground since is out.)
  // (And what has been bought for the mayor's house is bought.)
  civics: ['def', 'x', 'z', 'angle', 'side', 'modules', 'dig', 'home'],
  vehicles: false,
  incidents: false,
  nodes: true,
  segments: true,
  blocks: ['seg', 'side', 's0', 'cols', 'zone', 'valid', 'bld'],
  stops: true,
  traffic: false,
  roadDamage: false,
  districts: false,
  // A unit's coming and going is checked (one lost in battle isn't brought back by a redo and an
  // undo); its health and whereabouts change freely.
  units: ['kind', 'base'],
  // So is training's: called off (or done) after an undo brought it back, a redo and an undo would bring it
  // back again, to be called off again for its money.
  orders: ['kind', 'base'],
  // What a ride is and where; the gate's price, name and whether it is open are the mayor's to change.
  rides: ['kind', 'u', 'v', 'turn', 'ring', 'rev', 'at'],
  builtBy: false,
};

/**
 * Whole-array state changed element by element: the ground is structural, trees aren't. The map
 * editor (M24) paints ore and oil into the map it edits.
 */
const ARRAYS = {
  terrainDelta: true,
  trees: false,
  districtCells: false,
  beach: false,
  parkLand: true,
  parkPaths: false,
  mapOre: false,
  mapOil: false,
} as const;
type ArrayKey = keyof typeof ARRAYS;

function arrayOf(s: SimState, k: ArrayKey): Float32Array | Uint8Array {
  if (k === 'mapOre' || k === 'mapOil') {
    if (!s.map) return new Uint8Array(0);
    return k === 'mapOre' ? s.map.ore : s.map.oil;
  }
  // A city without a beach (City Life) has no such key: it reads as one with no cell painted.
  if (k === 'beach') return s.beach ?? NO_BEACH;
  // (Nor has a city without a theme park.)
  if (k === 'parkLand') return s.park?.land ?? NO_LAND;
  if (k === 'parkPaths') return s.park?.paths ?? NO_PATHS;
  return s[k];
}

/** Never written to: an edit that puts beach back makes the city an array of its own first. */
const NO_BEACH: Uint8Array = new Uint8Array(GRID_RES * GRID_RES);
const NO_LAND: Uint8Array = new Uint8Array(LAND_SIZE);
const NO_PATHS: Uint8Array = new Uint8Array(FINE_SIZE);

/** Other values a command can change (restored where untouched). */
const VALUES = [
  ...([
    'nextId',
    'rng',
    'burning',
    'riders',
    'load',
    'railway',
    'paint',
    'dress',
    'fair',
    'highStreet',
    'mapSet',
  ] as const),
] as const;
type ValueKey = (typeof VALUES)[number];

function containerOf(s: SimState, c: Container): Map<number, unknown> {
  switch (c) {
    case 'nodes':
      return s.net.nodes as Map<number, unknown>;
    case 'segments':
      return s.net.segments as Map<number, unknown>;
    case 'blocks':
      return s.net.blocks as Map<number, unknown>;
    case 'stops':
      return s.transit.stops as Map<number, unknown>;
    case 'units':
      return (s.war?.units ?? NONE) as Map<number, unknown>;
    case 'orders':
      return (s.war?.orders ?? NONE) as Map<number, unknown>;
    case 'rides':
      return (s.park?.things ?? NONE) as Map<number, unknown>;
    default:
      return s[c] as Map<number, unknown>;
  }
}

function valueOf(s: SimState, k: ValueKey): unknown {
  if (k === 'riders') return s.transit.riders;
  if (k === 'load') return s.transit.load;
  // (A city as built has no such key, nor one that isn't dressed up, nor one the fair never came to.)
  if (k === 'paint' || k === 'dress' || k === 'fair' || k === 'highStreet') return s[k] ?? null;
  // What the map editor sets beside the ground: where the highway and railway come in, and the climate.
  if (k === 'mapSet') {
    const { map } = s;
    return map ? { highwayZ: map.highwayZ, railZ: map.railZ, climate: map.climate } : null;
  }
  return s[k];
}

function setValue(s: SimState, k: ValueKey, v: unknown): void {
  if (k === 'riders') s.transit.riders = v as SimState['transit']['riders'];
  else if (k === 'load') s.transit.load = v as SimState['transit']['load'];
  else if ((k === 'paint' || k === 'dress' || k === 'fair' || k === 'highStreet') && v === null) delete s[k];
  else if (k === 'mapSet') {
    Object.assign(s.map!, v as object);
    s.weather.climate = s.map!.climate;
  } else (s as unknown as Record<string, unknown>)[k] = v;
}

/** A container a city without it (war off) reads as empty. */
const NONE: ReadonlyMap<number, unknown> = new Map();

const enc = (v: unknown): string => canonicalStringify(encodeValue(v));
const dec = (json: string): unknown => decodeValue(JSON.parse(json));

/** What a command may touch; zoning only changes lots, so it captures far less. */
export interface Scope {
  containers: readonly Container[];
  arrays: readonly ArrayKey[];
}
export const FULL_SCOPE: Scope = { containers: CONTAINERS, arrays: ['terrainDelta', 'trees'] };
export const ZONING_SCOPE: Scope = { containers: ['blocks'], arrays: [] };
/** Terraforming (M24): the ground, the trees on it and the lots it makes (un)buildable. */
export const TERRAIN_SCOPE: Scope = { containers: ['blocks'], arrays: ['terrainDelta', 'trees'] };
/** The map editor (M24): the ground, forests, ore and oil. */
export const EDITOR_SCOPE: Scope = {
  containers: [],
  arrays: ['terrainDelta', 'trees', 'mapOre', 'mapOil'],
};
/** Its entries and climate, which every capture has (`VALUES`). */
export const MAP_SET_SCOPE: Scope = { containers: [], arrays: [] };
/** Districts (M21): their records and the painted cells. */
export const DISTRICT_SCOPE: Scope = { containers: ['districts'], arrays: ['districtCells'] };
/** The beach (City Life): its painted cells, and the trees that stood on them. */
export const BEACH_SCOPE: Scope = { containers: [], arrays: ['beach', 'trees'] };

/** The theme park: what stands in it, its field and paths, the ground made level, and whoever had to make way. */
export const PARK_SCOPE: Scope = {
  containers: CONTAINERS,
  arrays: ['terrainDelta', 'trees', 'parkLand', 'parkPaths'],
};
/** Its paths alone. */
export const PATH_SCOPE: Scope = { containers: [], arrays: ['parkPaths', 'trees'] };

/**
 * A captured entity: its JSON, or for one holding typed arrays (lots), the JSON of its other fields
 * and copies of the arrays, which compare faster than they encode.
 */
type Snap = string | { rest: string; arrays: Record<string, Uint8Array | Int32Array | Float32Array> };

function snap(v: unknown): Snap {
  const o = v as Record<string, unknown>;
  let arrays: Record<string, Uint8Array | Int32Array | Float32Array> | null = null;
  for (const k in o) if (ArrayBuffer.isView(o[k])) (arrays ??= {})[k] = (o[k] as Uint8Array).slice();
  if (!arrays) return JSON.stringify(v);
  const rest: Record<string, unknown> = {};
  for (const k in o) if (!(k in arrays)) rest[k] = o[k];
  return { rest: JSON.stringify(rest), arrays };
}

function sameSnap(a: Snap, b: Snap): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  if (a.rest !== b.rest) return false;
  for (const k in a.arrays) {
    const x = a.arrays[k]!;
    const y = b.arrays[k];
    if (!y || x.length !== y.length) return false;
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  }
  return true;
}

/** The entity's full JSON (typed arrays encoded), as changes store it. */
function full(v: Snap): string {
  if (typeof v === 'string') return v;
  return JSON.stringify(encodeValue({ ...(JSON.parse(v.rest) as object), ...v.arrays }));
}

export interface Capture {
  scope: Scope;
  maps: Partial<Record<Container, Map<number, Snap>>>;
  arrays: Partial<Record<ArrayKey, Float32Array | Uint8Array>>;
  values: Record<ValueKey, string>;
  treasury: number;
  month: Record<string, number>;
}

/** Snapshot of everything in `scope` (the sim syncs its generators into `state.rng` first). */
export function capture(s: SimState, scope: Scope): Capture {
  const maps: Capture['maps'] = {};
  for (const c of scope.containers) {
    const m = new Map<number, Snap>();
    // Only lots hold typed arrays; everything else is plain data, which native JSON is fastest at.
    if (c === 'blocks') for (const [id, v] of containerOf(s, c)) m.set(id, snap(v));
    else for (const [id, v] of containerOf(s, c)) m.set(id, JSON.stringify(v));
    maps[c] = m;
  }
  const arrays: Capture['arrays'] = {};
  for (const a of scope.arrays) arrays[a] = arrayOf(s, a).slice();
  const values = {} as Record<ValueKey, string>;
  for (const k of VALUES) values[k] = enc(valueOf(s, k));
  return { scope, maps, arrays, values, treasury: s.treasury, month: { ...s.economy.month } };
}

/**
 * One change: an entity (`c`, `id`), one of its fields (`f`), or an element of an array field or
 * of a whole-state array (`i`). `b` and `a` are the values before and after (JSON for entities and
 * fields, numbers for elements, null for an entity that doesn't exist).
 */
export interface Change {
  c: string;
  id?: number;
  f?: string;
  i?: number;
  b: string | number | null;
  a: string | number | null;
}

export interface Edit {
  /** What the player did, for "Undo: bulldozing". */
  label: string;
  tick: number;
  changes: Change[];
  /** Treasury change, and per ledger line (with the lines that didn't exist before). */
  treasury: number;
  ledger: Record<string, number>;
  newLines: string[];
  /**
   * Containers whose order of entries changed (entities added, removed or re-inserted), with the
   * order before and after: iteration order is part of the city's state (systems visit entities
   * in it), so undo and redo put it back.
   */
  orders: { c: Container; b: number[]; a: number[] }[];
  /** Zoning strokes merge into one edit. */
  stroke?: number;
  /** The next id when it was last done or undone: what has that one or a later one was built since (`groundTaken`). */
  since?: number;
  /**
   * Roads and civic buildings with older ids that other players have put on the ground since all the same: widened,
   * moved, or brought back by an undo or a redo of their own.
   */
  back?: number[];
  /** Undone in a shared city: the ids before this one are still its own, for when it is done again (`keepIds`). */
  ids?: number;
  /** What was done in a theme park: which one, by where its gate stands (`parkTaken`). */
  park?: string;
  /** In a shared city, the commands themselves (`bare`): doing it again is held to the host's rules as they are then. */
  did?: Command[];
}

/** A command as an edit remembers it: what was asked for and of what, without the squares and points it covered. */
export function bare(cmd: Command): Command {
  const {
    area: _a,
    squares: _s,
    points: _p,
    coaster: _c,
    ring: _r,
    ...rest
  } = cmd as Record<string, unknown>;
  return rest as unknown as Command;
}

/** One player's undo and redo stacks (newest last). */
export interface PlayerHistory {
  undo: Edit[];
  redo: Edit[];
}

/** The difference between two captures of the same scope. */
export function diff(pre: Capture, post: Capture): Omit<Edit, 'label' | 'tick'> {
  const changes: Change[] = [];
  const orders: Edit['orders'] = [];
  for (const c of pre.scope.containers) {
    const p = pre.maps[c]!;
    const q = post.maps[c]!;
    const pk = [...p.keys()];
    const qk = [...q.keys()];
    if (pk.length !== qk.length || pk.some((id, n) => id !== qk[n])) orders.push({ c, b: pk, a: qk });
    const ids = [...new Set([...p.keys(), ...q.keys()])].sort((x, y) => x - y);
    for (const id of ids) {
      const ps = p.get(id);
      const qs = q.get(id);
      if (ps !== undefined && qs !== undefined && sameSnap(ps, qs)) continue;
      const pb = ps === undefined ? null : full(ps);
      const qa = qs === undefined ? null : full(qs);
      if (pb === qa) continue;
      if (pb === null || qa === null) {
        changes.push({ c, id, b: pb, a: qa });
        continue;
      }
      const po = dec(pb) as Record<string, unknown>;
      const qo = dec(qa) as Record<string, unknown>;
      for (const f of [...new Set([...Object.keys(po), ...Object.keys(qo)])].sort()) {
        const pv = po[f];
        const qv = qo[f];
        if (
          ArrayBuffer.isView(pv) &&
          ArrayBuffer.isView(qv) &&
          (pv as Uint8Array).length === (qv as Uint8Array).length
        ) {
          const pa = pv as unknown as ArrayLike<number>;
          const qa2 = qv as unknown as ArrayLike<number>;
          for (let i = 0; i < pa.length; i++)
            if (pa[i] !== qa2[i]) changes.push({ c, id, f, i, b: pa[i]!, a: qa2[i]! });
          continue;
        }
        const eb = pv === undefined ? null : enc(pv);
        const ea = qv === undefined ? null : enc(qv);
        if (eb !== ea) changes.push({ c, id, f, b: eb, a: ea });
      }
    }
  }
  for (const k of pre.scope.arrays) {
    const p = pre.arrays[k]!;
    const q = post.arrays[k]!;
    for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) changes.push({ c: k, i, b: p[i]!, a: q[i]! });
  }
  for (const k of VALUES)
    if (pre.values[k] !== post.values[k]) changes.push({ c: `v:${k}`, b: pre.values[k], a: post.values[k] });
  const ledger: Record<string, number> = {};
  const newLines: string[] = [];
  for (const k of new Set([...Object.keys(pre.month), ...Object.keys(post.month)])) {
    const d = (post.month[k] ?? 0) - (pre.month[k] ?? 0);
    if (d) ledger[k] = d;
    if (d && !(k in pre.month)) newLines.push(k);
  }
  return { changes, treasury: post.treasury - pre.treasury, ledger, newLines, orders };
}

/** An entity's JSON with some of its fields as they were (`b`) or as they came to be (`a`). */
function withFields(json: string, fields: Change[], side: 'b' | 'a'): string {
  const o = dec(json) as Record<string, unknown>;
  for (const { f, i, [side]: v } of fields)
    if (i !== undefined) (o[f!] as Uint8Array)[i] = v as number;
    else if (v === null) delete o[f!];
    else o[f!] = dec(v as string);
  return full(snap(o));
}

/**
 * Fold a later edit into an earlier one (a zoning stroke painted over several commands). What the stroke changed
 * and then took away is taken away as it was before the stroke, and what it made and then changed is made as it came
 * to be: a tram stop that hopped from road to road as the track went, and went with the last of it, was looked for
 * where it had been, and the stroke couldn't be undone. (`asRecorded`: as `applyEdit`'s.)
 */
export function merge(into: Edit, later: Omit<Edit, 'label' | 'tick'>, asRecorded = false): void {
  const key = (ch: Change) => `${ch.c}|${ch.id ?? ''}|${ch.f ?? ''}|${ch.i ?? ''}`;
  const entity = (ch: Change) => `${ch.c}|${ch.id}`;
  const made = new Map<string, Change>();
  for (const ch of into.changes)
    if (ch.id !== undefined && ch.f === undefined && typeof ch.a === 'string') made.set(entity(ch), ch);
  const changes: Change[] = [];
  for (const ch of later.changes) {
    const mine = asRecorded || ch.id === undefined ? undefined : made.get(entity(ch));
    if (mine && ch.f !== undefined) mine.a = withFields(mine.a as string, [ch], 'a');
    else if (!asRecorded && ch.id !== undefined && ch.f === undefined && typeof ch.b === 'string') {
      const was = into.changes.filter((x) => x.f !== undefined && entity(x) === entity(ch));
      if (was.length) into.changes = into.changes.filter((x) => !was.includes(x));
      changes.push(was.length ? { ...ch, b: withFields(ch.b, was, 'b') } : ch);
    } else changes.push(ch);
  }
  const at = new Map(into.changes.map((ch, n) => [key(ch), n]));
  for (const ch of changes) {
    const n = at.get(key(ch));
    if (n === undefined) {
      at.set(key(ch), into.changes.length);
      into.changes.push({ ...ch });
    } else into.changes[n]!.a = ch.a;
  }
  into.changes = into.changes.filter((ch) => ch.a !== ch.b);
  for (const o of later.orders) {
    const mine = into.orders.find((x) => x.c === o.c);
    if (mine) mine.a = o.a;
    else into.orders.push({ ...o });
  }
  into.treasury += later.treasury;
  for (const [k, d] of Object.entries(later.ledger)) into.ledger[k] = (into.ledger[k] ?? 0) + d;
  for (const k of later.newLines) if (!into.newLines.includes(k)) into.newLines.push(k);
}

/** What each of a container's entities an undo or a redo changes comes to: null for one that goes. */
export function outcome<T>(
  now: ReadonlyMap<number, T>,
  edit: Edit,
  dir: 'undo' | 'redo',
  c: Container,
): Map<number, T | null> {
  const side = dir === 'undo' ? 'b' : 'a';
  const fields = new Map<number, Change[]>();
  const out = new Map<number, T | null>();
  for (const ch of edit.changes) {
    if (ch.c !== c) continue;
    if (ch.f === undefined) out.set(ch.id!, ch[side] === null ? null : (dec(ch[side] as string) as T));
    else if (now.has(ch.id!)) fields.set(ch.id!, [...(fields.get(ch.id!) ?? []), ch]);
  }
  for (const [id, list] of fields) out.set(id, dec(withFields(full(snap(now.get(id))), list, side)) as T);
  return out;
}

/** (Its mayor has put a chair in it, or a slide on it: it isn't undone any more, and why is no riddle.) */
const livedIn = (c: object): string | null =>
  'home' in c && c.home
    ? 'that building has changed since. Its mayor lives in it, so only the bulldozer takes it away now'
    : null;

/** What applying an edit changed, so the sim can re-index and tell the client. */
export interface Touched {
  ids: Partial<Record<Container, Set<number>>>;
  arrays: Partial<Record<ArrayKey, number[]>>;
  values: Set<ValueKey>;
}

const REASONS: Partial<Record<string, string>> = {
  blocks: 'buildings have grown or lots have changed there since',
  buildings: 'the buildings there have changed since',
  civics: 'that building has changed since',
  nodes: 'the roads there have changed since',
  segments: 'the roads there have changed since',
  stops: 'the bus stops there have changed since',
  highStreet: 'the High Street has changed since',
  terrainDelta: 'the ground there has been reshaped since',
  rides: 'the park has changed there since',
  fair: 'the fair’s present stands somewhere else by now',
  parkLand: 'the park has changed there since',
  units: 'a unit there has been lost or moved since',
  orders: 'the training there has ended since',
  districts: 'that district has changed since',
  districtCells: 'that district has been painted since',
};

function structural(c: string, f?: string): boolean {
  if (c in ARRAYS) return ARRAYS[c as ArrayKey];
  const s = STRUCTURAL[c as Container];
  if (s === undefined) return false;
  if (typeof s === 'boolean') return s;
  return f === undefined ? s.length > 0 : s.includes(f);
}

/** Do an existing entity's structural fields match a recorded version? */
function sameStructure(c: Container, cur: unknown, recorded: string): boolean {
  const s = STRUCTURAL[c];
  const r = dec(recorded) as Record<string, unknown>;
  const o = cur as Record<string, unknown>;
  const fields = s === true ? [...new Set([...Object.keys(o), ...Object.keys(r)])] : s === false ? [] : s;
  return fields.every((f) => passing(c, f) || enc(o[f]) === enc(r[f]));
}

/** What the weather does to a road, not the player: a road built in the snow can be undone once it has melted. */
const passing = (c: string, f?: string): boolean => c === 'segments' && f === 'snow';

/**
 * Why an edit whose own things are as it left them can't be applied all the same: something it takes away is leant on
 * by what stays, what it brings back leans on something gone, or homes have grown beside a road whose width it changes.
 * With one player the newest edit is always undone first, and the first two can't happen; in a shared city each has a
 * history of their own, and a friend's road stood on a corner that went with an undo (nothing could be drawn or
 * reckoned after that, on any machine).
 */
function leftHanging(
  s: SimState,
  order: Change[],
  want: (ch: Change) => Change['a'],
  next: (ch: Change) => Change['a'],
): string | null {
  /** What each road, corner and stop the edit makes or takes away comes to in the end. */
  const after = { nodes: new Map<number, unknown>(), segments: new Map<number, unknown>(), stops: new Map() };
  const moved = new Set<number>();
  for (const ch of order) {
    if (ch.c === 'buildings') moved.add(ch.id!);
    if (ch.f !== undefined || !(ch.c in after)) continue;
    const v = next(ch);
    after[ch.c as keyof typeof after].set(ch.id!, v === null ? null : dec(v as string));
  }
  const stands = (c: 'nodes' | 'segments', id: number) =>
    after[c].has(id) ? after[c].get(id) !== null : s.net[c].has(id);
  const footless = (g: { a: number; b: number }) => !stands('nodes', g.a) || !stands('nodes', g.b);
  if ([...after.nodes.values()].some((n) => n === null))
    for (const g of s.net.segments.values()) if (!after.segments.has(g.id) && footless(g)) return 'segments';
  for (const g of after.segments.values())
    if (g && footless(g as { a: number; b: number })) return 'segments';
  for (const st of after.stops.values())
    if (st && !stands('segments', (st as { seg: number }).seg)) return 'segments';
  for (const ch of order) {
    if (ch.c !== 'segments' || ch.f !== 'type') continue;
    const g = s.net.segments.get(ch.id!)!;
    if (roadHalfWidth(g.type) === roadHalfWidth(dec(next(ch) as string) as RoadTypeId)) continue;
    for (const b of [g.left, g.right])
      for (const id of s.net.blocks.get(b)?.bld ?? []) if (id && !moved.has(id)) return 'blocks';
  }
  // A district's number goes to the next one made: it must be the same one still that comes or goes, and with none
  // of its ground left behind, or somebody else's is born holding it.
  for (const ch of order) {
    if (ch.c !== 'districts' || ch.f !== undefined) continue;
    const cur = s.districts.get(ch.id!);
    const was = want(ch);
    if (was === null ? cur !== undefined : !cur || enc(cur) !== enc(dec(was as string))) return 'districts';
    if (next(ch) !== null) continue;
    let left = 0;
    for (const v of s.districtCells) if (v === ch.id) left++;
    for (const x of order)
      if (x.c === 'districtCells' && want(x) === ch.id && s.districtCells[x.i!] === ch.id) left--;
    if (left) return 'districtCells';
  }
  return null;
}

/**
 * Apply an edit backwards (`undo`) or forwards (`redo`). Checks first, so a refused edit changes
 * nothing; returns what changed, or why it can't.
 *
 * Ids: an undo gives back the ones its action took, if none have been given out since, so a redo may find some
 * of them given to something else (a house that grew in between). What comes back keeps its own ids, and the
 * count goes on past them all, with one id left out: no older edit then finds the count as it left it, and none
 * can take it back below what is standing. Without that the next road built got the ids of the one redone, and
 * the two were one road, its lots and its buildings mixed up. (`asRecorded`: the weekly challenges whose runs
 * were recorded with the count left where it was, and minus noughts in the ground.)
 */
export function applyEdit(
  s: SimState,
  edit: Edit,
  dir: 'undo' | 'redo',
  asRecorded = false,
): { ok: true; touched: Touched } | { ok: false; reason: string } {
  const from = (ch: Change) => (dir === 'undo' ? ch.a : ch.b);
  const to = (ch: Change) => (dir === 'undo' ? ch.b : ch.a);
  const order = dir === 'undo' ? [...edit.changes].reverse() : edit.changes;

  // Lots whose building is part of this edit (their zoning may change with them).
  const lotsInEdit = new Set<string>();
  for (const ch of edit.changes) if (ch.c === 'blocks' && ch.f === 'bld') lotsInEdit.add(`${ch.id}:${ch.i}`);

  // 1. Check: every structural change must find things as the edit left them.
  for (const ch of order) {
    // (There is one of the fair's present: whoever undid it finds it taken, if a friend has put it up since.)
    if (ch.c === 'v:fair' && to(ch) === enc('gone') && s.fair === 'gone')
      return { ok: false, reason: REASONS.fair! };
    // (And one High Street, which each step finds as the last one left it: undone from under a friend's, a step was
    // paid back and the street stayed closed.)
    if (ch.c === 'v:highStreet' && enc(s.highStreet ?? null) !== from(ch))
      return { ok: false, reason: REASONS.highStreet! };
    if (!structural(ch.c, ch.f) || passing(ch.c, ch.f)) continue;
    const want = from(ch);
    if (ch.c in ARRAYS) {
      if (arrayOf(s, ch.c as ArrayKey)[ch.i!] !== want) return { ok: false, reason: REASONS[ch.c]! };
      continue;
    }
    const c = ch.c as Container;
    const cur = containerOf(s, c).get(ch.id!);
    if (ch.f === undefined) {
      if (want === null ? cur !== undefined : cur === undefined || !sameStructure(c, cur, want as string))
        return { ok: false, reason: (c === 'civics' && cur ? livedIn(cur) : null) ?? REASONS[c] ?? 'things there have changed since' }; // prettier-ignore
      continue;
    }
    if (cur === undefined) return { ok: false, reason: REASONS[c] ?? 'things there have changed since' };
    const v = (cur as Record<string, unknown>)[ch.f];
    const now = ch.i !== undefined ? (v as ArrayLike<number>)[ch.i] : v === undefined ? null : enc(v);
    // Zoning under a home that has grown since is left alone (below): the undo left it, and the redo finds it so.
    if (c === 'blocks' && ch.f === 'zone' && !asRecorded && now === to(ch)) {
      const b = cur as { bld: Int32Array };
      if (b.bld[ch.i!] && !lotsInEdit.has(`${ch.id}:${ch.i}`)) continue;
    }
    if (now !== want) return { ok: false, reason: REASONS[c] ?? 'things there have changed since' };
    // A lot the edit makes unfit to build on has a home of its own by now.
    if (c === 'blocks' && ch.f === 'valid' && !to(ch) && !asRecorded) {
      const b = cur as { bld: Int32Array };
      if (b.bld[ch.i!] && !lotsInEdit.has(`${ch.id}:${ch.i}`)) return { ok: false, reason: REASONS.blocks! };
    }
  }
  const hanging = asRecorded ? null : leftHanging(s, order, from, to);
  if (hanging) return { ok: false, reason: REASONS[hanging]! };

  /** The districts there will be: ground isn't given back to one that has gone since. */
  const districts = new Set(s.districts.keys());
  for (const ch of order)
    if (ch.c === 'districts' && ch.f === undefined)
      if (to(ch) === null) districts.delete(ch.id!);
      else districts.add(ch.id!);

  // (A gate undone takes the whole park with it: not while something of somebody else's stands in it.)
  const gate = gateOf(s.park);
  if (
    gate &&
    order.some((ch) => ch.c === 'rides' && ch.id === gate.id && ch.f === undefined && to(ch) === null)
  ) {
    const going = new Set(order.filter((ch) => ch.c === 'rides' && to(ch) === null).map((ch) => ch.id));
    if ([...s.park!.things.keys()].some((id) => !going.has(id))) return { ok: false, reason: REASONS.rides! };
  }
  // (And one brought back starts from an empty field.)
  if (!s.park && order.some((ch) => ch.c === 'rides' && ch.f === undefined && to(ch) !== null))
    s.park = emptyPark();

  // 2. Apply.
  const touched: Touched = { ids: {}, arrays: {}, values: new Set() };
  const touch = (c: Container, id: number) => (touched.ids[c] ??= new Set()).add(id);
  for (const ch of order) {
    const want = from(ch);
    let next = to(ch);
    if (ch.c in ARRAYS) {
      if (ch.c === 'districtCells' && next && !districts.has(next as number) && !asRecorded) {
        if (dir === 'redo') continue;
        next = 0;
      }
      if (ch.c === 'beach') s.beach ??= new Uint8Array(NO_BEACH);
      const arr = arrayOf(s, ch.c as ArrayKey);
      if (arr[ch.i!] !== want) continue; // trees regrown or cleared since: leave them
      // (Never a minus nought: a player who came into the city since was sent this edit as JSON, which has none,
      // and the ground is compared bit by bit.)
      arr[ch.i!] = asRecorded ? (next as number) : (next as number) + 0;
      (touched.arrays[ch.c as ArrayKey] ??= []).push(ch.i!);
      continue;
    }
    if (ch.c.startsWith('v:')) {
      const k = ch.c.slice(2) as ValueKey;
      if (enc(valueOf(s, k)) !== want) {
        if (k === 'nextId' && dir === 'redo' && !asRecorded)
          s.nextId = Math.max(s.nextId, dec(next as string) as number) + 1;
        continue;
      }
      setValue(s, k, dec(next as string));
      touched.values.add(k);
      continue;
    }
    const c = ch.c as Container;
    const map = containerOf(s, c);
    const cur = map.get(ch.id!);
    if (ch.f === undefined) {
      if (next === null) {
        // What a redo takes away is what its undo brings back, as it is by now: the edit's own copy is from the
        // first time, and a stadium bulldozed again months later came back at its groundworks.
        if (dir === 'redo' && !asRecorded) ch.b = cur === undefined ? null : full(snap(cur));
        if (cur !== undefined) map.delete(ch.id!);
      } else if (cur === undefined || structural(c) || enc(cur) === want) {
        const v = dec(next as string);
        // A unit brought back with a force that has since come home is home too, and one whose force set off for
        // home without it: nothing else would ever call it back.
        if (c === 'units') {
          const u = v as { away?: number };
          if (!s.war?.expeditions?.some((e) => e.id === u.away && e.units.includes(ch.id!))) delete u.away;
        }
        map.set(ch.id!, v);
      } else continue;
      touch(c, ch.id!);
      continue;
    }
    if (cur === undefined) continue;
    const o = cur as Record<string, unknown>;
    if (ch.i !== undefined) {
      const arr = o[ch.f] as Uint8Array;
      if (arr[ch.i] !== want) continue;
      // Don't take zoning from under a building that grew there since.
      if (c === 'blocks' && ch.f === 'zone') {
        const b = o as { bld: Int32Array };
        if (b.bld[ch.i] && !lotsInEdit.has(`${ch.id}:${ch.i}`)) continue;
      }
      arr[ch.i] = next as number;
    } else {
      if ((o[ch.f] === undefined ? null : enc(o[ch.f])) !== want) continue;
      if (next === null) delete o[ch.f];
      else o[ch.f] = dec(next as string);
    }
    touch(c, ch.id!);
  }

  // The last of a beach undone: the city has none, and no key for one, as before it was painted.
  if (s.beach && !s.beach.some((v) => v)) delete s.beach;

  // The gate undone: the city has no park, and no key for one.
  if (s.park && !gateOf(s.park)) delete s.park;

  // 3. The order entries were in: the recorded order for those still there, then any others.
  for (const o of edit.orders) {
    const map = containerOf(s, o.c);
    const want = dir === 'undo' ? o.b : o.a;
    const seen = new Set<number>();
    const entries: [number, unknown][] = [];
    for (const id of want)
      if (map.has(id)) {
        entries.push([id, map.get(id)]);
        seen.add(id);
      }
    for (const [id, v] of map) if (!seen.has(id)) entries.push([id, v]);
    map.clear();
    for (const [id, v] of entries) map.set(id, v);
  }

  // 4. Money: give back or take again what the action cost, on the same ledger lines.
  const sign = dir === 'undo' ? -1 : 1;
  s.treasury += sign * edit.treasury;
  const month = s.economy.month;
  for (const [k, d] of Object.entries(edit.ledger)) {
    const v = (month[k] ?? 0) + sign * d;
    if (v === 0 && dir === 'undo' && edit.newLines.includes(k)) delete month[k];
    else month[k] = v;
  }
  return { ok: true, touched };
}

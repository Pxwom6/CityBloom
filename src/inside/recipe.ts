import { readSettings, type Setting } from '../models/kit/settings';
import type { Piece } from '../models/kit/piece';
import { isHue, isPot, POTS, USUAL_PAINT, type Dye, type Paint } from './colours';
import { lumps } from './lumps';
import { FURNITURE } from './pieces';
import type { InPiece } from './furniture';
import {
  RoomMaker,
  type Cue,
  type Lamp,
  type Mover,
  type Part,
  type Place,
  type Solid,
  type Step,
  type Toy,
} from './maker';
import { cos, sin } from './shapes';
import { onWall, SHAPES, wallAt, wallsOf, type Shape, type Side, type Wall } from './plan';
import {
  BARS,
  buildShell,
  FLOORS,
  PAPERS,
  TOPS,
  type Floor,
  type Opening,
  type Pane,
  type Paper,
} from './shell';

/**
 * A room as a short list of furniture: plain data, as a building's recipe is, so it can be saved, sent and edited.
 * `readRoom` takes anything (it may have come from a stranger) and gives back a recipe with every value in range,
 * or says what is wrong; `buildRoom` makes what is drawn, walked on and tapped.
 */

/** Which wall: its number, or the way it faces. */
export type WallName = number | Side;

/** When a piece is there. All that are named must hold. `!` before one: when it doesn't. */
export const WHEN = [
  'tiny',
  'child',
  'teen',
  'old',
  'couple',
  'alone',
  'many',
  'rich',
  'poor',
  'winter',
  'christmas',
  'even',
] as const;
export type When = (typeof WHEN)[number] | `!${(typeof WHEN)[number]}`;

export interface RoomUse {
  /** The piece's id. */
  p: string;
  /** Where its zero goes: metres from the middle of the room, y up, the street at −z… */
  at?: [number, number, number];
  /** …or on a wall: which, how far to the right of its middle (seen from inside), and how high. */
  wall?: [WallName, number, number?];
  /** Degrees: 0 faces the street, 90 to the right-hand wall as you come in, 180 into the room. */
  deg?: number;
  flip?: boolean;
  o?: Record<string, Setting>;
  /** Copies side by side, along its own left and right: how many, and how far apart. */
  row?: [number, number];
  when?: When[];
}

/** Room for something that comes with whoever lives here (`household.ts`). */
export interface Nook {
  nook: NookKind;
  at?: [number, number, number];
  wall?: [WallName, number, number?];
  deg?: number;
}
export const NOOKS = ['fond', 'bed', 'table', 'picture', 'small', 'pet', 'two'] as const;
export type NookKind = (typeof NOOKS)[number];

export interface RoomRecipe {
  v: 1;
  /** The design it is the inside of. */
  id: string;
  name: string;
  /** Inside, in metres: across, back from the street, and up to the ceiling there isn't. */
  w: number;
  d: number;
  h: number;
  shape?: Shape;
  paint?: Partial<Paint>;
  floor?: Floor;
  paper?: Paper;
  openings: OpeningGiven[];
  pieces: (RoomUse | Nook)[];
  /** How dim it is kept: 0 as any room, 1 as a cinema. */
  dim?: number;
  /**
   * Where the picture is first taken from: 0 straight ahead, 0.22 (as it is unless told) a little from the right,
   * so that the left wall is seen as well as the back one; −0.22 the other way about.
   */
  yaw?: number;
  /** What those who work here say, now and then, instead of what is on their minds. */
  says?: string[];
  /** Other designs that have this room too. */
  also?: string[];
}
export type OpeningGiven = Partial<Omit<Opening, 'wall'>> & { wall: WallName };

export const ROOM_LIMITS = {
  uses: 160,
  copies: 24,
  made: 420,
  least: 3,
  widest: 18,
  deepest: 14,
  high: [2.4, 6] as const,
  openings: 24,
  name: 60,
  says: 12,
  /** Letters in a line somebody says: two rows of a bubble on a phone. */
  line: 90,
  yaw: 0.5,
  /** Triangles a room may have, its people left out. */
  tris: 26_000,
};

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const within = (v: unknown, lo: number, hi: number, def: number): number =>
  num(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100 : def;
const one = <T extends string>(v: unknown, of: readonly T[], def: T): T =>
  (of as readonly unknown[]).includes(v) ? (v as T) : def;
const SIDES: readonly Side[] = ['front', 'right', 'back', 'left'];
const wallName = (v: unknown): WallName | null =>
  (SIDES as readonly unknown[]).includes(v) ? (v as Side) : num(v) && v >= 0 && v < 32 ? Math.round(v) : null;
const isWhen = (v: unknown): v is When =>
  typeof v === 'string' && (WHEN as readonly string[]).includes(v.replace(/^!/, ''));

/** Every word a recipe may say of a room. */
const WORDS = new Set('v id name w d h shape paint floor paper openings pieces dim yaw says also'.split(' '));

export type ReadRoom = { room: RoomRecipe; notes: string[] } | { room: null; notes: string[] };

/** A room from anything: what isn't known is left out with a note, what is out of range is brought into it. */
export function readRoom(data: unknown): ReadRoom {
  const notes: string[] = [];
  const no = (why: string): ReadRoom => ({ room: null, notes: [...notes, why] });
  if (!data || typeof data !== 'object') return no('not a room');
  const r = data as Record<string, unknown>;
  if (r.v !== 1) return no('made by another version of the furniture');
  if (!isId(r.id)) return no('has no proper id');
  for (const k of Object.keys(r).slice(0, 40))
    if (!WORDS.has(k)) notes.push(`a room has no "${k.slice(0, 20)}"`);
  for (const [k, of] of [
    ['shape', SHAPES],
    ['floor', FLOORS],
    ['paper', PAPERS],
  ] as const)
    if (r[k] !== undefined && !(of as readonly unknown[]).includes(r[k]))
      notes.push(`there is no ${k} "${String(r[k]).slice(0, 20)}"`);
  if (!num(r.w) || !num(r.d) || r.w < ROOM_LIMITS.least || r.d < ROOM_LIMITS.least)
    return no('is no size to stand up in');
  if (r.w > ROOM_LIMITS.widest || r.d > ROOM_LIMITS.deepest) return no('is too big for one picture');
  if (!Array.isArray(r.pieces)) return no('has no furniture');
  if (r.pieces.length > ROOM_LIMITS.uses) return no(`has more than ${ROOM_LIMITS.uses} pieces`);
  const paint: Partial<Paint> = {};
  if (r.paint && typeof r.paint === 'object')
    for (const [pot, c] of Object.entries(r.paint as Record<string, unknown>)) {
      if (isPot(pot) && isHue(c)) paint[pot] = c;
      else notes.push(`no colour ${String(c).slice(0, 20)} for ${pot.slice(0, 20)}`);
    }
  const openings: OpeningGiven[] = [];
  for (const raw of (Array.isArray(r.openings) ? r.openings : []).slice(
    0,
    ROOM_LIMITS.openings,
  ) as unknown[]) {
    const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const wall = wallName(o.wall);
    if (wall === null) {
      notes.push('a window on no wall');
      continue;
    }
    openings.push({
      kind: one(o.kind, ['window', 'door', 'gap'] as const, 'window'),
      wall,
      ...(num(o.along) ? { along: within(o.along, -9, 9, 0) } : {}),
      ...(num(o.up) ? { up: within(o.up, 0, 4.5, 0.9) } : {}),
      ...(num(o.w) ? { w: within(o.w, 0.3, 8, 1.2) } : {}),
      ...(num(o.h) ? { h: within(o.h, 0.3, 5, 1.2) } : {}),
      top: one(o.top, TOPS, 'flat'),
      bars: one(o.bars, BARS, 'cross'),
      ...(isPot(o.c) || isHue(o.c) ? { c: o.c } : {}),
      ...(o.glass === true ? { glass: true } : {}),
    });
  }
  const pieces: (RoomUse | Nook)[] = [];
  let made = 0;
  for (const [i, raw] of (r.pieces as unknown[]).entries()) {
    const u = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const what = `piece ${i + 1}`;
    const nook = (NOOKS as readonly unknown[]).includes(u.nook) ? (u.nook as NookKind) : null;
    const piece = typeof u.p === 'string' ? FURNITURE.get(u.p) : undefined;
    if (!nook && !piece) {
      notes.push(`${what}: there is no ${String(u.p).slice(0, 30)}`);
      continue;
    }
    const name = nook ?? piece!.id;
    const put: Pick<RoomUse, 'at' | 'wall' | 'deg'> = {};
    if (Array.isArray(u.wall)) {
      const w = wallName(u.wall[0]);
      if (w === null || !num(u.wall[1])) {
        notes.push(`${what} (${name}) is on no wall`);
        continue;
      }
      put.wall = [w, within(u.wall[1], -9, 9, 0), within(u.wall[2], 0, 6, 0)];
    } else if (Array.isArray(u.at) && u.at.length === 3 && u.at.every(num)) {
      const [x, y, z] = u.at as [number, number, number];
      if (Math.abs(x) > r.w / 2 + 0.5 || Math.abs(z) > r.d / 2 + 0.5 || y < -0.5 || y > 6) {
        notes.push(`${what} (${name}) is outside the room`);
        continue;
      }
      put.at = [x, y, z].map((v) => Math.round(v * 100) / 100) as [number, number, number];
    } else {
      notes.push(`${what} (${name}) is nowhere`);
      continue;
    }
    if (num(u.deg)) put.deg = ((Math.round(u.deg) % 360) + 360) % 360;
    if (nook) {
      pieces.push({ nook, ...put });
      continue;
    }
    const row =
      Array.isArray(u.row) && u.row.length === 2 && u.row.every(num)
        ? ([
            Math.min(ROOM_LIMITS.copies, Math.max(1, Math.round(u.row[0] as number))),
            within(u.row[1], -9, 9, 1),
          ] as [number, number])
        : undefined;
    made += row?.[0] ?? 1;
    if (made > ROOM_LIMITS.made) return no(`makes more than ${ROOM_LIMITS.made} pieces`);
    const when = Array.isArray(u.when) ? u.when.filter(isWhen) : [];
    pieces.push({
      p: piece!.id,
      ...put,
      ...(u.flip === true ? { flip: true } : {}),
      o: settings(piece!, u.o),
      ...(row ? { row } : {}),
      ...(when.length ? { when } : {}),
    });
  }
  return {
    room: {
      v: 1,
      id: r.id,
      name: typeof r.name === 'string' ? r.name.slice(0, ROOM_LIMITS.name) : r.id,
      w: within(r.w, ROOM_LIMITS.least, ROOM_LIMITS.widest, 6),
      d: within(r.d, ROOM_LIMITS.least, ROOM_LIMITS.deepest, 5),
      h: within(r.h, ROOM_LIMITS.high[0], ROOM_LIMITS.high[1], 3),
      shape: one(r.shape, SHAPES, 'square'),
      paint,
      floor: one(r.floor, FLOORS, 'boards'),
      paper: one(r.paper, PAPERS, 'plain'),
      openings,
      pieces,
      ...(num(r.dim) ? { dim: within(r.dim, 0, 1, 0) } : {}),
      ...(num(r.yaw) ? { yaw: within(r.yaw, -ROOM_LIMITS.yaw, ROOM_LIMITS.yaw, 0) } : {}),
      ...(Array.isArray(r.says) ? { says: words(r.says) } : {}),
      ...(Array.isArray(r.also) ? { also: r.also.filter(isId).slice(0, ROOM_LIMITS.says) } : {}),
    },
    notes,
  };
}

const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const words = (list: unknown[]): string[] =>
  list
    .filter((v): v is string => typeof v === 'string' && v.length > 0)
    .slice(0, ROOM_LIMITS.says)
    .map((v) => v.slice(0, ROOM_LIMITS.line));

const settings = (piece: InPiece, o: unknown) => readSettings(piece as unknown as Piece, o);

/** Everything there is to a room, in plain data: what is drawn, walked on, tapped and sat on. */
export interface Built {
  id: string;
  name: string;
  w: number;
  d: number;
  h: number;
  dim: number;
  yaw: number;
  walls: Wall[];
  door: { x: number; z: number; w: number; wall: number };
  panes: Pane[];
  parts: Part[];
  movers: Mover[];
  toys: Toy[];
  cues: Cue[];
  lamps: Lamp[];
  places: Place[];
  solids: Solid[];
  steps: Step[];
  paint: Paint;
  tris: number;
  /** Of each of the recipe's pieces, if it was made to be moved about (`loose`): its mover, and which lamps and toys are its. */
  loose?: Loose[];
}
/** `mover` −1: it isn't one that can be picked up. */
export interface Loose {
  mover: number;
  lamps: [from: number, to: number];
  toys: [from: number, to: number];
}

const DOOR: Opening = {
  kind: 'door',
  wall: 0,
  along: 0,
  up: 0,
  w: 1.1,
  h: 2.2,
  top: 'flat',
  bars: 'none',
  c: 'two',
};
const WINDOW: Opening = {
  kind: 'window',
  wall: 0,
  along: 0,
  up: 0.95,
  w: 1.3,
  h: 1.25,
  top: 'flat',
  bars: 'cross',
  c: 'trim',
};

export interface BuildOptions {
  /** The building's own paint, for the pots the recipe leaves open. */
  paint?: Partial<Paint>;
  /** The colour of its walls outside. */
  outside?: Dye;
  /** Everything on the floor can be picked up, each piece for itself (`Built.loose`): somebody is furnishing. */
  loose?: boolean;
}

/** What a floor is like when nobody has said: wood is wood, tiles are pale. */
const FLOOR_PAINT: Record<Floor, [Dye, Dye]> = {
  boards: ['pinewood', 'larch'],
  parquet: ['pinewood', 'oak'],
  check: ['ivory', 'oat'],
  tiles: ['ivory', 'mist'],
  carpet: ['oat', 'oat'],
  stone: ['stone', 'oat'],
  concrete: ['mist', 'concrete'],
};

/** What the building puts in the pots a recipe leaves open, and the usual colours after that. */
export function paintFor(r: Pick<RoomRecipe, 'paint' | 'floor'>, given: Partial<Paint> = {}): Paint {
  const out = { ...USUAL_PAINT };
  [out.floor, out.floor2] = FLOOR_PAINT[r.floor ?? 'boards'];
  for (const p of POTS) {
    const c = r.paint?.[p] ?? given[p];
    if (c) out[p] = c;
  }
  return out;
}

export function buildRoom(r: RoomRecipe, o: BuildOptions = {}): Built {
  const m = new RoomMaker();
  m.high = r.h;
  const walls = wallsOf(r.shape ?? 'square', r.w, r.d);
  const openings = r.openings.map((given) => {
    const wall = wallAt(walls, given.wall);
    const full: Opening = {
      ...(given.kind === 'door' || given.kind === 'gap' ? DOOR : WINDOW),
      ...given,
      wall,
    };
    // (Never wider than its wall, nor higher.)
    full.w = Math.min(full.w, walls[wall]!.l - 0.24);
    const room = walls[wall]!.l / 2 - full.w / 2 - 0.1;
    full.along = Math.min(room, Math.max(-room, full.along));
    full.h = Math.min(full.h, r.h - full.up - 0.15);
    return full;
  });
  const front = openings.find((x) => x.kind === 'door') ?? { ...DOOR };
  if (!openings.includes(front)) openings.push(front);
  const panes = buildShell(
    { walls, h: r.h, floor: r.floor ?? 'boards', paper: r.paper ?? 'plain', openings },
    m,
    { outside: 'outside' },
  );
  const loose: Loose[] = [];
  r.pieces.forEach((u, i) => {
    if ('nook' in u) return;
    m.piece = i;
    const [mover, lamp, toy] = [m.movers.length, m.lamps.length, m.toys.length];
    const put = () => putPiece(m, walls, u, r.h);
    if (o.loose && u.at) m.move({ k: 'still' }, put, false);
    else put();
    loose[i] = {
      mover: o.loose && u.at ? mover : -1,
      lamps: [lamp, m.lamps.length],
      toys: [toy, m.toys.length],
    };
  });
  const [x, z] = onWall(walls[front.wall]!, front.along);
  const paint = paintFor(r, o.paint);
  // (The walls' outside is no pot of the room's: it is the building's.)
  for (const p of m.parts)
    if (p.c.startsWith('outside')) p.c = p.c.replace('outside', o.outside ?? paint.wall);
  m.toys.forEach((t, i) => (t.boxes = lumps(m.parts, i, t.box)));
  return {
    id: r.id,
    name: r.name,
    w: r.w,
    d: r.d,
    h: r.h,
    dim: r.dim ?? 0,
    yaw: r.yaw ?? 0.22,
    walls,
    door: { x, z, w: front.w, wall: front.wall },
    panes,
    parts: m.parts,
    movers: m.movers,
    toys: m.toys,
    cues: m.cues,
    lamps: m.lamps,
    places: m.places,
    solids: m.solids,
    steps: m.steps,
    paint,
    tris: m.parts.reduce((s, p) => s + p.t.length / 9, 0),
    ...(o.loose ? { loose } : {}),
  };
}

/** What stands against a wall and is taller than this folds with it, or it would hide the room. */
const TALL = 1.35;

function putPiece(m: RoomMaker, walls: readonly Wall[], u: RoomUse, high: number): void {
  const piece = FURNITURE.get(u.p);
  if (!piece) return;
  const o = settings(piece, u.o);
  const [n, apart] = u.row ?? [1, 0];
  const make = () => {
    for (let i = 0; i < n; i++)
      m.at({ at: [(i - (n - 1) / 2) * apart, 0, 0] }, () => {
        const [p0, s0] = [m.parts.length, m.solids.length];
        const origin = m.spot([0, 0, 0]);
        piece.build(o, m);
        if ((piece.solid ?? 'box') === 'own' || piece.solid === 'none' || m.solids.length > s0) return;
        if (piece.zero === 'wall' || piece.zero === 'ceiling') return;
        solidOf(m, p0, origin, piece.solid === 'round');
      });
  };
  if (u.wall) {
    const wall = wallAt(walls, u.wall[0]);
    const w = walls[wall]!;
    const up = u.wall[2] ?? 0;
    const at = onWall(w, u.wall[1]);
    // (What has its zero in its middle is stood with its back to the wall, however deep it is.)
    const out = piece.zero === 'middle' && !u.deg ? backOf(piece, o) + 0.04 : 0;
    const [x, z] = [at[0] + w.n[0] * out, at[1] + w.n[1] * out];
    const stand = () =>
      m.at(
        { at: [x, piece.zero === 'ceiling' ? high : up, z], deg: w.deg + (u.deg ?? 0), flip: u.flip },
        make,
      );
    const [p0, m0] = [m.parts.length, m.movers.length];
    m.move({ k: 'wall', wall, hung: [x, z] }, stand, false);
    // A low thing stays when its wall folds.
    let top = 0;
    for (let i = p0; i < m.parts.length; i++)
      for (let k = 1; k < m.parts[i]!.t.length; k += 3) top = Math.max(top, m.parts[i]!.t[k]!);
    if (piece.zero !== 'wall' && top <= TALL) m.movers[m0]!.m = { k: 'still' };
  } else {
    const [x, y, z] = u.at ?? [0, 0, 0];
    // (From the ceiling, or from under whatever is `y` up.)
    m.at({ at: [x, piece.zero === 'ceiling' && !y ? high : y, z], deg: u.deg ?? 0, flip: u.flip }, make);
  }
}

/** How far behind its zero a piece reaches (m). */
function backOf(piece: InPiece, o: Record<string, Setting>): number {
  const m = new RoomMaker();
  piece.build(o, m);
  let back = 0;
  for (const p of m.parts) for (let i = 2; i < p.t.length; i += 3) back = Math.max(back, p.t[i]!);
  return back;
}

/** A piece's own footprint: what of it is between the ankles and the shoulders, square to the piece. */
function solidOf(m: RoomMaker, from: number, origin: readonly number[], isRound: boolean): void {
  const deg = m.degrees();
  const a = (deg * Math.PI) / 180;
  const [c, s] = [cos(a), sin(a)];
  const f = m.mirrored() ? -1 : 1;
  let [x0, x1, z0, z1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = from; i < m.parts.length; i++) {
    const t = m.parts[i]!.t;
    for (let k = 0; k < t.length; k += 3) {
      const y = t[k + 1]! - origin[1]!;
      if (y < 0.1 || y > 1.7) continue;
      const [dx, dz] = [t[k]! - origin[0]!, t[k + 2]! - origin[2]!];
      const [x, z] = [(dx * c - dz * s) * f, dx * s + dz * c];
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (!(x1 > x0)) return;
  if (isRound) m.solidRound((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2, y1);
  else m.solid(x0, x1, z0, z1, y1);
}

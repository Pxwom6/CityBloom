import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../baked';
import type { Role } from '../roles';
import { putTurn, tidyTurn, type PartTurn } from '../turns';
import type { Colour } from './colours';
import { box, cosSin, moved, type Place, type Tris, type V3 } from './geometry';

/**
 * WHAT MAY AND MAY NOT CHANGE. Players build with these pieces, and what somebody has built may never change by
 * itself: it is kept as its recipe, every setting and colour written out (`src/builder/text.ts`), and made again from
 * it by whatever version of the game opens it next. So, once a version with a piece in it has gone out to players:
 *
 *   - What a piece makes of the same settings stays as it is, to the millimetre: its triangles, their roles, the
 *     names of its parts, and what of it goes round. No piece, setting, choice or colour is renamed or taken away, no range made narrower, and
 *     no step coarser.
 *   - To make one better, add: a piece; a setting that, left as its default, changes nothing (a recipe kept before
 *     it doesn't have it, and gets the default); a choice at the end of a list; a wider range; a finer step.
 *   - A default may move: what players built has the old one written out. (The game's own recipes don't, and move
 *     with it.) The default of a setting added later may not, for the same reason as above.
 *
 * tests/builder/golden.test.ts holds every piece, and a few whole buildings, to the triangles they had, and
 * tests/builder/code.test.ts the lists. `npx tsx scripts/builder/golden.ts` adds what is new to them.
 *
 * What a piece of the kit is: an id, a plain name, where it sits, the sizes it comes in, and a function
 * that makes its parts. Sizes step in quarter metres (so pieces always meet), and every value a piece can
 * take is listed here: a recipe is checked against it, and the in-game builder can draw its sliders from it.
 */

/** One named mesh of a building, as the model spec wants them (docs/models/PROMPTS-5.md). */
export interface KitPart {
  name: string;
  role: Role;
  /** The named thing it belongs to (`window`), and which one of them. */
  group?: string;
  unit?: number;
  tris: Tris;
  /** The piece's own colour for this part, in place of the building's for its role (`Use.paint`). */
  own?: Colour;
  /** The versions it is drawn in (`distance.ts`): every one when left out. */
  on?: number;
  /** The versions it stays in however small it is (`TRI_FAR`, `TRI_SKY`). */
  sure?: number;
  /** Not on the skyline, unless there is room for it (`BakeOptions.skyline`). */
  room?: boolean;
  /** What turns it, if it turns (`Maker.turn`). */
  turn?: PartTurn;
  /** A window with its frame, as one face (`frames.ts`): the frame's colour, and where in it the glass is. */
  rim?: Rim;
}

/**
 * Where a window's glass lies in the face drawn for it and its frame: the way along the wall (x, z), the middle of
 * the glass along that and up, half its width and height, and how far the frame stands out of the wall at its
 * outer edge and round the glass.
 */
export interface Rim {
  role: Role;
  /** The frame's own colour, where the piece has one. */
  own?: KitPart['own'];
  at: [
    x: number,
    z: number,
    along: number,
    up: number,
    half: number,
    tall: number,
    outer: number,
    inner: number,
  ];
}

export type Param =
  /** A length in metres. */
  | { kind: 'size'; name: string; min: number; max: number; step: number; def: number }
  /** How many. */
  | { kind: 'count'; name: string; min: number; max: number; def: number }
  /** One of a few. */
  | { kind: 'pick'; name: string; of: readonly string[]; def: string }
  | { kind: 'yes'; name: string; def: boolean };
export type Params = Record<string, Param>;

export type Values<P extends Params> = {
  [K in keyof P]: P[K] extends { kind: 'size' | 'count' }
    ? number
    : P[K] extends { kind: 'pick'; of: readonly (infer U)[] }
      ? U
      : boolean;
};

/** Where a piece sits: its zero is the middle of its foot, or of its back when it hangs on a wall. */
export type Sits = 'ground' | 'wall' | 'top' | 'slope';

export type Shelf =
  'walls' | 'windows' | 'doors' | 'shopfronts' | 'balconies' | 'roofs' | 'rooftop' | 'industry' | 'garden';

export interface PieceDef<P extends Params = Params> {
  id: string;
  /** What a player would call it. */
  name: string;
  shelf: Shelf;
  sits: Sits;
  params: P;
  build(o: Values<P>, m: Maker): void;
  /**
   * What it sits on, for the test that nothing shows through: a solid whose surface its open sides lie
   * against or run into. The default is a wall, the ground or a flat top.
   */
  host?(o: Values<P>): Tris;
}

/** A piece with its own parameter types put away, so they all fit one list. */
export type Piece = Omit<PieceDef, 'build' | 'host'> & {
  build(o: Record<string, number | string | boolean>, m: Maker): void;
  host?(o: Record<string, number | string | boolean>): Tris;
};

export function piece<const P extends Params>(def: PieceDef<P>): Piece {
  return def as unknown as Piece;
}

/** What a piece that stands on the ground against a wall sits on. */
export function wallAndGround(): Tris {
  const t: Tris = [];
  box(t, -99, 99, -2, 199, 0, 2);
  box(t, -99, 99, -2, 0, -99, 99);
  return t;
}

// ---- the parameters most pieces share

export const size = (name: string, def: number, min: number, max: number, step = 0.25) =>
  ({ kind: 'size', name, min, max, step, def }) as const;
export const count = (name: string, def: number, min: number, max: number) =>
  ({ kind: 'count', name, min, max, def }) as const;
export const pick = <const T extends readonly string[]>(name: string, of: T, def: T[number]) =>
  ({ kind: 'pick', name, of, def }) as const;
export const yes = (name: string, def: boolean) => ({ kind: 'yes', name, def }) as const;

/** Where a place puts a point. */
function placed(p: V3, { at, turn, flip }: Place): V3 {
  const [c, s] = cosSin(turn / 2);
  const x = flip ? -p[0] : p[0];
  return [x * c + p[2] * s + at[0], p[1] + at[1], -x * s + p[2] * c + at[2]];
}

/** What says what a thing is, small as it may be, is drawn from afar: a clock without hands is a blank disc. */
const TELLS = /(^|_)hands?$/;

/** A building with more in it than it was given room for: it isn't made any further. */
export class TooMuch extends Error {
  constructor(most: number) {
    super(`more than ${most} triangles`);
  }
}

/** Gathers a building's parts, each piece where it is put. */
export class Maker {
  readonly parts: KitPart[] = [];
  private stack: Place[] = [];
  private group: { name: string; unit: number } | null = null;
  private units = 0;
  /** The versions the parts being made are drawn in, and those they stay in however small. */
  private on: number | undefined;
  private sure = 0;
  /** The colours of its own that the piece being made has. */
  private wears: Partial<Record<Role, Colour>> | undefined;
  /** What lies between these, flat against the wall, is in a frame (`holds`). */
  private held: { x: [number, number]; y: [number, number] } | null = null;

  /** What turns the parts being made. */
  private turning: PartTurn | undefined;

  /** Triangles made so far. */
  private made = 0;

  /**
   * `levels`: make what a building looks like from far off too (the game's model), not only close up (its file).
   * `most`: stop (`TooMuch`) once there are more triangles than this, for a building nobody has looked at yet.
   */
  constructor(
    readonly levels = false,
    private readonly most = Infinity,
  ) {}

  /** Parts made inside are moved to a place (within the place around it). */
  at(place: { at?: V3; turn?: number; flip?: boolean }, make: () => void): void {
    const before = this.held;
    this.held = null;
    this.stack.push({ at: place.at ?? [0, 0, 0], turn: place.turn ?? 0, flip: place.flip ?? false });
    make();
    this.stack.pop();
    this.held = before;
  }

  /** Parts made inside wear these colours in place of the building's. */
  wearing(paint: Partial<Record<Role, Colour>> | undefined, make: () => void): void {
    const before = this.wears;
    this.wears = paint;
    make();
    this.wears = before;
  }

  /** Parts made inside are drawn in some versions only (`TRI_NEAR`, `TRI_FAR`, `TRI_SKY`), `sure` however small. */
  only(on: number, make: () => void, sure = false): void {
    // (Inside another `only`: the versions both name.)
    const both = this.on === undefined ? on : this.on & on;
    if (!this.levels || !both) return;
    const before = [this.on, this.sure] as const;
    [this.on, this.sure] = [both, sure ? this.sure | both : this.sure];
    make();
    [this.on, this.sure] = before;
  }

  /** Parts made inside are left out of a version: something plainer stands in for them there. */
  but(level: number, make: () => void): void {
    const before = this.on;
    if (this.levels) this.on = (this.on ?? TRI_NEAR | TRI_FAR | TRI_SKY) & ~level;
    make();
    this.on = before;
  }

  /**
   * Parts made inside stay in the far version however small. From a few hundred metres a white frame, post or rail
   * is a pixel or two, but where the near version fades into the far one (170 to 230 m) whatever is missing from
   * either is speckled with dots.
   */
  stay(make: () => void): void {
    const before = this.sure;
    this.sure |= TRI_FAR;
    make();
    this.sure = before;
  }

  /**
   * From here on, what is made within this outline (at the same place) is held in a frame that is drawn from afar:
   * its glass and bars, a door's leaf and its light. They stay there with it, however small.
   */
  holds(line: readonly (readonly [number, number])[]): void {
    const across = (k: 0 | 1): [number, number] => [
      Math.min(...line.map((q) => q[k])) - 0.02,
      Math.max(...line.map((q) => q[k])) + 0.02,
    ];
    this.held = { x: across(0), y: across(1) };
  }

  /** Does a part lie in the frame last made? (Not what parts one pane from the next: the frame's card shows there.) */
  private inFrame(name: string, tris: Tris): boolean {
    const h = this.held;
    if (!h || name === 'band_bar') return false;
    for (let i = 0; i < tris.length; i += 3)
      if (
        tris[i]! < h.x[0] ||
        tris[i]! > h.x[1] ||
        tris[i + 1]! < h.y[0] ||
        tris[i + 1]! > h.y[1] ||
        Math.abs(tris[i + 2]!) > 0.25
      )
        return false;
    return true;
  }

  /**
   * Parts made inside turn: about a point and an axle given at the place they are made, driven as `Turn` says. A turn
   * inside a turn is carried round by it (a ring in a ring); `level` hangs level while it is (a big wheel's cars).
   * They are made as they stand when nothing moves; how they turn is the display's, near and far.
   */
  turn(t: Omit<PartTurn, 'on'>, make: () => void): void {
    const before = this.turning;
    let put: Omit<PartTurn, 'on'> = t;
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const { at, turn, flip } = this.stack[i]!;
      const [c, s] = cosSin(turn / 2);
      put = putTurn(put, { at, angle: (turn * Math.PI) / 4, c, s, flip });
    }
    this.turning = tidyTurn({ ...put, ...(before ? { on: before } : {}) });
    make();
    this.turning = before;
  }

  /** Inside a turn: parts that hang level from this point while it carries them round. */
  level(at: V3, make: () => void): void {
    const by = this.turning;
    if (!by) return make();
    let hung = at;
    for (let i = this.stack.length - 1; i >= 0; i--) hung = placed(hung, this.stack[i]!);
    this.turning = tidyTurn({ ...by, at: hung, level: true, on: by });
    make();
    this.turning = by;
  }

  /** Parts made inside go up and down: `rise` metres each way from where they are made, `rate` times a minute. */
  bob(rise: number, rate: number, by: PartTurn['by'], make: () => void): void {
    // (Along an arc about a point a quarter of a mile off: as straight as makes no odds.)
    const far = 400;
    this.turn({ at: [far, 0, 0], axis: [0, 0, 1], by, rate, swing: rise / far }, make);
  }

  /** Parts made inside belong to one named thing: a `window` with its glass and its frame. */
  in(name: string, make: () => void): void {
    const before = this.group;
    this.group = { name, unit: ++this.units };
    make();
    this.group = before;
  }

  /** One part: `make` fills in its triangles in the piece's own space. */
  part(name: string, role: Role, make: (t: Tris) => void): void {
    let tris: Tris = [];
    make(tris);
    if (!tris.length) return;
    this.made += tris.length / 9;
    if (this.made > this.most) throw new TooMuch(this.most);
    const sure = this.levels ? this.sure | (this.inFrame(name, tris) || TELLS.test(name) ? TRI_FAR : 0) : 0;
    for (let i = this.stack.length - 1; i >= 0; i--) tris = moved(tris, this.stack[i]!);
    const own = this.wears?.[role];
    this.parts.push({
      name,
      role,
      ...(this.group ? { group: this.group.name, unit: this.group.unit } : {}),
      ...(this.on === undefined ? {} : { on: this.on }),
      ...(sure ? { sure } : {}),
      ...(own ? { own } : {}),
      ...(this.turning ? { turn: this.turning } : {}),
      tris,
    });
  }
}

import type { Role } from '../spec';
import { box, moved, type Place, type Tris, type V3 } from './geometry';

/**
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

/** Gathers a building's parts, each piece where it is put. */
export class Maker {
  readonly parts: KitPart[] = [];
  private stack: Place[] = [];
  private group: { name: string; unit: number } | null = null;
  private units = 0;

  /** Parts made inside are moved to a place (within the place around it). */
  at(place: { at?: V3; turn?: number; flip?: boolean }, make: () => void): void {
    this.stack.push({ at: place.at ?? [0, 0, 0], turn: place.turn ?? 0, flip: place.flip ?? false });
    make();
    this.stack.pop();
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
    for (let i = this.stack.length - 1; i >= 0; i--) tris = moved(tris, this.stack[i]!);
    this.parts.push({
      name,
      role,
      ...(this.group ? { group: this.group.name, unit: this.group.unit } : {}),
      tris,
    });
  }
}

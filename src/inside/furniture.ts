import type { Param, Params, Values } from '../models/kit/piece';
import { SKINS } from './colours';
import type { RoomMaker } from './maker';

export { count, pick, size, yes } from '../models/kit/piece';

/**
 * A piece of furniture: an id that begins `in_`, a plain name, the sizes and colours it comes in, and a function
 * that makes it. The same kind of thing as a piece of the building kit (`src/models/kit/piece.ts`), with the same
 * settings, so a recipe is checked and the builder can draw its sliders the same way; made by a `RoomMaker`, for
 * furniture is seen from near by, has any number of colours, moves, lights up and answers a tap.
 */

export type InShelf =
  | 'seats'
  | 'tables'
  | 'beds'
  | 'storage'
  | 'kitchen'
  | 'lights'
  | 'walls'
  | 'fun'
  | 'pets'
  | 'shop'
  | 'work'
  | 'school'
  | 'civic'
  | 'show';

export interface InPieceDef<P extends Params = Params> {
  id: string;
  /** What a player would call it. */
  name: string;
  shelf: InShelf;
  /**
   * Where its zero is: `back`, the middle of its foot where it stands against a wall (it reaches towards −z);
   * `middle`, the middle of its foot; `wall`, it hangs, its zero in the middle of its back; `ceiling`.
   */
  zero: 'back' | 'middle' | 'wall' | 'ceiling';
  /** What stops a walker: its own box (worked out from its parts), a round one, nothing, or what it says itself. */
  solid?: 'box' | 'round' | 'none' | 'own';
  params: P;
  build(o: Values<P>, m: RoomMaker): void;
}

export type InPiece = Omit<InPieceDef, 'build'> & {
  build(o: Record<string, number | string | boolean>, m: RoomMaker): void;
};

const pieces = new Map<string, InPiece>();

/**
 * Every piece of furniture that is here, by id: the shelves everybody uses (`pieces.ts`), and what the rooms opened
 * so far brought along. A room is a file of its own, fetched as its door is opened, so a piece puts itself with the
 * rest as its file comes. Two with one name would be one lost.
 */
export const FURNITURE: ReadonlyMap<string, InPiece> = pieces;

export function keep(p: InPiece): InPiece {
  const had = pieces.get(p.id);
  if (had && had !== p) throw new Error(`Two pieces of furniture are called ${p.id}`);
  pieces.set(p.id, p);
  return p;
}

export function piece<const P extends Params>(def: InPieceDef<P>): InPiece {
  return keep(def as unknown as InPiece);
}

/** A colour the piece may be told to wear: one of the room's pots of paint, or any colour by name. */
export const skin = (def: (typeof SKINS)[number], name = 'Colour') =>
  ({ kind: 'pick', name, of: SKINS, def }) as const satisfies Param;

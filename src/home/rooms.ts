import { HOME_KIND, HU, type HomeKind, type HomeThing } from '../data/homeThings';
import { FURNITURE } from '../inside/pieces';
import { RoomMaker } from '../inside/maker';
import type { RoomRecipe, RoomUse } from '../inside/recipe';
import { readSettings, type Setting } from '../models/kit/settings';
import type { Piece } from '../models/kit/piece';
import type { HomeShelf } from '../sim/systems/home';
import { middleOf } from './settle';

/** The mayor's rooms with what has been put into them: a room's recipe, and a piece more for each thing. */

/** How far a back is kept from the wall behind it (m). */
const GAP = 0.03;

/** Where a kind's furniture is from its own zero: left, front, right, back (m). */
const spans = new Map<string, readonly [number, number, number, number]>();
export function spanOf(k: HomeKind): readonly [x0: number, z0: number, x1: number, z1: number] {
  let s = spans.get(k.id);
  if (!s) {
    const m = new RoomMaker();
    const piece = FURNITURE.get(k.p)!;
    piece.build(readSettings(piece as unknown as Piece, k.o ?? {}) as Record<string, Setting>, m);
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of m.parts)
      for (let i = 0; i < p.t.length; i += 3) {
        x0 = Math.min(x0, p.t[i]!);
        x1 = Math.max(x1, p.t[i]!);
        z0 = Math.min(z0, p.t[i + 2]!);
        z1 = Math.max(z1, p.t[i + 2]!);
      }
    spans.set(k.id, (s = [x0, z0, x1, z1]));
  }
  return s;
}

/** A thing as a piece of its room. */
export function useOf(t: HomeThing): RoomUse | null {
  const k = HOME_KIND.get(t.kind);
  if (!k || !FURNITURE.has(k.p)) return null;
  const [x0, z0, x1, z1] = spanOf(k);
  const mid = middleOf(t.room, k, t);
  // (The middle of what it is on the middle of its ground; or its back at the back of that.)
  const u = -(x0 + x1) / 2;
  const v = k.back ? k.d / HU / 2 - GAP - z1 : -(z0 + z1) / 2;
  const [c, s] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ][t.turn % 4] as [number, number];
  return {
    p: k.p,
    at: [mid.x + u * c + v * s, k.flat ? 0 : 0.002, mid.z - u * s + v * c],
    deg: (t.turn % 4) * 90,
    o: { ...k.o },
  };
}

/** What is on the shelf (`homeShelf`), as its piece's settings say it. */
export type Shelf = HomeShelf;

/** One of the two rooms before anything is put into it: with what is on the shelf, or with the way down. */
export function homeRecipe(base: RoomRecipe, room: number, did: readonly string[], shelf: Shelf): RoomRecipe {
  if (!room)
    return {
      ...base,
      pieces: base.pieces.map((u) => ('p' in u && u.p === 'in_home_shelf' ? { ...u, o: { ...shelf } } : u)),
    };
  if (!did.includes('slide')) return base;
  return {
    ...base,
    // (The window on the garden, open down to the step.)
    openings: base.openings.map((o) =>
      o.wall === 'left' ? { ...o, w: 1.5, h: 1.7, up: 0.36, top: 'arch', bars: 'none' } : o,
    ),
    pieces: [...base.pieces, { p: 'in_home_slide', wall: ['left', 0, 0] }],
  };
}

/** The recipe of one of the rooms with its things in it; and which of the recipe's pieces each thing has become. */
export function furnished(
  base: RoomRecipe,
  room: number,
  things: readonly HomeThing[],
): { recipe: RoomRecipe; piece: Map<number, number> } {
  const pieces = [...base.pieces];
  const piece = new Map<number, number>();
  for (const t of things) {
    const use = t.room === room ? useOf(t) : null;
    if (!use) continue;
    piece.set(t.n, pieces.length);
    pieces.push(use);
  }
  return { recipe: { ...base, pieces }, piece };
}

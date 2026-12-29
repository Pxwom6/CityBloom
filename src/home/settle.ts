import { fitsThere, HOME_ROOMS, HU, rectOf, type HomeKind, type HomeThing } from '../data/homeThings';

/** Where a thing comes to stand that is let go of at a spot of the floor: the nearest place it fits. */

export type Stand = Pick<HomeThing, 'x' | 'z' | 'turn'>;

/** How much further off (m) a place may be that is better than the nearest. */
const LIKES = {
  /** Its back against a wall, for what belongs there. */
  back: 0.6,
  /** Any side of it against one, for the rest. */
  flush: 0.16,
  /** The way it faces already. */
  same: 0.2,
  /** Where it was a moment ago: it doesn't flicker between two. */
  still: 0.07,
};

/** Of a place in a room: is its back against a wall? (0 faces the street: its back is to the far wall.) */
function backed(room: { w: number; d: number }, k: HomeKind, at: Stand): boolean {
  const [x0, z0, x1, z1] = rectOf(k, at.x, at.z, at.turn);
  return at.turn === 0 ? z1 === room.d : at.turn === 1 ? x1 === room.w : at.turn === 2 ? z0 === 0 : x0 === 0;
}

/**
 * The place for `k` nearest to the spot (x, z) of the floor, metres from the room's middle, that it fits; `turn`: the way
 * it faces now, which it keeps unless a wall wants its back. Null: there is no room for it anywhere.
 */
export function settle(
  room: number,
  k: HomeKind,
  spot: { x: number; z: number },
  turn: number,
  things: readonly HomeThing[],
  o: { but?: number; last?: Stand | null; keepTurn?: boolean } = {},
): Stand | null {
  const r = HOME_ROOMS[room]!;
  const [fx, fz] = [(spot.x + r.w / HU / 2) * HU, (spot.z + r.d / HU / 2) * HU];
  let best: Stand | null = null;
  let least = Infinity;
  const turns = k.back && !o.keepTurn ? [0, 1, 2, 3] : [turn];
  for (const t of turns) {
    const [w, d] = t % 2 ? [k.d, k.w] : [k.w, k.d];
    for (let z = 0; z + d <= r.d; z++)
      for (let x = 0; x + w <= r.w; x++) {
        const [dx, dz] = [(x + w / 2 - fx) / HU, (z + d / 2 - fz) / HU];
        const off = Math.sqrt(dx * dx + dz * dz);
        if (off - LIKES.back - LIKES.same - LIKES.still >= least) continue;
        const at = { x, z, turn: t };
        const { last } = o;
        const cost =
          off -
          (k.back
            ? backed(r, k, at)
              ? LIKES.back
              : 0
            : !k.flat && (!x || !z || x + w === r.w || z + d === r.d)
              ? LIKES.flush
              : 0) -
          (t === turn ? LIKES.same : 0) -
          (last && last.x === x && last.z === z && last.turn === t ? LIKES.still : 0);
        // (Something with a back that faces a wall across bare floor is no way to stand: only against one does it turn.)
        if (t !== turn && !(k.back && backed(r, k, at))) continue;
        if (cost < least && fitsThere(room, k, at, things, o.but)) [least, best] = [cost, at];
      }
  }
  return best;
}

/** The middle of the ground a thing takes, metres from the room's middle. */
export function middleOf(room: number, k: HomeKind, at: Stand): { x: number; z: number } {
  const r = HOME_ROOMS[room]!;
  const [x0, z0, x1, z1] = rectOf(k, at.x, at.z, at.turn);
  return { x: ((x0 + x1) / 2 - r.w / 2) / HU, z: ((z0 + z1) / 2 - r.d / 2) / HU };
}

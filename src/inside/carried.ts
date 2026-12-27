import type { Place } from './maker';
import type { Built } from './recipe';

/**
 * A room that has been made again because something in it was moved, bought or sold (the mayor's house): which of its
 * pieces and toys were which in the room as it was, so that whatever is on stays on and whoever sits stays seated.
 */
export interface Carried {
  /** By a piece's number now: the one it had (−1: it is new). */
  pieces: readonly number[];
  /** The same for the toys. */
  toys: readonly number[];
}

/** `pieces`: what is known of the pieces; both rooms made to be moved about in (`Built.loose`). */
export function carriedOver(was: Built, now: Built, pieces: readonly number[]): Carried {
  const toys = now.toys.map(() => -1);
  const same = (i: number, w: number) => {
    if (now.toys[i] && now.toys[i].name === was.toys[w]?.name) toys[i] = w;
  };
  // (Those of no piece, the walls' own, come before all others.)
  const first = (b: Built) => Math.min(b.toys.length, ...b.loose!.filter(Boolean).map((l) => l.toys[0]));
  if (first(was) === first(now)) for (let i = 0; i < first(now); i++) same(i, i);
  now.loose!.forEach((l, p) => {
    const old = was.loose![pieces[p] ?? -1];
    if (!old || old.toys[1] - old.toys[0] !== l.toys[1] - l.toys[0]) return;
    for (let k = 0; l.toys[0] + k < l.toys[1]; k++) same(l.toys[0] + k, old.toys[0] + k);
  });
  return { pieces, toys };
}

/** Which place somebody sits on now: the same one of the same piece, wherever that stands by now; −1: it is gone. */
export function samePlace(places: readonly Place[], was: readonly Place[], seat: number, c: Carried): number {
  const old = was[seat];
  if (!old) return -1;
  const nth = was.filter((p, i) => i < seat && p.of === old.of).length;
  const of = c.pieces.indexOf(old.of);
  if (of < 0) return -1;
  const its = places.flatMap((p, i) => (p.of === of ? [i] : []));
  const at = its[nth];
  return at !== undefined && places[at]!.pose === old.pose ? at : -1;
}

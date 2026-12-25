import type { CoasterLookId } from '../data/park';
import { siteOfRing, snapTo } from '../sim/park/plan';
import {
  readRing,
  readyRing,
  ringFromLine,
  withTrick,
  type Coaster,
  type Mood,
  type P2,
  type Ring,
  type Trick,
} from '../sim/park/ring';

/**
 * A coaster of the player's own while it is being drawn (docs/plans/theme-park.md, "Laying out a coaster with a thumb"):
 * the line of a finger made into a ring, and the ring pulled about. Sums only: what is drawn of it is in
 * `src/render/parkChalk.ts`, what a finger does to it in `src/tools/parkHands.ts`.
 */
export interface Own {
  /** Its corners are about `at`, the middle of its site in the park's metres. */
  ring: Ring;
  coaster: Coaster;
  mood: Mood;
  /** The line it was made from, in the park's metres; null for one that stands already. */
  line: P2[] | null;
  look: CoasterLookId;
  called: [number, number];
  /** How many times larger than it was drawn. */
  grown: number;
  /** The stretch that was tapped: what goes on it is chosen next. */
  run: number | null;
}
export interface Drawn {
  own: Own;
  at: { u: number; v: number };
}

/** What each mood wears until the player says otherwise. */
const WEARS: Record<Mood, CoasterLookId> = { gentle: 'caterpillar', classic: 'dipper', wild: 'noodle' };

const shift = (r: Ring, x: number, z: number): Ring => ({
  ...r,
  corners: r.corners.map((c) => ({ ...c, x: c.x + x, z: c.z + z })),
});

/** A ring anywhere, put about the middle of a site that lies on the park's grid. */
function about(ring: Ring): { ring: Ring; at: { u: number; v: number } } | null {
  const { track } = readyRing(ring);
  if (track.n < 4) return null;
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < track.n; i++) {
    const [x, z] = [track.at[i * 3]!, track.at[i * 3 + 2]!];
    [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
  }
  const mid = snapTo({ kind: 'coaster', turn: 0, w: 8, d: 8 }, (x0 + x1) / 2, (z0 + z1) / 2);
  const own = readRing(shift(ring, -mid.x, -mid.z));
  return own && { ring: own, at: { u: mid.x, v: mid.z } };
}

/** A coaster from a line drawn in the park, or what is wrong with the line in the words the player reads. */
export function fromLine(line: readonly P2[], mood: Mood, was?: Own): Drawn | { say: string } {
  const r = ringFromLine(line, mood);
  if (!r.ring) return { say: r.say };
  const it = about(r.ring);
  const coaster = it && readyRing(it.ring);
  if (!coaster) return { say: 'That is too small for a train. Draw a bigger one!' };
  if (coaster.say) return { say: coaster.say };
  // (Its name comes from the line: the same line has the same one, and hardly any two are alike.)
  let h = 7;
  for (const [x, z] of line) h = (Math.imul(h, 31) + Math.round(x * 3) + Math.round(z * 5)) >>> 0;
  return {
    own: {
      ring: it.ring,
      coaster,
      mood,
      line: [...line],
      look: was?.look && was.look !== WEARS[was.mood] ? was.look : WEARS[mood],
      called: was?.called ?? [h % 12, Math.floor(h / 12) % 12],
      grown: r.grown,
      run: null,
    },
    at: it.at,
  };
}

/** One that stands already, to be bent. */
export function ownOf(ring: Ring, look: CoasterLookId, called: [number, number]): Own {
  return { ring, coaster: readyRing(ring), mood: 'classic', line: null, look, called, grown: 1, run: null };
}

/** The same with one corner somewhere else (about its own middle, m). */
export function pulled(own: Own, corner: number, x: number, z: number): Own {
  const ring = readRing({
    ...own.ring,
    corners: own.ring.corners.map((c, i) => (i === corner ? { ...c, x, z } : c)),
  });
  return ring ? { ...own, ring, coaster: readyRing(ring), line: null, run: null } : own;
}

/** After it has been pulled about: its site about its middle again, so that it takes no more room than it needs. */
export function settled(own: Own, at: { u: number; v: number }): Drawn {
  const it = about(own.ring);
  if (!it || (!it.at.u && !it.at.v)) return { own, at };
  return {
    own: { ...own, ring: it.ring, coaster: readyRing(it.ring) },
    at: { u: at.u + it.at.u, v: at.v + it.at.v },
  };
}

export interface Offer {
  trick: Trick;
  /** The coaster with it, or null and why not. */
  own: Own | null;
  say: string;
  /** What it does to the score. */
  more: number;
}
const offers = new WeakMap<Ring, Map<string, Offer>>();
/** What a trick would do on a stretch (worked out once: a card is drawn many times). */
export function offer(own: Own, run: number, trick: Trick): Offer {
  let had = offers.get(own.ring);
  if (!had) offers.set(own.ring, (had = new Map()));
  const key = `${run}${trick}`;
  let o = had.get(key);
  if (!o) {
    const r = withTrick(own.ring, run, trick);
    const ring = r.ring && readRing(r.ring);
    const coaster = ring && readyRing(ring);
    if (ring && coaster && !coaster.say) {
      const more = coaster.thrill.score - own.coaster.thrill.score;
      o = { trick, own: { ...own, ring, coaster }, say: '', more };
    } else o = { trick, own: null, say: (r.ring ? coaster?.say : r.say) ?? 'It won’t go there.', more: 0 };
    had.set(key, o);
  }
  return o.own ? { ...o, own: { ...own, ring: o.own.ring, coaster: o.own.coaster } } : o;
}

/** Which stretch of the ring a point of its track is on: a bend belongs to the one before it. */
export function runAt(c: Coaster, i: number, n: number): number {
  const o = c.of[c.track.piece[i]!];
  if (!o) return 0;
  return 'run' in o ? o.run : (o.corner + n - 1) % n;
}

export const siteOfOwn = (o: Own) => siteOfRing(o.ring);

import type { CoasterLookId } from '../data/park';
import { siteOfRing, snapTo } from '../sim/park/plan';
import {
  RING,
  readRing,
  readyRing,
  ringFromLine,
  withTrick,
  type Coaster,
  type Mood,
  type P2,
  type Ring,
  type Thing,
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

const NEEDED = new Set<Thing['t']>(['station', 'lift']);
/** The same ring with one thing on it smaller, larger or gone. */
function* changes(ring: Ring): Generator<Ring> {
  for (const [r, run] of ring.runs.entries())
    for (const [i, t] of run.entries()) {
      const other = (put: Thing[]): Ring => ({
        ...ring,
        runs: ring.runs.map((q, k) => (k === r ? [...q.slice(0, i), ...put, ...q.slice(i + 1)] : q)),
      });
      if ('h' in t)
        for (const k of [0.88, 0.75, 0.6, 1.15]) yield other([{ ...t, h: Math.round(t.h * k * 10) / 10 }]);
      if (t.t === 'lift')
        for (const k of [0.85, 0.7, 1.15]) yield other([{ ...t, to: Math.round(t.to * k * 10) / 10 }]);
      if (t.t === 'loop' && t.r > 5) yield other([{ ...t, r: t.r - 1 }]);
      if (t.t === 'station') yield other([{ t: 'brakes' }, t]);
      if (!NEEDED.has(t.t)) yield other([]);
    }
}

/**
 * A coaster that no longer runs since a corner of it was pulled, made to run again by changing as little on it as goes:
 * one thing smaller or gone, and where that isn't enough, two or three. Null where it is the bend that is wrong.
 */
export function mended(own: Own): Own | null {
  if (!own.coaster.say) return own;
  let from = [own.ring];
  for (let round = 0; round < 3; round++) {
    let best: { ring: Ring; coaster: Coaster } | null = null;
    const next: { ring: Ring; by: number }[] = [];
    for (const old of from)
      for (const it of changes(old)) {
        const ring = readRing(it);
        if (!ring) continue;
        const coaster = readyRing(ring);
        if (!coaster.say) {
          if (!best || coaster.thrill.score > best.coaster.thrill.score) best = { ring, coaster };
        } else next.push({ ring, by: coaster.problems.reduce((a, p) => a + p.by, 0) });
      }
    if (best) return { ...own, ...best, line: null, run: null };
    from = next.sort((a, b) => a.by - b.by).slice(0, 3).map((n) => n.ring); // prettier-ignore
  }
  return null;
}

/** Two corners as near as this are one (m). */
const ONE = 9;
/** … and as near as this they are where there is no room for both. */
const NEAR = 16;

/** The ring without a corner: what was on the runs either side of it is on the one between its neighbours. */
function without(own: Own, corner: number): Own | null {
  const { corners, runs } = own.ring;
  const n = corners.length;
  if (n <= RING.corners[0]) return null;
  const before = (corner + n - 1) % n;
  const joined = runs.map((r, k) => (k === before ? [...r, ...runs[corner]!] : r));
  if (joined[before]!.length > RING.things[0]) return null;
  const ring = readRing({
    ...own.ring,
    corners: corners.filter((_, k) => k !== corner),
    runs: joined.filter((_, k) => k !== corner),
  });
  return ring && mended({ ...own, ring, coaster: readyRing(ring), line: null, run: null });
}

/** What became of a corner that was let go: as it is, one with its neighbour, something taken out, or not all the way. */
export type Landing = 'fine' | 'one' | 'less' | 'far';

/**
 * A corner is let go after a pull. Whatever ran before runs after it, too: nobody is left with a coaster that says no
 * and a riddle of how to put it right.
 */
export function landed(own: Own, was: Own, corner: number): { own: Own; how: Landing } {
  const { corners } = own.ring;
  const n = corners.length;
  const here = corners[corner]!;
  const beside = [(corner + 1) % n, (corner + n - 1) % n].reduce((a, k) => {
    const far = Math.hypot(corners[k]!.x - here.x, corners[k]!.z - here.z);
    return Math.min(a, far);
  }, Infinity);
  const one = beside < NEAR && (beside < ONE || own.coaster.say) ? without(own, corner) : null;
  if (one) return { own: one, how: 'one' };
  if (!own.coaster.say || was.coaster.say) return { own, how: 'fine' };
  const less = mended(own);
  if (less) return { own: less, how: 'less' };
  const from = was.ring.corners[corner]!;
  for (const t of [0.85, 0.7, 0.55, 0.4, 0.25, 0.1]) {
    const back = pulled(was, corner, from.x + (here.x - from.x) * t, from.z + (here.z - from.z) * t);
    if (!back.coaster.say) return { own: back, how: 'far' };
  }
  return { own: was, how: 'far' };
}

/** One more corner in the middle of a stretch, a little out of the way so that it can be seen; null without room. */
export function bent(own: Own, run: number): Own | null {
  const { corners, runs } = own.ring;
  const n = corners.length;
  if (n >= RING.corners[1]) return null;
  const [a, b] = [corners[run]!, corners[(run + 1) % n]!];
  const far = Math.hypot(b.x - a.x, b.z - a.z);
  const [nx, nz] = [(b.z - a.z) / Math.max(1, far), (a.x - b.x) / Math.max(1, far)];
  const things = runs[run]!;
  let best: Own | null = null;
  for (const [out, along] of [8, -8, 5, -5, 0].flatMap((o) =>
    [0.5, 0.35, 0.65].map((l) => [o, l] as const),
  )) {
    const c = { x: a.x + (b.x - a.x) * along + nx * out, z: a.z + (b.z - a.z) * along + nz * out };
    for (let i = 0; i <= things.length; i++) {
      const ring = readRing({
        corners: [...corners.slice(0, run + 1), c, ...corners.slice(run + 1)],
        runs: [...runs.slice(0, run), things.slice(0, i), things.slice(i), ...runs.slice(run + 1)],
      });
      const coaster = ring && readyRing(ring);
      if (!ring || !coaster || coaster.say) continue;
      if (!best || coaster.thrill.score > best.coaster.thrill.score)
        best = { ...own, ring, coaster, line: null, run: null };
    }
    if (best) return best;
  }
  return null;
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

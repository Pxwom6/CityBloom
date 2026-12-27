import { bakeModel, type BakedModel, type BakeReport } from '../bake';
import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../baked';
import type { Colour } from '../kit/colours';
import { kitFile } from '../kit/design';
import { nearer } from '../kit/drawing';
import { box, loft, type Tris, type V3 } from '../kit/geometry';
import { folk, gem, outward, rod, shard, SHIRTS, solid, star, unit, type Folk } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import { finish } from '../kit/finish';
import type { Recipe } from '../kit/recipe';
import { atan2, cos, hypot } from '../maths';
import type { Role } from '../roles';
import { spotAt, type Ride, type Spot, type Track } from '../../sim/park/track';
import { FAIR } from './colours';

/**
 * A coaster drawn along any track (docs/plans/theme-park.md): rails, ties, the beam under them, legs down to the ground
 * that keep out of the way of whatever goes by below, a chain on the way up, brakes, a station with people waiting, and
 * lamps from end to end. It is one model like any building's, near, far and on the skyline, so it costs what a building
 * costs and is lit, faded and seen from afar as one. The train is `train.ts`.
 */

export type Style = 'steel' | 'wood';
export interface CoasterLook {
  style: Style;
  /** Over the park's own colours: rails are the `sign`, ties and beam the `awning`, legs the `trim`. */
  paint?: Partial<Record<Role, Colour>>;
  /** Nobody on the platform when it is shut. */
  people?: boolean;
}

/** A place on the track with the rider's right hand. */
interface Frame extends Spot {
  s: number;
  right: V3;
}
const crossed = (a: readonly number[], b: readonly number[]): V3 => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
const frameAt = (track: Track, s: number): Frame => {
  const p = spotAt(track, s);
  return { ...p, s, right: crossed(p.way, p.up) };
};
/** Out from a frame: to the right, up, and along. */
const from = (f: Frame, r: number, u: number, l = 0): V3 => [
  f.at[0] + f.right[0] * r + f.up[0] * u + f.way[0] * l,
  f.at[1] + f.right[1] * r + f.up[1] * u + f.way[1] * l,
  f.at[2] + f.right[2] * r + f.up[2] * u + f.way[2] * l,
];

/** Frames along a stretch: a new one whenever it has turned by `bend` (radians) or gone `long` metres. */
export function framesOf(track: Track, a: number, b: number, bend: number, long: number): Frame[] {
  const out = [frameAt(track, a)];
  let last = out[0]!;
  const step = 0.5;
  for (let s = a + step; s < b - step * 0.5; s += step) {
    const f = frameAt(track, s);
    const d = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    if (s - last.s >= long || d(f.way, last.way) < cos(bend) || d(f.up, last.up) < cos(bend))
      out.push((last = f));
  }
  out.push(frameAt(track, b));
  return out;
}

/** An outline of [right, up] points carried along frames, closed at both ends unless they meet. */
function along(
  t: Tris,
  frames: readonly Frame[],
  line: readonly (readonly [number, number])[],
  round: boolean,
): void {
  const rings = frames.map((f) => line.map(([r, u]) => from(f, r, u)));
  if (round) return outward(t, (q) => loft(q, rings));
  const [a, b] = [frames[0]!.way, frames[frames.length - 1]!.way];
  solid(t, rings, [-a[0], -a[1], -a[2]], b);
}
const square = (r: number, u: number, w: number, h = w): [number, number][] => [
  [r - w, u - h],
  [r + w, u - h],
  [r + w, u + h],
  [r - w, u + h],
];

/** How far apart the rails are from the middle, and how the beam hangs below. */
const RAIL = 0.55;
const BEAM = -0.62;

/** Is this spot on the ground clear of the track that goes by lower than `y`, by `room` metres; and of what stands below? */
type Clear = (x: number, z: number, y: number, room: number) => boolean;
/** So near to something else that stands under it no leg comes down: from the middle of the leg (m). */
const FOOT = 0.6;
function clearOf(track: Track, off: readonly number[]): Clear {
  const { n, at } = track;
  return (x, z, y, room) => {
    for (let i = 0; i < off.length; i += 4)
      if (x > off[i]! - FOOT && z > off[i + 1]! - FOOT && x < off[i + 2]! + FOOT && z < off[i + 3]! + FOOT)
        return false;
    for (let i = 0; i < n; i += 2) {
      if (at[i * 3 + 1]! > y - 0.8) continue;
      const [dx, dz] = [at[i * 3]! - x, at[i * 3 + 2]! - z];
      if (dx * dx + dz * dz < room * room) return false;
    }
    return true;
  };
}

/** … and all the way up a leg that leans, as high as a roof below may be. */
const ROOF = 5;
const leans = (clear: Clear, foot: V3, top: V3): boolean => {
  const u = Math.min(1, ROOF / (top[1] || 1));
  return clear(foot[0] + (top[0] - foot[0]) * u, foot[2] + (top[2] - foot[2]) * u, 99, 0);
};

/** Where legs go: every so often, moved along a little where something is in the way below, left out where it always is. */
function legsOf(track: Track, apart: number, clear: Clear): Frame[] {
  const kinds = track.plan.pieces.map((p) => p.p);
  const out: Frame[] = [];
  const count = Math.max(1, Math.round(track.length / apart));
  for (let i = 0; i < count; i++) {
    const s = (track.length * i) / count;
    for (const off of [0, 1, -1, 2, -2, 3, -3]) {
      const f = frameAt(track, s + off);
      // (The station stands on its own feet; a loop and a corkscrew are held up in their own way.)
      if (['station', 'loop', 'corkscrew'].includes(kinds[f.piece]!) || f.up[1] < 0.3) continue;
      const foot = from(f, 0, BEAM);
      if (!clear(foot[0], foot[2], f.at[1], 1.75)) continue;
      out.push(f);
      break;
    }
  }
  return out;
}

const flat = (v: readonly number[]): V3 => unit([v[0]!, 0, v[2]!]);

/** Legs, for a steel one: a post where it is low, two that lean on each other where it is high. */
function steelLegs(t: Tris, track: Track, clear: Clear, n: number, thin = 1): void {
  for (const f of legsOf(track, 8.5, clear)) {
    const top = from(f, 0, BEAM);
    const h = top[1];
    if (h < 0.35) continue;
    const side = flat(f.right);
    const wide = 0.9 + h * 0.14;
    const feet = [1, -1].map((k): V3 => [top[0] + side[0] * wide * k, 0, top[2] + side[2] * wide * k]);
    if (h > 7 && feet.every((p) => clear(p[0], p[2], f.at[1], 1.9) && leans(clear, p, top))) {
      for (const p of feet) rod(t, p, top, 0.2 * thin, n, 0.15 * thin);
      if (n > 3)
        for (let y = 6; y < h - 3; y += 6.5) {
          const k = 1 - y / h;
          rod(
            t,
            [top[0] + side[0] * wide * k, y, top[2] + side[2] * wide * k],
            [top[0] - side[0] * wide * k, y, top[2] - side[2] * wide * k],
            0.1,
            3,
          );
        }
    } else rod(t, [top[0], 0, top[2]], top, (h > 7 ? 0.24 : 0.17) * thin, n);
  }
}

/** Legs, for a wooden one: a ladder of beams across the track, each tied to the next. */
function woodLegs(t: Tris, track: Track, clear: Clear, plain: boolean): void {
  let last: { f: Frame; posts: Post[] } | null = null;
  const storey = 4.6;
  for (const f of legsOf(track, plain ? 8 : 4.4, clear)) {
    // Each ends under its own rail: where the track leans, one is taller than the other.
    const posts = [1, -1].flatMap((k): Post[] => {
      const top = from(f, k * 0.98, -0.36);
      const side = flat([f.right[0] * k, 0, f.right[2] * k]);
      const p: Post = {
        h: top[1],
        at: (y, more = 0) => {
          const w = (top[1] - y) * 0.07 + more;
          return [top[0] + side[0] * w, y, top[2] + side[2] * w];
        },
      };
      const foot = p.at(0);
      return p.h > 0.3 && clear(foot[0], foot[2], f.at[1], 1.6) && leans(clear, foot, top) ? [p] : [];
    });
    for (const p of posts) rod(t, p.at(0), p.at(p.h), 0.13, 4);
    const [a, b] = posts;
    // (Where another train goes by between them they do without.)
    if (!plain && a && b && clear(f.at[0], f.at[2], f.at[1], 2.4)) {
      const low = Math.min(a.h, b.h);
      for (let y = storey; y < low - 0.5; y += storey) {
        rod(t, a.at(y, 0.25), b.at(y, 0.25), 0.1, 3);
        rod(t, a.at(y - storey), b.at(y), 0.075, 3);
      }
      // Along to the one before, storey by storey.
      const mid = last && [(f.at[0] + last.f.at[0]) / 2, (f.at[2] + last.f.at[2]) / 2];
      if (last && f.s - last.f.s < 7 && last.posts.length === 2 && clear(mid![0]!, mid![1]!, f.at[1], 2.6))
        posts.forEach((p, k) => {
          const q = last!.posts[k]!;
          for (let y = storey; y < Math.min(p.h, q.h) - 0.5; y += storey) rod(t, q.at(y), p.at(y), 0.085, 3);
        });
    }
    last = { f, posts };
  }
}

/** A wooden post: how high it goes, and where it is at a height (`more`: so much further out). */
interface Post {
  h: number;
  at: (y: number, more?: number) => V3;
}

/** What holds a loop and a corkscrew up: a gate over the top of it that it hangs from, and a post at each side. */
function hoops(t: Tris, track: Track, clear: Clear, n: number): void {
  track.plan.pieces.forEach((p, k) => {
    if (p.p !== 'loop' && p.p !== 'corkscrew') return;
    const [a, b] = [track.s[track.first[k]!]!, track.s[track.first[k + 1]! - 1]!];
    const at = (u: number) => frameAt(track, a + (b - a) * u);
    const top = at(0.5);
    const side = flat(p.p === 'loop' ? top.right : crossed(top.way, [0, 1, 0]));
    const over = from(top, 0, BEAM);
    // Wide enough for the train to go through on its way in and out.
    const wide = p.p === 'loop' ? 4.6 : 4.2;
    const ends = [1, -1].map((q): V3 => [
      over[0] + side[0] * wide * q,
      over[1] + 0.35,
      over[2] + side[2] * wide * q,
    ]);
    for (const e of ends) {
      const foot: V3 = [e[0] + (e[0] - over[0]) * 0.18, 0, e[2] + (e[2] - over[2]) * 0.18];
      if (clear(e[0], e[2], 99, 1.6) && clear(foot[0], foot[2], 99, 0) && leans(clear, foot, e))
        rod(t, foot, e, 0.24, n, 0.18);
    }
    rod(t, ends[0]!, ends[1]!, 0.18, n);
    rod(t, [over[0], over[1] + 0.35, over[2]], over, 0.14, n);
    if (p.p !== 'loop') return;
    // Halfway up on both sides, from behind.
    for (const u of [0.27, 0.73]) {
      const f = at(u);
      const back = flat([-f.up[0], 0, -f.up[2]]);
      const hold = from(f, 0, BEAM);
      const foot: V3 = [hold[0] + back[0] * 2.2, 0, hold[2] + back[2] * 2.2];
      const head: V3 = [hold[0] + back[0] * 1.3, hold[1], hold[2] + back[2] * 1.3];
      if (!clear(foot[0], foot[2], 99, 1.7) || !leans(clear, foot, head)) continue;
      rod(t, foot, head, 0.2, n, 0.16);
      rod(t, head, hold, 0.14, n);
    }
  });
}

/** Something made in the station's own place: x along the track, z to its right, y up from the ground. */
function stationed(
  track: Track,
): { a: Frame; b: Frame; put: (t: Tris, make: (t: Tris) => void) => void } | null {
  const k = track.plan.pieces.findIndex((p) => p.p === 'station');
  if (k < 0) return null;
  const a = frameAt(track, track.s[track.first[k]!]!);
  const b = frameAt(track, track.s[track.first[k + 1]! - 1]!);
  const [c, s] = [a.way[0], a.way[2]];
  const mid: V3 = [(a.at[0] + b.at[0]) / 2, 0, (a.at[2] + b.at[2]) / 2];
  return {
    a,
    b,
    put: (t, make) => {
      const own: Tris = [];
      make(own);
      for (let i = 0; i < own.length; i += 3)
        t.push(own[i]! * c - own[i + 2]! * s + mid[0], own[i + 1]!, own[i]! * s + own[i + 2]! * c + mid[2]);
    },
  };
}

/** The station: a platform to each side, a striped roof on posts, a star, and whoever goes next. */
function station(m: Maker, track: Track, people: boolean): void {
  const at = stationed(track);
  if (!at) return;
  const l = hypot(at.b.at[0] - at.a.at[0], at.b.at[2] - at.a.at[2]);
  const y = at.a.at[1] + 0.35;
  const x = l / 2 - 0.4;
  const part = (name: string, role: Role, make: (t: Tris) => void) =>
    m.part(name, role, (t) => at.put(t, make));
  const small = (name: string, role: Role, make: (t: Tris) => void) =>
    nearer(m, name, role, (t) => at.put(t, make));
  part('station', 'trim', (t) => {
    for (const s of [-1, 1]) box(t, -x, x, 0, y, s > 0 ? 1.0 : -3.6, s > 0 ? 3.6 : -1.0, ['y-']);
  });
  small('station_edge', 'sign', (t) => {
    for (const s of [-1, 1]) box(t, -x, x, y - 0.12, y + 0.05, s > 0 ? 0.9 : -1.15, s > 0 ? 1.15 : -0.9);
  });
  // Steps up at the end people come in by, and at the other end of the other side, where they go out.
  small('station_step', 'paving', (t) => {
    for (let i = 0; i < 4; i++) {
      const [p, q, h] = [x + i * 0.4, x + (i + 1) * 0.4, (y * (4 - i)) / 5];
      box(t, p, q, 0, h, -3.3, -1.4, ['y-']);
      box(t, -q, -p, 0, h, 1.4, 3.3, ['y-']);
    }
  });
  const roof = y + 3.3;
  part('station_post', 'door', (t) => {
    for (const s of [-1, 1])
      for (const q of [-0.92, 0, 0.92])
        box(t, q * x - 0.13, q * x + 0.13, y, roof, s * 3.2 - 0.13, s * 3.2 + 0.13, ['y-', 'y+']);
  });
  // The roof: a shallow tent in stripes across, open between its posts so that the train is seen.
  const wide = 4.4;
  const bands = 9;
  for (const k of [0, 1])
    part('station_roof', k ? 'trim' : 'awning', (t) => {
      for (let i = k; i < bands; i += 2) {
        const [p, q] = [-x - 0.6 + ((2 * x + 1.2) * i) / bands, -x - 0.6 + ((2 * x + 1.2) * (i + 1)) / bands];
        const line = (e: number): V3[] => [
          [e, roof - 0.3, -wide],
          [e, roof, -wide],
          [e, roof + 1.5, 0],
          [e, roof, wide],
          [e, roof - 0.3, wide],
          [e, roof + 1.15, 0],
        ];
        solid(t, [line(p), line(q)], [-1, 0, 0], [1, 0, 0]);
      }
    });
  for (const e of [-1, 1])
    small('station_star', 'sign', (t) => {
      const own: Tris = [];
      star(own, [0, 0, 0], 1.25, 0.16);
      for (let i = 0; i < own.length; i += 3)
        t.push(own[i + 2]! + e * (x + 0.75), own[i + 1]! + roof + 1.7, -own[i]!);
    });
  small('station_bulb', 'light', (t) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const [a, b, c] = [-x + (2 * x * i) / 8, roof - 0.42, s * wide];
        gem(t, [a, b, c], 0.16);
      }
  });
  if (!people) return;
  // Waiting in rows where the cars will stop.
  const [c, s] = [at.a.way[0], at.a.way[2]];
  const mid: V3 = [(at.a.at[0] + at.b.at[0]) / 2, 0, (at.a.at[2] + at.b.at[2]) / 2];
  const yaw = atan2(-c, -s);
  folk(
    m,
    Array.from({ length: 9 }, (_, i): Folk => {
      const [p, q] = [-x * 0.8 + ((i * 5) % 9) * (x * 0.19), -1.7 - (i % 3) * 0.75];
      return {
        at: [p * c - q * s + mid[0], y, p * s + q * c + mid[2]],
        yaw: yaw + Math.PI / 2 + (i % 2 ? 0.3 : -0.2),
        shirt: SHIRTS[(i * 2) % SHIRTS.length]!,
        hair: (['metal', 'sign', 'awning'] as const)[i % 3],
        stand: true,
        arms: i % 4 === 1 ? 'up' : 'down',
        k: i % 4 === 3 ? 0.75 : 0.95,
      };
    }),
  );
}

/** Every part of a coaster. */
export function coasterParts(track: Track, look: CoasterLook, off: readonly number[] = []): Maker {
  const m = new Maker(true);
  const { length: long, closed: round } = track;
  if (track.n < 4) return m;
  const wood = look.style === 'wood';
  const clear = clearOf(track, off);
  const near = framesOf(track, 0, long, 0.16, 3);
  const far = framesOf(track, 0, long, 0.36, 9);
  const sky = framesOf(track, 0, long, 0.6, 20);
  m.only(TRI_NEAR, () => {
    m.part('rail', 'sign', (t) => {
      for (const s of [-1, 1]) along(t, near, square(s * RAIL, 0, 0.15), round);
    });
    if (wood)
      m.part('beam', 'wood', (t) => {
        for (const s of [-1, 1]) along(t, near, square(s * RAIL, -0.24, 0.13, 0.12), round);
      });
    else m.part('beam', 'awning', (t) => along(t, near, square(0, BEAM, 0.22), round));
    // Ties: planks, or wedges from the beam up to both rails.
    m.part('tie', wood ? 'metal' : 'awning', (t) => {
      const apart = wood ? 1.6 : 2.3;
      const count = Math.round(long / apart);
      for (let i = 0; i < count; i++) {
        const f = frameAt(track, ((i + 0.5) * long) / count);
        const line: [number, number][] = wood
          ? square(0, -0.13, 0.95, 0.07)
          : [
              [-RAIL, -0.04],
              [-0.14, BEAM],
              [0.14, BEAM],
              [RAIL, -0.04],
            ];
        const [a, b] = [-1, 1].map((k) => line.map(([r, u]) => from(f, r, u, k * (wood ? 0.13 : 0.1)))) as [
          V3[],
          V3[],
        ];
        solid(t, [a, b], [-f.way[0], -f.way[1], -f.way[2]], f.way);
      }
    });
  });
  m.only(
    TRI_FAR,
    () => {
      m.part('rail', 'sign', (t) => along(t, far, square(0, -0.02, 0.74, 0.12), round));
      m.part('beam', wood ? 'metal' : 'awning', (t) =>
        along(t, far, wood ? square(0, -0.3, 0.8, 0.14) : square(0, -0.5, 0.2, 0.22), round),
      );
    },
    true,
  );
  m.only(
    TRI_SKY,
    () =>
      m.part('rail', 'sign', (t) =>
        along(
          t,
          sky,
          [
            [-0.95, 0.1],
            [0, -0.8],
            [0.95, 0.1],
          ],
          round,
        ),
      ),
    true,
  );
  // Legs.
  const legs = wood ? 'metal' : 'trim';
  m.only(TRI_NEAR, () =>
    m.part('leg', legs, (t) => {
      if (wood) woodLegs(t, track, clear, false);
      else steelLegs(t, track, clear, 6);
      hoops(t, track, clear, 5);
    }),
  );
  m.only(
    TRI_FAR,
    () =>
      m.part('leg', legs, (t) => {
        if (wood) woodLegs(t, track, clear, true);
        else steelLegs(t, track, clear, 3, 1.15);
        hoops(t, track, clear, 3);
      }),
    true,
  );
  m.only(TRI_SKY, () =>
    m.part('leg', legs, (t) => {
      for (const f of legsOf(track, 22, clear)) {
        const h = f.at[1] - 0.5;
        if (h > 3) rod(t, [f.at[0], 0, f.at[2]], [f.at[0], h, f.at[2]], 0.4, 3);
      }
    }),
  );
  // Each piece's own fittings: the chain that pulls, the fins that brake.
  track.plan.pieces.forEach((p, k) => {
    const [a, b] = [track.s[track.first[k]!]!, track.s[track.first[k + 1]! - 1]!];
    if (p.p === 'lift')
      nearer(m, 'chain', 'metal', (t) =>
        along(t, framesOf(track, a, b, 0.2, 6), square(0, -0.03, 0.13, 0.05), false),
      );
    if (p.p === 'lift')
      // A gangway beside it, with a rail for whoever walks down.
      nearer(m, 'gangway', 'door', (t) => {
        const way = framesOf(track, a, b, 0.2, 5);
        along(t, way, square(1.45, -0.16, 0.36, 0.05), false);
        for (const f of way) rod(t, from(f, 1.78, -0.16), from(f, 1.78, 0.8), 0.05, 3);
        along(t, way, square(1.78, 0.8, 0.05), false);
      });
    if (p.p === 'brakes')
      nearer(m, 'fin', 'metal', (t) => {
        for (let s = a + 0.8; s < b - 0.4; s += 1.2) {
          const f = frameAt(track, s);
          const [q, r] = [-0.35, 0.35].map((l) =>
            square(0, 0.04, 0.16, 0.14).map(([x, y]) => from(f, x, y, l)),
          ) as [V3[], V3[]];
          solid(t, [q, r], [-f.way[0], -f.way[1], -f.way[2]], f.way);
        }
      });
  });
  // Lamps all along, on both sides.
  const lamps = Math.round(long / 3.8);
  const lamp = (make: (t: Tris, at: V3) => void, each: number) => (t: Tris) => {
    for (let i = 0; i < lamps; i += each)
      for (const side of [-0.95, 0.95])
        make(t, from(frameAt(track, ((i + 0.5) * long) / lamps), side, -0.12));
  };
  m.only(
    TRI_NEAR,
    () =>
      m.part(
        'bulb',
        'light',
        lamp((t, at) => gem(t, at, 0.26), 1),
      ),
    true,
  );
  m.only(
    TRI_FAR,
    () =>
      m.part(
        'bulb',
        'light',
        lamp((t, at) => shard(t, at, 0.36), 1),
      ),
    true,
  );
  // … and on the skyline a few big ones, one side and then the other: a phone draws a coaster so from 300 m, by night too.
  m.only(
    TRI_SKY,
    () =>
      m.part('bulb', 'light', (t) => {
        for (let i = 0; i < lamps; i += 4)
          shard(t, from(frameAt(track, ((i + 0.5) * long) / lamps), i % 8 ? 0.8 : -0.8, 0.1), 0.6);
      }),
    true,
  );
  station(m, track, look.people !== false);
  return m;
}

/** A coaster as the game draws a building: its near, far and skyline versions in one, on a site of `w` by `d` metres. */
export function coasterModel(
  id: string,
  track: Track,
  look: CoasterLook,
  site: { w: number; d: number },
  /** What stands under it, where it has no legs: four numbers each, x0, z0, x1, z1, in its own metres. */
  off: readonly number[] = [],
): BakedModel {
  const r: Recipe = {
    v: 1,
    id,
    name: id,
    w: site.w,
    d: site.d,
    paint: { ...FAIR, ...look.paint },
    pieces: [],
  };
  const file = kitFile(r, finish(coasterParts(track, look, off)));
  const report: BakeReport = {
    id,
    target: { kind: 'civic', def: id, design: 1 },
    footprint: { w: r.w, d: r.d },
    war: false,
    triangles: file.parts.reduce(
      (s, p) => (p.on === undefined || p.on & TRI_NEAR ? s + p.tris.length / 9 : s),
      0,
    ),
  };
  return bakeModel(file, report, { plain: true });
}

/** Where the train is at its best for a picture: the fastest second, or the one with most of its riders off their seats. */
export function bestSpot(track: Track, ride: Ride): number {
  let [best, at] = [-1e9, 0];
  for (let i = 0; i < track.n; i++) {
    const v = ride.speed[i]!;
    // Fast, high up, on the way down, and not yet at the foot of it.
    const worth = v * 0.35 + track.at[i * 3 + 1]! * 0.5 - track.way[i * 3 + 1]! * 9;
    if (v > 6 && worth > best) [best, at] = [worth, i];
  }
  return track.s[at]!;
}

import { describe, expect, it } from 'vitest';
import {
  along,
  checkTrack,
  layTrack,
  passes,
  placeAt,
  reachOf,
  rideTrack,
  sayProblem,
  spotAt,
  thrillOf,
  thrillWord,
  TRACK,
  TRAIN,
  type PieceKind,
  type ProblemKind,
  type Track,
  type TrackPiece,
  type TrackPlan,
  type TrackSite,
} from '../../src/sim/park/track';

/** A coaster's track in pieces (src/sim/park/track.ts): its line, its train, what is wrong with it, how good it is. */

const plan = (pieces: TrackPiece[], at: Partial<TrackPlan> = {}): TrackPlan => ({
  x: 0,
  y: 1.2,
  z: 0,
  turn: 90,
  pieces,
  ...at,
});
const at = (t: Track, i: number) => [t.at[i * 3]!, t.at[i * 3 + 1]!, t.at[i * 3 + 2]!] as const;
const vec = (a: Float64Array, i: number) => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!] as const;
const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/** One of each kind, as the ring makes them and as wide and as tight as they come. */
const EACH: Record<PieceKind, TrackPiece[]> = {
  station: [{ p: 'station', l: 16 }],
  lift: [
    { p: 'lift', l: 30, up: 22 },
    { p: 'lift', l: 8, up: 3 },
  ],
  straight: [
    { p: 'straight', l: 12 },
    { p: 'straight', l: 0.3 },
    { p: 'straight', l: 20, up: -18 },
    { p: 'straight', l: 9, up: 2 },
  ],
  curve: [
    { p: 'curve', r: 12, turn: 90 },
    { p: 'curve', r: 7, turn: -170, up: 3 },
  ],
  banked: [
    { p: 'banked', r: 12, turn: -90 },
    { p: 'banked', r: 7, turn: 180, up: -4, lean: 60 },
  ],
  hill: [
    { p: 'hill', l: 36, h: 9 },
    { p: 'hill', l: 10.5, h: 3 },
  ],
  loop: [
    { p: 'loop', r: 6 },
    { p: 'loop', r: 9, side: -1 },
  ],
  corkscrew: [
    { p: 'corkscrew', l: 24, r: 2.8 },
    { p: 'corkscrew', l: 20, r: 2.8, side: -1 },
  ],
  brakes: [{ p: 'brakes', l: 10 }],
};
const KINDS = Object.keys(EACH) as PieceKind[];

/** An oval that runs: up, round, down, over a hill, round again and through the brakes. */
const oval = (
  o: { lift?: number; hill?: number; more?: TrackPiece[]; back?: TrackPiece[] } = {},
): TrackPlan => {
  const [lift, hill] = [o.lift ?? 18, o.hill ?? 9];
  const front: TrackPiece[] = [
    { p: 'station', l: 16 },
    { p: 'lift', l: 34, up: lift },
  ];
  const back: TrackPiece[] = [
    { p: 'straight', l: 24, up: 0.4 - lift },
    ...(o.more ?? []),
    { p: 'hill', l: 32, h: hill },
  ];
  const long = (l: TrackPiece[]) => l.reduce((s, p) => s + reachOf(p), 0);
  const home: TrackPiece[] = o.back ?? [{ p: 'brakes', l: 24 }];
  // Whatever is on one side, the other is made as long; and the last bend makes up for a loop's step aside.
  const [a, b] = [long(front) + long(home), long(back)];
  const aside = (o.more ?? []).filter((p) => p.p === 'loop').length * TRACK.aside;
  return plan([
    ...front,
    { p: 'curve', r: 14, turn: 180 },
    ...back,
    { p: 'straight', l: Math.max(0.02, a - b) },
    { p: 'banked', r: 14 - aside / 2, turn: 180, up: -0.4 },
    { p: 'straight', l: Math.max(0.02, b - a) },
    ...home,
  ]);
};
const kindsOf = (p: TrackPlan, site?: TrackSite): ProblemKind[] => {
  const t = layTrack(p);
  return checkTrack(t, rideTrack(t), site).map((q) => q.kind);
};

describe('the line', () => {
  it.each(KINDS)('a %s begins and ends level, is smooth, and goes the way it says', (kind) => {
    for (const piece of EACH[kind]) {
      // Between two bits of level track, so that both its joins are looked at too.
      const t = layTrack(plan([{ p: 'straight', l: 6 }, piece, { p: 'straight', l: 6 }], { turn: 37 }));
      let sharpest = 0;
      for (let i = 0; i < t.n; i++) {
        const [w, u] = [vec(t.way, i), vec(t.up, i)];
        expect(Math.hypot(...w)).toBeCloseTo(1, 9);
        expect(Math.hypot(...u)).toBeCloseTo(1, 9);
        expect(dot(w, u)).toBeCloseTo(0, 9);
        if (!i) continue;
        const d = dist(at(t, i), at(t, i - 1));
        expect(d).toBeLessThan(TRACK.step * 1.35);
        // The chord between two points runs halfway between their ways.
        const chord = [0, 1, 2].map((c) => (at(t, i)[c]! - at(t, i - 1)[c]!) / d);
        const mid = [0, 1, 2].map((c) => (w[c]! + vec(t.way, i - 1)[c]!) / 2);
        expect(dot(chord, mid)).toBeGreaterThan(0.985);
        const bend = Math.acos(Math.min(1, dot(w, vec(t.way, i - 1)))) / d;
        sharpest = Math.max(sharpest, bend);
        // Whoever is upside down got there bit by bit.
        expect(dot(u, vec(t.up, i - 1))).toBeGreaterThan(0.93);
      }
      // No bend anywhere tighter than a two-metre circle.
      expect(sharpest).toBeLessThan(1 / 2);
      const [a, b] = [t.first[1]! - 1, t.first[2]! - 1];
      for (const i of [a, b]) {
        expect(vec(t.way, i)[1]).toBeCloseTo(0, 6);
        if (kind !== 'banked') expect(vec(t.up, i)[1]).toBeCloseTo(1, 6);
      }
      // As high as it says, and as far.
      expect(at(t, b)[1] - at(t, a)[1]).toBeCloseTo(piece.up ?? 0, 6);
      if (kind !== 'curve' && kind !== 'banked') {
        const over = Math.hypot(at(t, b)[0] - at(t, a)[0], at(t, b)[2] - at(t, a)[2]);
        const aside = kind === 'loop' ? TRACK.aside : 0;
        expect(over).toBeCloseTo(Math.hypot(reachOf(piece), aside), 6);
      }
    }
  });

  it('heads to the road at 0, and to the right for more', () => {
    const go = (turn: number) => layTrack(plan([{ p: 'straight', l: 10 }], { turn })).end;
    expect(go(0)).toMatchObject({ x: 0, z: -10 });
    expect(go(90).x).toBeCloseTo(10, 9);
    expect(go(180).z).toBeCloseTo(10, 9);
    const bend = layTrack(plan([{ p: 'curve', r: 10, turn: 90 }], { turn: 0 })).end;
    expect(bend.x).toBeCloseTo(10, 9);
    expect(bend.z).toBeCloseTo(-10, 9);
    expect(bend.turn).toBeCloseTo(90, 9);
  });

  it('a loop stands on its head at the top, two radii up, and comes out beside where it went in', () => {
    for (const side of [1, -1] as const) {
      const t = layTrack(plan([{ p: 'loop', r: 7, side }], { turn: 0 }));
      const top = Array.from({ length: t.n }, (_, i) => i).reduce((a, b) =>
        at(t, b)[1] > at(t, a)[1] ? b : a,
      );
      expect(at(t, top)[1]).toBeCloseTo(1.2 + 14, 1);
      expect(vec(t.up, top)[1]).toBeLessThan(-0.99);
      expect(t.end.x).toBeCloseTo(side * TRACK.aside, 9);
      expect(vec(t.up, t.n - 1)[1]).toBeCloseTo(1, 9);
      // It doesn't touch itself on the way.
      expect(passes(t, TRACK.body.r * 2)).toEqual([]);
    }
  });

  it('a corkscrew rolls right over and goes on straight ahead', () => {
    for (const side of [1, -1] as const) {
      const t = layTrack(plan([{ p: 'corkscrew', l: 24, r: 2.8, side }], { turn: 0 }));
      const ups = Array.from({ length: t.n }, (_, i) => vec(t.up, i)[1]);
      expect(Math.min(...ups)).toBeLessThan(-0.99);
      expect(t.end.x).toBeCloseTo(0, 9);
      expect(t.end.z).toBeCloseTo(-24, 9);
      // Over to the side it says first.
      const quarter = Math.round(t.n / 4);
      expect(Math.sign(at(t, quarter)[0])).toBe(side);
    }
  });

  it('a banked bend leans inwards, and has begun to before it gets there', () => {
    for (const turn of [90, -90]) {
      const t = layTrack(
        plan(
          [
            { p: 'straight', l: 12 },
            { p: 'banked', r: 12, turn, lean: 50 },
            { p: 'straight', l: 12 },
          ],
          { turn: 0 },
        ),
      );
      const inwards = (i: number) => {
        const [w, u] = [vec(t.way, i), vec(t.up, i)];
        // The middle of the bend is to the right of the way it goes for a bend to the right.
        return (u[0] * -w[2] + u[2] * w[0]) * Math.sign(turn);
      };
      const mid = Math.round((t.first[1]! + t.first[2]!) / 2);
      expect(inwards(mid)).toBeCloseTo(Math.sin((50 * Math.PI) / 180), 2);
      expect(inwards(t.first[1]! - 3)).toBeGreaterThan(0.1);
      expect(inwards(2)).toBeCloseTo(0, 9);
    }
  });

  it('closes when its end comes near enough to its start, to the last hair', () => {
    const t = layTrack(oval());
    expect(t.closed).toBe(true);
    expect(dist(at(t, 0), at(t, t.n - 1))).toBeLessThan(1e-9);
    // One that is a hand short is eased shut, one that is a bus short is not.
    const short = (by: number): Track => {
      const p = oval();
      return layTrack({ ...p, pieces: p.pieces.map((q) => (q.p === 'lift' ? { ...q, l: q.l! - by } : q)) });
    };
    expect(short(0.5)).toMatchObject({ closed: true });
    expect(dist(at(short(0.5), 0), at(short(0.5), short(0.5).n - 1))).toBeLessThan(1e-9);
    expect(short(9).closed).toBe(false);
    // (Its two sides are two centimetres out as they are.)
    expect(short(9).gap.away).toBeCloseTo(9, 1);
  });

  it('takes whatever it is given and makes a line of it', () => {
    const odd = [
      { p: 'straight', l: Number.NaN, up: Number.POSITIVE_INFINITY },
      { p: 'curve', r: -5, turn: 1e3 },
      { p: 'loop', r: 0 },
      { p: 'hill', l: 1, h: 30 },
      { p: 'straight', l: 1, up: 30 },
      { p: 'corkscrew', l: -3 },
    ] as TrackPiece[];
    const t = layTrack(plan(odd));
    for (const v of [...t.at, ...t.way, ...t.up, ...t.s]) expect(Number.isFinite(v)).toBe(true);
    expect(rideTrack(t).seconds).toBeGreaterThanOrEqual(0);
    expect(layTrack(plan([])).n).toBe(0);
    expect(checkTrack(layTrack(plan([]))).map((p) => p.kind)).toContain('station');
    expect(layTrack(plan(Array.from({ length: 200 }, () => ({ p: 'straight', l: 1 })))).first.length).toBe(
      TRACK.pieces + 1,
    );
  });

  it('finds any place along it, going round for ever', () => {
    const t = layTrack(oval());
    expect(along(t, t.length + 3)).toBeCloseTo(3, 9);
    expect(along(t, -3)).toBeCloseTo(t.length - 3, 9);
    for (const s of [0, 1.234, 40, 77.7, t.length - 0.01]) {
      const i = t.s.findIndex((v) => v > s);
      expect(dist(spotAt(t, s).at, at(t, Math.max(0, i)))).toBeLessThan(TRACK.step * 1.4);
      expect(spotAt(t, s).at).toEqual(spotAt(t, s + 0).at);
    }
    // Where a track isn't a circuit, its ends are its ends.
    const loose = layTrack(plan([{ p: 'straight', l: 10 }]));
    expect(spotAt(loose, 99).at).toEqual(spotAt(loose, 10).at);
  });
});

describe('the train', () => {
  it('gives back at the bottom what the chain put in at the top, less a little for the rolling', () => {
    const t = layTrack(oval({ lift: 20 }));
    const ride = rideTrack(t);
    expect(ride.stops).toBeNull();
    // A fall of nearly twenty metres is about twenty metres a second, and never more than that.
    expect(ride.top).toBeGreaterThan(Math.sqrt(2 * TRAIN.g * 20) * 0.85);
    expect(ride.top).toBeLessThan(Math.sqrt(2 * TRAIN.g * 20 + TRAIN.chain ** 2));
  });

  it('never gains by itself: only the chain and the little wheels push', () => {
    const p = oval({ lift: 20 });
    const t = layTrack(p);
    const ride = rideTrack(t);
    let energy = 0;
    for (let i = ride.from; i < t.n; i++) {
      const kind = p.pieces[t.piece[i]!]!.p;
      const e = ride.speed[i]! ** 2 / 2 + TRAIN.g * at(t, i)[1];
      // (The height that counts is the whole train's: from the drop on, look at each piece's end, where it is level.)
      if (i === t.first[t.piece[i]! + 1]! - 1) {
        if (!['station', 'lift', 'brakes', 'curve'].includes(kind))
          expect(e).toBeLessThan(energy + TRAIN.g * 0.6);
        energy = e;
      }
    }
  });

  it('stops on a hill that is too high for it, and says by how much', () => {
    const p = oval({ lift: 12, hill: 16 });
    const t = layTrack(p);
    const ride = rideTrack(t);
    expect(p.pieces[t.piece[ride.stops!.at]!]!.p).toBe('hill');
    expect(ride.stops!.high).toBeGreaterThan(2);
    // Lower by as much as it says, it goes over.
    const by = checkTrack(t, ride).find((q) => q.kind === 'slow')!.by;
    const mended = rideTrack(layTrack(oval({ lift: 12, hill: 16 - by })));
    expect(mended.stops).toBeNull();
  });

  it('creeps along the top to its first drop however far that is, on wheels that push', () => {
    const p = plan([
      { p: 'station', l: 16 },
      { p: 'straight', l: 40 },
      { p: 'lift', l: 20, up: 12 },
      { p: 'straight', l: 80 },
      { p: 'straight', l: 16, up: -11 },
      { p: 'straight', l: 20 },
    ]);
    const ride = rideTrack(layTrack(p));
    expect(ride.stops).toBeNull();
    expect(ride.top).toBeGreaterThan(12);
  });

  it('is slowed by brakes, and comes home gently after them', () => {
    const wild = rideTrack(layTrack(oval({ back: [] })));
    const tame = rideTrack(layTrack(oval()));
    expect(wild.home).toBeGreaterThan(TRAIN.home);
    expect(tame.home).toBeLessThanOrEqual(TRAIN.home);
  });

  it('presses its riders down at the foot of a drop and lifts them over a hill', () => {
    const p = oval({ lift: 20, hill: 12 });
    const t = layTrack(p);
    const ride = rideTrack(t);
    const over = (k: number, pick: (...v: number[]) => number) =>
      pick(...Array.from(ride.down.slice(t.first[k]!, t.first[k + 1]!)));
    expect(over(0, Math.max)).toBeLessThan(1.3);
    expect(over(3, Math.max)).toBeGreaterThan(2);
    expect(over(4, Math.min)).toBeLessThan(0.3);
    // In a loop everybody stays in their seat.
    const loop = layTrack(oval({ lift: 24, more: [{ p: 'loop', r: 7 }] }));
    const r = rideTrack(loop);
    const top = Array.from({ length: loop.n }, (_, i) => i).reduce((a, b) =>
      vec(loop.up, b)[1] < vec(loop.up, a)[1] ? b : a,
    );
    expect(r.down[top]).toBeGreaterThan(0);
  });

  it('is where it should be at any second, round after round', () => {
    const t = layTrack(oval());
    const ride = rideTrack(t);
    const from = t.s[ride.from]!;
    expect(placeAt(t, ride, 0)).toBeCloseTo(from, 9);
    expect(placeAt(t, ride, ride.seconds)).toBeCloseTo(from, 6);
    expect(placeAt(t, ride, ride.seconds * 3 + 5)).toBeCloseTo(placeAt(t, ride, 5), 6);
    let last = 0;
    for (let k = 1; k <= 200; k++) {
      const s = placeAt(t, ride, (ride.seconds * k) / 200 - 1e-6);
      const gone = (s - from + t.length) % t.length;
      expect(gone).toBeGreaterThan(last);
      expect(gone - last).toBeLessThan((ride.seconds / 200) * ride.top * 1.05);
      last = gone;
    }
    for (const i of [ride.from + 5, t.n - 2, 7])
      expect(placeAt(t, ride, ride.time[i]!)).toBeCloseTo(t.s[i]!, 6);
  });
});

describe('what keeps it from opening', () => {
  it('nothing, when it is right', () => {
    expect(kindsOf(oval())).toEqual([]);
  });

  it('no station, no chain, no way home', () => {
    expect(kindsOf(plan([{ p: 'straight', l: 10 }]))).toEqual(
      expect.arrayContaining(['station', 'lift', 'open']),
    );
    const p = oval();
    const open = layTrack({ ...p, pieces: p.pieces.slice(0, -1) });
    const q = checkTrack(open).find((x) => x.kind === 'open')!;
    expect(q.by).toBe(24);
    expect(sayProblem(q)).toContain('24 m to go');
  });

  it('into the ground, through a hill, or outside the park', () => {
    const low = layTrack(plan([{ p: 'straight', l: 20, up: -3 }]));
    const q = checkTrack(low).find((x) => x.kind === 'low')!;
    expect(q.by).toBeGreaterThanOrEqual(3);
    // A bump in the ground where the back run goes by.
    const mound = (x: number, z: number) => Math.max(0, 7 - Math.hypot(x - 20, z - 28) * 0.7);
    const hill = checkTrack(layTrack(oval()), undefined, { ground: mound }).filter((x) => x.kind === 'hill');
    expect(hill.length).toBeGreaterThan(0);
    // As much higher as it says is high enough.
    const by = Math.max(...hill.map((h) => h.by));
    expect(kindsOf({ ...oval(), y: 1.2 + by }, { ground: mound })).toEqual([]);
    expect(kindsOf(oval(), { inside: (x) => x < 30 })).toContain('outside');
    expect(kindsOf(oval(), { inside: () => true })).toEqual([]);
  });

  it('through the carousel, but not over it or beside it', () => {
    const t = oval();
    const box = (top: number, z0: number) => [{ x0: 10, x1: 24, z0, z1: z0 + 14, top, name: 'carousel' }];
    const hit = checkTrack(layTrack(t), undefined, { things: box(8, 20) }).find((x) => x.kind === 'thing')!;
    expect(sayProblem(hit)).toBe('The carousel is in the way here. Go round it, or over it.');
    // It stands inside the ring with room to spare.
    expect(kindsOf(t, { things: [{ x0: 10, x1: 24, z0: 8, z1: 20, top: 8, name: 'carousel' }] })).toEqual([]);
    // Under the lift there is room for a bench.
    expect(kindsOf(t, { things: [{ x0: 40, x1: 44, z0: -2, z1: 2, top: 1.2, name: 'bench' }] })).toEqual([]);
  });

  it('through itself, unless there is room above', () => {
    // It crosses its own way out at right angles, as high over it as it is told to be.
    const cross = (up: number) =>
      plan([
        { p: 'straight', l: 50 },
        { p: 'curve', r: 12, turn: 270, up },
        { p: 'straight', l: 30 },
      ]);
    const bumps = (up: number) => checkTrack(layTrack(cross(up))).filter((q) => q.kind === 'self');
    expect(bumps(1)).toHaveLength(1);
    expect(bumps(1)[0]!.by).toBe(2);
    expect(bumps(4)).toEqual([]);
    expect(passes(layTrack(cross(4)), 5.6)).toHaveLength(1);
  });

  it('too slow, too fast, too tall and too long', () => {
    expect(kindsOf(oval({ lift: 12, hill: 16 }))).toContain('slow');
    const fast = checkTrack(layTrack(oval({ back: [] }))).find((x) => x.kind === 'fast')!;
    expect(sayProblem(fast)).toMatch(/^It comes home at \d+ km\/h! Put brakes before the station\.$/);
    expect(kindsOf(plan([{ p: 'lift', l: 60, up: 45 }]))).toContain('tall');
    expect(kindsOf(plan(Array.from({ length: 60 }, () => ({ p: 'straight', l: 20 }))))).toContain('long');
  });

  it('says every one of them in a line a player can read and do something about', () => {
    const kinds: ProblemKind[] = [
      'station', 'lift', 'open', 'low', 'hill', 'self', 'thing', 'outside', 'slow', 'fast', 'tall', 'long',
    ]; // prettier-ignore
    const said = kinds.map((kind) => sayProblem({ kind, piece: 0, at: 0, by: 3, thing: 'teacups' }));
    expect(new Set(said).size).toBe(kinds.length);
    for (const s of said) {
      expect(s.length).toBeLessThanOrEqual(92);
      expect(s).toMatch(/[.!]$/);
      expect(s).not.toMatch(/undefined|NaN|null|error|invalid|fail/i);
    }
    // One wrong hill is one thing to mend, not a hundred.
    const p = oval({ hill: 9 });
    const deep = kindsOf({ ...p, y: 0.2 });
    expect(deep.filter((k) => k === 'low').length).toBeLessThanOrEqual(p.pieces.length);
  });
});

describe('how good it is', () => {
  const score = (p: TrackPlan) => {
    const t = layTrack(p);
    return thrillOf(t, rideTrack(t));
  };
  it('a bigger drop, a hill to fly over, a loop: each is worth more', () => {
    const plain = score(oval({ lift: 12, hill: 5 }));
    expect(score(oval({ lift: 20, hill: 5 })).score).toBeGreaterThan(plain.score);
    expect(score(oval({ lift: 20, hill: 12 })).parts.air).toBeGreaterThan(
      score(oval({ lift: 20, hill: 3 })).parts.air,
    );
    const loop = score(oval({ lift: 24, more: [{ p: 'loop', r: 7 }] }));
    expect(loop.facts.over).toBe(1);
    expect(loop.score).toBeGreaterThan(score(oval({ lift: 24 })).score);
    expect(loop.wobble).toBeGreaterThan(plain.wobble);
  });

  it('a near miss counts once, and only for a train that goes by fast', () => {
    const near = (fast: boolean) =>
      plan([
        { p: 'station', l: 10 },
        { p: 'lift', l: 24, up: 16 },
        { p: 'straight', l: 18, up: fast ? -12 : -0.4 },
        { p: 'straight', l: 20 },
        { p: 'curve', r: 12, turn: 270 },
        { p: 'straight', l: 12, up: fast ? -4 : -0.4 },
        { p: 'straight', l: 30 },
      ]);
    // (It crosses over its own way out, four metres up.)
    expect(score(near(true)).facts.close).toBe(1);
    expect(score(near(false)).facts.close).toBe(0);
  });

  it('one that never comes home is worth nothing', () => {
    expect(score(oval({ lift: 12, hill: 16 })).score).toBe(0);
    expect(score(plan([{ p: 'lift', l: 30, up: 20 }])).score).toBe(0);
  });

  it('a flat bend taken fast wobbles, a banked one does not', () => {
    const bend = (p: 'curve' | 'banked') =>
      score(
        plan([
          { p: 'lift', l: 24, up: 16 },
          { p: 'straight', l: 18, up: -16 },
          { p, r: 12, turn: 180, lean: 62 },
        ]),
      ).wobble;
    expect(bend('curve')).toBeGreaterThan(bend('banked') + 2);
  });

  it('has a word for every score', () => {
    expect([0, 2.9, 3, 5.4, 5.5, 7.4, 7.5, 10].map(thrillWord)).toEqual([
      'gentle', 'gentle', 'fun', 'fun', 'exciting', 'exciting', 'wild', 'wild',
    ]); // prettier-ignore
  });
});

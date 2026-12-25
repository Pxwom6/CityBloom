import { describe, expect, it } from 'vitest';
import { READY_COASTERS } from '../../src/data/park';
import {
  cornersOf,
  layRing,
  readRing,
  readyRing,
  RING,
  ringFromLine,
  sayRing,
  TRICKS,
  withTrick,
  type Ring,
} from '../../src/sim/park/ring';
import { thrillWord } from '../../src/sim/park/track';
import { drawn, runParkSection } from './parkSection';

/** A coaster as a ring of corners (src/sim/park/ring.ts): it always closes, whoever made it and whatever they did. */

/** The same rolls every time. */
function dice(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const wide = (ring: Ring) => JSON.stringify(ring).length;

describe('the three ready-made coasters', () => {
  it.each(READY_COASTERS.map((r) => [r.id, r] as const))(
    '%s can open as it is, inside the room it says',
    (_, r) => {
      const c = readyRing(r.ring);
      expect(c.problems).toEqual([]);
      expect(c.wrong).toEqual([]);
      expect(c.say).toBeNull();
      expect(c.track.closed).toBe(true);
      for (let i = 0; i < c.track.n; i++) {
        expect(Math.abs(c.track.at[i * 3]!)).toBeLessThan(r.w / 2 - 1.3);
        expect(Math.abs(c.track.at[i * 3 + 2]!)).toBeLessThan(r.d / 2 - 1.3);
      }
      // It is written down as it would be kept: a few hundred bytes that come back the same.
      expect(readRing(JSON.parse(JSON.stringify(r.ring)))).toEqual(r.ring);
      expect(wide(r.ring)).toBeLessThan(900);
    },
  );

  it('are gentle, exciting and wild, and nobody goes home green from any of them', () => {
    const all = READY_COASTERS.map((r) => readyRing(r.ring).thrill);
    expect(all.map((t) => thrillWord(t.score))).toEqual(['gentle', 'exciting', 'wild']);
    for (const t of all) expect(t.wobble).toBeLessThan(4);
    expect(all[2]!.facts.over).toBe(2);
  });
});

describe('a ring', () => {
  it('always closes when there is room for what is on it, however it was made', () => {
    const roll = dice(11);
    let [laid, tight] = [0, 0];
    for (let i = 0; i < 1500; i++) {
      const n = 3 + Math.floor(roll() * 9);
      const corners = Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2 + roll() * 0.5;
        const r = 30 + roll() * 50;
        return {
          x: Math.cos(a) * r * 1.4,
          z: Math.sin(a) * r,
          r: 6 + roll() * 20,
          ...(roll() < 0.1 ? { to: 1.2 + roll() * 8 } : {}),
        };
      });
      const some = [
        () => ({ t: 'hill', h: 2 + roll() * 10 }),
        () => ({ t: 'loop', r: 4 + roll() * 5, side: roll() < 0.5 ? -1 : 1 }),
        () => ({ t: 'corkscrew', side: roll() < 0.5 ? -1 : 1 }),
        () => ({ t: 'drop', to: 1.2 + roll() * 9 }),
        () => ({ t: 'lift', to: 5 + roll() * 20 }),
      ];
      const st = Math.floor(roll() * n);
      const runs = corners.map((_, k) => {
        const l: unknown[] = Array.from({ length: Math.floor(roll() * 2.6) }, () =>
          some[Math.floor(roll() * 5)]!(),
        );
        if (k === st) l.splice(Math.floor(roll() * (l.length + 1)), 0, { t: 'station' });
        return l;
      });
      const ring = readRing({ corners, runs })!;
      const c = readyRing(ring);
      expect(c.track.at.every(Number.isFinite)).toBe(true);
      if (c.problems.length) {
        tight++;
        expect(c.say).toBe(sayRing(c.problems[0]!));
        continue;
      }
      laid++;
      expect(c.track.closed, JSON.stringify(ring)).toBe(true);
      expect(c.track.gap.away).toBeLessThan(0.2);
      // Every piece knows which corner or run it is of, so that a tap on it means something.
      expect(c.of).toHaveLength(c.plan.pieces.length);
    }
    expect(laid).toBeGreaterThan(300);
    expect(tight).toBeGreaterThan(300);
  });

  it('stays shut while a corner is dragged about', () => {
    const { ring } = READY_COASTERS[1]!;
    for (let i = -8; i <= 8; i++) {
      const moved: Ring = {
        ...ring,
        corners: ring.corners.map((c, k) => (k === 2 ? { ...c, x: c.x + i, z: c.z + i / 2 } : c)),
      };
      const c = readyRing(moved);
      if (!c.problems.length) expect(c.track.closed).toBe(true);
    }
  });

  it('has its station where its run is, and its train sets out along it', () => {
    const { ring } = READY_COASTERS[0]!;
    const { plan } = layRing(ring);
    expect(plan.pieces[0]!.p).toBe('station');
    expect(plan.turn).toBeCloseTo(90, 6);
    expect(plan.z).toBeCloseTo(-16, 1);
  });

  it('comes down to the station by itself when nobody said so', () => {
    const ring: Ring = {
      corners: [
        { x: -50, z: -20 },
        { x: 50, z: -20 },
        { x: 50, z: 20 },
        { x: -50, z: 20 },
      ],
      runs: [[{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 12 }], [], [], []],
    };
    const c = readyRing(ring);
    expect(c.track.closed).toBe(true);
    const down = c.plan.pieces.filter((p) => p.p === 'straight' && (p.up ?? 0) < 0);
    expect(down).toHaveLength(1);
    // Before the brakes, or it would come home in a hurry.
    expect(c.plan.pieces.indexOf(down[0]!)).toBeLessThan(c.plan.pieces.findIndex((p) => p.p === 'brakes'));
  });

  it('says what doesn’t fit, and where', () => {
    const ring: Ring = {
      corners: [
        { x: -25, z: -15 },
        { x: 25, z: -15 },
        { x: 25, z: 15 },
        { x: -25, z: 15 },
      ],
      runs: [[{ t: 'station' }, { t: 'lift', to: 30 }], [], [], []],
    };
    const { problems } = layRing(ring);
    expect(problems[0]).toMatchObject({ kind: 'room', run: 0 });
    expect(sayRing(problems[0]!)).toMatch(
      /^There isn’t room for all this here: \d+ m more, or one thing less\.$/,
    );
    const sharp = layRing({
      corners: [
        { x: 0, z: 0 },
        { x: 80, z: 1 },
        { x: 0, z: 6 },
      ],
      runs: [[{ t: 'station' }], [], []],
    });
    expect(sharp.problems.some((p) => p.kind === 'sharp')).toBe(true);
  });
});

describe('a ring from anybody', () => {
  const good = READY_COASTERS[2]!.ring;
  it('comes back with every number in range, one station and no more than there may be', () => {
    const wildly = {
      corners: good.corners.map((c) => ({ ...c, x: c.x * 1e6, r: -4, to: 900, name: '<b>hello</b>' })),
      runs: good.corners.map(() =>
        Array.from({ length: 50 }, (_, i) => ({
          t: ['station', 'hill', 'loop', 'lift', 'drop', 'boom'][i % 6],
          h: 1e9,
          r: 'x',
          to: null,
          side: 7,
        })),
      ),
    };
    const ring = readRing(wildly)!;
    expect(
      ring.corners.every((c) => Math.abs(c.x) <= RING.far && c.r! >= RING.bend[0] && c.to! <= RING.tops[1]),
    ).toBe(true);
    expect(ring.runs.every((r) => r.length <= RING.things[0])).toBe(true);
    const all = ring.runs.flat();
    expect(all.length).toBeLessThanOrEqual(RING.things[1]);
    expect(all.filter((t) => t.t === 'station')).toHaveLength(1);
    expect(JSON.stringify(ring)).not.toMatch(/hello|boom|"side":7/);
    // Read again, it is the same: a save doesn't creep.
    expect(readRing(ring)).toEqual(ring);
    expect(wide(ring)).toBeLessThan(2500);
  });

  it.each([
    ['nothing', null],
    ['a word', 'ring'],
    ['no corners', { corners: [], runs: [] }],
    ['two corners', { corners: good.corners.slice(0, 2), runs: [[], []] }],
    [
      'too many',
      {
        corners: Array.from({ length: 40 }, () => ({ x: 0, z: 0 })),
        runs: Array.from({ length: 40 }, () => []),
      },
    ],
    ['runs that don’t match', { corners: good.corners, runs: [[]] }],
    [
      'a corner nowhere',
      { corners: good.corners.map((c, i) => (i ? c : { x: Number.NaN, z: 0 })), runs: good.runs },
    ],
  ])('is none at all from %s', (_, data) => {
    expect(readRing(data)).toBeNull();
  });
});

describe('a line drawn with a finger', () => {
  it.each(['oval', 'eight', 'bean'] as const)(
    'an %s makes a coaster that can open, gentle, classic and wild',
    (shape) => {
      const scores = (['gentle', 'classic', 'wild'] as const).map((mood) => {
        const c = ringFromLine(drawn(shape), mood);
        expect(c.ring, 'say' in c ? c.say : '').not.toBeNull();
        if (!c.ring) return 0;
        expect(c.coaster.say).toBeNull();
        expect(readRing(c.ring)).toEqual(c.ring);
        // It goes where the finger went: every corner is by the line.
        for (const p of c.ring.corners)
          expect(Math.min(...drawn(shape).map(([x, z]) => Math.hypot(x - p.x, z - p.z)))).toBeLessThan(16);
        return c.coaster.thrill.score;
      });
      expect(scores[0]).toBeLessThan(4);
      expect(scores[1]).toBeGreaterThan(scores[0]!);
      expect(scores[2]).toBeGreaterThan(scores[1]!);
    },
  );

  it('puts the station by where the finger set out', () => {
    const line = drawn('oval');
    for (const from of [0, 22, 45, 70]) {
      const c = ringFromLine([...line.slice(from), ...line.slice(0, from)], 'gentle');
      if (!c.ring) throw new Error(c.say);
      const { plan } = c.coaster;
      expect(Math.hypot(plan.x - line[from]![0], plan.z - line[from]![1])).toBeLessThan(46);
    }
  });

  it('a wobbly thumb, a line that stops short, and one that goes on past its start will do', () => {
    const roll = dice(5);
    const shaky = drawn('oval').map(([x, z]) => [x + (roll() - 0.5) * 5, z + (roll() - 0.5) * 5] as const);
    for (const line of [shaky, drawn('oval').slice(0, 84), [...drawn('oval'), ...drawn('oval').slice(0, 6)]])
      expect(ringFromLine(line, 'classic').ring).not.toBeNull();
  });

  it('a line too small for a train is made larger, and no more than it needs', () => {
    for (const shape of ['oval', 'eight', 'bean'] as const)
      for (const k of [0.25, 0.35, 0.45])
        for (const mood of ['gentle', 'classic', 'wild'] as const) {
          const c = ringFromLine(drawn(shape, k), mood);
          expect(c.ring, `${shape} ${k} ${mood}: ${'say' in c ? c.say : ''}`).not.toBeNull();
          if (!c.ring) continue;
          expect(c.coaster.say).toBeNull();
          if (k < 0.4) expect(c.grown).toBeGreaterThan(1);
          expect(c.grown).toBeLessThanOrEqual(2.5);
          // Where it was drawn: about the same middle.
          const [x, z] = [0, 2].map((a) => {
            const at = Array.from({ length: c.coaster.track.n }, (_, i) => c.coaster.track.at[i * 3 + a]!);
            return (Math.min(...at) + Math.max(...at)) / 2;
          });
          expect(Math.hypot(x!, z!)).toBeLessThan(24);
        }
    expect(ringFromLine(drawn('oval')).grown).toBe(1);
    // Not over the park's fence, though.
    const inside = (x: number, z: number) => Math.hypot(x, z) < 24;
    expect(ringFromLine(drawn('oval', 0.35), 'gentle', { inside }).ring).toBeNull();
  });

  it('on a small ring the three moods still come out as three coasters', () => {
    const shapes: ((a: number, w: number) => [number, number])[] = [
      (a, w) => [(Math.cos(a) * w) / 2, Math.sin(a) * w * (0.3 - Math.cos(a) * 0.05)],
      (a, w) => [(Math.cos(a) * w) / 2, Math.sin(a) * w * 0.42],
      (a, w) => [(Math.cos(a) * w) / 2, Math.sin(a) * w * 0.3 + Math.cos(2 * a) * w * 0.12],
    ];
    for (const w of [50, 60, 70, 90])
      for (const [i, shape] of shapes.entries()) {
        const line = Array.from({ length: 80 }, (_, k) => {
          const a = (k / 81) * Math.PI * 2;
          const [x, z] = shape(a, w);
          return [x + Math.sin(a * 5 + 1) * 1.2, z + Math.cos(a * 7)] as const;
        });
        const [gentle, classic, wild] = (['gentle', 'classic', 'wild'] as const).map((mood) => {
          const c = ringFromLine(line, mood);
          if (!c.ring) throw new Error(c.say);
          expect(c.grown).toBeLessThanOrEqual(1.6);
          return c.coaster.thrill;
        });
        const which = `${w} m, shape ${i}`;
        expect(gentle!.score, which).toBeLessThan(3);
        expect(classic!.score, which).toBeGreaterThan(gentle!.score + 0.7);
        expect(wild!.score, which).toBeGreaterThan(classic!.score + 0.5);
        // And a wild one stands on its head, however small.
        expect(wild!.facts.over, which).toBeGreaterThan(0);
        expect(classic!.facts.over, which).toBe(0);
      }
  });

  it('what can’t be done is said kindly', () => {
    const say = (line: ReturnType<typeof drawn>) => (ringFromLine(line, 'classic') as { say: string }).say;
    // (A dab, 13 m across: no ring at all.)
    expect(say(drawn('oval', 0.1))).toMatch(/^Draw a bigger ring/);
    expect(say([])).toMatch(/^Draw a bigger ring/);
    expect(
      cornersOf([
        [0, 0],
        [Number.NaN, 4],
      ] as never),
    ).toBeNull();
    // There’s a lake all over it.
    const c = ringFromLine(drawn('oval'), 'classic', { inside: () => false });
    expect(c.ring).toBeNull();
    expect((c as { say: string }).say).toMatch(/outside your park/);
  });

  it('goes over a hill in the ground when it can', () => {
    const ground = (x: number, z: number) => Math.max(0, 3 - Math.hypot(x + 60, z) * 0.2);
    const c = ringFromLine(drawn('oval'), 'classic', { ground });
    if (c.ring) expect(c.coaster.wrong).toEqual([]);
    else expect(c.say).toMatch(/hill|higher|ground/);
  });
});

describe('a trick tapped on to a run', () => {
  const made = (['oval', 'eight', 'bean'] as const).map((s) => {
    const c = ringFromLine(drawn(s), 'classic');
    if (!c.ring) throw new Error(c.say);
    return c;
  });

  it('is as large as goes there and gets the train home, or says why it can’t be', () => {
    const but = (r: Ring['runs'][number], ...kinds: string[]) => r.filter((t) => !kinds.includes(t.t));
    for (const { ring } of made) {
      const went = new Set<string>();
      ring.runs.forEach((was, run) => {
        for (const trick of TRICKS) {
          const c = withTrick(ring, run, trick);
          if (!c.ring) {
            expect(c.say.length).toBeLessThanOrEqual(92);
            expect(c.say).toMatch(/^[A-Z].*[.!]$/);
            continue;
          }
          went.add(trick);
          expect(c.coaster.say).toBeNull();
          // What is kept is a ring like any other, and only this run of it is new.
          expect(readRing(c.ring)).toEqual(c.ring);
          expect(c.ring.corners).toEqual(ring.corners);
          c.ring.runs.forEach((r, k) => k !== run && expect(r).toEqual(ring.runs[k]));
          const now = c.ring.runs[run]!;
          if (trick === 'smooth') expect(now).toEqual(but(was, 'hill', 'loop', 'corkscrew'));
          // One thing more, and everything else as it was; or all but the hills, which made room for it.
          else expect([was.length, but(was, 'hill').length]).toContain(now.length - 1);
        }
      });
      // There is somewhere for each of the three that people come for.
      expect([...went]).toEqual(expect.arrayContaining(['hill', 'loop', 'corkscrew']));
    }
  });

  it('gives every coaster somewhere for a loop, and a loop is worth having', () => {
    for (const { ring, coaster } of made) {
      const gains = ring.runs.map((_, run) => {
        const c = withTrick(ring, run, 'loop');
        return c.ring ? c.coaster.thrill.score - coaster.thrill.score : 0;
      });
      expect(Math.max(...gains)).toBeGreaterThan(0.8);
    }
  });

  it('knows when it has been done already', () => {
    const { ring } = made[0]!;
    const down = ring.runs.findIndex((r) => r.some((t) => t.t === 'hill'));
    const smooth = withTrick(ring, down, 'smooth');
    expect(smooth.ring).not.toBeNull();
    expect(withTrick(smooth.ring!, down, 'smooth')).toEqual({
      ring: null,
      say: 'It’s as smooth as can be here.',
    });
    const brakes = ring.runs.findIndex((r) => r.some((t) => t.t === 'brakes'));
    expect(withTrick(ring, brakes, 'brakes')).toEqual({ ring: null, say: 'There are brakes here already.' });
    expect(withTrick(ring, 99, 'hill').ring).toBeNull();
    const full = {
      ...ring,
      runs: ring.runs.map((r, k) => (k === down ? Array(RING.things[0]).fill(r[0]) : r)),
    };
    expect(withTrick(full, down, 'hill')).toMatchObject({ say: expect.stringContaining('enough') as string });
  });
});

it('comes out the same to the last bit (and in every browser: the cross-browser test runs this too)', () => {
  expect(runParkSection()).toMatchInlineSnapshot(`
    [
      "caterpillar b31103e4 2.9 0.3 144.78879803649966",
      "dipper ec1cab8d 6.7 1.8 83.68681151885215",
      "noodle b2436778 9.4 2.5 87.1229941988313",
      "oval a900784c {"runs":[[{"t":"drop","to":1.5},{"t":"hill","h":3.4}],[],[],[],[],[],[],[],[{"t":"brakes"},{"t":"station"},{"t":"lift","to":8}]],"corners":[{"x":66,"z":0,"r":11},{"x":47.5,"z":26.5,"r":11},{"x":7,"z":38,"r":26},{"x":-40.5,"z":30,"r":26},{"x":-65.5,"z":5.5,"r":18.5},{"x":-60.5,"z":-15.5,"r":26},{"x":-37,"z":-31.5,"r":26},{"x":-2.5,"z":-38,"r":26},{"x":33,"z":-33,"r":11}]}",
      "eight 8d0e3c5c {"runs":[[{"t":"hill","h":2.8}],[],[{"t":"hill","h":4}],[{"t":"hill","h":2.6}],[],[{"t":"brakes"},{"t":"station"},{"t":"lift","to":22},{"t":"drop","to":1.5}],[],[{"t":"loop","r":6.2}],[{"t":"loop","r":5.6,"side":-1}],[{"t":"loop","r":5}],[{"t":"hill","h":8.4}]],"corners":[{"x":17,"z":17,"r":13},{"x":40,"z":31.5,"r":13},{"x":55.5,"z":25,"r":13},{"x":61.5,"z":-6.5,"r":13},{"x":51.5,"z":-29.5,"r":13},{"x":29,"z":-26.5,"r":13},{"x":-42.5,"z":30.5,"r":13},{"x":-59,"z":19,"r":13},{"x":-61.5,"z":-6.5,"r":13},{"x":-47,"z":-29.5,"r":13},{"x":-17,"z":-17,"r":13}]}",
      "bean e3b4e1ec {"runs":[[{"t":"lift","to":22},{"t":"drop","to":1.5},{"t":"hill","h":4.8}],[],[{"t":"hill","h":3.4},{"t":"hill","h":3.3}],[{"t":"hill","h":2.5},{"t":"brakes"}],[{"t":"station"},{"t":"lift","to":5.2}]],"corners":[{"x":55,"z":8.5,"r":13},{"x":-51,"z":26.5,"r":13},{"x":-59.5,"z":13,"r":13},{"x":-17.5,"z":-41.5,"r":13},{"x":31.5,"z":-31,"r":13}]}",
    ]
  `);
});

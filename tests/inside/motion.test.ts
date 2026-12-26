import { describe, expect, it } from 'vitest';
import { RoomMaker, type Toy } from '../../src/inside/maker';
import { Goings, moves, type Mat } from '../../src/inside/motion';
import { lumps } from '../../src/inside/lumps';
import { ball, lathe, outward, p, soft, type Tris } from '../../src/inside/shapes';
import { insideOut } from '../../scripts/lib/roomLooks';

/** What a tap sets going, and when: at once, a while later, only for a while, or the other way about. */

const box = (t: Tris) => soft(t, -0.2, 0.2, 0, 0.4, -0.2, 0.2);
type Told = Partial<Omit<Toy, 'box' | 'boxes' | 'id'>>;
/** A room with one toy in it, and how what moves in it stands after so many seconds. */
function room(o: Told, make: (m: RoomMaker) => void) {
  const m = new RoomMaker();
  m.toy({ name: 'toy', ...o }, () => make(m));
  const go = new Goings(m.toys, m.cues);
  go.step(1 / 30, true);
  const run = (s: number) => {
    for (let k = 0; k < Math.round(s * 30); k++) go.step(1 / 30);
  };
  const stand = () => {
    const out: { m: Mat; k: number }[] = [];
    moves(m.movers, go, { hour: 12, folds: [], h: 3, calm: false }, (i, mat, k) => (out[i] = { m: mat, k }));
    return out;
  };
  /** How large the first thing that has a mover of its own is: 1 as made, 0 not there. */
  const size = () => stand()[m.parts[0]!.mover]!.m[0]!;
  return { m, go, run, stand, size };
}

describe('a thing with a turn of its own', () => {
  it('comes when its toy is tapped and is gone when it is tapped again', () => {
    const r = room({}, (m) => m.appear([0, 0, 0], () => m.part('one', box)));
    expect(r.size()).toBe(0);
    r.go.press(0);
    r.run(1);
    expect(r.size()).toBe(1);
    r.go.press(0);
    r.run(1);
    expect(r.size()).toBe(0);
  });

  it('is gone while its toy is on, and back afterwards by itself', () => {
    const r = room({ kind: 'once', secs: 3 }, (m) => m.vanish([0, 0, 0], () => m.part('one', box)));
    expect(r.size()).toBe(1);
    r.go.press(0);
    r.run(1);
    expect(r.size()).toBe(0);
    r.run(3);
    expect(r.size()).toBe(1);
  });

  it('stays gone for as long as a switch is on, and is where it was once it is off', () => {
    const r = room({}, (m) => m.vanish([0, 0, 0], () => m.part('one', box), { flat: true }));
    expect(r.size()).toBe(1);
    r.go.press(0);
    r.run(0.2);
    expect(r.size()).toBe(0);
    r.run(120);
    expect(r.size()).toBe(0);
    r.go.press(0);
    r.run(0.2);
    expect(r.size()).toBe(1);
  });

  it('waits its turn, has it, and goes', () => {
    const r = room({ kind: 'once', secs: 6 }, (m) =>
      m.appear([0, 0, 0], () => m.part('one', box), { after: 2, lasts: 1.5 }),
    );
    r.go.press(0);
    r.run(1.9);
    expect(r.size()).toBe(0);
    r.run(1);
    expect(r.size()).toBe(1);
    r.run(1.5);
    expect(r.size()).toBe(0);
    // And once more from the start, though it was still going.
    r.go.press(0);
    r.run(1.5);
    expect(r.size()).toBe(0);
    r.run(1);
    expect(r.size()).toBe(1);
  });

  it('leaves later than the tap, if it is told to', () => {
    const r = room({}, (m) => m.vanish([0, 0, 0], () => m.part('one', box), { after: 1 }));
    r.go.press(0);
    r.run(0.9);
    expect(r.size()).toBe(1);
    r.run(1);
    expect(r.size()).toBe(0);
  });

  it('a door opens and a wheel turns only from its turn on', () => {
    const r = room({}, (m) =>
      m.cue({ after: 1 }, () => {
        m.move({ k: 'open', way: [0, 2, 0] }, () => m.part('one', box));
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => m.part('two', box));
      }),
    );
    const [lid, wheel] = r.m.parts.map((p) => p.mover);
    r.go.press(0);
    r.run(0.9);
    expect(r.stand()[lid!]!.m[10]).toBe(0);
    expect(r.stand()[wheel!]!.m[0]).toBeCloseTo(1);
    r.run(1.1);
    expect(r.stand()[lid!]!.m[10]).toBeCloseTo(2, 1);
    // (A quarter of a turn a second, for a second.)
    expect(r.stand()[wheel!]!.m[0]).toBeCloseTo(0, 1);
  });

  it('a lamp is lit while its toy is off, and what glows with it', () => {
    const r = room({}, (m) => {
      m.cue({ off: true }, () => {
        m.lamp([0, 1, 0], 'butter');
        m.part('butter', box, { glow: 1 });
      });
      m.lamp([1, 1, 0], 'rose');
    });
    const [still, tapped] = r.m.lamps;
    const lit = (l: (typeof r.m.lamps)[number]) => r.go.far(l.toy, l.cue)!.k;
    const glow = () => r.stand()[r.m.parts[0]!.mover]!.k;
    expect([lit(still!), lit(tapped!), glow()]).toEqual([1, 0, 1]);
    r.go.press(0);
    r.run(2);
    expect([lit(still!), Math.round(lit(tapped!)), glow()]).toEqual([0, 1, 0]);
  });

  it('a toy puts the others’ lights out, and not its own', () => {
    const m = new RoomMaker();
    m.toy({ name: 'stars', hush: 0.9 }, () => m.lamp([0, 2, 0], 'butter'));
    m.toy({ name: 'lamp', on: true }, () => m.lamp([1, 1, 0], 'rose'));
    const go = new Goings(m.toys, m.cues);
    expect(go.hush()).toBe(0);
    go.press(0);
    for (let k = 0; k < 60; k++) go.step(1 / 30);
    expect(go.hush()).toBeCloseTo(0.9, 2);
    expect(go.hush(1)).toBeCloseTo(0.9, 2);
    expect(go.hush(0)).toBe(0);
  });
});

describe('a toy that two friends share', () => {
  const made = (o: Told) =>
    room(o, (m) => {
      m.appear([0, 0, 0], () => m.part('one', box), { after: 1, lasts: 1 });
      m.vanish([0, 0, 0], () => m.part('two', box), { after: 0.5 });
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => m.part('three', box));
    });

  it('goes on a friend’s page as on that of whoever tapped it, each thing at its own time', () => {
    for (const o of [{}, { kind: 'once', secs: 2.5 }] as Told[]) {
      const [ada, sam] = [made(o), made(o)];
      // (On, and again: a lamp goes out, and what plays once starts from the beginning.)
      for (const wait of [1.6, 0.7, 1.2, 4]) {
        const on = ada.go.press(0);
        sam.go.set(0, on);
        for (let k = 0; k < 6; k++) {
          for (const x of [ada, sam]) x.run(wait / 6);
          expect(sam.stand()).toEqual(ada.stand());
        }
        expect(sam.go.toys).toEqual(ada.go.toys);
      }
    }
  });

  it('is left alone by the word that something is over which has ended here by itself', () => {
    const r = made({ kind: 'once', secs: 2 });
    r.go.press(0);
    r.run(1);
    const before = JSON.stringify(r.stand());
    r.go.set(0, false);
    expect(JSON.stringify(r.stand())).toBe(before);
    expect(r.go.toys[0]!.on).toBe(true);
  });
});

describe('where a finger finds a toy', () => {
  it('is by what is near, not by what flies off', () => {
    const r = room({}, (m) => {
      m.part('one', box);
      m.far(() => m.part('two', (t) => ball(t, 6, 0.2, 0, 0.1)));
      m.part('two', (t) => ball(t, -6, 0.2, 0, 0.1), { far: true });
    });
    expect(r.m.toys[0]!.box).toEqual({ min: [-0.2, 0, -0.2], max: [0.2, 0.4, 0.2] });
  });

  it('is each of the things it is made of, when they are far apart', () => {
    const r = room({}, (m) => {
      m.part('one', box);
      m.part('two', (t) => ball(t, 4, 1.2, 0, 0.1));
      m.part('two', (t) => ball(t, 4.4, 1.2, 0, 0.1));
    });
    const boxes = lumps(r.m.parts, 0, r.m.toys[0]!.box);
    expect(boxes.map((b) => [b.min[0], b.max[0]].map((v) => Math.round(v * 10) / 10))).toEqual([
      [-0.2, 0.2],
      [3.9, 4.5],
    ]);
  });
});

describe('a toy that only makes a noise', () => {
  const high = (r: ReturnType<typeof room>) => r.stand()[r.m.parts[0]!.mover]!.m[10]!;

  it('jumps when it is tapped, whichever way, and is still again', () => {
    const r = room({}, (m) => m.part('one', box));
    r.run(1);
    expect(high(r)).toBe(0);
    for (const _ of ['on', 'off']) {
      r.go.press(0);
      r.run(0.14);
      expect(high(r)).toBeGreaterThan(0.03);
      r.run(1);
      expect(high(r)).toBeCloseTo(0, 6);
    }
  });

  it('jumps too when all it does is shiver', () => {
    const r = room({}, (m) =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.02, every: 0.1 }, () => m.part('one', box)),
    );
    expect(r.m.movers.map((v) => v.m.k)).toEqual(['still', 'hop', 'swing']);
    expect(r.m.movers[2]!.on).toBe(1);
  });

  it('and one with something to show is as it was made', () => {
    const r = room({}, (m) =>
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 }, () => m.part('one', box)),
    );
    expect(r.m.movers.map((v) => [v.m.k, v.on])).toEqual([
      ['still', -1],
      ['spin', -1],
    ]);
    expect(r.m.parts[0]!.mover).toBe(1);
    expect(room({}, (m) => m.part('one', box, { glow: 1 })).m.movers.map((v) => v.m.k)).toEqual([
      'still',
      'still',
    ]);
  });
});

describe('shapes', () => {
  const wrong = (make: (t: Tris) => void) => {
    const m = new RoomMaker();
    m.piece = 0;
    m.part('one', make);
    return [...insideOut(m.parts).values()].reduce((a, b) => a + b, 0);
  };
  const mirrored = (t: Tris) => {
    const q: Tris = [];
    ball(q, 0, 0, 0, 0.2);
    for (let i = 0; i < q.length; i += 3) t.push(-q[i]!, q[i + 1]!, q[i + 2]!);
  };

  it('wound inside out are found', () => {
    expect(wrong((t) => ball(t, 0, 0, 0, 0.2))).toBe(0);
    expect(wrong(mirrored)).toBeGreaterThan(20);
    expect(wrong((t) => outward(t, mirrored))).toBe(0);
  });

  it('turned on a lathe have their outside out, whichever way they were told', () => {
    const cup = [p(0, 0), p(0.2, 0), p(0.2, 0.3), p(0, 0.3)];
    for (const line of [cup, [...cup].reverse()]) expect(wrong((t) => lathe(t, line, 8))).toBe(0);
  });
});

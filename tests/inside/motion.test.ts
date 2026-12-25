import { describe, expect, it } from 'vitest';
import { RoomMaker, type Toy } from '../../src/inside/maker';
import { Goings, moves, type Mat } from '../../src/inside/motion';
import { ball, soft, type Tris } from '../../src/inside/shapes';

/** What a tap sets going, and when: at once, a while later, only for a while, or the other way about. */

const box = (t: Tris) => soft(t, -0.2, 0.2, 0, 0.4, -0.2, 0.2);
type Told = Partial<Omit<Toy, 'box' | 'id'>>;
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

describe('where a finger finds a toy', () => {
  it('is by what is near, not by what flies off', () => {
    const r = room({}, (m) => {
      m.part('one', box);
      m.far(() => m.part('two', (t) => ball(t, 6, 0.2, 0, 0.1)));
      m.part('two', (t) => ball(t, -6, 0.2, 0, 0.1), { far: true });
    });
    expect(r.m.toys[0]!.box).toEqual({ min: [-0.2, 0, -0.2], max: [0.2, 0.4, 0.2] });
  });
});

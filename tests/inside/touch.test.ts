import { describe, expect, it } from 'vitest';
import { RoomMaker } from '../../src/inside/maker';
import { Goings } from '../../src/inside/motion';
import { soft, type Tris } from '../../src/inside/shapes';
import { touched } from '../../src/inside/touch';

/** What a finger is really on: the nearest thing under it as the room stands now, not the biggest box round it. */

const cube = (x: number, y: number, z: number) => (t: Tris) =>
  soft(t, x - 0.2, x + 0.2, y - 0.2, y + 0.2, z - 0.2, z + 0.2);
const now = { hour: 12, folds: [], h: 3, calm: false };
const START = [0, 1, -5] as const;
/** What is met going straight in at `x`, `y`. */
const at = (m: RoomMaker, x: number, y: number, people: Parameters<typeof touched>[5] = [], tap?: number) => {
  const go = new Goings(m.toys, m.cues);
  go.step(1 / 30, true);
  if (tap !== undefined) {
    go.press(tap);
    for (let i = 0; i < 90; i++) go.step(1 / 30);
  }
  return touched(m, go, now, [x, y, START[2]], [0, 0, 1], people);
};

describe('what a finger is on', () => {
  const m = new RoomMaker();
  m.toy({ name: 'near' }, () => m.part('one', cube(0, 1, 0)));
  m.toy({ name: 'behind it' }, () => m.part('two', cube(0, 1, 2)));
  m.toy({ name: 'beside a wall' }, () => m.part('two', cube(1, 1, 2)));
  m.part('one', cube(1, 1, 0));
  m.toy({ name: 'in a glass case' }, () => m.part('two', cube(2, 1, 2)));
  m.part('ice', cube(2, 1, 0), { clear: true });
  m.toy({ name: 'lid' }, () =>
    m.move({ k: 'open', way: [0, 1.5, 0], time: 0.3 }, () => m.part('one', cube(3, 1, 0))),
  );
  m.toy({ name: 'under the lid' }, () => m.part('two', cube(3, 1, 1)));

  it('is the nearer of two', () => expect(at(m, 0, 1)).toEqual({ toy: 0 }));
  it('is nothing where nothing is', () => expect(at(m, 0, 2.5)).toBeNull());
  it('is nothing behind something that only stands there', () => expect(at(m, 1, 1)).toBeNull());
  it('is what stands behind glass', () => expect(at(m, 2, 1)).toEqual({ toy: 3 }));
  it('goes by where a thing has got to', () => {
    expect(at(m, 3, 1)).toEqual({ toy: 4 });
    expect(at(m, 3, 1, [], 4)).toEqual({ toy: 5 });
    expect(at(m, 3, 2.5, [], 4)).toEqual({ toy: 4 });
  });
  it('is somebody if they stand before it, and it again beside them', () => {
    const people = [{ at: [0.1, 0, -2], r: 0.15, h: 1.5 }] as const;
    expect(at(m, 0.05, 1, people)).toEqual({ who: 0 });
    expect(at(m, -0.12, 1, people)).toEqual({ toy: 0 });
    expect(at(m, 0.05, 1, [{ at: [0.1, 0, 1], r: 0.15, h: 1.5 }])).toEqual({ toy: 0 });
  });
  it('finds somebody from straight overhead', () => {
    const go = new Goings(m.toys, m.cues);
    go.step(1 / 30, true);
    const down = touched(m, go, now, [5.05, 4, 0], [0.0001, -1, 0], [{ at: [5, 0, 0], r: 0.2, h: 1.5 }]);
    expect(down).toEqual({ who: 0 });
  });
});

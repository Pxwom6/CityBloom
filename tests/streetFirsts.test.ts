/** What is told the first time down in the street (`src/street/firsts.ts`): by the hand it is for, gone at the first right move. */
import { describe, expect, it } from 'vitest';
import { ENOUGH, Firsts, type First, type Seen } from '../src/street/firsts';

const still: Seen = { walked: 0, yaw: 0, driving: false, speed: 0, way: false };
function told(...known: First[]) {
  const set = new Set<First>(known);
  return { set, has: (f: First) => set.has(f), add: (f: First) => void set.add(f) };
}

describe('the first steps', () => {
  it('shows both thumbs until they have walked, and the other until it has looked round', () => {
    const t = told();
    const f = new Firsts(t);
    expect(f.now).toEqual(['walk', 'look']);
    for (let k = 0; k < 600; k++) f.frame(1 / 60, still);
    expect(f.now, 'nobody has done anything: it waits').toEqual(['walk', 'look']);
    expect(f.frame(1 / 60, { ...still, walked: ENOUGH.walk, speed: 2 })).toBe(true);
    expect(f.now).toEqual(['look']);
    expect(t.set.has('walk')).toBe(true);
    f.frame(1 / 60, { ...still, walked: 2, yaw: 0.3 });
    expect(f.now).toEqual([]);
  });

  it('lets go of the second thumb by itself a little after they have walked', () => {
    const f = new Firsts(told());
    f.frame(1 / 60, still);
    for (let k = 0; k < 8 * 60; k++) f.frame(1 / 60, { ...still, walked: 2 + k / 60 });
    expect(f.now).toEqual([]);
  });

  it('counts a view turned standing, through the whole circle too', () => {
    const f = new Firsts(told());
    f.frame(0.1, { ...still, yaw: 3.1 });
    f.frame(0.1, { ...still, yaw: -3.1 });
    expect(f.is('look'), 'a hair over the back of the circle is no turn').toBe(true);
    f.frame(0.1, { ...still, yaw: -2.8 });
    expect(f.is('look')).toBe(false);
  });

  it('tells the wheel once, until they have driven', () => {
    const t = told('walk', 'look');
    const f = new Firsts(t);
    expect(f.now).toEqual([]);
    f.frame(0.1, { ...still, driving: true });
    expect(f.now).toEqual(['go']);
    // Out again without having driven: the next car says so too.
    f.frame(0.1, still);
    expect(f.now).toEqual([]);
    f.frame(0.1, { ...still, driving: true });
    for (let k = 0; k < 10; k++) f.frame(0.1, { ...still, driving: true, speed: 9 });
    expect(f.now).toEqual([]);
    expect(t.set.has('go')).toBe(true);
    f.frame(0.1, { ...still, driving: true });
    expect(f.now, 'once is enough').toEqual([]);
  });

  it('shows a job’s way after the wheel, never with it', () => {
    const t = told('walk', 'look');
    const f = new Firsts(t);
    f.frame(0.1, { ...still, driving: true, way: true });
    expect(f.now).toEqual(['go']);
    for (let k = 0; k < 10; k++) f.frame(0.1, { ...still, driving: true, way: true, speed: 9 });
    expect(f.now).toEqual(['way']);
    for (let k = 0; k < 40; k++) f.frame(0.1, { ...still, driving: true, way: true, speed: 9 });
    expect(f.now).toEqual([]);
    expect(t.set).toEqual(new Set(['walk', 'look', 'go', 'way']));
  });

  it('hops into a car before the first step: the thumbs are known by then', () => {
    const f = new Firsts(told('go'));
    f.frame(0.1, { ...still, driving: true });
    expect(f.now).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import type { StreetLook } from '../relay/street';
import { Friend } from '../src/street/mates/friend';
import { toSample } from '../src/street/mates/track';
import { isCar } from '../src/street/toys';

/** A friend as this page draws them (no screen: the shapes, where they stand, and what the traffic sees). */
const at = (x: number, y: number, z: number, speed = 0, doing: 'stand' | 'drive' | 'wave' = 'stand') => ({
  ...{ x, y, z, heading: 0.5, speed, doing },
});
const hear = (f: Friend, p: ReturnType<typeof at>, now: number, w?: StreetLook, b?: number) =>
  f.hear({ t: 'st', from: f.id, s: toSample(p, now), ...(w ? { w } : {}), ...(b ? { b } : {}) }, now);
const show = (f: Friend, now: number, far: number | null = null) => f.show(now, 1 / 60, far, false, null);

describe('a friend in the street', () => {
  it('drives the plain car when theirs is of a kind this page doesn’t know, and is never left out', () => {
    for (const kind of ['icecream', 'toString', 'constructor', '__proto__']) {
      expect(isCar(kind)).toBe(false);
      const f = new Friend(2, '#2f7fd0');
      hear(f, at(1, 2, 3, 0, 'drive'), 1000, { cap: '#112233', car: [kind, '#445566'] });
      show(f, 1000);
      expect(f.car!.model).toBe('hatch');
      expect(f.car!.colour).toBe('#445566');
      expect(f.group.visible).toBe(true);
      f.dispose();
    }
    const f = new Friend(2, '#2f7fd0');
    hear(f, at(1, 2, 3, 0, 'drive'), 1000, { cap: '#112233', car: ['van', '#445566'] });
    expect(f.car!.model).toBe('van');
    // Out of it again, and into another colour of cap: on foot, the same friend.
    hear(f, at(1, 2, 3), 2000, { cap: '#ffffff', car: null });
    expect(f.car).toBeNull();
    show(f, 2000);
    expect(f.stranger).toMatchObject({ half: 0.4, wide: 0.4 });
  });

  it('stands as high as they say they do: pavement, bridge or hill, on foot and at the wheel', () => {
    for (const y of [0.34, 7.9, 63.21])
      for (const car of [null, ['sedan', '#445566'] as [string, string]]) {
        const f = new Friend(2, '#2f7fd0');
        hear(f, at(10, y, 20, 0, car ? 'drive' : 'stand'), 1000, { cap: '#112233', car });
        show(f, 1000);
        expect(f.group.position.y).toBeCloseTo(y, 1);
        expect(f.group.position.x).toBeCloseTo(10, 1);
        // What is in the group stands on its floor, not above or under it.
        expect(Math.abs((f.car?.group ?? f.group.children[0]!).position.y)).toBeLessThan(0.1);
        expect(f.stranger).toMatchObject({ x: 10, z: 20 });
        f.dispose();
      }
  });

  it('grows as one looks from higher up, and is their own size down there', () => {
    const f = new Friend(2, '#2f7fd0');
    hear(f, at(0, 0, 0), 1000);
    show(f, 1000);
    expect(f.scale).toBe(1);
    const sizes = [100, 300, 900, 5000].map((far) => (show(f, 1000, far), f.scale));
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(sizes[0]).toBeGreaterThan(1);
    expect(sizes[3]).toBeLessThan(30);
  });

  it('is heard once for each horn and each wave, and not for those from before we came', () => {
    const f = new Friend(2, '#2f7fd0');
    expect(hear(f, at(0, 0, 0), 1000, undefined, 7)).toBeNull();
    expect(hear(f, at(0, 0, 0), 1200, undefined, 8)).toBe('horn');
    expect(hear(f, at(0, 0, 0), 1400, undefined, 8)).toBeNull();
    expect(hear(f, at(0, 0, 0, 0, 'wave'), 1600, undefined, 8)).toBe('wave');
    expect(hear(f, at(0, 0, 0, 0, 'wave'), 1800, undefined, 8)).toBeNull();
  });
});

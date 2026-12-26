import { describe, expect, it } from 'vitest';
import { HOLD, inHand, soles, underfoot, Used, type Feet } from '../../src/inside/hand';
import type { RoomGround } from '../../src/inside/ground';
import { RoomMaker, type Toy } from '../../src/inside/maker';
import { box as block } from '../../src/inside/shapes';

/** What somebody on foot has in hand: what they look at, and not one thing now and another the next moment. */

const box = (x: number, z: number, o: { w?: number; y0?: number; y1?: number } = {}) => {
  const r = (o.w ?? 0.3) / 2;
  return { min: [x - r, o.y0 ?? 0.6, z - r], max: [x + r, o.y1 ?? 1, z + r] } as Toy['box'];
};
const toy = (...boxes: Toy['box'][]): Pick<Toy, 'tread' | 'boxes'> => ({ boxes });
const reached = (n: number) =>
  ({ toys: Array.from({ length: n }, (_, i) => ({ i, x: 0, y: 0, z: 0, from: [0, 0] })) }) as Pick<
    RoomGround,
    'toys'
  >;
const deg = (d: number) => (d * Math.PI) / 180;
/** At the middle of the floor, looking so many degrees round from +x to +z. */
const at = (d: number, more: Partial<Feet> = {}): Feet => ({ x: 0, y: 0, z: 0, heading: deg(d), ...more });
const hand = (toys: Pick<Toy, 'tread' | 'boxes'>[], feet: Feet, had = -1) =>
  inHand(toys, reached(toys.length), feet, had)?.toy ?? null;

describe('what is in hand', () => {
  // A tap to the right and a pan a little further off to the left, as on any kitchen worktop.
  const [tap, pan] = [toy(box(0.35, 0.45)), toy(box(-0.45, 0.6))];

  it('is what they look at, though something else is nearer', () => {
    expect(hand([tap, pan], at(50))).toBe(0);
    expect(hand([tap, pan], at(127))).toBe(1);
  });
  it('is the only thing there is, whichever way they look', () => {
    for (let d = 0; d < 360; d += 30) expect(hand([tap], at(d))).toBe(0);
    expect(hand([toy(box(0, 1.6))], at(90))).toBeNull();
  });
  it('is the small thing on a large one', () =>
    expect(hand([toy(box(0, 0.9, { w: 1.4 })), toy(box(0.05, 0.9))], at(90))).toBe(1));
  it('is what hangs overhead only if nothing is at hand', () => {
    const lamp = toy(box(0, 0.2, { y0: 2.3, y1: 2.6 }));
    expect(hand([lamp], at(90))).toBe(0);
    expect(hand([lamp, tap], at(60))).toBe(1);
  });

  it('stays as it is for whoever stands still, at any angle between two things', () => {
    for (let d = 0; d < 360; d += 3) {
      let had = hand([tap, pan], at(d))!;
      const first = had;
      // (A thumb that trembles as it lets go, and a friend who squeezes by: a few degrees, a few centimetres.)
      for (let k = 0; k < 40; k++)
        had = hand(
          [tap, pan],
          at(d + 5 * Math.sin(k * 2.1), { x: 0.02 * Math.sin(k), z: 0.02 * Math.cos(k * 1.7) }),
          had,
        )!;
      expect([d, had]).toEqual([d, first]);
    }
    expect(HOLD).toBeGreaterThan(0.2);
  });

  it('is what was just used, until they turn away or step off', () => {
    const used = new Used();
    expect(used.at(at(0))).toBe(-1);
    used.use(4, at(170));
    expect(used.at(at(170))).toBe(4);
    expect(used.at(at(-165, { x: 0.2 }))).toBe(4);
    expect(used.at(at(60))).toBe(-1);
    // (And turning back doesn't bring it back: then it goes by what is nearest.)
    expect(used.at(at(170))).toBe(-1);
    used.use(4, at(170));
    expect(used.at(at(170, { z: 0.5 }))).toBe(-1);
    used.use(4, at(170));
    used.forget();
    expect(used.at(at(170))).toBe(-1);
  });
});

describe('what is underfoot', () => {
  it('is a spot, a plate, and something as tall as a hoop one goes through', () => {
    for (const b of [box(0, 0, { y0: 0, y1: 0.02 }), box(0, 0, { y0: 0.05, y1: 1.2 })])
      expect(underfoot(b, at(0))).toBe(true);
  });
  it('is not what stands beside them, or what is overhead or on the floor below', () => {
    expect(underfoot(box(0.6, 0, { y0: 0, y1: 0.02 }), at(0))).toBe(false);
    expect(underfoot(box(0, 0, { y0: 1.1, y1: 1.5 }), at(0))).toBe(false);
    expect(underfoot(box(0, 0, { y0: 0, y1: 0.02 }), at(0, { y: 1.7 }))).toBe(false);
  });
  it('is the pedal, and not the hill it sends up, where a toy says which part is the pedal', () => {
    const m = new RoomMaker();
    const made = (pad: boolean) => {
      m.toy({ name: 'hill', kind: 'once', tread: true }, () => {
        m.part('leaf', (t) => block(t, -0.5, 0.5, 0, 1.5, 0.5, 1.5));
        m.part('coral', (t) => block(t, -0.3, 0.3, 0, 0.05, -0.3, 0.3), { pad });
      });
      return m.toys[m.toys.length - 1]!;
    };
    const [all, one] = [made(false), made(true)];
    expect([all.pads, one.pads?.length]).toEqual([undefined, 1]);
    expect(soles({ pads: one.pads!, boxes: [one.box] })).toEqual([
      { min: [-0.3, 0, -0.3], max: [0.3, 0.05, 0.3] },
    ]);
    const beside = at(0, { z: 0.42 });
    expect([all, one].map((t) => soles({ ...t, boxes: [t.box] }).some((b) => underfoot(b, beside)))).toEqual([
      true,
      false,
    ]);
    // (And it is taken by its body as well, for somebody who would rather press the button.)
    const t = (q: Toy) => ({ ...q, boxes: [q.box] });
    expect([hand([t(all)], at(90)), hand([t(one)], at(90))]).toEqual([null, 0]);
  });
});

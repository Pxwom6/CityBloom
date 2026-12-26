import { Matrix4, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAIN } from '../../src/look/look';
import { longOf, onTheWay, wayOf, type Way } from '../../src/seat/arrive';
import { People, type Sitter } from '../../src/seat/crew';

/** How friends get on a ride and off it, as the others see them (src/seat/arrive.ts): never out of thin air. */
const sitter = (id: number): Sitter => ({ id, seat: id, hands: false, look: PLAIN, shirt: '#d8433b' });
const SEAT = new Vector3(3, 12, -1);

/** A bench in the air; everybody on it sits at one place. `run`: so many seconds of it with these on it. */
function bench() {
  const people = new People();
  const run = (all: Sitter[], seconds: number, floats: boolean, each: (o: Object3D[]) => void = () => {}) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      people.show(all, 1 / 60, (_, { p }) => p.group.matrix.makeTranslation(SEAT), floats);
      each(people.group.children);
    }
  };
  return { people, run };
}
const spot = (o: Object3D) => new Vector3().setFromMatrixPosition(o.matrix);
const size = (o: Object3D) => new Vector3().setFromMatrixScale(o.matrix).x;

describe('getting on a ride and off it', () => {
  it('is a way there with no leap in it, that ends in the seat', () => {
    for (const floats of [false, true])
      for (const off of [false, true]) {
        const w = (t: number): Way => ({ t, floats, off });
        const end = longOf(w(0));
        const [there, gone] = off ? [0, end] : [end, 0];
        expect(wayOf(w(there))).toEqual({ up: 0, aside: expect.closeTo(0, 6) as number, size: 1 });
        expect(wayOf(w(gone)).size).toBe(0);
        expect(wayOf(w(gone)).up).toBeGreaterThan(floats ? 2 : 0.4);
        for (let t = 0; t < end; t += 1 / 60) {
          const [a, b] = [wayOf(w(t)), wayOf(w(t + 1 / 60))];
          expect(Math.abs(a.up - b.up)).toBeLessThan(0.06);
          expect(Math.abs(a.aside - b.aside)).toBeLessThan(0.03);
          expect(Math.abs(a.size - b.size)).toBeLessThan(0.12);
        }
      }
  });

  it('keeps their hips where they were as they grow', () => {
    const m = new Matrix4();
    onTheWay(m, { t: 0.2, floats: false, off: false });
    const hips = new Vector3(0, 0.74, 0).applyMatrix4(m);
    expect(hips.y).toBeCloseTo(0.74 + wayOf({ t: 0.2, floats: false, off: false }).up, 6);
  });

  it('whoever sits there as the page first sees it has sat there all along', () => {
    const { people, run } = bench();
    run([sitter(1), sitter(2)], 0.01, true, (all) => {
      expect(all).toHaveLength(2);
      for (const o of all) expect(spot(o)).toEqual(SEAT);
    });
    people.dispose();
  });

  it('at the platform they hop in, and hop out again, without a balloon', () => {
    const { people, run } = bench();
    run([sitter(1)], 0.5, false);
    let most = 0;
    run([sitter(1), sitter(2)], 0.6, false, (all) => {
      expect(all).toHaveLength(2);
      most = Math.max(most, spot(all[1]!).y - SEAT.y);
    });
    expect(most).toBeGreaterThan(0.4);
    expect(spot(people.group.children[1]!)).toEqual(SEAT);
    expect(size(people.group.children[1]!)).toBeCloseTo(1, 9);
    run([sitter(1)], 0.2, false);
    expect(people.group.children).toHaveLength(2);
    run([sitter(1)], 0.4, false);
    expect(people.group.children).toHaveLength(1);
    people.dispose();
  });

  it('up in the air they come down by balloons, which then go their own way; and leave by some', () => {
    const { people, run } = bench();
    run([sitter(1)], 0.5, true);
    let was = Infinity;
    // (The friend, and their balloons: a group of their own.)
    run([sitter(1), sitter(2)], 1.6, true, (all) => {
      expect(all).toHaveLength(3);
      const y = spot(all[1]!).y;
      expect(y).toBeLessThanOrEqual(was + 1e-9);
      was = y;
    });
    run([sitter(1), sitter(2)], 0.4, true);
    expect(spot(people.group.children[1]!)).toEqual(SEAT);
    const balloon = people.group.children[2]!.children[0]!;
    const at = spot(balloon).y;
    run([sitter(1), sitter(2)], 1, true);
    expect(spot(balloon).y).toBeGreaterThan(at + 1);
    run([sitter(1), sitter(2)], 3, true);
    expect(people.group.children).toHaveLength(2);
    // Off: up and away from where they sat, wherever the ride has gone since.
    run([sitter(1)], 1, true, (all) => expect(all).toHaveLength(3));
    expect(spot(people.group.children[1]!).y).toBeGreaterThan(SEAT.y + 1);
    run([sitter(1)], 1, true);
    expect(people.group.children).toHaveLength(1);
    // Off and on again before they were gone: there they sit.
    run([sitter(1), sitter(2)], 3, true);
    run([sitter(1)], 0.3, true);
    run([sitter(1), sitter(2)], 0.1, true);
    expect(spot(people.group.children[1]!)).toEqual(SEAT);
    people.dispose();
    expect(people.group.children).toHaveLength(0);
  });

  it('holds on with the hand away from the player beside them', () => {
    for (const hand of [1, -1] as const) {
      const people = new People();
      const put = (_: Sitter, m: { p: { group: Object3D }; hand: 1 | -1 }) => {
        m.hand = hand;
        m.p.group.matrix.makeTranslation(SEAT);
      };
      people.show([], 0.1, put, true);
      people.show([sitter(2)], 0.6, put, true);
      const [who, balloons] = people.group.children as [Object3D, Object3D];
      const at = spot(balloons.children[0]!).applyMatrix4(who.matrix.clone().invert());
      expect(at.toArray()).toEqual([0.19, 1.57, 0.34 * hand].map((q) => expect.closeTo(q, 5) as number));
      people.dispose();
    }
  });

  it('and for a picture that stands still everybody is where they are', () => {
    const { people, run } = bench();
    run([sitter(1)], 0.1, true);
    people.show([sitter(1), sitter(3)], 0, (_, { p }) => p.group.matrix.makeTranslation(SEAT), true);
    expect(people.group.children.map(spot)).toEqual([SEAT, SEAT]);
    people.show([sitter(3)], 0, (_, { p }) => p.group.matrix.makeTranslation(SEAT), true);
    expect(people.group.children).toHaveLength(1);
    people.dispose();
  });
});

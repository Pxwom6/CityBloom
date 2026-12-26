import { Group, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAIN } from '../../src/look/look';
import { henShape } from '../../src/models/park/hen';
import type { Sitter } from '../../src/seat/crew';
import { eyesFor } from '../../src/seat/eyes';
import { heldOn, Hens } from '../../src/seat/hens';
import type { Sat } from '../../src/seat/ridden';
import { RATE, type Move } from '../../src/seat/rides/replay';
import { seated } from '../../src/seat/sit';
import { BEAT } from '../../src/seat/turns';

/** The hen on whoever held on (src/seat/hens.ts). */
const moves = (...at: [number, boolean][]): Move[] =>
  at.map(([t, out]) => ({ tick: t * RATE, said: t, out }));

describe('the hen', () => {
  it('goes to whoever holds on while somebody doesn’t', () => {
    const on = (...all: { moves: Move[]; since?: number }[]) =>
      heldOn(new Map(all.map((o, i) => [i, o])), 10);
    expect(on({ moves: moves([9, true]) }, { moves: [] })).toEqual({ held: [1], up: 1 });
    // Up too late, or down again too early, is holding on.
    expect(on({ moves: moves([9, true]) }, { moves: moves([10.1, true]) }).held).toEqual([1]);
    expect(on({ moves: moves([9, true]) }, { moves: moves([4, true], [9.9, false]) }).held).toEqual([1]);
    expect(on({ moves: moves([9, true]) }, { moves: moves([10, true]) }).held).toEqual([]);
    // All of them, or none: nobody has it.
    expect(on({ moves: moves([9, true]) }, { moves: moves([2, true]) })).toEqual({ held: [], up: 2 });
    expect(on({ moves: [] }, { moves: [] })).toEqual({ held: [], up: 0 });
    // Whoever floats in later wasn't there.
    expect(on({ moves: moves([9, true]) }, { moves: [], since: 11 * RATE }).held).toEqual([]);
  });

  const PHOTO = 20;
  const LEFT = 1_700_000_000_000;
  const at = (t: number) => ({ at: LEFT + t * 1000 - BEAT, out: true });
  /** The player in seat 0 and a friend in seat 1, from one moment of it to another; `mine`, `theirs`: hands up since. */
  function rides(mine: number | null, theirs: number | null, calm = false) {
    const hens = new Hens(new Group(), PHOTO, 40);
    const p = seated(PLAIN, '#d8433b');
    const said: string[] = [];
    const eyes = Object.assign(eyesFor(), { at: new Vector3(3, 5, 1), look: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0), side: new Vector3(0, 0, 1) }); // prettier-ignore
    const friend: Sitter = { id: 7, seat: 1, hands: false, look: PLAIN, shirt: '#d8433b', since: LEFT - 5000, turns: theirs === null ? [] : [at(theirs)] }; // prettier-ignore
    const s = { seat: 0, mates: [friend], calm, nameOf: () => 'Sam' } as unknown as Sat;
    const seen: { t: number; heads: Vector3[] }[] = [];
    const to = (from: number, till: number) => {
      for (let t = from; t < till; t += 1 / 30) {
        p.joint('head', 0.1);
        p.moved({ speed: 0, air: false, sit: true, time: t });
        p.group.matrix.copy(new Matrix4().makeTranslation(10, 3, 0));
        const told = { since: LEFT - 5000, turns: mine === null ? [] : [at(mine)] };
        hens.show({ all: [friend], t, dt: 1 / 30, time: t, mine: 0, eyes: true, out: true, left: LEFT, told }, { of: () => p }); // prettier-ignore
        hens.eyes(s, eyes);
        const line = hens.tells();
        if (line) said.push(line);
        const heads = hens.group.children.filter((o) => o.visible).map((o) => new Vector3().setFromMatrixPosition(o.matrix)); // prettier-ignore
        seen.push({ t, heads });
      }
    };
    return { hens, p, said, seen, to, eyes };
  }

  it('is on a friend’s hat for the photo and all the way home, and hops off there', () => {
    const r = rides(15, null);
    r.to(1, 40);
    expect(r.said).toEqual(['Sam held on. Cluck, cluck!']);
    expect(r.hens.card).toBe('And Sam got the hen!');
    const top = new Vector3(10, 3 + r.p.crown, 0);
    for (const { t, heads } of r.seen) {
      expect(heads.length, `${t}`).toBe(t > PHOTO - 0.45 && t < 40 - 1.4 + 0.6 ? 1 : 0);
      if (t > PHOTO && t < 38) expect(heads[0]!.distanceTo(top), `${t}`).toBeLessThan(0.12);
    }
    // Another round begins without it.
    r.to(0.1, 5);
    expect(r.hens.has(1)).toBe(false);
    expect(r.hens.card).toBeNull();
    r.hens.dispose();
  });

  it('leans over the player’s own forehead, for a moment, and is out of their way again', () => {
    const r = rides(null, 16);
    r.to(1, 40);
    expect(r.said).toEqual(['Cluck! You held on, so the hen is yours.']);
    expect(r.hens.card).toBe('And a hen on your head. Cluck!');
    const mine = r.seen.filter((o) => o.heads.length);
    expect(mine[0]!.t).toBeGreaterThan(PHOTO + 0.4);
    expect(mine.at(-1)!.t).toBeLessThan(PHOTO + 2.5);
    // Its face is before theirs, over the middle of the picture and not across it.
    const box = henShape();
    r.to(PHOTO + 1.3, PHOTO + 1.4);
    const toy = r.hens.group.children.find((o) => o.visible)!;
    let [low, near] = [Infinity, Infinity];
    for (let i = 0; i < box.at.length; i += 3) {
      const v = new Vector3().fromArray(box.at, i).applyMatrix4(toy.matrix).sub(r.eyes.at);
      near = Math.min(near, v.length());
      if (v.x > 0.1) low = Math.min(low, Math.atan2(v.y, v.x));
    }
    expect(near).toBeGreaterThan(0.25);
    expect(low).toBeGreaterThan(0.02);
    expect(low).toBeLessThan(0.35);
    r.hens.dispose();
  });

  it('has nowhere to sit when all hands are up, and is left alone by whoever rides alone', () => {
    const all = rides(15, 16);
    all.to(1, 40);
    expect(all.said).toEqual(['All hands up! The hen has nowhere to sit.']);
    expect(all.seen.every((o) => !o.heads.length)).toBe(true);
    const none = rides(null, null);
    none.to(1, 40);
    expect(none.said).toEqual(['Nobody’s hands up? Cluck, cluck, cluck!']);
    const hens = new Hens(new Group(), PHOTO, 40);
    for (let t = 1; t < 40; t += 0.1) {
      hens.show({ all: [], t, dt: 0.1, time: t, mine: 0, eyes: true, out: true }, { of: () => undefined });
      hens.eyes({ seat: 0, mates: [], calm: false } as unknown as Sat, eyesFor());
      expect(hens.tells()).toBeNull();
      expect(hens.has(0)).toBe(false);
    }
  });
});

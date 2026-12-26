import { describe, expect, it } from 'vitest';
import { FURNITURE } from '../../src/inside/pieces';
import { along, twoOf } from '../../src/inside/household';
import { soles } from '../../src/inside/hand';
import { buildRoom, type RoomRecipe } from '../../src/inside/recipe';
import { pretend } from '../../src/inside/pretend';
import { openSite } from '../../src/inside/site';
import { FOR_TWO } from '../../src/models/kit/shelves/insideTwo';
import { hiddenMats } from '../../scripts/lib/roomLooks';
import { rooms } from './house';

/**
 * The shelf of toys for two (`insideTwo.ts`): each fits the same place on the floor of any home, costs little, and next
 * door has another. (That a pair agrees with itself in every room: pair.test.ts; on two pages: together.test.ts.)
 */

const ALL = FOR_TWO.flatMap((t) => t.of.map((w) => ({ p: t.p, o: { [t.o]: w } })));
const alone = (u: { p: string; o: Record<string, string> }) =>
  buildRoom({
    v: 1,
    id: 'x',
    name: 'Nowhere',
    w: 6,
    d: 6,
    h: 2.6,
    floor: 'boards',
    paint: {},
    openings: [],
    pieces: [{ ...u, at: [0, 0, 0] }],
  } satisfies RoomRecipe);
const bare = buildRoom({
  v: 1,
  id: 'x',
  name: 'Nowhere',
  w: 6,
  d: 6,
  h: 2.6,
  floor: 'boards',
  paint: {},
  openings: [],
  pieces: [],
}).tris;

describe('the shelf for two', () => {
  it('has mats that are seen, unless something tall stands before one, which roomcheck says', () => {
    const toy: RoomRecipe['pieces'][number] = { ...ALL[0]!, at: [0, 0, 0] };
    const arcade: RoomRecipe['pieces'][number] = { p: 'in_arcade', at: [0.55, 0, -1.4] };
    const seen = (pieces: RoomRecipe['pieces']) =>
      hiddenMats(
        buildRoom({
          v: 1,
          id: 'x',
          name: 'Nowhere',
          w: 6,
          d: 6,
          h: 2.6,
          floor: 'boards',
          paint: {},
          openings: [],
          pieces,
        }),
      ).map((m) => m.hidden > 0.5);
    expect(seen([toy])).toEqual([false, false]);
    expect(seen([toy, arcade])).toEqual([true, false]);
  });

  it('has every ending the piece itself knows, and no more', () => {
    for (const t of FOR_TWO) {
      const param = FURNITURE.get(t.p)!.params[t.o] as { of: readonly string[] };
      expect([...t.of].sort(), t.p).toEqual([...param.of].sort());
    }
  });

  it.each(ALL)('$p $o: two mats, a pair, small, and inside its own place', (u) => {
    const b = alone(u);
    expect(b.tris - bare).toBeLessThan(2900);
    expect(b.toys.map((t) => [t.kind, t.tread])).toEqual([
      ['once', true],
      ['once', true],
    ]);
    const [l, r] = b.toys.map((t) => soles(t)[0]!) as [
      ReturnType<typeof soles>[0],
      ReturnType<typeof soles>[0],
    ];
    // The mats are in the same places whichever it is, room between them for two people.
    expect((l!.min[0] + l!.max[0]) / 2).toBeCloseTo(0.62, 1);
    expect((r!.min[0] + r!.max[0]) / 2).toBeCloseTo(-0.62, 1);
    for (const m of [l, r]) expect((m!.min[2] + m!.max[2]) / 2).toBeCloseTo(-0.62, 1);
    // What stands there stands behind them, no wider than the place there is.
    expect(b.solids.length).toBeGreaterThan(0);
    for (const q of b.solids) {
      const [w, d] = 'r' in q ? [q.r, q.r] : [q.w / 2, q.d / 2];
      expect(Math.abs(q.x) + w).toBeLessThan(1);
      expect(q.z - d).toBeGreaterThan(-0.31);
      expect(q.z + d).toBeLessThan(0.6);
    }
    // No line is said twice by one of them, and none runs off a phone.
    const lines = [...b.toys.flatMap((t) => t.says), ...b.toys[0]!.pair!.says];
    expect(new Set(lines).size).toBe(lines.length);
    for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(90);
  });
});

describe('who has which', () => {
  const id = (n: number) => JSON.stringify(twoOf(n));

  it('never the same next door, nor across the road, whatever the houses are wide', () => {
    for (const wide of [1, 2, 3, 4])
      for (const street of [3, 40, 777]) {
        const row = (side: number) =>
          Array.from({ length: 17 }, (_, i) => twoOf(along((i * wide + wide / 2) * 8, side, street)));
        const [here, there] = [row(1), row(-1)];
        here.forEach((h, i) => {
          if (i) expect(h.p, `${wide} wide, house ${i}`).not.toBe(here[i - 1]!.p);
          expect(there[i]!.p).not.toBe(h.p);
        });
        // And nobody has heard the same joke before, all down the street.
        expect(new Set(here.map((h) => JSON.stringify(h))).size).toBe(here.length);
      }
  });

  it('is made up of all of them, and a number is always the same one', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, n) => id(n)));
    expect(seen.size).toBe(ALL.length);
    expect(id(17)).toBe(id(17));
    for (const n of [-3, 0, 4999, 2 ** 31]) expect(FURNITURE.has(twoOf(n).p)).toBe(true);
  });

  it('has a place in the homes of a young town, where any of them fits', () => {
    const homes = [...rooms].filter(([, r]) => r.pieces.some((u) => 'nook' in u && u.nook === 'two'));
    expect(homes.length).toBeGreaterThanOrEqual(27);
    for (const [design, r] of homes) {
      // (One of them to a room; and not where a room has something of its own for two.)
      expect(r.pieces.filter((u) => 'nook' in u && u.nook === 'two').length, design).toBe(1);
      const seen = new Set<string>();
      for (let seed = 1; seed <= 6; seed++) {
        const s = openSite(
          pretend({ design, seed, along: seed, when: { hour: 15, season: 'summer', weather: 'clear' } }),
          r,
        );
        const its = s.recipe.pieces.flatMap((u) => ('p' in u && u.p.startsWith('in_two_') ? [u.p] : []));
        expect(its.length, design).toBe(1);
        seen.add(its[0]!);
        expect(s.built.toys.filter((t) => t.pair).length, design).toBe(2);
      }
      expect(seen.size, design).toBe(FOR_TWO.length);
    }
  });
});

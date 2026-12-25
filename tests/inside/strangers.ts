import { describe, expect, it } from 'vitest';
import type { gather } from '../../src/inside/gather';
import { FURNITURE, isPiece } from '../../src/inside/pieces';
import { pretend, type Pretend } from '../../src/inside/pretend';
import { readRoom } from '../../src/inside/recipe';
import { openSite } from '../../src/inside/site';

/**
 * A room is told in plain data, and one day by somebody else: whatever it says, it opens on a room or on none.
 * What the tests of that share. The rooms themselves are tried a zone to a file (`strangers-<zone>.test.ts`), so that
 * several are tried at once, and a room to a case, so that a slow or a broken one is known by its name; and
 * a zone's own furniture with them.
 */

export const site = (design = 'R001') =>
  pretend({ design, seed: 2, when: { hour: 14, season: 'spring', weather: 'clear' } } satisfies Pretend);

/** An empty room, but for what is said of it. */
export const plain = (o: object) => ({
  v: 1,
  id: 'test-room',
  name: 'A room',
  w: 6,
  d: 5,
  h: 3,
  openings: [{ kind: 'door', wall: 'front' }],
  pieces: [],
  ...o,
});

/** The furniture everybody uses, off its own shelves; the rest came with some room. */
export const SHARED: ReadonlySet<string> = new Set(
  Object.values(
    import.meta.glob<Record<string, unknown>>('../../src/models/kit/shelves/inside*.ts', { eager: true }),
  )
    .flatMap((shelf) => Object.values(shelf))
    .filter(isPiece)
    .map((p) => p.id),
);

/** Every setting of a piece at one end of what it may be, and then at the other. */
export function leastAndMost(whose: string, ids: ReadonlySet<string>): void {
  describe(`the furniture ${whose}`, () => {
    it.each([...ids])('%s can be set to the least and the most of everything it has', (id) => {
      for (const end of ['min', 'max'] as const) {
        const o: Record<string, unknown> = {};
        for (const [k, p] of Object.entries(FURNITURE.get(id)!.params))
          if (end in p) o[k] = (p as unknown as Record<string, unknown>)[end];
        const told = plain({ w: 12, d: 10, pieces: [{ p: id, at: [0, 0, 2], o }] });
        const mine = openSite(site(), told).built.parts.filter((p) => p.of === 0);
        expect(mine.length, `${id} at its ${end}`).toBeGreaterThan(0);
        for (const p of mine) expect(p.t.every(Number.isFinite), `${id} at its ${end}`).toBe(true);
      }
    });
  });
}

export const NASTY: unknown[] = [
  null,
  undefined,
  NaN,
  Infinity,
  -1e308,
  1e9,
  -7,
  0.0001,
  '',
  'x'.repeat(5000),
  '__proto__',
  '<b>hello</b>',
  [],
  [NaN, 'a', {}],
  [1e9, 1e9, 1e9],
  {},
  { length: 1e9 },
  true,
];

/** The same dice every run. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >>> 8) / (0x7fffffff >>> 8);
}

/** The zones there are a file for: `recipe.test.ts` sees to it that none is forgotten. */
export const ZONES = ['homes', 'shops', 'works', 'town', 'forces'] as const;
/** How often each room is broken, and how many things of it at a time. */
const TRIES = 12;
const THINGS = 3;

/** Every room of a zone, a dozen times over, with three things of it changed for something they shouldn't be. */
export function strangers(zone: (typeof ZONES)[number], rooms: ReturnType<typeof gather>): void {
  describe(`the rooms of ${zone}, told by a stranger`, () => {
    let opened = 0;
    it.each([...rooms])('%s opens whatever has been put in the place of any part of it', (id, own) => {
      const roll = dice([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) & 0x7fffffff, 4711));
      const any = <T>(of: readonly T[]): T => of[Math.min(of.length - 1, Math.floor(roll() * of.length))]!;
      for (let n = 0; n < TRIES; n++) {
        const told = JSON.parse(JSON.stringify(own)) as Record<string, unknown>;
        // Wherever they lie.
        for (let k = 0; k < THINGS; k++) {
          let at = told;
          for (;;) {
            const keys = Object.keys(at).filter((x) => at !== told || !['v', 'id', 'w', 'd'].includes(x));
            if (!keys.length) break;
            const key = any(keys);
            const next = at[key];
            if (next && typeof next === 'object' && roll() < 0.8) at = next as Record<string, unknown>;
            else {
              // (A copy of its own: put twice into one room it could come to be inside itself.)
              at[key] = structuredClone(any(NASTY));
              break;
            }
          }
        }
        if (!readRoom(told).room) continue;
        opened++;
        const { built, ground } = openSite(site(id), told);
        const wild = built.parts.find((p) => !p.t.every((v) => Number.isFinite(v) && Math.abs(v) < 60));
        expect(wild, `${id}, ${n}: ${JSON.stringify(told.pieces)?.slice(0, 200)}`).toBeUndefined();
        expect(built.tris).toBeLessThan(400_000);
        expect(Number.isFinite(ground.start.x + ground.start.z)).toBe(true);
      }
    });
    it('and more than half of them do open on a room', () => {
      expect(opened).toBeGreaterThan(rooms.size * (TRIES / 2));
    });
  });
  leastAndMost(`only ${zone} have`, new Set([...FURNITURE.keys()].filter((id) => !SHARED.has(id))));
}

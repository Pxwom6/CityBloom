import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reach } from '../../src/inside/ground';
import { gather } from '../../src/inside/gather';
import { FURNITURE } from '../../src/inside/pieces';
import { pretend } from '../../src/inside/pretend';
import { readRoom, ROOM_LIMITS } from '../../src/inside/recipe';
import { cutRound } from '../../src/inside/shell';
import { openSite } from '../../src/inside/site';

/** A room is told in plain data, and one day by somebody else: whatever it says, it opens on a room or on none. */

const rooms = gather(
  import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', { eager: true }),
);
const site = (design = 'R001') =>
  pretend({ design, seed: 2, when: { hour: 14, season: 'spring', weather: 'clear' } });
const plain = (o: object) => ({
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

const NASTY: unknown[] = [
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
function dice(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >>> 8) / (0x7fffffff >>> 8);
}

describe('a wall with openings in it', () => {
  const put = (holes: Parameters<typeof cutRound>[0], y0: number, y1: number) => {
    const all: number[][] = [];
    cutRound(holes, -2, 2, y0, y1, (...r) => all.push(r));
    return all;
  };
  it('two windows, one over the other, leave the skirting board whole and the wall between them', () => {
    const two = [
      [-1, 1, 1, 1.8],
      [-1, 1, 2.2, 2.8],
    ] as const;
    // The board under them: three lengths side by side, none of them upside down.
    expect(put(two, 0, 0.13)).toEqual([
      [-2, -1, 0, 0.13],
      [-1, 1, 0, 0.13],
      [1, 2, 0, 0.13],
    ]);
    expect(put(two, 0, 3).filter(([a]) => a === -1)).toEqual([
      [-1, 1, 0, 1],
      [-1, 1, 1.8, 2.2],
      [-1, 1, 2.8, 3],
    ]);
  });
  it('never puts one upside down, however they stand', () => {
    const roll = dice(4);
    for (let n = 0; n < 300; n++) {
      const holes = Array.from({ length: 4 }, () => {
        const [x, y] = [roll() * 4 - 2, roll() * 3];
        return [x, x + 0.2 + roll(), y, y + 0.2 + roll()] as const;
      });
      const y = roll() * 2;
      for (const [a, b, c, d] of put(holes, y, y + 0.1 + roll())) {
        expect(b! - a!).toBeGreaterThan(0);
        expect(d! - c!).toBeGreaterThan(0);
      }
    }
  });
});

describe('a room told by somebody else', () => {
  it('is a room, or it is none and says why', () => {
    for (const bad of [
      ...NASTY,
      { v: 2 },
      plain({ id: '../../x' }),
      plain({ w: 1000 }),
      plain({ w: 0 }),
      plain({ pieces: 'all of them' }),
      plain({
        pieces: Array.from({ length: ROOM_LIMITS.uses + 1 }, () => ({ p: 'in_chair', at: [0, 0, 0] })),
      }),
      plain({
        pieces: Array.from({ length: 40 }, () => ({ p: 'in_chair', at: [0, 0, 0], row: [24, 0.1] })),
      }),
    ]) {
      const { room, notes } = readRoom(bad);
      expect(room).toBeNull();
      expect(notes.length).toBeGreaterThan(0);
    }
  });

  it('says which of its words nobody knows', () => {
    const { room, notes } = readRoom(
      plain({ cut: true, floor: 'lava', pieces: [{ p: 'in_dragon', at: [0, 0, 0] }, { p: 'in_chair' }] }),
    );
    expect(room?.pieces).toEqual([]);
    expect(notes).toEqual([
      'a room has no "cut"',
      'there is no floor "lava"',
      'piece 1: there is no in_dragon',
      'piece 2 (in_chair) is nowhere',
    ]);
  });

  it('opens whatever has been put in the place of any part of it', () => {
    const roll = dice(4711);
    const any = <T>(of: readonly T[]): T => of[Math.min(of.length - 1, Math.floor(roll() * of.length))]!;
    let opened = 0;
    for (const [id, own] of rooms)
      for (let n = 0; n < 12; n++) {
        const told = JSON.parse(JSON.stringify(own)) as Record<string, unknown>;
        // Three things of it changed for something they shouldn't be, wherever they lie.
        for (let k = 0; k < 3; k++) {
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
        const { room } = readRoom(told);
        if (!room) continue;
        opened++;
        const { built, ground } = openSite(site(id), told);
        for (const p of built.parts)
          expect(
            p.t.every((v) => Number.isFinite(v) && Math.abs(v) < 60),
            `${id}, ${n}: ${JSON.stringify(told.pieces).slice(0, 200)}`,
          ).toBe(true);
        expect(built.tris).toBeLessThan(400_000);
        expect(Number.isFinite(ground.start.x + ground.start.z)).toBe(true);
      }
    expect(opened).toBeGreaterThan(rooms.size * 6);
    // (Some two thousand rooms are built: minutes, on a machine with other things to do.)
  }, 900_000);

  it('every piece can be set to the least and the most of everything it has', () => {
    for (const [id, piece] of FURNITURE)
      for (const end of ['min', 'max'] as const) {
        const o: Record<string, unknown> = {};
        for (const [k, p] of Object.entries(piece.params))
          if (end in p) o[k] = (p as unknown as Record<string, unknown>)[end];
        const told = plain({ w: 12, d: 10, pieces: [{ p: id, at: [0, 0, 2], o }] });
        const { built } = openSite(site(), told);
        const mine = built.parts.filter((p) => p.of === 0);
        expect(mine.length, `${id} at its ${end}`).toBeGreaterThan(0);
        for (const p of mine) expect(p.t.every(Number.isFinite), `${id} at its ${end}`).toBe(true);
      }
  });
});

describe('an upstairs', () => {
  it.each(['stairs left', 'stairs right'])('is walked up to by its %s', (up) => {
    const { ground } = openSite(
      site(),
      plain({ w: 11, d: 7, pieces: [{ p: 'in_platform', at: [0, 0, 3.4], o: { up, h: 1.8 } }] }),
    );
    expect(reach(ground).spots.filter(([, , y]) => y > 1.7).length).toBeGreaterThan(60);
  });
  it('without any stairs is only looked at', () => {
    const { ground } = openSite(
      site(),
      plain({ w: 11, d: 7, pieces: [{ p: 'in_platform', at: [0, 0, 3.4], o: { up: 'nothing', h: 1.8 } }] }),
    );
    expect(reach(ground).spots.filter(([, , y]) => y > 0.5)).toEqual([]);
  });
});

describe('the rooms keep to themselves', () => {
  const src = join(import.meta.dirname, '../../src');
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
  const OWN =
    /^(inside|ui\/inside|models\/recipes\/inside)\/|^late\/(inside|rooms-)|^models\/kit\/shelves\/inside/;
  it('only a late part brings them in: not the page, not the sim', () => {
    const bring = files.flatMap((f) => {
      if (OWN.test(f)) return [];
      const text = readFileSync(join(src, f), 'utf8');
      return [...text.matchAll(/^(?:import|export) (?!type)[^;]*?from '([^']+)'/gms)]
        .map((m) => relative(src, join(src, f, '..', m[1]!)))
        .filter((to) => OWN.test(to.startsWith('late/') ? to : `${to}`))
        .map((to) => `${f} brings in ${to}`);
    });
    expect(bring).toEqual([]);
  });
  it('and the sim knows nothing of them', () => {
    for (const f of files.filter((f) => /^(sim|data)\//.test(f)))
      expect(/\/inside\//.test(readFileSync(join(src, f), 'utf8')), f).toBe(false);
  });
});

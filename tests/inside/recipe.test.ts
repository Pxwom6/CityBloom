import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reach } from '../../src/inside/ground';
import { readRoom, ROOM_LIMITS } from '../../src/inside/recipe';
import { cutRound } from '../../src/inside/shell';
import { openSite } from '../../src/inside/site';
import { dice, leastAndMost, NASTY, plain, SHARED, site, ZONES } from './strangers';

/** A room is told in plain data, and one day by somebody else: whatever it says, it opens on a room or on none. */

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

  it('and every zone’s own rooms are tried, each zone in a file of its own', () => {
    const folders = readdirSync(join(import.meta.dirname, '../../src/models/recipes/inside'), {
      withFileTypes: true,
    });
    expect(
      folders
        .filter((f) => f.isDirectory())
        .map((f) => f.name)
        .sort(),
    ).toEqual([...ZONES].sort());
    for (const zone of ZONES) {
      const file = readFileSync(join(import.meta.dirname, `strangers-${zone}.test.ts`), 'utf8');
      expect(file, zone).toContain(`strangers(\n  '${zone}',`);
      expect(file, zone).toContain(`recipes/inside/${zone}/*.ts`);
    }
  });
});

leastAndMost('that every zone shares', SHARED);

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
    /^(inside|ui\/inside|models\/recipes\/inside)\/|^late\/inside|^models\/kit\/shelves\/inside|^late\/furnish|^ui\/home\/Furnish|^home\/(arrange|homeRoom|pictures|rooms)\b/;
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

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GOLDEN_FILE, type Goldens } from '../scripts/builder/goldens';
import { loadRecipes } from '../scripts/kit/recipes';
import { loadWar } from '../scripts/kit/war';
import { fromText } from '../src/builder/text';
import { makeDesign } from '../src/models/kit/design';
import type { Recipe } from '../src/models/kit/recipe';
import { flickers, hangs, lostDoors } from './flicker';

/**
 * No building flickers: nowhere on one do two colours lie in one plane, as the lawns of the garden staircase did in
 * the roofs under them. One of the two wants lifting by a hair (2 to 5 cm).
 */

/** Less than this, in square metres, is a line or a corner nobody sees. */
const SEEN = 1;
/** Looked at, and not to be seen in the game: where, and why. */
const FINE: Record<string, string> = {
  convention: 'inside the shell: the back of its glass front',
  civ_shell: 'the same',
  library: 'inside the books: the back of the bands round their spines',
  civ_book: 'the same',
  freighthub: 'inside the open parcel, under its flaps',
  'R203-6': 'in the loft, under the bay’s own roof',
};

const war = await loadWar([]);
const designs = [...(await loadRecipes()), ...war];
const odd = (r: Recipe) =>
  flickers(makeDesign(r, { kind: 'civic', def: r.id, design: 1, war: war.includes(r) }))
    .filter((f) => f.area >= SEEN)
    .map((f) => `${r.id}: ${f.pair}, ${f.area.toFixed(1)} m² at ${f.at.map((c) => c.toFixed(1)).join()}`);

describe('nothing flickers', () => {
  it('on any of the game’s own buildings', () => {
    expect(designs.length).toBeGreaterThan(330);
    expect(designs.filter((r) => !FINE[r.id]).flatMap(odd)).toEqual([]);
  });

  it('on any piece of the maker, or a building it starts from', () => {
    const { pieces, built } = JSON.parse(readFileSync(GOLDEN_FILE, 'utf8')) as Goldens;
    const all = Object.entries({ ...pieces, ...built });
    expect(all.length).toBeGreaterThan(550);
    expect(all.filter(([id]) => !FINE[id]).flatMap(([id, g]) => odd({ ...fromText(g.text)!, id }))).toEqual(
      [],
    );
  });

  it('and the search does find it: a lawn laid level with the roof under it', () => {
    const roof = (up: number): Recipe => ({
      v: 1,
      id: 'park_pocket',
      name: 'Two roofs',
      w: 16,
      d: 16,
      paint: {},
      pieces: [
        { p: 'block', at: [0, 0, 0], o: { w: 8, d: 8, h: 4, top: 'paving' } },
        { p: 'block', at: [1, up, 0], o: { w: 8, d: 6, h: 4, top: 'grass' } },
      ],
    });
    expect(odd(roof(0))).toHaveLength(1);
    expect(odd(roof(0.05))).toEqual([]);
  });
});

describe('every door', () => {
  it('can be walked up to, and leads in: none behind a wall, and none standing alone', () => {
    expect(designs.flatMap(lostDoors)).toEqual([]);
  });

  it('is missed when it is not: a door inside the wall, and one a stride in front of it', () => {
    const house = (z: number): Recipe => ({
      v: 1,
      id: 'house',
      name: 'House',
      w: 16,
      d: 16,
      paint: {},
      pieces: [
        { p: 'block', at: [0, 0, 0], o: { w: 8, d: 8, h: 4 } },
        { p: 'door', at: [0, 0.1, z], o: { w: 1.5, h: 2.5, glass: 'none' } },
      ],
    });
    expect(lostDoors(house(-4))).toEqual([]);
    expect(lostDoors(house(-3.5))).toEqual([expect.stringContaining('inside a wall')]);
    expect(lostDoors(house(-5))).toEqual([expect.stringContaining('in the air')]);
  });
});

describe('everything stands on something', () => {
  /** What is meant to hang: by a rope between two beams, on the wind, or by a thread too thin to see. */
  const HUNG = [
    /^bunting$/,
    /^(flame_door|flask_bubble|sun|bay_line|pump_mane)$/,
    /^(crane_rope|magnet|magnet_end|shipping_box|tile)$/,
  ];

  it('on every design: no tower over its roof, no dish beside its wall', () => {
    const odd = designs.flatMap((r) =>
      hangs(r)
        .filter((h) => !HUNG.some((x) => x.test(h.name)))
        .map((h) => `${r.id}: ${h.name} at ${h.at.map((c) => c.toFixed(1)).join()}`),
    );
    expect(odd).toEqual([]);
  });

  it('and one that does not is found', () => {
    const tower = (y: number): Recipe => ({
      v: 1,
      id: 'tower',
      name: 'Tower',
      w: 16,
      d: 16,
      paint: {},
      pieces: [
        { p: 'block', at: [0, 0, 0], o: { w: 8, d: 8, h: 4 } },
        { p: 'block', at: [0, y, 0], o: { w: 4, d: 4, h: 2 } },
      ],
    });
    expect(hangs(tower(4))).toEqual([]);
    expect(hangs(tower(4.5)).map((h) => h.name)).toEqual(['wall']);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GOLDEN_FILE, hashOf, type Goldens } from '../../scripts/builder/goldens';
import { fromText, recipeText } from '../../src/builder/text';
import { COLOURS } from '../../src/models/kit/colours';
import { PIECES } from '../../src/models/kit/pieces';
import { readRecipe, type Use } from '../../src/models/kit/recipe';

/**
 * Nothing a player built may ever change by itself. If one of these fails, a piece makes something else than it did
 * of the same settings: see "What may and may not change" in src/models/kit/piece.ts, and add a setting or a piece.
 */
const golden = JSON.parse(readFileSync(GOLDEN_FILE, 'utf8')) as Goldens;

describe('what players have built', () => {
  it('is made of the same triangles as ever: every piece, and twenty whole buildings', () => {
    const changed = [...Object.entries(golden.pieces), ...Object.entries(golden.built)]
      .filter(([, g]) => hashOf(g.text) !== g.hash)
      .map(([id]) => id);
    expect(changed).toEqual([]);
    expect(Object.keys(golden.built).length).toBe(20);
  });

  it('covers every piece and colour there is (npx tsx scripts/builder/golden.ts adds new ones)', () => {
    expect([...PIECES.keys()].filter((id) => !golden.pieces[id])).toEqual([]);
    expect(Object.keys(COLOURS).filter((c) => !golden.colours[c])).toEqual([]);
    expect({ ...COLOURS }).toMatchObject(golden.colours);
  });

  it('has every setting and every colour written out, so what is usual can move', () => {
    for (const g of Object.values(golden.built)) {
      const kept = JSON.parse(g.text) as { paint: object; pieces: Use[] };
      expect(Object.keys(kept.paint).length).toBeGreaterThanOrEqual(19);
      // Were every default another, it would still be the same building.
      const moved = readRecipe(kept).recipe!;
      for (const [i, u] of kept.pieces.entries()) expect(moved.pieces[i]!.o, u.p).toEqual(u.o ?? {});
      for (const u of kept.pieces)
        expect(
          Object.keys(PIECES.get(u.p)!.params).filter((k) => !(k in (u.o ?? {}))),
          u.p,
        ).toEqual([]);
      expect(recipeText(fromText(g.text)!)).toBe(g.text);
    }
  });
});

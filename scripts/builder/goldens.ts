import { createHash } from 'node:crypto';
import { STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import { fromText, recipeText } from '../../src/builder/text';
import { COLOURS } from '../../src/models/kit/colours';
import { PIECES } from '../../src/models/kit/pieces';
import { buildRecipe, readSettings, type Recipe } from '../../src/models/kit/recipe';

/** What players' buildings are held to (tests/builder/golden.test.ts): every piece, and a few whole buildings. */
export interface Goldens {
  colours: Record<string, string>;
  /** Each piece at the settings it had by default when it was new: a building of that piece alone, and its hash. */
  pieces: Record<string, { text: string; hash: string }>;
  built: Record<string, { text: string; hash: string }>;
}

export const GOLDEN_FILE = 'tests/fixtures/builder/golden.json';

/** A building's triangles in millimetres, by part, role and colour, and what goes round of it. */
export function hashOf(text: string): string {
  const h = createHash('sha256');
  for (const p of buildRecipe(fromText(text)!)) {
    h.update(`${p.name}|${p.role}|${p.own ?? ''}|${p.group ?? ''}|`);
    if (p.turn) h.update(`${JSON.stringify(p.turn)}|`);
    h.update(p.tris.map((v) => Math.round(v * 1000) || 0).join());
  }
  return h.digest('hex').slice(0, 16);
}

/** They as the kit makes them today. */
export function goldensNow(): Goldens {
  const out: Goldens = { colours: { ...COLOURS }, pieces: {}, built: {} };
  const keep = (r: Recipe) => {
    const text = recipeText(r);
    return { text, hash: hashOf(text) };
  };
  for (const [id, p] of PIECES)
    out.pieces[id] = keep({
      v: 1,
      id: 'mine',
      name: '',
      w: 48,
      d: 48,
      pieces: [{ p: id, at: [0, 0, 0], o: readSettings(p, {}) }],
    });
  for (const s of STARTS) out.built[s.id] = keep(s.recipe);
  for (let i = 0; i < 8; i++) {
    const r = surprise(i);
    out.built[`surprise-${r.name.toLowerCase().replace(/ /g, '-')}`] = keep(r);
  }
  return out;
}

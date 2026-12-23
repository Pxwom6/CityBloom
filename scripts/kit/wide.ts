// The recipes whose sites are wider than a recipe may be for now (RECIPE_LIMITS.side, 48 m): the university, the
// garden expo and the convention centre. They wait in src/models/recipes/wide, out of the designs file's way, and
// their model files are made here all the same.
// Usage: npx tsx scripts/kit/wide.ts [id …]     writes assets/models/next/<id>.glb
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recipeGlb } from '../../src/models/kit/glb';
import { PIECES } from '../../src/models/kit/pieces';
import { buildRecipe, readSettings, SNAP, triangles, type Recipe } from '../../src/models/kit/recipe';
import { NEXT_MODELS_DIR } from '../lib/modelPipeline';
import { RECIPES_DIR } from './recipes';

export const WIDE_DIR = join(RECIPES_DIR, 'wide');

/** What is wrong with a recipe that `readRecipe` would say of a smaller one. */
export function problemsOf(r: Recipe): string[] {
  const out: string[] = [];
  r.pieces.forEach((u, i) => {
    const what = `${r.id}, piece ${i + 1} (${u.p})`;
    const piece = PIECES.get(u.p);
    if (!piece) return void out.push(`${what}: the kit has none`);
    const read = readSettings(piece, u.o);
    for (const [k, v] of Object.entries(u.o ?? {}))
      if (read[k] !== v) out.push(`${what}: ${k} ${String(v)} becomes ${String(read[k])}`);
    for (const v of u.at)
      if (Math.abs(v / SNAP - Math.round(v / SNAP)) > 1e-6) out.push(`${what}: ${v} is between steps`);
    if (Math.abs(u.at[0]) > r.w / 2 || Math.abs(u.at[2]) > r.d / 2) out.push(`${what}: outside the lot`);
  });
  return out;
}

export async function loadWide(ids: string[] = []): Promise<Recipe[]> {
  const out: Recipe[] = [];
  for (const f of readdirSync(WIDE_DIR).filter((f) => f.endsWith('.ts'))) {
    if (ids.length && !ids.includes(f.replace(/\.ts$/, ''))) continue;
    const r = ((await import(pathToFileURL(join(WIDE_DIR, f)).href)) as { default: Recipe }).default;
    const wrong = problemsOf(r);
    if (wrong.length) throw new Error(wrong.join('\n'));
    out.push(r);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync(NEXT_MODELS_DIR, { recursive: true });
  for (const r of await loadWide(process.argv.slice(2))) {
    const bytes = recipeGlb(r);
    writeFileSync(join(NEXT_MODELS_DIR, `${r.id}.glb`), bytes);
    console.log(
      `${r.id}.glb: ${r.name}, ${r.pieces.length} pieces, ${triangles(buildRecipe(r))} triangles, ${(bytes.length / 1024).toFixed(0)} KB, recipe ${(JSON.stringify(r).length / 1024).toFixed(1)} KB`,
    );
  }
}

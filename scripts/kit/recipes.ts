// The building recipes (src/models/recipes, one file a building, named as its model file) as a list,
// each read through the kit's own check, as a stranger's would be.
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readRecipe, type Recipe } from '../../src/models/kit/recipe';

export const RECIPES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../src/models/recipes');

export async function loadRecipes(ids: string[] = []): Promise<Recipe[]> {
  const files = readdirSync(RECIPES_DIR)
    .filter((f) => f.endsWith('.ts'))
    .sort();
  const out: Recipe[] = [];
  for (const f of files) {
    const id = f.replace(/\.ts$/, '');
    if (ids.length && !ids.includes(id)) continue;
    const mod = (await import(pathToFileURL(join(RECIPES_DIR, f)).href)) as { default: Recipe };
    const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(mod.default)));
    if (!recipe || notes.length) throw new Error(`${f}: ${notes.join('; ')}`);
    if (recipe.id !== id) throw new Error(`${f} holds the recipe of ${recipe.id}`);
    out.push(recipe);
  }
  const missing = ids.filter((id) => !out.some((r) => r.id === id));
  if (missing.length) throw new Error(`no recipe for ${missing.join(', ')}`);
  return out;
}

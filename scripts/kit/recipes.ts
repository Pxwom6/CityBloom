// The building recipes (src/models/recipes, one file a building, named as its model file) as a list,
// each read through the kit's own check, as a stranger's would be.
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readRecipe, type Recipe } from '../../src/models/kit/recipe';

export const RECIPES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../src/models/recipes');

/** Recipes as their files hold them, by file name, read through the kit's check; and what is wrong with the rest. */
export function readRecipes(files: Record<string, unknown>): { recipes: Recipe[]; problems: string[] } {
  const recipes: Recipe[] = [];
  const problems: string[] = [];
  for (const f of Object.keys(files).sort()) {
    const id = f.replace(/\.ts$/, '');
    const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(files[f] ?? null)));
    if (!recipe || notes.length) problems.push(`${f}: ${notes.join('; ')}`);
    else if (recipe.id !== id) problems.push(`${f} holds the recipe of ${recipe.id}`);
    else recipes.push(recipe);
  }
  return { recipes, problems };
}

export async function loadRecipes(ids: string[] = []): Promise<Recipe[]> {
  const files: Record<string, unknown> = {};
  for (const f of readdirSync(RECIPES_DIR).filter((f) => f.endsWith('.ts'))) {
    if (ids.length && !ids.includes(f.replace(/\.ts$/, ''))) continue;
    files[f] = ((await import(pathToFileURL(join(RECIPES_DIR, f)).href)) as { default: unknown }).default;
  }
  const { recipes, problems } = readRecipes(files);
  if (problems.length) throw new Error(problems.join('\n'));
  const missing = ids.filter((id) => !recipes.some((r) => r.id === id));
  if (missing.length) throw new Error(`no recipe for ${missing.join(', ')}`);
  return recipes;
}

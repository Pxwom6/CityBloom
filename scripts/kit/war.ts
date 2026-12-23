// The war buildings of the kit: their recipes are in src/models/recipes/war, apart from the city's (a peaceful city
// never downloads them), and their model files in assets/models/next/war. Built with everything else by
// `npx tsx scripts/kit/build.ts`; `MODELS_NEXT=1` shows them in a city with war on.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { BakedModel } from '../../src/models/baked';
import { inspectModel, type ModelReport } from '../../src/models/check';
import { makeDesign } from '../../src/models/kit/design';
import { recipeGlb } from '../../src/models/kit/glb';
import { RECIPE_LIMITS, type Recipe } from '../../src/models/kit/recipe';
import { targetOf } from '../../src/models/spec';
import { skylineOf } from '../lib/designPipeline';
import { readBudgets, readWarSites } from '../lib/modelPipeline';
import { RECIPES_DIR, readRecipes } from './recipes';
import { problemsOf } from './wide';

export const WAR_RECIPES_DIR = join(RECIPES_DIR, 'war');
/** Triangles each earlier war model has on the skyline (scripts/kit/skylines.ts writes it). */
export const WAR_SKYLINES = 'scripts/kit/skylines-war.json';

/**
 * War recipes as their files hold them, by file name. One on a site wider than a recipe may be (`RECIPE_LIMITS.side`:
 * the airfield, the naval yard, the proving ground) is checked piece by piece instead of read, until the limit is up.
 */
export function readWarRecipes(files: Record<string, unknown>): { recipes: Recipe[]; problems: string[] } {
  const small: Record<string, unknown> = {};
  const wide: Recipe[] = [];
  const problems: string[] = [];
  for (const [f, data] of Object.entries(files)) {
    const r = data as Recipe;
    if (Array.isArray(r?.pieces)) problems.push(...problemsOf(r));
    if (Math.max(r?.w, r?.d) > RECIPE_LIMITS.side) {
      if (`${r.id}.ts` !== f) problems.push(`${f} holds the recipe of ${r.id}`);
      wide.push(r);
    } else small[f] = data;
  }
  const read = readRecipes(small);
  return {
    recipes: [...read.recipes, ...wide].sort((a, b) => (a.id < b.id ? -1 : 1)),
    problems: [...read.problems, ...problems],
  };
}

export const warRecipeIds = (): string[] =>
  existsSync(WAR_RECIPES_DIR)
    ? readdirSync(WAR_RECIPES_DIR)
        .filter((f) => f.endsWith('.ts'))
        .map((f) => f.replace(/\.ts$/, ''))
        .sort()
    : [];

export async function loadWar(ids: string[] = []): Promise<Recipe[]> {
  const files: Record<string, unknown> = {};
  for (const id of warRecipeIds()) {
    if (ids.length && !ids.includes(id)) continue;
    const m = (await import(pathToFileURL(join(WAR_RECIPES_DIR, `${id}.ts`)).href)) as { default: unknown };
    files[`${id}.ts`] = m.default;
  }
  const { recipes, problems } = readWarRecipes(files);
  if (problems.length) throw new Error(problems.join('\n'));
  return recipes;
}

export const readWarSkylines = (root = '.'): Record<string, number> =>
  JSON.parse(readFileSync(resolve(root, WAR_SKYLINES), 'utf8')) as Record<string, number>;

/** What the game draws of a war recipe: its parts at every distance, its pits, its skyline within its budget. */
export function makeWarDesign(r: Recipe, skylines: Record<string, number>): BakedModel {
  const t = targetOf(r.id)!;
  return makeDesign(r, {
    kind: t.kind,
    def: t.def,
    design: t.design,
    skyline: skylineOf(r.id, skylines) || undefined,
    war: true,
  });
}

/** Every war recipe checked as its model file, and those that pass made into what the game draws. */
export function buildWarDesigns(
  recipes: readonly Recipe[],
  root = '.',
): { reports: ModelReport[]; models: BakedModel[] } {
  const [budgets, sites, skylines] = [readBudgets(root), readWarSites(root), readWarSkylines(root)];
  const reports: ModelReport[] = [];
  const models: BakedModel[] = [];
  for (const r of recipes) {
    const { report } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets, sites);
    reports.push(report);
    if (report.ok) models.push(makeWarDesign(r, skylines));
  }
  return { reports, models };
}

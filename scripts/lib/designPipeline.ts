// Node side of the kit's buildings: their recipes (src/models/recipes) checked as model files, made into designs
// with the very code the player's device makes them with, and packed as recipes into the small file the game
// fetches (src/models/kit/pack.ts). A recipe that fails is left out: its building keeps the look it has.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeModels, encodeModels } from '../../src/models/codec';
import { inspectModel, type ModelReport } from '../../src/models/check';
import { makeDesign } from '../../src/models/kit/design';
import { recipeGlb } from '../../src/models/kit/glb';
import { packDesigns, type PackedDesign } from '../../src/models/kit/pack';
import type { Recipe } from '../../src/models/kit/recipe';
import { readDesignFile, stubOf } from '../../src/models/kit/stubs';
import { targetOf } from '../../src/models/spec';
import { ANIMALS, zooId } from '../../src/data/zoo';

/** Triangles each earlier model has on the skyline (scripts/kit/skylines.ts writes it). */
export const SKYLINES = 'scripts/kit/skylines.json';
/** A kit building's skyline may have this many times the triangles of the one it takes the place of. */
export const SKYLINE_SHARE = 1.5;
/**
 * … and never fewer than this: the old corner shops have twenty and the old flats a hundred, too few for walls,
 * roofs and rows of windows. What tells too little for what it costs is left out anyway (`TELLS_SKY` in
 * src/models/bake.ts), so few designs come near it: by what real cities wear a skyline has 1.2 to 1.3 times the
 * triangles it had.
 */
export const SKYLINE_LEAST = 320;

/** Buildings that never had a model before the kit's: each may have on the skyline what one its size had. */
const FIRST_OF_THEIR_KIND: Readonly<Record<string, string>> = {
  ...Object.fromEntries(['zoogate', ...ANIMALS.map(zooId)].map((id) => [id, 'park_large'])),
  zookeeper: 'plaza',
  zoosnacks: 'plaza',
  dighall: 'conservatory',
  digtram: 'conservatory',
  digbones: 'conservatory',
  digship: 'conservatory',
  digteapot: 'conservatory',
  mayorhouse: 'park_small',
};

export function readSkylines(root = '.'): Record<string, number> {
  const was = JSON.parse(readFileSync(join(root, SKYLINES), 'utf8')) as Record<string, number>;
  for (const [id, like] of Object.entries(FIRST_OF_THEIR_KIND)) was[id] ??= was[like]!;
  return was;
}

/**
 * The most triangles a design may have on the skyline: by the model it takes the place of, or, one more of a type than
 * there were models, by that type's first (as `budgetFor` does close up); 0 for one of no type that had any.
 */
export const skylineOf = (id: string, was: Record<string, number>): number => {
  const had = was[id] ?? was[id.replace(/-\d+$/, '')];
  return had ? Math.max(SKYLINE_LEAST, Math.floor(had * SKYLINE_SHARE)) : 0;
};

export const keyOf = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('base64url').slice(0, 7);

export interface DesignBuild {
  reports: ModelReport[];
  designs: PackedDesign[];
  /** The file the game fetches; empty when there is nothing to put in it. */
  bytes: Uint8Array;
}

/** `check` false takes every recipe as it comes (the stand-ins of scripts/kit/standins.ts). */
export function buildDesigns(
  recipes: readonly Recipe[],
  budgets: Map<string, number>,
  skylines: Record<string, number>,
  check = true,
): DesignBuild {
  const reports: ModelReport[] = [];
  const designs: PackedDesign[] = [];
  for (const recipe of recipes) {
    const { report } = inspectModel(recipeGlb(recipe), `${recipe.id}.glb`, budgets);
    const target = targetOf(recipe.id);
    if (check) {
      const fp = report.footprint;
      if (fp && (fp.w !== recipe.w || fp.d !== recipe.d))
        report.errors.push(`stands on ${fp.w} × ${fp.d} m, but its recipe says ${recipe.w} × ${recipe.d} m`);
      report.ok = !report.errors.length;
      reports.push(report);
      if (!report.ok) continue;
    }
    if (!target || (target.kind === 'civic' && target.war))
      throw new Error(`${recipe.id} is no building of ours`);
    const skyline = skylineOf(recipe.id, skylines);
    const info = { kind: target.kind, def: target.def, design: target.design, skyline: skyline || undefined };
    const bytes = encodeModels([makeDesign(recipe, info)]);
    const made = decodeModels(bytes)[0]!;
    if (skyline && made.counts.sky > skyline)
      report.warnings.push(`${made.counts.sky} triangles on the skyline, over the ${skyline} it may have`);
    designs.push({ recipe, target, skyline, made, key: keyOf(bytes) });
  }
  const bytes = designs.length ? packDesigns(designs) : new Uint8Array(0);
  // What the page knows of a design before it is made has to be what it turns out to be, to the last bit.
  if (designs.length) {
    const file = readDesignFile(bytes);
    designs.forEach(({ made, target }, i) => {
      const stub = stubOf(file, i, target);
      for (const k of ['id', 'kind', 'def', 'design', 'w', 'd', 'h', 'over', 'party', 'colors'] as const)
        if (JSON.stringify(stub[k]) !== JSON.stringify(made[k]))
          throw new Error(
            `${made.id}: known as ${k} ${JSON.stringify(stub[k])}, made as ${JSON.stringify(made[k])}`,
          );
    });
  }
  return { reports, designs, bytes };
}

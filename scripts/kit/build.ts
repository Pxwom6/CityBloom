// Writes the model files of the building kit's recipes (src/models/recipes): the same bytes every time. The war
// buildings' (src/models/recipes/war) go in a folder of their own beside the rest, `war` in the same place.
// Usage: npx tsx scripts/kit/build.ts [id …] [--out assets/models/next] [--check]
//   --check   write nothing; fail if a file there isn't what its recipe makes
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { recipeGlb } from '../../src/models/kit/glb';
import { buildRecipe, triangles } from '../../src/models/kit/recipe';
import { NEXT_MODELS_DIR } from '../lib/modelPipeline';
import { loadRecipes } from './recipes';
import { loadWar, warRecipeIds } from './war';

const argv = process.argv.slice(2);
const check = argv.includes('--check');
const at = argv.indexOf('--out');
const out = at >= 0 ? argv[at + 1]! : NEXT_MODELS_DIR;
const ids = argv.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1));

const forWar = warRecipeIds();
const cityIds = ids.filter((id) => !forWar.includes(id));
const war = ids.length > cityIds.length || !ids.length ? await loadWar(ids) : [];
const city = cityIds.length || !ids.length ? await loadRecipes(cityIds) : [];

let stale = 0;
for (const r of [...city, ...war]) {
  const bytes = recipeGlb(r);
  const dir = war.includes(r) ? join(out, 'war') : out;
  if (!check) mkdirSync(dir, { recursive: true });
  const file = join(dir, `${r.id}.glb`);
  if (check) {
    if (!existsSync(file) || !Buffer.from(bytes).equals(readFileSync(file))) {
      console.log(`${file} isn't what its recipe makes: run npx tsx scripts/kit/build.ts ${r.id}`);
      stale++;
    }
    continue;
  }
  writeFileSync(file, bytes);
  const parts = buildRecipe(r);
  console.log(
    `${file}: ${r.name}, ${r.pieces.length} pieces, ${parts.length} parts, ${triangles(parts)} triangles, ${(bytes.length / 1024).toFixed(0)} KB, recipe ${(JSON.stringify(r).length / 1024).toFixed(1)} KB`,
  );
}
if (stale) process.exitCode = 1;

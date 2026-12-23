// Writes scripts/kit/skylines.json: how many triangles each model in assets/models has on the skyline (and
// skylines-war.json: each war building in assets/models/war). A kit building that takes a model's place may
// have some more (SKYLINE_SHARE in scripts/lib/designPipeline.ts). Run it again
// before a model leaves assets/models for good, never after.
// Usage: npx tsx scripts/kit/skylines.ts
import { writeFileSync } from 'node:fs';
import { buildModels, buildWarModels } from '../lib/modelPipeline';
import { SKYLINES } from '../lib/designPipeline';
import { WAR_SKYLINES } from './war';

for (const [file, models] of [
  [SKYLINES, buildModels().models],
  [WAR_SKYLINES, buildWarModels().models],
] as const) {
  const lines = models.map((m) => `  ${JSON.stringify(m.id)}: ${m.counts.sky}`);
  writeFileSync(file, `{\n${lines.join(',\n')}\n}\n`);
  console.log(`${file}: ${models.length} models`);
}

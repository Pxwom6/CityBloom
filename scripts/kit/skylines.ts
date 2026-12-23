// Writes scripts/kit/skylines.json: how many triangles each model in assets/models has on the skyline. A kit
// building that takes a model's place may have some more (SKYLINE_SHARE in scripts/lib/designPipeline.ts). Run it again
// before a model leaves assets/models for good, never after.
// Usage: npx tsx scripts/kit/skylines.ts
import { writeFileSync } from 'node:fs';
import { buildModels } from '../lib/modelPipeline';
import { SKYLINES } from '../lib/designPipeline';

const { models } = buildModels();
const lines = models.map((m) => `  ${JSON.stringify(m.id)}: ${m.counts.sky}`);
writeFileSync(SKYLINES, `{\n${lines.join(',\n')}\n}\n`);
console.log(`${SKYLINES}: ${models.length} models`);

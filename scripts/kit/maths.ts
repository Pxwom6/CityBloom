/**
 * Gives the kit's shelves and recipes the shared maths (src/models/maths.ts) for the engine's own, which differs in
 * its last bit from browser to browser: a shelf written with `Math.sin` and `Math.hypot` needs only this run once.
 *
 *   npx tsx scripts/kit/maths.ts [file …]     (every shelf and recipe if none is named)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SHARED = /\bMath\.(sin|cos|tan|asin|atan2|hypot)\(/g;
const FROM = /import \{([^}]*)\} from '(?:\.\.\/)+maths';\n/;

/** The same source with the shared maths in place of the engine's. `up`: the way from it to src/models. */
export function sharedMaths(source: string, up = '../../'): string {
  const used = [...source.matchAll(SHARED)].map((m) => m[1]!);
  if (!used.length) return source;
  const had = (FROM.exec(source)?.[1] ?? '').split(',').flatMap((s) => s.trim() || []);
  const names = [...new Set([...had, ...used])].sort().join(', ');
  return `import { ${names} } from '${up}maths';\n${source.replace(FROM, '').replace(SHARED, '$1(')}`;
}

if (process.argv[1]?.endsWith('maths.ts')) {
  const shelves = 'src/models/kit/shelves';
  const recipes = 'src/models/recipes';
  const all = [shelves, recipes].flatMap((dir) => readdirSync(dir).map((f) => join(dir, f)));
  for (const file of process.argv.length > 2 ? process.argv.slice(2) : all) {
    const was = readFileSync(file, 'utf8');
    const now = sharedMaths(was, file.includes('/shelves/') ? '../../' : '../');
    if (now === was) continue;
    writeFileSync(file, now);
    console.log(`${file}: shared maths`);
  }
}

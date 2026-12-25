// What each built file is made of: builds the game once more with a look into every chunk, the workers' too, and
// writes per file its gzipped size, what it imports and its modules by size (docs/plans/light-feet.md).
// Usage: node scripts/dev/partsizes.mjs out.json [name of a chunk to print …]
import { rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build, loadConfigFromFile } from 'vite';

const [out, ...show] = process.argv.slice(2);
const root = process.cwd();
const { config } = await loadConfigFromFile({ command: 'build', mode: 'production' }, 'vite.config.ts');
const files = [];
const look = () => ({
  name: 'part-sizes',
  enforce: 'post',
  generateBundle(_o, bundle) {
    for (const c of Object.values(bundle)) {
      if (c.type !== 'chunk') continue;
      const total = Object.values(c.modules).reduce((n, m) => n + m.renderedLength, 0) || 1;
      const gz = gzipSync(c.code, { level: 9 }).length;
      files.push({
        file: c.fileName,
        gz,
        imports: c.imports,
        modules: Object.entries(c.modules)
          .map(([id, m]) => [id.replace(`${root}/`, ''), Math.round((m.renderedLength / total) * gz)])
          .sort((a, b) => b[1] - a[1]),
      });
    }
  },
});
const dir = 'dist-sizes';
await build({
  ...config,
  configFile: false,
  logLevel: 'error',
  build: { ...config.build, outDir: dir, sourcemap: false },
  plugins: [...config.plugins, look()],
  worker: { ...config.worker, plugins: () => [...config.worker.plugins(), look()] },
});
rmSync(dir, { recursive: true, force: true });
writeFileSync(out, JSON.stringify(files));
for (const name of show)
  for (const f of files.filter((f) => f.file.includes(name))) {
    console.log(`\n${f.file}: ${(f.gz / 1024).toFixed(1)} KB gzipped`);
    for (const [id, n] of f.modules.slice(0, 40)) console.log(`${(n / 1024).toFixed(1).padStart(7)}  ${id}`);
  }

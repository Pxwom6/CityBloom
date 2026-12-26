import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { QUIET, besideWorker, fewerPieces, fileOf, late, roomName, workersOnce } from './scripts/vite-late';
import { models } from './scripts/vite-models';
import { pwa } from './scripts/vite-pwa';

/** Which build this is, shown in Settings: the commit (CI passes BUILD_ID), else the local HEAD. */
function buildId(): string {
  if (process.env.BUILD_ID) return process.env.BUILD_ID.slice(0, 12);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
}

/** When that commit was made (s since 1970), so reports can tell which of two builds is newer (M41). */
function buildTime(): number {
  try {
    return Number(
      execSync('git log -1 --format=%ct', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim(),
    );
  } catch {
    return 0;
  }
}

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/ (the deploy workflow sets BASE_PATH);
  // `--base` on the command line wins over this.
  base: process.env.BASE_PATH || '/',
  define: { __BUILD_ID__: JSON.stringify(buildId()), __BUILD_TIME__: JSON.stringify(buildTime()) },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  worker: {
    format: 'es',
    plugins: () => [fewerPieces(), workersOnce()],
    rolldownOptions: {
      output: { codeSplitting: { includeDependenciesRecursively: false, groups: [{ name: besideWorker }] } },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 2000,
    // (A room's files are fetched by the game itself before it is imported (src/client/later.ts): the browser needn't
    // be told of them once more, room by room.)
    modulePreload: {
      resolveDependencies: (file, deps) => (/(^|\/)room-[^/]*$/.test(file) ? [] : deps),
    },
    // The game, and the owner area (phase 6): a page of its own, linked from nowhere in the game.
    rolldownOptions: {
      // (What two parts share is a file of its own, never a corner of one of them: the rooms' part fetched all of the
      // builder for a helper of the bundler's that had ended up in there. `late` stops a build where one does.)
      experimental: { chunkOptimization: { mergeCommonChunks: true, avoidRedundantChunkLoads: false } },
      treeshake: { moduleSideEffects: [{ test: QUIET, sideEffects: false }] },
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        owner: resolve(import.meta.dirname, 'owner.html'),
      },
      output: {
        codeSplitting: { includeDependenciesRecursively: false, groups: [{ name: fileOf }] },
        // The parts that come later (src/late) are known by their names, and so are the rooms; other chunks may
        // share one of them.
        chunkFileNames: (chunk) =>
          /[\\/]src[\\/]late[\\/][^\\/]+$/.test(chunk.facadeModuleId ?? '')
            ? 'assets/late-[name]-[hash].js'
            : roomName(chunk.facadeModuleId)
              ? 'assets/room-[name]-[hash].js'
              : 'assets/[name]-[hash].js',
      },
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  plugins: [models(), late(), pwa({ siteUrl: process.env.SITE_URL })],
});

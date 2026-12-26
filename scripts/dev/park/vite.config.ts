// Dev (theme park): the game's own Vite set-up with a cache of its own (worktrees share one node_modules, and two dev
// servers with one cache throw each other's files away), and no reload when a file changes in the middle of a picture.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, mergeConfig } from 'vite';
import base from '../../../vite.config';

export default mergeConfig(
  base,
  defineConfig({
    root: join(import.meta.dirname, '../../..'),
    cacheDir: join(process.env.PARK_CACHE ?? tmpdir(), 'citybloom-park-vite'),
    server: { hmr: false },
  }),
);

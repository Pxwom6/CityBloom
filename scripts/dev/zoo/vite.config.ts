import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/** For the animals' page alone: the game's code without its build steps. */
export default defineConfig({ root: resolve(import.meta.dirname, '../../..'), server: { hmr: false } });

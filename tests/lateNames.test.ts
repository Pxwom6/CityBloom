import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { build } from 'vite';
import { late } from '../scripts/vite-late';

/**
 * A browser, and the copy kept for offline play, take a file with the same name for the same file (`src/pwa/sw.js`). So
 * two versions of the game may never give one name to two different files: whoever had played the one before got the
 * menu, and no city ever opened again (the list of the late parts was written into a file that had its name already).
 */
describe('from one version of the game to the next', () => {
  let root = '';
  const put = (files: Record<string, string>) => {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, f)), { recursive: true });
      writeFileSync(join(root, f), text);
    }
  };
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'citybloom-late-'));
    // The game in small: two pages that share the file with the list, a part that comes later, and its styles.
    put({
      'index.html': '<script type="module" src="/src/main.ts"></script>',
      'owner.html': '<script type="module" src="/src/owner.ts"></script>',
      'src/main.ts': "import { list } from './later'; console.log(list()); void import('./late/town');",
      'src/owner.ts': "import { list } from './later'; console.log('owner', list());",
      'src/later.ts': "export const list = () => JSON.parse('__LATE_FILES__') as Record<string, string[]>;",
      'src/late/town.ts': "import './town.css'; export const town = 'a town';",
      'src/late/town.css': '.town { color: red; }',
    });
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  async function built(): Promise<Map<string, string>> {
    const out = await build({
      root,
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        rolldownOptions: { input: { main: join(root, 'index.html'), owner: join(root, 'owner.html') } },
      },
      plugins: [late()],
    });
    const files = (Array.isArray(out) ? out : [out]).flatMap((o) => ('output' in o ? o.output : []));
    return new Map(files.map((f) => [f.fileName, f.type === 'chunk' ? f.code : String(f.source)]));
  }
  const listOf = (files: Map<string, string>) => [...files].find(([, code]) => code.includes('{"town":['))!;

  it('a file that has changed has another name, the one with the list of the late parts too', async () => {
    const was = await built();
    expect(listOf(was)[0]).toMatch(/^assets\/later-/);
    const changes: Record<string, string>[] = [
      { 'src/late/town.ts': "import './town.css'; export const town = 'a bigger town';" },
      { 'src/late/town.css': '.town { color: blue; }' },
    ];
    let before = was;
    for (const change of changes) {
      put(change);
      const now = await built();
      expect(listOf(now)[1]).not.toBe(listOf(before)[1]);
      for (const [name, code] of now)
        if (before.has(name) && name.startsWith('assets/')) expect(before.get(name), name).toBe(code);
      before = now;
    }
  });

  it('nothing changed: every name is as it was, and there is nothing to download again', async () => {
    expect([...(await built()).keys()].sort()).toEqual([...(await built()).keys()].sort());
  });
});

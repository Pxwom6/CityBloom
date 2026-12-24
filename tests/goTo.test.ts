import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { goTo } from '../src/client/goTo';

/** Safari keeps the pages the game leaves behind it, cities and all (`src/client/goTo.ts`): it leaves none. */

it('the next page takes the place of the one it is left for', () => {
  const replace = vi.fn();
  vi.stubGlobal('location', { replace });
  goTo('/CityBloom/?load=auto');
  expect(replace).toHaveBeenCalledWith('/CityBloom/?load=auto');
  vi.unstubAllGlobals();
});

it('nothing in the game goes from page to page another way', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
    });
  const src = new URL('../src', import.meta.url).pathname;
  const other = files(decodeURIComponent(src))
    // (The owner's own page draws no city.)
    .filter((p) => !p.includes('/src/owner/'))
    .filter((p) =>
      /location\.assign\(|location\.href\s*=[^=]|location\s*=\s*[`'"]/.test(readFileSync(p, 'utf8')),
    );
  expect(other).toEqual([]);
});

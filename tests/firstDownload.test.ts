/**
 * What the page brings along before it is a page: every module `src/main.ts` needs at once, by its imports. What a
 * phone fetches to see the menu is this, so whole features don't belong in it (docs/plans/light-feet.md); each is a part
 * of its own (`src/late/`). (The city's rules are reached from everywhere, and what of them the page calls is known only
 * once the game is built: `tooEarly` in scripts/vite-late.ts looks at that.)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { QUIET } from '../scripts/vite-late';

const ROOT = join(import.meta.dirname, '..');

/** The files a source file needs before it runs: what it imports, but for types, and for what it asks for later. */
function needs(file: string): string[] {
  const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const from = /^\s*(?:import|export)\s+(type\s+)?([^'"();]*?)\s*(?:from\s*)?['"](\.[^'"]+)['"]/gm;
  const out: string[] = [];
  for (const [, type, names, path] of text.matchAll(from)) {
    // (`import { type A, type B }` is types and nothing else.)
    const inside = /^\{([\s\S]*)\}$/.exec(names!.trim())?.[1];
    const all = inside?.split(',').filter((n) => n.trim());
    if (type || (all?.length && all.every((n) => /^\s*type\s/.test(n)))) continue;
    const at = join(dirname(file), path!.replace(/\?.*$/, ''));
    const found = [at, `${at}.ts`, `${at}.tsx`, join(at, 'index.ts')].find(
      (f) => /\.tsx?$/.test(f) && existsSync(f),
    );
    if (found) out.push(found);
  }
  return out;
}

function closure(entry: string): string[] {
  const seen = new Set([join(ROOT, entry)]);
  for (const f of seen) for (const next of needs(f)) seen.add(next);
  return [...seen].map((f) => relative(ROOT, f));
}

describe('the first download', () => {
  const page = closure('src/main.ts');

  it('is read right: what the menu can’t do without is in it', () => {
    for (const f of ['src/game.ts', 'src/client/world.ts', 'src/render/renderer.ts', 'src/ui/Shell.tsx'])
      expect(page).toContain(f);
  });

  it.each([
    [
      'the theme park: its rides, its tool and its picture',
      /^src\/(seat\/|models\/park\/|(render|tools|client)\/park(?!Show|Tool\.))/,
    ],
    ['the street', /^src\/street\//],
    ['the rooms', /^src\/inside\//],
    ['the wardrobe', /^src\/look\/(clothes|heads|suits)\.ts/],
    ['the builder, and the shelves it builds from', /^src\/(builder\/|models\/(kit\/shelves|recipes)\/)/],
    ['the zoo’s animals', /^src\/render\/zoo(Animals|Herd|Pens|View)/],
    ['what is under the hill', /^src\/((render|street)\/dig\/|ui\/Dig\.|data\/dig(Words\.|s\/))/],
    [
      'the mayor’s house: its rooms, its tray, its ducks and what is said there',
      /^src\/((render|street|ui)\/home\/|data\/homeWords|home\/(homeRoom|arrange|pictures|rooms|settle|house|ride))/,
    ],
    ['a friend’s room, which only its host runs', /^relay\/room\.ts/],
  ])('has nothing of %s', (_, not) => {
    expect(page.filter((f) => not.test(f))).toEqual([]);
  });
});

describe('the city’s rules and figures', () => {
  it('do nothing when they are loaded, but for the files that say so', () => {
    const files = ['src/sim', 'src/data'].flatMap((dir) =>
      readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' })
        .filter((f) => f.endsWith('.ts'))
        .map((f) => join(ROOT, dir, f)),
    );
    // A line at the very left that is neither a declaration nor the end of one: a loop, a call, something set.
    const acts =
      /^(?:(?:for|if|while|switch|try)\b|\{|import '|(?!(?:export|import|const|let|type|interface|function|class|enum|async|declare|abstract)\b)[\w.[\]]+\s*(?:\(|\+?=))/m;
    const loud = files.filter((f) => acts.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
    expect(loud.filter((f) => QUIET.test(f)).map((f) => relative(ROOT, f))).toEqual([]);
    expect(loud.length).toBe(7);
  });
});

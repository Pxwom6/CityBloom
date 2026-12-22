import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The selectors of some style sheets, a rule's list taken apart. */
const selectors = (dir: string): string[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.css'))
    .flatMap((f) => [
      ...readFileSync(`${dir}/${f}`, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .matchAll(/([^{}]+)\{/g),
    ])
    .flatMap((m) => m[1]!.split(','))
    .map((s) => s.trim());
const classes = (selector: string): string[] => [...selector.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]!);

describe('City Life’s style sheets', () => {
  it('style nothing by a class that is another screen’s', () => {
    // The stadium's results were as wide as a quick match's results card, so their dates were off the panel's
    // edge; and a quick match's scores took on the stadium's scoreboard.
    const older = new Set(
      [...selectors('src/ui/styles'), ...selectors('src/ui/styles/menus')].flatMap(classes),
    );
    const taken = selectors('src/ui/styles/life').filter(
      (s) => /^\.[\w-]+(\s|$)/.test(s) && classes(s).every((c) => older.has(c)),
    );
    expect(taken).toEqual([]);
  });
});

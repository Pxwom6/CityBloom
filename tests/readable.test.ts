import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Words a player reads are readable: small text on the game's own surfaces at 4.5:1 or better, and
 * nothing whose words matter is faded to half strength (what an achievement asks for was 1.95:1). The
 * same is measured on screen in e2e/readable-text.spec.ts.
 */
const tokens = readFileSync('src/ui/styles/tokens.css', 'utf8');
const css = readFileSync('src/ui/styles/main.css', 'utf8');

type Rgb = [number, number, number];
/** A token's colour laid over what is behind it. */
function colour(name: string, over: Rgb = [255, 255, 255]): Rgb {
  const v = tokens.match(new RegExp(`--${name}: ([^;]+);`))![1]!;
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as Rgb;
  const [r, g, b, a] = v.match(/[\d.]+/g)!.map(Number) as [number, number, number, number];
  return [r, g, b].map((c, i) => c * a + over[i]! * (1 - a)) as Rgb;
}
const light = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: Rgb, b: Rgb) =>
  (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

/** A rule's own block in main.css. */
const rule = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) =>
      m[1]!
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split(',')
        .some((s) => s.trim() === selector),
    )
    .map((m) => m[2])
    .join('\n');

describe('readable words', () => {
  it.each(['color-text', 'color-text-muted', 'color-positive', 'color-negative', 'color-warning-text'])(
    '--%s reads on a panel and on a sunken card',
    (name) => {
      const panel = colour('color-surface');
      expect(contrast(colour(name), panel), 'panel').toBeGreaterThanOrEqual(4.5);
      expect(contrast(colour(name), colour('color-surface-sunken', panel)), 'card').toBeGreaterThanOrEqual(
        4.5,
      );
    },
  );

  it.each(['.advisors-btn .badge', '.advisors-btn .badge.urgent', '.bell .badge'])(
    'the figure on %s reads on its own colour',
    (selector) => {
      const of = (prop: string) => {
        const v = rule(selector).match(new RegExp(`(?:^|\\s)${prop}: ([^;]+);`))![1]!;
        return v === '#fff' ? ([255, 255, 255] as Rgb) : colour(v.match(/^var\(--([\w-]+)\)$/)![1]!);
      };
      expect(contrast(of('color'), of('background'))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each([
    '.achievement',
    '.policy.locked',
    '.war-group.none',
    '.research-tier.locked',
    '.supers-slot.off',
    '.atom-row.todo',
  ])('%s keeps its words at full strength', (selector) => {
    expect(rule(selector)).not.toMatch(/opacity/);
  });
});

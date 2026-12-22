import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The menu screens put white words on their own colour: the lid's small line and the big buttons. */
describe("the menus' colours", () => {
  const css = readFileSync(new URL('../src/ui/styles/menus.css', import.meta.url), 'utf8');
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };

  it('are all dark enough for white words to be read', () => {
    const tints = [...css.matchAll(/--tint(?:-deep)?: (#[0-9a-f]{6});/g)].map((m) => m[1]!);
    expect(tints.length).toBe(12);
    for (const t of tints) expect(1.05 / (luminance(t) + 0.05), t).toBeGreaterThanOrEqual(4.5);
  });
});

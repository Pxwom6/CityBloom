import { describe, expect, it } from 'vitest';
import { cardWide, pictureIn, rowsIn, trayRoom, type Screen } from '../../src/builder/room';

/** Phones held upright: with Safari's bars, and from the home screen (its island and home bar). */
const PHONES: Record<string, Screen> = {
  'iPhone in Safari': { w: 390, h: 664, top: 58, bar: 65, foot: 8, scale: 1 },
  'iPhone from the home screen': { w: 393, h: 852, top: 109, bar: 65, foot: 34, scale: 1 },
  'big iPhone in Safari': { w: 430, h: 739, top: 58, bar: 65, foot: 8, scale: 1 },
  'small iPhone in Safari': { w: 375, h: 547, top: 56, bar: 65, foot: 8, scale: 1 },
  'Pixel in Chrome': { w: 412, h: 839, top: 58, bar: 65, foot: 8, scale: 1 },
  'the smallest': { w: 320, h: 460, top: 56, bar: 65, foot: 8, scale: 1 },
  iPad: { w: 820, h: 1106, top: 58, bar: 65, foot: 8, scale: 1 },
  'big letters': { w: 390, h: 664, top: 58, bar: 70, foot: 8, scale: 1.25 },
};

describe('the tray under the building', () => {
  it.each(Object.entries(PHONES))('%s: the building keeps a window, and the tray the rest', (_, s) => {
    const { low, high } = trayRoom(s);
    const free = s.h - s.top - s.bar;
    expect(high).toBeGreaterThanOrEqual(low);
    // As it stands the building has at least half of what there is; pulled up, still a window of its own.
    expect(free - low).toBeGreaterThanOrEqual(free * 0.5 - 1);
    expect(free - high).toBeGreaterThanOrEqual(149);
    for (const px of [low, high]) {
      const rows = rowsIn(px, s);
      expect(rows).toBeGreaterThanOrEqual(1);
      // Its pictures and their words fit in the rows: 44 for the tabs, 8 over them, 6 between.
      const all = 52 * s.scale + rows * (pictureIn(px, s) + 36 * s.scale) + (rows - 1) * 6 + s.foot;
      expect(all).toBeLessThanOrEqual(px + 1);
    }
  });

  it('cuts the last card on the screen, so there are plainly more', () => {
    for (let w = 320; w <= 900; w++) {
      const card = cardWide(w, 1);
      expect(card, `${w}`).toBeGreaterThanOrEqual(76);
      const cut = ((w - 8) / (card + 6)) % 1;
      expect(cut, `${w}`).toBeGreaterThan(0.3);
      expect(cut, `${w}`).toBeLessThan(0.6);
    }
  });

  it('shows two rows on the phones people have, and more pulled up', () => {
    for (const p of [
      'iPhone in Safari',
      'iPhone from the home screen',
      'big iPhone in Safari',
      'Pixel in Chrome',
    ]) {
      const s = PHONES[p]!;
      const { low, high } = trayRoom(s);
      expect(rowsIn(low, s), p).toBe(2);
      expect(rowsIn(high, s), p).toBeGreaterThanOrEqual(3);
      // The building's view is no lower than four fifths of the screen's width.
      expect(s.h - s.top - s.bar - low, p).toBeGreaterThanOrEqual(s.w * 0.78 - 1);
    }
  });
});

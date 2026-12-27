import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { traySum } from '../scripts/lib/homePictures';
import taken from '../scripts/lib/homeTray.json';
import { HOME_KINDS } from '../src/data/homeThings';
import { pictureAt, TRAY } from '../src/home/trayPlaces';

/** The pictures the mayor's house is furnished from (docs/plans/mayors-house.md). */

it('are of the things as they are now', () => {
  // (Something looks otherwise than it did? `node scripts/dev/homepictures.mjs` takes them again.)
  expect(traySum()).toBe(taken.sum);
});

it('there is one for everything that can be bought, each in a place of its own, and they weigh little', () => {
  const places = HOME_KINDS.filter((k) => !k.old).map((k) => pictureAt(k.id).backgroundPosition);
  expect(new Set(places).size).toBe(places.length);
  expect(TRAY.ids).toHaveLength(places.length);
  const bytes = readFileSync(join(import.meta.dirname, '../src/home/tray.webp'));
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
  expect(bytes.length).toBeLessThan(70_000);
});

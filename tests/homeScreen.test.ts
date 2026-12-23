import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { homeScreenHead, LAUNCH_SCREENS, launchFile, launchPicture } from '../scripts/homeScreen';

/**
 * What an iPhone's Home Screen makes of the game: its picture (the owner's phone had a plain letter C), its
 * name, and what it opens on. How Safari behaves was found in the iOS simulator (`scripts/homeScreen.ts`);
 * this keeps the page, the manifest and the files as it wants them.
 */

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url));
/** A PNG's size, and whether it can be seen through. */
const png = (b: Buffer) => {
  expect(b.subarray(0, 8).toString('latin1')).toBe('\x89PNG\r\n\x1a\n');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), clear: b[25] === 4 || b[25] === 6 };
};
const html = read('index.html').toString();
const icon = read('public/icons/apple-touch-icon.png');

describe('on an iPhone’s Home Screen', () => {
  it('the touch icon is a whole square of the size a phone draws, and small enough to carry in the page', () => {
    // (Seen through, iOS fills it with black; it rounds the corners itself.)
    expect(png(icon)).toEqual({ width: 180, height: 180, clear: false });
    expect(icon.length).toBeLessThan(10_000);
  });

  it('the built page has the icon in it, so Safari’s sheet has nothing to wait for', () => {
    expect(html.match(/rel="apple-touch-icon"/g)).toHaveLength(1);
    const built = homeScreenHead(html, icon, '/CityBloom/');
    const links = [...built.matchAll(/<link rel="apple-touch-icon"[^>]*href="([^"]+)"/g)];
    expect(links).toHaveLength(1);
    const [, data] = links[0]![1]!.split('data:image/png;base64,');
    expect(Buffer.from(data!, 'base64').equals(icon)).toBe(true);
    expect(() => homeScreenHead('<head></head>', icon, '/')).toThrow(/apple-touch-icon/);
  });

  it('its name and how it opens', () => {
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="Citybloom"');
    expect(html).toContain('viewport-fit=cover');
    const manifest = JSON.parse(read('public/manifest.webmanifest').toString()) as {
      short_name: string;
      display: string;
      start_url: string;
      icons: { src: string; sizes: string; type: string; purpose: string }[];
    };
    expect(manifest).toMatchObject({ short_name: 'Citybloom', display: 'standalone', start_url: './' });
    for (const i of manifest.icons) {
      const { width, height, clear } = png(read(`public/${i.src}`));
      expect(`${width}x${height}`, i.src).toBe(i.sizes);
      if (i.purpose === 'maskable') expect(clear, i.src).toBe(false);
    }
  });

  it('a launch picture for every iPhone, of exactly its screen’s size, in the loading screen’s colours', () => {
    const built = homeScreenHead(html, icon, '/CityBloom/');
    for (const [w, h, ratio] of LAUNCH_SCREENS) {
      const at = built.indexOf(`/CityBloom/${launchFile(w, h, ratio)}`);
      expect(at, `${w} × ${h}`).toBeGreaterThan(0);
      expect(built.slice(at, at + 250)).toContain(
        `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio})`,
      );
    }
    expect(new Set(LAUNCH_SCREENS.map((s) => launchFile(...s))).size).toBe(LAUNCH_SCREENS.length);
    const [w, h, ratio] = LAUNCH_SCREENS.find(([w]) => w === 390)!;
    const picture = launchPicture(w * ratio, h * ratio);
    expect(png(picture)).toMatchObject({ width: 1170, height: 2532 });
    expect(picture.length).toBeLessThan(12_000);
    // Its rows and its colours, read back: the loading screen's sky at the top, its grass at the foot.
    const part = (type: string) => {
      const i = picture.indexOf(type, 0, 'latin1');
      return picture.subarray(i + 4, i + 4 + picture.readUInt32BE(i - 4));
    };
    const rows = inflateSync(part('IDAT'));
    expect(rows.length).toBe(1171 * 2532);
    const colour = (y: number) => {
      const p = rows[y * 1171 + 1]! * 3;
      return `#${part('PLTE')
        .subarray(p, p + 3)
        .toString('hex')}`;
    };
    expect([colour(0), colour(2531)]).toEqual(['#58aee3', '#8dbf67']);
    for (const c of [colour(0), colour(2531)]) expect(html).toContain(c);
  });
});

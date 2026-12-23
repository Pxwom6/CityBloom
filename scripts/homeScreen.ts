/**
 * How the game looks on an iPhone's Home Screen (Share, Add to Home Screen), written into the built page:
 *
 * - **The icon, in the page itself.** Safari's sheet fetches the touch icon when it opens, by a process of its
 *   own: not from the page, its cache or its service worker. Until it has come the sheet shows the game's first
 *   letter, with Add already lit, and an Add pressed in that moment keeps the letter for good (seen in the iOS
 *   27.2 simulator; it happened to the owner). As a `data:` address it is there from the sheet's first frame.
 * - **A launch picture for each iPhone**: the loading screen's sky and grass. Without one of the screen's exact
 *   size the game opens on black, then white. Only the one that fits is fetched, as the game is added.
 */
import { crc32, deflateSync } from 'node:zlib';

/** Every iPhone's screen since the 6s (iOS 15 and later), upright: width and height in points, and pixels a point. */
export const LAUNCH_SCREENS: readonly (readonly [width: number, height: number, ratio: number])[] = [
  [375, 667, 2], // 6s, 7, 8, SE
  [414, 736, 3], // 8 Plus
  [375, 812, 3], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 2], // XR, 11
  [414, 896, 3], // XS Max, 11 Pro Max
  [390, 844, 3], // 12, 13, 14, 16e, 17e
  [428, 926, 3], // 12 Pro Max, 13 Pro Max, 14 Plus
  [393, 852, 3], // 14 Pro, 15, 16
  [430, 932, 3], // 14 Pro Max, 15 Plus, 16 Plus
  [402, 874, 3], // 16 Pro, 17, 17 Pro, 18 Pro
  [420, 912, 3], // Air
  [440, 956, 3], // 16 Pro Max, 17 Pro Max, 18 Pro Max
];

export const launchFile = (w: number, h: number, ratio: number) =>
  `icons/launch-${w * ratio}x${h * ratio}.png`;

/** The loading screen's colours from the top of the screen (0) to its foot (1): `#boot` and `.bt-foot` in index.html. */
const SKY: readonly (readonly [at: number, colour: string])[] = [
  [0, '#58aee3'],
  [0.38, '#a5d8f2'],
  [0.62, '#e6f5f4'],
  [0.695, '#e6f5f4'],
  [0.695, '#a9d27e'],
  [1, '#8dbf67'],
];
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** The colour `t` of the way down. */
function skyAt(t: number): number[] {
  const k = Math.max(
    1,
    SKY.findIndex(([at]) => at > t),
  );
  const [[a, from], [b, to]] = [SKY[t >= 1 ? SKY.length - 2 : k - 1]!, SKY[t >= 1 ? SKY.length - 1 : k]!];
  const [p, q] = [rgb(from), rgb(to)];
  const f = b > a ? Math.min(1, (t - a) / (b - a)) : 1;
  return p.map((v, i) => Math.round(v + (q[i]! - v) * f));
}

/** The launch picture as a PNG: rows of one colour each, so a whole screen is a few kilobytes. */
export function launchPicture(width: number, height: number): Buffer {
  // At most 256 colours, a byte a pixel.
  const steps = 256;
  const palette = Buffer.from(Array.from({ length: steps }, (_, i) => skyAt(i / (steps - 1))).flat());
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++)
    rows.fill(Math.round((y / (height - 1)) * (steps - 1)), y * (width + 1) + 1, (y + 1) * (width + 1));
  const chunk = (type: string, data: Buffer) => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  // Eight bits a pixel, by palette.
  head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('PLTE', palette),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The game's page with its touch icon inside it, and a link to each launch picture. */
export function homeScreenHead(html: string, icon: Buffer, base: string): string {
  const link = /<link rel="apple-touch-icon"[^>]*>/;
  if (!link.test(html)) throw new Error('index.html has no apple-touch-icon link to fill in');
  const launch = LAUNCH_SCREENS.map(
    ([w, h, r]) =>
      `<link rel="apple-touch-startup-image" href="${base}${launchFile(w, h, r)}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" />`,
  );
  return html.replace(link, () =>
    [
      `<link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,${icon.toString('base64')}" />`,
      ...launch,
    ].join('\n    '),
  );
}

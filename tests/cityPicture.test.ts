import { describe, expect, it } from 'vitest';
import { gzipSync, strToU8 } from 'fflate';
import { pictureOf, timelapseKeyOf } from '../src/client/cityPicture';
import type { FrameRecord } from '../src/client/timelapseStore';
import type { TimelapseView } from '../src/client/timelapseThin';

/** The main menu's Continue card shows the city's own picture: the latest frame of its timelapse. */

const pack = (meta: object, state: unknown) =>
  gzipSync(strToU8(JSON.stringify({ format: 'citybloom', version: 34, meta, state })));

const frame = (view: TimelapseView, tick: number): FrameRecord => ({
  city: 'tl-a',
  view,
  tick,
  population: 1,
  bytes: 1,
  blob: new Blob([`${view}${tick}`]),
});

describe('the picture on Continue', () => {
  it('reads which timelapse is a save’s own from its details', () => {
    const meta = { cityName: 'Ashford', population: 12, timelapse: 'tl-4n6i1x1l1p35190s4r' };
    expect(timelapseKeyOf(pack(meta, { a: 1 }))).toBe(meta.timelapse);
    // A save kept unpacked (an old one, or a test's).
    expect(timelapseKeyOf(strToU8(JSON.stringify({ meta, state: {} })))).toBe(meta.timelapse);
  });

  it('finds it behind the player’s own models, and reads no further than the details', () => {
    const noise = Array.from({ length: 60_000 }, (_, i) => ((i * 7919) % 36).toString(36)).join('');
    const meta = { cityName: 'Ashford', models: [{ data: noise }], timelapse: 'tl-abc123' };
    expect(timelapseKeyOf(pack(meta, {}))).toBe('tl-abc123');
    // Something like a key in the city itself isn't its own.
    const big = Array.from({ length: 40_000 }, (_, i) => i * 7919);
    const sly = pack({ cityName: 'Ashford' }, { big, note: { timelapse: 'tl-notmine' } });
    expect(timelapseKeyOf(sly)).toBeNull();
  });

  it('has none for a city without a timelapse, a city named to look like one, or a broken save', () => {
    expect(timelapseKeyOf(pack({ cityName: 'Ashford' }, {}))).toBeNull();
    expect(timelapseKeyOf(pack({ cityName: '"timelapse":"tl-fake"' }, {}))).toBeNull();
    expect(timelapseKeyOf(pack({ cityName: 'Ashford' }, {}).subarray(0, 20))).toBeNull();
    expect(timelapseKeyOf(new Uint8Array([0x1f, 0x8b, 1, 2, 3, 4]))).toBeNull();
    expect(timelapseKeyOf(new Uint8Array())).toBeNull();
  });

  it('shows the city as it was saved, close to where it can', () => {
    const close = [frame('orbit', 100), frame('orbit', 300), frame('orbit', 900)];
    const wide = [frame('wide', 200), frame('wide', 400)];
    expect(pictureOf(close, wide, 500)?.tick).toBe(300);
    expect(pictureOf([], wide, 500)?.tick).toBe(400);
    // Saved before its first close frame.
    expect(pictureOf(close.slice(1), wide, 250)).toMatchObject({ view: 'wide', tick: 200 });
    expect(pictureOf(close, wide, 50)).toBeNull();
    expect(pictureOf([], [], 500)).toBeNull();
  });
});

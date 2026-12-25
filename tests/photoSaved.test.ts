import { describe, expect, it, vi } from 'vitest';
import { Game } from '../src/game';

const share = vi.hoisted(() => vi.fn());
vi.mock('../src/client/shareFile', () => ({ shareOrDownload: share }));

/** Photo mode's save, by its button or with Enter: the same photo, and it counts the same. */
describe('a photo saved', () => {
  it('counts for the sticker book however it was saved, unless the share sheet was closed', async () => {
    const counted: string[] = [];
    const g = Object.create(Game.prototype) as Game;
    Object.assign(g, {
      photo: { scale: 1 },
      renderer: { capture: () => ({ width: 90, height: 60, blob: Promise.resolve(new Blob(['x'])) }) },
      world: { stats: { tick: 0, cityName: 'Probe' } },
      life: { stickers: { count: (what: string) => counted.push(what) } },
      notify: () => undefined,
    });
    share.mockResolvedValueOnce('cancelled');
    expect(await g.savePhoto()).toBeNull();
    expect(counted).toEqual([]);
    share.mockResolvedValueOnce('downloaded');
    expect(await g.savePhoto()).toMatchObject({ width: 90, height: 60 });
    expect(counted).toEqual(['photos']);
  });
});

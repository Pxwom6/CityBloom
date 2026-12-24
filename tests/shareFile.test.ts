import { afterEach, describe, expect, it, vi } from 'vitest';

/** A page's share sheet and downloads, stood in for: `coarse` a finger is its main pointer. */
async function device(coarse: boolean, share: () => Promise<void>) {
  const log: string[] = [];
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }));
  // (Every device here has a touch screen: a laptop may have one too.)
  vi.stubGlobal('navigator', {
    maxTouchPoints: 10,
    canShare: (d: { files: File[] }) => d.files.length > 0,
    share: (d: { files: File[] }) => {
      log.push(`shared ${d.files[0]!.name} ${d.files[0]!.type}`);
      return share();
    },
  });
  const link = {
    href: '',
    download: '',
    click: () => log.push(`downloaded ${link.download}`),
    remove: () => 0,
  };
  vi.stubGlobal('document', { createElement: () => link, body: { appendChild: () => 0 } });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
  vi.useFakeTimers();
  vi.resetModules();
  const { shareOrDownload } = await import('../src/client/shareFile');
  const how = await shareOrDownload(new Blob(['png'], { type: 'image/png' }), 'Town.png', 'Town');
  return { how, log };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('a file handed to the player', () => {
  const saved = () => Promise.resolve();
  const no = (name: string) => () => Promise.reject(new DOMException('', name));

  it('goes to a phone’s share sheet, and a closed sheet is not taken for a saved file', async () => {
    expect(await device(true, saved)).toEqual({ how: 'shared', log: ['shared Town.png image/png'] });
    expect(await device(true, no('AbortError'))).toEqual({
      how: 'cancelled',
      log: ['shared Town.png image/png'],
    });
  });

  it('downloads where the sheet is refused', async () => {
    expect(await device(true, no('NotAllowedError'))).toEqual({
      how: 'downloaded',
      log: ['shared Town.png image/png', 'downloaded Town.png'],
    });
  });

  it('downloads on a computer, one with a touch screen too', async () => {
    expect(await device(false, saved)).toEqual({ how: 'downloaded', log: ['downloaded Town.png'] });
  });
});

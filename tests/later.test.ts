import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanStickers } from '../src/client/stickers';
import { Later } from '../src/client/later';
import { looksWorn } from '../src/client/looksWorn';
import { LOOKS } from '../src/data/looks';
import { filesOfPart } from '../scripts/vite-late';

/** The parts of the game that come after the menu (`src/client/later.ts`). */
describe('a part that comes later', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** A page's window, as far as waiting for a connection goes. */
  const page = () => {
    const heard = new Map<string, Set<() => void>>();
    vi.stubGlobal('addEventListener', (k: string, fn: () => void) =>
      heard.set(k, (heard.get(k) ?? new Set()).add(fn)),
    );
    vi.stubGlobal('removeEventListener', (k: string, fn: () => void) => heard.get(k)?.delete(fn));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    return { say: (k: string) => [...(heard.get(k) ?? [])].forEach((fn) => fn()), heard };
  };

  it('is fetched once, however often it is asked for', async () => {
    const bring = vi.fn(async () => 'here');
    const part = new Later('test', bring);
    expect(part.here).toBeNull();
    const all = await Promise.all([part.load(), part.load(), part.within(50)]);
    expect(all).toEqual(['here', 'here', 'here']);
    expect(part.here).toBe('here');
    expect(bring).toHaveBeenCalledTimes(1);
  });

  it('tries again by itself, and at once when the connection is back; whoever watches is told', async () => {
    vi.useFakeTimers();
    const { say } = page();
    let online = false;
    const bring = vi.fn(async () => {
      if (!online) throw new Error('no connection');
      return 42;
    });
    const part = new Later('test', bring);
    const told: (number | null)[] = [];
    const stop = part.watch(() => told.push(part.here));
    const came = part.load();
    await vi.advanceTimersByTimeAsync(0);
    expect(part.failed).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(bring).toHaveBeenCalledTimes(2);
    online = true;
    say('online');
    await vi.advanceTimersByTimeAsync(0);
    expect(await came).toBe(42);
    expect(part.failed).toBe(false);
    expect(told).toEqual([null, null, 42]);
    stop();
  });

  it('a page that can’t wait goes on without it, and it still comes', async () => {
    vi.useFakeTimers();
    let bring!: (v: string) => void;
    const part = new Later('test', () => new Promise<string>((done) => (bring = done)));
    const waited = part.within(5_000);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await waited).toBeNull();
    bring('late');
    await vi.advanceTimersByTimeAsync(0);
    expect(part.here).toBe('late');
  });

  it('its files are its own, those only it brings along, and their styles', () => {
    const chunk = (fileName: string, imports: string[] = [], css: string[] = [], isEntry = false) => ({
      type: 'chunk' as const,
      fileName,
      code: '',
      isEntry,
      facadeModuleId: null,
      imports,
      viteMetadata: { importedCss: new Set(css) },
    });
    const list = [
      chunk('assets/main-1.js', ['assets/three-1.js'], ['assets/main-1.css'], true),
      chunk('assets/three-1.js'),
      chunk('assets/panels-1.js', ['assets/main-1.js', 'assets/shared-1.js'], ['assets/panels-1.css']),
      chunk('assets/shared-1.js', ['assets/three-1.js'], ['assets/shared-1.css']),
    ];
    const chunks = new Map(list.map((c) => [c.fileName, c]));
    expect(filesOfPart(chunks, list[2]!)).toEqual([
      'assets/panels-1.css',
      'assets/panels-1.js',
      'assets/shared-1.css',
      'assets/shared-1.js',
    ]);
  });
});

describe('the looks worn on the main menu', () => {
  it('are those the sticker book would put on, whatever is in the record', () => {
    const won = Object.fromEntries(LOOKS.map((l, k) => [l.sticker, k + 1]));
    const records: unknown[] = [
      null,
      'nonsense',
      [],
      { won, looks: {} },
      ...LOOKS.map((l) => ({ won, looks: { [l.kind]: l.id } })),
      { won: {}, looks: { lamp: 'lamp-globe' } },
      { won: { flashPhoto: -1 }, looks: { lamp: 'lamp-globe' } },
      { won: { flashPhoto: 'yes' }, looks: { lamp: 'lamp-globe' } },
      { won, looks: { lamp: 'bench-red', car: 'no-such-look', __proto__: 'x' } },
    ];
    for (const r of records) expect(looksWorn(r)).toEqual(cleanStickers(r).looks);
  });
});

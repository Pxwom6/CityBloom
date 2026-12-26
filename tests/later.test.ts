import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanStickers } from '../src/client/stickers';
import { STALLED_MS, fetchWhole } from '../src/client/fetchWhole';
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

  it('a file two parts share is fetched for the first of them, and again only if that didn’t work out', async () => {
    vi.useFakeTimers();
    const { say } = page();
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url.split('/').pop()!);
      return new Response('x');
    });
    let broken = false;
    const part = (name: string) =>
      new Later(name, async () => {
        if (broken) throw new Error('it wouldn’t run');
        return name;
      }, ['a.js', `${name}.js`]);
    await Promise.all([part('one').load(), part('two').load()]);
    expect(asked.sort()).toEqual(['a.js', 'one.js', 'two.js']);
    await part('three').load();
    expect(asked.slice(3)).toEqual(['three.js']);
    // One that came and wouldn't run is fetched afresh, all of it.
    broken = true;
    asked.length = 0;
    const four = part('four').load();
    await vi.advanceTimersByTimeAsync(0);
    expect(asked).toEqual(['four.js']);
    broken = false;
    say('online');
    await vi.advanceTimersByTimeAsync(0);
    expect(await four).toBe('four');
    expect(asked).toEqual(['four.js', 'a.js', 'four.js']);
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

describe('one of the game’s files', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** A download that brings its bytes as the test says, and a window that can say the connection is back. */
  const download = () => {
    let more!: ReadableStreamDefaultController<Uint8Array>;
    const heard = new Set<() => void>();
    vi.stubGlobal('addEventListener', (_: string, fn: () => void) => heard.add(fn));
    vi.stubGlobal('removeEventListener', (_: string, fn: () => void) => heard.delete(fn));
    vi.stubGlobal('fetch', async (_: string, o: { signal: AbortSignal }) => {
      const body = new ReadableStream<Uint8Array>({ start: (c) => void (more = c) });
      o.signal.addEventListener('abort', () => more.error(o.signal.reason));
      return new Response(body);
    });
    const file = fetchWhole('/part.js').then(
      (b) => [...b].join(),
      (e: Error) => e.message,
    );
    return {
      file,
      heard,
      bring: (...b: number[]) => more.enqueue(new Uint8Array(b)),
      end: () => more.close(),
    };
  };

  it('is waited for as long as it keeps coming, however slowly', async () => {
    const d = download();
    for (let k = 0; k < 10; k++) {
      await vi.advanceTimersByTimeAsync(STALLED_MS - 1000);
      d.bring(k);
    }
    await vi.advanceTimersByTimeAsync(0);
    d.end();
    expect(await d.file).toBe('0,1,2,3,4,5,6,7,8,9');
    expect(d.heard.size + vi.getTimerCount()).toBe(0);
  });

  it('that has gone quiet, or was under way when the connection came back, fails, to be asked for again', async () => {
    const quiet = download();
    await vi.advanceTimersByTimeAsync(0);
    quiet.bring(1);
    await vi.advanceTimersByTimeAsync(STALLED_MS + 1000);
    expect(await quiet.file).toBe('/part.js stopped coming');
    const moved = download();
    await vi.advanceTimersByTimeAsync(0);
    [...moved.heard].forEach((fn) => fn());
    expect(await moved.file).toBe('/part.js stopped coming');
    expect(moved.heard.size).toBe(0);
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

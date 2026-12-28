import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { extraSums } from '../scripts/vite-pwa';

const SITE = 'https://game.test/';

/** The browser's caches, as the worker uses them. */
class Kept {
  readonly files = new Map<string, Response>();
  constructor(private readonly get: (url: string) => Promise<Response>) {}
  keys = () => Promise.resolve([...this.files.keys()].map((url) => ({ url })));
  match = (r: { url: string } | string) =>
    Promise.resolve(this.files.get(typeof r === 'string' ? r : r.url)?.clone());
  put = (r: { url: string } | string, res: Response) =>
    Promise.resolve(void this.files.set(typeof r === 'string' ? r : r.url, res));
  /** How the browser was told to fetch what is kept, past its own copies or with them. */
  readonly how = new Map<string, string | undefined>();
  add = async (r: { url: string; cache?: string } | string) => {
    const url = typeof r === 'string' ? r : r.url;
    this.how.set(url, typeof r === 'string' ? undefined : r.cache);
    const res = await this.get(url);
    if (!res.ok) throw new TypeError('not to be had');
    await this.put(url, res);
  };
}

/** The game's service worker (`src/pwa/sw.js`): what a device keeps from one version to the next. */
describe('what is kept for offline play', () => {
  let out: string;
  /** What the server has now. */
  let site: Record<string, string>;
  let store: Map<string, Kept>;
  let online: boolean;
  const get = async (url: string) => {
    const body = online ? site[url.slice(SITE.length)] : undefined;
    return new Response(body ?? 'no', { status: body === undefined ? 404 : 200 });
  };

  /** Put a version of the game on the server, and return its worker, installed and at work. */
  async function version(name: string, files: Record<string, string>, extras: string[]) {
    site = { ...files };
    for (const f of extras) {
      mkdirSync(join(out, f, '..'), { recursive: true });
      writeFileSync(join(out, f), files[f]!);
    }
    const on = new Map<string, (e: unknown) => void>();
    const caches = {
      keys: () => Promise.resolve([...store.keys()]),
      open: (k: string) => {
        if (!store.has(k)) store.set(k, new Kept(get));
        return Promise.resolve(store.get(k)!);
      },
      delete: (k: string) => Promise.resolve(store.delete(k)),
      match: () => Promise.resolve(undefined),
    };
    const self = {
      location: new URL(`${SITE}sw.js`),
      clients: { claim: () => Promise.resolve() },
      addEventListener: (type: string, f: (e: unknown) => void) => void on.set(type, f),
    };
    const code = readFileSync('src/pwa/sw.js', 'utf8')
      .replace("'__VERSION__'", JSON.stringify(name))
      .replace('__FILES__', JSON.stringify(Object.keys(files).filter((f) => !extras.includes(f))))
      .replace('__EXTRAS__', JSON.stringify(extraSums(out, extras)));
    const fetch = (r: { url: string }) => get(r.url);
    runInNewContext(code, { self, caches, URL, Request, Response, Headers, Uint8Array, crypto, fetch });
    const tell = async (type: string, more: object = {}) => {
      let work: Promise<unknown> = Promise.resolve();
      const wait = (p: Promise<unknown>) => (work = p);
      on.get(type)!({ waitUntil: wait, respondWith: wait, ...more });
      return work;
    };
    await tell('install');
    await tell('activate');
    /** What a page asking for a file gets, or a browser going to a page (null: left to the network). */
    const answer = async (f: string, mode?: 'navigate') => {
      const request = mode ? { method: 'GET', url: SITE + f, mode } : new Request(SITE + f);
      return (await tell('fetch', { request })) as Response | undefined;
    };
    const text = async (f: string, mode?: 'navigate') => (await answer(f, mode))?.text() ?? null;
    return Object.assign(text, { answer });
  }

  beforeEach(() => {
    out = mkdtempSync(join(tmpdir(), 'citybloom-extras-'));
    store = new Map();
    online = true;
  });
  afterEach(() => rmSync(out, { recursive: true, force: true }));

  const TOWN = 'lessons/traffic.citybloom';
  const PICTURE = 'scenarios/market.jpg';
  const files = (town: string, picture: string) => ({ 'index.html': town, [TOWN]: town, [PICTURE]: picture });

  it('a lesson opened before is the new version’s when that has another town for it, offline too', async () => {
    const one = await version('1', files('the old town', 'a picture'), [TOWN, PICTURE]);
    expect(await one(TOWN)).toBe('the old town');
    expect(await one(PICTURE)).toBe('a picture');
    const two = await version('2', files('a town made anew', 'a picture'), [TOWN, PICTURE]);
    expect([...store.keys()]).toEqual(['citybloom-2']);
    online = false;
    expect(await two(TOWN)).toBe('a town made anew');
    // What hasn't changed came along.
    expect(await two(PICTURE)).toBe('a picture');
  });

  it('what no one has opened is not fetched for the new version', async () => {
    await version('1', files('a town', 'a picture'), [TOWN, PICTURE]);
    await version('2', files('another', 'a picture'), [TOWN, PICTURE]);
    expect([...store.get('citybloom-2')!.files.keys()]).toEqual([`${SITE}index.html`]);
  });

  it('what the page has just downloaded doesn’t come a second time, and nothing old is kept', async () => {
    await version(
      '1',
      { 'index.html': 'page', 'demo.citybloom': 'town', 'assets/main-1a2b3c4d.js': 'code' },
      [],
    );
    const how = store.get('citybloom-1')!.how;
    // Asked whether it is still the same, and only fetched if not (never `default`: ten minutes old would do).
    expect(how.get(`${SITE}index.html`)).toBe('no-cache');
    expect(how.get(`${SITE}demo.citybloom`)).toBe('no-cache');
    // Named by what is in it: the browser's copy is the one.
    expect(how.get(`${SITE}assets/main-1a2b3c4d.js`)).toBe('default');
  });

  it('the game opens at any of its addresses, and the owner area is not the game', async () => {
    const go = await version('1', files('the game', 'a picture'), [TOWN, PICTURE]);
    for (const at of ['', 'index.html', '?load=auto']) expect(await go(at, 'navigate'), at).toBe('the game');
    expect(await go('owner.html', 'navigate')).toBeNull();
  });

  // Safari gave the page of the version before out again for the ten minutes GitHub Pages allows: no city opened.
  it('the page itself is asked for each time, whatever the server allows; a file named by its content is not', async () => {
    const page = { 'index.html': 'page', 'assets/main-1a2b3c4d.js': 'code' };
    const go = await version('1', page, []);
    for (const res of store.get('citybloom-1')!.files.values())
      res.headers.set('cache-control', 'max-age=600');
    const answer = await go.answer('?load=auto', 'navigate');
    expect(answer!.headers.get('cache-control')).toBe('no-cache');
    expect(answer!.status).toBe(200);
    expect(await answer!.text()).toBe('page');
    expect((await go.answer('assets/main-1a2b3c4d.js'))!.headers.get('cache-control')).toBe('max-age=600');
  });

  it('the build writes each extra down by what is in it', () => {
    writeFileSync(join(out, 'index.html'), 'page');
    mkdirSync(join(out, 'lessons'));
    writeFileSync(join(out, TOWN), 'a town');
    const sum = createHash('sha256').update('a town').digest('hex').slice(0, 16);
    expect(extraSums(out, [TOWN])).toEqual({ [TOWN]: sum });
  });
});

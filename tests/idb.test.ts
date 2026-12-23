import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeIdb, FakeKeyRange } from './fakeIdb';
import { KeptDb, committed, inStore } from '../src/client/idb';
import { MyBuildings, type StoredModel } from '../src/client/myBuildings';
import { TimelapseStore, type CityRecord } from '../src/client/timelapseStore';

/** The stores that keep their database open while the page is (`src/client/idb.ts`). */
let idb: FakeIdb;
beforeEach(() => {
  idb = new FakeIdb();
  vi.stubGlobal('indexedDB', idb);
  vi.stubGlobal('IDBKeyRange', FakeKeyRange);
});
afterEach(() => vi.unstubAllGlobals());

const kept = () => new KeptDb('test', (db) => void db.createObjectStore('things', { keyPath: 'id' }));
const put = (db: KeptDb, id: string) =>
  db.use((d) => inStore(d, 'things', 'readwrite', (s) => s.put({ id })));

describe('a database kept open', () => {
  it('is opened once, and again when the browser has dropped it', async () => {
    const db = kept();
    await put(db, 'a');
    await put(db, 'b');
    expect(idb.opened).toBe(1);
    // Safari, after the page was out of sight for a while: every change from then on was refused.
    idb.lost = 1;
    await put(db, 'c');
    await put(db, 'd');
    expect(idb.opened).toBe(2);
    expect(idb.rows('things').map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('is tried again when it wouldn’t open the first time', async () => {
    const db = kept();
    const open = idb.open.bind(idb);
    idb.open = () => {
      const req = open();
      req.onsuccess = null;
      queueMicrotask(() => {
        req.error = new DOMException('Not now', 'AbortError');
        req.onerror?.();
      });
      Object.defineProperty(req, 'onsuccess', { set: () => undefined, get: () => null });
      return req;
    };
    await expect(put(db, 'a')).rejects.toThrow('Not now');
    idb.open = open;
    await put(db, 'a');
    expect(idb.rows('things')).toHaveLength(1);
  });

  it('answers a change once it is kept, and says when it isn’t', async () => {
    const db = kept();
    idb.refuses = 'QuotaExceededError';
    await expect(put(db, 'a')).rejects.toMatchObject({ name: 'QuotaExceededError' });
    expect(idb.opened, 'a full device is no lost connection').toBe(1);
  });
});

describe('a change that fails', () => {
  it('is told for its own reason, which the browser gives as the transaction ends, not before', async () => {
    const t = { error: null as DOMException | null } as unknown as IDBTransaction & { error: DOMException };
    const done = committed(t);
    // The request's error passes the transaction by first, which has none of its own yet.
    t.onerror?.(new Event('error'));
    Object.assign(t, { error: new DOMException('Full.', 'QuotaExceededError') });
    t.onabort?.(new Event('abort'));
    await expect(done).rejects.toMatchObject({ name: 'QuotaExceededError' });
  });
});

describe('what the device has no room for', () => {
  it('leaves a building of the player’s in the game, and says that it isn’t kept', async () => {
    const mine = new MyBuildings();
    await mine.ready;
    const m = { hash: '0123456789abcdef', name: 'Hall', mine: true, added: 1 } as StoredModel;
    const unkept: string[] = [];
    const changes = vi.fn();
    mine.onUnkept = (x) => unkept.push(x.name);
    mine.onChange = changes;
    idb.refuses = 'QuotaExceededError';
    await (mine as unknown as { put(m: StoredModel): Promise<void> }).put(m);
    expect(mine.list()).toEqual([m]);
    expect(unkept).toEqual(['Hall']);
    expect(changes).toHaveBeenCalled();
  });

  it('isn’t counted among a timelapse’s frames', async () => {
    const store = new TimelapseStore();
    const rec: CityRecord = {
      id: 'c',
      name: 'C',
      startTick: 0,
      late: false,
      lastAt: 0,
      bytes: 100,
      frames: { wide: 1, orbit: 0 },
    };
    await store.putCity(rec);
    idb.refuses = 'QuotaExceededError';
    const frame = { city: 'c', view: 'wide' as const, tick: 9, population: 1, bytes: 50, blob: new Blob() };
    await expect(store.putFrame(frame, rec)).rejects.toMatchObject({ name: 'QuotaExceededError' });
    expect(rec).toMatchObject({ bytes: 100, frames: { wide: 1, orbit: 0 } });
  });
});

describe('an old city’s timelapse', () => {
  const rec = (): CityRecord => ({
    id: 'c',
    name: 'C',
    startTick: 0,
    late: false,
    lastAt: 0,
    bytes: 0,
    frames: { wide: 0, orbit: 0 },
  });
  const frame = (tick: number, view: 'wide' | 'orbit' = 'wide') => ({
    city: 'c',
    view,
    tick,
    population: 1,
    bytes: 10,
    blob: new Blob(),
  });
  const ticks = () => idb.rows('frames').map((r) => r.tick);

  it('isn’t read all over again for each new frame, and stays within its limits', async () => {
    const store = new TimelapseStore();
    const r = rec();
    for (let i = 0; i < 100; i++) await store.keep(frame(i), r, 40, 10_000);
    expect(idb.read, 'every frame it had was read for every one it took').toBeLessThan(10);
    expect(ticks().length).toBeLessThanOrEqual(40);
    // The whole life of it: the first and the newest are there, and its record says what is.
    expect(ticks()[0]).toBe(0);
    expect(ticks().slice(-3)).toEqual([97, 98, 99]);
    expect(r).toMatchObject({ frames: { wide: ticks().length }, bytes: ticks().length * 10 });
    // Opened again another day, what was kept counts.
    const next = new TimelapseStore();
    for (let i = 100; i < 130; i++) await next.keep(frame(i), r, 40, 10_000);
    expect(ticks().length).toBeLessThanOrEqual(40);
    expect(ticks()[0]).toBe(0);
    expect(r.frames.wide).toBe(ticks().length);
  });

  it('knows what it keeps after a frame it couldn’t', async () => {
    const store = new TimelapseStore();
    const r = rec();
    await store.keep(frame(1), r, 3, 10_000);
    idb.refuses = 'QuotaExceededError';
    await expect(store.keep(frame(2), r, 3, 10_000)).rejects.toMatchObject({ name: 'QuotaExceededError' });
    idb.refuses = null;
    for (let i = 3; i < 12; i++) await store.keep(frame(i), r, 3, 10_000);
    expect(ticks()).not.toContain(2);
    expect(ticks()).toContain(1);
    expect(ticks().length).toBeLessThanOrEqual(4);
    expect(r.frames.wide).toBe(ticks().length);
  });
});

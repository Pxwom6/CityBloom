import { deflateSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { packMap, unpackMap, landHash } from '../../src/client/mapPack';
import { mapFromGenerator, type MapData } from '../../src/sim/terrain/customMap';
import { startRelay } from '../local';
import { MapShelf, SHELF_LIMITS } from '../mapShelf';
import { mapShelfHttp } from '../mapShelfHttp';
import { GROUND_BYTES, MAP_CODE, MAP_WIRE, toBase64 } from '../mapWire';
import { nodeSql } from '../nodeSql';
import type { HttpRequest } from '../reportsHttp';
import type { Sql } from '../sqlStore';

/** Maps shared with a code: the shelf as it runs online, over Node's SQLite. */
const KEY = 'maps-owner-key-0123456789';
const DAY = 86_400_000;
const T = Date.UTC(2026, 11, 24, 12);
const tokenOf = (i: number) => i.toString(16).padStart(32, 'd');
const HOME = '10.0.0.1';

const flat = mapFromGenerator('m', 'lakes', 'Kev’s place', true);
/** The i-th of any number of maps, small ones: flat ground with a bump of its own. */
function mapOf(i: number): MapData {
  const heights = flat.heights.slice();
  heights[20_000 + i] = 40;
  heights[20_001 + i] = -40;
  return { ...flat, heights };
}
const packs = new Map<number, string>();
const packed = (i: number): string => {
  if (!packs.has(i)) packs.set(i, toBase64(packMap(mapOf(i))!));
  return packs.get(i)!;
};

async function shelfAt(limits: Partial<typeof SHELF_LIMITS> = {}, now = T) {
  const db = await nodeSql(':memory:');
  let reads = 0;
  const sql: Sql = {
    exec: (q, ...b) => {
      if (/^SELECT/.test(q)) reads++;
      return db.sql.exec(q, ...b);
    },
  };
  const open = (at: number) => new MapShelf(sql, at, { ...SHELF_LIMITS, ...limits });
  return { shelf: open(now), open, sql: db.sql, reads: () => reads };
}
const all = (sql: Sql) =>
  JSON.stringify(['kv', 'maps', 'hashes', 'rates'].map((t) => sql.exec(`SELECT * FROM ${t}`).toArray()));

function req(
  method: string,
  path: string,
  o: { body?: unknown; key?: string; address?: string } = {},
): HttpRequest {
  const url = new URL(`http://x${path}`);
  return {
    method,
    path: url.pathname,
    query: url.searchParams,
    header: (name) => (name === 'authorization' && o.key ? `Bearer ${o.key}` : null),
    text: () => Promise.resolve(typeof o.body === 'string' ? o.body : JSON.stringify(o.body ?? null)),
    address: o.address ?? HOME,
  };
}

describe('the shelf of shared maps', () => {
  it('gives a map a code, and the map back to whoever types it', async () => {
    const { shelf, sql } = await shelfAt();
    const r = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    expect(r.code).toMatch(MAP_CODE);
    // The rest of today, and 60 days.
    expect(new Date(r.until).toISOString()).toBe('2027-02-23T00:00:00.000Z');
    const back = shelf.look(r.code, '10.0.0.2', T);
    if (!back.ok) throw new Error(back.kind);
    expect(back).toEqual({ ok: true, map: packed(0), until: r.until });
    const map = unpackMap(new Uint8Array(Buffer.from(back.map, 'base64')))!;
    expect(landHash(map)).toBe(landHash(mapOf(0)));
    // Nothing kept says who shared it, or anything they wrote.
    expect(all(sql)).not.toContain(tokenOf(1));
    expect(all(sql)).not.toContain(HOME);
    expect(all(sql)).not.toContain('Kev');
  });

  it('gives the same land the same code, from anybody, at no cost', async () => {
    const { shelf } = await shelfAt();
    const a = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    const rows = shelf.rowsWritten;
    for (let i = 0; i < 12; i++)
      expect(await shelf.share({ token: tokenOf(i), map: packed(0) }, `10.0.1.${i}`, T + i)).toEqual(a);
    expect(shelf.rowsWritten).toBe(rows);
    expect(shelf.usage(T)).toMatchObject({ kept: 1, today: 1 });
  });

  it('refuses what isn’t a map, writing nothing', async () => {
    const { shelf } = await shelfAt();
    const good = Buffer.from(packed(0), 'base64');
    const other = (f: (b: Buffer) => void) => {
      const b = Buffer.from(good);
      f(b);
      return b.toString('base64');
    };
    const under = (ground: Uint8Array) =>
      Buffer.concat([good.subarray(0, 60), deflateSync(ground, { level: 9 })]).toString('base64');
    const token = tokenOf(1);
    const bad: unknown[] = [
      null,
      'hello',
      [],
      {},
      { token, map: 7 },
      { token: 'me', map: packed(0) },
      { map: packed(0) },
      { token, map: '' },
      { token, map: 'not base64!' },
      { token, map: Buffer.from('<script>alert(1)</script>'.repeat(20)).toString('base64') },
      { token, map: other((b) => (b[0] = 0)) },
      { token, map: other((b) => (b[4] = 99)) },
      { token, map: other((b) => b.writeDoubleLE(1e12, 8)) },
      { token, map: `${'A'.repeat(MAP_WIRE.chars)}AAAA` },
      // Not somewhere to keep files, nor words: a map's head with something else under it, or after it.
      {
        token,
        map: Buffer.concat([good.subarray(0, 60), Buffer.from('my diary '.repeat(500))]).toString('base64'),
      },
      { token, map: Buffer.concat([good, Buffer.from('meet me behind the shop')]).toString('base64') },
      { token, map: under(new Uint8Array(60_000_000)) },
      { token, map: under(new Uint8Array(GROUND_BYTES)) },
    ];
    for (const [i, raw] of bad.entries())
      expect(await shelf.share(raw, `10.0.2.${i}`, T), String(i)).toEqual({ ok: false, kind: 'bad' });
    expect(shelf.rowsWritten).toBe(0);
  });

  it('stops a device, an address and everybody at the day’s cap, and opens again the next day', async () => {
    const { shelf, open } = await shelfAt({ shares: { rate: 1000, burst: 1000 } });
    let n = 0;
    const share = (device: number, address: string, at = T, on = shelf) =>
      on.share({ token: tokenOf(device), map: packed(n++) }, address, at);
    for (let i = 0; i < SHELF_LIMITS.perDevice; i++) expect((await share(1, HOME)).ok).toBe(true);
    // Another network doesn't give the same device more.
    expect(await share(1, '10.9.9.9')).toEqual({ ok: false, kind: 'today' });
    // Other devices behind the same address: up to the address's cap.
    for (let i = SHELF_LIMITS.perDevice; i < SHELF_LIMITS.perAddress; i++)
      expect((await share(100 + i, HOME)).ok).toBe(true);
    expect(await share(300, HOME)).toEqual({ ok: false, kind: 'today' });
    // The whole world.
    for (let i = SHELF_LIMITS.perAddress; i < SHELF_LIMITS.perDayAll; i++)
      expect((await share(1000 + i, `10.1.${i >> 3}.1`)).ok, String(i)).toBe(true);
    expect(await share(5000, '10.5.5.5')).toEqual({ ok: false, kind: 'today' });
    expect(shelf.usage(T)).toMatchObject({ kept: 100, today: 100 });
    // Put to sleep and woken, it has forgotten none of it.
    expect(await share(5001, '10.5.5.6', T + 1000, open(T + 1000))).toEqual({ ok: false, kind: 'today' });
    expect((await share(1, HOME, T + DAY)).ok).toBe(true);
    // A map shared already still gives its code when the day is full.
    expect((await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T)).ok).toBe(true);
  });

  it('can’t be filled: a flood every day keeps no more than 61 days of it, within the rows of a day', async () => {
    const limits = { perDayAll: 4, perAddress: 4, perDevice: 4, shares: { rate: 1000, burst: 1000 } };
    const { shelf } = await shelfAt(limits);
    let most = 0;
    let rows = 0;
    // (Two hundred days: a map's last row is gone after 121.)
    for (let d = 0; d < 200; d++) {
      const now = T + d * DAY;
      const before = shelf.rowsWritten;
      // Six tries a day at new maps, and one at making the oldest last: only four of any kind are taken.
      if (d > 40) await shelf.share({ token: tokenOf(d), map: packed((d - 40) * 6) }, HOME, now);
      for (let i = 0; i < 6; i++)
        await shelf.share({ token: tokenOf(d), map: packed(d * 6 + i) }, `10.3.0.${i}`, now);
      expect(shelf.sweep(now)).toBe(true);
      rows = Math.max(rows, shelf.rowsWritten - before);
      const kept = shelf.usage(now).kept;
      most = Math.max(most, kept);
      expect(shelf.usage(now).today).toBeLessThanOrEqual(4);
    }
    expect(most).toBeLessThanOrEqual(4 * 61);
    expect(most).toBeGreaterThan(4 * 50);
    // What one map costs from first to last: about 13 rows, so the real cap's day is well within the allowance.
    expect(rows / 4).toBeLessThan(16);
    expect((rows / 4) * SHELF_LIMITS.perDayAll).toBeLessThan(SHELF_LIMITS.rowsPerDay);
  });

  it('keeps a map 60 days, says a code has run out for 60 more, then forgets it', async () => {
    const { shelf, sql } = await shelfAt();
    const r = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    expect(shelf.look(r.code, HOME, r.until - 1).ok).toBe(true);
    // (Whether or not the sweep has been round.)
    expect(shelf.look(r.code, HOME, r.until)).toEqual({ ok: false, kind: 'old' });
    expect(shelf.nextSweep(T)).toBe(Date.UTC(2026, 11, 25, 0, 1));
    expect(shelf.sweep(r.until)).toBe(true);
    expect(sql.exec('SELECT * FROM lands').toArray()).toEqual([]);
    expect(shelf.look(r.code, HOME, r.until + DAY)).toEqual({ ok: false, kind: 'old' });
    // Shared again it has the same code, for another 60 days.
    const again = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, r.until + DAY);
    expect(again).toEqual({ ok: true, code: r.code, until: r.until + 62 * DAY });
    expect(shelf.look(r.code, HOME, r.until + 2 * DAY).ok).toBe(true);
    const end = r.until + 62 * DAY + 60 * DAY;
    expect(shelf.sweep(end)).toBe(false);
    expect(shelf.look(r.code, HOME, end)).toEqual({ ok: false, kind: 'none' });
    for (const t of ['maps', 'hashes', 'lands', 'rates'])
      expect(sql.exec(`SELECT * FROM ${t}`).toArray(), t).toEqual([]);
  });

  it('never lets a map the owner took down come back, and keeps nothing of its ground', async () => {
    const { shelf, sql } = await shelfAt();
    const r = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    expect(shelf.remove(r.code, T)).toBe(true);
    expect(sql.exec('SELECT * FROM lands').toArray()).toEqual([]);
    const years = T + 1000 * DAY;
    // Nothing is left to look after, so the daily sweep stops until another map is shared.
    expect(shelf.sweep(T + DAY)).toBe(false);
    expect(shelf.sweep(years)).toBe(false);
    expect(shelf.look(r.code, HOME, years)).toEqual({ ok: false, kind: 'gone' });
    expect(await shelf.share({ token: tokenOf(2), map: packed(0) }, HOME, years)).toEqual({
      ok: false,
      kind: 'gone',
    });
  });

  it('gives a map shared again another 60 days only once it has under 30 left', async () => {
    const { shelf } = await shelfAt();
    const map = { token: tokenOf(1), map: packed(0) };
    const r = await shelf.share(map, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    expect(await shelf.share(map, HOME, T + 29 * DAY)).toEqual(r);
    expect(await shelf.share(map, HOME, T + 31 * DAY)).toEqual({ ...r, until: r.until + 31 * DAY });
  });

  it('slows whoever tries codes, and nobody else', async () => {
    const { shelf, reads } = await shelfAt();
    const r = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    const guesser = '10.6.6.6';
    const kinds: string[] = [];
    for (let i = 0; i < 2000; i++) {
      const g = shelf.look(
        `AAAA${(1000 + i)
          .toString(31)
          .toUpperCase()
          .replace(/[01ILO]/g, 'Z')
          .padStart(4, 'A')}`,
        guesser,
        T + i * 50,
      );
      kinds.push(g.ok ? 'found' : g.kind);
    }
    // A hundred seconds of it: the ten he starts with, and one each half a minute.
    expect(kinds.filter((k) => k === 'none').length).toBeLessThanOrEqual(14);
    expect(kinds).not.toContain('found');
    expect(reads()).toBeLessThan(60);
    // Not even the right one, for the moment; a mate elsewhere sees it at once.
    expect(shelf.look(r.code, guesser, T + 100_001)).toEqual({ ok: false, kind: 'busy' });
    expect(shelf.look(r.code, '10.7.7.7', T + 100_001).ok).toBe(true);
    expect(shelf.look(r.code, guesser, T + 160_000).ok).toBe(true);
    // Nonsense isn't looked up.
    for (const c of ['', 'x', "' OR 1=1 --", 'K7QM2RX0', 'k7qm2rxp'])
      expect(shelf.look(c, '10.8.8.8', T), c).toEqual({ ok: false, kind: 'none' });
  });

  it('holds an address to a look every two seconds after the first twenty', async () => {
    const { shelf } = await shelfAt();
    const r = await shelf.share({ token: tokenOf(1), map: packed(0) }, HOME, T);
    if (!r.ok) throw new Error(r.kind);
    let given = 0;
    for (let i = 0; i < 600; i++) if (shelf.look(r.code, '10.4.4.4', T + i * 100).ok) given++;
    expect(given).toBeGreaterThanOrEqual(48);
    expect(given).toBeLessThanOrEqual(52);
  });

  it('stops at its rows for the day', async () => {
    const { shelf } = await shelfAt({ rowsPerDay: 20 });
    const kinds: string[] = [];
    for (let i = 0; i < 5; i++) {
      const r = await shelf.share({ token: tokenOf(i), map: packed(i) }, `10.2.0.${i}`, T);
      kinds.push(r.ok ? 'ok' : r.kind);
    }
    expect(kinds).toEqual(['ok', 'ok', 'ok', 'today', 'today']);
    expect(shelf.rowsWritten).toBeLessThan(35);
  });
});

describe('shared maps over HTTP', () => {
  it('are shared, opened and refused in words', async () => {
    const { shelf } = await shelfAt();
    const say = (r: HttpRequest, now = T) => mapShelfHttp(r, shelf, KEY, now);
    const shared = await say(req('POST', '/maps', { body: { token: tokenOf(1), map: packed(0) } }));
    expect(shared!.status).toBe(200);
    const { code, until } = shared!.json as { code: string; until: number };
    expect(await say(req('GET', `/maps/${code}`))).toEqual({ status: 200, json: { map: packed(0), until } });
    expect(await say(req('GET', '/maps/K7QM2RXP'))).toMatchObject({ status: 404, json: { kind: 'none' } });
    expect(await say(req('GET', `/maps/${code}`), until)).toMatchObject({
      status: 410,
      json: { kind: 'old' },
    });
    for (const body of ['{', '7', 'x'.repeat(SHELF_LIMITS.body + 1)])
      expect(await say(req('POST', '/maps', { body }))).toMatchObject({ status: 400, json: { kind: 'bad' } });
    expect((await say(req('GET', '/maps')))!.status).toBe(404);
    expect((await say(req('DELETE', `/maps/${code}`)))!.status).toBe(404);
    expect(await say(req('GET', '/mapsack'))).toBeNull();
    expect(await say(req('GET', '/owner/reports'))).toBeNull();
  });

  it('the owner sees them and takes one down, and nobody else can', async () => {
    const { shelf } = await shelfAt();
    const say = (r: HttpRequest, now = T) => mapShelfHttp(r, shelf, KEY, now);
    const codes: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = await shelf.share({ token: tokenOf(1), map: packed(i) }, HOME, T + i);
      if (r.ok) codes.push(r.code);
    }
    const down = { body: { action: 'delete' } };
    for (const r of [
      req('GET', '/owner/maps'),
      req('GET', `/owner/maps/${codes[0]}`, { key: 'wrong' }),
      req('POST', `/owner/maps/${codes[0]}`, { ...down, key: 'wrong' }),
    ])
      expect((await say(r))!.status).toBe(401);
    expect((await mapShelfHttp(req('GET', '/owner/maps', { key: KEY }), shelf, undefined, T))!.status).toBe(
      503,
    );
    const list = (await say(req('GET', '/owner/maps', { key: KEY })))!.json as {
      maps: { code: string; gone: boolean }[];
      usage: { kept: number };
    };
    expect(list.maps.map((m) => m.code)).toEqual([...codes].reverse());
    expect(list.usage.kept).toBe(3);
    expect((await say(req('GET', `/owner/maps/${codes[1]}`, { key: KEY })))!.json).toEqual({
      map: packed(1),
    });
    expect((await say(req('POST', `/owner/maps/${codes[1]}`, { ...down, key: KEY })))!.status).toBe(200);
    expect(await say(req('GET', `/maps/${codes[1]}`))).toMatchObject({ status: 410, json: { kind: 'gone' } });
    // The same land can't come straight back under another code.
    expect(await say(req('POST', '/maps', { body: { token: tokenOf(7), map: packed(1) } }))).toMatchObject({
      status: 410,
      json: { kind: 'gone' },
    });
    expect(await say(req('GET', `/maps/${codes[0]}`))).toMatchObject({ status: 200 });
    expect((await say(req('POST', '/owner/maps/K7QM2RXP', { ...down, key: KEY })))!.status).toBe(404);
  });

  it('are served by the local relay as by the Worker', async () => {
    const relay = await startRelay(0, null, { ownerKey: KEY });
    try {
      const at = `http://127.0.0.1:${relay.port}`;
      const res = await fetch(`${at}/maps`, {
        method: 'POST',
        headers: { 'content-type': 'text/plain', origin: 'http://localhost:4240' },
        body: JSON.stringify({ token: tokenOf(1), map: packed(0) }),
      });
      expect(res.status).toBe(200);
      const { code } = (await res.json()) as { code: string };
      const got = (await (await fetch(`${at}/maps/${code}`)).json()) as { map: string };
      expect(got.map).toBe(packed(0));
      const owner = await fetch(`${at}/owner/maps`, { headers: { authorization: `Bearer ${KEY}` } });
      expect(((await owner.json()) as { maps: unknown[] }).maps).toHaveLength(1);
      const huge = await fetch(`${at}/maps`, { method: 'POST', body: 'x'.repeat(400_000) });
      expect(huge.status).toBe(400);
    } finally {
      await relay.close();
    }
  });
});

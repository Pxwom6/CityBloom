/**
 * The shelf of maps shared with a code (docs/plans/map-codes.md), kept in a Durable Object's SQLite on the
 * free plan (`MapsObject` in `relay/worker.ts`) or Node's SQLite in the local relay. Free of Cloudflare's
 * runtime, like the submissions desk, so tests run it as it runs online.
 *
 * What it keeps: a map's ground under its code, until the day it runs out. No words: a packed map has
 * nowhere to put one (`relay/mapWire.ts`). Nothing about who shared it: a device and an address are only
 * counted for the day, hashed with a salt that goes when the day does.
 *
 * What it checks, cheaply (the pages check the rest before they draw anything): the size, the head, base64.
 *
 * It can't fill up. Only a new map, or one given another 60 days, counts against the day's 100 for
 * everyone, and nothing else makes a map live longer; so at most 100 a day for 61 days are ever kept, 0.8 GB
 * if every one were the biggest allowed.
 */
import { DailyRows, DAY_MS, TokenBucket, type RowBudget } from './limits';
import { openPacked } from './mapGround';
import { fromBase64, MAP_CODE, MAP_WIRE, makeMapCode } from './mapWire';
import { secureIndex } from './protocol';
import { safeEqual } from './reportDesk';
import { KV, LazyTables, type Sql } from './sqlStore';
import { fnv1a } from '../src/sim/hash';

export const SHELF_LIMITS = {
  /** New maps a UTC day: a device, an address (a school is one) and everyone together. */
  perDevice: 8,
  perAddress: 20,
  perDayAll: 100,
  /** How long a map lives after the day it is shared, in days; shared again with under `renew` left, as long again. */
  lifeDays: 60,
  renewDays: 30,
  /** How long the shelf goes on saying that a code has run out, after it has. */
  tellDays: 60,
  /** The whole request. */
  body: MAP_WIRE.chars + 200,
  rowsPerDay: 3_000,
  /** Looks an address may make, wrong codes among them, and shares (the same map again costs nothing but this). */
  looks: { rate: 1 / 2, burst: 20 },
  wrong: { rate: 1 / 30, burst: 10 },
  shares: { rate: 1 / 5, burst: 20 },
  /** The owner key and wrong tries, as the other desks'. */
  ownerKeyMin: 20,
  ownerTries: { rate: 1 / 60, burst: 5 },
  ownerTriesAll: { rate: 1 / 6, burst: 30 },
};

/**
 * Why a map wasn't given or taken: `none`, no such code; `old`, it has run out; `gone`, taken down by the
 * owner; `busy`, too much for now; `today`, no more today; `bad`, not a map.
 */
export type ShelfNo = 'none' | 'old' | 'gone' | 'busy' | 'today' | 'bad';

export type ShareReply = { ok: true; code: string; until: number } | { ok: false; kind: ShelfNo };
export type LookReply = { ok: true; map: string; until: number } | { ok: false; kind: ShelfNo };

/** A shared map as the owner sees it in the list. */
export interface ShelfRow {
  code: string;
  at: number;
  until: number;
  bytes: number;
  gone: boolean;
}

interface Row extends Omit<ShelfRow, 'gone'> {
  hash: string;
  gone: number;
}

const TOKEN = /^[0-9a-f]{32}$/;

async function sha256(data: Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', data.slice().buffer));
  return [...d].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class MapShelf extends LazyTables {
  private readonly budget: DailyRows;
  private readonly buckets = new Map<string, TokenBucket>();
  private readonly ownerTriesAll: TokenBucket;
  private readonly salt = `${secureIndex(0x7fff_ffff)}-${secureIndex(0x7fff_ffff)}`;

  constructor(
    sql: Sql,
    now: number,
    readonly limits = SHELF_LIMITS,
  ) {
    super(sql, {
      kv: KV,
      maps:
        '(code TEXT PRIMARY KEY, hash TEXT NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL, ' +
        'bytes INTEGER NOT NULL, gone INTEGER NOT NULL) WITHOUT ROWID',
      // The same land has the same code. (A table of its own costs what an index would.)
      hashes: '(hash TEXT PRIMARY KEY, code TEXT NOT NULL) WITHOUT ROWID',
      // The ground, apart, so that counting and listing maps never reads it.
      lands: '(code TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID',
      rates:
        '(day INTEGER NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, key)) WITHOUT ROWID',
    });
    const saved = this.get('budget');
    this.budget = new DailyRows(
      limits.rowsPerDay,
      () => this.rowsWritten,
      saved ? (JSON.parse(saved) as RowBudget) : undefined,
      now,
    );
    this.ownerTriesAll = new TokenBucket(limits.ownerTriesAll.rate, limits.ownerTriesAll.burst, now);
  }

  /** An address's bucket for one kind of asking, in memory only and under a hash. */
  private bucket(
    kind: 'looks' | 'wrong' | 'shares' | 'ownerTries',
    address: string,
    now: number,
  ): TokenBucket {
    const k = `${kind}|${fnv1a(`${this.salt}|${address}`)}`;
    let b = this.buckets.get(k);
    if (!b) {
      if (this.buckets.size > 10_000) this.buckets.clear();
      this.buckets.set(k, (b = new TokenBucket(this.limits[kind].rate, this.limits[kind].burst, now)));
    }
    return b;
  }

  private row(code: string): Row | undefined {
    return this.read<Row>('SELECT * FROM maps WHERE code = ?', code)[0];
  }

  /** Take a map and give its code, or say why not. The same land gets the code it already has. */
  async share(raw: unknown, address: string, now: number): Promise<ShareReply> {
    const no = (kind: ShelfNo): ShareReply => ({ ok: false, kind });
    if (!this.bucket('shares', address, now).take(now)) return no('busy');
    const r = raw as { token?: unknown; map?: unknown } | null;
    if (!r || typeof r !== 'object' || typeof r.token !== 'string' || !TOKEN.test(r.token)) return no('bad');
    if (typeof r.map !== 'string' || r.map.length > MAP_WIRE.chars) return no('bad');
    const bytes = fromBase64(r.map);
    if (!bytes || !openPacked(bytes)) return no('bad');
    const hash = (await sha256(bytes)).slice(0, 32);
    const day = Math.floor(now / DAY_MS);
    const known = this.read<{ code: string }>('SELECT code FROM hashes WHERE hash = ?', hash)[0]?.code;
    const had = known ? this.row(known) : undefined;
    if (had?.gone) return no('gone');
    if (had && had.until - now > this.limits.renewDays * DAY_MS)
      return { ok: true, code: had.code, until: had.until };
    // A new map, or another 60 days for an old one: counted, all in SQL, so an object put to sleep forgets none.
    this.clean(day);
    const [device, from] = await this.dayKeys(day, r.token, address);
    const today = (key: string) =>
      this.read<{ n: number }>('SELECT n FROM rates WHERE day = ? AND key = ?', day, key)[0]?.n ?? 0;
    if (
      today('all') >= this.limits.perDayAll ||
      today(from) >= this.limits.perAddress ||
      today(device) >= this.limits.perDevice ||
      this.budget.over(now)
    )
      return no('today');
    let code = had?.code ?? makeMapCode();
    while (!had && this.row(code)) code = makeMapCode();
    // The day it is shared is whole, so what the player is told is a date.
    const until = (day + 1 + this.limits.lifeDays) * DAY_MS;
    this.write(
      'INSERT INTO maps (code, hash, at, until, bytes, gone) VALUES (?, ?, ?, ?, ?, 0) ' +
        'ON CONFLICT (code) DO UPDATE SET until = excluded.until',
      code,
      hash,
      now,
      until,
      bytes.length,
    );
    this.write(
      'INSERT INTO lands (code, data) VALUES (?, ?) ON CONFLICT (code) DO UPDATE SET data = excluded.data',
      code,
      r.map,
    );
    if (!had) this.write('INSERT INTO hashes (hash, code) VALUES (?, ?)', hash, code);
    for (const key of ['all', from, device])
      this.write(
        'INSERT INTO rates (day, key, n) VALUES (?, ?, 1) ON CONFLICT (day, key) DO UPDATE SET n = n + 1',
        day,
        key,
      );
    this.put('budget', JSON.stringify(this.budget.record(now)));
    return { ok: true, code, until };
  }

  /** The map under a code, or why there is none. Writes nothing. */
  look(code: string, address: string, now: number): LookReply {
    const no = (kind: ShelfNo): LookReply => ({ ok: false, kind });
    // (Whoever has just tried ten codes that aren't there waits, before another is looked up.)
    const wrong = this.bucket('wrong', address, now);
    if (!wrong.has(now) || !this.bucket('looks', address, now).take(now)) return no('busy');
    const row = MAP_CODE.test(code) ? this.row(code) : undefined;
    if (!row) {
      wrong.take(now);
      return no('none');
    }
    if (row.gone) return no('gone');
    if (row.until <= now) return no('old');
    const map = this.read<{ data: string }>('SELECT data FROM lands WHERE code = ?', code)[0]?.data;
    return map ? { ok: true, map, until: row.until } : no('old');
  }

  /** The device's and the address's names in today's counts: hashed under a salt made on the day's first share. */
  private async dayKeys(day: number, token: string, address: string): Promise<[string, string]> {
    let salt = this.get('salt');
    if (!salt || Number(this.get('saltDay')) !== day) {
      salt = [0, 1, 2].map(() => secureIndex(0x7fff_ffff)).join('-');
      this.put('salt', salt);
      this.put('saltDay', String(day));
    }
    const name = async (s: string) => (await sha256(new TextEncoder().encode(`${salt}|${s}`))).slice(0, 32);
    return [await name(`device ${token}`), await name(`address ${address}`)];
  }

  /** The counts of days gone by, and the salt they were hashed with. */
  private clean(day: number): void {
    if (this.read('SELECT day FROM rates WHERE day < ? LIMIT 1', day).length)
      this.write('DELETE FROM rates WHERE day < ?', day);
    if (Number(this.get('saltDay') ?? day) < day) this.write("DELETE FROM kv WHERE k IN ('salt', 'saltDay')");
  }

  /** Once a day: the ground of maps that have run out, then what is left of them. Says whether to look again. */
  sweep(now: number): boolean {
    this.clean(Math.floor(now / DAY_MS));
    const tell = this.limits.tellDays * DAY_MS;
    for (const { code, hash, until } of this.read<Row>(
      // (One the owner took down keeps its two small rows for good, or it could come back.)
      'SELECT code, hash, until FROM maps WHERE until <= ? AND gone = 0',
      now,
    )) {
      if (this.read('SELECT code FROM lands WHERE code = ?', code).length)
        this.write('DELETE FROM lands WHERE code = ?', code);
      if (until + tell > now) continue;
      this.write('DELETE FROM hashes WHERE hash = ?', hash);
      this.write('DELETE FROM maps WHERE code = ?', code);
    }
    const left = (rows: string) => this.read(`SELECT 1 FROM ${rows} LIMIT 1`).length > 0;
    return left('maps WHERE gone = 0') || left('rates');
  }

  /** When the sweep should next look: early in the next UTC day. */
  nextSweep(now: number): number {
    return (Math.floor(now / DAY_MS) + 1) * DAY_MS + 60_000;
  }

  // ---- The owner -----------------------------------------------------------------------------

  owner(
    given: string | null,
    ownerKey: string | undefined,
    address: string,
    now: number,
  ): 'ok' | 'unset' | 'wrong' | 'busy' {
    const key = ownerKey?.trim() ?? '';
    if (key.length < this.limits.ownerKeyMin) return 'unset';
    // (The right key always opens it: wrong ones from elsewhere mustn't lock the owner out.)
    if (given !== null && safeEqual(given, key)) return 'ok';
    const b = this.bucket('ownerTries', address, now);
    if (!b.has(now) || !this.ownerTriesAll.has(now)) return 'busy';
    b.take(now);
    this.ownerTriesAll.take(now);
    return 'wrong';
  }

  /** The maps being kept, newest first. */
  list(now: number, limit = 200): ShelfRow[] {
    return this.read<Row>(
      'SELECT code, at, until, bytes, gone FROM maps WHERE until > ? ORDER BY at DESC LIMIT ?',
      now,
      limit,
    ).map((r) => ({ code: r.code, at: r.at, until: r.until, bytes: r.bytes, gone: !!r.gone }));
  }

  /** A map's ground for the owner, whose looks aren't counted. */
  land(code: string): string | null {
    return this.read<{ data: string }>('SELECT data FROM lands WHERE code = ?', code)[0]?.data ?? null;
  }

  /** Take a map down: its ground goes at once, its code says so, and the same land can't be shared again, ever. */
  remove(code: string, now: number): boolean {
    if (!this.row(code)) return false;
    this.write(
      'UPDATE maps SET gone = 1, until = ? WHERE code = ?',
      now + this.limits.lifeDays * DAY_MS,
      code,
    );
    this.write('DELETE FROM lands WHERE code = ?', code);
    return true;
  }

  /** What the shelf holds (the owner's status line). */
  usage(now: number): { kept: number; bytes: number; today: number; rowsToday: number; rowsPerDay: number } {
    const e = this.read<{ n: number; b: number | null }>(
      'SELECT count(*) AS n, sum(bytes) AS b FROM maps WHERE until > ? AND gone = 0',
      now,
    )[0];
    const day = Math.floor(now / DAY_MS);
    const today = this.read<{ n: number }>("SELECT n FROM rates WHERE day = ? AND key = 'all'", day)[0]?.n;
    return {
      kept: e?.n ?? 0,
      bytes: e?.b ?? 0,
      today: today ?? 0,
      rowsToday: this.budget.used(now),
      rowsPerDay: this.limits.rowsPerDay,
    };
  }
}

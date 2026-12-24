import type { ShelfNo } from '../../relay/mapShelf';
import { MAP_CODE, formatMapCode, fromBase64, toBase64 } from '../../relay/mapWire';
import type { MapData } from '../sim/terrain/customMap';
import { landHash, packMap, unpackMap } from './mapPack';
import { listMaps, readMap, type MapInfo } from './maps';
import { makeSecret } from '../../relay/protocol';

/**
 * Maps shared with a code: the page's side of the relay's shelf (`relay/mapShelf.ts`). What comes back is
 * somebody else's: `unpackMap` checks all of it before anything here says there is a map.
 */
const TOKEN_KEY = 'citybloom.mapToken';
/** A phone on a poor connection gets this long. */
const PATIENCE_MS = 20_000;

/** Why it didn't go: the shelf's reasons, and the page's own. */
export type CodeNo = ShelfNo | 'offline' | 'down' | 'damaged' | 'toobig';

/** What to tell somebody who typed a code. */
export const LOOK_WORDS: Record<CodeNo, string> = {
  none: 'No map has that code. Check it with your friend, letter by letter.',
  old: 'That code has run out: they last 60 days. Ask your friend to share the map again.',
  gone: 'That map isn’t shared any more.',
  busy: 'That was a lot of tries. Wait half a minute, then try again.',
  today: 'That was a lot of tries. Wait half a minute, then try again.',
  bad: 'No map has that code. Check it with your friend, letter by letter.',
  offline: 'You’re offline. Finding a friend’s map needs the internet; the maps you’ve kept don’t.',
  down: 'The maps can’t be reached just now. Try again in a minute.',
  damaged: 'That map won’t open here. Reload the page to get the newest game, then try again.',
  toobig: '',
};

/** What to tell somebody sharing a map. */
export const SHARE_WORDS: Record<CodeNo, string> = {
  none: 'The map couldn’t be shared. Try again in a minute.',
  old: 'The map couldn’t be shared. Try again in a minute.',
  gone: 'This map can’t be shared.',
  busy: 'That was a lot at once. Wait a few seconds, then try again.',
  today: 'That’s all the maps for today. Try again tomorrow, or send this one as a file.',
  bad: 'This map can’t have a code. Send it as a file instead.',
  offline: 'You’re offline. A code needs the internet; a file doesn’t.',
  down: 'The maps can’t be reached just now. Try again in a minute, or send this one as a file.',
  damaged: '',
  toobig: 'There’s too much drawn on this map for a code. Send it as a file instead.',
};

export type Shared = { ok: true; code: string; until: number } | { ok: false; why: CodeNo };
export type Found = { ok: true; map: MapData; until: number } | { ok: false; why: CodeNo };

export class MapCodeClient {
  constructor(
    private readonly base: string | null,
    private readonly fetcher: typeof fetch = (...a) => fetch(...a),
  ) {}

  /** This device in the day's count, and nothing else: a number of its own, made on the first share. */
  private token(): string {
    try {
      const t = localStorage.getItem(TOKEN_KEY);
      if (t && /^[0-9a-f]{32}$/.test(t)) return t;
      const made = makeSecret();
      localStorage.setItem(TOKEN_KEY, made);
      return made;
    } catch {
      return makeSecret();
    }
  }

  private async ask(
    path: string,
    init?: RequestInit,
  ): Promise<{ json: Record<string, unknown> } | { why: CodeNo }> {
    if (!this.base) return { why: 'down' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { why: 'offline' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE_MS);
    try {
      // (Never out of the browser's store: Chrome keeps a 410 for good, so a code that ran out and was shared
      // again would have run out for ever.)
      const res = await this.fetcher(`${this.base}${path}`, {
        ...init,
        cache: 'no-store',
        signal: stop.signal,
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (res.ok) return { json };
      const kind = json.kind;
      return { why: typeof kind === 'string' && Object.hasOwn(LOOK_WORDS, kind) ? (kind as CodeNo) : 'down' };
    } catch {
      return { why: 'down' };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Put a map on the shelf: its code, and until when it works. */
  async share(map: MapData): Promise<Shared> {
    const bytes = packMap(map);
    if (!bytes) return { ok: false, why: 'toobig' };
    const r = await this.ask('/maps', {
      method: 'POST',
      // JSON as text/plain: a simple request, no preflight.
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ token: this.token(), map: toBase64(bytes) }),
    });
    if ('why' in r) return { ok: false, why: r.why };
    const { code, until } = r.json;
    return typeof code === 'string' && MAP_CODE.test(code) && typeof until === 'number'
      ? { ok: true, code, until }
      : { ok: false, why: 'down' };
  }

  /** The map under a code, checked in full. */
  async find(code: string): Promise<Found> {
    const r = await this.ask(`/maps/${encodeURIComponent(code)}`);
    if ('why' in r) return { ok: false, why: r.why };
    const { map: text, until } = r.json;
    const bytes = typeof text === 'string' ? fromBase64(text) : null;
    const map = bytes && unpackMap(bytes);
    return map ? { ok: true, map, until: Number(until) || 0 } : { ok: false, why: 'damaged' };
  }
}

/** The address that opens a map: the game with the code in it. */
export const mapLink = (code: string): string =>
  `${location.origin}${location.pathname}?mapcode=${formatMapCode(code)}`;

/** A map of the player's own with the same land, whatever it is called: theirs, or one they kept before. */
export async function sameLand(map: MapData): Promise<MapInfo | null> {
  const land = landHash(map);
  for (const m of await listMaps().catch(() => [])) {
    const own = await readMap(m.id).catch(() => null);
    if (own && landHash(own) === land) return m;
  }
  return null;
}

/**
 * Maps shared with a code over HTTP, the same for the Worker (`MapsObject`) and the local relay:
 *
 *   POST /maps                { token, map }: a packed map as base64 (JSON as text/plain: no preflight),
 *                             answered with { code, until }
 *   GET  /maps/<CODE>         { map, until }
 *   GET  /owner/maps          the maps being kept, newest first, and what they come to
 *   GET  /owner/maps/<CODE>   one map's ground
 *   POST /owner/maps/<CODE>   { action: 'delete' }: take one down
 *
 * A refusal is { kind, error }: the page has words of its own for each kind (`src/client/mapCodes.ts`).
 * Every `/owner/maps` request needs `Authorization: Bearer <OWNER_KEY>`, checked on each one.
 */
import { homeOf } from './limits';
import { SHELF_LIMITS, type MapShelf, type ShelfNo } from './mapShelf';
import { bearer, NOT_SET_UP, type HttpReply, type HttpRequest } from './reportsHttp';

const reply = (status: number, json: unknown): HttpReply => ({ status, json });

const NO: Record<ShelfNo, [number, string]> = {
  none: [404, 'No map has that code'],
  old: [410, 'That code has run out'],
  gone: [410, 'That map isn’t shared any more'],
  busy: [429, 'Slow down a little'],
  today: [429, 'That’s all the maps for today'],
  bad: [400, 'That isn’t a map'],
};
const refuse = (kind: ShelfNo): HttpReply => reply(NO[kind][0], { kind, error: NO[kind][1] });

/** Is this path the maps'? */
export const isMapPath = (path: string): boolean => /^(\/owner)?\/maps(\/|$)/.test(path);

async function body(req: HttpRequest, max: number): Promise<unknown> {
  if (Number(req.header('content-length') ?? 0) > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Handle a request if it's for shared maps; null if it isn't. */
export async function mapShelfHttp(
  req: HttpRequest,
  shelf: MapShelf,
  ownerKey: string | undefined,
  now: number,
): Promise<HttpReply | null> {
  const { method, path } = req;
  if (!isMapPath(path)) return null;
  // (One home has as many IPv6 addresses as it likes: counted one by one, it had the whole day's maps.)
  const home = homeOf(req.address);
  if (!path.startsWith('/owner/')) {
    if (path === '/maps' && method === 'POST') {
      const r = await shelf.share(await body(req, SHELF_LIMITS.body), home, now);
      return r.ok ? reply(200, { code: r.code, until: r.until }) : refuse(r.kind);
    }
    if (path.startsWith('/maps/') && method === 'GET') {
      const r = shelf.look(path.slice('/maps/'.length), home, now);
      return r.ok ? reply(200, { map: r.map, until: r.until }) : refuse(r.kind);
    }
    return reply(404, { error: 'Not found' });
  }
  const who = shelf.owner(bearer(req), ownerKey, home, now);
  if (who === 'unset') return reply(503, { error: NOT_SET_UP });
  if (who === 'busy') return reply(429, { error: 'Too many wrong keys: wait a minute' });
  if (who === 'wrong') return reply(401, { error: 'That isn’t the owner key' });
  if (path === '/owner/maps' && method === 'GET')
    return reply(200, { maps: shelf.list(now), usage: shelf.usage(now) });
  const code = path.slice('/owner/maps/'.length);
  if (method === 'GET') {
    const map = shelf.land(code);
    return map ? reply(200, { map }) : reply(404, { error: 'No such map' });
  }
  if (method === 'POST') {
    const raw = (await body(req, 1_000)) as { action?: unknown } | null;
    if (raw?.action !== 'delete') return reply(400, { error: 'Unknown action' });
    return shelf.remove(code, now) ? reply(200, { ok: true }) : reply(404, { error: 'No such map' });
  }
  return reply(404, { error: 'Not found' });
}

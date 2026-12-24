import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapShelf } from '../relay/mapShelf';
import { mapShelfHttp } from '../relay/mapShelfHttp';
import { formatMapCode, parseMapCode, toBase64 } from '../relay/mapWire';
import { nodeSql } from '../relay/nodeSql';
import { LOOK_WORDS, MapCodeClient, SHARE_WORDS, type CodeNo } from '../src/client/mapCodes';
import { mapDoor, openFriendMap, strayMapCode } from '../src/client/mapDoor';
import { FRIENDS_MAP, landHash, packMap } from '../src/client/mapPack';
import type { Game } from '../src/game';
import { Rng } from '../src/sim/rng';
import { mapFromGenerator } from '../src/sim/terrain/customMap';

/** The page's side of maps shared with a code, against the relay's shelf itself. */
const T = Date.UTC(2026, 11, 24, 12);
const map = mapFromGenerator('rose cottage', 'lakes', 'Kev’s place', true);

async function relay() {
  const shelf = new MapShelf((await nodeSql(':memory:')).sql, T);
  const clock = { now: T };
  const sent: string[] = [];
  const asked: RequestInit[] = [];
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const u = new URL(url);
    if (init.body) sent.push(String(init.body));
    asked.push(init);
    const r = await mapShelfHttp(
      {
        method: init.method ?? 'GET',
        path: u.pathname,
        query: u.searchParams,
        header: () => null,
        text: () => Promise.resolve(String(init.body ?? '')),
        address: '10.0.0.1',
      },
      shelf,
      undefined,
      clock.now,
    );
    return new Response(JSON.stringify(r?.json ?? {}), { status: r?.status ?? 404 });
  }) as typeof fetch;
  return { client: new MapCodeClient('http://relay.test', fetcher), clock, sent, asked };
}
const answering = (status: number, body: string) =>
  new MapCodeClient('http://relay.test', () => Promise.resolve(new Response(body, { status })));

afterEach(() => vi.unstubAllGlobals());

describe('sharing a map with a code', () => {
  it('sends the land and no words, and a friend finds the same land', async () => {
    const { client, sent } = await relay();
    const r = await client.share(map);
    if (!r.ok) throw new Error(r.why);
    expect(sent).toHaveLength(1);
    expect(Object.keys(JSON.parse(sent[0]!) as object).sort()).toEqual(['map', 'token']);
    const { map: b64 } = JSON.parse(sent[0]!) as { map: string };
    const bytes = Buffer.from(b64, 'base64');
    for (const word of ['Kev', 'place', 'rose', 'cottage'])
      expect(sent[0]! + bytes.toString('latin1')).not.toContain(word);
    const found = await client.find(r.code);
    if (!found.ok) throw new Error(found.why);
    expect(found.map.name).toBe(FRIENDS_MAP);
    expect(landHash(found.map)).toBe(landHash(map));
    // Passed on under another name: the same code.
    expect(await client.share({ ...found.map, name: 'Mine now' })).toEqual(r);
  });

  it('says what became of a code', async () => {
    const { client, clock, asked } = await relay();
    const r = await client.share(map);
    if (!r.ok) throw new Error(r.why);
    expect(await client.find('K7QM2RXP')).toEqual({ ok: false, why: 'none' });
    clock.now = r.until;
    expect(await client.find(r.code)).toEqual({ ok: false, why: 'old' });
    // Shared again it has the same code, and the browser hasn't kept the last answer to it.
    expect(await client.share(map)).toMatchObject({ ok: true, code: r.code });
    expect(await client.find(r.code)).toMatchObject({ ok: true });
    expect(asked.map((i) => i.cache)).toEqual(asked.map(() => 'no-store'));
    clock.now = T;
    for (let i = 0; i < 12; i++) await client.find('K7QM2RXP');
    expect(await client.find(r.code)).toEqual({ ok: false, why: 'busy' });
  });

  it('never opens what a relay shouldn’t have sent', async () => {
    const good = toBase64(packMap(map)!);
    for (const [status, body, why] of [
      [200, '{}', 'damaged'],
      [200, JSON.stringify({ map: 'AAAA', until: 1 }), 'damaged'],
      [200, JSON.stringify({ map: `${good.slice(0, -8)}AAAAAAAA`, until: 1 }), 'damaged'],
      [200, JSON.stringify({ map: { name: 'x' } }), 'damaged'],
      [200, '<html>', 'down'],
      [500, 'error', 'down'],
      [404, JSON.stringify({ kind: 'constructor' }), 'down'],
      [404, JSON.stringify({ kind: 7 }), 'down'],
    ] as const)
      expect(await answering(status, body).find('K7QM2RXP'), body).toEqual({ ok: false, why });
    for (const reply of [{ code: 7 }, { code: '<b>hello</b>', until: 1 }, { code: 'K7QM2RXP' }])
      expect(await answering(200, JSON.stringify(reply)).share(map)).toEqual({ ok: false, why: 'down' });
  });

  it('says so with no relay, no connection, or too much on the map', async () => {
    expect(await new MapCodeClient(null).find('K7QM2RXP')).toEqual({ ok: false, why: 'down' });
    const broken = new MapCodeClient('http://relay.test', () => Promise.reject(new TypeError('failed')));
    expect(await broken.share(map)).toEqual({ ok: false, why: 'down' });
    vi.stubGlobal('navigator', { onLine: false });
    expect(await broken.find('K7QM2RXP')).toEqual({ ok: false, why: 'offline' });
    vi.unstubAllGlobals();
    const rng = Rng.fromSeed('noise');
    const heights = map.heights.map(() => rng.int(3000) - 1500);
    expect(await broken.share({ ...map, heights })).toEqual({ ok: false, why: 'toobig' });
  });

  it('has words for every way it can go', () => {
    const never: Record<string, CodeNo[]> = { look: ['toobig'], share: ['damaged'] };
    for (const [k, v] of Object.entries(LOOK_WORDS))
      if (!never.look!.includes(k as CodeNo)) expect(v, k).not.toBe('');
    for (const [k, v] of Object.entries(SHARE_WORDS))
      if (!never.share!.includes(k as CodeNo)) expect(v, k).not.toBe('');
  });
});

describe('a map’s code typed somewhere else', () => {
  it('is known by its dash, and nothing else is taken for one', () => {
    for (const typed of ['K7QM-2RXP', ' k7qm-2rxp ', 'K7QM – 2RXP'])
      expect(strayMapCode(typed)).toBe('K7QM2RXP');
    // A land's name, a room's code, a peer-to-peer invite, half of one.
    for (const typed of [
      'postcard',
      'K7QM2RXP',
      '7KQ2MX',
      'A7KQ2M-BCDF-GHJK-MNPQ',
      'K7QM-2RX',
      'high-land',
      '',
    ])
      expect(strayMapCode(typed), typed).toBeNull();
  });

  it('is waiting on the screen it belongs on', () => {
    const opened: string[] = [];
    openFriendMap({ openScreen: (s: string) => opened.push(s) } as unknown as Game, 'K7QM2RXP');
    expect(opened).toEqual(['friendMap']);
    expect(mapDoor.code).toBe('K7QM2RXP');
    expect(formatMapCode(parseMapCode(mapDoor.code)!)).toBe('K7QM-2RXP');
  });
});

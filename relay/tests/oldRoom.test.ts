import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { DRESSES } from '../../src/data/dress';
import type { Command } from '../../src/sim/commands';
import { simDesync } from '../../src/sim/sync';
import { PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import {
  MemoryRegionStore,
  RegionRoom,
  type RegionConn,
  type RegionMeta,
  type RegionRoomMsg,
} from '../region';
import { MemoryStore, type Conn } from '../room';
import { FakeClock, loopTo, makeRoom, player, settle, stopAll, until, type TestPlayer } from './harness';

/**
 * Rooms and regions kept from the version before this (protocol 11, as its own code left them: made by
 * `scripts/dev/oldroom.ts` in a checkout of it) open in this one, and whoever still has the page of then is told.
 */
interface Kept {
  protocol: number;
  city: Pick<MemoryStore, 'meta' | 'events' | 'snapshot'> & { had: { you: number; secret: string } };
  region: { meta: RegionMeta; secrets: Record<string, string> };
}
const kept = () =>
  JSON.parse(readFileSync(new URL('./fixtures/stored-v11.json', import.meta.url), 'utf8')) as Kept;

let players: TestPlayer[] = [];
afterEach(() => {
  stopAll(players);
  players = [];
});

describe('a shared city left before the update', () => {
  const reopened = () => {
    const { city } = kept();
    const store = Object.assign(new MemoryStore(), {
      ...{ meta: city.meta, events: city.events, snapshot: city.snapshot },
    });
    return { store, had: city.had, room: makeRoom('STREET', store) };
  };

  it('opens as it was left, orders since its last copy and all, for the players it had and a new one', async () => {
    const { room, store, had } = reopened();
    const connect = loopTo(room);
    const ada = store.meta!.players[0]!;
    const back = (name: string, id: number, secret: string) =>
      player(name, connect, null, { rejoin: { id, secret } });
    players = [
      back('Ada', ada.id, ada.secret),
      back('Ben', had.you, had.secret),
      player('Cam', connect, null),
    ];
    const [a, b, c] = players as [TestPlayer, TestPlayer, TestPlayer];
    for (const p of players) await p.session.start();
    await until(() => players.every((p) => p.session.state === 'playing'), 20_000, 'everybody back');
    expect([a, b, c].map((p) => p.session.you)).toEqual([1, 2, 3]);
    expect(a.session.isHost).toBe(true);
    // Nothing of what the host had decided is lost.
    expect(b.session.room!.muted).toEqual([had.you]);
    await settle(a, players);
    // Ben's street stands, the one he took back doesn't, and he may still lay it again.
    const streets = () =>
      [...a.driver.sim.state.net.segments.values()].filter((s) => s.type === 'street').length;
    const stood = streets();
    expect(await b.session.command({ type: 'redo' })).toMatchObject({ ok: true });
    await until(() => streets() > stood, 5000, 'the street');
    // And the new tools work in it.
    const dress: Command = { type: 'setDress', dress: DRESSES[0]!.id };
    expect(await c.session.command(dress)).toMatchObject({ ok: true });
    await settle(a, players);
    for (const p of [b, c]) expect(simDesync(a.driver.sim, p.driver.sim).text).toBe('The cities agree');
  }, 60_000);

  it('a page from before the update is told to reload, and keeps its place for when it has', () => {
    const { room, had } = reopened();
    for (const v of [11, 12]) {
      const got: RoomMsg[] = [];
      const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
      room.open(conn);
      const rejoin = { id: had.you, secret: had.secret, seq: -2 };
      room.message(conn, JSON.stringify({ t: 'hello', v, name: 'Ben', color: 0, rejoin }));
      expect(got).toHaveLength(1);
      expect(got[0]).toMatchObject({
        ...{ t: 'error', code: 'version' },
        text: expect.stringMatching(/newer version of Citybloom: reload to update, then come back/) as string,
      });
    }
    const got: RoomMsg[] = [];
    const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
    room.open(conn);
    const rejoin = { id: had.you, secret: had.secret, seq: -2 };
    const hello = { t: 'hello', v: PROTOCOL_VERSION, name: 'Ben', color: 0, rejoin };
    room.message(conn, JSON.stringify(hello));
    expect(got.find((m) => m.t === 'welcome')).toMatchObject({ you: had.you });
  });
});

describe('a region left before the update', () => {
  it('has its cities and what they agreed, for pages from before it and after', () => {
    const { region, protocol } = kept();
    const store = Object.assign(new MemoryRegionStore(), { meta: region.meta });
    const clock = new FakeClock();
    clock.t = region.meta.lastActive! + 1000;
    const room = new RegionRoom('7STREE', 'online', store, clock);
    const page = (mayor: string, v: number, more: object) => {
      const got: RegionRoomMsg[] = [];
      let closed = false;
      const conn: RegionConn = { send: (m) => got.push(m), close: () => (closed = true) };
      room.open(conn);
      const say = (m: object) => room.message(conn, JSON.stringify(m));
      say({ t: 'rhello', v, mayor, color: 0, city: `${mayor}ton`, ...more });
      return { got, say, closed: () => closed };
    };
    const rejoin = (slot: number, mayor: string) => ({ rejoin: { slot, secret: region.secrets[mayor]! } });
    // Sam's page is still the old one: a region's cities share no game, so it goes on as it did.
    expect(protocol).toBeLessThan(PROTOCOL_VERSION);
    const sam = page('Sam', protocol, rejoin(2, 'Sam'));
    const ada = page('Ada', PROTOCOL_VERSION, rejoin(1, 'Ada'));
    for (const [slot, p] of [
      [1, ada],
      [2, sam],
    ] as const) {
      expect(p.closed()).toBe(false);
      const m = p.got.find((x) => x.t === 'rwelcome')!;
      expect(m).toMatchObject({ slot, region: { name: 'The Vale' } });
      const { cities, project } = (m as Extract<RegionRoomMsg, { t: 'rwelcome' }>).region;
      expect(cities.map((c) => [c.name, c.report!.deals.length])).toEqual([
        ['Adaton', 1],
        ['Samton', 1],
      ]);
      expect(project.total).toBe(2000);
    }
    // Somebody comes to look round Sam's city, whose page knows nothing of that yet.
    const kit = page('Kit', PROTOCOL_VERSION, { city: '', visitor: true });
    kit.say({ t: 'stin', city: 2 });
    expect(sam.got.at(-1)).toMatchObject({
      t: 'notice',
      text: expect.stringMatching(/^Kit is walking about in your city. Reload/) as string,
    });
    expect(kit.closed()).toBe(false);
  });
});

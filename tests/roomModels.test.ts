import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStore, Room, type Conn } from '../relay/room';
import { PROTOCOL_VERSION, type ModelPartMsg, type RoomMsg } from '../relay/protocol';
import { RoomModels } from '../src/client/roomModels';
import { modelHash } from '../src/client/modelCheck';
import type { Game } from '../src/game';
import type { RoomSession } from '../src/net/session';

/**
 * A building made in a 3D program, stood in a shared city: how soon the others have it (M46). The real room and the
 * real page side of it, with just enough of a page round each player; checking a model takes a page a moment.
 */
const CHECK_MS = 1500;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
});
afterEach(() => void vi.useRealTimers());

/** Three friends in a room; the page of each, and the building the host has. */
async function friends() {
  const room = new Room('7KQ2MX', 'online', new MemoryStore(), { now: () => performance.now() });
  const bytes = new TextEncoder().encode('a model '.repeat(2000));
  const hash = await modelHash(bytes);
  const pages = ['Ada', 'Bo', 'Cy'].map((name, k) => {
    const have = new Map<string, object>();
    const it = { hash, name: 'Clock house', target: { kind: 'landmark', size: 1 }, bytes, mine: true };
    if (k === 0) have.set(hash, it);
    const session = { room: null } as unknown as RoomSession;
    const conn: Conn = {
      send: (m: RoomMsg) => {
        if (m.t === 'mneed') session.onModelNeed?.(m.from, m.hash);
        else if (m.t === 'mpart') session.onModelPart?.(m);
      },
      close: () => undefined,
    };
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    session.askModel = (h, not) => say({ t: 'mneed', hash: h, ...(not ? { not } : {}) });
    session.sendModelPart = (m: ModelPartMsg) => say(m);
    room.open(conn);
    say({
      t: 'hello',
      v: PROTOCOL_VERSION,
      name,
      color: k,
      ...(k ? {} : { create: { cityName: 'Adaville' } }),
    });
    if (!k)
      say({
        t: 'snap',
        meta: { id: 'up', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'Adaville', population: 0 },
        part: 0,
        data: 'AAAA',
      });
    const models = new RoomModels({
      renderer: { civics: { redrawLooks: () => undefined } },
      notify: () => undefined,
      settings: { showFriendsBuildings: true },
      world: { civics: new Map() },
      looksInCity: () => [hash],
      buildings: {
        ready: Promise.resolve(),
        get: (h: string) => have.get(h),
        add: async () => {
          await new Promise((r) => setTimeout(r, CHECK_MS));
          have.set(hash, { ...it, mine: false });
          return { ok: true };
        },
      },
    } as unknown as Game);
    models.attach(session);
    return { models, has: () => have.has(hash) };
  });
  return pages;
}

/** Whatever fingerprint is being worked out just now is ready: one asked for after it is. */
async function fingerprints(): Promise<void> {
  await modelHash(new Uint8Array(1 << 16));
  await new Promise((r) => setImmediate(r));
}

describe('a friend’s building from a 3D file', () => {
  it('is with everyone in the city in seconds, also the one whose page looked a moment after the others', async () => {
    const [ada, bo, cy] = await friends();
    // Each page looks once a second, in its own time.
    for (let t = 0; t < 6000; t += 100) {
      bo!.models.frame(performance.now() + 5000);
      if (t >= 400) cy!.models.frame(performance.now() + 5000);
      await vi.advanceTimersByTimeAsync(100);
      // (The clock is made up, but a building's fingerprint is worked out for real, off the page's thread: it has until
      // then, as it would in a tenth of a second.)
      await fingerprints();
    }
    expect([bo!.has(), cy!.has()]).toEqual([true, true]);
    // Sent once for each time it was asked for, and no more.
    expect(ada!.models.stats.sent).toBe(2);
  });
});

import { describe, expect, it } from 'vitest';
import { MemoryStore, Room, type Conn } from '../room';
import { MemoryRegionStore, RegionRoom, type RegionConn, type RegionRoomMsg } from '../region';
import { PLAYER_COLORS, PROTOCOL_VERSION, type RoomMsg } from '../protocol';
import { defaultMatch } from '../../src/data/match';

/**
 * Two players with the same colour (December 2026): new players are handed one of eight at random, so
 * friends clash often, and a match's chart and a room's cursors have nothing but the colour to tell them
 * apart. The room gives a player the colour they ask for if it's free, else the next free one, and
 * never changes anybody else's.
 */
function room() {
  const r = new Room('7ROOMS', 'local', new MemoryStore(), { now: () => 0 });
  const join = (name: string, color: number, extra: object = {}) => {
    const got: RoomMsg[] = [];
    const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
    r.open(conn);
    r.message(conn, JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name, color, ...extra }));
    const w = got.find((m) => m.t === 'welcome')! as Extract<RoomMsg, { t: 'welcome' }>;
    return {
      you: w.you,
      secret: w.secret,
      colours: Object.fromEntries(w.players.map((p) => [p.name, p.color])),
      drop: () => r.closed(conn),
    };
  };
  const ada = join('Ada', 1, { create: { cityName: 'Twinbrook' } });
  // The city's in, so others can join it.
  r.message(
    [...(r as unknown as { conns: Map<Conn, unknown> }).conns.keys()][0]!,
    JSON.stringify({
      t: 'snap',
      meta: { id: 'a', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'Twinbrook', population: 0 },
      part: 0,
      data: 'x',
    }),
  );
  return { r, join, ada };
}

describe('players’ colours in a shared city', () => {
  it('a player whose colour is taken gets the next free one, and nobody else’s changes', () => {
    const { join } = room();
    const sam = join('Sam', 1);
    expect(sam.colours).toEqual({ Ada: 1, Sam: 2 });
    const kit = join('Kit', 1);
    expect(kit.colours).toEqual({ Ada: 1, Sam: 2, Kit: 3 });
    // A free one is theirs as they asked.
    expect(join('Eve', 7).colours.Eve).toBe(7);
    // Round the end of the list.
    expect(join('Bo', 7).colours.Bo).toBe(0);
  });

  it('keeps the colour it gave when the player comes back asking for the taken one again', () => {
    const { join } = room();
    const sam = join('Sam', 1);
    sam.drop();
    const back = join('Sam', 1, { rejoin: { id: sam.you, secret: sam.secret, seq: -2 } });
    expect(back.you).toBe(sam.you);
    expect(back.colours).toEqual({ Ada: 1, Sam: 2 });
    // A new choice that's free is taken.
    expect(join('Sam', 5, { rejoin: { id: sam.you, secret: sam.secret, seq: -2 } }).colours.Sam).toBe(5);
  });

  it('eight players here have eight colours, whoever is away', () => {
    const { join } = room();
    // Two who came and went keep their places in the list, and their colours as long as there are others.
    for (const n of ['Old', 'Older']) join(n, 1).drop();
    let last: Record<string, number> = {};
    for (const n of ['B', 'C', 'D', 'E', 'F', 'G', 'H']) last = join(n, 1).colours;
    const here = ['Ada', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((n) => last[n]);
    expect(new Set(here).size).toBe(PLAYER_COLORS.length);
  });
});

describe('players’ colours in a region or a match', () => {
  const region = (match: boolean) => {
    const store = new MemoryRegionStore();
    const r = new RegionRoom('7REGNS', 'local', store, { now: () => 0 });
    const join = (mayor: string, color: number, extra: object = {}) => {
      const got: RegionRoomMsg[] = [];
      const conn: RegionConn = { send: (m) => got.push(m), close: () => undefined };
      r.open(conn);
      r.message(
        conn,
        JSON.stringify({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color, city: `${mayor}ton`, ...extra }),
      );
      const w = got.find((m) => m.t === 'rwelcome')! as Extract<RegionRoomMsg, { t: 'rwelcome' }>;
      return {
        slot: w.slot,
        secret: w.secret,
        colours: w.region.cities.map((c) => c.color),
        drop: () => r.closed(conn),
      };
    };
    const ada = join('Ada', 1, {
      create: { name: 'Vale', ...(match ? { match: defaultMatch('mabc12') } : {}) },
    });
    return { r, store, join, ada };
  };

  it.each([false, true])('two cities never share one (a match: %s)', (match) => {
    const { join, store } = region(match);
    const sam = join('Sam', 1);
    expect(sam.colours).toEqual([1, 2]);
    expect(join('Kit', 2).colours).toEqual([1, 2, 3]);
    // Coming back asking for the taken one: as it was, and nothing is written for it (F8).
    sam.drop();
    const rows = store.rowsWritten;
    const back = join('Sam', 1, { rejoin: { slot: sam.slot, secret: sam.secret } });
    expect(back.colours).toEqual([1, 2, 3]);
    expect(store.rowsWritten).toBe(rows);
  });
});

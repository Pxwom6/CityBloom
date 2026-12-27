import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES_EACH, PLACE_DAYS, Places, type PlacesHost } from '../src/client/places';
import { MemoryStore, Room, type Conn } from '../relay/room';
import { PROTOCOL_VERSION, type RoomMsg } from '../relay/protocol';

/**
 * Coming back to a room in a later tab (December 2026): a host who closed the tab came back to their own
 * room as a stranger, and not at all once it was locked. The place is kept in this browser, and only a
 * place no tab is using is taken up, so two tabs are still two players.
 */

/** One browser: its storage and its locks, shared by every tab; a tab lets go of its locks as it closes. */
class Browser {
  readonly kept = new Map<string, string>();
  private locks = new Map<string, Tab>();
  t = 1_800_000_000_000;
  tab(): Tab {
    return new Tab(this);
  }
  hold(name: string, tab: Tab): (() => void) | null {
    if (this.locks.has(name)) return null;
    this.locks.set(name, tab);
    return () => void this.locks.delete(name);
  }
  close(tab: Tab): void {
    for (const [n, t] of [...this.locks]) if (t === tab) this.locks.delete(n);
  }
}
class Tab {
  readonly places: Places;
  /** Session storage: this tab's alone. */
  mine: { id: number; secret: string } | null = null;
  constructor(readonly browser: Browser) {
    const kept = browser.kept;
    const host: PlacesHost = {
      storage: {
        get length() {
          return kept.size;
        },
        key: (i) => [...kept.keys()][i] ?? null,
        getItem: (k) => kept.get(k) ?? null,
        setItem: (k, v) => void kept.set(k, v),
        removeItem: (k) => void kept.delete(k),
      },
      hold: async (name) => browser.hold(name, this),
      now: () => browser.t,
    };
    this.places = new Places(host);
  }
  close(): void {
    this.browser.close(this);
  }
}
const settle = () => new Promise((r) => setTimeout(r));

/** The online room, and a tab going into it as the game does (`Multiplayer.join`). */
function online() {
  const room = new Room('7KQ2MX', 'online', new MemoryStore(), { now: () => 0 });
  const conns = new Map<Tab, Conn>();
  const enter = async (tab: Tab, name: string, create = false) => {
    const again = create
      ? null
      : (tab.mine ?? (await tab.places.claim<{ id: number; secret: string }>('room', '7KQ2MX')));
    const got: RoomMsg[] = [];
    const conn: Conn = { send: (m) => got.push(m), close: () => undefined };
    conns.set(tab, conn);
    room.open(conn);
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    say({
      t: 'hello',
      v: PROTOCOL_VERSION,
      name,
      color: 0,
      ...(create ? { create: { cityName: 'Roomsby' } } : {}),
      ...(again ? { rejoin: { ...again, seq: -2 } } : {}),
    });
    if (create)
      say({
        t: 'snap',
        meta: { id: 'a', tick: 0, seq: -1, eventHash: 0, parts: 1, cityName: 'Roomsby', population: 0 },
        part: 0,
        data: 'x',
      });
    const w = got.find((m) => m.t === 'welcome') as Extract<RoomMsg, { t: 'welcome' }> | undefined;
    if (!w) return { refused: (got.find((m) => m.t === 'error') as { text: string }).text };
    const host = w.players.find((p) => p.id === w.you)!.host;
    tab.mine = { id: w.you, secret: w.secret };
    tab.places.keep('room', '7KQ2MX', w.you, tab.mine, host);
    await settle();
    return { you: w.you, host, players: w.players.map((p) => p.name), say };
  };
  const close = (tab: Tab) => {
    room.closed(conns.get(tab)!);
    tab.close();
  };
  return { room, enter, close };
}

describe('coming back to a room in a later tab', () => {
  it('the host is the host again, even of a room they locked, and is in the list once', async () => {
    const { room, enter, close } = online();
    const ada = new Browser();
    const sam = new Browser();
    const first = ada.tab();
    const made = await enter(first, 'Ada', true);
    await enter(sam.tab(), 'Sam');
    made.say!({ t: 'admin', action: 'lock' });
    expect(room.info.locked).toBe(true);
    close(first);
    const back = await enter(ada.tab(), 'Ada');
    expect(back).toMatchObject({ you: 1, host: true, players: ['Ada', 'Sam'] });
    // Somebody new still can't get in.
    expect((await enter(new Browser().tab(), 'Kit')).refused).toBe('The host has locked this room');
  });

  it('two tabs of one browser are two players, at once and when they come back', async () => {
    const { enter, close } = online();
    const ada = new Browser();
    const one = ada.tab();
    const two = ada.tab();
    await enter(one, 'Ada', true);
    expect(await enter(two, 'Ada two')).toMatchObject({ you: 2, host: false });
    close(one);
    close(two);
    // The host's place goes first, whichever tab was there last; the next tab is the other.
    expect(await enter(ada.tab(), 'Ada')).toMatchObject({ you: 1, host: true });
    expect(await enter(ada.tab(), 'Ada two')).toMatchObject({ you: 2, host: false });
    expect((await enter(ada.tab(), 'Ada three')).players).toHaveLength(3);
  });

  it('a guest comes back as themselves, with what the host took away still gone', async () => {
    const { room, enter, close } = online();
    const made = await enter(new Browser().tab(), 'Ada', true);
    const sam = new Browser();
    const tab = sam.tab();
    const s = await enter(tab, 'Sam');
    made.say!({ t: 'rules', player: s.you, perms: ['speed'] });
    close(tab);
    expect(await enter(sam.tab(), 'Sam')).toMatchObject({ you: s.you, players: ['Ada', 'Sam'] });
    expect(room.info.rules.perms[s.you!]).toEqual(['speed']);
  });
});

describe('what is kept', () => {
  it('stays in this browser’s storage, is forgotten when it’s no good, and in time', async () => {
    const b = new Browser();
    const tab = b.tab();
    tab.places.keep('room', '7KQ2MX', 2, { id: 2, secret: 's' });
    await settle();
    const later = b.tab();
    // Held by the tab that's there; free once it has left or closed.
    expect(await later.places.claim('room', '7KQ2MX')).toBeNull();
    tab.places.leave('room', '7KQ2MX', 2);
    expect(await later.places.claim('room', '7KQ2MX')).toEqual({ id: 2, secret: 's' });
    // Another room's, or a match's by the same code, isn't this one.
    expect(await later.places.claim('room', '8ABCDE')).toBeNull();
    expect(await later.places.claim('match', '7KQ2MX')).toBeNull();
    later.places.forget('room', '7KQ2MX', 2);
    expect(b.kept.size).toBe(0);
    // A room nobody has been back to for as long as the room itself is kept.
    b.tab().places.keep('room', '7KQ2MX', 2, { id: 2, secret: 's' });
    b.t += (PLACE_DAYS + 1) * 86_400_000;
    expect(await b.tab().places.claim('room', '7KQ2MX')).toBeNull();
    b.tab().places.keep('room', '8ABCDE', 1, { id: 1, secret: 't' });
    expect([...b.kept.keys()]).toEqual(['citybloom.place.room.8ABCDE']);
  });

  it('keeps a few places of a room at most, the host’s always, and shrugs off a damaged record', async () => {
    const b = new Browser();
    b.tab().places.keep('room', '7KQ2MX', 1, { id: 1, secret: 'host' }, true);
    for (let k = 2; k < 12; k++) {
      b.t += 1000;
      b.tab().places.keep('room', '7KQ2MX', k, { id: k, secret: 'x' });
    }
    const list = JSON.parse(b.kept.get('citybloom.place.room.7KQ2MX')!) as { who: number }[];
    expect(list).toHaveLength(PLACES_EACH);
    expect(list.map((p) => p.who)).toContain(1);
    b.kept.set('citybloom.place.room.7KQ2MX', '{"not":"a list"}');
    expect(await b.tab().places.claim('room', '7KQ2MX')).toBeNull();
    b.kept.set('citybloom.place.room.7KQ2MX', 'nonsense');
    expect(await b.tab().places.claim('room', '7KQ2MX')).toBeNull();
  });

  it('a tab that leaves while the browser is still answering lets go of the lock it gets', async () => {
    const b = new Browser();
    const tab = b.tab();
    tab.places.keep('room', '7KQ2MX', 2, { id: 2, secret: 's' });
    tab.places.leave('room', '7KQ2MX', 2);
    await settle();
    expect(await b.tab().places.claim('room', '7KQ2MX')).toEqual({ id: 2, secret: 's' });
  });
});

describe('the game’s own page', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it('takes this tab’s own place first, and a new tab without locks is a new player', async () => {
    const store = () => {
      const m = new Map<string, string>();
      return {
        get length() {
          return m.size;
        },
        key: (i: number) => [...m.keys()][i] ?? null,
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
        removeItem: (k: string) => void m.delete(k),
      };
    };
    vi.stubGlobal('localStorage', store());
    vi.stubGlobal('sessionStorage', store());
    vi.stubGlobal('navigator', {});
    const { keepRoomPlace, roomPlace } = await import('../src/client/profile');
    keepRoomPlace('7KQ2MX', 3, 'secret', false);
    expect(await roomPlace('7KQ2MX')).toEqual({ id: 3, secret: 'secret' });
    // A new tab: its session storage is empty, and with no locks nobody can say the place is free.
    vi.stubGlobal('sessionStorage', store());
    expect(await roomPlace('7KQ2MX')).toBeNull();
  });

  it('a duplicated tab is another player, and a reload is the same one, however late the old page lets go', async () => {
    const store = (from?: Map<string, string>) => {
      const m = new Map(from);
      return {
        m,
        get length() {
          return m.size;
        },
        key: (i: number) => [...m.keys()][i] ?? null,
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
        removeItem: (k: string) => void m.delete(k),
      };
    };
    /** The browser's locks: whoever has a name has it until its page is gone. */
    const held = new Map<string, () => void>();
    const locks = {
      request: async (name: string, _o: object, cb: (l: object | null) => Promise<void> | undefined) => {
        if (held.has(name)) return cb(null);
        held.set(name, () => held.delete(name));
        return cb({ name });
      },
    };
    vi.stubGlobal('localStorage', store());
    vi.stubGlobal('navigator', { locks });
    const first = store();
    vi.stubGlobal('sessionStorage', first);
    const one = await import('../src/client/profile');
    one.keepRoomPlace('7KQ2MX', 3, 'secret', false);
    await settle();
    // Duplicate tab: a page of its own, which starts with a copy of the first one's session storage.
    vi.resetModules();
    vi.stubGlobal('sessionStorage', store(first.m));
    const two = await import('../src/client/profile');
    expect(await two.roomPlace('7KQ2MX')).toBeNull();
    // The first tab reloads: its new page asks before the old one is quite gone.
    vi.resetModules();
    vi.stubGlobal('sessionStorage', first);
    const reload = await import('../src/client/profile');
    setTimeout(() => held.get('citybloom.place.room.7KQ2MX.3')!(), 400);
    expect(await reload.roomPlace('7KQ2MX')).toEqual({ id: 3, secret: 'secret' });
    // The one who made the room is told which city of theirs it is, in this tab and in a later one.
    const city = { id: 'cabc', wrote: '2026-12-27T00:00:00.000Z' };
    reload.keepRoomPlace('7KQ2MX', 3, 'secret', true, city);
    expect(await reload.roomPlace('7KQ2MX')).toEqual({ id: 3, secret: 'secret', city });
    held.get('citybloom.place.room.7KQ2MX.3')!();
    vi.resetModules();
    vi.stubGlobal('sessionStorage', store());
    const later = await import('../src/client/profile');
    expect(await later.roomPlace('7KQ2MX')).toEqual({ id: 3, secret: 'secret', city });
  }, 15_000);
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../relay/region';
import { PROTOCOL_VERSION } from '../relay/protocol';
import { DOINGS, ROOM_TOYS, type RoomSpot, type StreetNews, type StreetSample } from '../relay/street';
import type { Link } from '../src/net/link';
import { StreetBox, VisitLine, type StreetWord } from '../src/net/streetLine';
import { FakeClock } from '../relay/tests/harness';

/** The way to friends down in the street, against a real region room: the visitor's own line, and what waits in the box. */
const s = (x: number): StreetSample => [1, x, 0, 0, 0, 0, 0];

function region() {
  const clock = new FakeClock();
  const room = new RegionRoom('7STREE', 'online', new MemoryRegionStore(), clock);
  const links: { link: Link; drop(): void }[] = [];
  /** A link to it, as a page's socket is. */
  const connect = (): Promise<Link> => {
    const link: Link = {
      onmessage: null,
      onclose: null,
      send: (t) => room.message(conn, t),
      close: () => room.closed(conn),
    };
    const conn: RegionConn = {
      send: (m) => link.onmessage?.(JSON.stringify(m)),
      close: (_c, why) => link.onclose?.(why),
    };
    room.open(conn);
    links.push({
      link,
      drop: () => {
        room.closed(conn);
        link.onclose?.('dropped');
      },
    });
    return Promise.resolve(link);
  };
  return { room, connect, links, clock };
}

/** The player whose city it is, by hand. */
async function owner(connect: () => Promise<Link>) {
  const got: { t: string; [k: string]: unknown }[] = [];
  const link = await connect();
  link.onmessage = (t) => void got.push(JSON.parse(t) as (typeof got)[number]);
  const say = (m: object) => link.send(JSON.stringify(m));
  say({
    ...{ t: 'rhello', v: PROTOCOL_VERSION, mayor: 'Ada', color: 0, city: 'Adaton' },
    create: { name: 'Vale' },
  });
  return { got, say };
}

describe('looking round a friend’s city', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('says nothing until the visitor goes down; then the two of them see each other', async () => {
    const { connect, links } = region();
    const ada = await owner(connect);
    const line = new VisitLine(connect, 1, { name: 'Sam', color: 0 });
    expect(links).toHaveLength(1);
    line.send({ t: 'st', s: s(1) });
    expect(line.you).toBe(0);
    line.open();
    line.open();
    await vi.advanceTimersByTimeAsync(0);
    expect(links).toHaveLength(2);
    expect(line.you).toBe(101);
    // (Both chose the same colour: the city's own player keeps it.)
    expect(line.color).toBe(1);
    expect(line.others()).toEqual([{ id: 1, name: 'Ada', color: 0, owner: true }]);
    const heard: StreetWord[] = [];
    ada.say({ t: 'st', s: s(5) });
    // (Who starts to listen late hears what there has been.)
    line.box.listen((w) => heard.push(w));
    expect(heard).toEqual([{ t: 'st', from: 1, s: s(5) }]);
    line.send({ t: 'st', s: s(9) });
    expect(ada.got.at(-1)).toEqual({ t: 'st', from: 101, s: s(9) });
    expect(line.cheer(4)).toBe(true);
    expect(line.cheer(4)).toBe(false);
    expect(ada.got.at(-1)).toEqual({ t: 'cheer', from: 101, e: 4 });
  });

  it('they meet in a room of it too, and a line that isn’t a room’s is dropped', async () => {
    const { connect, clock } = region();
    const ada = await owner(connect);
    const line = new VisitLine(connect, 1, { name: 'Sam', color: 2 });
    line.open();
    await vi.advanceTimersByTimeAsync(0);
    const heard: StreetWord[] = [];
    line.box.listen((w) => heard.push(w));
    const inside: StreetSample = [1, 5, 0, 5, 0, 0, DOINGS.indexOf('inside')];
    const r: RoomSpot = [0, 7, 0, 100, 0, -50, 0, 0, DOINGS.indexOf('sit')];
    line.send({ t: 'st', s: inside, r });
    // (And from in a room, what time it is where they meet: they dance by it.)
    const at = clock.now();
    expect(ada.got.at(-1)).toEqual({ t: 'st', from: 101, s: inside, r, at });
    // As much as a word can hold: every toy, a wave and a call.
    const y = Array.from({ length: ROOM_TOYS.most }, () => [65_535, ROOM_TOYS.touches, 1]).flat();
    await vi.advanceTimersByTimeAsync(500);
    ada.say({ t: 'st', s: inside, r, y, h: 999, c: 999 });
    expect(heard.at(-1)).toEqual({ t: 'st', from: 1, s: inside, r, y, h: 999, c: 999, at });
    ada.say({ t: 'st', s: inside, r: ['Sam smells'], y: 'x' });
    expect(heard.at(-1)).toEqual({ t: 'st', from: 1, s: inside });
  });

  it('a line that drops comes back by itself, and one put away does not', async () => {
    const { connect, links } = region();
    const ada = await owner(connect);
    const line = new VisitLine(connect, 1, { name: 'Sam', color: 2 });
    line.open();
    await vi.advanceTimersByTimeAsync(0);
    const heard: StreetWord[] = [];
    line.box.listen((w) => heard.push(w));
    ada.say({ t: 'st', s: s(5) });
    links[1]!.drop();
    expect(line.you).toBe(0);
    expect(line.others()).toEqual([]);
    expect(heard.at(-1)).toEqual({ t: 'gone' });
    await vi.advanceTimersByTimeAsync(3000);
    expect(line.you).toBe(101);
    // (With the last visitor gone the region forgot the street: whoever is there is told of each one who comes, and
    // says again where they stand, as `Mates` does by `comings`.)
    expect(ada.got.at(-1)).toMatchObject({ t: 'stwho', you: 1, list: [{ id: 1 }, { id: 101 }] });
    ada.say({ t: 'st', s: s(5) });
    expect(heard.at(-1)).toEqual({ t: 'st', from: 1, s: s(5) });
    expect(line.comings).toBe(2);
    line.close();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(links).toHaveLength(3);
    expect(line.you).toBe(0);
  });

  it('a region that can’t be reached is let be after a few tries: they walk alone', async () => {
    let tries = 0;
    const line = new VisitLine(() => (tries++, Promise.reject(new Error('no'))), 1, {
      name: 'Sam',
      color: 0,
    });
    line.open();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(tries).toBe(7);
    expect(line.you).toBe(0);
    // Down there again, it is tried anew.
    line.open();
    expect(tries).toBe(8);
  });

  it('a phone that is taken up again, or finds a network, has its friends back at once, however long it was away', async () => {
    const ears = new Map<string, () => void>();
    const target = {
      addEventListener: (what: string, ear: () => void) => ears.set(what, ear),
      removeEventListener: (what: string) => ears.delete(what),
    };
    const page = { ...target, hidden: false };
    vi.stubGlobal('window', { ...target, document: page });
    try {
      const { connect, links } = region();
      await owner(connect);
      let net = true;
      const line = new VisitLine(() => (net ? connect() : Promise.reject(new Error('no'))), 1, {
        ...{ name: 'Sam', color: 2 },
      });
      line.open();
      await vi.advanceTimersByTimeAsync(0);
      expect(line.you).toBe(101);
      for (const what of ['online', 'visibilitychange']) {
        page.hidden = true;
        net = false;
        links.at(-1)!.drop();
        await vi.advanceTimersByTimeAsync(300_000);
        net = true;
        ears.get('visibilitychange')!();
        await vi.advanceTimersByTimeAsync(0);
        expect(line.you, 'still in a pocket').toBe(0);
        page.hidden = false;
        // (Twice at once, as phones do.)
        const made = links.length;
        ears.get(what)!();
        ears.get(what)!();
        await vi.advanceTimersByTimeAsync(0);
        expect([line.you, links.length], what).toEqual([101, made + 1]);
      }
      line.close();
      expect(ears.size).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the box', () => {
  it('keeps each one’s last word and how they look, and lets go of whoever goes up', () => {
    const box = new StreetBox();
    let news = 0;
    box.onNews = () => news++;
    const w = { cap: '#112233', car: null };
    box.hear({ t: 'st', from: 2, s: s(1), w });
    box.hear({ t: 'st', from: 2, s: s(2) });
    box.hear({ t: 'st', from: 3, s: s(3) });
    box.hear({ t: 'st', from: 3, up: true });
    expect(news).toBe(4);
    const heard: StreetWord[] = [];
    box.listen((m) => heard.push(m));
    expect(heard).toEqual([{ t: 'st', from: 2, s: s(2), w }]);
    // (The line went: nothing said before it counts.)
    box.hear({ t: 'gone' });
    heard.length = 0;
    box.listen((m) => heard.push(m));
    expect(heard).toEqual([]);
  });
});

describe('a fault in drawing the street', () => {
  it('is reported, and stops neither the line nor what is heard next', async () => {
    const box = new StreetBox();
    const heard: string[] = [];
    let news = 0;
    box.onNews = () => news++;
    box.listen((w) => {
      heard.push(w.t);
      if (heard.length === 1) throw new Error('no such hat');
    });
    const thrown = new Promise((res) => {
      const later = globalThis.setTimeout;
      globalThis.setTimeout = ((fn: () => void) => {
        globalThis.setTimeout = later;
        try {
          fn();
        } catch (e) {
          res(e);
        }
        return 0;
      }) as never;
    });
    const m = { t: 'st', s: [0, 1000, 0, 2000, 0, 0, 0], from: 2 } as unknown as StreetNews;
    expect(() => box.hear(m, 0)).not.toThrow();
    box.hear(m, 1);
    expect(await thrown).toMatchObject({ message: 'no such hat' });
    expect([heard.length, news]).toEqual([2, 2]);
  });
});

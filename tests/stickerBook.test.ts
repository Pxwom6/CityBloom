import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StickerBook, type StickerRecord } from '../src/client/stickers';
import { lifeReady } from '../src/data/cityLife';
import { STICKER_FACTS, type StickerFact } from '../src/data/stickers';
import type { Game } from '../src/game';
import type { FrameDiff } from '../src/sim/protocol';

/** The book on the page (City Life, feature 5): when it looks, what it counts, and what it won't. */

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});
const kept = () => JSON.parse(store.get('citybloom.stickers') ?? '{}') as StickerRecord;

/** As much of the game as the book looks at. */
function page(
  o: {
    sandbox?: boolean;
    scenario?: boolean;
    guest?: boolean;
    facts?: Partial<Record<StickerFact, number>>;
  } = {},
) {
  const facts = { ...Object.fromEntries(STICKER_FACTS.map((f) => [f, 0])), ...o.facts } as Record<
    StickerFact,
    number
  >;
  const g = {
    mode: 'play',
    readOnly: false,
    panel: null,
    photo: null as null | Record<string, unknown>,
    match: { phase: null as string | null },
    settings: { lessonsDone: [] as string[] },
    net: o.guest ? { session: { isHost: false, players: [] as unknown[] } } : (null as unknown),
    challengePost: { reply: null as null | { ok: boolean } },
    life: { people: { followed: [] } },
    buildings: { get: (h: string) => (h === 'mine' ? { mine: true } : { mine: false }) },
    client: { query: vi.fn(() => Promise.resolve({ ...facts })) },
    notice: vi.fn(),
    notify: vi.fn(),
    shareLooks: vi.fn(),
    world: {
      displayTick: 600,
      civics: new Map<number, { look?: string }>(),
      disasters: { active: [] as unknown[] },
      options: { sandbox: !!o.sandbox },
      stats: {
        tick: 600,
        cityName: 'Ashford',
        achievements: {} as Record<string, number>,
        weather: { kind: 'clear' },
        scenario: o.scenario ? { id: 'vote' } : null,
        map: null as null | { editor: boolean },
      },
    },
  };
  const book = new StickerBook(g as unknown as Game);
  const frame = (events: FrameDiff['events'] = [], tick = g.world.stats.tick) =>
    book.frame({ tick, events, stats: g.world.stats } as unknown as FrameDiff);
  const second = (n = 1) => {
    for (let k = 0; k < n; k++) (book as unknown as { watch(): void }).watch();
  };
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { g, book, facts, frame, second, settle, won: () => Object.keys(book.record.won).sort() };
}
const event = (kind: string, info?: Record<string, number | string>) => ({ kind, id: 1, info });

// (Until the book is ready it counts nothing at all: the last test here.)
describe.runIf(lifeReady('stickers'))('the sticker book on the page', () => {
  it('an old city’s stickers go in all at once as it opens, told once, with where and when', async () => {
    const p = page({ facts: { parks: 12, roundabouts: 1 } });
    Object.assign(p.g.world.stats.achievements, { village: 900, firstStreet: 60 });
    p.book.begin();
    expect(p.won()).toEqual([]);
    await p.settle();
    expect(p.won()).toEqual(['firstStreet', 'greenThumb', 'roundWeGo', 'village']);
    expect(kept().won.village).toBeCloseTo(Date.now(), -4);
    expect(kept().places).toMatchObject({ greenThumb: 'Ashford' });
    expect(p.book.tell().map((s) => s.id)).toHaveLength(4);
    expect(p.book.tell()).toEqual([]);
    // On another day, in another city, nothing is won twice; what wasn't looked at is still new.
    const again = page({ facts: { parks: 20 } });
    again.book.begin();
    await again.settle();
    expect(again.book.record.won).toEqual(p.book.record.won);
    expect(again.book.tell()).toEqual([]);
    expect(again.book.isFresh('village')).toBe(true);
    again.book.looked(['village', 'greenThumb']);
    expect(kept().fresh).toEqual(['firstStreet', 'roundWeGo']);
  });

  it('what somebody else built isn’t the player’s: a scenario’s town, a friend’s city', async () => {
    for (const who of [{ scenario: true }, { guest: true }]) {
      store.clear();
      const p = page({ ...who, facts: { parks: 12 } });
      p.g.world.stats.achievements.village = 900;
      p.book.begin();
      await p.settle();
      expect(p.won()).toEqual([]);
      // What the city goes on to earn with the player in it is.
      p.g.world.stats.achievements.lightsOn = 1_000;
      // (An achievement that will be a sticker is told by it; any other is still a notice.)
      expect(['lightsOn', 'village'].map((id) => p.book.willStick(id))).toEqual([true, false]);
      p.frame([event('achievement')]);
      expect(p.won()).toEqual(['lightsOn']);
      expect(p.book.willStick('lightsOn')).toBe(false);
    }
  });

  it('the sandbox wins none, and counts nothing', async () => {
    const p = page({ sandbox: true, facts: { parks: 12 } });
    p.g.world.stats.achievements.village = 900;
    p.book.begin();
    await p.settle();
    p.g.photo = { hour: 3, season: 'winter', weather: 'storm', running: true };
    p.book.count('photos');
    p.frame([event('fireOut')]);
    p.second(5);
    expect(p.book.record).toEqual({ won: {}, counts: {}, looks: {} });
    expect(p.g.client.query).not.toHaveBeenCalled();
  });

  it('asks the city every ten seconds at most, and only while its clock moves', async () => {
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(50_000);
    const p = page();
    p.book.begin();
    await p.settle();
    expect(p.g.client.query).toHaveBeenCalledTimes(1);
    for (let k = 1; k <= 60; k++) {
      now.mockReturnValue(50_000 + k * 1_000);
      p.frame([], 600);
    }
    expect(p.g.client.query).toHaveBeenCalledTimes(1);
    for (let k = 1; k <= 30; k++) {
      now.mockReturnValue(110_000 + k * 1_000);
      p.frame([], 600 + k);
      await p.settle();
    }
    expect(p.g.client.query).toHaveBeenCalledTimes(4);
    now.mockRestore();
  });

  it('counts fires, disasters and the weather from the city’s news', async () => {
    const p = page();
    p.book.begin();
    await p.settle();
    for (let k = 0; k < 9; k++) p.frame([event('fireOut')]);
    expect(p.won()).toEqual([]);
    p.frame([event('fireOut'), event('disasterOver', { kind: 'flood', damaged: 3, destroyed: 2 })]);
    expect(p.won()).toEqual(['blueLights']);
    p.frame([event('disasterOver', { kind: 'earthquake', damaged: 0, destroyed: 0 })]);
    expect(p.won()).toEqual(['blueLights']);
    p.frame([event('disasterOver', { kind: 'earthquake', damaged: 4, destroyed: 0 })]);
    expect(p.won()).toEqual(['blueLights', 'onlyAScratch']);
    for (const kind of ['tornado', 'meteor'])
      p.frame([event('disasterOver', { kind, damaged: 9, destroyed: 9 })]);
    expect(p.won()).toContain('fullSet');
    for (const kind of ['cloudy', 'rain', 'storm', 'snow', 'fog', 'heat']) {
      expect(p.won()).not.toContain('bitOfEverything');
      p.g.world.stats.weather.kind = kind;
      p.frame();
    }
    expect(p.won()).toContain('bitOfEverything');
  });

  it('a photo is of a season, a weather and an hour, as the player set them', async () => {
    const p = page();
    p.book.begin();
    await p.settle();
    // The city's own: March, clear, five in the evening.
    p.g.photo = { hour: null, season: null, weather: null, running: true };
    p.book.count('photos');
    expect(p.won()).toEqual(['sayCheese']);
    expect(p.book.record.seen).toEqual({ photoSeasons: ['spring'] });
    p.g.photo = { hour: 3.5, season: 'autumn', weather: 'storm', running: true };
    p.book.count('photos');
    expect(p.won()).toEqual(['flashPhoto', 'nightOwl', 'sayCheese']);
    for (const season of ['summer', 'winter']) {
      p.g.photo = { hour: 12, season, weather: null, running: true };
      p.book.count('photos');
    }
    expect(p.won()).toContain('fourSeasons');
  });

  it('riding along takes a minute of it, with the city moving; a storm’s chased only in a storm', async () => {
    const p = page();
    p.book.begin();
    await p.settle();
    p.g.photo = { follow: { kind: 'car' }, running: false };
    p.second(90);
    p.g.photo = { follow: { kind: 'bus' }, running: true };
    p.second(90);
    p.g.photo = { follow: { kind: 'car' }, running: true };
    p.second(59);
    expect(p.won()).toEqual([]);
    p.second();
    expect(p.won()).toEqual(['areWeThereYet']);
    p.g.world.disasters.active = [{ kind: 'tornado', start: 700, end: 900 }];
    p.second(10);
    expect(p.won()).toEqual(['areWeThereYet']);
    p.g.world.displayTick = 750;
    p.second(5);
    expect(p.won()).toEqual(['areWeThereYet', 'stormChaser']);
  });

  it('friends, matches, challenges, lessons and things of the player’s own', async () => {
    const p = page();
    p.book.begin();
    await p.settle();
    const mate = { online: true, joining: false };
    p.g.net = { session: { isHost: true, players: [mate, { online: false, joining: false }] } };
    p.second(40);
    expect(p.won()).toEqual([]);
    p.g.net = { session: { isHost: true, players: [mate, mate] } };
    p.second(29);
    expect(p.won()).toEqual([]);
    p.second();
    expect(p.won()).toEqual(['twoHeads']);
    p.g.net = { session: { isHost: true, players: [mate, mate, mate, mate] } };
    p.second();
    expect(p.won()).toEqual(['fullTable', 'twoHeads']);
    // A match that is over already as the page opens was somebody's, but it is counted by being played.
    p.g.match.phase = 'over';
    p.second();
    expect(p.won()).not.toContain('onYourMarks');
    for (const phase of ['playing', 'final', 'over', 'over']) {
      p.g.match.phase = phase;
      p.second();
    }
    expect(p.won()).toContain('onYourMarks');
    expect(p.book.record.counts.matches).toBe(1);
    p.g.challengePost.reply = { ok: false };
    p.second();
    expect(p.won()).not.toContain('mayorOfTheWeek');
    p.g.challengePost.reply = { ok: true };
    p.second(3);
    expect(p.book.record.counts.challenges).toBe(1);
    p.g.settings.lessonsDone = ['traffic', 'money', 'war'];
    p.g.world.civics.set(1, { look: 'theirs' });
    p.second();
    expect(p.won()).toContain('brightSpark');
    expect(p.won()).not.toContain('myOwnWork');
    p.g.world.civics.set(2, { look: 'mine' });
    p.g.world.stats.map = { editor: true };
    p.second();
    expect(p.won()).toContain('myOwnWork');
    expect(p.won()).not.toContain('mapMaker');
    p.g.world.stats.map = { editor: false };
    p.second();
    expect(p.won()).toContain('mapMaker');
  });

  it('a look is worn only once its sticker is won, and taken off again; two tabs share a book', async () => {
    const p = page();
    p.book.begin();
    await p.settle();
    p.book.wear('lamp', 'lamp-lantern');
    expect(p.book.look('lamp')).toBeNull();
    p.g.world.stats.achievements.lightsOn = 700;
    p.frame([event('achievement')]);
    p.book.wear('lamp', 'bench-green');
    expect(p.book.look('lamp')).toBeNull();
    p.book.wear('lamp', 'lamp-lantern');
    expect(p.book.look('lamp')?.name).toBe('Lanterns');
    expect(kept().looks).toEqual({ lamp: 'lamp-lantern' });
    // Another tab sticks one in meanwhile: neither loses the other's.
    const other = page();
    other.book.begin();
    await other.settle();
    other.g.photo = { hour: 12, season: 'summer', weather: null, running: true };
    other.book.count('photos');
    p.frame([event('fireOut')]);
    expect(Object.keys(kept().won).sort()).toEqual(['lightsOn', 'sayCheese']);
    expect(kept().counts).toEqual({ photos: 1, fires: 1 });
    p.book.wear('lamp', null);
    expect(kept().looks).toEqual({});
  });
});

describe.skipIf(lifeReady('stickers'))('a book that isn’t ready', () => {
  it('counts nothing, wins nothing and keeps nothing', async () => {
    const p = page({ facts: { parks: 12 } });
    p.book.begin();
    p.book.count('photos');
    p.frame([event('fireOut')]);
    p.second(5);
    await p.settle();
    expect(p.won()).toEqual([]);
    expect(store.size).toBe(0);
  });
});

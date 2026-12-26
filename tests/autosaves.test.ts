import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeIdb } from './fakeIdb';
import { Sim } from '../src/sim/sim';
import type { SaveMeta } from '../src/sim/save';
import { packSave } from '../src/sim/saveBytes';
import type { Game as GameClass } from '../src/game';

/**
 * Whose the autosave is (December 2026). There was one autosave slot and whatever city was on the page
 * wrote to it: a player whose city lived only there lost it by starting another and putting the phone
 * away, or by looking in on a friend's room. Now a city that finds another's autosave there puts it aside
 * under its own name first, each city has one, and nothing with people in it is ever thrown away.
 */
let idb: FakeIdb;
let Game: typeof GameClass;
let saves: typeof import('../src/client/saves');
let auto: typeof import('../src/client/autosave');

beforeEach(async () => {
  idb = new FakeIdb();
  vi.stubGlobal('indexedDB', idb);
  ({ Game } = await import('../src/game'));
  saves = await import('../src/client/saves');
  auto = await import('../src/client/autosave');
});
afterEach(() => vi.unstubAllGlobals());

const base = Sim.create({ seed: 'auto', preset: 'river' }).save('2026-12-22T00:00:00.000Z');
let clock = Date.parse('2026-12-22T10:00:00.000Z');

/** A page with a city on it, as far as saving goes; `slot` opens one from the saves. */
async function page(
  name: string,
  o: { pop?: number; tick?: number; slot?: string; scenario?: string; climate?: string } = {},
) {
  let { pop = 1000, tick = 5000 } = o;
  const g = Object.create(Game.prototype) as GameClass;
  const opened = o.slot ? await saves.readSlot(o.slot) : null;
  if (o.slot && !opened) throw new Error(`no save in ${o.slot}`);
  if (opened) ({ cityName: name, population: pop, tick } = opened.meta);
  const at = { pop, tick };
  Object.assign(g, {
    settings: { autosaveMinutes: 5 },
    mode: 'play',
    readOnly: false,
    lessonTown: false,
    saving: false,
    net: null,
    region: null,
    boundRegion: null,
    slot: null,
    manualSaves: 0,
    lastSavedAt: 0,
    hideSaves: 0,
    match: { active: false, kept: null },
    timelapse: { key: null },
    life: { save: () => undefined },
    buildings: { forSave: () => [] },
    looksInCity: () => [],
    notify: () => undefined,
    toast: () => undefined,
    world: {
      options: {},
      stats: {
        cityName: name,
        bankrupt: false,
        scenario: o.scenario ? { id: o.scenario } : null,
        tick,
        weather: { climate: o.climate ?? 'temperate' },
      },
    },
    client: {
      // (The worker's part: the finished file, with the page's lines in its head.)
      savePacked: (add: Partial<SaveMeta>) =>
        Promise.resolve(
          packSave({
            ...structuredClone(base),
            meta: {
              ...base.meta,
              cityName: name,
              population: at.pop,
              tick: at.tick,
              savedAt: new Date((clock += 60_000)).toISOString(),
              ...add,
            },
          }),
        ),
    },
  });
  g.city = opened ? auto.openedCity(o.slot!, opened.meta) : auto.newCity(tick);
  return {
    g,
    at,
    /** Time passes, and the page is put away (a phone's app switcher). */
    away: async (ticks = 100, people = 0) => {
      at.tick += ticks;
      at.pop += people;
      expect(await g.saveOnHide(1e9)).toBe(true);
    },
  };
}
const list = async () => (await saves.listSlots()).map((s) => `${s.label} | ${s.cityName} | ${s.population}`);

describe('on the way down into the street', () => {
  /** The same page, with the way down and what is there stood in for. */
  async function walker(name: string, minutes = 5) {
    const { g, at } = await page(name);
    const { STREET } = await import('../src/client/streetPart');
    vi.spyOn(STREET, 'load').mockResolvedValue({ goDown: () => ({}) } as never);
    Object.assign(g, { settings: { autosaveMinutes: minutes }, onlyTheView: () => undefined });
    Object.assign(g, { mates: { down: () => undefined }, street: null, screens: [], health: {} });
    vi.spyOn(performance, 'now').mockReturnValue(120_000);
    const down = async () => {
      g.street = null;
      expect(await g.goDown({ x: 0, z: 0 })).toBe(true);
      await vi.waitFor(() => expect(g.saving).toBe(false));
    };
    return { g, at, down };
  }
  afterEach(() => vi.restoreAllMocks());

  it('what was built is kept first: a phone may close the page down there', async () => {
    const { g, at, down } = await walker('Walkerton');
    // Opened two minutes ago, and no autosave has been due yet.
    g.lastSavedAt = 1;
    at.pop = 1250;
    await down();
    expect(await list()).toEqual(['Autosave | Walkerton | 1250']);
    // Up and down again at once writes nothing new.
    at.pop = 1300;
    await down();
    expect(await list()).toEqual(['Autosave | Walkerton | 1250']);
  });

  it('nothing is written for a player who has turned autosaving off', async () => {
    const { g, down } = await walker('Offham', 0);
    g.lastSavedAt = 1;
    await down();
    expect(await list()).toEqual([]);
  });
});

describe('a save’s card', () => {
  it('knows the land its town stands on, and nothing a file made up', async () => {
    await (await page('Dustwater', { climate: 'arid' })).away();
    expect((await saves.listSlots()).find((s) => s.cityName === 'Dustwater')!.climate).toBe('arid');
    const odd = { ...structuredClone(base), meta: { ...base.meta, climate: '<b>moon</b>' } };
    expect(saves.slotRecord('import', odd).climate).toBeUndefined();
  });
});

describe('a city file brought in, whose head says anything', () => {
  /** A good city's file, its head as the test would have it. */
  const file = (meta: object, more: object = {}) => ({
    ...base,
    ...more,
    meta: { title: 'Citybloom', ...meta } as unknown as SaveMeta,
  });
  const whole = { cityName: 'Good', population: 1610, tick: 11_520, savedAt: '2026-12-20T00:00:00.000Z' };
  /** What the menu and the list of saves ask of each save they show. */
  const shows = (s: Awaited<ReturnType<typeof saves.listSlots>>[number]) =>
    `${s.label} | ${s.cityName} | ${s.population.toLocaleString('en-US')}`;

  it('is listed among the others: the main menu was gone on every visit after', async () => {
    await saves.writeSlot('s1', file(whole), 'Good');
    // Nothing at all, and everything of the wrong kind.
    await saves.writeSlot('s2', file({}));
    const odd = { cityName: 7, population: '12', tick: -4, savedAt: 9, city: {}, challenge: { week: 'x' } };
    await saves.writeSlot('s3', file(odd), 'Odd');
    const all = await saves.listSlots();
    expect(all.map(shows).sort()).toEqual(['City | City | 0', 'Good | Good | 1,610', 'Odd | City | 0']);
    expect(all[0]).toMatchObject({ slot: 's1', tick: 11_520 });
    expect(all.map((s) => s.challenge ?? s.city)).toEqual([undefined, undefined, undefined]);
  });

  it('kept before this, it is put right as it is listed, and doesn’t stop the autosave', async () => {
    const a = await page('Ashford', { pop: 300 });
    await a.away();
    // As the last version stored what the file said.
    const rows = idb.stores.get('saves')!.rows;
    for (const slot of ['s2', 'auto-c1', 'auto-c2'])
      rows.set(slot, { slot, label: 'No figures (imported)', bytes: 9, data: new Uint8Array(1) });
    expect((await saves.listSlots()).map(shows)).toContain('No figures (imported) | City | 0');
    const b = await page('Brookton', { pop: 50 });
    await b.away();
    expect(await list()).toEqual(
      expect.arrayContaining(['Autosave | Brookton | 50', 'Autosave: Ashford | Ashford | 300']),
    );
  });

  it('is a city of this game’s, and one a newer version made is known by its version', async () => {
    const read = (f: object) => saves.importSaveFile(new File([JSON.stringify(f)], 'a.citybloom'));
    const good = await read(file(whole));
    expect(good.meta.cityName).toBe('Good');
    expect(saves.fromNewer(good)).toBe(false);
    expect(saves.fromNewer(await read(file(whole, { version: base.version + 1 })))).toBe(true);
    for (const not of [
      {},
      { meta: {}, state: {} },
      { ...base, format: 'citybloom-map' },
      { ...base, state: null },
    ])
      await expect(read(not)).rejects.toThrow();
  });
});

describe('a second city and the first one’s autosave', () => {
  it('starting another and putting the page away keeps both, each by its name', async () => {
    const a = await page('Ashford', { pop: 21_134 });
    await a.away();
    const b = await page('Brookton', { pop: 0, tick: 0 });
    await b.away();
    // The city played last is what Continue opens.
    expect(await list()).toEqual(['Autosave | Brookton | 0', 'Autosave: Ashford | Ashford | 21134']);
    expect((await saves.readSlot('auto'))!.meta.cityName).toBe('Brookton');
    // Back to Ashford from the list: it has the slot again, Brookton steps aside, and there's one of each.
    const kept = (await saves.listSlots()).find((s) => s.cityName === 'Ashford')!;
    const again = await page('', { slot: kept.slot });
    await again.away(100, 6);
    expect(await list()).toEqual(['Autosave | Ashford | 21140', 'Autosave: Brookton | Brookton | 0']);
    await again.away(100, 6);
    expect(await list()).toHaveLength(2);
  });

  it('puts one aside and writes the other in one go, so a page closed halfway loses neither', async () => {
    await (await page('Ashford')).away();
    const before = idb.commits;
    await (await page('Brookton')).away();
    expect(idb.commits - before).toBe(1);
  });

  it('an autosave from before this, which says nothing of whose it is, is kept too', async () => {
    // As every build until now wrote it.
    await saves.writeSlot(
      'auto',
      { ...base, meta: { ...base.meta, cityName: 'Oldham', population: 900 } },
      'Autosave',
    );
    await (await page('Brookton')).away();
    expect((await list()).sort()).toEqual(['Autosave | Brookton | 1000', 'Autosave: Oldham | Oldham | 900']);
    // Opened again it is the same city from then on, and goes on in the one slot.
    const kept = (await saves.listSlots()).find((s) => s.cityName === 'Oldham')!;
    const old = await page('', { slot: kept.slot });
    await old.away();
    await old.away();
    expect((await list()).sort()).toEqual([
      'Autosave | Oldham | 900',
      'Autosave: Brookton | Brookton | 1000',
    ]);
  });

  it('continuing from an old autosave writes over it, as ever', async () => {
    await saves.writeSlot(
      'auto',
      { ...base, meta: { ...base.meta, cityName: 'Oldham', population: 900 } },
      'Autosave',
    );
    const old = await page('', { slot: 'auto' });
    await old.away(100, 1);
    await old.away(100, 1);
    expect(await list()).toEqual(['Autosave | Oldham | 902']);
  });

  it('a hand save opened to look back doesn’t write over the autosave that’s further on', async () => {
    const a = await page('Ashford', { pop: 100, tick: 1000 });
    expect(await a.g.saveTo('s1', 'Ashford, early', true)).toBe(true);
    await a.away(90_000, 20_000);
    const early = await page('', { slot: 's1' });
    await early.away(50);
    expect((await list()).sort()).toEqual([
      'Ashford, early | Ashford | 100',
      'Autosave | Ashford | 100',
      'Autosave: Ashford | Ashford | 20100',
    ]);
    // The other way about, a hand save made just now holds all the autosave did: nothing is put aside.
    const now = await page('Kitsbury', { tick: 100 });
    await now.away();
    expect(await now.g.saveTo('s2', undefined, true)).toBe(true);
    await (await page('', { slot: 's2' })).away();
    expect((await list()).filter((l) => l.includes('Kitsbury'))).toHaveLength(2);
  });

  it('one city in two tabs: the first, looked at again, goes on from where it was played to in the second', async () => {
    const goTo = vi.fn();
    vi.stubGlobal('location', { pathname: '/', replace: goTo });
    const first = await page('Ashford', { pop: 1000 });
    let went = clock;
    await first.away();
    await first.g.cameBack(went);
    expect(goTo, 'its own save').not.toHaveBeenCalled();
    went = clock;
    await first.away();
    // An invite opened another tab; from there, Continue, and an hour of play.
    const second = await page('', { slot: 'auto' });
    await second.away(40_000, 3000);
    await first.g.cameBack(went);
    expect(goTo.mock.calls).toEqual([['/?load=auto&tab=1']]);
    // (Another city's autosave since: this one's stands aside.)
    await (await page('Brookton')).away();
    await first.g.cameBack(went);
    expect(goTo).toHaveBeenLastCalledWith(`/?load=auto-${first.g.city.id}&tab=1`);
    // Not from a friend's room, in a region, nor when the city here is the one further on.
    goTo.mockClear();
    Object.assign(first.g, { net: {} });
    await first.g.cameBack(went);
    Object.assign(first.g, { net: null, region: {} });
    await first.g.cameBack(went);
    Object.assign(first.g, { region: null });
    first.g.world.stats.tick = 90_000;
    await first.g.cameBack(went);
    expect(goTo).not.toHaveBeenCalled();
  });

  it('an earlier save opened to look back at isn’t taken from the player as they look away and back', async () => {
    const goTo = vi.fn();
    vi.stubGlobal('location', { pathname: '/', replace: goTo });
    const a = await page('Ashford', { pop: 100, tick: 1000 });
    expect(await a.g.saveTo('s1', 'Ashford, early', true)).toBe(true);
    await a.away(90_000, 20_000);
    const early = await page('', { slot: 's1' });
    await early.g.cameBack(clock);
    expect(goTo).not.toHaveBeenCalled();
  });

  it('going back to an earlier save and playing on: another city takes neither autosave away', async () => {
    const a = await page('Ashford', { pop: 100, tick: 1000 });
    expect(await a.g.saveTo('s1', 'Ashford, early', true)).toBe(true);
    // On to a year that went wrong, and back to the save before it.
    await a.away(90_000, 20_000);
    const again = await page('', { slot: 's1' });
    await again.away(40_000, 9_000);
    await (await page('Brookton')).away();
    await (await page('Kitsbury')).away();
    const ashfords = async () =>
      (await saves.listSlots()).filter((s) => s.label === 'Autosave: Ashford').map((s) => s.population);
    expect((await ashfords()).sort((x, y) => x - y)).toEqual([9100, 20100]);
    // Taken up again it's the autosave, and its place in the list goes; the other stays.
    const kept = (await saves.listSlots()).find((s) => s.population === 9100)!;
    const on = await page('', { slot: kept.slot });
    await on.away(100, 1);
    await on.away(100, 1);
    expect((await saves.readSlot('auto'))!.meta.population).toBe(9102);
    expect(await ashfords()).toEqual([20100]);
    await (await page('Kitsbury')).away();
    expect((await ashfords()).sort((x, y) => x - y)).toEqual([9102, 20100]);
  });
});

describe('the number of autosaves', () => {
  it('is one for each city, and the emptiest go first: never one with people in it', async () => {
    await (await page('Ashford', { pop: 21_134 })).away();
    for (let k = 0; k < 12; k++) await (await page(`Empty${k}`, { pop: 0, tick: 0 })).away();
    const left = await saves.listSlots();
    expect(left.map((s) => s.cityName)).toContain('Ashford');
    expect(left.filter((s) => s.population === 0)).toHaveLength(1 + auto.SPARE_AUTOSAVES);
    // The newest of the empty ones are the ones that stay.
    expect(left.map((s) => s.cityName)).toContain('Empty11');
    expect(left.map((s) => s.cityName)).not.toContain('Empty0');
    for (let k = 0; k < 12; k++) await (await page(`Lived${k}`, { pop: 50 })).away();
    const all = (await saves.listSlots()).map((s) => s.cityName);
    expect(all).toContain('Ashford');
    for (let k = 0; k < 12; k++) expect(all).toContain(`Lived${k}`);
  });

  it('tries at one scenario don’t pile up, and never push out a city', async () => {
    await (await page('Ashford', { pop: 21_134 })).away();
    for (let k = 0; k < 9; k++) await (await page('Brinkton', { pop: 4000 + k, scenario: 'brink' })).away();
    const left = await saves.listSlots();
    expect(left.filter((s) => s.cityName === 'Brinkton')).toHaveLength(1 + auto.SPARE_AUTOSAVES);
    expect(left[0]!.population).toBe(4008);
    expect(left.map((s) => s.cityName)).toContain('Ashford');
    // The last try at each is a city like any other: another scenario doesn't make it spare.
    await (await page('Valley', { scenario: 'valley' })).away();
    for (let k = 0; k < 9; k++) await (await page(`Empty${k}`, { pop: 0 })).away();
    const now = (await saves.listSlots()).map((s) => s.population);
    expect(now).toContain(4008);
  });

  it('leaves the player’s own saves alone', async () => {
    const a = await page('Ashford');
    for (let k = 0; k < 8; k++) await a.g.saveTo(`s${k}`, `Copy ${k}`, true);
    await a.away();
    for (let k = 0; k < 8; k++) await (await page(`Empty${k}`, { pop: 0 })).away();
    expect((await saves.listSlots()).filter((s) => !auto.isAutosave(s.slot))).toHaveLength(8);
  });
});

describe('a save made by hand', () => {
  it('stays the moment it was when a battle is watched: the city as it is now goes to the autosave', async () => {
    const goTo = vi.fn();
    vi.stubGlobal('location', { pathname: '/', replace: goTo });
    const a = await page('Warton', { pop: 1519, tick: 7859 });
    expect(await a.g.saveTo('s1', 'Before the war', true)).toBe(true);
    // (The battles' own database, beside the saves in this stand-in.)
    idb.stores.set('battles', {
      keyPath: 'id',
      rows: new Map([['raid-1', { id: 'raid-1', townKey: null }]]),
    });
    a.at.tick = 36_749;
    a.at.pop = 1522;
    await a.g.watchBattle('raid-1');
    expect((await list()).sort()).toEqual(['Autosave | Warton | 1522', 'Before the war | Warton | 1519']);
    // And Back to my city opens the city as it was left.
    const back = `auto-${a.g.city.id}`;
    expect(goTo).toHaveBeenCalledWith(`/?battle=raid-1&back=${back}`);
    await saves.openSave(back);
    expect(goTo).toHaveBeenLastCalledWith('/?load=auto');
    // Also when another tab's city has been saved meanwhile, and this one's autosave stands aside for it.
    await (await page('Ashford', { pop: 3000 })).away();
    await saves.openSave(back);
    expect(goTo).toHaveBeenLastCalledWith(`/?load=${back}`);
    expect((await saves.readSlot(back))?.meta.cityName).toBe('Warton');
  });

  it('never goes where the weekly challenge saves itself, for the next one to write over', async () => {
    const week = (n: number) => ({ id: `week-${n}`, week: n });
    const challenge = async (n: number) => {
      const c = await page('Challenge town', { pop: 0, scenario: `week-${n}` });
      c.g.world.options.challenge = week(n) as never;
      const pack = c.g.client.savePacked.bind(c.g.client);
      c.g.client.savePacked = (add) => pack({ ...add, challenge: { week: n, done: false } });
      expect(await c.g.saveTo('auto', 'Autosave', true)).toBe(true);
    };
    await challenge(49);
    // (The Save screen doesn't offer it; nor does anything else that names it get there.)
    expect(auto.gamesOwn('challenge')).toBe(true);
    const a = await page('Ashford', { pop: 3000 });
    expect(await a.g.saveTo('challenge', 'Challenge, week 50', true)).toBe(true);
    expect((await list()).sort()).toEqual([
      'Ashford | Ashford | 3000',
      'Challenge, week 50 | Challenge town | 0',
    ]);
    await challenge(50);
    expect((await list()).sort()).toEqual([
      'Ashford | Ashford | 3000',
      'Challenge, week 51 | Challenge town | 0',
    ]);
  });

  it('that went there before this is moved out of the challenge’s way, not written over', async () => {
    await saves.writeSlot(
      'challenge',
      { ...base, meta: { ...base.meta, cityName: 'Ashford', population: 3000 } },
      'Challenge, week 50',
    );
    const c = await page('Challenge town', { pop: 0, scenario: 'week-50' });
    c.g.world.options.challenge = { id: 'week-50', week: 50 } as never;
    expect(await c.g.saveTo('auto', 'Autosave', true)).toBe(true);
    expect((await list()).sort()).toEqual([
      'Ashford | Ashford | 3000',
      'Challenge, week 51 | Challenge town | 0',
    ]);
  });
});

describe('a friend’s room and the player’s own autosave', () => {
  it('a city seen in a friend’s room has a slot of its own, and the player’s is untouched', async () => {
    const mine = await page('Samford', { pop: 300 });
    await mine.away();
    const guest = await page('Roomsby', { pop: 5000 });
    guest.g.city = auto.roomCity('7KQ2MX');
    await guest.away();
    await guest.away();
    expect((await saves.readSlot('auto'))!.meta.cityName).toBe('Samford');
    expect(await list()).toEqual(['Shared: Roomsby | Roomsby | 5000', 'Autosave | Samford | 300']);
    // The same room another day writes over the last look at it, however far it had got.
    const again = await page('Roomsby', { pop: 4000, tick: 10 });
    again.g.city = auto.roomCity('7KQ2MX');
    await again.away();
    expect(await list()).toEqual(['Shared: Roomsby | Roomsby | 4000', 'Autosave | Samford | 300']);
  });

  it('played on alone after leaving, it’s a city of the player’s: neither the room nor their own is lost to it', async () => {
    await (await page('Samford', { pop: 300 })).away();
    const guest = await page('Roomsby', { pop: 5000 });
    Object.assign(guest.g, {
      net: { leave: () => undefined },
      roomModels: { detach: () => undefined },
      mates: { use: () => undefined },
    });
    Object.assign(guest.g.client, { setSpeed: () => undefined });
    guest.g.city = auto.roomCity('7KQ2MX');
    await guest.away();
    guest.g.leaveRoom();
    await guest.away(500, 70);
    expect(await list()).toEqual([
      'Autosave | Roomsby | 5070',
      'Shared: Roomsby | Roomsby | 5000',
      'Autosave: Samford | Samford | 300',
    ]);
    // Back to the room: the copy played alone isn't written over.
    const back = await page('Roomsby', { pop: 8000, tick: 90_000 });
    back.g.city = auto.roomCity('7KQ2MX');
    await back.away();
    expect((await list()).sort()).toEqual([
      'Autosave | Roomsby | 5070',
      'Autosave: Samford | Samford | 300',
      'Shared: Roomsby | Roomsby | 8000',
    ]);
    // And opening the shared copy to play alone starts another city, leaving the shared one as it was.
    const shared = (await saves.listSlots()).find((s) => s.label === 'Shared: Roomsby')!;
    const alone = await page('', { slot: shared.slot });
    await alone.away(10, 1);
    expect((await list()).sort()).toEqual([
      'Autosave | Roomsby | 8001',
      'Autosave: Roomsby | Roomsby | 5070',
      'Autosave: Samford | Samford | 300',
      'Shared: Roomsby | Roomsby | 8000',
    ]);
  });

  /** The player's own city in the room they made, and the page after a phone closed that one. */
  const inOwnRoom = async (mine: ReturnType<typeof auto.sharedCity>, o: { pop: number; tick: number }) => {
    const p = await page('Ashford', o);
    const net = { mine, saved: (m: typeof mine) => void (net.mine = m), leave: () => undefined };
    Object.assign(p.g, { net });
    p.g.city = auto.cityInRoom('7KQ2MX', mine);
    return { ...p, net };
  };

  it('a phone closes the page of the one who made the room: back in it, their city saves itself where it did', async () => {
    const first = await page('Ashford', { pop: 300 });
    await first.away();
    const { id } = first.g.city;
    let { mine } = (await inOwnRoom(auto.sharedCity(first.g.city), { pop: 900, tick: 9000 })).net;
    // (Not "Shared: Ashford" beside it, which five looks at friends' rooms would push out.)
    for (let k = 1; k <= 7; k++) {
      const back = await inOwnRoom(mine, { pop: 1000 * k, tick: 10_000 * k });
      await back.away();
      ({ mine } = back.net);
      const guest = await page(`Roomsby ${k}`, { pop: 50 });
      guest.g.city = auto.roomCity(`7ROOM${k}`);
      await guest.away();
    }
    const kept = (await saves.listSlots()).filter((s) => !s.label.startsWith('Shared'));
    expect(kept.map((s) => [s.slot, s.city, s.population])).toEqual([['auto', id, 7000]]);
    expect((await saves.latestOf(id))!.meta.population).toBe(7000);
  });

  it('and one who has played it on alone since loses neither, whichever is further on', async () => {
    const first = await page('Ashford', { pop: 300 });
    await first.away();
    const room = auto.sharedCity(first.g.city);
    const alone = await page('', { slot: 'auto' });
    await alone.away(100, 20);
    const back = await inOwnRoom(room, { pop: 5000, tick: 90_000 });
    await back.away();
    expect(await list()).toEqual(['Autosave | Ashford | 5000', 'Autosave: Ashford | Ashford | 320']);
    // Another evening: the room's over the room's, and the other stays where it is.
    const again = await inOwnRoom(back.net.mine, { pop: 6000, tick: 95_000 });
    await again.away();
    expect(await list()).toEqual(['Autosave | Ashford | 6000', 'Autosave: Ashford | Ashford | 320']);
  });

  it('nothing but a city of this browser’s own is taken for one', () => {
    const guest = auto.roomCity('7KQ2MX');
    for (const mine of [null, undefined, {}, { id: 'room7ABCDE', wrote: 'x' }, { id: '../x' }, { id: 7 }])
      expect(auto.cityInRoom('7KQ2MX', mine as never)).toEqual(guest);
  });

  it('a challenge being played in a friend’s room keeps out of the player’s own challenge', async () => {
    const guest = await page('Challenge town');
    guest.g.city = auto.roomCity('7KQ2MX');
    const def = { id: 'week-3', week: 3 };
    guest.g.world.options.challenge = def as never;
    guest.g.world.stats.scenario = { id: 'week-3' } as never;
    await guest.away();
    expect((await saves.listSlots()).map((s) => s.slot)).toEqual(['auto-room7KQ2MX']);
  });

  it('nor does it go over the player’s own try once they have left the room and play it on alone', async () => {
    /** Saves this city as a challenge's, week 4's unless it says so. */
    const challenge = (p: Awaited<ReturnType<typeof page>>, week = 3) => {
      const { g } = p;
      g.world.options.challenge = { id: `week-${week}`, week } as never;
      g.world.stats.scenario = { id: `week-${week}` } as never;
      const pack = g.client.savePacked.bind(g.client);
      g.client.savePacked = (add) => pack({ ...add, challenge: { week, done: false } });
      return p;
    };
    const mine = challenge(await page('Challenge town', { pop: 11 }));
    await mine.away();
    await mine.away();
    const guest = challenge(await page('Challenge town', { pop: 700 }));
    Object.assign(guest.g, {
      net: { leave: () => undefined },
      roomModels: { detach: () => undefined },
      mates: { use: () => undefined },
    });
    Object.assign(guest.g.client, { setSpeed: () => undefined });
    guest.g.city = auto.roomCity('7KQ2MX');
    guest.g.leaveRoom();
    await guest.away();
    await guest.away();
    const both = ['Autosave | Challenge town | 700', 'Challenge, week 4 | Challenge town | 11'];
    expect((await list()).sort()).toEqual(both);
    // Their own try goes on where it was, and so does the friend's.
    await challenge(await page('', { slot: 'challenge' })).away();
    await challenge(await page('', { slot: 'auto' })).away();
    expect((await list()).sort()).toEqual(both);
    // Last week's town, kept by hand and opened again, leaves this week's try alone too.
    await saves.writeSlot('s1', await guest.g.client.savePacked({ city: 'c-last' }), 'Last week’s');
    const last = challenge(await page('', { slot: 's1' }), 2);
    await last.away(10, 50);
    expect((await list()).sort()).toEqual([
      'Autosave | Challenge town | 750',
      'Autosave: Challenge town | Challenge town | 700',
      both[1],
      'Last week’s | Challenge town | 700',
    ]);
    // A new try is the one kept there from now on.
    await challenge(await page('Challenge town', { pop: 2 })).away();
    expect((await list()).filter((s) => s.startsWith('Challenge,'))).toEqual([
      'Challenge, week 4 | Challenge town | 2',
    ]);
  });
});

describe('the city to bring to friends from the main menu', () => {
  it('is the latest, but never the week’s challenge the player is in the middle of', async () => {
    const info = (slot: string, challenge?: { week: number; done: boolean }) =>
      ({ slot, cityName: slot, challenge }) as import('../src/client/saves').SlotInfo;
    const latest = (...all: ReturnType<typeof info>[]) => auto.latestToShare(all)?.slot;
    expect(latest(info('challenge', { week: 3, done: false }), info('auto'), info('s1'))).toBe('auto');
    expect(latest(info('challenge', { week: 3, done: false }))).toBeUndefined();
    // One that is over keeps its score, and a friend's played on alone has none to lose.
    expect(latest(info('challenge', { week: 3, done: true }), info('auto'))).toBe('challenge');
    expect(latest(info('auto', { week: 3, done: false }), info('s1'))).toBe('auto');
  });
});

describe('a city shared from this browser', () => {
  it('has its copies of each evening told apart by when they were kept, and known as the player’s city', async () => {
    const { keepRoomCopy } = await import('../src/net/multiplayer');
    const { encodeSnapshot } = await import('../src/net/snapshot');
    const a = await page('Ashford', { pop: 300 });
    vi.useFakeTimers({ now: Date.parse('2026-12-20T20:00:00.000Z'), toFake: ['Date'] });
    for (const code of ['AMDEWS', 'AYFGAT']) {
      // The room's own has no date: every player makes the same bytes of it.
      const save = { ...base, meta: { ...base.meta, cityName: 'Ashford', savedAt: '' } };
      const { parts } = encodeSnapshot({ save, history: [], seq: 0, eventHash: 0 }, 's');
      await keepRoomCopy(code, parts, { city: a.g.city.id });
      vi.setSystemTime(Date.now() + 86_400_000);
    }
    vi.useRealTimers();
    expect((await saves.listSlots()).map((s) => [s.slot, s.label, s.savedAt])).toEqual([
      ['roomAYFGAT', 'Shared: Ashford', '2026-12-21T20:00:00.000Z'],
      ['roomAMDEWS', 'Shared: Ashford', '2026-12-20T20:00:00.000Z'],
    ]);
    // Opened again it's the same city, with the one autosave, not another of the same name.
    const back = await page('', { slot: 'roomAYFGAT' });
    await back.away();
    expect((await saves.listSlots()).filter((s) => s.slot.startsWith('auto')).map((s) => s.city)).toEqual([
      a.g.city.id,
    ]);
  });
});

describe('a save by hand while the city is shared from this browser', () => {
  it('never goes where the room keeps its own copy, for the next one to write over', async () => {
    const { keepRoomCopy } = await import('../src/net/multiplayer');
    const { encodeSnapshot } = await import('../src/net/snapshot');
    const a = await page('Ashford', { pop: 300 });
    const copy = async (population: number) => {
      const save = { ...base, meta: { ...base.meta, cityName: 'Ashford', population, savedAt: '' } };
      const { parts } = encodeSnapshot({ save, history: [], seq: 0, eventHash: 0 }, 's');
      await keepRoomCopy('AMDEWS', parts, { city: a.g.city.id });
    };
    await copy(300);
    // (The Save screen doesn't offer it; nor does anything else that names it get there.)
    expect(auto.gamesOwn('roomAMDEWS')).toBe(true);
    a.at.pop = 310;
    expect(await a.g.saveTo('roomAMDEWS', 'Shared: Ashford', true)).toBe(true);
    await copy(320);
    expect((await list()).sort()).toEqual(['Ashford | Ashford | 310', 'Shared: Ashford | Ashford | 320']);
  });
});

describe('a save that can’t be kept, and one asked for in the middle of another', () => {
  it('a full disk: nothing is said to be saved that isn’t, and what was there stays', async () => {
    const a = await page('Ashford', { pop: 21_134 });
    const said: string[] = [];
    a.g.toast = (text: string) => said.push(text);
    Object.assign(a.g, { unsavedSaid: -Infinity });
    await a.away();
    expect(await a.g.saveTo('s1', 'Ashford, early')).toBe(true);
    idb.refuses = 'QuotaExceededError';
    // (The browser answers the save, and throws it away as its transaction ends.)
    expect(await a.g.saveTo('s1', 'Ashford, later')).toBe(false);
    expect(await a.g.saveTo('s2', 'Ashford, copy')).toBe(false);
    expect(await a.g.saveTo('auto', undefined, true)).toBe(false);
    expect(said).toEqual([
      'Saved “Ashford, early”',
      ...Array<string>(3).fill(
        'The city couldn’t be saved. There’s no room left for saves here: delete one you don’t need, or export the city to a file.',
      ),
    ]);
    expect((await list()).sort()).toEqual(['Ashford, early | Ashford | 21134', 'Autosave | Ashford | 21134']);
    // Room made: the next one lands.
    idb.refuses = null;
    expect(await a.g.saveTo('s2', 'Ashford, copy', true)).toBe(true);
  });

  it('leaving for the menu during an autosave saves the city as it is now, and says nothing is wrong', async () => {
    const a = await page('Ashford', { pop: 100 });
    const autosave = a.g.saveTo('auto', 'Autosave', true);
    expect(a.g.saving).toBe(true);
    const leaving = a.g.saveTo('auto', 'Autosave', true);
    expect(await Promise.all([autosave, leaving])).toEqual([true, true]);
    expect(a.g.saving).toBe(false);
    // Its own is written over, not put aside as another city's.
    expect(await list()).toEqual(['Autosave | Ashford | 100']);
  });
});

describe('a save as a file, to give away', () => {
  it('says nothing that would let whoever opens it into a friend’s room or a region', () => {
    const invite = 'A7KQ2M-BCDF-GHJK-MNPQ';
    const meta = { ...base.meta, city: auto.roomCity('7KQ2MX').id, timelapse: 'room-7KQ2MX' };
    const save = { ...base, meta: { ...meta, region: { invite, slot: 1 } } };
    const file = saves.forFile(save);
    expect(JSON.stringify(file.meta)).not.toMatch(/7KQ2MX|A7KQ2M/);
    expect(file.state).toBe(base.state);
    // The save itself keeps them: it is how its own browser comes back.
    expect(save.meta).toMatchObject({ city: 'room7KQ2MX', timelapse: 'room-7KQ2MX', region: { invite } });
  });

  it('keeps what is the city’s own', () => {
    const own = { ...base, meta: { ...base.meta, city: auto.newCity().id, timelapse: 'k3f9' } };
    expect(saves.forFile(own).meta).toEqual(own.meta);
  });
});

describe('a save the browser won’t keep', () => {
  it('isn’t said to be saved: a full device is only noticed as the change is committed', async () => {
    const { g } = await page('Fullbridge');
    const said: string[] = [];
    g.toast = (text) => said.push(text);
    idb.refuses = 'QuotaExceededError';
    expect(await g.saveTo('s1', 'My town')).toBe(false);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/couldn’t be saved.*no room left/);
    expect(await list()).toEqual([]);
    idb.refuses = null;
    expect(await g.saveTo('s1', 'My town')).toBe(true);
    expect(said[1]).toBe('Saved “My town”');
  });

  it('is tried again in a minute, not with every frame, and said once in a while', async () => {
    const { g } = await page('Fullbridge');
    const said: string[] = [];
    g.toast = (text) => said.push(text);
    Object.assign(g, { autosaveFailed: -Infinity, unsavedSaid: -Infinity, lastSavedAt: 1 });
    const asked = vi.spyOn(g.client, 'savePacked');
    let now = 400_000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    idb.refuses = 'QuotaExceededError';
    // Five minutes of frames, as `Game.frame` offers it an autosave with each.
    for (const end = now + 300_000; now < end; now += 1000) await g.autosave(now);
    expect(asked).toHaveBeenCalledTimes(5);
    expect(said).toHaveLength(1);
    // Room again: the next one keeps it.
    idb.refuses = null;
    now += 60_000;
    expect(await g.autosave(now)).toBe(true);
    expect(await list()).toHaveLength(1);
    vi.restoreAllMocks();
  });

  it('is told of as the player is back, not to a phone on its way into a pocket', async () => {
    const a = await page('Fullbridge');
    const said: string[] = [];
    const now = vi.spyOn(performance, 'now').mockReturnValue(100_000);
    Object.assign(a.g, { unsavedSaid: -Infinity, autosaveFailed: -Infinity, pageAway: { gone: true } });
    a.g.toast = (text) => said.push(text);
    idb.refuses = 'QuotaExceededError';
    expect(await a.g.saveOnHide()).toBe(false);
    expect(said).toEqual([]);
    Object.assign(a.g, { pageAway: { gone: false } });
    await a.g.cameBack(clock);
    await a.g.cameBack(clock);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/couldn’t be saved.*no room left/);
    // One that went in after all is nothing to be told of.
    Object.assign(a.g, { pageAway: { gone: true } });
    await a.g.saveOnHide();
    idb.refuses = null;
    now.mockReturnValue(200_000);
    expect(await a.g.saveOnHide()).toBe(true);
    await a.g.cameBack(clock);
    expect(said).toHaveLength(1);
    now.mockRestore();
  });

  it('has Quit leave without it only then and there: played on, the city is saved again as it is left', async () => {
    const { g, at } = await page('Fullbridge');
    const left: string[] = [];
    vi.stubGlobal('location', { pathname: '/', replace: (to: string) => left.push(to) });
    const said: string[] = [];
    g.toast = (text) => said.push(text);
    Object.assign(g, {
      renderer: { controller: {} },
      screens: ['pause'],
      speedBeforeMenu: null,
      leaveRoom: () => undefined,
      drawNow: () => undefined,
    });
    idb.refuses = 'QuotaExceededError';
    await g.quitToMenu();
    expect(left).toEqual([]);
    expect(said.at(-1)).toContain('Choose Quit again to leave without saving');
    // The player makes room and plays on instead, and leaves an hour later.
    g.closeScreen();
    idb.refuses = null;
    at.pop = 4000;
    await g.quitToMenu();
    expect(left).toEqual(['/']);
    expect(await list()).toEqual(['Autosave | Fullbridge | 4000']);
    // The device still full, the second Quit in a row does leave.
    idb.refuses = 'QuotaExceededError';
    await g.quitToMenu();
    expect(left).toHaveLength(1);
    await g.quitToMenu();
    expect(left).toHaveLength(2);
  });

  it('goes in on a new connection when the browser has dropped the last', async () => {
    const { g } = await page('Lostford');
    const open = idb.open.bind(idb);
    // A phone's page back from an hour away: the first connection is dead as it opens.
    idb.open = () => {
      const r = open();
      if (idb.opened === 1) idb.lost = 1;
      return r;
    };
    expect(await g.saveTo('s1', 'My town', true)).toBe(true);
    expect(idb.opened).toBe(2);
    expect(await list()).toHaveLength(1);
  });
});

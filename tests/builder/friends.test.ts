import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../../relay/region';
import { cleanModelPart, KIT_PROTOCOL, MODEL_PART, PROTOCOL_VERSION } from '../../relay/protocol';
import { loopTo, makeRoom, player, stopAll, until, type TestPlayer } from '../../relay/tests/harness';
import { plainName, thingWords } from '../../src/builder/named';
import { TILES } from '../../src/builder/catalogue';
import { STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import { recipeText } from '../../src/builder/text';
import { modelHash } from '../../src/client/modelCheck';
import {
  FRIENDS_KEPT,
  MyBuildings,
  REGION_MODEL_CHARS,
  textOf,
  toBase64,
  WORK_CHARS,
  type StoredModel,
} from '../../src/client/myBuildings';
import { RoomModels } from '../../src/client/roomModels';
import { fetchCitySave, RegionLink } from '../../src/net/regionLink';
import { loopbackPair, type Link } from '../../src/net/link';
import type { Game } from '../../src/game';
import { fitsTarget, targetOfDef } from '../../src/models/customCheck';
import { buildRecipe, type Recipe } from '../../src/models/kit/recipe';
import { Sim } from '../../src/sim/sim';
import { regionReport } from '../../src/sim/systems/region';
import { pageHere } from './pageHere';

/**
 * What a player builds, friends see: straight away in a shared city, and when they visit one. It goes as its recipe,
 * never with the name its maker gave it, and whoever gets one reads it as a stranger's.
 */
pageHere();

const recipe = (id: string) => STARTS.find((s) => s.id === id)!.recipe;
const landmark = (r: Recipe) => targetOfDef(`landmark${Math.round(Math.max(r.w, r.d) / 8)}`);
const SECRET = 'Leo’s house, 12 Acacia Avenue';

/** A page in a room, as far as buildings go: what is worn in the city, and what this page has of it. */
function page(p: TestPlayer, worn: string[]) {
  const buildings = new MyBuildings();
  let redrawn = 0;
  const game = {
    buildings,
    settings: { showFriendsBuildings: true },
    looksInCity: () => worn,
    world: { civics: new Map() },
    renderer: { civics: { redrawLooks: () => redrawn++ } },
    notify: () => undefined,
  };
  const models = new RoomModels(game as unknown as Game);
  models.attach(p.session);
  // A minute on each time, from the page's own clock, by which a refusal is told: late in a long run of the suite
  // that had passed a clock begun at nothing, and what was refused wasn't asked for again.
  let now = 0;
  const look = () => models.frame((now = Math.max(now, performance.now()) + 60_000));
  return { game, buildings, models, look, redrawn: () => redrawn };
}

let players: TestPlayer[] = [];
afterEach(() => {
  stopAll(players);
  players = [];
});

async function room2() {
  const room = makeRoom('KITROO');
  const ada = player('Ada', loopTo(room), Sim.create({ seed: 'kit', cityName: 'Kitbury' }), {
    create: { cityName: 'Kitbury' },
  });
  const bo = player('Bo', loopTo(room), null);
  players = [ada, bo];
  await ada.session.start();
  await bo.session.start();
  await until(() => bo.session.state === 'playing', 20_000, 'Bo in the city');
  return { ada, bo };
}

describe('a building from the builder between friends', () => {
  it('two players in a room: one builds, the other sees it, with no name of the maker’s', async () => {
    const { ada, bo } = await room2();
    const worn: string[] = [];
    const [a, b] = [page(ada, worn), page(bo, worn)];
    const parts: unknown[] = [];
    const take = bo.session.onModelPart!;
    bo.session.onModelPart = (m) => {
      parts.push(m);
      take(m);
    };
    const castle = recipe('castle');
    const mine = (await a.buildings.addRecipe(recipeText(castle), SECRET, landmark(castle)))!;
    worn.push(mine.hash);
    b.look();
    await until(() => !!b.buildings.get(mine.hash), 20_000, 'the castle at Bo’s');
    const got = b.buildings.get(mine.hash)!;
    expect(got.baked).toEqual(mine.baked);
    expect([got.mine, got.name]).toEqual([false, plainName(castle, buildRecipe(castle))]);
    expect(fitsTarget(got, landmark(castle))).toBe(true);
    // One message, a few kilobytes, and nothing in it that Ada typed.
    expect(parts).toHaveLength(1);
    const sent = JSON.stringify(parts[0]);
    expect(sent.length).toBeLessThan(6_500);
    expect(parts[0]).toMatchObject({ kit: true, part: 0, parts: 1 });
    expect(parts[0]).not.toHaveProperty('name');
    expect(atob((parts[0] as { data: string }).data)).not.toMatch(/Leo|Acacia/);

    // Bo hides friends' buildings: nothing is asked for. The host turns them off for all: nothing answers either.
    const shop = (await a.buildings.addRecipe(recipeText(recipe('shop')), SECRET, landmark(recipe('shop'))))!;
    worn.push(shop.hash);
    b.game.settings.showFriendsBuildings = false;
    b.look();
    expect(b.models.stats.asked).toBe(1);
    b.game.settings.showFriendsBuildings = true;
    ada.session.setCustomBuildings(false);
    await until(() => bo.session.room?.rules.customBuildings === false, 5_000, 'the host’s switch');
    b.look();
    expect([b.models.stats.asked, b.redrawn()]).toEqual([1, 1]);
    ada.session.setCustomBuildings(true);
    await until(() => bo.session.room?.rules.customBuildings !== false, 5_000, 'the switch back');
    b.look();
    await until(() => !!b.buildings.get(shop.hash), 20_000, 'the shop at Bo’s');
  });

  it('trusts nothing that comes: another building, a crowd of pieces, one off its plot, words tucked in', async () => {
    const worn: string[] = [];
    const meet = async () => {
      stopAll(players);
      const { ada, bo } = await room2();
      return [page(ada, worn), page(bo, worn)] as const;
    };
    let [a, b] = await meet();
    const shop = recipe('shop');
    const kept = JSON.parse(recipeText(shop)) as Record<string, unknown> & {
      pieces: Record<string, unknown>[];
    };
    const bad: Record<string, unknown> = {
      words: { ...kept, note: 'meet me at the station' },
      named: { ...kept, name: 'meet me at the station' },
      hidden: { ...kept, pieces: [...kept.pieces.slice(1), { ...kept.pieces[0], says: 'hello' }] },
      setting: {
        ...kept,
        pieces: [{ ...kept.pieces[0], o: { ...(kept.pieces[0]!.o as object), hello: 'you' } }],
      },
      crowd: {
        ...kept,
        pieces: Array.from({ length: 30 }, () => ({ p: 'fac_giant_teddy', at: [0, 1, 0], row: [40, 0.1] })),
      },
      heavy: { ...kept, pieces: Array.from({ length: 90 }, () => ({ p: 'fac_giant_teddy', at: [0, 1, 0] })) },
      wide: { ...kept, pieces: [{ p: 'block', at: [0, 0, 0], row: [40, 48] }] },
      high: { ...kept, pieces: [{ p: 'block', at: [0, 0, 0], up: [40, 48] }] },
      strange: { ...kept, pieces: [...kept.pieces, { p: 'not_a_piece', at: [0, 0, 0] }] },
      big: { ...kept, w: 4000 },
      text: 'hello',
    };
    for (const [n, [what, r]] of Object.entries(bad).entries()) {
      // (A room lets a page ask for ten at once and forty a minute.)
      if (n === 8) [a, b] = await meet();
      const bytes = new TextEncoder().encode(JSON.stringify(r));
      const hash = await modelHash(bytes);
      // (Ada's page has been tampered with: it has the thing and answers with it.)
      const it = { hash, name: SECRET, target: landmark(shop), kit: 'x', bytes } as unknown as StoredModel;
      const get = a.buildings.get.bind(a.buildings);
      a.buildings.get = (h) => (h === hash ? it : get(h));
      worn.splice(0, worn.length, hash);
      const before = b.models.stats.refused;
      b.look();
      await until(() => b.models.stats.refused > before, 20_000, `${what} to be refused`);
      expect(b.buildings.all(), what).toEqual([]);
      const asked = b.models.stats.asked;
      b.look();
      expect(b.models.stats.asked, `${what} isn’t asked for again`).toBe(asked);
    }
    // Something that isn't what its hash names: that player is skipped, and the others asked again.
    const real = (await a.buildings.addRecipe(recipeText(shop), SECRET, landmark(shop)))!;
    const swapped = { ...real, bytes: new TextEncoder().encode(recipeText(recipe('cafe'))) };
    a.buildings.get = (h) => (h === real.hash ? swapped : undefined);
    worn.splice(0, worn.length, real.hash);
    const [before, asked] = [b.models.stats.refused, b.models.stats.asked];
    b.look();
    await until(() => b.models.stats.refused > before, 20_000, 'the swapped one to be refused');
    b.look();
    expect([b.buildings.all().length, b.models.stats.asked]).toEqual([0, asked + 2]);
  });

  it('asks for no more than a phone can hold, however many somebody stands in the city', async () => {
    const { ada } = await room2();
    const worn = Array.from({ length: FRIENDS_KEPT.worn + 40 }, (_, i) => i.toString(16).padStart(16, '0'));
    const a = page(ada, worn);
    const have = (n: number) => (h: string) =>
      worn.indexOf(h) < n ? ({ hash: h, mine: false } as StoredModel) : undefined;
    a.buildings.get = have(FRIENDS_KEPT.worn);
    a.look();
    expect(a.models.stats.asked).toBe(0);
    a.buildings.get = have(FRIENDS_KEPT.worn - 2);
    a.look();
    expect(a.models.stats.asked).toBe(2);
  });

  it('a room passes on a recipe in one part, and drops a name put with it', () => {
    const msg = { hash: '0123456789abcdef', part: 0, parts: 1, data: 'QUJD', kit: true };
    expect(cleanModelPart({ ...msg, name: SECRET })).toEqual({ t: 'mpart', ...msg });
    expect(cleanModelPart({ ...msg, parts: 2 })).toBeNull();
    expect(cleanModelPart({ ...msg, kit: 'yes' })).toBeNull();
    expect(toBase64(new Uint8Array(WORK_CHARS)).length).toBeLessThanOrEqual(MODEL_PART);
    expect(PROTOCOL_VERSION).toBeGreaterThanOrEqual(KIT_PROTOCOL);
  });

  it('a visit to a city in a region brings its buildings along, within the region’s room for them', async () => {
    const room = new RegionRoom('KITRGN', 'local', new MemoryRegionStore(), { now: () => performance.now() });
    const connect = async (): Promise<Link> => {
      const [mine, theirs] = loopbackPair();
      const conn: RegionConn = { send: (m) => theirs.send(JSON.stringify(m)), close: () => theirs.close() };
      room.open(conn);
      theirs.onmessage = (t) => room.message(conn, t);
      theirs.onclose = () => room.closed(conn);
      return mine;
    };
    const ada = new MyBuildings();
    const worn: string[] = [];
    for (const r of [recipe('lighthouse'), recipe('hall'), surprise(4)])
      worn.push((await ada.addRecipe(recipeText(r), SECRET, landmark(r)))!.hash);
    const sim = Sim.create({ seed: 'visit', cityName: 'Adaville' });
    const link = new RegionLink(
      {
        command: async (cmd) => sim.dispatch(cmd),
        report: async () => regionReport(sim),
        // (As `Game.cityPort` does.)
        save: async () => {
          const s = sim.save();
          s.meta.models = ada.forSave(worn, REGION_MODEL_CHARS);
          return s;
        },
        cityName: () => sim.state.cityName,
      },
      connect,
      { mayor: 'Ada', color: 0, create: { name: 'Kit Rivers' } },
    );
    await link.start();
    await link.reportNow(true);
    const visited = await fetchCitySave(connect, link.slot, 'Bo');
    expect(JSON.stringify(visited.meta.models)).not.toMatch(/Leo|Acacia/);
    const bo = new MyBuildings();
    expect(await bo.adopt(visited.meta.models)).toBe(3);
    for (const h of worn) {
      expect(bo.get(h)!.baked).toEqual(ada.get(h)!.baked);
      expect([bo.get(h)!.mine, textOf(bo.get(h)!)]).toEqual([false, textOf(ada.get(h)!)]);
    }
    link.leave();
  });

  it('is called what it is, in the game’s own words', () => {
    const called = (r: Recipe) => plainName(r, buildRecipe(r));
    expect(Object.fromEntries(STARTS.map((s) => [s.id, called(s.recipe)]))).toMatchInlineSnapshot(`
      {
        "barn": "Barn",
        "cafe": "Shop with a giant cup",
        "castle": "Castle",
        "factory": "Factory",
        "folly": "Lighthouse",
        "hall": "Hall with a clock",
        "house": "House",
        "lighthouse": "Lighthouse with a swan boat",
        "rocket": "Hall with a space rocket",
        "shop": "Shop",
        "tower": "Tower",
        "windmill": "Windmill",
      }
    `);
    for (const t of TILES)
      if (t.shelf === 'fun') expect(thingWords(t.p, t.o), t.name).toMatch(/^(an?|giant|windmill|bear’s) /);
    for (let i = 0; i < 40; i++) expect(called(surprise(i)).length).toBeLessThan(40);
  });
});

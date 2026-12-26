import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { buildDesigns, readSkylines } from '../scripts/lib/designPipeline';
import { readBudgets } from '../scripts/lib/modelPipeline';
import type { DesignJob, DesignMade, DesignOpen } from '../src/client/designWorker';
import { isZoo } from '../src/sim/world/zooPlan';
import { Designs } from '../src/client/designs';
import type { Kept } from '../src/client/designStore';
import { designBytes, readDesignFile, unpackRecipes } from '../src/models/kit/pack';
import type { BakedModel } from '../src/models/baked';
import { HandmadeModels, handmade } from '../src/render/assets/handmade';
import { AssetRegistry } from '../src/render/assets/registry';

const { bytes: FILE, designs: MADE } = buildDesigns(await loadRecipes(), readBudgets('.'), readSkylines());
const ALL = MADE.length;
const named = (i: number) => `${MADE[i]!.recipe.id}:${MADE[i]!.key}`;

/** A device's store, in memory. */
class Shelf implements Kept {
  open = true;
  kept = new Map<string, Uint8Array>();
  reads = 0;
  names = () => Promise.resolve([...this.kept.keys()]);
  read = (names: string[]) => {
    this.reads += names.length;
    return Promise.resolve(names.map((n) => this.kept.get(n) ?? null));
  };
  write = (some: { name: string; bytes: Uint8Array }[]) => {
    if (!this.open) return Promise.resolve(false);
    for (const { name, bytes } of some) this.kept.set(name, bytes);
    return Promise.resolve(true);
  };
  drop = (names: string[]) => names.forEach((n) => this.kept.delete(n));
}

/** Workers that make what they're asked for, in turn; `how` may have one die, fail or never answer. */
function workshop(how: (nth: number, i: number) => 'make' | 'die' | 'fail' | 'silence' = () => 'make') {
  const order: number[] = [];
  const seen = { started: 0, open: 0 };
  let jobs = 0;
  const start = () => {
    seen.started++;
    seen.open++;
    let recipes: ReturnType<typeof unpackRecipes>;
    let sky: number[];
    let over = false;
    const w = {
      onmessage: null as ((e: { data: DesignMade }) => void) | null,
      onerror: null as ((e: { message: string; preventDefault(): void }) => void) | null,
      postMessage(m: DesignOpen | DesignJob) {
        if ('file' in m) {
          const f = readDesignFile(new Uint8Array(m.file));
          [recipes, sky] = [unpackRecipes(f), f.sky];
          return;
        }
        const does = how(++jobs, m.i);
        setTimeout(() => {
          if (over || does === 'silence') return;
          if (does === 'die')
            return w.onerror?.({ message: 'out of memory', preventDefault: () => undefined });
          if (does === 'fail') return w.onmessage?.({ data: { i: m.i, failed: 'no such piece' } });
          order.push(m.i);
          const b = designBytes(recipes[m.i]!, { ...m.target, skyline: sky[m.i] || undefined });
          w.onmessage?.({ data: { i: m.i, bytes: b.slice().buffer as ArrayBuffer } });
        }, 1);
      },
      terminate() {
        if (!over) seen.open--;
        over = true;
      },
    };
    return w as unknown as Worker;
  };
  return { start, order, seen };
}

// (As soon as it is; the limit is only for one that never is. A busy machine has needed more than five seconds.)
const PATIENT = 40_000;
const whole = (d: Designs) => vi.waitFor(() => expect(d.state().whole).toBe(true), PATIENT);
const triangles = (m: BakedModel) => m.triRole.length;

vi.stubGlobal('window', globalThis);
vi.stubGlobal('document', { hidden: false });
afterEach(() => {
  vi.useRealTimers();
  handmade.maker = null;
  handmade.set([]);
});

describe('the kit’s buildings on a device', () => {
  it('are all known at once, and made for the city that wears them before it is shown', async () => {
    const shop = workshop();
    const d = new Designs(new Shelf(), shop.start);
    const models = d.open(FILE);
    expect(models.map((m) => m.id)).toEqual(MADE.map((m) => m.recipe.id));
    expect(models.every((m) => m.waiting && !triangles(m))).toBe(true);
    await d.bring([models[2]!, models[0]!]);
    // Only those, and drawn with there and then: the same shape the build checked.
    expect(shop.order.sort()).toEqual([0, 2]);
    expect(d.ask(models[2]!)).toBe(true);
    expect(models[2]!.waiting).toBeUndefined();
    expect(models[2]).toEqual(MADE[2]!.made);
    expect(d.ask(models[1]!)).toBe(false);
  });

  it('are all in the workers’ hands while a city opens, for the page is too busy to hand them out', async () => {
    const asked: number[] = [];
    const shop = workshop((_, i) => (asked.push(i), 'silence'));
    const d = new Designs(new Shelf(), shop.start);
    const models = d.open(FILE);
    void d.bring(models.slice(0, 20));
    await vi.waitFor(() => expect(asked).toHaveLength(20));
    // In the order they were asked for: the middle of the town first (`worn`).
    expect(asked).toEqual(Array.from({ length: 20 }, (_, i) => i));
    expect(shop.seen.started).toBeGreaterThan(1);
  });

  it('are all made behind the city and kept, and nothing is made on the next visit', async () => {
    const shelf = new Shelf();
    const first = workshop();
    const a = new Designs(shelf, first.start);
    const models = a.open(FILE);
    await a.bring([models[1]!]);
    // Nothing is written while the city is still being opened.
    expect(shelf.kept.size).toBe(0);
    a.wantZoo();
    await a.rest();
    await whole(a);
    await vi.waitFor(() => expect(shelf.kept.size).toBe(ALL), PATIENT);
    expect([...shelf.kept.keys()].sort()).toEqual(MADE.map((_, i) => named(i)).sort());
    expect(first.order).toHaveLength(ALL);
    expect(first.order[0]).toBe(1);
    expect(first.seen.open).toBe(0);

    const second = workshop();
    const b = new Designs(shelf, second.start);
    const again = b.open(FILE);
    await b.bring(again);
    await b.rest();
    expect(b.state()).toMatchObject({ made: 0, found: ALL, whole: true });
    expect(second.seen.started).toBe(0);
    for (const [i, m] of again.entries()) {
      expect(b.ask(m)).toBe(true);
      expect(m).toEqual(MADE[i]!.made);
    }
  });

  it('of a zoo are only made for a city that has one, or is about to', async () => {
    const zoo = MADE.flatMap((m, i) => (isZoo(m.made.def) ? [i] : []));
    expect(zoo.length).toBeGreaterThan(8);
    const shelf = new Shelf();
    const shop = workshop();
    const d = new Designs(shelf, shop.start);
    const models = d.open(FILE);
    await d.rest();
    await whole(d);
    await vi.waitFor(() => expect(shelf.kept.size).toBe(ALL - zoo.length), PATIENT);
    expect(shop.order.filter((i) => zoo.includes(i))).toEqual([]);
    // One on show is made whoever has a zoo, and the others with the first of them.
    expect(d.ask(models[zoo[0]!]!)).toBe(false);
    await d.settled();
    expect(d.ask(models[zoo[0]!]!)).toBe(true);
    d.wantZoo();
    d.wantZoo();
    expect(d.state().whole).toBe(false);
    await whole(d);
    await vi.waitFor(() => expect(shelf.kept.size).toBe(ALL), PATIENT);
    expect(shop.order).toHaveLength(ALL);
    expect(shop.seen.open).toBe(0);
  });

  it('start no worker for whoever comes back to a city without a zoo', async () => {
    const shelf = new Shelf();
    const a = new Designs(shelf, workshop().start);
    const models = a.open(FILE);
    await a.rest();
    await whole(a);
    await vi.waitFor(
      () => expect(shelf.kept.size).toBe(MADE.filter((m) => !isZoo(m.made.def)).length),
      PATIENT,
    );
    // (The zoo's are missing, and always will be: it is no reason to have the whole kit read again.)
    const shop = workshop();
    const b = new Designs(shelf, shop.start);
    const again = b.open(FILE);
    await b.bring([again[models.findIndex((m) => !isZoo(m.def))]!]);
    await b.rest();
    expect(b.state()).toMatchObject({ made: 0, whole: true });
    expect(shop.seen.started).toBe(0);
    // Its first piece is laid: now there is something to make.
    b.wantZoo();
    await vi.waitFor(() => expect(shop.seen.started).toBeGreaterThan(0));
  });

  it('are made again when the kit or a recipe changes, and the old ones cleared away', async () => {
    const shelf = new Shelf();
    shelf.kept.set(named(0), designOf(0));
    shelf.kept.set(`${MADE[1]!.recipe.id}:older`, new Uint8Array(9));
    shelf.kept.set('GONE-1:whatever', new Uint8Array(9));
    const shop = workshop();
    const d = new Designs(shelf, shop.start);
    await d.bring(d.open(FILE));
    // (Every one but the first, which was kept as it is now.)
    expect(shop.order.sort((a, b) => a - b)).toEqual(MADE.map((_, i) => i).slice(1));
    expect([...shelf.kept.keys()]).toEqual([named(0)]);
  });

  it('only have to be made again where the device keeps nothing', async () => {
    const shelf = new Shelf();
    shelf.open = false;
    const shop = workshop();
    const d = new Designs(shelf, shop.start);
    const models = d.open(FILE);
    d.wantZoo();
    await d.rest();
    await whole(d);
    expect(shelf.kept.size).toBe(0);
    // They stay in hand instead.
    expect(models.every((m) => d.ask(m))).toBe(true);
  });

  it('are opened all the same when the device never answers about what it keeps', async () => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    });
    const shelf = new Shelf();
    shelf.names = () => new Promise(() => undefined);
    const d = new Designs(shelf, workshop().start);
    const models = d.open(FILE);
    let here = false;
    void d.bring([models[0]!]).then(() => (here = true));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(here).toBe(false);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(here).toBe(true);
  });

  it('are made again when the device says what it keeps, but never hands it over', async () => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    });
    const shelf = new Shelf();
    shelf.kept.set(named(0), designOf(0));
    shelf.read = () => new Promise(() => undefined);
    const shop = workshop();
    const d = new Designs(shelf, shop.start);
    const models = d.open(FILE);
    let here = false;
    void d.bring([models[0]!, models[1]!]).then(() => (here = true));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(here).toBe(true);
    expect(d.ask(models[0]!)).toBe(true);
  });

  it('are made again when what the device kept is damaged, and kept anew', async () => {
    const shelf = new Shelf();
    shelf.kept.set(named(0), designOf(0).slice(0, 900));
    shelf.kept.set(named(1), new Uint8Array(40));
    const shop = workshop();
    const d = new Designs(shelf, shop.start);
    const models = d.open(FILE);
    const some = [models[0]!, models[1]!, models[2]!];
    await d.bring(some);
    // (As a city's first picture asks: what can't be had yet stands as a bare lot.)
    for (const m of some) d.ask(m);
    await d.settled();
    expect(some.map((m) => d.ask(m))).toEqual([true, true, true]);
    expect(some).toEqual([0, 1, 2].map((i) => MADE[i]!.made));
    await d.rest();
    await whole(d);
    await vi.waitFor(() => expect(shelf.kept.get(named(0))).toEqual(designOf(0)), PATIENT);
    expect(shelf.kept.get(named(1))).toEqual(designOf(1));
  });

  it('put what something on show is waiting for before all others', async () => {
    const shop = workshop();
    const d = new Designs(new Shelf(), shop.start);
    const models = d.open(FILE);
    const came: (boolean | null)[] = [];
    d.onCame = (gone) => came.push(gone && true);
    await d.rest();
    expect(d.ask(models[3]!)).toBe(false);
    await d.settled();
    expect(shop.order.indexOf(3)).toBeLessThan(3);
    expect(came).toEqual([null]);
    expect(d.ask(models[3]!)).toBe(true);
    await whole(d);
    // The rest came quietly.
    expect(came).toEqual([null]);
  });

  it('are taken over by another worker when one dies or goes silent', async () => {
    const dying = workshop((nth) => (nth === 2 ? 'die' : 'make'));
    const a = new Designs(new Shelf(), dying.start);
    await a.bring(a.open(FILE));
    expect(new Set(dying.order).size).toBe(ALL);
    expect(dying.seen.started).toBeGreaterThan(1);

    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    });
    const quiet = workshop((nth) => (nth === 1 ? 'silence' : 'make'));
    const b = new Designs(new Shelf(), quiet.start);
    let here = false;
    void b.bring(b.open(FILE)).then(() => (here = true));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(here).toBe(false);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(here).toBe(true);
  });

  it('give way to other looks when they can’t be made, and the city opens', async () => {
    const faults: string[] = [];
    const lost: string[] = [];
    const listen = (d: Designs) => {
      d.onFault = (why) => faults.push(why);
      d.onCame = (gone) => gone?.forEach((m) => lost.push(m.id));
    };
    // One recipe that fails.
    const one = new Designs(new Shelf(), workshop((_, i) => (i === 1 ? 'fail' : 'make')).start);
    listen(one);
    const models = one.open(FILE);
    await one.bring(models);
    expect(lost).toEqual([models[1]!.id]);
    expect(faults).toHaveLength(1);
    expect(one.state()).toMatchObject({ all: ALL - 1, whole: true });
    // No worker at all.
    lost.length = faults.length = 0;
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    });
    const none = new Designs(new Shelf(), workshop(() => 'die').start);
    listen(none);
    let here = false;
    void none.bring(none.open(FILE)).then(() => (here = true));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(here).toBe(true);
    expect(lost).toHaveLength(ALL);
    expect(faults).toHaveLength(1);
  });
});

const designOf = (i: number) =>
  designBytes(MADE[i]!.recipe, { ...MADE[i]!.target, skyline: MADE[i]!.skyline || undefined });

describe('a building whose design isn’t made yet', () => {
  it('stands as a bare lot of its height, in the paint it will have, until it is', async () => {
    const d = new Designs(new Shelf(), workshop().start);
    const models = d.open(FILE);
    handmade.maker = (m) => d.ask(m);
    handmade.set(models);
    const assets = new AssetRegistry();
    const house = models.find((m) => m.def === 'R013')!;
    const seen = assets.zonedAppearance('R013', 1, 2, 0);
    expect(HandmadeModels.fits(house, 8, 16)).toBe(true);
    expect(assets.zonedDesign('R013', 1, 2, 0)).toBe(house);
    const bare = assets.zoned('R013', 1, 2, 0);
    expect(bare.waiting).toEqual([house]);
    expect(bare.height).toBeCloseTo(house.h);
    expect([bare.far!.height, bare.sky!.height]).toEqual([bare.height, bare.height]);
    expect(Math.max(...bare.pos.filter((_, i) => i % 3 === 1))).toBeLessThan(0.1);
    // The same one is given out until then (a chunk isn't built again for nothing).
    expect(assets.zoned('R013', 1, 2, 0)).toBe(bare);
    await d.settled();
    const built = assets.zoned('R013', 1, 2, 0);
    expect(built.waiting).toBeUndefined();
    expect(built.pos.length).toBeGreaterThan(5_000);
    expect(built.height).toBeCloseTo(bare.height, 1);
    expect(assets.zonedAppearance('R013', 1, 2, 0)).toBe(seen);
    expect(assets.zoned('R013', 1, 2, 0)).toBe(built);
  });
});

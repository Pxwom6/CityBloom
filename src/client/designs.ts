import type { BakedModel } from '../models/baked';
import { decodeModels } from '../models/codec';
import { readDesignFile, stubOf } from '../models/kit/stubs';
import { targetOf } from '../models/spec';
import { isZoo } from '../sim/world/zooPlan';
import type { DesignJob, DesignMade, DesignOpen } from './designWorker';
import { DesignStore, type Kept } from './designStore';

/**
 * The kit's buildings on the player's device (the new buildings). The game fetches their recipes, a tenth of
 * what their triangles would be, and makes each design from its recipe with the kit in a worker, once:
 *
 *   - A city that opens waits for the designs it wears (`bring`), before anything of it is on show; a saved
 *     one gives a head start (`expect`) while the sim opens it.
 *   - The rest are made behind it, one at a time (`rest`), and all of them are kept on the device for the next
 *     visit, under a name that changes when the kit or their recipe does. A storage that is full or closed only
 *     means making them again.
 *   - Something built in the meantime that needs one goes to the front, and stands as a bare lot for the few
 *     frames until it is here (`ask`, `onCame`).
 *
 * Every design is known from the start, though: its lot, size and colours come with the recipes, so what a
 * building looks like is decided once and nothing turns into something else as its triangles arrive.
 */

/** Workers making designs while a city waits to be shown (a third where there are cores to spare), and behind it. */
const HANDS = { waiting: (navigator.hardwareConcurrency || 4) >= 6 ? 3 : 2, after: 1 };
/** Jobs a worker holds behind a city, so it never waits for the page and what is asked for is soon next. */
const AHEAD = 2;
/** The longest the page waits to hear what the device has kept (ms) before it starts making them. */
const STORE_WAIT = 1_500;
/** … and for what it says it has to be handed over (ms; all a city wears comes in well under a second). */
const READ_WAIT = 5_000;
/** A worker silent for this long (ms) with work in hand has died (a phone out of memory): another takes over. */
const SILENT = 15_000;
/** Workers that may die in a row, with nothing made between: after that, what isn't made takes another look. */
const DEATHS = 5;
/** Another is started this long after one died (ms), and longer each time (a file that didn't come may yet). */
const AGAIN = 300;
/** What was made is written to the device this long after (ms), with all that came in the meantime. */
const KEEP_AFTER = 250;

interface Design {
  i: number;
  model: BakedModel;
  /** What it is kept under. */
  name: string;
  /** Its finished bytes, until it is drawn with or kept. */
  bytes: Uint8Array | null;
  state: 'idle' | 'queued' | 'making' | 'reading' | 'made';
  /** Is it on the device? */
  kept: boolean;
  /** Something is on show without it, or is about to be drawn with it: its bytes stay until then. */
  asked: boolean;
}

/** Can it be drawn with at once? */
const ready = (d: Design) => !d.model.waiting || !!d.bytes;

interface Hand {
  worker: Worker;
  jobs: Set<Design>;
  heard: number;
}

export interface DesignsState {
  /** Designs there are, made or kept, and drawn with so far. */
  all: number;
  ready: number;
  worn: number;
  /** Made on this visit, and found on the device. */
  made: number;
  found: number;
  waited: number;
  /** Asked for, and not here yet. */
  asked: number;
  /** All of them are made (and kept, if the device lets us), but for a zoo's where there is none. */
  whole: boolean;
  /** Is anything kept, or did the device refuse? */
  keeps: boolean;
}

export class Designs {
  private list: Design[] = [];
  private of = new Map<BakedModel, Design>();
  private file: Uint8Array | null = null;
  private queue: Design[] = [];
  private hands: Hand[] = [];
  private deaths = 0;
  private allowed = HANDS.waiting;
  private waiters = new Set<() => void>();
  private telling = 0;
  private keepTimer = 0;
  private watch = 0;
  /** When the workers were last looked in on. */
  private checked = 0;
  private counts = { made: 0, found: 0 };
  /** How long a page with nothing else to do waited for a city's own designs, as it opened (ms). */
  waited = 0;
  /** What the device has kept is known (or won't be). */
  private known: Promise<unknown> = Promise.resolve();
  /** A city is being opened: the workers take all there is at once, as the page is too busy to hand it out. */
  private opening = true;
  /** Finished bytes are only written once a city is on show. */
  private keeping = false;
  /** Designs came that something on show was waiting for. `gone`: some never will. */
  onCame: ((gone: ReadonlySet<BakedModel> | null) => void) | null = null;
  /** A design can't be made: for the problem reports. */
  onFault: ((why: string) => void) | null = null;
  /** Test builds: how many times slower the workers are to be. */
  slow = 1;
  /** Does the city have a zoo? Its enclosures are made for nobody else, and their part of the kit isn't fetched. */
  private zoo = false;

  constructor(
    private store: Kept = new DesignStore(),
    private start = (): Worker =>
      new Worker(new URL('./designWorker.ts', import.meta.url), { type: 'module', name: 'designs' }),
  ) {}

  /** Take the designs' file: every design in it, waiting to be made. */
  open(file: Uint8Array): BakedModel[] {
    const f = readDesignFile(file);
    this.file = file;
    f.id.forEach((id, i) => {
      const t = targetOf(id);
      if (!t) return;
      const model = stubOf(f, i, { kind: t.kind, def: t.def, design: t.design });
      const d: Design = {
        i,
        model,
        name: `${id}:${f.key[i]!}`,
        bytes: null,
        state: 'idle',
        kept: false,
        asked: false,
      };
      this.list.push(d);
      this.of.set(model, d);
    });
    const names = new Map(this.list.map((d) => [d.name, d]));
    const looked = this.store.names().then((kept) => {
      for (const n of kept) {
        const d = names.get(n);
        if (d) d.kept = true;
      }
      // What an older kit made, or a design that is no more.
      const old = kept.filter((n) => !names.has(n));
      if (old.length) this.store.drop(old);
    });
    this.known = Promise.race([looked, new Promise((done) => setTimeout(done, STORE_WAIT))]);
    // A first visit (or a new kit): a worker gets itself ready while the city is still being opened.
    void this.known.then(() => {
      // (Not for a zoo's: in a city without one they are never made, and each visit started one for nothing.)
      if (!this.hands.length && this.list.some((d) => !d.kept && !this.spare(d))) this.hire();
    });
    return this.list.map((d) => d.model);
  }

  /** Where a design's recipe is, for the builder ("Make it mine"): the file and its place in it. */
  recipeAt(m: BakedModel): { file: Uint8Array; i: number } | null {
    const d = this.of.get(m);
    return d && this.file ? { file: this.file, i: d.i } : null;
  }

  /** Make these first, or read them off the device: a city is about to be opened that wears them. */
  expect(models: Iterable<BakedModel>): void {
    const some = [...models].flatMap((m) => this.of.get(m) ?? []);
    void this.known.then(() => this.fetch(some));
  }

  /** Have these in hand, from the device or a worker, before all others. */
  private fetch(some: Design[]): void {
    const read: Design[] = [];
    const make: Design[] = [];
    for (const d of some) {
      if (ready(d) || d.state === 'making' || d.state === 'reading' || !this.of.has(d.model)) continue;
      if (d.state === 'queued') this.queue.splice(this.queue.indexOf(d), 1);
      if (d.kept) read.push(d);
      else {
        d.state = 'queued';
        make.push(d);
      }
    }
    this.queue.unshift(...make);
    if (read.length) void this.read(read);
    this.work();
  }

  /** Have these ready to be drawn. */
  async bring(models: Iterable<BakedModel>): Promise<void> {
    const want = [...models].flatMap((m) => this.of.get(m) ?? []);
    if (!want.length) return;
    for (const d of want) d.asked = true;
    await this.known;
    this.fetch(want);
    await new Promise<void>((done) => {
      const look = () => {
        // (One that can't be made is no longer waited for: `lose`.)
        if (!want.every((d) => ready(d) || !this.of.has(d.model))) return;
        this.waiters.delete(look);
        done();
      };
      this.waiters.add(look);
      look();
    });
  }

  /** Nothing on show is waiting for a design any more (pictures and tests). */
  async settled(): Promise<void> {
    for (let asked = this.list; asked.length;) {
      asked = this.list.filter((d) => d.asked && !ready(d));
      await this.bring(asked.map((d) => d.model));
      // (And drawn with: `onCame`, which may have asked for more.)
      await new Promise((done) => setTimeout(done, 10));
    }
  }

  /** `HandmadeModels.maker`: a design's shape if it can be had at once, or it is asked for, before all others. */
  ask(m: BakedModel): boolean {
    if (!m.waiting) return true;
    const d = this.of.get(m);
    if (!d) return false;
    if (d.bytes) {
      let made: BakedModel;
      try {
        made = decodeModels(d.bytes)[0]!;
      } catch (e) {
        if (!d.kept) throw e;
        // Damaged on the device: made again, and kept anew.
        this.store.drop([d.name]);
        Object.assign(d, { kept: false, bytes: null, state: 'idle', asked: true } satisfies Partial<Design>);
        this.fetch([d]);
        return false;
      }
      Object.assign(m, made);
      delete m.waiting;
      d.asked = false;
      if (d.kept) d.bytes = null;
      return true;
    }
    if (!d.asked) {
      d.asked = true;
      this.fetch([d]);
    }
    return false;
  }

  /** There is a zoo in the city, or the first piece of one: all its designs are wanted too, behind the city. */
  wantZoo(): void {
    if (this.zoo) return;
    this.zoo = true;
    if (this.keeping) void this.rest();
  }
  /** Not made until somebody asks for it. */
  private spare(d: Design): boolean {
    return !this.zoo && isZoo(d.model.def);
  }

  /** The city is on show: keep what was made, and make the rest behind it. */
  async rest(): Promise<void> {
    await this.known;
    this.keeping = true;
    this.opening = false;
    this.allowed = HANDS.after;
    this.keepSoon();
    for (const d of this.list) {
      // Read for a city that turned out not to wear it.
      if (d.kept && !d.asked) d.bytes = null;
      if (d.state !== 'idle' || d.kept || this.spare(d)) continue;
      d.state = 'queued';
      this.queue.push(d);
    }
    this.work();
  }

  state(): DesignsState {
    const n = (is: (d: Design) => boolean) => this.list.filter(is).length;
    return {
      all: this.list.length,
      ready: n((d) => d.state === 'made' || d.kept),
      worn: n((d) => !d.model.waiting),
      ...this.counts,
      waited: this.waited,
      asked: n((d) => d.asked && !ready(d)),
      whole: n((d) => d.state !== 'made' && !d.kept && !this.spare(d)) === 0,
      keeps: this.store.open,
    };
  }

  private async read(some: Design[]): Promise<void> {
    for (const d of some) d.state = 'reading';
    const got = await Promise.race([
      this.store.read(some.map((d) => d.name)),
      new Promise<null>((done) => setTimeout(done, READ_WAIT, null)),
    ]);
    // (It has them and won't hand them over: not asked again on this visit.)
    if (!got) for (const d of this.list) d.kept = false;
    some.forEach((d, k) => {
      const bytes = got?.[k];
      if (bytes) {
        this.counts.found++;
        this.came(d, bytes);
      } else {
        // Gone from the device since, or it won't be read: made again.
        d.kept = false;
        d.state = 'queued';
        this.queue.unshift(d);
      }
    });
    this.tell();
    this.work();
  }

  private came(d: Design, bytes: Uint8Array): void {
    d.bytes = bytes;
    d.state = 'made';
    // Whoever is on show without it hears of it, once for all that come together.
    if (d.asked)
      this.telling ||= window.setTimeout(() => {
        this.telling = 0;
        this.onCame?.(null);
      }, 0);
  }

  /** Give the workers what there is to do, as many of them as may work now. */
  private work(): void {
    if (this.queue.length && this.deaths < DEATHS)
      while (this.hands.length < this.allowed && this.hands.length * AHEAD < this.queue.length + this.busy())
        this.hire();
    for (let more = true; more;) {
      more = false;
      for (const h of this.hands.slice(0, this.allowed)) {
        if ((h.jobs.size >= AHEAD && !this.opening) || !this.queue.length) continue;
        const d = this.queue.shift()!;
        d.state = 'making';
        h.jobs.add(d);
        if (h.jobs.size === 1) h.heard = performance.now();
        const { kind, def, design } = d.model;
        h.worker.postMessage({ i: d.i, target: { kind, def, design } } satisfies DesignJob);
        more = true;
      }
    }
    // Done: a worker holds a few megabytes a phone can use. (Before a city is on show there is more to come.)
    for (const h of [...this.hands])
      if (this.keeping && !h.jobs.size && (!this.queue.length || this.hands.indexOf(h) >= this.allowed))
        this.dismiss(h);
    if (this.hands.length && !this.watch) {
      this.checked = performance.now();
      this.watch = window.setInterval(() => this.check(), 1_000);
    }
    if (!this.hands.length) {
      clearInterval(this.watch);
      this.watch = 0;
      if (this.deaths >= DEATHS && this.queue.length) this.lose(this.queue.splice(0));
    }
  }

  private busy(): number {
    return this.hands.reduce((s, h) => s + h.jobs.size, 0);
  }

  private hire(): void {
    const h: Hand = { worker: this.start(), jobs: new Set(), heard: performance.now() };
    this.hands.push(h);
    const file = this.file!.slice().buffer as ArrayBuffer;
    h.worker.postMessage({ file, slow: this.slow } satisfies DesignOpen, [file]);
    h.worker.onmessage = (e: MessageEvent<DesignMade>) => {
      const d = this.list.find((x) => x.i === e.data.i);
      h.heard = performance.now();
      if (!d || !h.jobs.delete(d)) return;
      this.deaths = 0;
      if (e.data.bytes) {
        this.counts.made++;
        this.came(d, new Uint8Array(e.data.bytes));
        this.keepSoon();
        this.tell();
      } else {
        this.onFault?.(`${d.model.id}: ${e.data.failed ?? 'no answer'}`);
        this.lose([d]);
      }
      this.work();
    };
    h.worker.onerror = (e) => {
      e.preventDefault();
      this.died(h, e.message || 'the worker stopped');
    };
  }

  private dismiss(h: Hand): void {
    h.worker.terminate();
    this.hands.splice(this.hands.indexOf(h), 1);
  }

  private died(h: Hand, why: string): void {
    if (!this.hands.includes(h)) return;
    this.dismiss(h);
    for (const d of h.jobs) {
      d.state = 'queued';
      this.queue.unshift(d);
    }
    if (++this.deaths === DEATHS) this.onFault?.(why);
    setTimeout(() => this.work(), AGAIN * this.deaths);
  }

  /**
   * (A page out of sight is slowed by the browser, its workers with it; and a page that was too busy to look has
   * their answers still waiting: neither is silence.)
   */
  private check(): void {
    const now = performance.now();
    const away = document.hidden || now - this.checked > SILENT / 3;
    this.checked = now;
    for (const h of [...this.hands]) {
      if (away || !h.jobs.size) h.heard = now;
      else if (now - h.heard > SILENT) this.died(h, 'the worker went silent');
    }
  }

  /** These can't be made here: whatever would wear them takes another look. */
  private lose(some: Design[]): void {
    const gone = new Set(some.map((d) => d.model));
    this.list = this.list.filter((d) => !gone.has(d.model));
    for (const m of gone) this.of.delete(m);
    this.tell();
    this.onCame?.(gone);
  }

  /** Write what was made to the device, once a city is on show (writing takes time from its opening). */
  private keepSoon(): void {
    if (!this.keeping || !this.store.open) return;
    this.keepTimer ||= window.setTimeout(() => {
      this.keepTimer = 0;
      const some = this.list.flatMap((d) =>
        d.bytes && !d.kept ? [{ d, name: d.name, bytes: d.bytes }] : [],
      );
      if (!some.length) return;
      void this.store.write(some.map(({ name, bytes }) => ({ name, bytes }))).then((ok) => {
        if (!ok) return;
        for (const { d } of some) {
          d.kept = true;
          // Read again when it is wanted, unless that is now.
          if (!d.asked) d.bytes = null;
        }
      });
    }, KEEP_AFTER);
  }

  private tell(): void {
    for (const look of [...this.waiters]) look();
  }
}

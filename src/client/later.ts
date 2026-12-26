/**
 * Parts of the game that come after the menu (docs/plans/city-life-parts.md, "Budgets"): what no first look
 * needs is a file of its own (`src/late/`), fetched when a city opens, a screen is asked for or, for the rest,
 * in the background once the city is on show. The service worker keeps every one of them for offline play
 * with the rest of the game, so a wait or a failure can only happen on a first visit.
 *
 * A browser remembers a module that didn't come and never asks for it again on that page, so the files are
 * fetched first, as often as it takes, and only then imported (from the browser's own copy).
 */

import { fetchWhole } from './fetchWhole';

/** The files a part is made of, from the page's address. */
function filesOf(name: string): string[] {
  // (The dev server and the tests have no built files: importing is all there is to do.)
  if (!import.meta.env.PROD) return [];
  // `scripts/vite-late.ts` writes the list in here as it builds.
  return (JSON.parse('__LATE_FILES__') as Record<string, string[]>)[name] ?? [];
}

/** Waits between tries (ms): soon at first, then every half minute; and at once when the connection is back. */
const AGAIN = [1_000, 3_000, 8_000, 15_000, 30_000];

const wait = (ms: number): Promise<void> =>
  new Promise((done) => {
    const go = () => {
      clearTimeout(timer);
      removeEventListener('online', go);
      done();
    };
    const timer = setTimeout(go, ms);
    addEventListener('online', go);
  });

export class Later<T> {
  /** The part, once it is here. */
  here: T | null = null;
  /** It was asked for and didn't come; it is being tried again. */
  failed = false;
  private coming: Promise<T> | null = null;
  private readonly waiting = new Set<() => void>();

  constructor(
    /** Its file's name in `src/late/`. */
    readonly name: string,
    private readonly bring: () => Promise<T>,
    /** The files it is made of, where they aren't in the list by its name (a room's: `src/inside/rooms.ts`). */
    private readonly files?: readonly string[],
  ) {}

  /** Bring it, however long it takes: the same promise however often it is asked. It never rejects. */
  load(): Promise<T> {
    return (this.coming ??= this.fetchIt());
  }

  /** Bring it, but give up waiting after `ms` (it goes on coming): null then. */
  within(ms: number): Promise<T | null> {
    if (this.here) return Promise.resolve(this.here);
    return Promise.race([this.load(), new Promise<null>((done) => setTimeout(() => done(null), ms))]);
  }

  /** Told when it comes, and when a try fails. */
  watch(fn: () => void): () => void {
    this.waiting.add(fn);
    return () => this.waiting.delete(fn);
  }

  private async fetchIt(): Promise<T> {
    const files = this.files ?? filesOf(this.name);
    for (let tries = 0; ; tries++) {
      try {
        await Promise.all(files.map(fetchFile));
        this.here = await this.bring();
        this.failed = false;
        this.tell();
        return this.here;
      } catch (e) {
        console.warn(`Part of the game (${this.name}) didn’t come; trying again.`, e);
        this.failed = true;
        this.tell();
        for (const f of files) had.delete(f);
        await wait(AGAIN[Math.min(tries, AGAIN.length - 1)]!);
      }
    }
  }

  private tell(): void {
    for (const fn of this.waiting) fn();
  }
}

/**
 * What has come on this visit, or is on its way. The parts share many of their files (83 of them, asked for 194
 * times), and each part fetched all of its own again behind every city that opened.
 */
const had = new Map<string, Promise<true>>();

/** Into the browser's own copy: what is in it is the import's to read. */
function fetchFile(file: string): Promise<true> {
  let coming = had.get(file);
  if (!coming) {
    // (That it came, and not its bytes, which nobody here reads.)
    coming = fetchWhole(`${import.meta.env.BASE_URL}${file}`).then(() => true as const);
    had.set(file, coming);
  }
  return coming;
}

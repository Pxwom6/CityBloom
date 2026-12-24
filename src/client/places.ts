/**
 * A player's place in a friend's room or match, kept in this browser so a closed tab can take it up
 * again (December 2026): the room's host who closed the tab came back as a stranger to their own room,
 * and couldn't get in at all once it was locked.
 *
 * A tab remembers its own place in session storage, which a reload keeps and a closed tab loses. Here
 * the same proof goes to local storage as well, for the next tab: the secret stays in this browser, and
 * goes only to the room it's from. Two tabs must still be able to be two players, so a place is taken up
 * only if no tab is using it: a tab holds a lock (Web Locks) by its place's name for as long as it is
 * there, and the browser lets go of it however the tab ends. A duplicated tab starts with a copy of the
 * first one's session storage, so a place remembered there is asked for in the same way (`back`). Where a
 * browser has no locks, a new tab is a new player, as before.
 */

/** What is kept of a place: who, the proof, and what the page needs to come back (a match's city). */
export interface Place<T> {
  /** The player's id in a room, or the city's place in a match. */
  who: number;
  /** The one who made it: of several places in a room, theirs is taken up first. */
  host: boolean;
  /** When it was last kept (ms). */
  at: number;
  data: T;
}

/** The parts of the browser this uses (tests stand one in). */
export interface PlacesHost {
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key'> & { readonly length: number };
  /** Hold `name` if nobody has it: resolves with a release, or null when another tab holds it. */
  hold(name: string): Promise<(() => void) | null>;
  /** False where the browser has no way to hold a name: nobody can say then what another tab is doing. */
  readonly locks?: boolean;
  now(): number;
}

/** Places nobody came back to for this long are forgotten (a room's own life is 60 days). */
export const PLACE_DAYS = 60;
/** The most places kept of one room (tabs of one browser that were players in it). */
export const PLACES_EACH = 4;
/** How long a reloaded page waits for the one it replaces to let go of its place, asking this often (ms). */
const BACK_WAIT = 3000;
const BACK_EVERY = 150;

const key = (kind: PlaceKind, code: string) => `citybloom.place.${kind}.${code}`;
const lock = (kind: PlaceKind, code: string, who: number) => `${key(kind, code)}.${who}`;
export type PlaceKind = 'room' | 'match';

/** The browser has locks, but won't let this page use them. */
let refused = false;
const lockManager = () => (typeof navigator === 'undefined' || refused ? undefined : navigator.locks);

/** Hold a name with the browser's Web Locks for as long as this tab lives (or until released). */
function webLock(name: string): Promise<(() => void) | null> {
  const locks = lockManager();
  if (!locks) return Promise.resolve(null);
  return new Promise((resolve) => {
    locks
      .request(name, { ifAvailable: true }, (l) => {
        if (!l) {
          resolve(null);
          return undefined;
        }
        return new Promise<void>((release) => resolve(release));
      })
      .catch(() => {
        refused = true;
        resolve(null);
      });
  });
}

function browserHost(): PlacesHost | null {
  try {
    return {
      storage: localStorage,
      hold: webLock,
      get locks() {
        return !!lockManager();
      },
      now: () => Date.now(),
    };
  } catch {
    return null;
  }
}

function read<T>(h: PlacesHost, kind: PlaceKind, code: string): Place<T>[] {
  try {
    const list = JSON.parse(h.storage.getItem(key(kind, code)) ?? '[]') as Place<T>[];
    if (!Array.isArray(list)) return [];
    return list.filter(
      (p) =>
        !!p && Number.isInteger(p.who) && typeof p.at === 'number' && !!p.data && typeof p.data === 'object',
    );
  } catch {
    return [];
  }
}

function write<T>(h: PlacesHost, kind: PlaceKind, code: string, list: Place<T>[]): void {
  try {
    if (list.length) h.storage.setItem(key(kind, code), JSON.stringify(list));
    else h.storage.removeItem(key(kind, code));
  } catch {
    /* a private window or a full store: a new tab is a new player */
  }
}

/** Forget the places nobody has come back to in `PLACE_DAYS`. */
function prune(h: PlacesHost): void {
  try {
    const old = h.now() - PLACE_DAYS * 86_400_000;
    const names: string[] = [];
    for (let i = 0; i < h.storage.length; i++) {
      const k = h.storage.key(i);
      if (k?.startsWith('citybloom.place.')) names.push(k);
    }
    for (const k of names) {
      const [, , kind, code] = k.split('.') as [string, string, PlaceKind, string];
      const list = read(h, kind, code);
      const keep = list.filter((p) => p.at >= old);
      if (keep.length !== list.length || !list.length) write(h, kind, code, keep);
    }
  } catch {
    /* nothing to tidy */
  }
}

/** This tab's hold on its places, by lock name: kept while it's there. */
export class Places {
  private held = new Map<string, () => void>();
  private asked = new Set<string>();
  private readonly host: PlacesHost | null;

  constructor(host: PlacesHost | null = browserHost()) {
    this.host = host;
  }

  /**
   * A place in `code` this browser was at that no tab is using now, taken for this tab; null when
   * there's none (this tab is then somebody new).
   */
  async claim<T>(kind: PlaceKind, code: string): Promise<T | null> {
    const h = this.host;
    if (!h) return null;
    const old = h.now() - PLACE_DAYS * 86_400_000;
    const list = read<T>(h, kind, code)
      .filter((p) => p.at >= old)
      .sort((a, b) => Number(b.host) - Number(a.host) || b.at - a.at);
    for (const p of list) if (await this.hold(kind, code, p.who)) return p.data;
    return null;
  }

  /**
   * May this tab come back as who its session storage says it was? A reload may, once the page before it has let
   * go; a duplicate of a tab still there may not. (With no locks to ask, it may: a reload is far the likelier.)
   */
  async back(kind: PlaceKind, code: string, who: number): Promise<boolean> {
    const h = this.host;
    for (let t = 0; h && t <= BACK_WAIT; t += BACK_EVERY) {
      if (await this.hold(kind, code, who)) return true;
      if (h.locks === false) return true;
      await new Promise((r) => setTimeout(r, BACK_EVERY));
    }
    return !h;
  }

  /** This tab is at a place: kept for a later tab, and held so that no other tab takes it meanwhile. */
  keep<T>(kind: PlaceKind, code: string, who: number, data: T, host = false): void {
    const h = this.host;
    if (!h) return;
    void this.hold(kind, code, who);
    prune(h);
    const rest = read<T>(h, kind, code).filter((p) => p.who !== who);
    const list = [{ who, host, at: h.now(), data }, ...rest];
    // The host's own place is never the one that makes way.
    list.sort((a, b) => Number(b.host) - Number(a.host) || b.at - a.at);
    write(h, kind, code, list.slice(0, PLACES_EACH));
  }

  /** The place is no good any more (removed by the host, the room gone): nobody comes back to it. */
  forget(kind: PlaceKind, code: string, who: number): void {
    const h = this.host;
    if (!h) return;
    write(
      h,
      kind,
      code,
      read(h, kind, code).filter((p) => p.who !== who),
    );
    this.leave(kind, code, who);
  }

  /** This tab has left the place: another may take it up. */
  leave(kind: PlaceKind, code: string, who: number): void {
    const name = lock(kind, code, who);
    this.asked.delete(name);
    this.held.get(name)?.();
    this.held.delete(name);
  }

  private async hold(kind: PlaceKind, code: string, who: number): Promise<boolean> {
    const name = lock(kind, code, who);
    if (this.held.has(name)) return true;
    if (this.asked.has(name)) return false;
    this.asked.add(name);
    const release = await this.host!.hold(name);
    if (!release) {
      this.asked.delete(name);
      return false;
    }
    // Left while the browser was still answering.
    if (!this.asked.delete(name)) {
      release();
      return false;
    }
    this.held.set(name, release);
    return true;
  }
}

/** This page's. */
export const places = new Places();

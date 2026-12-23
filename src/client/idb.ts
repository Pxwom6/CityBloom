/**
 * The browser's own database, as the game's stores use it: a change counts once it is committed, and a connection
 * that is lost is opened again.
 *
 * - A write is answered before it is committed, and a full disk is only noticed then: "Saved" was said of a city
 *   that wasn't kept.
 * - Safari drops the connection of a page that has been out of sight a while ("Connection to Indexed Database
 *   server lost"), and one that failed to open once was remembered as failed: from then on the timelapse, the
 *   paper and My buildings kept nothing until the page was loaded again.
 */

export function answered<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB request failed'));
  });
}

/** The transaction is committed (or why it isn't). */
export function committed(t: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    t.oncomplete = () => resolve();
    // (A request that fails ends in this too, and only then is the reason given: `error` is null before.)
    t.onabort = () => reject(t.error ?? new Error('IndexedDB transaction aborted'));
  });
}

/** Did this fail because the connection has gone, so that it may work on a new one? */
export function connectionLost(e: unknown): boolean {
  const name = (e as { name?: unknown } | null)?.name;
  return name === 'InvalidStateError' || name === 'UnknownError';
}

/** Out of room: the disk is full, or the browser gives the site no more. */
export function outOfRoom(e: unknown): boolean {
  return (e as { name?: unknown } | null)?.name === 'QuotaExceededError';
}

/** Something done with a database opened for it and closed after; on a lost connection, once more on a new one. */
export async function withDb<T>(
  open: () => Promise<IDBDatabase>,
  work: (db: IDBDatabase) => Promise<T>,
): Promise<T> {
  const once = async (): Promise<T> => {
    const db = await open();
    try {
      return await work(db);
    } finally {
      db.close();
    }
  };
  try {
    return await once();
  } catch (e) {
    if (!connectionLost(e)) throw e;
    return once();
  }
}

/** One request of one store: what it answers, once a change has been committed. */
export async function inStore<T>(
  db: IDBDatabase,
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const t = db.transaction(store, mode);
  const done = mode === 'readwrite' ? committed(t) : null;
  // (The request's own failure is the transaction's too; whichever is heard first is the reason given.)
  done?.catch(() => undefined);
  const answer = await answered(fn(t.objectStore(store)));
  await done;
  return answer;
}

/** A database kept open while the page is, for a store that is written to often. */
export class KeptDb {
  private opening: Promise<IDBDatabase> | null = null;

  constructor(
    private readonly name: string,
    /** Makes the stores, the first time. */
    private readonly make: (db: IDBDatabase) => void,
  ) {}

  /** Do `work` with it: it must be safe to begin again, on a new connection, if this one turns out to be lost. */
  async use<T>(work: (db: IDBDatabase) => Promise<T>): Promise<T> {
    const db = this.open();
    try {
      return await work(await db);
    } catch (e) {
      if (!connectionLost(e)) throw e;
      if (this.opening === db) this.opening = null;
      return work(await this.open());
    }
  }

  private open(): Promise<IDBDatabase> {
    if (this.opening) return this.opening;
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open(this.name, 1);
      r.onupgradeneeded = () => this.make(r.result);
      r.onsuccess = () => {
        // The browser closed it (the site's data cleared, say): the next use opens it again.
        r.result.onclose = forget;
        resolve(r.result);
      };
      r.onerror = () => reject(r.error ?? new Error(`${this.name} would not open`));
    });
    const forget = () => {
      if (this.opening === opening) this.opening = null;
    };
    this.opening = opening;
    // One that wouldn't open is tried again the next time.
    opening.catch(forget);
    return opening;
  }
}

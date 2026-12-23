/** The finished kit buildings kept on this device (`Designs`), each under a name of its own; all as good as gone. */

export interface Kept {
  /** Does the device keep anything (it may refuse: a private window, no room)? */
  readonly open: boolean;
  /** The names of all it has; none if it won't say. */
  names(): Promise<string[]>;
  /** What is kept under these names, null for each that isn't there. */
  read(names: string[]): Promise<(Uint8Array | null)[]>;
  /** Did it take them? */
  write(some: { name: string; bytes: Uint8Array }[]): Promise<boolean>;
  drop(names: string[]): void;
}

const DB = 'citybloom-designs';
const STORE = 'designs';

export class DesignStore implements Kept {
  open = true;
  private opening: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    return (this.opening ??= new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => {
        // (Another page of the game clearing its data needn't wait for this one.)
        r.result.onversionchange = () => r.result.close();
        resolve(r.result);
      };
      r.onerror = r.onblocked = () => reject(r.error ?? new Error('it would not open'));
    }));
  }

  /** One go at the store: null, and nothing more asked of it, if the device refuses. */
  private async go<T>(mode: IDBTransactionMode, what: (s: IDBObjectStore) => () => T): Promise<T | null> {
    if (!this.open) return null;
    try {
      const t = (await this.db()).transaction(STORE, mode);
      const answer = what(t.objectStore(STORE));
      await new Promise<void>((resolve, reject) => {
        t.oncomplete = () => resolve();
        t.onerror = t.onabort = () => reject(t.error ?? new Error('it was refused'));
      });
      return answer();
    } catch (e) {
      console.info('The new buildings can’t be kept on this device; they are made again each visit.', e);
      this.open = false;
      return null;
    }
  }

  async names(): Promise<string[]> {
    const keys = await this.go('readonly', (s) => {
      const r = s.getAllKeys();
      return () => r.result;
    });
    return (keys ?? []).filter((k): k is string => typeof k === 'string');
  }

  async read(names: string[]): Promise<(Uint8Array | null)[]> {
    const got = await this.go('readonly', (s) => {
      const all = names.map((n) => s.get(n) as IDBRequest<unknown>);
      return () => all.map((r) => r.result);
    });
    return names.map((_, k) => (got?.[k] instanceof Uint8Array ? got[k] : null));
  }

  async write(some: { name: string; bytes: Uint8Array }[]): Promise<boolean> {
    const ok = await this.go('readwrite', (s) => {
      for (const { name, bytes } of some) s.put(bytes, name);
      return () => true;
    });
    return ok === true;
  }

  drop(names: string[]): void {
    void this.go('readwrite', (s) => {
      for (const n of names) s.delete(n);
      return () => null;
    });
  }
}

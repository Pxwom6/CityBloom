/**
 * Enough of IndexedDB for the save slots in a unit test: one database whose stores are maps, requests
 * that answer in a later microtask, and a transaction that completes once nothing is asked of it. Values
 * are copied in and out, as the real one does.
 */
type Row = Record<string, unknown>;

class FakeRequest<T> {
  result!: T;
  error: DOMException | null = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onupgradeneeded: (() => void) | null = null;
}

export class FakeIdb {
  readonly stores = new Map<string, { keyPath: string; rows: Map<string, Row> }>();
  /** Transactions committed: a change that must be all or nothing is one. */
  commits = 0;
  /** The disk is full: what is put is taken and answered, and thrown away as its transaction ends. */
  full = false;

  open(): FakeRequest<unknown> {
    const req = new FakeRequest<unknown>();
    req.result = this.database();
    queueMicrotask(() => {
      if (!this.stores.size) req.onupgradeneeded?.();
      req.onsuccess?.();
    });
    return req;
  }

  private database() {
    return {
      objectStoreNames: { contains: (n: string) => this.stores.has(n) },
      createObjectStore: (n: string, o: { keyPath: string }) =>
        void this.stores.set(n, { keyPath: o.keyPath, rows: new Map() }),
      close: () => undefined,
      transaction: (name: string) => {
        const store = this.stores.get(name)!;
        const before = new Map(store.rows);
        let refused = false;
        let waiting = 0;
        let over = false;
        const t = {
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          error: null as DOMException | null,
          objectStore: () => os,
        };
        // Complete once a request has been answered and nothing more was asked in answer to it.
        const idle = () =>
          setTimeout(() => {
            if (waiting || over) return;
            over = true;
            if (refused) {
              store.rows.clear();
              for (const [k, r] of before) store.rows.set(k, r);
              t.error = new DOMException('Encountered full disk.', 'QuotaExceededError');
              return t.onabort?.();
            }
            this.commits++;
            t.oncomplete?.();
          });
        const ask = <T>(f: () => T): FakeRequest<T> => {
          if (over) throw new Error('TransactionInactiveError');
          waiting++;
          const req = new FakeRequest<T>();
          queueMicrotask(() => {
            req.result = f();
            waiting--;
            req.onsuccess?.();
            idle();
          });
          return req;
        };
        const os = {
          get: (k: string) => ask(() => structuredClone(store.rows.get(k))),
          getAll: () => ask(() => [...store.rows.values()].map((r) => structuredClone(r))),
          put: (r: Row) => {
            const copy = structuredClone(r);
            if (this.full) refused = true;
            return ask(() => void store.rows.set(copy[store.keyPath] as string, copy));
          },
          delete: (k: string) => ask(() => void store.rows.delete(k)),
        };
        return t;
      },
    };
  }

  /** The rows of a store as they stand. */
  rows(store = 'saves'): Row[] {
    return [...(this.stores.get(store)?.rows.values() ?? [])];
  }
}

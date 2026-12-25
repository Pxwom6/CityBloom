/**
 * Enough of IndexedDB for the save slots in a unit test: one database whose stores are maps, requests
 * that answer in a later microtask, and a transaction that completes once nothing is asked of it. Values
 * are copied in and out, as the real one does.
 */
type Row = Record<string, unknown>;
interface Store {
  keyPath: string | string[];
  rows: Map<string, Row>;
}

/** What `IDBKeyRange.bound` makes, for keys of several parts. */
export interface Range {
  lower: (string | number)[];
  upper: (string | number)[];
}
export const FakeKeyRange = {
  bound: (lower: Range['lower'], upper: Range['upper']): Range => ({ lower, upper }),
};

type Key = (string | number)[];
const partsOf = (r: Row, path: string | string[]): Key => [path].flat().map((p) => r[p] as string | number);
const cmp = (a: Key, b: Key) => {
  const i = a.findIndex((x, k) => x !== b[k]);
  return i < 0 ? 0 : a[i]! < b[i]! ? -1 : 1;
};
function within(r: Row, path: string | string[], { lower, upper }: Range): boolean {
  const key = partsOf(r, path);
  return cmp(key, lower) >= 0 && cmp(key, upper) <= 0;
}

class FakeRequest<T> {
  result!: T;
  error: DOMException | null = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onupgradeneeded: (() => void) | null = null;
}

export class FakeIdb {
  readonly stores = new Map<string, Store>();
  /** Transactions committed: a change that must be all or nothing is one. */
  commits = 0;
  /** What a change comes to when it is committed ('QuotaExceededError': the disk is full), its request answered. */
  refuses: string | null = null;
  /** Records handed out by the dozen (`getAll`). */
  read = 0;
  /** Connections opened, and how many of the first of them the browser has dropped since. */
  opened = 0;
  lost = 0;

  open(): FakeRequest<unknown> {
    const req = new FakeRequest<unknown>();
    req.result = this.database(++this.opened);
    queueMicrotask(() => {
      if (!this.stores.size) req.onupgradeneeded?.();
      req.onsuccess?.();
    });
    return req;
  }

  private database(connection: number) {
    return {
      objectStoreNames: { contains: (n: string) => this.stores.has(n) },
      createObjectStore: (n: string, o: { keyPath: string | string[] }) =>
        void this.stores.set(n, { keyPath: o.keyPath, rows: new Map() }),
      close: () => undefined,
      transaction: (names: string | string[], mode = 'readonly') => {
        if (connection <= this.lost)
          throw new DOMException('The database connection is closing.', 'InvalidStateError');
        const stores = [names].flat().map((n) => this.stores.get(n)!);
        const before = stores.map((s) => new Map(s.rows));
        let waiting = 0;
        let over = false;
        const t = {
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          error: null as DOMException | null,
          objectStore: (name: string) => storeOf(this.stores.get(name)!),
        };
        // Complete once a request has been answered and nothing more was asked in answer to it.
        const idle = () =>
          setTimeout(() => {
            if (waiting || over) return;
            over = true;
            if (mode === 'readwrite' && this.refuses) {
              stores.forEach((s, n) => (s.rows = before[n]!));
              t.error = new DOMException('Full.', this.refuses);
              t.onabort?.();
              return;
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
        const keyOf = (r: Row, path: string | string[]) =>
          typeof path === 'string' ? (r[path] as string) : JSON.stringify(path.map((p) => r[p]));
        const storeOf = (store: Store) => ({
          get: (k: string) => ask(() => structuredClone(store.rows.get(k))),
          getAll: (range?: Range) =>
            ask(() => {
              const rows = [...store.rows.values()]
                .filter((r) => !range || within(r, store.keyPath, range))
                // (In the order of their keys, whenever they were put there, as the real one gives them.)
                .sort((a, b) => cmp(partsOf(a, store.keyPath), partsOf(b, store.keyPath)))
                .map((r) => structuredClone(r));
              this.read += rows.length;
              return rows;
            }),
          count: (range: Range) =>
            ask(() => [...store.rows.values()].filter((r) => within(r, store.keyPath, range)).length),
          put: (r: Row) => {
            const copy = structuredClone(r);
            return ask(() => void store.rows.set(keyOf(copy, store.keyPath), copy));
          },
          delete: (k: string | unknown[]) =>
            ask(() => void store.rows.delete(typeof k === 'string' ? k : JSON.stringify(k))),
        });
        return t;
      },
    };
  }

  /** The rows of a store as they stand. */
  rows(store = 'saves'): Row[] {
    return [...(this.stores.get(store)?.rows.values() ?? [])];
  }
}

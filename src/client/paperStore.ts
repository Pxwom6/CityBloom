/**
 * Where the town's papers are kept (City Life, feature 2): IndexedDB `citybloom-paper`, a database of its own
 * like the timelapse's. An issue by city and month, its picture with it; a record per city, with when it was
 * last printed. Each city keeps `PAPER.issues`; every city's together stay under `PAPER.totalBytes`: past it,
 * the city printed least lately goes. A picture is kept as its bytes: Safari keeps no Blob in a private tab
 * (the whole issue was refused with it), and has been known to lose one kept in an ordinary tab.
 */
import { MASTHEADS, PAPER } from '../data/paper';
import { WEATHER_KINDS } from '../data/climate';
import type { Issue, PrintedIssue, Story } from './paper';

const DB_NAME = 'citybloom-paper';

interface IssueRecord {
  city: string;
  month: number;
  issue: Issue;
  picture?: ArrayBuffer;
  bytes: number;
}

interface CityRecord {
  id: string;
  name: string;
  lastAt: number;
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB request failed'));
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

const range = (city: string) => IDBKeyRange.bound([city, -Infinity], [city, Infinity]);

export class PaperStore {
  private opening: Promise<IDBDatabase> | null = null;
  /** One change after another, in the order they were asked for. */
  private last: Promise<unknown> = Promise.resolve();

  private inTurn<T>(change: () => Promise<T>): Promise<T> {
    const next = this.last.then(change, change);
    this.last = next.catch(() => undefined);
    return next;
  }

  private db(): Promise<IDBDatabase> {
    this.opening ??= new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('issues', { keyPath: ['city', 'month'] });
        r.result.createObjectStore('cities', { keyPath: 'id' });
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error ?? new Error('The newspaper store would not open'));
    });
    return this.opening;
  }

  /** A city's issues, oldest first, as they are kept (`cleanIssue` checks each). */
  async issues(city: string): Promise<unknown[]> {
    const db = await this.db();
    const all: IssueRecord[] = await req(db.transaction('issues').objectStore('issues').getAll(range(city)));
    return all.map((r) => ({
      ...r.issue,
      ...(r.picture ? { picture: new Blob([r.picture], { type: 'image/jpeg' }) } : {}),
    }));
  }

  private static async record(city: string, { picture, ...issue }: PrintedIssue): Promise<IssueRecord> {
    const bytes = (picture?.size ?? 0) + JSON.stringify(issue).length;
    const kept = await picture?.arrayBuffer();
    return { city, month: issue.month, issue, bytes, ...(kept ? { picture: kept } : {}) };
  }

  /** Keep an issue as it is. */
  put(city: string, issue: PrintedIssue): Promise<void> {
    return this.inTurn(async () => {
      const [db, record] = await Promise.all([this.db(), PaperStore.record(city, issue)]);
      const tx = db.transaction('issues', 'readwrite');
      tx.objectStore('issues').put(record);
      await done(tx);
    });
  }

  /**
   * A new issue is out: keep it, let the months in `drop` go, and mark the city as printed now. Issues of later
   * months stay: the city was played on from an earlier save, and the later save they belong to may be opened
   * again. (This one doesn't show them, `Paper.begin`, and prints over them as its own months close.)
   */
  publish(city: string, name: string, issue: PrintedIssue, drop: readonly number[]): Promise<void> {
    return this.inTurn(async () => {
      const [db, record] = await Promise.all([this.db(), PaperStore.record(city, issue)]);
      const tx = db.transaction(['issues', 'cities'], 'readwrite');
      const store = tx.objectStore('issues');
      for (const month of drop) store.delete([city, month]);
      store.put(record);
      tx.objectStore('cities').put({ id: city, name, lastAt: Date.now() } satisfies CityRecord);
      await done(tx);
      await this.makeRoom(city);
    });
  }

  /** Past the limit for every city together, the cities printed least lately go (never `keep`). */
  async makeRoom(keep: string, limit: number = PAPER.totalBytes): Promise<string[]> {
    const db = await this.db();
    const cities: CityRecord[] = await req(db.transaction('cities').objectStore('cities').getAll());
    // (A city's worth at most, times the cities there are: nothing to weigh while that fits.)
    if (cities.length * PAPER.issues * (PAPER.picture.bytes + 10_000) <= limit) return [];
    const all: IssueRecord[] = await req(db.transaction('issues').objectStore('issues').getAll());
    const gone = overLimit(cities, all, limit, keep);
    for (const id of gone) {
      const tx = db.transaction(['issues', 'cities'], 'readwrite');
      tx.objectStore('issues').delete(range(id));
      tx.objectStore('cities').delete(id);
      await done(tx);
    }
    return gone;
  }
}

/** Which cities' papers go for the rest to fit in `limit` bytes: those printed least lately, never `keep`. */
export function overLimit(
  cities: readonly { id: string; lastAt: number }[],
  issues: readonly { city: string; bytes: number }[],
  limit: number,
  keep: string,
): string[] {
  const weight = new Map<string, number>();
  for (const r of issues) weight.set(r.city, (weight.get(r.city) ?? 0) + r.bytes);
  let total = [...weight.values()].reduce((a, b) => a + b, 0);
  const gone: string[] = [];
  for (const { id } of [...cities].sort((a, b) => a.lastAt - b.lastAt)) {
    if (total <= limit) break;
    if (id === keep) continue;
    total -= weight.get(id) ?? 0;
    gone.push(id);
  }
  return gone;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const words = (v: unknown, most = 600): string | undefined =>
  typeof v === 'string' && v ? v.slice(0, most) : undefined;
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, 12) : []);

/** An issue as a store has it, checked: from another version of the game, or not one at all (null). */
export function cleanIssue(raw: unknown): PrintedIssue | null {
  if (!isObj(raw) || !whole(raw.no) || !whole(raw.month) || !whole(raw.tick)) return null;
  const story = (v: unknown): Story | null => {
    if (!isObj(v)) return null;
    const headline = words(v.headline, 200);
    const body = words(v.body);
    if (!headline || !body) return null;
    const at =
      isObj(v.at) && Number.isFinite(v.at.x) && Number.isFinite(v.at.z)
        ? { x: v.at.x as number, z: v.at.z as number }
        : undefined;
    return {
      kind: String(v.kind) as Story['kind'],
      template: String(v.template),
      headline,
      body,
      ...(at ? { at } : {}),
    };
  };
  const lead = story(raw.lead);
  const name = words(raw.name, 80);
  if (!lead || !name) return null;
  const w = raw.weather;
  const kind = isObj(w) && WEATHER_KINDS.find((k) => k === w.kind);
  return {
    no: raw.no,
    month: raw.month,
    tick: raw.tick,
    name,
    style: MASTHEADS.some((m) => m.style === raw.style) ? (raw.style as Issue['style']) : 'newsletter',
    town: words(raw.town, 80) ?? '',
    population: whole(raw.population) ? raw.population : 0,
    lead,
    stories: listOf(raw.stories)
      .map(story)
      .filter((s): s is Story => !!s),
    weight: Number(raw.weight) || 0,
    ...(raw.solemn === true ? { solemn: true } : {}),
    ...(words(raw.quote) ? { quote: words(raw.quote)! } : {}),
    ...(kind && isObj(w)
      ? {
          weather: {
            kind,
            high: Math.round(Number(w.high) || 0),
            low: Math.round(Number(w.low) || 0),
            words: words(w.words, 120) ?? '',
            next: words(w.next, 120) ?? '',
          },
        }
      : {}),
    letters: listOf(raw.letters).flatMap((l) => {
      const text = isObj(l) && words(l.text);
      const from = isObj(l) && words(l.from, 120);
      return isObj(l) && text && from ? [{ key: whole(l.key) ? l.key : -1, text, from }] : [];
    }),
    ads: listOf(raw.ads).flatMap((a) => words(a, 200) ?? []),
    ...(words(raw.correction, 300) ? { correction: words(raw.correction, 300)! } : {}),
    figures: listOf(raw.figures).flatMap((f) => {
      const label = isObj(f) && words(f.label, 40);
      const value = isObj(f) && words(f.value, 40);
      return label && value ? [{ label, value }] : [];
    }),
    ...(words(raw.caption, 200) ? { caption: words(raw.caption, 200)! } : {}),
    ...(raw.opened === true ? { opened: true as const } : {}),
    ...(raw.shared === true ? { shared: true as const } : {}),
    ...(raw.picture instanceof Blob ? { picture: raw.picture } : {}),
  };
}

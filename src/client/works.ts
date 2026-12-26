/**
 * The buildings the player is making or has made in the builder, on this device: each as its recipe's text with a
 * picture, a name and the plot it is for. The one being made is also written to localStorage at every change:
 * that is done before the line after it, so nothing is lost when a phone closes the page without a word, where
 * the database's own write comes too late.
 */
import { LOOK_HASH } from '../data/civic';
import type { CustomTarget } from '../models/customCheck';
import { answered, committed, inStore, KeptDb } from './idb';
import { cleanModelName, cleanTarget, WORK_CHARS } from './myBuildings';

export interface Work {
  id: string;
  /** The player's own word for it: it is never sent to anyone. */
  name: string;
  target: CustomTarget;
  /** Its recipe (`recipeText`). */
  text: string;
  /** Its picture, as an address. */
  picture: string;
  at: number;
  /** The model made of it as it is now (`MyBuildings`), once there is one. */
  hash: string | null;
  /** The last model made of it, of an earlier version perhaps. */
  made?: string;
}

const NOW_KEY = 'citybloom.builder.now';

/** What was kept, or null when it can't be one (a store is only as good as what last wrote to it). */
export function readWork(raw: unknown): Work | null {
  const w = raw as Partial<Work> | null;
  const target = cleanTarget(w?.target);
  if (!w || !target || typeof w.id !== 'string' || !/^[\w-]{1,40}$/.test(w.id)) return null;
  if (typeof w.text !== 'string' || w.text.length > WORK_CHARS) return null;
  return {
    id: w.id,
    name: cleanModelName(w.name),
    target,
    text: w.text,
    picture:
      typeof w.picture === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(w.picture)
        ? w.picture
        : '',
    at: typeof w.at === 'number' && Number.isFinite(w.at) ? w.at : 0,
    hash: typeof w.hash === 'string' && LOOK_HASH.test(w.hash) ? w.hash : null,
    ...(typeof w.made === 'string' && LOOK_HASH.test(w.made) ? { made: w.made } : {}),
  };
}

export class Works {
  private works = new Map<string, Work>();
  private readonly kept = new KeptDb('citybloom-builder', (db) => {
    db.createObjectStore('works', { keyPath: 'id' });
  });
  private coming: Promise<void> | null = null;
  onChange: (() => void) | null = null;
  /** The device won't keep what is being made (it is full, say): the game says so, once. */
  onUnkept: ((w: Work, why: unknown) => void) | null = null;
  /** The last one written wasn't kept: it is here only until the page closes. */
  unkept = false;
  /** The versions of each (their `at`) this page has read or made: any other in the database is another tab's. */
  private seen = new Map<string, Set<number>>();
  /** The version of each the database had when this page last read or wrote it: later ones are changes made here. */
  private stored = new Map<string, number>();
  /** Taken away here: a list read off the device a moment before doesn't bring them back. */
  private gone = new Set<string>();
  /** They have been read off the device: `list` has them all. */
  here = false;

  /** They are read off the device when somebody first asks. */
  get ready(): Promise<void> {
    return (this.coming ??= this.loadAll()
      .catch(() => undefined)
      .then(() => void (this.here = true)));
  }

  private async loadAll(): Promise<void> {
    const all = await this.kept
      .use((db) => inStore(db, 'works', 'readonly', (s) => s.getAll() as IDBRequest<unknown[]>))
      .catch((): unknown[] => []);
    for (const raw of all) {
      const w = readWork(raw);
      if (!w) continue;
      const had = this.works.get(w.id);
      if (!had || had.at < w.at) this.found(w);
      else {
        this.know(w);
        this.stored.set(w.id, w.at);
      }
    }
    // The last changes, if the page went before they were in the database.
    const now = this.unfinished();
    if (now) {
      const had = this.works.get(now.id);
      if (!had || had.at < now.at) await this.keep({ ...now, picture: now.picture || had?.picture || '' });
    }
    this.onChange?.();
  }

  /** As the database has it. */
  private found(w: Work): void {
    this.works.set(w.id, w);
    this.know(w);
    this.stored.set(w.id, w.at);
  }
  private know(w: Work): void {
    const at = this.seen.get(w.id);
    if (at) at.add(w.at);
    else this.seen.set(w.id, new Set([w.at]));
  }
  /** Nothing has been done to it here since the database had it. */
  private asStored(w: Work): boolean {
    const was = this.stored.get(w.id);
    return was !== undefined && w.at <= was;
  }

  /**
   * The shelf as the device has it now: another tab may have changed a building since, made one, or thrown one
   * away. What was changed here and isn't written yet stays as it is here.
   */
  async again(): Promise<void> {
    await this.ready;
    const had = [...this.stored.keys()];
    const all = await this.kept
      .use((db) => inStore(db, 'works', 'readonly', (s) => s.getAll() as IDBRequest<unknown[]>))
      .catch(() => null);
    if (!all) return;
    const there = new Set<string>();
    for (const raw of all) {
      const w = readWork(raw);
      if (!w) continue;
      there.add(w.id);
      const here = this.works.get(w.id);
      if (this.gone.has(w.id) || (here && (!this.asStored(here) || w.at < here.at))) continue;
      this.found(w);
    }
    for (const id of had) {
      const here = this.works.get(id);
      if (here && !there.has(id) && this.asStored(here)) this.works.delete(id);
    }
    this.onChange?.();
  }

  private unfinished(): Work | null {
    try {
      return readWork(JSON.parse(localStorage.getItem(NOW_KEY) ?? 'null'));
    } catch {
      return null;
    }
  }

  /** Newest first. */
  list(): Work[] {
    return [...this.works.values()].sort((a, b) => b.at - a.at);
  }
  get(id: string): Work | undefined {
    return this.works.get(id);
  }

  /** At once, and only here: `keep` follows. */
  jot(w: Work): void {
    this.works.set(w.id, w);
    this.know(w);
    try {
      // (Its picture is made again: it is ten times the size of the rest.)
      localStorage.setItem(NOW_KEY, JSON.stringify({ ...w, picture: '' }));
    } catch {
      // Full, or not allowed: the database has it a moment later.
    }
  }

  /**
   * Written to the database. Another tab may have changed the same building meanwhile: what was changed is never
   * written over with what wasn't, and where both were, theirs goes on the shelf beside it.
   */
  async keep(w: Work): Promise<void> {
    this.works.set(w.id, w);
    this.know(w);
    await this.kept
      .use(async (db) => {
        const t = db.transaction('works', 'readwrite');
        const done = committed(t);
        done.catch(() => undefined);
        const s = t.objectStore('works');
        const there = readWork(await answered(s.get(w.id) as IDBRequest<unknown>));
        const theirs = there && !this.seen.get(w.id)?.has(there.at) && there.text !== w.text ? there : null;
        const same = this.asStored(w);
        const beside = theirs && !same ? { ...theirs, id: this.newId() } : null;
        if (beside) await answered(s.put(beside));
        // (Nothing new here, and they have changed it or thrown it away: that stands.)
        const put = !(same && (theirs || !there));
        if (put) await answered(s.put(w));
        await done;
        return { put, theirs, beside };
      })
      .then(({ put, theirs, beside }) => {
        this.unkept = false;
        if (beside) this.found(beside);
        if (put) this.stored.set(w.id, w.at);
        // (Unless it was changed again while this was being written.)
        else if (this.works.get(w.id)?.at === w.at) {
          if (theirs) this.found(theirs);
          else this.works.delete(w.id);
        }
        const now = this.unfinished();
        if (now?.id === w.id && now.at <= w.at) localStorage.removeItem(NOW_KEY);
      })
      .catch((e: unknown) => {
        if (!this.unkept) this.onUnkept?.(w, e);
        this.unkept = true;
      });
    this.onChange?.();
  }

  async remove(id: string): Promise<void> {
    this.works.delete(id);
    this.gone.add(id);
    if (this.unfinished()?.id === id) localStorage.removeItem(NOW_KEY);
    await this.kept
      .use((db) => inStore(db, 'works', 'readwrite', (s) => s.delete(id)))
      .catch(() => undefined);
    this.onChange?.();
  }

  newId(): string {
    return `b${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
  }
}

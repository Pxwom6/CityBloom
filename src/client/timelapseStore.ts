/**
 * Where timelapse frames are kept (M45): IndexedDB `citybloom-timelapse`, a database of its own (the
 * saves' and the battles' are untouched). Frames by city, view and tick, each with the city's
 * population then; a record per city (its name, when its recording started and whether the city is
 * older than timelapses, the bytes and frames it keeps, when it was last recorded). Every city's
 * frames together stay under `TIMELAPSE.totalBytes`: past it, the city recorded least recently goes.
 */
import { KeptDb, answered as req, committed as done } from './idb';
import { TIMELAPSE, type TimelapseView } from './timelapseThin';

const DB_NAME = 'citybloom-timelapse';

export interface FrameRecord {
  city: string;
  view: TimelapseView;
  tick: number;
  population: number;
  bytes: number;
  blob: Blob;
}

export interface CityRecord {
  id: string;
  name: string;
  /** The tick its recording started at, and whether the city is older than its recording. */
  startTick: number;
  late: boolean;
  /** When it was last recorded (ms since 1970), for choosing which city goes when space runs out. */
  lastAt: number;
  bytes: number;
  frames: Record<TimelapseView, number>;
}

const range = (city: string, view: TimelapseView) =>
  IDBKeyRange.bound([city, view, -Infinity], [city, view, Infinity]);

export class TimelapseStore {
  private readonly kept = new KeptDb(DB_NAME, (db) => {
    db.createObjectStore('frames', { keyPath: ['city', 'view', 'tick'] });
    db.createObjectStore('cities', { keyPath: 'id' });
  });

  async city(id: string): Promise<CityRecord | null> {
    const got = this.kept.use((db) => req(db.transaction('cities').objectStore('cities').get(id)));
    return ((await got) as CityRecord | undefined) ?? null;
  }

  putCity(rec: CityRecord): Promise<void> {
    return this.kept.use((db) => {
      const tx = db.transaction('cities', 'readwrite');
      tx.objectStore('cities').put(rec);
      return done(tx);
    });
  }

  cities(): Promise<CityRecord[]> {
    return this.kept.use((db) => req(db.transaction('cities').objectStore('cities').getAll()));
  }

  /** A view's frames, oldest first (their pictures are read only when used). */
  frames(city: string, view: TimelapseView): Promise<FrameRecord[]> {
    return this.kept.use((db) =>
      req(db.transaction('frames').objectStore('frames').getAll(range(city, view))),
    );
  }

  /** Keep a frame and update its city's record (which counts what is kept: a frame refused isn't in it). */
  async putFrame(f: FrameRecord, rec: CityRecord): Promise<void> {
    const next: CityRecord = {
      ...rec,
      bytes: rec.bytes + f.bytes,
      frames: { ...rec.frames, [f.view]: rec.frames[f.view] + 1 },
      lastAt: Date.now(),
    };
    await this.kept.use((db) => {
      const tx = db.transaction(['frames', 'cities'], 'readwrite');
      tx.objectStore('frames').put(f);
      tx.objectStore('cities').put(next);
      return done(tx);
    });
    Object.assign(rec, next);
  }

  /** Let frames go (the thinning's), and update the city's record. */
  async dropFrames(
    city: string,
    view: TimelapseView,
    frames: { tick: number; bytes: number }[],
    rec: CityRecord,
  ) {
    if (!frames.length) return;
    const next: CityRecord = {
      ...rec,
      bytes: rec.bytes - frames.reduce((sum, f) => sum + f.bytes, 0),
      frames: { ...rec.frames, [view]: rec.frames[view] - frames.length },
    };
    await this.kept.use((db) => {
      const tx = db.transaction(['frames', 'cities'], 'readwrite');
      const store = tx.objectStore('frames');
      for (const f of frames) store.delete([city, view, f.tick]);
      tx.objectStore('cities').put(next);
      return done(tx);
    });
    Object.assign(rec, next);
  }

  /** Every frame of a city, and its record. */
  deleteCity(id: string): Promise<void> {
    return this.kept.use((db) => {
      const tx = db.transaction(['frames', 'cities'], 'readwrite');
      tx.objectStore('frames').delete(IDBKeyRange.bound([id, '', -Infinity], [id, '\uffff', Infinity]));
      tx.objectStore('cities').delete(id);
      return done(tx);
    });
  }

  /** Past the limit for every city together, the cities recorded least recently go (never `keep`). */
  async makeRoom(keep: string): Promise<string[]> {
    const all = (await this.cities()).sort((a, b) => a.lastAt - b.lastAt);
    let total = all.reduce((s, c) => s + c.bytes, 0);
    const gone: string[] = [];
    for (const c of all) {
      if (total <= TIMELAPSE.totalBytes) break;
      if (c.id === keep) continue;
      await this.deleteCity(c.id);
      total -= c.bytes;
      gone.push(c.id);
    }
    return gone;
  }
}

import { CLIMATES, type ClimateId } from '../data/climate';
import type { PackedSave, SaveFile, SaveMeta } from '../sim/save';
import { SAVE_FORMAT, SAVE_VERSION } from '../sim/saveVersion';
import { decodeSave, encodeSave } from '../sim/saveBytes';
import { committed, inStore, withDb } from './idb';
import { shareOrDownload } from './shareFile';
import { goTo } from './goTo';
import {
  asideNames,
  asideSlot,
  AUTO,
  autosaveNow,
  CHALLENGE,
  gamesOwn,
  planAutosave,
  tooMany,
  type PageCity,
} from './autosave';

export { decodeSave, encodeSave };

/**
 * Save storage: gzip-compressed JSON in IndexedDB (one record per slot), plus export/import as
 * `.citybloom` files. DESIGN.md §6.
 */
const DB_NAME = 'citybloom';
const STORE = 'saves';
/** Custom maps from the map editor (M24), in the same database. */
export const MAP_STORE = 'maps';
/** Computer neighbours' towns, grown once and kept (M35), and battles kept for replays. */

export interface SlotInfo {
  slot: string;
  /** What the player called the save (autosaves and quick saves have fixed labels). */
  label: string;
  cityName: string;
  population: number;
  tick: number;
  savedAt: string;
  bytes: number;
  /** A weekly challenge city (M44): its week, and whether its challenge has ended. */
  challenge?: { week: number; done: boolean };
  /** What its land is like, for its picture. Older records have none. */
  climate?: ClimateId;
  /** Whose save it is (`SaveMeta.city`), and the scenario it's a try at. Older records have neither. */
  city?: string;
  scenario?: string;
}

export interface SlotRecord extends SlotInfo {
  data: Uint8Array;
}

function openDb(version: number | undefined = 2): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // Version 2 (M24) adds the maps store; saves are untouched. (M35's towns and battles keep a
    // database of their own, src/client/battles.ts, so this one needn't change.)
    const req = indexedDB.open(DB_NAME, version);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE))
        req.result.createObjectStore(STORE, { keyPath: 'slot' });
      if (!req.result.objectStoreNames.contains(MAP_STORE))
        req.result.createObjectStore(MAP_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      // A newer build in another tab took the database further: open it as it is.
      if (version !== undefined && req.error?.name === 'VersionError')
        openDb(undefined).then(resolve, reject);
      else reject(req.error ?? new Error('IndexedDB unavailable'));
    };
  });
}

/** One request of a store; a change is answered once it is kept. */
export function tx<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
  store = STORE,
): Promise<T> {
  return withDb(openDb, (db) => inStore(db, store, mode, fn));
}

/** A fixed label for the special slots, else the player's own. */
export function defaultLabel(slot: string, cityName: string): string {
  if (slot === 'auto') return 'Autosave';
  if (slot === 'quick') return 'Quick save';
  if (slot === 'import') return 'Imported';
  return cityName;
}

/** A fresh slot id for a new save. */
export function newSlotId(): string {
  return `s${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** A save's record: a city's own comes from the worker finished (`SimClient.savePacked`), others whole. */
export function slotRecord(slot: string, save: SaveFile | PackedSave, label?: string): SlotRecord {
  const data = 'data' in save ? save.data : encodeSave(save);
  const { cityName, population, tick, savedAt, challenge, city, climate } = save.meta;
  const says = { cityName, population, tick, savedAt, challenge, city, climate: climate as ClimateId };
  return { ...tidy({ slot, label: label?.trim() ?? '', bytes: data.byteLength, ...says }), data };
}

/** The name of the city in a save, whatever the save says. */
export const cityNameOf = (meta: Pick<SaveMeta, 'cityName'>): string =>
  (typeof meta.cityName === 'string' && meta.cityName.trim()) || 'City';

/**
 * What a save says of itself, as the lists and the main menu can show it. A file brought in may say anything,
 * or leave something out: one with no number of residents left the game without a main menu on every visit
 * after. Asked of a save as it is kept and again as it is listed, so one kept before this does no harm.
 */
function tidy(r: SlotInfo): SlotInfo {
  const figure = (v: unknown): number => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  const words = (v: unknown): string => (typeof v === 'string' ? v : '');
  const cityName = cityNameOf(r);
  const climate = (Object.keys(CLIMATES) as ClimateId[]).find((c) => c === r.climate);
  const { challenge } = r;
  return {
    slot: r.slot,
    label: words(r.label) || defaultLabel(r.slot, cityName),
    cityName,
    population: figure(r.population),
    tick: figure(r.tick),
    savedAt: words(r.savedAt),
    bytes: r.bytes,
    ...(Number.isSafeInteger(challenge?.week)
      ? { challenge: { week: challenge!.week, done: !!challenge!.done } }
      : {}),
    ...(words(r.city) ? { city: r.city } : {}),
    ...(climate ? { climate } : {}),
    ...(words(r.scenario) ? { scenario: r.scenario } : {}),
  };
}

const infoOf = (r: SlotRecord): SlotInfo => tidy(r);

export async function writeSlot(
  slot: string,
  save: SaveFile | PackedSave,
  label?: string,
): Promise<SlotInfo> {
  const rec = slotRecord(slot, save, label);
  await tx('readwrite', (s) => s.put(rec));
  return infoOf(rec);
}

/**
 * Autosave the city on this page (`autosave.ts` has the rules): another city's autosave is put aside
 * under its own name and this one written in a single transaction, so a page closed halfway through
 * (a phone's, most likely) leaves both or neither moved, and never loses one.
 */
export async function writeAutosave(
  me: PageCity,
  save: SaveFile | PackedSave,
  scenario?: string,
): Promise<SlotInfo> {
  const rec: SlotRecord = { ...slotRecord(AUTO, save), ...(scenario ? { scenario } : {}) };
  await withDb(openDb, async (db) => {
    const t = db.transaction(STORE, 'readwrite');
    const done = committed(t);
    const s = t.objectStore(STORE);
    const get = (slot: string, then: (r: SlotRecord | undefined) => void) => {
      const req = s.get(slot) as IDBRequest<SlotRecord | undefined>;
      req.onsuccess = () => then(req.result);
    };
    /** The ones set aside under these names, by name. */
    const aside = (names: string[], then: (found: Map<string, SlotRecord>) => void) => {
      const found = new Map<string, SlotRecord>();
      const next = (k: number): void => {
        if (k === names.length) return then(found);
        get(asideSlot(names[k]!), (r) => {
          if (r) found.set(names[k]!, r);
          next(k + 1);
        });
      };
      next(0);
    };
    get(AUTO, (current) =>
      aside(asideNames(me.id), (mine) => {
        const write = (theirs: Map<string, SlotRecord>) => {
          const plan = planAutosave(me, rec.cityName, current, (name) => mine.get(name) ?? theirs.get(name));
          Object.assign(rec, { slot: plan.slot, label: plan.label });
          for (const slot of plan.drop) s.delete(slot);
          if (plan.aside && current) s.put({ ...current, ...plan.aside });
          s.put(rec);
          // Another one in the list: the ones past keeping go. (A friend's room's own is always new or its own.)
          if (!plan.aside && (plan.slot === AUTO || mine.size)) return;
          const all = s.getAll() as IDBRequest<SlotRecord[]>;
          all.onsuccess = () => tooMany(all.result.map(infoOf)).forEach((slot) => s.delete(slot));
        };
        const first = planAutosave(me, rec.cityName, current, (name) => mine.get(name));
        if (first.aside && first.aside.city !== me.id) aside(asideNames(first.aside.city), write);
        else write(new Map());
      }),
    );
    await done;
  });
  return infoOf(rec);
}

/**
 * Autosave a weekly challenge's city over the last one. A city of the player's own saved there by hand
 * (the Save screen offered it once) is moved to a slot of its own first, in the same transaction.
 */
export async function writeChallenge(save: SaveFile | PackedSave, label?: string): Promise<SlotInfo> {
  const rec = slotRecord(CHALLENGE, save, label);
  await withDb(openDb, async (db) => {
    const t = db.transaction(STORE, 'readwrite');
    const done = committed(t);
    const s = t.objectStore(STORE);
    const req = s.get(CHALLENGE) as IDBRequest<SlotRecord | undefined>;
    req.onsuccess = () => {
      const old = req.result;
      if (old && !old.challenge) s.put({ ...old, slot: newSlotId(), label: old.cityName });
      s.put(rec);
    };
    await done;
  });
  return infoOf(rec);
}

/**
 * A quick match's city, kept for as long as the match is on, for the page that comes back to it (a phone closes
 * one it needs the room of, and the player was at an empty map in the ninth minute). In a place of its own by the
 * city's number in the match, as two tabs may be two players; and never among the player's saves.
 */
const matchSlot = (place: number): string => `match${place % 4}`;
const isMatchSlot = (slot: string): boolean => /^match\d$/.test(slot);

export const keepMatchSave = (place: number, save: SaveFile | PackedSave): Promise<unknown> =>
  writeSlot(matchSlot(place), save);

/** The city kept as `city` (`matchCityId`), or null when there is none, or another match's. */
export async function matchSave(place: number, city: string): Promise<SaveFile | null> {
  const rec = await tx<SlotRecord | undefined>(
    'readonly',
    (s) => s.get(matchSlot(place)) as IDBRequest<SlotRecord | undefined>,
  );
  return rec?.city === city ? decodeSave(rec.data) : null;
}

/** The match is left, or its city kept as an ordinary one. */
export const forgetMatchSave = (place: number): Promise<void> => deleteSlot(matchSlot(place));

/** What a slot holds, as the lists show it. */
export async function slotInfo(slot: string): Promise<SlotInfo | undefined> {
  const rec = await tx<SlotRecord | undefined>(
    'readonly',
    (s) => s.get(slot) as IDBRequest<SlotRecord | undefined>,
  );
  return rec && infoOf(rec);
}

export async function readSlot(slot: string): Promise<SaveFile | null> {
  const rec = await tx<SlotRecord | undefined>(
    'readonly',
    (s) => s.get(slot) as IDBRequest<SlotRecord | undefined>,
  );
  return rec ? decodeSave(rec.data) : null;
}

/** The latest save the game has made by itself of this city (`SaveMeta.city`): for what its page kept beside it. */
export async function latestOf(city: string): Promise<SaveFile | null> {
  const last = (await listSlots()).find((s) => s.city === city && gamesOwn(s.slot));
  return last ? readSlot(last.slot) : null;
}

export async function listSlots(): Promise<SlotInfo[]> {
  const all = await tx<SlotRecord[]>('readonly', (s) => s.getAll() as IDBRequest<SlotRecord[]>);
  return all
    .filter((r) => !isMatchSlot(r.slot))
    .map(infoOf)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/** Open a save by the slot an address goes back to (`autosaveNow`); `more` is added to the new page's address. */
export async function openSave(slot: string, more = ''): Promise<void> {
  const all = await listSlots().catch(() => []);
  goTo(`${location.pathname}?load=${encodeURIComponent(autosaveNow(slot, all))}${more}`);
}

export async function deleteSlot(slot: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(slot));
}

/**
 * A save as a file, which is a thing to give away: without what would let whoever opens it into a friend's
 * room or a shared region. A room's city and its timelapse are named after its code, and a region's binding
 * holds its invite; a code is all it takes to join. (Coming back needs this browser's own secret anyway.)
 */
export function forFile(save: SaveFile): SaveFile {
  const meta = { ...save.meta };
  delete meta.region;
  if (meta.city?.startsWith('room')) delete meta.city;
  if (meta.timelapse?.startsWith('room-')) delete meta.timelapse;
  return { ...save, meta };
}

/**
 * Export a city to a file. On a phone or tablet whose browser can share files (M49), the share sheet
 * opens (Save to Files on an iPhone, Drive or Files on Android); elsewhere, or if sharing is refused,
 * the file downloads. Says which happened ('cancelled' when the player closed the share sheet).
 */
export async function exportSave(save: SaveFile): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const bytes = encodeSave(forFile(save));
  const safe = save.meta.cityName.replace(/[^a-z0-9-_]+/gi, '_') || 'city';
  const name = `${safe}.citybloom`;
  const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/octet-stream' });
  return shareOrDownload(blob, name, save.meta.cityName);
}

/**
 * What a file picker for saves accepts: on an iPhone or iPad none (M49: Files greys out a type it
 * doesn't know, and it doesn't know .citybloom), elsewhere saves only.
 */
export function saveAccept(ios: boolean): string | undefined {
  return ios ? undefined : '.citybloom,application/octet-stream,application/json';
}

/** A city file, read; it throws if it isn't one. */
export async function importSaveFile(file: File): Promise<SaveFile> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const s = decodeSave(buf);
  if (s?.format !== SAVE_FORMAT || !s.meta || !s.state) throw new Error('no city in it');
  return s;
}

/** Made by a newer version of the game than this one, which can't open it. */
export const fromNewer = (save: SaveFile): boolean => save.version > SAVE_VERSION;

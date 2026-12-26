/**
 * My Buildings (M46): the player's own models, kept in IndexedDB `citybloom-buildings` with their
 * bytes, the baked model the renderer draws, a name, what each was made for and its footprint, and
 * whose it is: the player's own (imported here) or a friend's (it came with a city or through a
 * room). Every model is checked in a worker before it is kept, wherever it came from.
 */
import type { BakedModel } from '../models/baked';
import { BUILD_ID } from '../config';
import { CUSTOM, targetId, type CustomProblem, type CustomTarget } from '../models/customCheck';
import { CIVIC, LOOK_HASH } from '../data/civic';
import { makeOwn } from './makeOwn';
import { checkModelFile, modelHash } from './modelCheck';
import { cleanCityName } from '../../relay/protocol';
import { KeptDb, inStore } from './idb';

export interface StoredModel {
  hash: string;
  name: string;
  target: CustomTarget;
  /** Its footprint (m): what else it fits (a landmark of that size, a building with that site). */
  size: { w: number; d: number };
  /** Triangles it draws: what else it fits within budget (`fitsTarget`). */
  tris: number;
  /** Its file; for one made in the builder, its recipe's text. */
  bytes: Uint8Array;
  baked: BakedModel;
  /**
   * Made in the builder: `bytes` are its recipe, and this the version of the game that made `baked` of it (the
   * kit may make another's a little differently, so a newer version makes it again).
   */
  kit?: string;
  /** On this player's shelf (My Buildings); otherwise a friend's, or one that was on it (`stood`). */
  mine: boolean;
  /**
   * One of the player's own that has stood in a city. Changed or deleted since, it is off the shelf, but it stays on
   * the device as a friend's does, for undo or a shared city may bring it back; and it isn't taken for a friend's.
   */
  stood?: true;
  added: number;
}

/** A model as a save or a share file carries it. */
export interface SavedModel {
  hash: string;
  name: string;
  target: CustomTarget;
  /** The file, as base64; */
  glb?: string;
  /** or, made in the builder, its recipe's text: a few kilobytes, and no name of the player's with it. */
  recipe?: string;
}

/**
 * Base64 of models a region's copy of a city may carry (M46): visitors see them, and the copy stays
 * well within the region's cap on a city's save (`MAX_SNAPSHOT_PARTS`, 8 MB of base64).
 */
export const REGION_MODEL_CHARS = 3_000_000;

/**
 * Friends' models kept on this device (M46): at most this many and this many bytes; past either, the
 * ones added longest ago go first (never one the open city wears). A save's models are checked for at
 * most `adoptMs` in all. `worn`: with so many different ones of friends' standing in the open city, no more are asked
 * for: a building from the builder is a few letters to send and near a megabyte to draw, so a page that made up
 * hundreds would fill every phone in the room.
 */
export const FRIENDS_KEPT = { count: 48, bytes: 24 * 1_048_576, adoptMs: 60_000, worn: 120 } as const;

/** What a save brought that isn't here: at most so many letters of it are held on to, to be saved again. */
const BROUGHT_CHARS = 8_000_000;

export type AddResult =
  | { ok: true; model: StoredModel; existed: boolean }
  | { ok: false; problems: CustomProblem[]; picture: Blob | null };

/** What a model's file is called: its name in plain letters, or “building” when there are none in it. */
export const modelFileName = (name: string): string =>
  name.replace(/[^a-z0-9-_]+/gi, '_').replace(/^_+|_+$/g, '') || 'building';

/** A model's name, cleaned (nothing unseen, no runs of spaces), at most `CUSTOM.nameChars`. */
export function cleanModelName(raw: unknown): string {
  // As a city's name is cleaned (the same 40 characters at most), never empty: a duck is a name too.
  const base = typeof raw === 'string' ? raw.replace(/\.(glb|citybloom-building)$/i, '') : '';
  if (!/\p{L}|\p{N}|\p{Emoji_Presentation}|\p{Extended_Pictographic}/u.test(base)) return 'My building';
  // (An emoji is two letters long or more: cut in the middle, half of one is no letter at all.)
  return cleanCityName(base)
    .slice(0, CUSTOM.nameChars)
    .replace(/[\ud800-\udbff]$/, '')
    .trim();
}

/** A target as it travels (a share file, a save): checked as any target is, or null. */
export function cleanTarget(raw: unknown): CustomTarget | null {
  const t = raw as { kind?: unknown; def?: unknown; size?: unknown } | null;
  if (t?.kind === 'landmark' && [1, 2, 3, 4].includes(t.size as number))
    return { kind: 'landmark', size: t.size as 1 | 2 | 3 | 4 };
  if (t?.kind === 'look' && typeof t.def === 'string' && CIVIC.has(t.def))
    return { kind: 'look', def: t.def };
  return null;
}

/** The recipe of a building from the builder. */
export const textOf = (m: Pick<StoredModel, 'bytes'>): string => new TextDecoder().decode(m.bytes);

/** Longer than any recipe the builder makes (300 pieces are some 40,000 letters). */
export const WORK_CHARS = 120_000;

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The small share file: the model and its name (`.citybloom-building`). */
export function buildingFile(m: Pick<StoredModel, 'name' | 'target' | 'bytes'>): Blob {
  const body = { format: 'citybloom-building', v: 1, name: m.name, target: m.target, glb: toBase64(m.bytes) };
  return new Blob([JSON.stringify(body)], { type: 'application/json' });
}

/** A share file back: the model's bytes, name and target, or why not. */
export function readBuildingFile(
  text: string,
): { bytes: Uint8Array; name: string; target: CustomTarget } | { why: string } {
  let r: { format?: unknown; v?: unknown; name?: unknown; target?: unknown; glb?: unknown };
  try {
    r = JSON.parse(text) as typeof r;
  } catch {
    return { why: 'That isn’t a building file' };
  }
  if (r.format !== 'citybloom-building' || typeof r.glb !== 'string')
    return { why: 'That isn’t a building file' };
  if (r.glb.length > Math.ceil((CUSTOM.maxBytes * 4) / 3) + 8) return { why: 'The model in it is over 1 MB' };
  const target = cleanTarget(r.target);
  if (!target) return { why: 'It doesn’t say what the building is for' };
  try {
    return { bytes: fromBase64(r.glb), name: cleanModelName(r.name), target };
  } catch {
    return { why: 'The model in it can’t be read' };
  }
}

export class MyBuildings {
  private models = new Map<string, StoredModel>();
  private readonly kept = new KeptDb('citybloom-buildings', (db) => {
    db.createObjectStore('models', { keyPath: 'hash' });
  });
  /**
   * What the open city's save brought and this device hasn't got: not made yet (a city is often put away moments
   * after it is opened), or not to be made here (by a newer version of the game). The city keeps it all the same.
   */
  private brought = new Map<string, SavedModel>();
  /** Called when a model is added, renamed or removed (the renderer draws again). */
  onChange: (() => void) | null = null;
  /** One is off the player's list. */
  onGone: ((hash: string) => void) | null = null;
  /** The models the open city wears (never let go to make room). */
  inUse: () => Iterable<string> = () => [];
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.loadAll().catch(() => undefined);
    void this.ready.then(() => this.renew()).catch(() => undefined);
  }

  private async loadAll(): Promise<void> {
    const all = await this.kept.use((db) =>
      inStore(db, 'models', 'readonly', (s) => s.getAll() as IDBRequest<StoredModel[]>),
    );
    for (const m of all) this.models.set(m.hash, m);
    this.onChange?.();
  }

  /**
   * Buildings from the builder that an older game made: made again, one at a time, behind everything else. (Nobody
   * waits for it: what is on the shelf can be placed, and a city's own models fetched, as it was made before.)
   */
  private async renew(): Promise<void> {
    for (const m of [...this.models.values()])
      if (m.kit !== undefined && m.kit !== BUILD_ID) await this.again(m);
  }

  private async again(m: StoredModel): Promise<void> {
    const r = await makeOwn(textOf(m), m.target);
    // (One the kit can no longer make keeps what it was made into.)
    const now = this.models.get(m.hash);
    if (!now) return;
    const made = 'why' in r ? {} : { baked: r.baked, size: r.size, tris: r.tris };
    await this.put({ ...now, kit: BUILD_ID, ...made });
  }

  /**
   * A building from the builder: made of its recipe's text and kept under the text's own hash. `null` when it
   * can't be made. With no name for it (a friend's building: what its maker calls it stays with them), it is called
   * what it is, in the game's own words.
   */
  async addRecipe(
    text: string,
    name: string,
    target: CustomTarget,
    mine = true,
  ): Promise<StoredModel | null> {
    const bytes = new TextEncoder().encode(text);
    const hash = await modelHash(bytes);
    const had = this.models.get(hash);
    if (had && (had.mine || !mine)) {
      const called = name ? cleanModelName(name) : had.name;
      if (mine && (had.name !== called || targetId(had.target) !== targetId(target)))
        await this.put({ ...had, name: called, target });
      return this.models.get(hash)!;
    }
    const r = await makeOwn(text, target, !mine);
    if ('why' in r) {
      console.warn(`A building of the builder’s wasn’t made: ${r.why}`);
      return null;
    }
    const model: StoredModel = {
      hash,
      name: cleanModelName(name || r.name),
      target,
      size: r.size,
      tris: r.tris,
      bytes,
      baked: r.baked,
      kit: BUILD_ID,
      mine: mine || !!had?.mine,
      ...(had?.stood ? { stood: true } : {}),
      added: Date.now(),
    };
    await this.put(model);
    if (!model.mine) await this.trimFriends();
    return model;
  }

  /** A model couldn't be put away (the device is full, say): it is here only until the page closes. */
  onUnkept: ((m: StoredModel, why: unknown) => void) | null = null;

  private async put(m: StoredModel): Promise<void> {
    this.models.set(m.hash, m);
    this.brought.delete(m.hash);
    // (It is drawn and used all the same: a city's other models were left out when one couldn't be kept.)
    await this.kept
      .use((db) => inStore(db, 'models', 'readwrite', (s) => s.put(m)))
      .catch((e: unknown) => this.onUnkept?.(m, e));
    this.onChange?.();
  }

  /** The player's own models, newest first: files brought in, and buildings from the builder. */
  list(): StoredModel[] {
    return [...this.models.values()].filter((m) => m.mine).sort((a, b) => b.added - a.added);
  }

  /** Every model on this device: the player's own and friends'. */
  all(): StoredModel[] {
    return [...this.models.values()];
  }

  get(hash: string): StoredModel | undefined {
    return this.models.get(hash);
  }

  /**
   * Check a model and keep it. One already kept comes back as it is (a friend's becomes the player's
   * own when they import it themselves).
   */
  async add(bytes: Uint8Array, name: string, target: CustomTarget, mine = true): Promise<AddResult> {
    const hash = await modelHash(bytes);
    const had = this.models.get(hash);
    if (had && (had.mine || !mine)) return { ok: true, model: had, existed: true };
    const { result, picture } = await checkModelFile(bytes, target);
    if (!result.ok || !result.baked || !result.box) return { ok: false, problems: result.problems, picture };
    const b = result.box;
    const model: StoredModel = {
      hash,
      name: cleanModelName(name),
      target,
      size: {
        w: Math.round((b.max[0] - b.min[0]) * 100) / 100,
        d: Math.round((b.max[2] - b.min[2]) * 100) / 100,
      },
      tris: result.report?.triangles ?? Number.MAX_SAFE_INTEGER,
      bytes: bytes.slice(),
      baked: result.baked,
      mine: mine || !!had?.mine,
      ...(had?.stood ? { stood: true } : {}),
      added: Date.now(),
    };
    await this.put(model);
    if (!model.mine) await this.trimFriends();
    return { ok: true, model, existed: false };
  }

  /** Friends' models past the device's share go, the ones added longest ago first. */
  private async trimFriends(): Promise<void> {
    const keep = new Set(this.inUse());
    const friends = [...this.models.values()].filter((m) => !m.mine).sort((a, b) => a.added - b.added);
    let count = friends.length;
    let bytes = friends.reduce((t, m) => t + m.bytes.length, 0);
    for (const m of friends) {
      if (count <= FRIENDS_KEPT.count && bytes <= FRIENDS_KEPT.bytes) break;
      if (keep.has(m.hash)) continue;
      count--;
      bytes -= m.bytes.length;
      await this.drop(m.hash);
    }
  }

  /** These stand in the open city: the player's own among them are marked as having stood in one. */
  async standing(hashes: readonly string[]): Promise<void> {
    await this.ready;
    for (const h of hashes) {
      const m = this.models.get(h);
      if (m?.mine && !m.stood) await this.put({ ...m, stood: true });
    }
  }

  async rename(hash: string, name: string): Promise<void> {
    const m = this.models.get(hash);
    if (m) await this.put({ ...m, name: cleanModelName(name) });
  }

  /**
   * Take a model off the player's list. `keep`: the open city's buildings wear it, so it stays on this
   * device as a friend's would (off the list, still drawn, still saved with the city); so does one that has
   * stood in a city, among the friends' models that go when there are too many.
   */
  async remove(hash: string, keep = false): Promise<void> {
    const m = this.models.get(hash);
    if (!m) return;
    this.onGone?.(hash);
    if (!keep && !m.stood) return this.drop(hash);
    await this.put({ ...m, mine: false, ...(m.mine ? { stood: true } : {}), added: Date.now() });
    await this.trimFriends();
  }

  /** Off the device. */
  private async drop(hash: string): Promise<void> {
    this.models.delete(hash);
    await this.kept
      .use((db) => inStore(db, 'models', 'readwrite', (s) => s.delete(hash)))
      .catch(() => undefined);
    this.onChange?.();
  }

  /**
   * The models a city's buildings wear, as its save carries them; with `maxChars`, only as many as fit
   * in that much base64 (smallest first, so buildings from the builder before any file: a region's copy of the
   * city must stay within its cap).
   */
  forSave(hashes: Iterable<string>, maxChars = Infinity): SavedModel[] {
    const out: SavedModel[] = [];
    const list = [...new Set(hashes)]
      .map((h) => this.models.get(h))
      .filter((m): m is StoredModel => !!m)
      .sort((a, b) => a.bytes.length - b.bytes.length);
    let chars = 0;
    for (const m of list) {
      if (m.kit !== undefined) {
        if (chars + m.bytes.length > maxChars) break;
        chars += m.bytes.length;
        out.push({ hash: m.hash, name: '', target: m.target, recipe: textOf(m) });
        continue;
      }
      const glb = toBase64(m.bytes);
      if (chars + glb.length > maxChars) break;
      chars += glb.length;
      out.push({ hash: m.hash, name: m.name, target: m.target, glb });
    }
    // (A region's copy is for others to look at: only what was made here goes into that.)
    if (maxChars === Infinity)
      for (const h of new Set(hashes)) {
        const b = this.models.has(h) ? undefined : this.brought.get(h);
        if (b) out.push(b);
      }
    return out;
  }

  /** Hold on to what a save brought, until it is here. */
  private hold(list: readonly unknown[]): void {
    let chars = 0;
    for (const raw of list as Partial<SavedModel>[]) {
      const target = cleanTarget(raw?.target);
      if (!target || typeof raw.hash !== 'string' || !LOOK_HASH.test(raw.hash)) continue;
      const one: SavedModel = { hash: raw.hash, name: raw.name ? cleanModelName(raw.name) : '', target };
      if (typeof raw.recipe === 'string' && raw.recipe.length <= WORK_CHARS) one.recipe = raw.recipe;
      else if (typeof raw.glb === 'string' && raw.glb.length <= (CUSTOM.maxBytes * 4) / 3 + 8)
        one.glb = raw.glb;
      else continue;
      chars += (one.recipe ?? one.glb)!.length;
      if (chars > BROUGHT_CHARS) return;
      if (!this.models.has(raw.hash)) this.brought.set(raw.hash, one);
    }
  }

  /**
   * A building of a friend's, from the builder: its text as it came with a city or through a room. It must be what
   * its hash names, and a building and nothing else; then it is made here, by this page's own kit.
   */
  async take(hash: string, recipe: string, target: CustomTarget): Promise<StoredModel | null> {
    if (recipe.length > WORK_CHARS) return null;
    if ((await modelHash(new TextEncoder().encode(recipe))) !== hash) return null;
    return this.addRecipe(recipe, '', target, false);
  }

  /**
   * Models that came with a city or through a room: each checked as any is, kept as a friend's unless
   * it's already here. Resolves with how many were taken in. (Call it as the city opens, not once the device's own
   * are read: until each is here, a save made meanwhile takes it from what was brought.)
   */
  async adopt(list: unknown): Promise<number> {
    if (!Array.isArray(list)) return 0;
    this.hold(list);
    await this.ready;
    for (const h of this.brought.keys()) if (this.models.has(h)) this.brought.delete(h);
    let n = 0;
    const start = Date.now();
    let looked = 0;
    for (const raw of list as Partial<SavedModel>[]) {
      // (Those that are here already take no turn: a city of the player's own may be full of them.)
      if (typeof raw?.hash === 'string' && this.models.has(raw.hash)) continue;
      // A save full of slow models doesn't keep the page checking for minutes.
      if (++looked > FRIENDS_KEPT.worn || Date.now() - start > FRIENDS_KEPT.adoptMs) break;
      if (typeof raw?.hash !== 'string' || !LOOK_HASH.test(raw.hash)) continue;
      const target = cleanTarget(raw.target);
      if (target && typeof raw.recipe === 'string') {
        // (Not what its hash names: it is nobody's building, and isn't handed on.)
        const right = (await modelHash(new TextEncoder().encode(raw.recipe))) === raw.hash;
        if (!right) this.brought.delete(raw.hash);
        else if (await this.take(raw.hash, raw.recipe, target)) n++;
        continue;
      }
      if (!target || typeof raw.glb !== 'string' || raw.glb.length > (CUSTOM.maxBytes * 4) / 3 + 8) continue;
      let bytes: Uint8Array;
      try {
        bytes = fromBase64(raw.glb);
      } catch {
        continue;
      }
      // The bytes must be the model the hash names.
      if ((await modelHash(bytes)) !== raw.hash) {
        this.brought.delete(raw.hash);
        continue;
      }
      const r = await this.add(bytes, cleanModelName(raw.name), target, false);
      if (r.ok) n++;
    }
    return n;
  }
}

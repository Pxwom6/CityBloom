/**
 * The sticker book (City Life, feature 5; docs/plans/city-life-parts.md). The book is the player's, not a
 * city's: it is one record in this browser (`citybloom.stickers`), and a sticker once won stays won
 * whatever becomes of the city it was won in. The stickers themselves and how each is won are
 * `src/data/stickers.ts`.
 *
 * What is here now: the record, what counts as won, and progress towards the rest. When to look, the
 * moment one is stuck in and what the looks change are feature 5's to write.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import {
  LOOKS,
  STICKERS,
  type LookDef,
  type LookKind,
  type PageCount,
  type StickerDef,
} from '../data/stickers';
import type { StickerFacts } from '../sim/systems/stickerFacts';
import type { LifePart } from './cityLife';

export interface StickerRecord {
  /** Won: the sticker's id → when (ms since 1970). */
  won: Record<string, number>;
  /** What the page has counted. */
  counts: Partial<Record<PageCount, number>>;
  /** The looks the player wears, by what they change. */
  looks: Partial<Record<LookKind, string>>;
}

const KEY = 'citybloom.stickers';
const COUNTS: readonly PageCount[] = ['photos', 'lessons'];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** A stored record, checked: stickers and looks there aren't any more are dropped. */
export function cleanStickers(raw: unknown): StickerRecord {
  const r = isObj(raw) ? raw : {};
  const out: StickerRecord = { won: {}, counts: {}, looks: {} };
  const won = isObj(r.won) ? r.won : {};
  for (const s of STICKERS) {
    const at = won[s.id];
    if (typeof at === 'number' && Number.isFinite(at) && at >= 0) out.won[s.id] = at;
  }
  const counts = isObj(r.counts) ? r.counts : {};
  for (const k of COUNTS) {
    const n = counts[k];
    if (Number.isInteger(n) && (n as number) > 0) out.counts[k] = Math.min(n as number, 1e9);
  }
  const looks = isObj(r.looks) ? r.looks : {};
  for (const l of LOOKS)
    if (looks[l.kind] === l.id && out.won[l.sticker] !== undefined) out.looks[l.kind] = l.id;
  return out;
}

/** What a sticker is counted from: the city's achievements and facts, and the page's own counts. */
export interface StickerWorld {
  achievements: Readonly<Record<string, number>>;
  facts: StickerFacts | null;
  counts: StickerRecord['counts'];
}

/** How far along a sticker is: what there is of what it takes. */
export function stickerProgress(s: StickerDef, w: StickerWorld): { have: number; goal: number } {
  const c = s.check;
  if (c.by === 'achievement') return { have: w.achievements[c.id] !== undefined ? 1 : 0, goal: 1 };
  const have = c.by === 'city' ? (w.facts?.[c.fact] ?? 0) : (w.counts[c.count] ?? 0);
  return { have: Math.min(have, c.goal), goal: c.goal };
}

/** Stickers earned now that the record hasn't got yet. */
export function newlyWon(record: StickerRecord, w: StickerWorld): StickerDef[] {
  return STICKERS.filter((s) => {
    if (record.won[s.id] !== undefined) return false;
    const p = stickerProgress(s, w);
    return p.have >= p.goal;
  });
}

/** What the test API's `getStickers` tells. */
export interface StickersReport {
  ready: boolean;
  open: boolean;
  record: StickerRecord;
  total: number;
}

/** The player's sticker book: `game.life.stickers`. */
export class StickerBook implements LifePart {
  record: StickerRecord = cleanStickers(null);

  constructor(private readonly game: Game) {
    this.begin();
  }

  /** The book as this browser has it now (another tab may have stuck one in). */
  begin(): void {
    try {
      this.record = cleanStickers(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    } catch {
      // No storage (private browsing, a test in Node), or a record that isn't JSON: an empty book.
    }
  }

  private write(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.record));
    } catch {
      // The book lasts as long as the page.
    }
  }

  /** Something the page counts happened (a photo saved, a lesson done). Nothing until the book is ready. */
  count(what: PageCount, n = 1): void {
    if (!lifeReady('stickers')) return;
    this.record.counts[what] = (this.record.counts[what] ?? 0) + n;
    this.write();
  }

  /** The look worn of a kind, or null for the game's own. */
  look(kind: LookKind): LookDef | null {
    const id = this.record.looks[kind];
    return (id && LOOKS.find((l) => l.id === id)) || null;
  }

  report(): StickersReport {
    return {
      ready: lifeReady('stickers'),
      open: this.game.panel === 'stickers',
      record: structuredClone(this.record),
      total: STICKERS.length,
    };
  }
}

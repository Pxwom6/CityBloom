/**
 * The sticker book (City Life, feature 5; docs/plans/city-life-parts.md). The book is the player's, not a
 * city's: it is one record in this browser (`citybloom.stickers`), and a sticker once won stays won
 * whatever becomes of the city it was won in. The stickers themselves and how each is won are
 * `src/data/stickers.ts`; the page is `src/ui/Stickers.tsx`.
 *
 * Three things win a sticker: the city's achievements (in every frame's stats), its figures (the
 * `stickers` query, asked every ten seconds at most and only while the city's clock moves), and what this
 * page counts for itself: events in the frames, photos, and once a second whatever the player is up to
 * (riding along with a car, a room with friends in it, a match that ended). Nothing is sent to the sim, a
 * room or a region.
 */
import { isSilly } from '../data/silly';
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import { seasonOf } from '../data/climate';
import {
  LOOKS,
  PAGE_COUNTS,
  PAGE_SETS,
  STICKER,
  STICKERS,
  type LookDef,
  type LookKind,
  type Looks,
  type PageCount,
  type PageSet,
  type StickerDef,
  type StickerPageId,
} from '../data/stickers';
import { wearLooks } from '../render/looks';
import type { FrameDiff } from '../sim/protocol';
import type { StickerFacts } from '../sim/systems/stickerFacts';
import { dateOf, hourOfDay } from '../sim/time';
import type { LifePart } from './cityLife';
import { STICKERS_KEY } from './looksWorn';
import { StreetWatch, streetSeen } from './streetStickers';

export interface StickerRecord {
  /** Won: the sticker's id → when (ms since 1970). */
  won: Record<string, number>;
  /** What the page has counted. */
  counts: Partial<Record<PageCount, number>>;
  /** The looks the player wears, by what they change. */
  looks: Looks;
  /** What the page has collected one of each of (`PAGE_SETS`). */
  seen?: Partial<Record<PageSet, string[]>>;
  /** The city each was won in, by name (it never leaves the browser). */
  places?: Record<string, string>;
  /** Won, and not looked at in the book yet. */
  fresh?: string[];
  /** Won, and not shown on screen yet (won in photo mode, say, or as the page closed). */
  untold?: string[];
}

/** The `stickers` query is asked no oftener than this (ms). */
const ASK_MS = 10_000;
/** What counts as a while: riding along, in a storm, and in a room together (s). */
const RIDE_S = 60;
const CHASE_S = 5;
const TOGETHER_S = 30;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** A record's own entry, and never what any object has. */
const own = (o: Record<string, unknown>, k: string): unknown => (Object.hasOwn(o, k) ? o[k] : undefined);

/** A stored record, checked: stickers and looks there aren't any more are dropped. */
export function cleanStickers(raw: unknown): StickerRecord {
  const r = isObj(raw) ? raw : {};
  const out: StickerRecord = { won: {}, counts: {}, looks: {} };
  const won = isObj(r.won) ? r.won : {};
  const places = isObj(r.places) ? r.places : {};
  for (const s of STICKERS) {
    const at = own(won, s.id);
    if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) continue;
    out.won[s.id] = at;
    const place = own(places, s.id);
    if (typeof place === 'string' && place) (out.places ??= {})[s.id] = place.slice(0, 60);
  }
  const counts = isObj(r.counts) ? r.counts : {};
  for (const k of PAGE_COUNTS) {
    const n = counts[k];
    if (Number.isInteger(n) && (n as number) > 0) out.counts[k] = Math.min(n as number, 1e9);
  }
  const seen = isObj(r.seen) ? r.seen : {};
  for (const k of Object.keys(PAGE_SETS) as PageSet[]) {
    const list = Array.isArray(seen[k]) ? (seen[k] as unknown[]) : [];
    const kept = PAGE_SETS[k].filter((x) => list.includes(x));
    if (kept.length) (out.seen ??= {})[k] = kept;
  }
  for (const k of ['fresh', 'untold'] as const) {
    const list = Array.isArray(r[k]) ? (r[k] as unknown[]) : [];
    const kept = STICKERS.map((s) => s.id).filter((id) => out.won[id] !== undefined && list.includes(id));
    if (kept.length) out[k] = kept;
  }
  const looks = isObj(r.looks) ? r.looks : {};
  for (const l of LOOKS)
    if (looks[l.kind] === l.id && out.won[l.sticker] !== undefined) out.looks[l.kind] = l.id;
  return out;
}

/** What a sticker is counted from: the city's achievements and facts, and the page's own counts. */
export interface StickerWorld {
  achievements: Readonly<Record<string, number>>;
  facts: Readonly<Partial<StickerFacts>> | null;
  counts: StickerRecord['counts'];
  seen?: StickerRecord['seen'];
}

/** How far along a sticker is: what there is of what it takes. */
export function stickerProgress(s: StickerDef, w: StickerWorld): { have: number; goal: number } {
  const c = s.check;
  if (c.by === 'achievement') return { have: w.achievements[c.id] !== undefined ? 1 : 0, goal: 1 };
  const have =
    c.by === 'city'
      ? (w.facts?.[c.fact] ?? 0)
      : c.count in PAGE_SETS
        ? (w.seen?.[c.count as PageSet]?.length ?? 0)
        : (w.counts[c.count as PageCount] ?? 0);
  return { have: Math.min(have, c.goal), goal: c.goal };
}

/**
 * How far along to say it is: as `stickerProgress`, but one of the old 14, which is won or not, by the
 * figure behind it where there is one. Null when there is no more to say than how it is won.
 */
export function stickerFigure(s: StickerDef, w: StickerWorld): { have: number; goal: number } | null {
  if (s.riddle) return null;
  if (s.towards)
    return { have: Math.min(w.facts?.[s.towards.fact] ?? 0, s.towards.goal), goal: s.towards.goal };
  const p = stickerProgress(s, w);
  return p.goal > 1 ? p : null;
}

/** That figure in words: `412 of 1,000`, `$20,300 of $500,000`, `1.2 of 2 km`, `40% of the way`. */
export function figureWords(s: StickerDef, f: { have: number; goal: number }): string {
  const n = (v: number) => Math.floor(v).toLocaleString('en-US');
  if (s.unit === 'money') return `$${n(f.have)} of $${n(f.goal)}`;
  if (s.unit === 'percent')
    return f.goal === 100 ? `${n(f.have)}% of the way` : `${n(f.have)}% of ${n(f.goal)}%`;
  if (s.unit === 'metres') {
    const km = (v: number) => (Math.floor(v / 100) / 10).toLocaleString('en-US');
    return `${km(f.have)} of ${km(f.goal)} km`;
  }
  return `${n(f.have)} of ${n(f.goal)}`;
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
  facts: StickerFacts | null;
  /** Met before the player got to this city, so not won in it. */
  given: string[];
  /** What the town on this page wears, and whose paint that is when it is a friend's. */
  town: { looks: Looks; whose: string | null };
}

/** The player's sticker book: `game.life.stickers`. */
export class StickerBook implements LifePart {
  record: StickerRecord = cleanStickers(null);
  /** The city's figures as last told, for how far along each is. */
  facts: StickerFacts | null = null;
  /** The page the book is open at: kept while it is shut. */
  page: StickerPageId = 'building';
  /** The city on this page is the player's to win stickers in, since when (`begin`). */
  private opened = false;
  /**
   * What a city somebody else built already had when the player got to it (a scenario's, a friend's):
   * those are won somewhere else. Null until its first figures come.
   */
  private given: Set<string> | null = null;
  private asking = false;
  private askedAt = -Infinity;
  private askedTick = -1;
  private weather = '';
  private ridden = 0;
  private chased = 0;
  private together = 0;
  private matchOn = false;
  private posted = false;

  constructor(private readonly game: Game) {
    this.load();
    if (!lifeReady('stickers') || typeof window === 'undefined') return;
    this.dress();
    setInterval(() => this.watch(), 1000);
  }

  /** The book as this browser has it now (another tab may have stuck one in). */
  private load(): void {
    try {
      this.record = cleanStickers(JSON.parse(localStorage.getItem(STICKERS_KEY) ?? 'null'));
    } catch {
      // No storage (private browsing, a test in Node), or a record that isn't JSON: an empty book.
    }
  }

  /** Keep it, with whatever another tab has stuck in meanwhile. */
  private write(): void {
    try {
      const there = cleanStickers(JSON.parse(localStorage.getItem(STICKERS_KEY) ?? 'null'));
      const mine = this.record;
      for (const [id, at] of Object.entries(there.won))
        if (mine.won[id] === undefined || at < mine.won[id]) {
          mine.won[id] = at;
          if (there.places?.[id]) (mine.places ??= {})[id] = there.places[id];
        }
      for (const k of PAGE_COUNTS) {
        const most = Math.max(mine.counts[k] ?? 0, there.counts[k] ?? 0);
        if (most) mine.counts[k] = most;
      }
      for (const k of Object.keys(PAGE_SETS) as PageSet[]) {
        const both = PAGE_SETS[k].filter((x) => mine.seen?.[k]?.includes(x) || there.seen?.[k]?.includes(x));
        if (both.length) (mine.seen ??= {})[k] = both;
      }
      localStorage.setItem(STICKERS_KEY, JSON.stringify(mine));
    } catch {
      // The book lasts as long as the page.
    }
  }

  /** The player's city has opened: what it has earned already goes in the book, all at once. */
  begin(): void {
    this.load();
    this.dress();
    this.opened = true;
    this.facts = null;
    this.given = this.someoneElses() ? null : new Set();
    this.ask();
  }

  /** Built by somebody else before the player got here: a scenario's town, or a friend's room. */
  private someoneElses(): boolean {
    return !!this.game.world.stats.scenario || (!!this.game.net && !this.game.net.session.isHost);
  }

  /** The sandbox wins no stickers, as it earns no achievements. */
  get playing(): boolean {
    return lifeReady('stickers') && !this.game.world.options.sandbox;
  }

  // ------------------------------------------------------------------ what wins them

  frame(diff: FrameDiff): void {
    if (!this.playing) return;
    let earned = false;
    for (const e of diff.events ?? []) {
      if (e.kind === 'achievement') earned = true;
      else if (e.kind === 'fireOut') this.count('fires');
      else if (e.kind === 'disasterOver') {
        const kind = String(e.info?.kind);
        // (A silly one is no part of the full set, and what it does is no scratch.)
        if (isSilly(kind)) this.count(kind === 'duck' ? 'ducks' : 'saucers');
        else {
          this.collect('disastersSeen', kind);
          if (Number(e.info?.damaged) > 0 && !Number(e.info?.destroyed)) this.count('scratches');
        }
      }
    }
    const kind = diff.stats.weather.kind;
    if (kind !== this.weather) {
      this.weather = kind;
      this.collect('weatherSeen', kind);
    }
    if (earned) this.check();
    if (diff.tick !== this.askedTick && performance.now() - this.askedAt >= ASK_MS) this.ask();
  }

  /** The book has been opened: its figures as they are now, if they are older than ten seconds. */
  refresh(): void {
    if (this.playing && this.opened && performance.now() - this.askedAt >= ASK_MS) this.ask();
  }

  private ask(): void {
    if (this.asking || !this.playing) return;
    this.asking = true;
    this.askedAt = performance.now();
    this.askedTick = this.game.world.stats.tick;
    void this.game.client
      .query<StickerFacts>({ type: 'stickers' })
      .then((facts) => {
        this.facts = facts;
        this.given ??= new Set(newlyWon({ won: {}, counts: {}, looks: {} }, this.city()).map((s) => s.id));
        this.check();
      })
      // (The worker has gone, or knows no such question: the book waits.)
      .catch(() => undefined)
      .finally(() => (this.asking = false));
  }

  /** The city's side of what wins a sticker. */
  private city(): StickerWorld {
    return { achievements: this.game.world.stats.achievements, facts: this.facts, counts: {} };
  }

  world(): StickerWorld {
    return {
      achievements: this.opened ? this.game.world.stats.achievements : {},
      facts: this.facts,
      counts: this.record.counts,
      seen: this.record.seen,
    };
  }

  /** Something the page counts happened (a photo saved, a video made). Nothing until the book is ready. */
  count(what: PageCount, n = 1): void {
    if (!this.playing) return;
    this.record.counts[what] = (this.record.counts[what] ?? 0) + n;
    if (what === 'photos') this.photo();
    this.write();
    this.check();
  }

  /** The most there has been of something at once (residents followed). */
  private most(what: PageCount, n: number): void {
    if (!this.playing || n <= (this.record.counts[what] ?? 0)) return;
    this.record.counts[what] = n;
    this.write();
    this.check();
  }

  /** One of a set was seen. */
  private collect(set: PageSet, which: string): void {
    if (!this.playing || !PAGE_SETS[set].includes(which) || this.record.seen?.[set]?.includes(which)) return;
    const seen = (this.record.seen ??= {});
    seen[set] = PAGE_SETS[set].filter((x) => x === which || seen[set]?.includes(x));
    this.write();
    this.check();
  }

  /** What the photo just saved is of: its season, its weather and its hour, as the player set them. */
  private photo(): void {
    const { photo, world } = this.game;
    if (!photo) return;
    this.collect('photoSeasons', photo.season ?? seasonOf(dateOf(world.stats.tick).month));
    if ((photo.weather ?? world.stats.weather.kind) === 'storm') this.count('stormPhotos');
    const hour = photo.hour ?? hourOfDay(world.displayTick);
    if (hour >= 2 && hour < 4) this.count('nightPhotos');
  }

  /** Once a second, whatever is on the page: things nobody announces. */
  private watch(): void {
    const g = this.game;
    if (!this.playing) return;
    // A quick match played to its end (a match's city is nobody's to keep, so `begin` never runs in one).
    const phase = g.match.phase;
    if (phase === 'over' && this.matchOn) this.count('matches');
    this.matchOn = phase === 'playing' || phase === 'final';
    if (g.mode !== 'play' || g.readOnly) return;
    this.most('lessons', g.settings.lessonsDone.length);
    if (!this.opened) return;
    this.ride();
    this.street();
    const here = g.net?.session.players.filter((p) => p.online && !p.joining).length ?? 0;
    this.together = here >= 2 ? this.together + 1 : 0;
    if (this.together >= TOGETHER_S) {
      this.most('pairs', 1);
      if (here >= 4) this.most('fullTables', 1);
    }
    const reply = g.challengePost.reply;
    if (reply?.ok && !this.posted) this.count('challenges');
    this.posted = !!reply?.ok;
    if (lifeReady('people')) this.most('followed', g.life.people.followed.length);
    const { map, scenario } = g.world.stats;
    if (map && !map.editor && !scenario) this.most('ownMaps', 1);
    if (!this.record.counts.ownBuildings)
      for (const c of g.world.civics.values())
        if (c.look && g.buildings.get(c.look)?.mine) {
          this.most('ownBuildings', 1);
          break;
        }
  }

  /** Down in the street, and behind its doors. */
  private readonly feet = new StreetWatch();
  private street(): void {
    const e = this.feet.see(streetSeen(this.game), 1);
    if (!e) return;
    for (const [what, n] of Object.entries(e.counts)) this.count(what as PageCount, n);
    if (e.job) this.collect('jobsDone', e.job);
  }

  /** Riding along with a car in photo mode, while the city moves. */
  private ride(): void {
    const { photo, world } = this.game;
    if (!photo) this.ridden = 0;
    if (photo?.follow?.kind !== 'car' || !photo.running) {
      this.chased = 0;
      return;
    }
    if (++this.ridden === RIDE_S) this.count('rides');
    const now = world.displayTick;
    const storm = world.disasters.active.some((d) => d.kind === 'tornado' && now >= d.start && now <= d.end);
    this.chased = storm ? this.chased + 1 : 0;
    if (this.chased === CHASE_S) this.count('chases');
  }

  // ------------------------------------------------------------------ winning one

  /** Stick in whatever has been won since last time. */
  private check(): void {
    if (!this.playing || (this.opened && !this.given)) return;
    const w = this.world();
    this.award(newlyWon(this.record, w).filter((s) => s.check.by === 'page' || !this.given?.has(s.id)));
  }

  private award(list: StickerDef[]): void {
    if (!list.length) return;
    const r = this.record;
    const at = Date.now();
    const place = this.opened ? this.game.world.stats.cityName : '';
    for (const s of list) {
      r.won[s.id] = at;
      if (place) (r.places ??= {})[s.id] = place;
      (r.fresh ??= []).push(s.id);
      (r.untold ??= []).push(s.id);
      // (The old ones are in the notices already, as achievements.)
      if (s.check.by !== 'achievement' && list.length < 4)
        this.game.notice(`sticker:${s.id}`, `New sticker: ${s.name}.`, 'ok', undefined, false);
    }
    this.write();
    this.game.notify();
  }

  /** Would this one be new in the book, earned now? (Then its sticker says so, and nothing else need.) */
  willStick(id: string): boolean {
    return this.playing && !!this.given && !this.given.has(id) && this.record.won[id] === undefined;
  }

  /** Those not shown on screen yet, for the moment they are stuck in: shown once. */
  tell(): StickerDef[] {
    const list = (this.record.untold ?? []).map((id) => STICKER.get(id)).filter((s): s is StickerDef => !!s);
    if (!list.length) return [];
    delete this.record.untold;
    this.write();
    return list;
  }

  isFresh(id: string): boolean {
    return !!this.record.fresh?.includes(id);
  }

  /** The player has looked at these in the book. */
  looked(ids: readonly string[]): void {
    const left = (this.record.fresh ?? []).filter((id) => !ids.includes(id));
    if (left.length === (this.record.fresh?.length ?? 0)) return;
    if (left.length) this.record.fresh = left;
    else delete this.record.fresh;
    this.write();
    this.game.notify();
  }

  /** Those won between two moments (ms), oldest first: for the paper. */
  wonBetween(from: number, to: number): StickerDef[] {
    const at = (s: StickerDef) => this.record.won[s.id] ?? -1;
    return STICKERS.filter((s) => at(s) >= from && at(s) < to).sort((a, b) => at(a) - at(b));
  }

  // ------------------------------------------------------------------ looks

  /** The look worn of a kind, or null for the game's own. */
  look(kind: LookKind): LookDef | null {
    const id = this.record.looks[kind];
    return (id && LOOKS.find((l) => l.id === id)) || null;
  }

  /** Wear a look a sticker unlocked, or the game's own (null). */
  wear(kind: LookKind, id: string | null): void {
    const l = LOOKS.find((x) => x.id === id && x.kind === kind);
    if (id && (!l || this.record.won[l.sticker] === undefined)) return;
    if (l) this.record.looks[kind] = l.id;
    else delete this.record.looks[kind];
    this.write();
    this.dress();
    this.game.shareLooks();
    this.game.notify();
  }

  /** A friend's town on this page (their room, a visit): whose it is, and what it wears. */
  theirs: { name: string; looks: Looks } | null = null;

  /** The town on this page is a friend's, in the friend's paint; null: the player's own again. */
  dressAs(theirs: StickerBook['theirs']): void {
    if (JSON.stringify(theirs) === JSON.stringify(this.theirs)) return;
    this.theirs = theirs;
    if (lifeReady('stickers')) this.dress();
    this.game.notify();
  }

  private dress(): void {
    wearLooks(this.theirs?.looks ?? this.record.looks);
  }

  report(): StickersReport {
    return {
      ready: lifeReady('stickers'),
      open: this.game.panel === 'stickers',
      record: structuredClone(this.record),
      total: STICKERS.length,
      facts: this.facts,
      given: [...(this.given ?? [])],
      town: { looks: { ...(this.theirs?.looks ?? this.record.looks) }, whose: this.theirs?.name ?? null },
    };
  }
}

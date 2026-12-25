/**
 * The town newspaper (City Life, feature 2; docs/plans/city-life-parts.md): at each month's close the page
 * ranks what happened (`paperNews.ts`) and writes an issue from the templates in `src/data/paperStories.ts`,
 * with a picture of the place, the weather, letters from residents and small ads. The last `PAPER.issues`
 * of each city stay on this device (`paperStore.ts`), under the city's own name for itself (`PageCity.id`):
 * only the month in hand is in the save (`keptLog.ts`), and nothing of the paper is sent to anyone.
 *
 * The writing itself (`paperDesk.ts`) and all its words come after the city is open (`WORDS`). A month that
 * closes before they are here waits for them with its log, and its issue is written when they come.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import type { WeatherKind } from '../data/climate';
import { FESTIVAL, rocketsLast } from '../data/festivals';
import { MASTHEADS, PAPER, type StoryKind } from '../data/paper';
import type { SaveMeta } from '../sim/save';
import type { CityStats, FrameDiff } from '../sim/protocol';
import { dateOf } from '../sim/time';
import type { LifeMeta, LifePart } from './cityLife';
import { keepLog, takeUpLog } from './keptLog';
import { MonthLog, knownOf, type Known, type Place } from './monthLog';
import type { MonthNews } from './paperNews';
import { WORDS } from './paperType';
import { capital } from './paperWords';
import { diaryText } from './people';
import { PaperStore, cleanIssue } from './paperStore';
import { photograph } from './paperPicture';
import { PaperRoom } from './paperRoom';

export type { NewsItem } from './monthLog';

export interface Story {
  kind: StoryKind;
  /** The template it was written from. */
  template: string;
  headline: string;
  body: string;
  at?: Place;
}

export interface Letter {
  /** Its place in `LETTERS`, so it isn't printed again soon. */
  key: number;
  text: string;
  /** "Meera Novak, Mill Lane". */
  from: string;
}

/** The weather box. */
export interface WeatherBox {
  kind: WeatherKind;
  high: number;
  low: number;
  words: string;
  next: string;
}

export interface Issue {
  /** 1 for the city's first. */
  no: number;
  /** The month it reports (months since the city was founded), and the tick it came out. */
  month: number;
  tick: number;
  name: string;
  style: 'newsletter' | 'broadsheet';
  /** The city's name and size as it came out. */
  town: string;
  population: number;
  lead: Story;
  stories: Story[];
  /** How heavy its lead was (`PAPER.notice`), and whether nothing funny goes with it. */
  weight: number;
  solemn?: boolean;
  /** What a resident said of the lead. */
  quote?: string;
  weather?: WeatherBox;
  letters: Letter[];
  ads: string[];
  correction?: string;
  /** The month in numbers. */
  figures: { label: string; value: string }[];
  /** Under the picture. */
  caption?: string;
}

/** An issue with its picture, as the page keeps it (`url` while it is on this page). */
export interface PrintedIssue extends Issue {
  picture?: Blob;
  /** The player has opened it. */
  opened?: true;
  /** In a shared city: everybody in the room had this one (`paperRoom.ts`). */
  shared?: true;
}

/** A whole number from a few others, the same every time (which words, which resident). */
export function pick(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}
export const seedOf = (text: string): number =>
  pick(...Array.from(text, (c) => c.charCodeAt(0)), text.length);

/** The paper's name in a town of this size, and how its page is set. */
export function masthead(town: string, population: number): { name: string; style: Issue['style'] } {
  const m = [...MASTHEADS].reverse().find((x) => population >= x.population) ?? MASTHEADS[0]!;
  // ("The The Rocks Courier" is one The too many.)
  return { name: m.name.replace('{town}', () => capital(town.replace(/^the\s+/i, ''))), style: m.style };
}

/** The page's furniture: what stands under the masthead, by the page's style. */
export const paperStyle = (style: Issue['style']): (typeof MASTHEADS)[number] =>
  MASTHEADS.find((m) => m.style === style) ?? MASTHEADS[0]!;

/** A festival or a final to take the picture of. */
interface Party {
  key: string;
  civic: number;
  span: number;
  /** Rockets are going up over it. */
  sky: boolean;
}

/**
 * The one on now, at its best: a festival in its second half (the rockets go up over the last hours of one that
 * has any, and the lamps are lit), a final once it has been under way for a while. Null for the rest of the time.
 */
export function partyNow(stats: CityStats, tick: number): Party | null {
  const f = stats.festivals;
  const { now, match } = f ?? {};
  if (now) {
    const { looks } = FESTIVAL.get(now.id)!;
    const sky = looks.includes('fireworks');
    const big = now.size === 'big';
    // (From the middle of the rockets: a town hurrying along has only a few seconds of them.)
    const from = sky ? now.until - rocketsLast(now.id, big) * 0.6 : (now.from + now.until) / 2;
    if (tick >= from && tick < now.until - 15)
      return { key: `${now.id}:${now.from}`, civic: now.civic, span: big ? 100 : 78, sky };
  }
  if (match?.final && tick >= match.kickOff + 20 && tick < match.until)
    return { key: `final:${match.kickOff}`, civic: match.civic, span: 165, sky: false };
  return null;
}

const samePlace = (a: Place, b?: Place): boolean => !!b && Math.hypot(a.x - b.x, a.z - b.z) < 1;

/** What the test API's `getPaper` tells. */
export interface PaperReport {
  ready: boolean;
  open: boolean;
  issues: Omit<PrintedIssue, 'picture'>[];
  /** Whether each issue has its picture, newest first, and its size (bytes). */
  pictures: number[];
  /** The issue whose notice is on screen, and whether one waits unread. */
  notice: number | null;
  unread: boolean;
  /** An issue is being written now. */
  writing: boolean;
  /** This month's festival or final has had its picture taken, for the page that will tell of it. */
  snapped: boolean;
  /** The last issue's cost on the main thread (ms), beside its picture's; and what went wrong, if anything. */
  ms: number;
  pictureMs: number;
  error: string | null;
}

/** The newspaper of the city on this page: `game.life.paper`. */
export class Paper implements LifePart {
  /** The issues kept, newest first. */
  issues: PrintedIssue[] = [];
  /** The issue open on the newsstand (its number; null: the latest). */
  reading: number | null = null;
  /** The issue whose small notice is up, or waits for a card in its place to go. */
  notice: number | null = null;
  /** An issue nobody has opened yet. */
  unread = false;
  readonly store: PaperStore;

  /** An issue waits for the paper's words, which didn't download (a first visit whose connection dropped). */
  get held(): boolean {
    return this.writing && WORDS.failed;
  }

  /** Issues are kept on the device (not a lesson's: its town is only practice). */
  private keeps = true;
  /** Issues out before the page's first: a lesson's town has had a paper all along, one a month. */
  private firstNo = 0;
  /** The month's festival or final, taken while it was on: by the month's close there's nobody there. */
  private snap: { key: string; at: Place; blob: Blob } | null = null;
  private snapping = '';
  private city = '';
  private log: MonthLog | null = null;
  /** Last month's, while the others' issue of it may still come. */
  private lastLog: MonthLog | null = null;
  private known: Known | null = null;
  /** One paper for everybody in a shared city. */
  private readonly room: PaperRoom;
  /** Which opening of a city this is (a slow issue doesn't come out after another city has opened). */
  private turn = 0;
  private writing = false;
  private press: Promise<void> = Promise.resolve();
  private ms = 0;
  private pictureMs = 0;
  private error: string | null = null;

  constructor(private readonly game: Game) {
    this.store = new PaperStore();
    this.room = new PaperRoom(game, this);
  }

  get logs(): MonthLog[] {
    return [this.log, this.lastLog].filter((l): l is MonthLog => !!l);
  }

  /** Back issues from another page's stand go on this one's. */
  shelve(issue: PrintedIssue): void {
    this.issues = [...this.issues, issue].sort((a, b) => b.month - a.month).slice(0, PAPER.issues);
    if (this.keeps && this.issues.includes(issue))
      void this.store.put(this.city, issue).catch((e: unknown) => this.failed(e));
    this.unread ||= this.game.panel !== 'paper' && this.issues[0] === issue;
    this.game.notify();
  }

  /** Another page in the room sends an issue, or asks for those since a month (`RoomSession`). */
  posted(from: number, data: string): void {
    if (this.log) this.room.take(from, data);
  }
  wanted(by: number, since: number): void {
    if (this.log) this.room.answer(by, since);
  }

  /** The player's city has opened: its papers so far, but for any from a later time than it is now. */
  begin(meta: SaveMeta | null = null, practice = false): void {
    const { world, city } = this.game;
    this.turn++;
    this.keeps = !practice;
    this.firstNo = practice ? dateOf(world.stats.tick).totalMonths : 0;
    this.snap = null;
    this.snapping = '';
    this.issues = [];
    this.reading = null;
    this.dismiss();
    this.unread = false;
    this.city = city.id;
    this.known = knownOf(world);
    this.log = new MonthLog(world.stats, this.known);
    // (Opened again part way through a month: what happened before is news of it still.)
    takeUpLog(this.log, meta?.life?.paper);
    this.lastLog = null;
    const turn = this.turn;
    if (practice) return;
    void this.store
      .issues(this.city)
      .then((all) => {
        if (turn !== this.turn) return;
        const now = this.game.world.stats.tick;
        const kept = all.map(cleanIssue).filter((i): i is PrintedIssue => !!i && i.tick <= now);
        // (One may have come out while the store was opening.)
        this.issues = [...this.issues, ...kept.filter((k) => !this.issues.some((i) => i.month === k.month))]
          .sort((a, b) => b.month - a.month)
          .slice(0, PAPER.issues);
        this.game.notify();
      })
      .catch((e: unknown) => this.failed(e))
      .then(() => {
        if (turn === this.turn) this.room.ask();
      });
  }

  /** What goes in the save beside the city: the month in hand. (The issues are kept on the device.) */
  save(meta: LifeMeta): void {
    if (!this.log || !this.keeps) return;
    const month = dateOf(this.game.world.stats.tick).totalMonths;
    meta.life = { ...meta.life, paper: keepLog(this.log, month) };
  }

  frame(diff: FrameDiff): void {
    this.log?.frame(diff, this.game.world);
    const party = partyNow(diff.stats, diff.tick);
    if (party && party.key !== this.snapping) void this.snapParty(party);
  }

  /** A festival in full swing, or a final being played: its picture, for the page that tells of it. */
  private async snapParty(p: Party): Promise<void> {
    this.snapping = p.key;
    const { game, turn } = this;
    const at = game.world.civics.get(p.civic);
    const shot = at && (await photograph(game, at, { span: p.span, now: true, sky: p.sky }, p.civic));
    if (turn !== this.turn) return;
    // (No good moment for it yet, the map in hand or the clock stopped: the next frame sends for it again.)
    if (!shot) this.snapping = '';
    if (!shot) return;
    // (It waited for the player to let go of the map, and everybody went home.)
    if (partyNow(game.world.stats, game.world.stats.tick)?.key !== p.key) return;
    this.snap = { key: p.key, at: { x: at.x, z: at.z }, blob: shot.blob };
  }

  month(k: number): void {
    const { log, known } = this;
    if (!log || !known) return;
    const { world } = this.game;
    // The new month's own page, from this frame on. (It counts the buildings there are now; the closed month's
    // news wants those there were when that one began, or a town's first clinic would be told as its second.)
    const then: Known = { ...known };
    const next = new MonthLog(world.stats, known);
    this.log = next;
    this.lastLog = log;
    this.room.closed(k);
    // (One at a time: a picture may still be waiting for its moment as a fast month ends.)
    this.press = this.press.then(async () => {
      next.taxes = await this.write(k, log, then);
    });
  }

  private async write(month: number, log: MonthLog, known: Known): Promise<number[] | null> {
    const { game } = this;
    const turn = this.turn;
    this.writing = true;
    const { composeIssue } = WORDS.here ?? (await WORDS.load());
    if (turn !== this.turn) {
      this.writing = false;
      return null;
    }
    // A friend's city played on alone is another city now: its papers come along.
    if (game.city.id !== this.city && this.keeps) {
      this.city = game.city.id;
      for (const i of this.issues) void this.store.put(this.city, i).catch(() => undefined);
    }
    const tick = game.world.stats.tick;
    const before = this.issues.filter((i) => i.month < month);
    try {
      const theirs = await this.room.issue(month);
      if (turn !== this.turn) return null;
      if (theirs) {
        await this.release({ ...theirs.issue, shared: true }, theirs, turn);
        return null;
      }
      let ms = 0;
      const made = await composeIssue(
        {
          world: game.world,
          names: game.names,
          ask: (q) => game.client.query(q),
          seed: seedOf(this.city),
          spent: (t) => (ms += t),
        },
        log,
        known,
        {
          month,
          tick,
          no: (before[0]?.no ?? this.firstNo) + 1,
          before,
          people: this.followedNews(month),
          stickers: this.keeps ? game.life.stickers.wonBetween(log.since, Date.now()) : [],
        },
      );
      this.ms = ms;
      if (!made || turn !== this.turn) return made?.taxes ?? null;
      const issue: PrintedIssue = made.issue;
      const { span, night } = made.lead;
      if (this.room.send(issue, { span, night })) issue.shared = true;
      await this.release(issue, made.lead, turn);
      return made.taxes;
    } catch (e) {
      this.failed(e);
      return null;
    } finally {
      if (turn === this.turn) this.writing = false;
      game.notify();
    }
  }

  /** An issue is written, here or on a friend's page: its picture taken, and out it goes. */
  private async release(
    issue: PrintedIssue,
    lead: { span?: number; night?: number },
    turn: number,
  ): Promise<void> {
    const { snap } = this;
    this.snap = null;
    if (snap && ['festival', 'match'].includes(issue.lead.kind) && samePlace(snap.at, issue.lead.at))
      issue.picture = snap.blob;
    else if (issue.lead.at) {
      const shot = await photograph(this.game, issue.lead.at, lead, pick(seedOf(this.city), issue.month));
      if (shot) {
        issue.picture = shot.blob;
        this.pictureMs = shot.ms;
      }
    }
    if (turn === this.turn) this.publish(issue);
  }

  /** What happened this month to the residents the player follows, from their diaries. */
  private followedNews(month: number): MonthNews['people'] {
    if (!lifeReady('people')) return [];
    const { people } = this.game.life;
    return people.followed.flatMap((f) => {
      // (The new month's first entries, a birthday say, are there already: they are for the next issue.)
      const e = f.diary.filter((x) => dateOf(x.tick).totalMonths === month && x.kind !== 'met').at(-1);
      const line = e && diaryText(e);
      if (!line) return [];
      const p = people.person(f.id);
      const b = this.game.world.buildings.get(f.id.home);
      return [
        { name: `${p.first} ${p.family}`, line, gone: !!f.gone, ...(b ? { at: { x: b.x, z: b.z } } : {}) },
      ];
    });
  }

  private publish(issue: PrintedIssue): void {
    // (Played again from an earlier save, this month's paper, and any after it, are of a time that never was.)
    this.issues = [issue, ...this.issues.filter((i) => i.month < issue.month)];
    const old = this.issues.slice(PAPER.issues);
    this.issues = this.issues.slice(0, PAPER.issues);
    this.unread = this.game.panel !== 'paper' || this.reading !== null;
    // (Last month's notice, if it is still up, is of last month's paper.)
    this.dismiss();
    if (this.keeps)
      void this.store
        .publish(
          this.city,
          issue.town,
          issue,
          old.map((i) => i.month),
        )
        .catch((e: unknown) => this.failed(e));
    if (this.game.panel === 'paper') return;
    if (issue.no === 1 || issue.weight >= PAPER.notice) this.notice = issue.no;
  }

  /** Take the small notice away (`PaperNotice` does so itself once it has been up for a while). */
  dismiss(): void {
    if (this.notice === null) return;
    this.notice = null;
    this.game.notify();
  }

  /** Open the newsstand at an issue (null: the latest). */
  open(no: number | null = null): void {
    this.reading = no === null || this.issues[0]?.no === no ? null : no;
    if (this.game.panel !== 'paper') this.game.openPanel('paper');
    this.seen();
    this.game.notify();
  }

  /** The issue on show has been looked at: the first time each is counts towards a sticker. */
  seen(): void {
    const on = this.shown()?.issue;
    if (on && !on.opened) {
      on.opened = true;
      if (this.keeps) {
        this.game.life.stickers.count('papers');
        void this.store.put(this.city, on).catch((e: unknown) => this.failed(e));
      }
    }
    if (this.reading !== null) return;
    this.unread = false;
    this.dismiss();
  }

  /** The issue on show, and its place in `issues` (0 the latest); null with none. */
  shown(): { issue: PrintedIssue; at: number } | null {
    const at = Math.max(
      0,
      this.issues.findIndex((i) => i.no === this.reading),
    );
    const issue = this.issues[at];
    return issue ? { issue, at } : null;
  }

  private failed(e: unknown): void {
    this.error = e instanceof Error ? e.message : String(e);
  }

  report(): PaperReport {
    return {
      ready: lifeReady('paper'),
      open: this.game.panel === 'paper',
      issues: this.issues.map(({ picture: _picture, ...issue }) => structuredClone(issue)),
      pictures: this.issues.map((i) => i.picture?.size ?? 0),
      notice: this.notice,
      unread: this.unread,
      writing: this.writing,
      snapped: !!this.snap,
      ms: this.ms,
      pictureMs: this.pictureMs,
      error: this.error,
    };
  }
}

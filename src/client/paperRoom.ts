/**
 * One paper for everybody in a shared city (City Life with friends). Each page used to print its own: the news was
 * the same, but not the issue's number, nor whose residents and stickers were in it, nor, for somebody who came in
 * the middle of the month, most of what had happened. Now one page prints, the one that keeps the room's time, and
 * sends the others the issue as it comes out; a page that has just come in asks for the last few. Each page takes its
 * own picture. Only text goes, a few thousand characters a month; the room keeps none of it, and the page that
 * gets it lets through only what the game itself could have printed (`paperCheck.ts`). When none comes (the
 * printer's page is asleep, or has just left), a page prints its own, as before.
 */
import type { Game } from '../game';
import { MAP_SIZE } from '../data/world';
import { dateOf } from '../sim/time';
import { MAX_PAPER } from '../../relay/protocol';
import type { Issue, PrintedIssue } from './paper';
import type { PaperCheck } from './paperCheck';
import type { MonthLog } from './monthLog';
import { WORDS } from './paperType';

/** How long a page waits for the printer's issue once its own month has closed (ms). */
const WAIT_MS = 12_000;
/** The most back issues sent to a page that has just come in. */
export const BACK_ISSUES = 6;

/** An issue on its way: how much ground its picture takes in, and the hour, when that is at night, go with it. */
export interface Posted {
  issue: Issue;
  span?: number;
  night?: number;
}

/** What is sent of an issue: not its picture, nor what this page's player has done with it. */
export function post(issue: PrintedIssue, more: { span?: number; night?: number } = {}): string | null {
  const { picture: _p, opened: _o, shared: _s, ...text } = issue;
  const data = JSON.stringify({
    issue: text,
    ...(more.span !== undefined ? { span: Math.round(more.span) } : {}),
    ...(more.night !== undefined ? { night: more.night } : {}),
  } satisfies Posted);
  return data.length <= MAX_PAPER ? data : null;
}

/** An issue as it came, read and checked; null for anything the game would not have printed. */
export function unpost(data: string, check: PaperCheck): Posted | null {
  let raw: Record<string, unknown> | null;
  try {
    raw = JSON.parse(data) as Record<string, unknown> | null;
  } catch {
    return null;
  }
  const issue = raw && typeof raw === 'object' ? check.issue(raw.issue) : null;
  if (!raw || !issue) return null;
  const at = issue.lead.at;
  if (at && !(at.x >= 0 && at.x <= MAP_SIZE && at.z >= 0 && at.z <= MAP_SIZE)) return null;
  const within = (v: unknown, lo: number, hi: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : undefined;
  const span = within(raw.span, 40, 500);
  const night = within(raw.night, 0, 23);
  return { issue, ...(span !== undefined ? { span } : {}), ...(night !== undefined ? { night } : {}) };
}

/** What the paper lets the room's side do. */
export interface Stand {
  /** This month's log and last month's, for the words of their events. */
  readonly logs: readonly MonthLog[];
  readonly issues: readonly PrintedIssue[];
  /** Put a back issue on the stand. */
  shelve(issue: PrintedIssue): void;
}

export class PaperRoom {
  /** Months closed here whose issue isn't on the stand yet. */
  private due = new Set<number>();
  /** Issues that came before this page was ready for them. */
  private early = new Map<number, Posted>();
  private waiting: { month: number; take(p: Posted): void } | null = null;
  /** Whom this page asked for back issues. */
  private asked = 0;

  constructor(
    private readonly game: Game,
    private readonly stand: Stand,
  ) {}

  private get session() {
    const s = this.game.net?.session;
    return s && s.state !== 'closed' ? s : null;
  }

  /** Is this the page that prints? (Alone, or in a city of one's own, it always is.) */
  get printsHere(): boolean {
    const s = this.session;
    return !s?.room?.pacer || s.isPacer;
  }

  /** Are there others here who read it? */
  get readers(): boolean {
    const s = this.session;
    return !!s?.players.some((p) => p.id !== s.you && p.online);
  }

  /** A month has closed on this page: an issue for it is no back issue, however late. */
  closed(month: number): void {
    this.due.add(month);
  }

  /** The printer's issue for a month that has closed, for a page that doesn't print; null: print one here. */
  async issue(month: number): Promise<Posted | null> {
    this.due.delete(month);
    const here = this.early.get(month);
    for (const k of [...this.early.keys()]) if (k <= month) this.early.delete(k);
    if (this.printsHere) return null;
    if (here) return here;
    return new Promise((resolve) => {
      const over = (p: Posted | null) => {
        clearTimeout(timer);
        this.waiting = null;
        resolve(p);
      };
      const timer = setTimeout(() => over(null), WAIT_MS);
      this.waiting = { month, take: over };
    });
  }

  /** An issue printed here is out: the others are sent it. True if there was anybody to send it to. */
  send(issue: PrintedIssue, more: { span?: number; night?: number }): boolean {
    const data = this.printsHere && this.readers ? post(issue, more) : null;
    if (data === null) return false;
    this.session?.sendPaper(data);
    return true;
  }

  /** This page has come into the room: ask for the issues it hasn't got. */
  ask(): void {
    const s = this.session;
    if (!s) return;
    const others = s.players.filter((p) => p.id !== s.you && p.online && !p.joining);
    const from = others.find((p) => p.id === s.room?.pacer) ?? others.find((p) => p.host) ?? others[0];
    if (!from) return;
    this.asked = from.id;
    s.askPaper(from.id, this.stand.issues[0]?.month ?? -1);
  }

  /** Somebody who has just come in asks for the issues since a month: the last few, the oldest first. */
  answer(to: number, since: number): void {
    const s = this.session;
    const list = this.stand.issues.filter((i) => i.month > since).slice(0, BACK_ISSUES);
    for (const i of [...list].reverse()) {
      const data = post(i);
      if (data) s?.sendPaper(data, to);
    }
  }

  /** An issue from another page. */
  take(from: number, data: string): void {
    const s = this.session;
    if (!s || (from !== s.room?.pacer && from !== this.asked)) return;
    // (What it is checked against comes after the city is open: an issue that is here first waits for it.)
    const paper = WORDS.here;
    if (!paper) return void WORDS.load().then(() => this.take(from, data));
    const { world, names } = this.game;
    const p = unpost(data, new paper.PaperCheck(paper.cityWords(world, names, this.stand.logs)));
    if (!p) return;
    const { month, no } = p.issue;
    if (this.waiting?.month === month) return this.waiting.take(p);
    const now = dateOf(world.stats.tick).totalMonths;
    // (This page may be a month or two behind the printer's: one put away for a while. No more than that.)
    if (this.due.has(month) || month >= now) {
      if (month <= now + 3) this.early.set(month, p);
      return;
    }
    if (!this.stand.issues.some((i) => i.month === month || i.no === no))
      this.stand.shelve({ ...p.issue, shared: true });
  }
}

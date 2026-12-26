/**
 * The owner area's requests to the relay (M41): every one carries the owner key, which the relay
 * checks each time; the page never decides on its own that the key is right.
 */
import { UNTRUSTED_NOTE, fenced } from './untrusted';
import type {
  OwnerItem as OwnerSubmissionItem,
  OwnerRow as OwnerSubmissionRow,
  SubmissionStatus,
} from '../../relay/submissions';
import type { GroupStatus, GroupView, ItemFull, REPORT_LIMITS } from '../../relay/reportDesk';
import type { OwnerRow } from '../../relay/challengeBoard';
import type { MapShelf, ShelfRow } from '../../relay/mapShelf';
import type { ChallengeDef } from '../data/challenges';

export interface OwnerStatus {
  setUp: boolean;
  ok: boolean;
  busy: boolean;
}

export interface Usage {
  groups: number;
  items: number;
  bytes: number;
  rowsToday: number;
  limits: typeof REPORT_LIMITS;
}

/** The weekly challenge's board as the owner sees a week of it (M44). */
export interface ChallengeWeekView {
  week: number;
  /** This week's number. */
  now: number;
  entries: OwnerRow[];
  pin: ChallengeDef | null;
  /** The challenge played that week: the pin, or the generator's. */
  challenge: ChallengeDef;
  words: string[];
  usage: { entries: number; runs: number; runChars: number; rowsToday: number; rowsPerDay: number };
}

export type SharedMapRow = ShelfRow;
export type SharedMapUsage = ReturnType<MapShelf['usage']>;

export class OwnerApi {
  constructor(
    readonly base: string,
    private key: string,
    private fetcher: typeof fetch = (...a) => fetch(...a),
  ) {}

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await this.fetcher(`${this.base}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), authorization: `Bearer ${this.key}` },
    });
    const json = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new Error(json.error ?? `The relay said ${res.status}`);
    return json;
  }

  status(): Promise<OwnerStatus> {
    return this.call('/owner/status');
  }

  reports(status: GroupStatus | 'all'): Promise<{ groups: GroupView[]; usage: Usage }> {
    return this.call(`/owner/reports?status=${status}`);
  }

  item(id: number): Promise<ItemFull> {
    return this.call(`/owner/reports/item/${id}`);
  }

  setGroup(key: string, action: 'fixed' | 'open' | 'delete'): Promise<{ ok: true }> {
    return this.call(`/owner/reports/group/${encodeURIComponent(key)}`, {
      method: 'POST',
      body: JSON.stringify({ action }),
      headers: { 'content-type': 'text/plain' },
    });
  }

  deleteItem(id: number): Promise<{ ok: true }> {
    return this.call(`/owner/reports/item/${id}`, { method: 'DELETE' });
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.call(path, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'text/plain' },
    });
  }

  /** A week of the challenge board (M44): every entry whatever its status, the pin, the word filter. */
  challenge(week?: number): Promise<ChallengeWeekView> {
    return this.call(`/owner/challenge${week === undefined ? '' : `?week=${week}`}`);
  }

  /** Take an entry off the board, or put one back (a run pages found didn't replay, too). */
  setEntry(id: number, action: 'remove' | 'restore'): Promise<{ ok: true }> {
    return this.post(`/owner/challenge/entry/${id}`, { action });
  }

  /** Pin a hand-made challenge for a week, or take the pin away (null: the generator's again). */
  pin(week: number, def: unknown): Promise<{ ok: true }> {
    return this.post('/owner/challenge/pin', { week, def });
  }

  /** The words a name on the board may not contain. */
  setWords(words: string[]): Promise<{ ok: true; words: string[] }> {
    return this.post('/owner/challenge/words', { words });
  }

  /** Every submission (M48), newest first, by kind and status (no files), the word filter, the desk's usage. */
  submissions(
    kind: 'idea' | 'building' | 'all',
    status: SubmissionStatus | 'all',
  ): Promise<{ submissions: SubmissionRow[]; words: string[]; usage: SubmissionUsage }> {
    const q = new URLSearchParams();
    if (kind !== 'all') q.set('kind', kind);
    if (status !== 'all') q.set('status', status);
    return this.call(`/owner/submissions?${q}`);
  }

  /** One submission with its screenshot or model. */
  submission(id: number): Promise<SubmissionItem> {
    return this.call(`/owner/submissions/${id}`);
  }

  /** Mark one seen, accepted or declined, with a short reply the player sees. */
  decide(id: number, status: SubmissionStatus, reply: string): Promise<{ ok: true }> {
    return this.post(`/owner/submissions/${id}`, { status, reply });
  }

  deleteSubmission(id: number): Promise<{ ok: true }> {
    return this.post(`/owner/submissions/${id}`, { action: 'delete' });
  }

  /** Maps shared with a code, newest first, and what they come to. */
  maps(): Promise<{ maps: SharedMapRow[]; usage: SharedMapUsage }> {
    return this.call('/owner/maps');
  }

  /** One map, packed. */
  map(code: string): Promise<{ map: string }> {
    return this.call(`/owner/maps/${code}`);
  }

  /** Take one down: its code stops, and the same map can't be shared again. */
  removeMap(code: string): Promise<{ ok: true }> {
    return this.post(`/owner/maps/${code}`, { action: 'delete' });
  }

  /** The words a credit name may not contain. */
  setSubmissionWords(words: string[]): Promise<{ ok: true; words: string[] }> {
    return this.post('/owner/submissions/words', { words });
  }
}

export type SubmissionRow = OwnerSubmissionRow;
export type SubmissionItem = OwnerSubmissionItem;
export type SubmissionUsage = {
  kept: number;
  bytes: number;
  rowsToday: number;
  rowsPerDay: number;
  byStatus: Record<string, number>;
};

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const when = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');

/**
 * An entry as plain text to paste into a Claude Code session: what it is, where and how often it came,
 * the stack, the written reports' messages, and for a desync how to replay it.
 */
export function groupForClaude(g: GroupView, details: ItemFull[] = []): string {
  // Whatever comes from players' pages goes in fenced, labelled blocks (DECISIONS "M48"): the message, the
  // stack and the written notes, and the names of builds and browsers, which a page gives as it likes.
  const lines = [
    UNTRUSTED_NOTE,
    'Citybloom problem report (from the owner area)',
    `Kind: ${g.kind} · Status: ${g.status}${g.reopened ? ' (came back on a newer build)' : ''}`,
    g.message ? fenced('Message', g.message) : 'Message: (none)',
    `Seen ${g.count} time${g.count === 1 ? '' : 's'}, first ${day(g.first)}, last ${when(g.last)} UTC`,
    fenced(
      'Where from',
      [
        `Builds: ${g.builds.map((b) => `${b.build} (${b.count})`).join(', ')}`,
        `Browsers: ${g.browsers.map((b) => `${b.browser} (${b.count})`).join(', ')}`,
        `Latest: graphics ${g.env.quality}, save v${g.env.save}, shared city: ${g.env.shared}, where: ${g.env.where}`,
      ].join('\n'),
    ),
  ];
  if (g.stack) lines.push(fenced('Stack', g.stack));
  const notes = g.items.filter((i) => i.note);
  if (notes.length)
    lines.push(fenced('Written reports', notes.map((i) => `- ${when(i.at)}: ${i.note}`).join('\n')));
  for (const d of details) {
    const ds = d.report.desync;
    if (!ds) continue;
    lines.push(
      `Desync (${ds.where}) at tick ${ds.tick}: this side ${ds.mine || '?'}, the other ${ds.theirs || '?'}` +
        (ds.battle ? `, battle v${ds.battle.v} after ${ds.battle.steps} steps` : '') +
        (ds.start
          ? `; replay from tick ${ds.start.tick}${ds.start.founded ? ' (founded on that machine: needs nothing more)' : ' (needs the city saved at that tick)'}`
          : '') +
        (ds.cut ? '; its events were too many to send' : ''),
    );
  }
  if (g.kind === 'desync')
    lines.push(
      'To replay: download the desync from the owner area, then run `npx tsx scripts/desync.ts <file.json> [--save start.citybloom]`.',
    );
  return lines.join('\n');
}

/**
 * The way to the friends who may be down in the same street (docs/plans/street-mates.md): a shared city's room, the
 * region this city stands in, or, looking round a friend's city, a connection of the visitor's own. This much is on
 * every page; what draws them and says where the player is comes once somebody goes down (`src/late/mates.ts`).
 */
import type { StreetPerson } from '../../relay/regionStreet';
import type { StreetMsg, StreetNews } from '../../relay/street';
import { PROTOCOL_VERSION, type PlayerInfo } from '../../relay/protocol';
import type { RegionRoomMsg } from '../../relay/region';
import { MATCH } from '../data/match';
import { whenBack, type Link } from './link';
import { RoomClock } from './roomClock';
import type { RoomSession } from './session';

export type { StreetPerson };
/** What is heard of the street. `gone`: the line dropped, and nothing said before it counts. */
export type StreetWord =
  | StreetNews
  | { t: 'cheer'; from: number; e: number }
  /** The region's own words for the player (`relay/regionStreet.ts`). */
  | { t: 'notice'; text: string }
  | { t: 'gone' };

/**
 * What has been heard so far: each friend's last word and the game, for whoever starts to listen later (the part that
 * draws them is still on its way, or the city was still being opened).
 */
export class StreetBox {
  private readonly last = new Map<number, StreetNews>();
  private game: { m: StreetNews; at: number } | null = null;
  private ear: ((w: StreetWord, at: number) => void) | null = null;
  /** Somebody is down there, or a game is on: worth fetching what shows it. */
  onNews: (() => void) | null = null;
  /** What time it is there. */
  readonly clock = new RoomClock();

  hear(w: StreetWord, at = performance.now()): void {
    if (w.t === 'sg') this.clock.hear(w.now, at);
    else if (w.t === 'st' && 's' in w && w.at !== undefined) this.clock.hear(w.at, at);
    if (w.t === 'gone') {
      this.clock.dropped();
      this.last.clear();
      this.game = null;
    } else if (w.t === 'sg') this.game = w.game ? { m: w, at } : null;
    else if (w.t === 'st' && 'from' in w) {
      const was = this.last.get(w.from);
      if ('up' in w) this.last.delete(w.from);
      else this.last.set(w.from, w.w || !was || !('s' in was) || !was.w ? w : { ...w, w: was.w });
    }
    // (A fault in drawing the street is reported, as any is, and costs nobody the city: a room's words are all heard in
    // one place, and one that throws there is the end of the connection.)
    try {
      this.ear?.(w, at);
    } catch (e) {
      setTimeout(() => {
        throw e;
      });
    }
    if (this.last.size || this.game) this.onNews?.();
  }

  /** From here on `ear` is told; first of what there has been. */
  listen(ear: ((w: StreetWord, at: number) => void) | null): void {
    this.ear = ear;
    if (!ear) return;
    const now = performance.now();
    for (const m of this.last.values()) ear(m, now);
    if (this.game) ear(this.game.m, this.game.at);
  }
}

/** Where somebody above looks, and from how far (m). */
export interface Eye {
  x: number;
  z: number;
  far: number;
}

export interface StreetLine {
  readonly kind: 'room' | 'region' | 'visit';
  readonly box: StreetBox;
  /** This player's number there; 0 while the line is down. */
  readonly you: number;
  readonly color: number;
  /** Who else is there. */
  others(): readonly StreetPerson[];
  /** How often somebody has come: whoever did may know nothing of this player yet. */
  readonly comings: number;
  eye(id: number): Eye | null;
  send(m: StreetMsg): void;
  /** One of the set reactions; false: too soon after the last. */
  cheer(e: number): boolean;
}

/** In a shared city: its room. */
export class RoomLine implements StreetLine {
  readonly kind = 'room';
  /** (A room keeps each one's last word, and tells whoever comes.) */
  readonly comings = 0;
  constructor(private readonly s: RoomSession) {}
  get box(): StreetBox {
    return this.s.street;
  }
  get you(): number {
    return this.s.state === 'playing' ? this.s.you : 0;
  }
  get color(): number {
    return this.s.me?.color ?? 0;
  }
  others(): StreetPerson[] {
    return this.s.players.filter((p: PlayerInfo) => p.online && p.id !== this.s.you);
  }
  eye(id: number): Eye | null {
    const p = this.s.presence.get(id);
    // (Nothing for this long: their page isn't in front of them.)
    if (!p?.cam || performance.now() - p.heard > 5000) return null;
    return { x: p.cam[0], z: p.cam[1], far: p.cam[2] };
  }
  send(m: StreetMsg): void {
    this.s.sendStreet(m);
  }
  cheer(e: number): boolean {
    return this.s.cheer(e);
  }
}

/** What a region tells of a city's street, taken by either end of it: the visitor's page and the player's own. */
class RegionEnd {
  readonly box = new StreetBox();
  you = 0;
  color = 0;
  comings = 0;
  protected list: readonly StreetPerson[] = [];
  private cheered = -Infinity;

  constructor(protected say: (m: object) => void) {}

  /** The region's message, if it is about the street. */
  take(m: RegionRoomMsg): boolean {
    if (m.t === 'st' || m.t === 'sg' || m.t === 'cheer') {
      this.box.hear(m);
      return true;
    }
    if (m.t !== 'stwho') return false;
    const was = new Set(this.list.map((p) => p.id));
    this.you = m.you;
    this.color = m.list.find((p) => p.id === m.you)?.color ?? this.color;
    this.list = m.list.filter((p) => p.id !== m.you);
    this.comings += this.list.filter((p) => !was.has(p.id)).length;
    return true;
  }

  dropped(): void {
    this.you = 0;
    this.list = [];
    this.box.hear({ t: 'gone' });
  }

  others(): readonly StreetPerson[] {
    return this.list;
  }
  eye(): null {
    return null;
  }
  send(m: StreetMsg): void {
    if (this.you) this.say(m);
  }
  cheer(e: number): boolean {
    const now = performance.now();
    if (!this.you || now - this.cheered < MATCH.emoteEveryMs) return false;
    this.cheered = now;
    this.say({ t: 'cheer', e });
    return true;
  }
}

/** In a city of a region: whoever is looking round it (`RegionLink` hands over what it is told). */
export class RegionLine extends RegionEnd implements StreetLine {
  readonly kind = 'region';
}

/** Looking round a friend's city: opened when the visitor first goes down there, and kept while the page is. */
export class VisitLine extends RegionEnd implements StreetLine {
  readonly kind = 'visit';
  private link: Link | null = null;
  private wanted = false;
  private tries = 0;
  private tryAgain: ReturnType<typeof setTimeout> | null = null;
  /** A link is being made. */
  private calling = false;
  private unlisten: (() => void) | null = null;

  constructor(
    private readonly connect: () => Promise<Link>,
    private readonly city: number,
    private readonly me: { name: string; color: number },
  ) {
    super((m) => this.link?.send(JSON.stringify(m)));
    this.color = me.color;
  }

  open(): void {
    if (this.wanted) return this.wake();
    this.wanted = true;
    this.unlisten ??= whenBack(() => this.wake());
    this.tries = 0;
    void this.call();
  }

  /** Down in the street anew, back on the page, or on a network: tried at once, though it had been given up. */
  private wake(): void {
    if (!this.wanted || this.link || this.calling) return;
    clearTimeout(this.tryAgain ?? undefined);
    this.tries = 0;
    void this.call();
  }

  close(): void {
    this.wanted = false;
    this.unlisten?.();
    this.unlisten = null;
    this.link?.close();
    this.link = null;
    this.dropped();
  }

  private async call(): Promise<void> {
    this.calling = true;
    try {
      const link = await this.connect().finally(() => (this.calling = false));
      if (!this.wanted) return link.close();
      this.link = link;
      link.onmessage = (t) => {
        if (t === 'pong') return;
        let m: RegionRoomMsg;
        try {
          m = JSON.parse(t) as RegionRoomMsg;
        } catch {
          return;
        }
        if (m.t === 'rwelcome') {
          this.tries = 0;
          this.say({ t: 'stin', city: this.city });
        } else if (m.t === 'error') this.wanted = false;
        else if (m.t === 'notice') this.box.hear({ t: 'notice', text: m.text });
        else this.take(m);
      };
      link.onclose = () => this.again();
      this.say({
        ...{ t: 'rhello', v: PROTOCOL_VERSION, mayor: this.me.name, color: this.me.color },
        ...{ city: '', visitor: true },
      });
    } catch {
      this.again();
    }
  }

  /** (A region that isn't there leaves them alone in the street, which is no worse than it was.) */
  private again(): void {
    this.link = null;
    this.dropped();
    if (!this.wanted || ++this.tries > 6) return;
    this.tryAgain = setTimeout(
      () => this.wanted && !this.link && !this.calling && void this.call(),
      Math.min(15_000, 800 * 2 ** this.tries),
    );
  }
}

/**
 * A friend looking round a city of the region (`?visit=`), down in its street, and the player whose city it is, if they
 * are there too (docs/plans/street-mates.md, step 2). A visitor's page keeps a connection of its own, says which city it
 * is in (`stin`), and the two of them (or more) have a desk between them as a shared city's players do. Nothing of it is
 * kept, and a city nobody walks about in has none.
 */
import { MATCH } from '../src/data/match';
import { TokenBucket } from './limits';
import { MAX_PLAYERS, STREET_PROTOCOL, playerColor } from './protocol';
import {
  STREET_LIMITS,
  StreetDesk,
  cleanStreet,
  type StreetEnv,
  type StreetMsg,
  type StreetNews,
} from './street';

/** Somebody looking round a city: which, their number there, and who they are. */
export interface Visit {
  city: number;
  id: number;
  name: string;
  color: number;
}

export interface StreetPerson {
  id: number;
  name: string;
  color: number;
  /** The city is theirs. */
  owner?: true;
}

/** What a page in a region says of the street. */
export type RegionStreetMsg = StreetMsg | { t: 'stin'; city: number } | { t: 'cheer'; e: number };
/** And what it is told: `list` is everybody there who can be seen, the one told (`you`; 0: no room) among them. */
export type RegionStreetNews =
  | StreetNews
  | { t: 'stwho'; city: number; you: number; list: StreetPerson[] }
  | { t: 'cheer'; from: number; e: number }
  | { t: 'notice'; text: string };

/** Visitors in one city's street at once: with its own player, as many as a shared city has. */
const MOST = MAX_PLAYERS - 1;
/** So many who may come back to a game are remembered, in all of the region. */
const MISSED = 32;
/** Visitors are numbered from here; the city's own player is its place in the region. */
const FIRST = 100;

const WORDS = /^\{"t":"(st|sg|stin|cheer)"/;
/** Is this message the street's? They have an allowance of their own: a region's is two messages a second. */
export const streetWords = (raw: string): boolean => raw.length < 600 && WORDS.test(raw);

/** A connection as the region has it. */
export interface StreetConn {
  send(m: RegionStreetNews): void;
  /** Kept on the socket while the region sleeps. */
  bindVisit?(v: Visit): void;
}
export interface StreetConnState {
  slot: number;
  v: number;
  n: number;
  /** Who it said it was, before it is anybody's visitor. */
  who?: { name: string; color: number };
  visit?: Visit;
  walk?: TokenBucket;
  cheered?: number;
  /** An older page has been told that somebody walks about in its city. */
  told?: boolean;
}

export class RegionStreets<C extends StreetConn, S extends StreetConnState> {
  private readonly desks = new Map<number, StreetDesk>();
  /** Visitors whose connection went in the middle of a game: back in time, they are who they were in it. */
  private readonly missing: Visit[] = [];

  constructor(
    private readonly env: StreetEnv,
    private readonly conns: () => Iterable<[C, S]>,
    /** Each city's player. */
    private readonly player: (slot: number) => { name: string; color: number } | null,
  ) {}

  /** Is the connection over its allowance? `close`: far over it. */
  over(st: S): 'close' | 'drop' | null {
    const { rate, burst } = STREET_LIMITS;
    st.walk ??= new TokenBucket(rate + 3, burst * 2, this.env.now());
    const left = st.walk.spend(this.env.now());
    return left < -burst * 2 ? 'close' : left < 0 ? 'drop' : null;
  }

  message(conn: C, st: S, raw: string): void {
    if (st.v < STREET_PROTOCOL) return;
    let m: Record<string, unknown>;
    try {
      m = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }
    if (m.t === 'stin') return this.enter(conn, st, m.city);
    const at = this.place(st);
    if (!at) return;
    if (m.t === 'cheer') {
      const { e } = m;
      const now = this.env.now();
      if (
        typeof e !== 'number' ||
        !(e in MATCH.emotes) ||
        now - (st.cheered ?? -Infinity) < MATCH.emoteEveryMs
      )
        return;
      st.cheered = now;
      for (const p of this.peers(at.city)) if (p.id !== at.id) p.send({ t: 'cheer', from: at.id, e });
      return;
    }
    const c = cleanStreet(m);
    if (c.t === 'none') return;
    const d = this.desk(at.city);
    // (Nobody visits any more, or the region has slept: whoever still asks after a game hears that there is none.)
    if (!d) return c.t === 'sg' ? conn.send({ t: 'sg', game: null, now: this.env.now() }) : undefined;
    d.message(at.id, c);
    this.tidy(at.city);
  }

  /** There is a desk no longer than there is a visitor, or a game one of them may come back to. */
  private tidy(city: number): void {
    const d = this.desks.get(city);
    if (!d || d.game || this.visitors(city).length) return;
    d.close();
    this.desks.delete(city);
  }

  /** Where a connection is: a visitor's city, or its own. */
  private place(st: S): { city: number; id: number } | null {
    if (st.visit) return st.visit;
    return st.slot ? { city: st.slot, id: st.slot } : null;
  }

  private visitors(city: number): [C, S][] {
    return [...this.conns()].filter(([, s]) => s.visit?.city === city);
  }

  /** Whoever can be told things of a city's street: its visitors, and its own player's newest page. */
  private peers(city: number): { id: number; send(m: RegionStreetNews): void }[] {
    const own = [...this.conns()]
      .filter(([, s]) => s.slot === city && s.v >= STREET_PROTOCOL)
      .sort((a, b) => b[1].n - a[1].n)[0];
    return [
      ...(own ? [{ id: city, send: (m: RegionStreetNews) => own[0].send(m) }] : []),
      ...this.visitors(city).map(([c, s]) => ({ id: s.visit!.id, send: (m: RegionStreetNews) => c.send(m) })),
    ];
  }

  /** There is a desk while there is a visitor (one is made again for those still there after a sleep). */
  private desk(city: number): StreetDesk | null {
    let d = this.desks.get(city);
    if (!d && this.visitors(city).length) {
      d = new StreetDesk(this.env, () => this.peers(city));
      this.desks.set(city, d);
    }
    return d ?? null;
  }

  private enter(conn: C, st: S, city: unknown): void {
    if (st.slot || !st.who || typeof city !== 'number') return;
    const own = this.player(city);
    if (!own) return;
    if (st.visit) {
      if (st.visit.city === city) return this.who(city);
      this.closed(st);
    }
    const there = this.visitors(city).map(([, s]) => s.visit!);
    if (there.length >= MOST) return conn.send({ t: 'stwho', city, you: 0, list: [] });
    const { name } = st.who;
    const game = this.desks.get(city)?.game;
    const playing = (id: number) => game?.players.some((p) => p.id === id && p.state !== 'out');
    const k = this.missing.findIndex((v) => v.city === city && v.name === name && playing(v.id));
    // (Nobody gets the number of somebody who is waited for.)
    const taken = [...there.map((v) => v.id), ...(game?.players.map((p) => p.id) ?? [])];
    const color = playerColor(
      st.who.color,
      [own, ...there].map((p) => p.color),
    );
    st.visit = this.missing.splice(k, k < 0 ? 0 : 1)[0] ?? {
      ...{ city, id: Math.max(FIRST, ...taken) + 1, name, color },
    };
    conn.bindVisit?.(st.visit);
    this.who(city);
    this.desk(city)?.came(st.visit.id);
    this.missed(conn, city, st.visit.name, own.name);
  }

  /** Whose city it is, on a page from before the street: told what they are missing (once), and so is the visitor. */
  private missed(conn: C, city: number, visitor: string, owner: string): void {
    const theirs = [...this.conns()].filter(([, s]) => s.slot === city);
    if (!theirs.length || theirs.some(([, s]) => s.v >= STREET_PROTOCOL)) return;
    conn.send({ t: 'notice', text: `${owner} is here too, but has to reload to see you` });
    for (const [c, s] of theirs) {
      if (s.told) continue;
      s.told = true;
      c.send({
        t: 'notice',
        text: `${visitor} is walking about in your city. Reload Citybloom to see them there and go down to say hello: this page is from before that`,
      });
    }
  }

  /** Everybody in a city's street is told who else is. */
  private who(city: number): void {
    const own = this.player(city);
    const peers = this.peers(city);
    const list: StreetPerson[] = [
      ...(own && peers.some((p) => p.id === city) ? [{ id: city, ...own, owner: true as const }] : []),
      ...this.visitors(city).map(([, s]) => ({
        id: s.visit!.id,
        name: s.visit!.name,
        color: s.visit!.color,
      })),
    ];
    for (const p of peers) p.send({ t: 'stwho', city, you: p.id, list });
  }

  /** A city's own player is here (again): they are told of anybody in its street. */
  came(slot: number): void {
    if (!this.visitors(slot).length) return;
    this.who(slot);
    this.desk(slot)?.came(slot);
  }

  /** A connection went (it isn't among the region's any more), or its visitor went to another city. */
  closed(st: S): void {
    const at = this.place(st);
    if (!at) return;
    const { visit } = st;
    delete st.visit;
    const d = this.desks.get(at.city);
    if (!d) return;
    // (The player's old page, replaced by a newer one, takes nobody away.)
    if (!this.peers(at.city).some((p) => p.id === at.id)) d.left(at.id);
    if (visit && d.game?.players.some((p) => p.id === visit.id && p.state !== 'out')) {
      this.missing.push(visit);
      if (this.missing.length > MISSED) this.missing.shift();
    }
    this.tidy(at.city);
    this.who(at.city);
  }

  close(): void {
    for (const d of this.desks.values()) d.close();
    this.desks.clear();
  }
}

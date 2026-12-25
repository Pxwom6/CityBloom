/**
 * Games down in the street (docs/plans/street-mates.md): a race between two points on the city's own roads, and hide
 * and seek. The rules, and nothing else: no clock, no screen, no connection. The room runs them (`StreetDesk`) and every
 * page shows the game it is sent, so a game comes out the same for everybody in it.
 */

/** Everything the rules count in: metres and milliseconds of the room's clock. */
export const GAME = {
  /** Friends have this long to say yes, and a while less when it is played again. */
  gather: 60_000,
  again: 15_000,
  /** On the grid before the off: "3, 2, 1" and a moment to look about. */
  ready: 5_000,
  /** The one who counts stands with their eyes shut this long, and then has this long to look. */
  count: 25_000,
  seek: 180_000,
  /** How far off anybody may hide, and how long they may be further away than that. */
  area: 130,
  astray: 8_000,
  /** Found: this near on foot, on the same floor. One who has been found helps look, after a moment. */
  tag: 2.6,
  high: 2.5,
  help: 3_000,
  /** A dropped connection may come back for this long. */
  grace: 20_000,
  /** The result stays up. */
  over: 45_000,
  /** The first one home gives the rest this long. */
  last: 45_000,
  /** The longest a race takes: somebody on foot gets there. */
  slowest: 0.19,
  spare: 45_000,
  /** Nothing down there goes faster than this (m/ms), a race's finish is claimed from this near, and how far (ms) a
   * racer's own watch may be from the room's. */
  fastest: 0.06,
  near: 60,
  watch: 2_500,
  length: [60, 8_000],
  most: 8,
} as const;

export type GameKind = 'race' | 'hide';
export const GAME_KINDS: readonly GameKind[] = ['race', 'hide'];

export interface StreetPlayer {
  id: number;
  /** Playing; home (a race); found (hide and seek); gone from the game. */
  state: 'in' | 'done' | 'found' | 'out';
  /** When they came home or were found, from the off (ms). */
  ms?: number;
  /** Who found them (0: they went too far away). */
  by?: number;
  /** When their connection went, and since when they are too far off (the room's clock). */
  away?: number;
  astray?: number;
}

export interface StreetGame {
  id: number;
  kind: GameKind;
  /** Who asked for it: they say when it starts. */
  by: number;
  /** `ready` is the grid's 3, 2, 1, or the counting while the others hide. */
  phase: 'gather' | 'ready' | 'go' | 'over';
  /** Where it starts: x, y, z and the way to face. */
  at: [number, number, number, number];
  /** Where a race ends, and how far that is by road (m). */
  to: [number, number] | null;
  len: number;
  /** When this phase is over, and when the game was off (the room's clock, ms). */
  until: number;
  began: number;
  players: StreetPlayer[];
  /** Who counts. */
  seeker?: number;
}

/** What a player asks of a game. */
export type GameAct =
  | { a: 'make'; kind: GameKind; at: [number, number, number, number]; to?: [number, number]; len?: number }
  | { a: 'join' | 'leave' | 'start' | 'again' | 'due' }
  | { a: 'done'; ms: number };

/** Where a player was last heard to be. */
export interface GameSpot {
  x: number;
  y: number;
  z: number;
  /** At the wheel. */
  drives: boolean;
}

export interface GameRoom {
  spot(id: number): GameSpot | null;
  /** 0 to 1, for who counts first. */
  roll(): number;
}

export const least = (kind: GameKind): number => (kind === 'hide' ? 2 : 1);
export const playing = (g: StreetGame): StreetPlayer[] => g.players.filter((p) => p.state !== 'out');
export const player = (g: StreetGame | null, id: number): StreetPlayer | undefined =>
  g?.players.find((p) => p.id === id && p.state !== 'out');
/** Those who look: the one who counted, and everybody found since. */
export const looks = (g: StreetGame, p: StreetPlayer): boolean => p.id === g.seeker || p.state === 'found';
const hiders = (g: StreetGame) => g.players.filter((p) => p.state === 'in' && p.id !== g.seeker);

const change = (g: StreetGame, id: number, to: Partial<StreetPlayer>): StreetGame => ({
  ...g,
  players: g.players.map((p) => (p.id === id ? { ...p, ...to } : p)),
});

/** A new game, with whoever asked for it in it. Null: it can't be played as asked. */
export function makeGame(
  id: number,
  by: number,
  m: Extract<GameAct, { a: 'make' }>,
  now: number,
): StreetGame | null {
  const race = m.kind === 'race';
  if (race && (!m.to || !m.len || crow(m.at, m.to) < GAME.length[0] / 2)) return null;
  return {
    id,
    kind: m.kind,
    by,
    phase: 'gather',
    at: m.at,
    to: race ? m.to! : null,
    // (By road it can't be shorter than in a straight line.)
    len: race ? Math.round(Math.max(m.len!, crow(m.at, m.to!))) : 0,
    until: now + GAME.gather,
    began: 0,
    players: [{ id: by, state: 'in' }],
  };
}

const crow = (a: readonly number[], to: readonly [number, number]) =>
  Math.hypot(a[0]! - to[0], a[2]! - to[1]);

/** How long a race may take before it is called (ms). */
export const raceTime = (len: number): number => GAME.spare + len * GAME.slowest * 1000;

/** The count is over at the moment everybody was told beforehand: no page waits for the room to say so. */
export const begun = (g: StreetGame, now: number): StreetGame =>
  g.phase === 'ready' && now >= g.until
    ? {
        ...g,
        phase: 'go',
        began: g.until,
        until: g.until + (g.kind === 'race' ? raceTime(g.len) : GAME.seek),
      }
    : g;

function off(g: StreetGame, now: number, room: GameRoom): StreetGame {
  const all = playing(g);
  const next = all.find((p) => p.id === g.seeker) ?? all[Math.floor(room.roll() * all.length)] ?? all[0]!;
  return {
    ...g,
    phase: 'ready',
    until: now + (g.kind === 'race' ? GAME.ready : GAME.count),
    players: all.map((p) => ({ id: p.id, state: 'in', ...(p.away ? { away: p.away } : {}) })),
    ...(g.kind === 'hide' ? { seeker: next.id } : {}),
  };
}

const finish = (g: StreetGame, now: number): StreetGame => ({ ...g, phase: 'over', until: now + GAME.over });

/** A player asks something: the game as it is then (the same one, when nothing comes of it). */
export function gameAct(
  g: StreetGame,
  who: number,
  m: Exclude<GameAct, { a: 'make' }>,
  now: number,
  room: GameRoom,
): StreetGame | null {
  const me = player(g, who);
  switch (m.a) {
    case 'join':
      if (me || g.phase !== 'gather' || playing(g).length >= GAME.most) return g;
      // (Whoever left before it began was never in it: a list that kept them could be made any length.)
      return { ...g, players: [...playing(g), { id: who, state: 'in' }] };
    case 'leave':
      return me ? gameTick(change(g, who, { state: 'out' }), now, room) : g;
    case 'start':
      if (who !== g.by || g.phase !== 'gather' || playing(g).length < least(g.kind)) return g;
      return off(g, now, room);
    case 'done': {
      if (g.kind !== 'race' || g.phase !== 'go' || me?.state !== 'in') return g;
      const gone = now - g.began;
      const at = room.spot(who);
      // Not before anything could have got there, nor from the other end of town.
      if (gone < crow(g.at, g.to!) / GAME.fastest) return g;
      if (!at || Math.hypot(at.x - g.to![0], at.z - g.to![1]) > GAME.near) return g;
      // Their own watch says when, as long as it is near enough the room's: a slow line costs nobody the race.
      const ms = Math.round(Math.min(Math.max(m.ms, gone - GAME.watch), gone + 500));
      const next = change(g, who, { state: 'done', ms });
      const first = !g.players.some((p) => p.state === 'done');
      return gameTick(first ? { ...next, until: Math.min(g.until, now + GAME.last) } : next, now, room);
    }
    case 'again': {
      if (!me || g.phase !== 'over') return g;
      // Whoever was found first counts next, as it has always been.
      const found = g.players
        .filter((p) => p.state === 'found')
        .sort((a, b) => a.ms! - b.ms! || a.id - b.id)[0];
      const { seeker: _was, ...rest } = g;
      return {
        ...rest,
        id: g.id + 1,
        by: who,
        phase: 'gather',
        until: now + GAME.again,
        began: 0,
        players: playing(g).map((p) => ({ id: p.id, state: 'in', ...(p.away ? { away: p.away } : {}) })),
        ...(found ? { seeker: found.id } : {}),
      };
    }
    case 'due':
      return gameTick(g, now, room);
  }
}

/** Somebody has moved: who is found by it, and who has gone too far off to be playing. */
export function gameMoved(g: StreetGame, who: number, now: number, room: GameRoom): StreetGame | null {
  if (g.kind !== 'hide' || (g.phase !== 'go' && g.phase !== 'ready') || !player(g, who)) return g;
  let next = g;
  const at = room.spot(who);
  const me = player(g, who)!;
  if (at && me.state === 'in' && who !== g.seeker) {
    const far = Math.hypot(at.x - g.at[0], at.z - g.at[2]) > GAME.area;
    if (far && me.astray === undefined) next = change(next, who, { astray: now });
    else if (!far && me.astray !== undefined) {
      const { astray: _back, ...rest } = me;
      next = { ...next, players: next.players.map((p) => (p.id === who ? rest : p)) };
    }
  }
  if (g.phase === 'go')
    for (const s of next.players) {
      if (
        !looks(next, s) ||
        s.state === 'out' ||
        (s.id !== next.seeker && now - next.began < s.ms! + GAME.help)
      )
        continue;
      const eyes = room.spot(s.id);
      if (!eyes || eyes.drives) continue;
      for (const h of hiders(next)) {
        if (h.id !== who && s.id !== who) continue;
        const it = room.spot(h.id);
        if (!it || Math.abs(it.y - eyes.y) > GAME.high) continue;
        if (Math.hypot(it.x - eyes.x, it.z - eyes.z) <= GAME.tag)
          next = change(next, h.id, { state: 'found', ms: now - next.began, by: s.id });
      }
    }
  return next === g ? g : gameTick(next, now, room);
}

/** Time has moved on: whatever is due happens. */
export function gameTick(g: StreetGame, now: number, room: GameRoom): StreetGame | null {
  let next = g;
  for (const p of g.players) {
    if (p.state === 'out') continue;
    if (p.away !== undefined && now - p.away >= GAME.grace) next = change(next, p.id, { state: 'out' });
    else if (g.phase === 'go' && p.state === 'in' && p.astray !== undefined && now - p.astray >= GAME.astray)
      next = change(next, p.id, { state: 'found', ms: Math.max(0, now - g.began), by: 0 });
  }
  const all = playing(next);
  if (!all.length) return null;
  if (!all.some((p) => p.id === next.by)) next = { ...next, by: all[0]!.id };
  const due = now >= next.until;
  switch (next.phase) {
    case 'gather':
      if (!due) return next;
      return all.length >= least(next.kind) ? off(next, now, room) : null;
    case 'ready':
      if (all.length < least(next.kind) || (next.kind === 'hide' && !all.some((p) => p.id === next.seeker)))
        return null;
      if (!due) return next;
      return gameTick(begun(next, now), now, room);
    case 'go': {
      if (next.kind === 'race') return due || all.every((p) => p.state === 'done') ? finish(next, now) : next;
      const looking = all.some((p) => looks(next, p));
      return due || !looking || !hiders(next).length ? finish(next, now) : next;
    }
    case 'over':
      return due ? null : next;
  }
}

/** A connection went: they have a while to come back. */
export function gameLost(g: StreetGame, who: number, now: number): StreetGame {
  const p = player(g, who);
  return p && p.away === undefined ? change(g, who, { away: now }) : g;
}

export function gameBack(g: StreetGame, who: number): StreetGame {
  if (player(g, who)?.away === undefined) return g;
  return {
    ...g,
    players: g.players.map((p) => {
      if (p.id !== who) return p;
      const { away: _back, ...rest } = p;
      return rest;
    }),
  };
}

/** When something next happens by itself (the room's clock): the room looks again then. */
export function gameDue(g: StreetGame): number {
  const at = [g.until];
  for (const p of g.players) {
    if (p.state === 'out') continue;
    if (p.away !== undefined) at.push(p.away + GAME.grace);
    if (p.astray !== undefined && p.state === 'in' && g.phase === 'go') at.push(p.astray + GAME.astray);
  }
  return Math.min(...at);
}

/** The players as a result lists them, best first; the same on every page. */
export function standings(g: StreetGame): StreetPlayer[] {
  const rank = (p: StreetPlayer): number => {
    if (p.state === 'out') return 1e12;
    if (g.kind === 'race') return p.state === 'done' ? p.ms! : 1e10;
    // Never found, then the one found last; whoever counted comes after them.
    if (p.id === g.seeker) return 1e11;
    return p.state === 'in' ? -1e10 : -p.ms!;
  };
  return [...g.players].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
}

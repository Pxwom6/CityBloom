import type { FloorView } from '../seat/ridden';
import type { Game } from '../game';
import type { ParkHands } from '../tools/parkHands';
import type { ParkStats } from '../render/parkPicture';
import { frameOf, spin, toWorld, type ParkFrame, type ParkThing } from '../sim/park/plan';
import { beside, stationsOf } from '../seat/stations';
import type { ParkReport } from '../sim/systems/themePark';

/** The theme park for tests and pictures (`getPark` in the test API). */
export interface ParkView {
  things: ParkThing[];
  land: number;
  paths: number;
  report: ParkReport | null;
  tool: {
    tab: string;
    /** What is in hand, where, and what the city says to that. */
    hand: { kind: string; u: number; v: number; turn: number; moving: number | null } | null;
    said: { ok: boolean; why: string; cost: number; joined: boolean } | null;
    gate: { ok: boolean; x: number; z: number; squares: number } | null;
    drags: boolean;
    /** A coaster of one's own in hand: where its dots are, and the middle of its longest stretch (the park's metres). */
    own: {
      corners: { u: number; v: number }[];
      middle: { u: number; v: number };
      score: number;
      say: string | null;
      run: number | null;
    } | null;
  } | null;
  drawn: ParkStats;
  /** Outside its gate: where to stand (the city's metres), the way in, and how far it is through. */
  gateway: { out: { x: number; z: number }; heading: number; through: number } | null;
  /** By each coaster's station, and the way to its rails from there. */
  stations: { id: number; x: number; z: number; heading: number }[];
  /** The front seat, while the player is in one. */
  seat: {
    phase: string;
    t: number;
    seconds: number;
    /** The number in the corner, with what it counts. */
    gauge: string;
    /** How far out what they sit in swings (radians); null: it doesn't. */
    swing: number | null;
    /** The dodgems' cars and hats (`Ridden.floor`); null on any other ride. */
    floor: FloorView | null;
    hands: boolean;
    /** In a place of the ride's own that is drawn instead of the city (the haunted house's rooms). */
    inside: boolean;
    photo: boolean;
    /** How many ways down it has that are worth a shout, and seconds into the round that the photo is taken. */
    shouts: number;
    photoAt: number;
    /** The gear a phone draws it in (`RIDE`); null on a computer. */
    gear: number | null;
    /** Where their head is turned, beside straight ahead (radians). */
    head: number;
    /** Their seat, who else is in the train, and when it goes (ms; null: it isn't waiting). */
    seat: number;
    mates: { id: number; seat: number; hands: boolean }[];
    leavesIn: number | null;
    /** When it left, and what time it is, by the clock the friends share (ms). */
    left: number;
    now: number;
  } | null;
  /** A friend there is a train to catch with. */
  ride: { id: number; coaster: number } | null;
  /** Coasters whose trains friends are in, as this page draws them; and where such a train's first car is. */
  riding: number[];
  train: { x: number; y: number; z: number } | null;
  /** What the park's own trains go by (s). */
  clock: number | null;
  /** The middle of its field in the world, and the way from the gate into it (a camera's yaw). */
  mid: { x: number; z: number; yaw: number; open: number } | null;
}

export async function parkView(game: Game): Promise<ParkView> {
  const { park } = game.world;
  const report = await game.client.query<ParkReport | null>({ type: 'park' });
  const h = game.tools.park.hands;
  const f = frameOf(park);
  const sum = (a: Uint8Array | undefined) => (a ? a.reduce((n, v) => n + v, 0) : 0);
  return {
    things: [...(park?.things.values() ?? [])],
    land: sum(park?.land),
    paths: sum(park?.paths),
    report,
    tool: h && {
      tab: h.tab,
      hand: h.hand && { kind: h.hand.what.kind, ...h.hand.spot, moving: h.hand.moving },
      said: h.said && { ok: h.said.ok, why: h.said.why, cost: h.said.cost, joined: h.said.joined },
      gate: h.gate && { ok: h.gate.ok, x: h.gate.x, z: h.gate.z, squares: h.gate.squares },
      drags: h.usesLeftDrag,
      own: ownView(h),
    },
    drawn: { ...game.renderer.life.park.stats },
    gateway: f && gatewayOf(f),
    stations: stationsOf(game.world).map((s) => {
      return { id: s.id, ...beside(s) };
    }),
    seat: seatView(game),
    ride: rideView(game),
    riding: [...game.renderer.life.park.busy],
    train: game.mates.here?.trainAt ?? null,
    clock: game.renderer.life.park.clock?.() ?? null,
    mid: f && { ...toWorld(f, 0, 40), yaw: Math.PI - f.angle, open: h?.openWay ?? 0 },
  };
}

function gatewayOf(f: ParkFrame): NonNullable<ParkView['gateway']> {
  const [out, within] = [toWorld(f, 0, -4), toWorld(f, 0, 10)];
  return { out, heading: Math.atan2(within.z - out.z, within.x - out.x), through: 14 };
}

function rideView({ mates }: Game): ParkView['ride'] {
  const r = mates.here?.ride;
  return r ? { id: r.id, coaster: r.coaster } : null;
}

function seatView({ seat, renderer }: Game): ParkView['seat'] {
  if (!seat) return null;
  const { phase, t, on, handsUp, photo, together } = seat;
  return {
    ...{ phase, t, gauge: on.gauge(t, seat).join(' '), seconds: on.seconds, hands: handsUp },
    ...{ swing: on.swing?.(seat) ?? null, floor: on.floor?.() ?? null },
    inside: !!renderer.stage,
    ...{ photo: !!photo, shouts: on.shouts, photoAt: on.photoAt, head: seat.head.yaw },
    gear: seat.gears?.gear ?? null,
    ...{ seat: together.seat, left: together.at, now: together.now(), leavesIn: seat.leavesIn },
    mates: seat.mates.map((o) => ({ id: o.id, seat: o.seat, hands: o.hands })),
  };
}

function ownView(h: ParkHands): NonNullable<ParkView['tool']>['own'] {
  const { hand } = h;
  if (!hand?.own) return null;
  const { ring, coaster, run } = hand.own;
  const at = (x: number, z: number) => {
    const p = spin(hand.spot, x, z);
    return { u: p.x, v: p.z };
  };
  const n = ring.corners.length;
  const long = ring.corners.map((c, i) => {
    const d = ring.corners[(i + 1) % n]!;
    return { long: Math.hypot(d.x - c.x, d.z - c.z), mid: at((c.x + d.x) / 2, (c.z + d.z) / 2) };
  });
  return {
    corners: ring.corners.map((c) => at(c.x, c.z)),
    middle: long.reduce((a, b) => (b.long > a.long ? b : a)).mid,
    score: coaster.thrill.score,
    say: coaster.say,
    run,
  };
}

/** A spot of the park's own metres on the screen (px). */
export function parkOnScreen(game: Game, u: number, v: number): { x: number; y: number } | null {
  const at = game.tools.park.hands?.toScreen(u, v);
  return at ? { x: at.x, y: at.z } : null;
}

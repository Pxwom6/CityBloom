import { Group, Vector3 } from 'three';
import type { ClientWorld } from '../client/world';
import { COASTER_LOOKS } from '../models/park/looks';
import { ParkTrain } from '../render/parkTrain';
import { along, placeAt, spotAt } from '../sim/park/track';
import { coasterOf, frameOf, toWorld, type ParkFrame, type ParkThing } from '../sim/park/plan';
import { Crew, type Sitter } from './crew';
import { LEAD } from './moments';
import { GONE, TIMES, type Rider } from './together';

/** Puts what is made in a coaster's own metres where that stands in the city. */
export function stand(root: Group, f: ParkFrame, t: ParkThing): void {
  const at = toWorld(f, t.u, t.v);
  root.position.set(at.x, t.y, at.z);
  root.rotation.y = -f.angle - (t.turn * Math.PI) / 2;
}

/** The last of its way into the station (s): there it goes into the train that stands there. */
const IN = 1.2;
/** Further off than this nobody could tell who is in it (m). */
const FAR = 900;
/** At most so many trains with friends in them. */
const MOST = 3;

interface Train {
  root: Group;
  train: ParkTrain;
  crew: Crew;
  coaster: number;
  ring: unknown;
}

/** Somebody else on a coaster, and what they wear. */
export type Seen = Rider & { coaster: number; look: Sitter['look']; shirt: string };

/**
 * Trains with friends in them, for whoever isn't in one with them: from the map, from the street, and from the station
 * while the next one waits. They go round in place of the park's own (docs/plans/theme-park.md, "Riding together").
 */
export class Riders {
  readonly group = new Group();
  private readonly trains = new Map<string, Train>();

  constructor(private readonly world: ClientWorld) {
    this.group.name = 'riders';
  }

  /** Where a friend's head is in the city, and how many of their train come before them; null: not on show. */
  spot(id: number): { x: number; y: number; z: number; nth: number } | null {
    const w = this.where.get(id);
    return w ? { x: w.at.x, y: w.at.y, z: w.at.z, nth: w.nth } : null;
  }
  private readonly where = new Map<number, { at: Vector3; nth: number }>();

  /** The coasters whose own train is away. */
  readonly busy = new Set<number>();

  /**
   * `mine`: the coaster the player sits on, whose station is theirs. `now`: the friends' clock (ms); `eye`: the camera.
   */
  frame(
    all: readonly Seen[],
    now: number,
    dt: number,
    eye: Readonly<{ x: number; z: number }>,
    mine: { coaster: number; with: ReadonlySet<number> } | null,
  ): void {
    const { park } = this.world;
    const f = frameOf(park);
    const seen = new Set<string>();
    this.busy.clear();
    this.where.clear();
    if (park && f)
      for (const [key, list] of this.sorted(all, mine)) {
        const o = list[0]!;
        const t = park.things.get(o.coaster);
        if (t?.kind !== 'coaster' || !t.ring || seen.size >= MOST) continue;
        const at = toWorld(f, t.u, t.v);
        if (Math.hypot(at.x - eye.x, at.z - eye.z) > FAR) continue;
        const { track, ride } = coasterOf(t.ring);
        if (ride.stops) continue;
        const gone = o.state === GONE ? (now - Math.min(...list.map((q) => q.at))) / 1000 : 0;
        const home =
          o.state !== GONE || gone < 0 || gone > ride.seconds - (mine?.coaster === o.coaster ? IN : 0);
        // (Their own station is where the player's train stands.)
        if (home && mine?.coaster === o.coaster) continue;
        let shown = this.trains.get(key);
        if (shown?.ring !== t.ring) {
          if (shown) this.away(key, shown);
          const root = new Group();
          const train = new ParkTrain(track, ride, COASTER_LOOKS[t.look ?? 'noodle']!.train, false, 1);
          const crew = new Crew();
          root.add(train.group, crew.group);
          this.group.add(root);
          shown = { root, train, crew, coaster: o.coaster, ring: t.ring };
          this.trains.set(key, shown);
        }
        seen.add(key);
        this.busy.add(o.coaster);
        stand(shown.root, f, t);
        const s = placeAt(track, ride, home ? 0 : gone);
        shown.train.keep(Crew.rows(list));
        shown.train.update(s, dt, now / 1000);
        // (A clock in milliseconds since 1970 is too large a number to turn an arm by.)
        shown.crew.show(list, track, s, dt, (now / 1000) % 1000);
        // (One place for the names of all of them, over the first car: in it they sit too close for a name each.)
        shown.root.updateMatrixWorld();
        const over = new Vector3(...spotAt(track, along(track, s + LEAD)).at);
        over.y += 2.1;
        shown.root.localToWorld(over);
        list.forEach((o, nth) => this.where.set(o.id, { at: over, nth }));
      }
    for (const [key, t] of this.trains) if (!seen.has(key)) this.away(key, t);
  }

  /** Whoever sits together, by train: those in the station, and those who set out at one moment. */
  private sorted(all: readonly Seen[], mine: { coaster: number; with: ReadonlySet<number> } | null) {
    const out = new Map<string, Seen[]>();
    for (const o of [...all].sort((a, b) => a.at - b.at || a.id - b.id)) {
      if (mine?.coaster === o.coaster && mine.with.has(o.id)) continue;
      let key = `${o.coaster}/in`;
      if (o.state === GONE) {
        const same = [...out].find(
          ([, l]) => l[0]!.coaster === o.coaster && l[0]!.state === GONE && o.at - l[0]!.at <= TIMES.same,
        );
        key = same?.[0] ?? `${o.coaster}/${o.id}`;
      }
      const list = out.get(key) ?? [];
      // (Two who say they have the same seat are shown side by side.)
      const has = new Set(list.map((q) => q.seat));
      let { seat } = o;
      while (has.has(seat)) seat = (seat + 1) % 10;
      list.push(seat === o.seat ? o : { ...o, seat });
      out.set(key, list);
    }
    return out;
  }

  private away(key: string, t: Train): void {
    t.train.dispose();
    t.crew.dispose();
    this.group.remove(t.root);
    this.trains.delete(key);
  }

  dispose(): void {
    for (const [key, t] of this.trains) this.away(key, t);
    this.busy.clear();
    this.group.removeFromParent();
  }
}

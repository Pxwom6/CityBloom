import { Group, Vector3 } from 'three';
import type { ClientWorld } from '../client/world';
import type { ParkPicture } from '../render/parkPicture';
import { frameOf, toWorld } from '../sim/park/plan';
import type { Sitter } from './crew';
import { carrierOf } from './kinds';
import { oneForAll, roundOf } from './ridable';
import type { Carrier } from './ridden';
import { GONE, TIMES, type Rider } from './together';
import { stand, townFrom } from './town';

/** The last of its way into the station (s): there it goes into the train that stands there. */
const IN = 1.2;
/** Further off than this nobody could tell who is in it (m). */
const FAR = 900;
/** Nearer than this, the pots of a wheel are far enough from each other for a name each (m). */
const APART = 45;
/** At most so many trains with friends in them. */
const MOST = 3;

interface Train {
  root: Group;
  ride: Carrier;
  coaster: number;
  /** What it was made of: another ring is another train. */
  of: unknown;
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

  constructor(
    private readonly world: ClientWorld,
    /** The park as it is drawn, once it is (never, on a page without a screen): a wheel is turned by hand there. */
    private readonly picture: () => ParkPicture | null = () => null,
  ) {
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
        const seconds = roundOf(t);
        if (!t || seconds === null || seen.size >= MOST) continue;
        const at = toWorld(f, t.u, t.v);
        if (Math.hypot(at.x - eye.x, at.z - eye.z) > FAR) continue;
        // (Whoever set out so long ago that it is over, and hasn't been heard of since, no longer says where it is.)
        const long = seconds - (mine?.coaster === o.coaster ? IN : 0);
        const left = list.filter((q) => q.state === GONE && now <= q.at + long * 1000).map((q) => q.at);
        const gone = left.length ? (now - Math.min(...left)) / 1000 : 0;
        const home = !left.length || gone < 0;
        // (Their own station is where the player's train stands; and of a wheel there is only the one.)
        if (mine?.coaster === o.coaster && (home || oneForAll(t))) continue;
        let shown = this.trains.get(key);
        if (!shown || shown.of !== t.ring) {
          if (shown) this.away(key, shown);
          const ride = carrierOf(t, this.picture(), townFrom(this.world, t));
          if (!ride) continue;
          const root = new Group();
          root.add(ride.group);
          this.group.add(root);
          shown = { root, ride, coaster: o.coaster, of: t.ring };
          this.trains.set(key, shown);
        }
        seen.add(key);
        this.busy.add(o.coaster);
        stand(shown.root, f, t);
        // (A clock in milliseconds since 1970 is too large a number to turn an arm by.)
        shown.ride.show({
          all: list,
          t: home ? 0 : gone,
          dt,
          time: (now / 1000) % 1000,
          left: Math.min(...left),
        });
        shown.root.updateMatrixWorld();
        const over = new Map<string, number>();
        for (const q of list) {
          // (From far off a wheel is one small thing: a name for each pot of it would lie on the next.)
          const seat = Math.hypot(at.x - eye.x, at.z - eye.z) > APART ? list[0]!.seat : q.seat;
          const head = shown.root.localToWorld(shown.ride.over(seat, new Vector3()));
          // (Those in one place have their names one over the other.)
          const place = `${head.x}/${head.y}/${head.z}`;
          const nth = over.get(place) ?? 0;
          over.set(place, nth + 1);
          this.where.set(q.id, { at: head, nth });
        }
      }
    for (const [key, t] of this.trains) if (!seen.has(key)) this.away(key, t);
  }

  /** Whoever sits together, by train: those in the station, and those who set out at one moment. */
  private sorted(all: readonly Seen[], mine: { coaster: number; with: ReadonlySet<number> } | null) {
    const out = new Map<string, Seen[]>();
    for (const o of [...all].sort((a, b) => a.at - b.at || a.id - b.id)) {
      if (mine?.coaster === o.coaster && mine.with.has(o.id)) continue;
      let key = `${o.coaster}/in`;
      if (o.state === GONE && !oneForAll(this.world.park?.things.get(o.coaster))) {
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
    t.ride.dispose();
    this.group.remove(t.root);
    this.trains.delete(key);
  }

  dispose(): void {
    for (const [key, t] of this.trains) this.away(key, t);
    this.busy.clear();
    this.group.removeFromParent();
  }
}

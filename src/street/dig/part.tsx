import { useLayoutEffect, useRef } from 'preact/hooks';
import { typingIn } from '../../client/keys';
import { FIND_WORDS } from '../../data/digs/all';
import type { FindShow } from '../../render/dig/find';
import { KINDS } from '../../render/dig/finds';
import type { DigEffects } from '../../render/dig/show';
import { toCity, toLot } from '../../render/dig/hole';
import { DEEPEST, floorAt } from '../../render/dig/pit';
import { nextPiece, piecesOf } from '../../render/dig/where';
import { formatMoney, useGameUpdates, useOneOrder } from '../../ui/hooks';
import { IconSpade } from '../../ui/icons';
import type { Offer, StreetHost, StreetPart } from '../parts';
import { Standing } from '../place';
import type { Post } from '../solid';
import { Bent } from './bent';
import type { FindPlay, Mate } from './find';
import { DOINGS } from './finds';

/**
 * Something under the hill, from down there (docs/plans/the-dig.md): something to do about any piece with earth on it,
 * what stands in the pit to walk round and into, and whatever else can be done with what it is (`finds.ts`).
 */

/** Within this far of the lot's middle somebody is down there with it (m). */
const NEAR = 40;

export function dig(street: StreetHost): StreetPart {
  const { game } = street;
  const posts: Post[] = [];
  const built: Standing[] = [];
  /** What there is to do with what is there, and whose it is. */
  let play: { of: FindShow; it: FindPlay | null } | null = null;

  const here = (): DigEffects | null => {
    const e = game.renderer.dig.effects;
    return e?.find && e.at && e.pit ? e : null;
  };
  const bend = (e: DigEffects) => {
    street.lens = DOINGS[e.pit!.dig!.find].free(street, e, BentView);
    game.drawNow();
  };
  /** The lamps are on them: to be told when they aren't any more. */
  let shone = 0;
  const gone = () => {
    if (shone) street.lamplight((shone = 0));
    play?.it?.dispose?.();
    play = null;
    posts.length = built.length = 0;
  };

  return {
    frame(dt) {
      const e = here();
      const lens = street.lens instanceof Bent ? street.lens : null;
      lens?.frame(dt);
      const { place } = street;
      if (!e) return gone();
      e.line = lens?.line ?? null;
      if (!place.besides.includes(posts)) place.besides.push(posts);
      if (!place.built.includes(built)) place.built.push(built);
      const show = e.find!;
      const at = e.at!;
      const me = { ...toLot(at, street.self.x, street.self.z), y: street.self.y - at.y };
      const near = Math.max(Math.abs(me.x), Math.abs(me.z)) < NEAR;
      show.lookFrom(near ? me : null);
      if (play?.of !== show) {
        gone();
        play = { of: show, it: DOINGS[e.pit!.dig!.find].play?.(street, e, BentView) ?? null };
        show.shifted = true;
      }
      if (show.shifted) {
        show.shifted = false;
        posts.length = 0;
        for (const o of show.posts()) {
          const p = toCity(at, o.x, o.z);
          posts.push({ ...o, x: p.x, z: p.z, y0: at.y + o.y0, y1: at.y + o.y1 });
        }
      }
      if (built[0]?.solid !== (show.solid ?? undefined)) {
        built.length = 0;
        if (show.solid) built.push(new Standing(show.solid, { ...at, y: at.y + DEEPEST }));
      }
      const friends = [...(game.mates.here?.friends.values() ?? [])].flatMap((f): Mate[] => {
        const parts = f.done.splice(0);
        // (Behind a door, in a train or in a friend's car: they are not down here, wherever that is.)
        if (!f.at || f.inside) return [];
        const p = toLot(at, f.at.x, f.at.z);
        const q = toLot(at, f.at.x + Math.cos(f.at.heading), f.at.z + Math.sin(f.at.heading));
        const mate = { id: f.id, x: p.x, z: p.z, way: Math.atan2(q.z - p.z, q.x - p.x) };
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) < NEAR)
          for (const part of parts) play?.it?.heard?.(mate, part);
        return [mate];
      });
      // (By the lamps' light, whoever is down there: friends as well.)
      const lamps = (z: { x: number; z: number }) =>
        floorAt(show.state, z.x, z.z, e.pit!.dig!.find) === null ? 0 : e.lamps * 1.7;
      shone = lamps(me);
      street.lamplight(shone);
      for (const m of friends) game.mates.here?.friends.get(m.id)?.lamplight(lamps(m));
      if (near) play.it?.frame(dt, { show, at, camera: game.renderer.camera, me, friends, busy: !!lens });
    },
    noCar() {
      const e = here();
      if (!e) return false;
      const me = toLot(e.at!, street.self.x, street.self.z);
      return floorAt(e.find!.state, me.x, me.z, e.pit!.dig!.find) !== null;
    },
    offer(): Offer | null {
      const e = here();
      const d = e?.pit?.dig;
      if (!e || !d || street.lens || street.car || e.pit!.flooded || e.pit!.damage > 0) return null;
      const me = toLot(e.at!, street.self.x, street.self.z);
      if (floorAt(d.state, me.x, me.z, d.find) === null) return null;
      // By any piece will do to begin with; from there it goes from one to the next.
      const kind = KINDS[d.find];
      let away = Infinity;
      for (let k = 0; k < piecesOf(d); k++) {
        const o = d.free & (1 << k) ? null : kind.dugAt(d.state, k);
        if (o) away = Math.min(away, Math.hypot(o.x - me.x, o.z - me.z));
      }
      if (nextPiece(d) !== null && away < kind.near) {
        const { label, note } = FIND_WORDS[d.find].doing;
        return { label, note, away, go: () => bend(e) };
      }
      return play?.it?.offer?.(me) ?? null;
    },
    dispose() {
      if (street.lens instanceof Bent) street.lens.dispose();
      street.lens = null;
      here()?.find!.lookFrom(null);
      gone();
    },
  };
}

/** Over the picture while they are bent over a piece: the whole of it takes a finger, and there are two buttons. */
function BentView({ street }: { street: StreetHost }) {
  const game = useGameUpdates(100);
  const pad = useRef<HTMLDivElement>(null);
  const order = useOneOrder();
  const brush = street.lens instanceof Bent ? street.lens : null;
  useLayoutEffect(() => {
    const el = pad.current;
    if (!el || !brush) return;
    const fingers = new Map<number, { x: number; y: number }>();
    const at = (x: number, y: number): [number, number] => {
      const r = el.getBoundingClientRect();
      brush.aspect = r.width / Math.max(1, r.height);
      return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2];
    };
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // (A press made by a page has no pointer to hold.)
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      brush.press(...at(e.clientX, e.clientY));
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      // (A quick finger is told of now and then: all of the way it went counts.)
      const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - f.x, e.clientY - f.y) / 14));
      for (let k = 1; k <= Math.min(n, 40); k++)
        brush.drag(...at(f.x + ((e.clientX - f.x) * k) / n, f.y + ((e.clientY - f.y) * k) / n));
      f.x = e.clientX;
      f.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (fingers.delete(e.pointerId) && !fingers.size) brush.lift();
    };
    const key = (on: boolean) => (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typingIn(e)) return;
      e.preventDefault();
      brush.held = on;
    };
    const [press, lift] = [key(true), key(false)];
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', lift);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', lift);
      brush.held = false;
    };
  }, [brush]);
  if (!brush) return null;
  const { out, all } = brush.count;
  const words = brush.said ?? brush.hint;
  const { further } = brush;
  return (
    <div class="brush-view" data-testid="brush">
      <div class="brush-pad" ref={pad} data-testid="brush-pad" />
      <div class="brush-top">
        {all > 0 && (
          <div
            class="brush-pips"
            role="img"
            aria-label={`${out} of ${all} out`}
            data-testid="brush-count"
            data-find={game.renderer.dig.effects?.pit?.dig?.find}
            data-out={out}
          >
            {Array.from({ length: all }, (_, k) => (
              <i key={k} data-on={k < out ? '' : undefined} />
            ))}
          </div>
        )}
        {words && (
          <div class="brush-said" data-testid="brush-said" role="status" key={brush.said ?? 'first'}>
            {words}
          </div>
        )}
      </div>
      <div class="brush-foot">
        <button class="street-big act" data-testid="brush-leave" onClick={() => brush.leave()}>
          Get up
        </button>
        {brush.said && !brush.over && (
          <button
            class="street-big act offer"
            data-testid="brush-next"
            onClick={() => {
              brush.next();
              game.drawNow();
            }}
          >
            Next
          </button>
        )}
        {further !== null && (
          <button
            class="street-big act offer brush-on"
            data-testid="brush-on"
            disabled={order.busy}
            onClick={() => order.send(() => brush.digOn())}
          >
            <IconSpade />
            Dig on <b>{game.world.options.sandbox ? 'free' : formatMoney(further)}</b>
          </button>
        )}
      </div>
    </div>
  );
}
